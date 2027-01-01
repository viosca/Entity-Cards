#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");
const { createSlotVM } = require("aid-testlib/unit");

const ROOT_DIR = path.resolve(__dirname, "..");
const LIB_PATH = path.join(ROOT_DIR, "src", "library.js");
const ecCode = fs.readFileSync(LIB_PATH, "utf8");

console.log("==================================================================");
console.log("  TEST SUITE: Entity-Cards Interop Guard & CSCP Interop");
console.log(`  Target: ${LIB_PATH}`);
console.log("==================================================================");

function bootEC(storyCards = [], opts = {}) {
    const info = {
        maxChars: 64000,
        actionCount: opts.actionCount ?? 5,
        useCacheEfficient: Boolean(opts.useCacheEfficient)
    };
    const history = opts.history || [
        { text: "Elena walked into the guildhall.", type: "story" }
    ];
    const state = opts.state || {};
    const { sandbox, ctx } = createSlotVM({
        storyCards,
        info,
        history,
        state,
        text: opts.text ?? "Elena walked into the guildhall.",
        log: () => {}
    });
    vm.runInContext(ecCode, ctx);
    return { sandbox, ctx, storyCards, info, history, state };
}

// ----------------------------------------------------------------------------
// 1. Protected Interop Cards Never Trigger /ec Generation or Title Collisions
// ----------------------------------------------------------------------------
{
    const cards = [
        {
            title: "Inner Self Hand-over: bonds",
            keys: "handover_bonds",
            type: "class",
            entry: "",
            description: JSON.stringify({ v: 1, turn: 5 })
        },
        {
            title: "Inner Self Hand-out",
            keys: "innerself_handout",
            type: "class",
            entry: "",
            description: "{}"
        },
        {
            title: "Bonds Config",
            keys: "bondkey",
            type: "class",
            entry: "",
            description: ""
        },
        {
            title: "Configure Nemesis",
            keys: "nemesis_cfg",
            type: "class",
            entry: "",
            description: ""
        }
    ];
    const { sandbox, state } = bootEC(cards, { actionCount: 5 });

    // Initialize & enable EC
    sandbox.text = "/ec --on";
    sandbox.AutoCards("input", "/ec --on");
    sandbox.AutoCards("output", "");
    sandbox.AutoCards("context", "Elena walked into the guildhall.", false);

    // Trigger keys on protected cards (like 'handover_bonds' or 'innerself_handout') must not block or create cards from those cards
    assert(!cards.some(c => c.title === "Configure Auto-Cards" && c.description.includes("handover_bonds")),
        "Protected interop cards must not leak into EC config");

    // Verify manual /ec for a title matching a protected card's key is NOT blocked by that protected card's key
    sandbox.text = '/ec "bondkey" -p';
    const inOut = sandbox.AutoCards("input", '/ec "bondkey" -p');
    assert(!/already used as a trigger key/i.test(inOut || ""), "Protected card trigger key must not block /ec generation");
    assert(/\/EC \{bondkey\} \[-person\] -> Success!/i.test(inOut || ""), `EC must ignore trigger keys on protected interop cards during getCardRejectionReason (got: ${inOut})`);
    console.log("   ✔ 1. Protected interop cards ignored by getCardRejectionReason & EC scanners");
}

// ----------------------------------------------------------------------------
// 2. Output Pass-Through Preserves BONDs, NEMESIS, and STATS Syntax
// ----------------------------------------------------------------------------
{
    const cards = [
        {
            title: "Inner Self Hand-over: neme.sys",
            keys: "handover_nemesis",
            type: "class",
            entry: "",
            description: JSON.stringify({ v: 1, turn: 5 })
        }
    ];
    const { sandbox } = bootEC(cards, { actionCount: 5 });
    sandbox.AutoCards("context", "Elena walked into the guildhall.", false);

    const rawOutput = [
        `(bond = "Elena -- trusts you")`,
        `{use: iron_sword}`,
        `{none}`,
        `NEMESIS RECORD BEGIN`,
        `status: wounded_arm -- recovering`,
        `NEMESIS RECORD END`,
        `Elena smiled.`
    ].join("\n");

    const out = sandbox.AutoCards("output", rawOutput);
    assert(out.includes(`(bond = "Elena -- trusts you")`), "EC output must preserve (bond = ...) without em-dash mutation");
    assert(out.includes(`{use: iron_sword}`), "EC output must preserve STATS {tag: ...}");
    assert(out.includes(`{none}`), "EC output must preserve {none}");
    assert(out.includes(`status: wounded_arm -- recovering`), "EC output must preserve NEMESIS block verbatim");
    assert(out.includes(`Elena smiled.`), "EC output must preserve story prose");
    console.log("   ✔ 2. EC onOutput preserves BONDs, NEMESIS, and STATS blocks verbatim");
}

// ----------------------------------------------------------------------------
// 3. Turn Yield on holdTurn === currentTurn & CSCP interop.turnHold
// ----------------------------------------------------------------------------
{
    const cards = [
        {
            title: "Inner Self Hand-over: bonds",
            keys: "handover_bonds",
            type: "class",
            entry: "",
            description: JSON.stringify({ v: 1, turn: 5, holdTurn: 5 })
        }
    ];
    const { sandbox, state } = bootEC(cards, {
        actionCount: 5,
        history: [
            { text: "Archon Valerius arrived at the Silver Citadel.", type: "story" },
            { text: "Archon Valerius spoke with Lady Seraphina.", type: "story" },
            { text: "Archon Valerius and Lady Seraphina entered the Silver Citadel.", type: "story" }
        ]
    });
    // Force cooldown=0 and a candidate title so spontaneous generation would otherwise fire
    sandbox.AutoCards("context", "Archon Valerius entered the Silver Citadel.", false);
    if (state.AutoCards) {
        state.AutoCards.generation.cooldown = 0;
        if (!state.AutoCards.database.titles.candidates.length) {
            state.AutoCards.database.titles.candidates.push(["Archon Valerius", 1]);
        }
    }
    const [ctxText] = sandbox.AutoCards("context", "Archon Valerius entered the Silver Citadel.", false);
    assert(!ctxText.includes("ENTITY_BEGIN"), "holdTurn === currentTurn must pause spontaneous EC card generation");
    assert(!state.AutoCards.generation.workpiece?.title, "No workpiece should start during holdTurn");

    // Also verify CSCP interop.turnHold
    const cards2 = [];
    const boot2 = bootEC(cards2, { actionCount: 9 });
    boot2.sandbox.AutoCards("context", "Elena walked.", false);
    boot2.sandbox.AID_CSCP = {
        read() {
            return {
                modules: { "peer-script": { interop: { turnHold: 9, foreignPatterns: ["^PEER_CARD$"] } } },
                slots: {}
            };
        }
    };
    if (boot2.state.AutoCards) {
        boot2.state.AutoCards.generation.cooldown = 0;
        boot2.state.AutoCards.database.titles.candidates.push(["Archon Valerius", 1]);
    }
    const [ctxText2] = boot2.sandbox.AutoCards("context", "Archon Valerius walked.", false);
    assert(!ctxText2.includes("ENTITY_BEGIN"), "CSCP interop.turnHold must pause spontaneous EC card generation");
    console.log("   ✔ 3. EC yields spontaneous card generation on Hand-over holdTurn & CSCP interop.turnHold");
}

// ----------------------------------------------------------------------------
// 4. Generic Yapper Interface (Bonds v2 Settings/Task/Bond: & Peer Task)
// ----------------------------------------------------------------------------
{
    const cards = [
        { title: "Bonds Settings", keys: "bonds_settings_do_not_edit", type: "Bonds", entry: "Auto-create bond cards: true", description: "" },
        { title: "Bond: Elena", keys: "elena", type: "Bonds", entry: "> Name: Elena", description: "" },
        { title: "Bonds Task (do not edit)", keys: "{bonds:task},the,a", type: "Bonds", entry: "BONDS SCENE RULING: Assess Elena", description: "" },
        { title: "Peer Settings", keys: "peer_settings", type: "Peer", entry: "Active: true", description: "" }
    ];
    const { sandbox, state } = bootEC(cards, {
        actionCount: 11,
        history: [
            { text: "Bonds Settings noted Elena at the Silver Citadel.", type: "story" },
            { text: "Peer Settings updated for Archon Valerius.", type: "story" },
            { text: "Archon Valerius and Elena entered the Silver Citadel.", type: "story" }
        ]
    });
    sandbox.AutoCards("context", "Elena entered the hall.", false);
    if (state.AutoCards) {
        state.AutoCards.generation.cooldown = 0;
        if (!state.AutoCards.database.titles.candidates.length) {
            state.AutoCards.database.titles.candidates.push(["Archon Valerius", 1]);
        }
    }
    const [ctxYield] = sandbox.AutoCards("context", "Archon Valerius entered the hall.", false);
    assert(!ctxYield.includes("ENTITY_BEGIN"), "Active Bonds Task (do not edit) must pause spontaneous EC card generation");
    assert(!state.AutoCards.generation.workpiece?.title, "No EC workpiece should start while Bonds Task is active");

    // Idle standby task ([continue-standby]) must NOT yield in handover-guard
    const guard = sandbox._ecInteropAdapters.find(a => a.id === "handover-guard");
    assert(guard, "handover-guard adapter must be registered");
    assert.strictEqual(
        guard.collect({ storyCards: cards, turn: 11 }).yieldTurn,
        true,
        "handover-guard must yield when Bonds Task (do not edit) is active"
    );
    const taskCard = cards.find(c => c.title === "Bonds Task (do not edit)");
    assert(taskCard, "Bonds Task (do not edit) must still be in storyCards");
    taskCard.description = "[continue-standby]";
    const standbyCollected = guard.collect({ storyCards: cards, turn: 11 });
    assert.strictEqual(
        standbyCollected.yieldTurn,
        false,
        "handover-guard must NOT yield when sibling task has [continue-standby]"
    );
    assert.strictEqual(
        guard.collect({
            storyCards: [{ title: "The Guild Task", keys: "guild", type: "quest", entry: "Deliver the sealed parcel before midnight.", description: "" }],
            turn: 11
        }).yieldTurn,
        false,
        "Normal user lore/quest card ending in 'Task' must NOT trigger yieldTurn"
    );

    // Protected titles must match Bonds v2 + Neme.sys v2 + Stats/Mundus/Return by Death + generic yapper-interface titles
    for (const protectedTitle of [
        "Bonds Settings", "Bond: Elena", "Bonds Task (do not edit)",
        "Neme.sys Settings", "Neme.sys Task (do not edit)", "Nemesis: Malakor", "Nemesis Roster",
        "Stats: Karma and Renown", "Mundus: World", "Return by Death", "Current Loop",
        "Peer Settings", "Peer Task (do not edit)"
    ]) {
        assert(
            standbyCollected.protectedCardTitleMatchers.some(rx => rx.test(protectedTitle)),
            `Protected card '${protectedTitle}' must match protectedCardTitleMatchers`
        );
    }
    console.log("   ✔ 4. Generic yapper-interface (Bonds v2 + Peer Settings/Task) protection & yield verified");
}

// ----------------------------------------------------------------------------
// 5. Dec 20 Ecosystem Titles & [Sealed] protectedCardMatchers Hook
// ----------------------------------------------------------------------------
{
    const sealedCard = {
        title: "Sealed Lore Card",
        keys: "sealed_lore",
        type: "character",
        entry: "[Sealed] Do not touch.",
        description: ""
    };
    const sealedDescCard = {
        title: "Sealed Desc Card",
        keys: "sealed_desc",
        type: "character",
        entry: "Normal entry",
        description: "Notes [Sealed]"
    };
    const normalCard = {
        title: "Normal Card",
        keys: "normal_key",
        type: "character",
        entry: "Just a normal card.",
        description: ""
    };
    const cards = [
        sealedCard,
        sealedDescCard,
        normalCard,
        { title: "Mind: Elena", keys: "mind_elena", type: "class", entry: "", description: "" },
        { title: "Atlas: Continent", keys: "atlas_cont", type: "class", entry: "", description: "" },
        { title: "Territory: North", keys: "terr_north", type: "class", entry: "", description: "" },
        { title: "Faction: Guild", keys: "fac_guild", type: "class", entry: "", description: "" },
        { title: "Loop Settings", keys: "loop_cfg", type: "class", entry: "", description: "" },
        { title: "Secrets Bridge", keys: "sec_bridge", type: "class", entry: "", description: "" },
        { title: "Deadlines Bridge", keys: "dead_bridge", type: "class", entry: "", description: "" },
        { title: "Time Loop Bridge", keys: "tl_bridge", type: "class", entry: "", description: "" },
        { title: "Current Territory", keys: "cur_terr", type: "class", entry: "", description: "" },
        { title: "Your Realm", keys: "your_realm", type: "class", entry: "", description: "" },
        { title: "Active Secrets", keys: "act_sec", type: "class", entry: "", description: "" },
        { title: "Active Deadlines", keys: "act_dead", type: "class", entry: "", description: "" },
        { title: "Inner Self Settings", keys: "is_cfg", type: "class", entry: "", description: "" }
    ];
    const { sandbox } = bootEC(cards, { actionCount: 5 });
    sandbox.text = "/ec --on";
    sandbox.AutoCards("input", "/ec --on");
    sandbox.AutoCards("output", "");

    const guard = sandbox._ecInteropAdapters.find(a => a.id === "handover-guard");
    assert(guard, "handover-guard adapter must be registered");
    const collected = guard.collect({ storyCards: cards, turn: 5 });
    assert(Array.isArray(collected.protectedCardMatchers) && collected.protectedCardMatchers.length > 0,
        "handover-guard must export protectedCardMatchers");

    // Verify all Dec 20 titles match protectedCardTitleMatchers
    for (const c of cards.slice(3)) {
        assert(
            collected.protectedCardTitleMatchers.some(rx => rx.test(c.title)),
            `Dec 20 card '${c.title}' must match protectedCardTitleMatchers`
        );
    }

    // Verify [Sealed] cards are ignored by /ec collision checks while normalCard is NOT ignored
    sandbox.text = '/ec "sealed_lore" -p';
    const sealedOut = sandbox.AutoCards("input", '/ec "sealed_lore" -p');
    assert(/\/EC \{Sealed[ _]Lore\} \[-person\] -> Success!/i.test(sealedOut || ""),
        `[Sealed] entry card must be protected by isProtectedInteropCard (got: ${sealedOut})`);

    sandbox.text = '/ec "sealed_desc" -p';
    const sealedDescOut = sandbox.AutoCards("input", '/ec "sealed_desc" -p');
    assert(/\/EC \{Sealed[ _]Desc\} \[-person\] -> Success!/i.test(sealedDescOut || ""),
        `[Sealed] description card must be protected by isProtectedInteropCard (got: ${sealedDescOut})`);

    sandbox.text = '/ec "normal_key" -p';
    const normalOut = sandbox.AutoCards("input", '/ec "normal_key" -p');
    assert(/already used as a trigger key/i.test(normalOut || ""),
        `Normal card must NOT be protected by isProtectedInteropCard (got: ${normalOut})`);

    console.log("   ✔ 5. Dec 20 ecosystem titles & [Sealed] protectedCardMatchers verified");
}

console.log("\n==================================================================");
console.log("  🎉 ALL ENTITY-CARDS INTEROP GUARD TESTS PASSED (100%)");
console.log("==================================================================");
