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
console.log("  TEST SUITE: Entity-Cards FD Redirections (0>, 1>, 2>, 3>)");
console.log(`  Target: ${LIB_PATH}`);
console.log("==================================================================");

function bootEC(opts = {}) {
    const storyCards = opts.storyCards || [];
    const info = { maxChars: 64000, actionCount: opts.actionCount ?? 5 };
    const history = opts.history || [{ text: "Elena entered.", type: "story" }];
    const state = opts.state || {};
    const { sandbox, ctx } = createSlotVM({ storyCards, info, history, state, log: () => {} });
    vm.runInContext(ecCode, ctx);
    return { sandbox, ctx, storyCards, info, state };
}

// 1. /ec -v 0>null >toast
{
    const { sandbox, state } = bootEC({ actionCount: 5 });
    const inOut = sandbox.AutoCards("input", "/ec -v 0>null >toast");
    assert.strictEqual(inOut.replace(/\u200D\u200B\u200C\u200B\u200D/g, ""), "\u200B", "0>null must suppress input echo");
    const out = sandbox.AutoCards("output", "Story prose.");
    assert.strictEqual(out, "Story prose.", ">toast must not overwrite story output");
    assert(state.message && state.message.includes("/EC version ->"), ">toast must deliver /EC version to state.message");
    console.log("   ✔ 1. /ec -v 0>null >toast verified");
}

// 2. >/dev/null is NOT shredded by .split("/")
{
    const { sandbox, state } = bootEC({ actionCount: 6 });
    const inOut = sandbox.AutoCards("input", '/ec "Valdor" >/dev/null');
    assert(inOut.includes("/EC {Valdor}") && !inOut.includes("dev") && !inOut.includes("null"), "Default rewrite should preserve {Valdor} without leaking >/dev/null");
    const out = sandbox.AutoCards("output", "Prose.");
    assert.strictEqual(out, "Prose.", ">/dev/null must discard /ec command output");
    console.log("   ✔ 2. >/dev/null survives .split('/') cleanly");
}

// 3. /ec -s >llm injects scan output into onModelContext
{
    const { sandbox } = bootEC({ actionCount: 7 });
    sandbox.AutoCards("input", "/ec -s >llm");
    const [ctxText] = sandbox.AutoCards("context", "Base context", false);
    assert(ctxText.includes("[Command Output]") && ctxText.includes("/EC scan ->"), ">llm must inject /ec -s output into onModelContext");
    const out = sandbox.AutoCards("output", "AI response.");
    assert.strictEqual(out, "AI response.", ">llm must allow AI prose through onOutput");
    console.log("   ✔ 3. /ec -s >llm context injection verified");
}

// 4. postMessages appends alongside foreign same-turn toast instead of dropping
{
    const { sandbox, state } = bootEC({ actionCount: 8 });
    state.message = "Upstream toast";
    state._aid_toast_turn = 8;
    state._aid_toast_last = "Upstream toast";
    // Trigger /ec -v >toast after upstream toast
    sandbox.AutoCards("input", "/ec -v >toast");
    sandbox.AutoCards("output", "Prose.");
    assert(state.message.includes("Upstream toast") && state.message.includes("/EC version ->"),
        "EC toast must append alongside upstream same-turn toast");
    console.log("   ✔ 4. Append-only state.message coexistence verified");
}

console.log("\n==================================================================");
console.log("  🎉 ALL ENTITY-CARDS FD REDIRECTION TESTS PASSED (100%)");
console.log("==================================================================");
