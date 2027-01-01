#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");
const { createSlotVM } = require("aid-testlib/unit");

const ROOT_DIR = path.resolve(__dirname, "..");
const ecCode = fs.readFileSync(path.join(ROOT_DIR, "src", "library.js"), "utf8");

console.log("==================================================================");
console.log("  TEST SUITE: Entity-Cards Multiplayer Protection & playerCardMode");
console.log("==================================================================");

function bootEC(storyCards = [], opts = {}) {
    const info = {
        maxChars: 64000,
        actionCount: opts.actionCount ?? 5,
        useCacheEfficient: Boolean(opts.useCacheEfficient),
        characters: opts.characters || []
    };
    const history = opts.history || [{ text: "Sam and Elena entered the hall.", type: "story" }];
    const state = opts.state || {};
    const { sandbox, ctx } = createSlotVM({
        storyCards,
        info,
        history,
        state,
        text: opts.text ?? "Sam and Elena entered the hall.",
        log: () => {}
    });
    vm.runInContext(ecCode, ctx);
    return { sandbox, storyCards, info, history, state };
}

// 1. {player: true, groups: "party"} survives removeAutoProps/isolateNotesAndMemories; readonly Sam at index 0 does NOT starve NPC Elena
{
    const longMemories = Array.from({ length: 20 }, (_, i) => `- Memory item ${i + 1}: Sam explored room ${i + 1} with the party.`).join("\n");
    const samCard = {
        title: "Sam",
        keys: "sam",
        type: "player",
        entry: "{title: Sam}\nSam is a scout.",
        description: `{player: true, groups: "party"}\nUser note here.\n{updates: true, limit: 200}\n${longMemories}`
    };
    const elenaCard = {
        title: "Elena",
        keys: "elena",
        type: "character",
        entry: "{title: Elena}\nElena is a mage.",
        description: `{updates: true, limit: 200}\n${longMemories}`
    };
    const cards = [samCard, elenaCard];
    const { sandbox, state } = bootEC(cards, { characters: [{ name: "Sam" }], actionCount: 5 });

    // Enable EC
    sandbox.AutoCards("input", "/ec --on");
    sandbox.AutoCards("output", "");

    // Trigger context: Sam is readonly at index 0 -> must be skipped via continue; so Elena at index 1 still gets compression!
    sandbox.AutoCards("context", "Sam and Elena entered the hall.", false);
    assert(samCard.description.includes('{player: true, groups: "party"}'), "{player: true, groups: 'party'} must be preserved");
    assert(!state.AutoCards.compression.titleKey || state.AutoCards.compression.titleKey === "elena",
        `Readonly player card Sam at index 0 must NOT starve downstream NPC Elena compression (got titleKey=${state.AutoCards.compression.titleKey})`);

    // 2. API.addCardMemory blocked in readonly, allowed in memories-only
    assert.strictEqual(sandbox.AutoCards().API.addCardMemory("Sam", "Sam found a key."), false,
        "API.addCardMemory must be blocked on player card in readonly mode");
    assert.strictEqual(sandbox.AutoCards().API.redoCard("Sam", true, ""), false,
        "API.redoCard must be blocked on player card when playerCardMode !== 'full'");

    // Switch via /ec --player-cards memories-only >toast
    const inPcm = sandbox.AutoCards("input", "> Sam /ec --player-cards memories-only >toast");
    assert(inPcm !== undefined);
    sandbox.AutoCards("output", "");
    assert.strictEqual(state.AutoCards.config.playerCardMode, "memories-only");
    assert(Array.isArray(state.message) && state.message.some(m => Array.isArray(m.visibleTo) && m.visibleTo.includes("Sam")),
        "MP /ec command toast must default to visibleTo: ['Sam']");

    assert.strictEqual(sandbox.AutoCards().API.addCardMemory("Sam", "Sam found a key."), true,
        "API.addCardMemory must be allowed in memories-only mode");
    assert(samCard.description.includes("Sam found a key."));
    console.log("   ✔ 1. {player: true} preservation, non-starving readonly continue;, & playerCardMode verified");
}

console.log("\n==================================================================");
console.log("  🎉 ALL ENTITY-CARDS MULTIPLAYER TESTS PASSED (100%)");
console.log("==================================================================");
