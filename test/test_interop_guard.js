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
    sandbox.text = "/ec";
    sandbox.AutoCards("input", "/ec");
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

console.log("\n==================================================================");
console.log("  🎉 ALL ENTITY-CARDS INTEROP GUARD TESTS PASSED (100%)");
console.log("==================================================================");
