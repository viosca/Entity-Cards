#!/usr/bin/env node
"use strict";

const fs = require("fs");
const vm = require("vm");
const path = require("path");
const assert = require("assert");

console.log("\n==================================================================");
console.log("  TEST SUITE: Card Content Integrity, SysConfig/SysTask & Manual Mode");
console.log("==================================================================");

const libraryPath = path.join(__dirname, "..", "src", "library.js");
const libraryCode = fs.readFileSync(libraryPath, "utf8");

function createEnv() {
    const cards = [];
    const logs = [];
    const sandbox = {
        history: [
            { text: "You arrive in the neon-lit streets of Neo Tokyo.", type: "story" }
        ],
        storyCards: cards,
        info: {
            actionCount: 1,
            useCacheEfficient: false,
            storyModel: { name: "WizardLM-2", version: "8x22B" }
        },
        state: {},
        text: "",
        stop: false,
        console: console,
        log: function(...args) { logs.push(args.join(" ")); },
        addStoryCard(...args) {
            let card = (args.length === 1)
                ? { title: args[0], entry: "", keys: "", type: "class", description: "" }
                : { keys: args[0], entry: args[1], type: args[2], title: args[3], description: args[4] };
            cards.push(card);
            return card;
        },
        removeStoryCard(index) {
            cards.splice(index, 1);
        }
    };
    sandbox.globalThis = sandbox;
    const ctx = vm.createContext(sandbox);
    vm.runInContext(libraryCode, ctx);
    function callHook(hook, inputText, stopFlag = false) {
        sandbox.text = inputText;
        sandbox.stop = stopFlag;
        const res = sandbox.AutoCards(hook, inputText, stopFlag);
        if (hook === "context" && Array.isArray(res)) {
            sandbox.text = res[0];
            sandbox.stop = res[1];
        } else if (typeof res === "string") {
            sandbox.text = res;
        }
        return res;
    }
    return { sandbox, ctx, cards, logs, callHook };
}

// Test 1: Verify prompt lead-in ends with primed entity sentinel
{
    const { sandbox, callHook } = createEnv();
    callHook("input", "/ec Neo Tokyo -loc");
    sandbox.history.push({ text: "/ec Neo Tokyo -loc", type: "do" });

    sandbox.info.maxChars = 4000;
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo.\n> /ec Neo Tokyo -loc", false);
    callHook("output", "");

    // Turn 2: Continue
    sandbox.info.actionCount = 2;
    sandbox.history.push({ text: "", type: "continue" });
    callHook("input", "");
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo.\n", false);

    const promptSent = sandbox.text;
    assert(promptSent.includes("ENTITY_BEGIN"), "Prompt must contain ENTITY_BEGIN");
    assert(promptSent.includes("entity: Neo Tokyo"), "Prompt must contain entity: Neo Tokyo");
    assert(promptSent.includes("type: Location"), "Prompt must contain type: Location");
    assert(promptSent.trimEnd().endsWith("type: Location"), "Prompt must end with primed entity block to prevent story continuation");
    console.log("   ✔ Test 1 passed: Prompt ends with primed entity schema lead-in");
}

// Test 2: AI tries to generate story prose - must be discarded and NOT pollute card
{
    const { sandbox, callHook } = createEnv();
    sandbox.history.push({ text: "/ec Neo Tokyo -loc", type: "do" });
    callHook("input", "/ec Neo Tokyo -loc");

    sandbox.info.maxChars = 4000;
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo.\n> /ec Neo Tokyo -loc", false);
    callHook("output", "");

    // Turn 2: Player clicks continue, but AI model hallucinates story prose
    sandbox.info.actionCount = 2;
    sandbox.history.push({ text: "", type: "continue" });
    callHook("input", "");
    sandbox.info.maxChars = 4000;
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo.\n", false);

    const storyProse = '"Look out!" screams a stranger as an aerial speeder swerves past. The rain slicks the pavement.';
    callHook("output", storyProse);

    const wp = sandbox.state.AutoCards.generation.workpiece;
    assert(!wp.entry.includes("Look out!"), "Workpiece must not absorb narrative dialogue/story prose");
    assert(!wp.entry.includes("screams a stranger"), "Workpiece must not absorb narrative prose");
    console.log("   ✔ Test 2 passed: Narrative story prose was rejected and discarded");
}

// Test 3: AI outputs YAML cleanly - card is successfully created with YAML content
{
    const { sandbox, cards, callHook } = createEnv();
    sandbox.history.push({ text: "/ec Neo Tokyo -loc", type: "do" });
    callHook("input", "/ec Neo Tokyo -loc");

    sandbox.info.maxChars = 4000;
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo.\n> /ec Neo Tokyo -loc", false);
    callHook("output", "");

    // Turn 2: Continue
    sandbox.info.actionCount = 2;
    sandbox.history.push({ text: "", type: "continue" });
    callHook("input", "");
    sandbox.info.maxChars = 4000;
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo.\n", false);

    callHook("output", `category: Megacity
atmosphere: Rainy cyberpunk sprawl
key_locations:
- Shinjuku Sector: Nightlife district
- Orbital Spire: Megacorp headquarters
connections: Neutral ground for syndicates
description: The neon-soaked capital of the Pacific Rim.
ENTITY_END`);

    const card = cards.find(c => c.title === "Neo Tokyo");
    assert(card, "Neo Tokyo card must be created in storyCards");
    assert.strictEqual(card.type, "Location", "Card type must be Location");
    assert(card.entry.includes("entity: Neo Tokyo"), "Card entry must contain entity title");
    assert(card.entry.includes("type: Location"), "Card entry must contain entity type");
    assert(card.entry.includes("category: Megacity"), "Card entry must contain YAML fields");
    assert(card.entry.includes("description: The neon-soaked capital"), "Card entry must contain description");
    assert(!card.entry.includes("You arrive in the neon-lit"), "Card entry must NOT contain the story text");
    console.log("   ✔ Test 3 passed: Card contains structured YAML and zero story prose");
}

// Test 4: AI outputs YAML with duplicate sentinels - deduplicated cleanly
{
    const { sandbox, cards, callHook } = createEnv();
    sandbox.history.push({ text: "/ec Neo Tokyo -loc", type: "do" });
    callHook("input", "/ec Neo Tokyo -loc");

    sandbox.info.maxChars = 4000;
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo.\n> /ec Neo Tokyo -loc", false);
    callHook("output", "");

    // Turn 2: Continue
    sandbox.info.actionCount = 2;
    sandbox.history.push({ text: "", type: "continue" });
    callHook("input", "");
    sandbox.info.maxChars = 4000;
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo.\n", false);

    callHook("output", `ENTITY_BEGIN
entity: Neo Tokyo
type: Location
category: Megacity
atmosphere: Dense neon fog
description: The cybernetic center of the world.
ENTITY_END`);

    const card = cards.find(c => c.title === "Neo Tokyo");
    assert(card, "Card must be created");
    assert(!card.entry.includes("ENTITY_BEGIN"), "ENTITY_BEGIN sentinel must be stripped");
    assert(!card.entry.includes("ENTITY_END"), "ENTITY_END sentinel must be stripped");
    const matches = card.entry.match(/entity:\s*Neo Tokyo/gi) || [];
    assert.strictEqual(matches.length, 1, "entity: Neo Tokyo must occur exactly once");
    console.log("   ✔ Test 4 passed: Duplicate sentinels and entity headers handled cleanly");
}

// Test 5: Optimize Context routes EC prompt via SysTask card, deactivates Inner Entity Task Card,
// preserves same-line ENTITY_END, and deactivates Task Card immediately upon completion
{
    const { sandbox, cards, callHook } = createEnv();
    sandbox.info.useCacheEfficient = true;
    sandbox.info.maxChars = 8000;

    // Seed an active Inner Entity Task card (from external Inner-Entity slot)
    const thoughtCard = {
        type: "SysTask",
        title: "Inner Entity Task — do not edit",
        keys: "the,a,an,Karane",
        entry: "// Inner Self 3.0.0\n## 1) THOUGHT-WRITING FORMAT\n...",
        description: "Active thought"
    };
    cards.push(thoughtCard);

    sandbox.history.push({ text: "/ec Neo Tokyo -loc", type: "do" });
    callHook("input", "/ec Neo Tokyo -loc");
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo. Karane checks her cyberdeck.\n> /ec Neo Tokyo -loc", false);
    callHook("output", "");

    // Continue turn -> generation fires
    sandbox.info.actionCount = 2;
    sandbox.history.push({ text: "", type: "continue" });
    callHook("input", "");
    const originalStoryContext = "World Lore:\nRecent Story:\nYou arrive in the neon-lit streets of Neo Tokyo. Karane checks her cyberdeck.\n";
    callHook("context", originalStoryContext, false);

    const acTaskCard = cards.find(c => c.title === "Auto-Cards Task — do not edit");
    assert(acTaskCard, "Auto-Cards Task card must be created when useCacheEfficient === true");
    assert.strictEqual(acTaskCard.type, "SysTask", "OC Task Card must have type SysTask");
    assert(acTaskCard.keys.length > 0, "OC Task Card must have active trigger keys");
    assert(acTaskCard.entry.startsWith("// Auto-Cards OC"), "OC Task Card must carry generic Auto-Cards OC header stamp");
    assert(acTaskCard.entry.includes("<SYSTEM>") && acTaskCard.entry.trimEnd().endsWith("</SYSTEM>"),
        "OC Task Card must have intact <SYSTEM>...</SYSTEM> tags without truncation");
    assert(acTaskCard.entry.includes("Target Entity Type: Location"), "OC Task Card must narrow to Location schema");
    assert(acTaskCard.entry.includes("ENTITY_BEGIN") && acTaskCard.entry.includes("ENTITY_END"),
        "OC Task Card must include sentinels");

    const lowerCtx = originalStoryContext.toLowerCase();
    const matchedKeys = acTaskCard.keys.split(",").filter(k => k && lowerCtx.includes(k.trim().toLowerCase()));
    assert(matchedKeys.length >= 3, `OC Task Card keys must match story context (matched: ${matchedKeys.join(", ")})`);

    // Inner Entity Thought Task Card MUST be deactivated so it cannot collide with card generation!
    assert.strictEqual(thoughtCard.keys, "", "Inner Entity Thought Task Card keys MUST be cleared during EC generation");
    assert.strictEqual(thoughtCard.entry, "", "Inner Entity Thought Task Card entry MUST be cleared during EC generation");

    callHook("output", `ENTITY_BEGIN
entity: Neo Tokyo
type: Location
category: Cyberpunk Megacity
atmosphere: Perpetual acid rain and holographic billboards
key_locations:
- Shinjuku Neon Ward: Mercenary hub
connections: Controlled by rival zaibatsu syndicates
description: A sprawling neon megacity where syndicates rule from orbital spires. ENTITY_END`);

    const created = cards.find(c => c.title === "Neo Tokyo");
    assert(created, "Neo Tokyo card must be created under Optimize Context");
    assert(created.entry.includes("description: A sprawling neon megacity where syndicates rule from orbital spires."),
        "Same-line ENTITY_END must NOT erase the description line!");
    assert(!created.entry.includes("ENTITY_END"), "ENTITY_END must be stripped");

    assert.strictEqual(acTaskCard.keys, "", "Auto-Cards OC Task Card keys must be cleared immediately on completion");
    assert.strictEqual(acTaskCard.entry, "", "Auto-Cards OC Task Card entry must be cleared immediately on completion");
    console.log("   ✔ Test 5 passed: Optimize Context routes prompt via SysTask card, deactivates Thought Card, and preserves same-line ENTITY_END");
}

// Test 6: Optimize Context multi-branch classification preserves full untruncated JellyFish schemas across ALL presets
{
    for (const preset of ["standard", "lite", "authoring"]) {
        const { sandbox, ctx, cards, callHook } = createEnv();
        sandbox.info.useCacheEfficient = true;
        sandbox.info.maxChars = 8000;

        vm.runInContext("EntityCards().API.toggle(true);", ctx);
        callHook("context", "World Lore:\nRecent Story:\nThe Obsidian Rose Syndicate rules the docks.", false);
        callHook("output", "The rain falls.");

        const ecCfg = cards.find(c => c.type === "SysConfig" && c.title.startsWith("Entity Cards"));
        assert(ecCfg, "Entity Cards SysConfig card must exist immediately");
        assert.strictEqual(ecCfg.title, "Entity Cards [ON]");
        ecCfg.entry = ecCfg.entry
            .replace(/Auto-select preset by model:\s*true/i, "Auto-select preset by model: false")
            .replace(/Active Preset:\s*\w+/i, "Active Preset: " + preset);

        // Request untyped /ec card
        sandbox.info.actionCount = 2;
        sandbox.history.push({ text: "/ec The Obsidian Rose Syndicate", type: "do" });
        callHook("input", "/ec The Obsidian Rose Syndicate");
        callHook("context", "World Lore:\nRecent Story:\nThe Obsidian Rose Syndicate rules the docks.\n> /ec The Obsidian Rose Syndicate", false);
        callHook("output", "");

        const acTaskCard = cards.find(c => c.title === "Auto-Cards Task — do not edit");
        assert(acTaskCard && acTaskCard.entry.length > 0, `OC Task Card must be active for preset=${preset}`);
        assert.strictEqual(acTaskCard.type, "SysTask");
        if (preset === "standard" || preset === "authoring") {
            assert(acTaskCard.entry.length > 2000,
                `Full untruncated ${preset} multi-branch prompt must NOT be sliced at 2000 chars (got ${acTaskCard.entry.length})`);
        }
        assert(acTaskCard.entry.trimEnd().endsWith("</SYSTEM>"),
            `OC Task Card for preset=${preset} must end cleanly with </SYSTEM>`);
        assert(acTaskCard.entry.includes("if (entityType is 'Person')") && acTaskCard.entry.includes("else if (entityType is 'Organization')"),
            `OC Task Card for preset=${preset} must preserve exact JellyFish multi-type branches`);
    }
    console.log("   ✔ Test 6 passed: Multi-branch Optimize Context prompts preserve full untruncated JellyFish schemas across standard, lite, and authoring presets");
}

// Test 7: Optimize Context multi-turn continuation & toggling Optimize Context OFF cleans up Task Card
{
    const { sandbox, cards, callHook } = createEnv();
    sandbox.info.useCacheEfficient = true;
    sandbox.info.maxChars = 8000;

    sandbox.history.push({ text: "/ec Neo Tokyo -loc", type: "do" });
    callHook("input", "/ec Neo Tokyo -loc");
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo.\n> /ec Neo Tokyo -loc", false);
    callHook("output", "");

    // Turn 2: Continue -> AI outputs partial YAML WITHOUT ENTITY_END
    sandbox.info.actionCount = 2;
    sandbox.history.push({ text: "", type: "continue" });
    callHook("input", "");
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo.\n", false);

    callHook("output", `ENTITY_BEGIN
entity: Neo Tokyo
type: Location
category: Megacity
atmosphere: Perpetual neon haze blankets the lower wards.`);

    // Turn 3: Continue -> verify OC Task Card includes previously generated fields inside <SYSTEM>
    sandbox.info.actionCount = 3;
    sandbox.history.push({ text: "", type: "continue" });
    callHook("input", "");
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo.\n", false);

    const acTaskCard = cards.find(c => c.title === "Auto-Cards Task — do not edit");
    assert(acTaskCard.entry.includes("Complete or continue this entry"), "Turn 2+ OC Task Card must include continuation header");
    assert(acTaskCard.entry.includes("category: Megacity"), "Turn 2+ OC Task Card must include previously generated fields");
    assert(acTaskCard.entry.trimEnd().endsWith("</SYSTEM>"), "Continuation OC Task Card must close </SYSTEM>");

    // Toggle Optimize Context OFF -> OC Task Card must deactivate
    sandbox.info.useCacheEfficient = false;
    callHook("context", "World Lore:\nRecent Story:\nYou arrive in Neo Tokyo.\n", false);
    assert.strictEqual(acTaskCard.keys, "", "Toggling useCacheEfficient=false must clear OC Task Card keys");
    assert.strictEqual(acTaskCard.entry, "", "Toggling useCacheEfficient=false must clear OC Task Card entry");
    console.log("   ✔ Test 7 passed: Multi-turn OC continuation & toggling Optimize Context OFF verified");
}

// Test 8: Classic mode (/ec -m classic) routes Classic Auto-Cards prompt via SysTask card under Optimize Context
{
    const { sandbox, cards, callHook } = createEnv();
    sandbox.info.useCacheEfficient = true;
    sandbox.info.maxChars = 8000;
    sandbox.history = [
        { text: "The long journey across the northern wastes begins.", type: "story" },
        { text: "You enter the ancient citadel of Valdris.", type: "story" }
    ];

    callHook("input", "/ec -m classic");
    callHook("context", "World Lore:\nRecent Story:\nYou enter the ancient citadel of Valdris.", false);
    callHook("output", "");

    const ecCfg = cards.find(c => c.type === "SysConfig" && c.title.startsWith("Entity Cards"));
    assert(ecCfg && ecCfg.title === "Entity Cards [OFF]", "In classic mode, Entity Cards companion card stays [OFF] and preserved");

    sandbox.info.actionCount = 2;
    sandbox.history.push({ text: "/ac Valdris", type: "do" });
    callHook("input", "/ac Valdris");
    callHook("context", "World Lore:\nRecent Story:\nYou enter the ancient citadel of Valdris.\n> /ac Valdris", false);
    callHook("output", "");

    sandbox.info.actionCount = 3;
    sandbox.history.push({ text: "", type: "continue" });
    callHook("input", "");
    callHook("context", "World Lore:\nRecent Story:\nYou enter the ancient citadel of Valdris.\n", false);

    const taskCard = cards.find(c => c.title === "Auto-Cards Task — do not edit");
    assert(taskCard && taskCard.type === "SysTask" && taskCard.keys.length > 0, "Classic mode must activate Auto-Cards Task card under Optimize Context");
    assert(taskCard.entry.startsWith("// Auto-Cards OC") && taskCard.entry.includes("Valdris") && taskCard.entry.includes("<SYSTEM>"),
        "Classic Task Card must carry the Valdris generation prompt");
    console.log("   ✔ Test 8 passed: Classic mode routes Classic Auto-Cards prompt via SysTask card under Optimize Context");
}

// Test 9: /ec Molly -p and prefix flags (-p Molly) parse cleanly across AI Dungeon Say/Do/Story modes
{
    const cases = [
        { input: '\n> You say, "/ec Molly -p."\n', expectedTitle: "Molly", expectedType: "Person" },
        { input: '\n> You say, “/ec Molly -p!”\n', expectedTitle: "Molly", expectedType: "Person" },
        { input: '\n> You /ec Molly -p.\n', expectedTitle: "Molly", expectedType: "Person" },
        { input: '/ec "Molly" -p', expectedTitle: "Molly", expectedType: "Person" },
        { input: '/ec Molly –p', expectedTitle: "Molly", expectedType: "Person" },
        { input: '/ec Molly —person.', expectedTitle: "Molly", expectedType: "Person" },
        { input: '/ec -loc Neo-Tokyo', expectedTitle: "Neo-Tokyo", expectedType: "Location" },
        { input: '/ec -p Molly', expectedTitle: "Molly", expectedType: "Person" },
        { input: '/ec --person Molly', expectedTitle: "Molly", expectedType: "Person" },
        { input: '/ec -who Molly', expectedTitle: "Molly", expectedType: "Person" },
        { input: '/ec -t Excalibur', expectedTitle: "Excalibur", expectedType: "Thing" },
        { input: '\n> Joe says, "/ec -p Molly."\n', expectedTitle: "Molly", expectedType: "Person" },
        { input: '[AI: polish] Author as Joe says, “/ec -loc Citadel!”', expectedTitle: "Citadel", expectedType: "Location" },
        { input: 'Joe says, "/ec -o Arasaka / Cyberpunk Megacorp."', expectedTitle: "Arasaka", expectedType: "Organization" },
        { input: 'Joe says, "/ec -p Molly." and winks.', expectedTitle: "Molly", expectedType: "Person" },
        { input: '/ec Spider-Man', expectedTitle: "Spider-Man", expectedType: null }
    ];

    for (const tc of cases) {
        const { sandbox, callHook } = createEnv();
        sandbox.history.push({ text: tc.input, type: "say" });
        callHook("input", tc.input);

        const pending = sandbox.state.AutoCards?.generation?.pending || [];
        assert.strictEqual(pending.length, 1, `Expected 1 pending card for input ${JSON.stringify(tc.input)}`);
        assert.strictEqual(pending[0].title, tc.expectedTitle,
            `Input ${JSON.stringify(tc.input)} produced title ${JSON.stringify(pending[0].title)} instead of ${JSON.stringify(tc.expectedTitle)}`);
        assert.strictEqual(pending[0].explicitType, tc.expectedType,
            `Input ${JSON.stringify(tc.input)} produced explicitType ${JSON.stringify(pending[0].explicitType)} instead of ${JSON.stringify(tc.expectedType)}`);
    }
    console.log("   ✔ Test 9 passed: /ec Molly -p and all Say/Do/quote/dash/prefix variants parse cleanly without creating 'Molly -P'");
}

// Test 10: Verify Person schema includes mbti field
{
    const { sandbox, callHook } = createEnv();
    sandbox.history.push({ text: "/ec Molly -p", type: "do" });
    callHook("input", "/ec Molly -p");

    const pending = sandbox.state.AutoCards?.generation?.pending || [];
    assert.strictEqual(pending.length, 1);
    const wp = pending[0];
    assert.strictEqual(wp.title, "Molly");
    assert.strictEqual(wp.explicitType, "Person");
    assert(wp.prompt.includes("mbti:"), "Pruned Person prompt must include 'mbti:' field");
    console.log("   ✔ Test 10 passed: Person schema includes mbti field");
}

// Test 11: Persistent SysConfig cards (4A): both Auto-Cards [OFF] and Entity Cards [OFF] on Turn 1,
// in-place toggling [OFF] <-> [ON] preserving custom settings & prompts
{
    const { sandbox, cards, callHook } = createEnv();
    callHook("context", "World Lore:\nRecent Story:\nYou enter the guild hall.", false);
    callHook("output", "The fire crackles.");

    const acCard = cards.find(c => c.type === "SysConfig" && c.title.startsWith("Auto-Cards"));
    const ecCard = cards.find(c => c.type === "SysConfig" && c.title.startsWith("Entity Cards"));
    assert(acCard && ecCard, "Turn 1 must create BOTH Auto-Cards and Entity Cards SysConfig cards");
    assert.strictEqual(acCard.title, "Auto-Cards [ON]");
    assert.strictEqual(ecCard.title, "Entity Cards [ON]");
    assert(acCard.entry.includes("> Enable Auto-Cards: true"), "Must show Enable Auto-Cards: true (default ON)");
    assert(!acCard.entry.includes("Disable Auto-Cards"), "Must not contain legacy Disable Auto-Cards wording");
    assert(acCard.entry.includes("> Card creation trigger: manual"), "Must show Card creation trigger: manual (default manual)");

    // Edit custom cooldown and disable in-place -> both cards preserved with [OFF] badge and cooldown=12 preserved
    acCard.entry = acCard.entry
        .replace("> Enable Auto-Cards: true", "> Enable Auto-Cards: false")
        .replace("> Minimum turns cooldown for new cards: 28", "> Minimum turns cooldown for new cards: 12");
    sandbox.info.actionCount = 2;
    callHook("context", "World Lore:\nRecent Story:\nYou order ale.", false);
    callHook("output", "The innkeeper pours a mug.");

    assert.strictEqual(sandbox.state.AutoCards.config.doAC, false);
    assert.strictEqual(sandbox.state.AutoCards.config.addCardCooldown, 12, "Custom cooldown must survive disable");
    assert.strictEqual(acCard.title, "Auto-Cards [OFF]");
    assert.strictEqual(ecCard.title, "Entity Cards [OFF]");
    assert.strictEqual(cards.filter(c => c.type === "SysConfig").length, 2, "Neither SysConfig card may be deleted on disable");

    // Re-enable in-place -> both cards preserved with [ON] badge and cooldown=12 preserved
    acCard.entry = acCard.entry.replace("> Enable Auto-Cards: false", "> Enable Auto-Cards: true");
    sandbox.info.actionCount = 3;
    callHook("context", "World Lore:\nRecent Story:\nYou rest.", false);
    callHook("output", "Silence falls.");

    assert.strictEqual(sandbox.state.AutoCards.config.doAC, true);
    assert.strictEqual(sandbox.state.AutoCards.config.addCardCooldown, 12);
    assert.strictEqual(acCard.title, "Auto-Cards [ON]");
    assert.strictEqual(ecCard.title, "Entity Cards [ON]");
    assert.strictEqual(cards.filter(c => c.type === "SysConfig").length, 2, "Must never duplicate SysConfig cards on enable");
    console.log("   ✔ Test 11 passed: Persistent SysConfig cards & in-place [OFF] <-> [ON] toggle preserve all settings");
}

// Test 12: UI Card Duplication cleanup, lore collision guard, and 6B deleted-card auto-respawn
{
    const { sandbox, cards, callHook } = createEnv();
    callHook("context", "Story begins.", false);
    callHook("output", "Opening.");

    const acCard = cards.find(c => c.type === "SysConfig" && c.title.startsWith("Auto-Cards"));
    acCard.entry = acCard.entry
        .replace("> Minimum turns cooldown for new cards: 28", "> Minimum turns cooldown for new cards: 19");
    sandbox.info.actionCount = 2;
    callHook("context", "Story turn 2.", false);
    callHook("output", "Turn 2.");

    // Add a fake same-name Lore Card ("Organization" type) + simulate UI "Duplicate Card" of Auto-Cards [ON]
    const loreCard = {
        type: "Organization",
        title: "Auto-Cards",
        keys: "auto-cards,guild",
        entry: "A merchant cartel specializing in printed tarot.",
        description: ""
    };
    cards.push(loreCard);
    cards.push({ ...acCard }); // exact duplicate

    sandbox.info.actionCount = 3;
    callHook("context", "Story turn 3.", false);
    callHook("output", "Turn 3.");

    assert.strictEqual(cards.filter(c => c.type === "SysConfig" && c.title.startsWith("Auto-Cards")).length, 1,
        "UI duplicate Auto-Cards [ON] must be auto-deleted");
    assert.strictEqual(cards.includes(loreCard), true, "Same-name Organization lore card must NOT be deleted or overwritten");
    assert.strictEqual(loreCard.title, "Auto-Cards");
    assert.strictEqual(loreCard.type, "Organization");

    // Test 6B: Player accidentally deletes Auto-Cards [ON] -> next turn auto-respawns it from state.AutoCards with cooldown=19
    const acIdx = cards.findIndex(c => c.type === "SysConfig" && c.title.startsWith("Auto-Cards"));
    cards.splice(acIdx, 1);
    sandbox.info.actionCount = 4;
    callHook("context", "Story turn 4.", false);
    callHook("output", "Turn 4.");

    const respawned = cards.find(c => c.type === "SysConfig" && c.title.startsWith("Auto-Cards"));
    assert(respawned, "6B: Deleted SysConfig card must auto-respawn on next turn");
    assert.strictEqual(respawned.title, "Auto-Cards [ON]");
    assert(respawned.entry.includes("> Minimum turns cooldown for new cards: 19"), "6B: Respawned card must retain settings from state");
    console.log("   ✔ Test 12 passed: UI duplicate cleanup, lore collision guard, and 6B auto-respawn verified");
}

// Test 13: Manual Card Creation Trigger mode (--manual / --scan / --next)
{
    const { sandbox, cards, callHook } = createEnv();
    sandbox.info.maxChars = 16000;

    // Enable Entity Cards in manual trigger mode
    callHook("input", "/ec --manual");
    const manualOut = callHook("output", "");
    assert(manualOut.includes("/EC trigger -> Card creation trigger set to: manual"), `Expected trigger msg, got: ${manualOut}`);

    // Enable Auto-Cards via SysConfig card
    sandbox.info.actionCount = 2;
    callHook("context", "World Lore:\nRecent Story:\nOpening.", false);
    callHook("output", "Done.");
    const acCard = cards.find(c => c.type === "SysConfig" && c.title.startsWith("Auto-Cards"));
    assert(acCard.entry.includes("> Card creation trigger: manual"), "SysConfig card must reflect manual trigger");
    assert(acCard.entry.includes("> Enable Auto-Cards: true"), "SysConfig card must be enabled by default");

    // Seed candidate & force cooldown = 0 -> in manual mode, spontaneous generation MUST NOT fire!
    sandbox.state.AutoCards.generation.cooldown = 0;
    sandbox.state.AutoCards.database.titles.candidates.push(["Admiral Vance", 1, 2, 3]);

    sandbox.info.actionCount = 4;
    callHook("input", "I look around the bridge.");
    callHook("context", "World Lore:\nRecent Story:\nAdmiral Vance reviewed the star charts carefully.", false);
    assert.strictEqual(Object.keys(sandbox.state.AutoCards.generation.workpiece).length, 0,
        "Manual trigger mode must NOT hijack story turns even when cooldown === 0 and candidates exist");
    const storyOut = callHook("output", "The viewport flickered with distant stars.");
    assert(storyOut.includes("viewport flickered"), "Normal story output must pass through untouched in manual mode");

    // Run /ec --scan (-s): must list Admiral Vance cleanly without triggering generation
    sandbox.info.actionCount = 5;
    callHook("input", "/ec --scan");
    callHook("context", "World Lore:\nRecent Story:\nThe viewport flickered.", false);
    const scanOut = callHook("output", "");
    assert(scanOut.includes("/EC scan -> Status: Enabled | Trigger: manual"), `Expected scan header, got: ${scanOut}`);
    assert(scanOut.includes("Admiral Vance"), `Expected Admiral Vance in --scan output, got: ${scanOut}`);
    assert(scanOut.includes("mentions: 3"), `Expected mentions count in --scan output, got: ${scanOut}`);
    assert.strictEqual(sandbox.state.AutoCards.generation.pending.length, 0, "--scan must be read-only");

    // Run /ec --next (-n): must queue Admiral Vance immediately
    sandbox.info.actionCount = 6;
    sandbox.history.push({ text: "/ec --next", type: "do" });
    callHook("input", "/ec --next");
    assert.strictEqual(sandbox.state.AutoCards.generation.pending.length, 1, "--next must queue top candidate");
    assert.strictEqual(sandbox.state.AutoCards.generation.pending[0].title, "Admiral Vance");
    callHook("context", "World Lore:\nRecent Story:\nAdmiral Vance reviewed the star charts.\n> /ec --next", false);
    assert.strictEqual(sandbox.state.AutoCards.generation.workpiece.title, "Admiral Vance",
        "--next must launch generation of top candidate on demand");

    // Switch back to --auto -> spontaneous generation fires again
    sandbox.state.AutoCards.generation.workpiece = {};
    sandbox.state.AutoCards.generation.pending = [];
    sandbox.info.actionCount = 7;
    callHook("input", "/ec --auto");
    const autoOut = callHook("output", "");
    assert(autoOut.includes("/EC trigger -> Card creation trigger set to: auto"));
    console.log("   ✔ Test 13 passed: Manual trigger mode (--manual), /ec --scan, /ec --next, and --auto verified");
}

// =========================================================================
// Test 14: Possessive-place guard & constructCard trigger-key deduplication
// =========================================================================
{
    const { sandbox, callHook } = createEnv();
    sandbox.info.maxChars = 16000;
    sandbox.history = [{ text: "You step onto the quiet cobblestones.", type: "story" }];
    callHook("input", "/ec --on");
    callHook("output", "");
    callHook("context", "Init", false);
    const AC = sandbox.AutoCards();

    assert.strictEqual(sandbox.state.AutoCards.config.filterPossessivePlaces, true,
        "filterPossessivePlaces should default to true");

    // Possessive place name must not be queued as a candidate
    sandbox.state.AutoCards.generation.workpiece = {};
    sandbox.state.AutoCards.generation.pending = [];
    sandbox.state.AutoCards.database.titles.candidates = [];
    sandbox.state.AutoCards.generation.cooldown = 0;

    sandbox.history.push({ text: "You walk into Garrick's Tavern.", type: "continue" });
    sandbox.history.push({ text: "The hearth inside Garrick's Tavern crackles.", type: "continue" });
    sandbox.history.push({ text: "Lanterns sway above Garrick's Tavern.", type: "continue" });
    for (let t = 5; t <= 9; t++) {
        sandbox.history.push({ text: `Quiet moment ${t} by the cobblestones.`, type: "continue" });
    }
    sandbox.info.actionCount = 9;
    callHook("context", "World Lore:\nRecent Story:\nQuiet moment 9 by the cobblestones.", false);

    assert.strictEqual(sandbox.state.AutoCards.generation.pending.length, 0,
        "Possessive place 'Garrick's Tavern' must not be queued as a candidate");
    assert(!sandbox.state.AutoCards.generation.workpiece.title,
        `Possessive place 'Garrick's Tavern' must not start generation, got: ${sandbox.state.AutoCards.generation.workpiece.title}`);
    const possessiveCandidates = sandbox.state.AutoCards.database.titles.candidates.map(c => c[0]);
    assert(!possessiveCandidates.includes("Garrick's Tavern") && !possessiveCandidates.includes("Garrick"),
        `Possessive place 'Garrick's Tavern' must not enter candidates database, got: ${possessiveCandidates}`);

    // A later non-possessive mention of 'Garrick' must be allowed
    sandbox.history.push({ text: "You see Garrick wipe down the oak counter.", type: "continue" });
    sandbox.history.push({ text: "The patrons watch Garrick nod toward the back room.", type: "continue" });
    sandbox.history.push({ text: "Behind the bar, Garrick slides a brass key across the oak.", type: "continue" });
    for (let t = 13; t <= 17; t++) {
        sandbox.history.push({ text: `Quiet moment ${t} in the common room.`, type: "continue" });
    }
    sandbox.info.actionCount = 17;
    callHook("context", "World Lore:\nRecent Story:\nQuiet moment 17 in the common room.", false);

    const garrickWorkpiece = sandbox.state.AutoCards.generation.workpiece.title;
    const garrickPending = sandbox.state.AutoCards.generation.pending.map(c => c.title);
    const garrickCandidates = sandbox.state.AutoCards.database.titles.candidates.map(c => c[0]);
    assert(garrickWorkpiece === "Garrick" || garrickPending.includes("Garrick") || garrickCandidates.includes("Garrick"),
        `Expected 'Garrick' to be allowed in non-possessive actions, got workpiece=${garrickWorkpiece}, pending=${garrickPending}, candidates=${garrickCandidates}, lastParsed=${sandbox.state.AutoCards.database.titles.lastActionParsed}, banned=${sandbox.state.AutoCards.database.titles.banned}`);

    // constructCard trigger-key deduplication
    const elena = AC.API.buildCard("Elena", "A scout.", "character", "elena, vanguard, scout");
    assert(elena && elena.keys.includes("vanguard"), "First card should keep all keys");

    const marcus = AC.API.buildCard("Marcus", "A captain.", "character", "marcus, vanguard, scout");
    assert.strictEqual(marcus.keys, "marcus",
        `Expected colliding keys to be stripped leaving 'marcus', got: ${marcus.keys}`);

    const shadow = AC.API.buildCard("Shadow", "A phantom.", "character", "vanguard, scout");
    assert.strictEqual(shadow.keys, "Shadow",
        `Expected all-colliding keys to fall back to title 'Shadow', got: ${shadow.keys}`);

    // System cards (SysConfig / SysTask) must remain untouched by key deduplication
    const sysProbe = AC.API.buildCard("SysTaskProbe", "task", "SysTask", "vanguard, scout");
    assert(sysProbe && sysProbe.keys === "vanguard, scout",
        `System card keys must remain untouched, got: ${sysProbe && sysProbe.keys}`);

    console.log("   ✔ Test 14 passed: Possessive-place guard & constructCard trigger-key deduplication verified");
}

// =========================================================================
// Test 15: TimeLoop card rewind & optional Piggyback mode (/ec --piggyback)
// =========================================================================
{
    const { sandbox, callHook } = createEnv();
    sandbox.info.maxChars = 16000;
    sandbox.info.useCacheEfficient = true;
    sandbox.storyCards.push({
        title: "Current Loop",
        keys: "current loop",
        type: "timeloop",
        entry: "Loop #: 1\nAnchor: Inn",
        description: ""
    });
    callHook("input", "/ec --on");
    callHook("output", "");
    callHook("context", "World Lore:\nRecent Story:\nLoop 1 begins.", false);
    const AC = sandbox.AutoCards();

    assert.strictEqual(sandbox.state.AutoCards.config.rewindOnTimeLoop, true,
        "rewindOnTimeLoop should default to true");
    assert.strictEqual(sandbox.state.AutoCards.config.piggybackMode, false,
        "piggybackMode should default to false");

    // Build a loop-1 card and a [Sealed] card
    AC.API.buildCard("Kael", "A ferryman met in loop 1.", "character", "kael");
    AC.API.buildCard("Secret Pact", "[Sealed] Permanent lore.", "lore", "secret pact");
    assert(sandbox.storyCards.some(c => c.title === "Kael"), "Expected Kael card in loop 1");

    // Advance Current Loop to Loop #: 2 -> Kael should rewind, Secret Pact should stay
    const loopCard = sandbox.storyCards.find(c => c.title === "Current Loop");
    loopCard.entry = "Loop #: 2\nAnchor: Inn";
    sandbox.info.actionCount = 2;
    callHook("context", "World Lore:\nRecent Story:\nYou wake back at the inn.", false);

    assert(!sandbox.storyCards.some(c => c.title === "Kael"),
        "Expected loop-1 auto-card Kael to be rewound on Loop #: 2");
    assert(sandbox.storyCards.some(c => c.title === "Secret Pact"),
        "Expected [Sealed] card to survive time-loop rewind");

    // Enable piggyback mode via CLI
    sandbox.info.actionCount = 3;
    callHook("input", "/ec --piggyback");
    const pbOnOut = callHook("output", "");
    assert(pbOnOut.includes("/EC piggyback -> Piggyback mode set to: on"),
        `Expected piggyback on confirmation, got: ${pbOnOut}`);
    assert.strictEqual(sandbox.state.AutoCards.config.piggybackMode, true);

    // Queue Lyra via /ec "Lyra" -p -> context mounts piggyback prompt on SysTask
    sandbox.info.actionCount = 4;
    callHook("input", '/ec "Lyra" -p');
    callHook("output", "");
    sandbox.info.actionCount = 5;
    callHook("context", "World Lore:\nRecent Story:\nLyra studies the sea chart.", false);
    const taskCard = sandbox.storyCards.find(c => c.type === "SysTask");
    assert(taskCard && taskCard.entry.includes("# THIS TURN'S STORY CARD FOR Lyra"),
        `Expected piggyback prompt in SysTask card, got: ${taskCard && taskCard.entry}`);
    assert(taskCard.entry.includes("(card = `"),
        "Expected piggyback prompt to instruct (card = `...`) tag");

    // LLM replies with piggyback tag + story prose -> tag stripped, Lyra card created
    const storyOut = callHook("output", "(card = `Lyra is a sharp-eyed cartographer.`)\n\nShe unrolls the parchment across the table.");
    assert.strictEqual(storyOut.trim(), "She unrolls the parchment across the table.",
        `Expected (card = ...) tag stripped from story output, got: ${storyOut}`);
    const lyraCard = sandbox.storyCards.find(c => c.title === "Lyra");
    assert(lyraCard && lyraCard.entry.includes("Lyra is a sharp-eyed cartographer."),
        `Expected Lyra card created from piggyback output, got: ${lyraCard && lyraCard.entry}`);
    assert.strictEqual(taskCard.entry, "", "Expected SysTask card cleared after piggyback output");

    // Disable piggyback mode via CLI
    sandbox.info.actionCount = 6;
    callHook("input", "/ec --piggyback off");
    const pbOffOut = callHook("output", "");
    assert(pbOffOut.includes("/EC piggyback -> Piggyback mode set to: off"),
        `Expected piggyback off confirmation, got: ${pbOffOut}`);
    assert.strictEqual(sandbox.state.AutoCards.config.piggybackMode, false);

    console.log("   ✔ Test 15 passed: TimeLoop card rewind & optional Piggyback mode (/ec --piggyback) verified");
}

// =========================================================================
// Test 16: /ec redo matches cards without {title: ...} via trigger keys or underscore/partial titles
// =========================================================================
{
    const { sandbox, callHook } = createEnv();
    sandbox.info.maxChars = 16000;
    callHook("context", "Init", false);
    sandbox.state.AutoCards.config.doAC = true;

    // EC cards with first_name_last_name title, first_name in triggers, NO {title: ...} in entry
    sandbox.storyCards.push({
        title: "Elena_Vance",
        keys: "elena, elena_vance",
        type: "Person",
        entry: "A quiet archivist who keeps ledgers in the cellar.",
        description: "{updates: true, limit: 3200}"
    });
    sandbox.storyCards.push({
        title: "first_name last_name",
        keys: "first_name",
        type: "Person",
        entry: "A mysterious traveler with no title header.",
        description: "{updates: true, limit: 3200}"
    });

    sandbox.info.actionCount = 2;
    const redoIn1 = callHook("input", "/ec redo elena");
    const redoOut1 = callHook("output", "");
    const redoMsg1 = redoIn1 + "\n" + redoOut1;
    assert(redoMsg1.includes("Success!"),
        `Expected /ec redo elena to match Elena_Vance via trigger key, got: ${redoMsg1}`);
    assert(/elena[\s_]vance/i.test(sandbox.state.AutoCards.generation.pending[0].title),
        `Expected redo to preserve Elena Vance title, got: ${sandbox.state.AutoCards.generation.pending[0].title}`);

    // Abort first pending redo so we can test the second card
    sandbox.info.actionCount = 3;
    callHook("input", "/ec --abort");
    callHook("output", "");

    sandbox.info.actionCount = 4;
    const redoIn2 = callHook("input", "/ec redo first_name");
    const redoOut2 = callHook("output", "");
    const redoMsg2 = redoIn2 + "\n" + redoOut2;
    assert(redoMsg2.includes("Success!"),
        `Expected /ec redo first_name to match 'first_name last_name', got: ${redoMsg2}`);
    assert(/first[\s_]name last[\s_]name/i.test(sandbox.state.AutoCards.generation.pending[0].title),
        `Expected redo to preserve first_name last_name title, got: ${sandbox.state.AutoCards.generation.pending[0].title}`);

    // Unquoted multi-word Given Surname redo (/ec redo Given Surname)
    sandbox.info.actionCount = 5;
    callHook("input", "/ec --abort");
    callHook("output", "");
    sandbox.storyCards.push({
        title: "Marcus Vance",
        keys: "Marcus Vance",
        type: "Person",
        entry: "A veteran dockmaster.",
        description: "{updates: true, limit: 3200}"
    });
    sandbox.info.actionCount = 6;
    const redoIn3 = callHook("input", "/ec redo Marcus Vance");
    const redoOut3 = callHook("output", "");
    const redoMsg3 = redoIn3 + "\n" + redoOut3;
    assert(redoMsg3.includes("Success!"),
        `Expected unquoted /ec redo Marcus Vance to succeed, got: ${redoMsg3}`);
    assert.strictEqual(sandbox.state.AutoCards.generation.pending[0].title, "Marcus Vance");

    console.log("   ✔ Test 16 passed: /ec redo matches cards without {title: ...} via trigger keys & underscore/partial titles");
}

// =========================================================================
// Test 17: /ec --redo non-EC guard & /ec --convert (-c) with --notes (-N)
// =========================================================================
{
    const { sandbox, callHook } = createEnv();
    sandbox.info.maxChars = 16000;
    callHook("context", "Init", false);
    callHook("output", "");

    sandbox.storyCards.push({
        title: "Mira Solis",
        keys: "mira, mira solis",
        type: "character",
        entry: "A clockmaker with brass spectacles.",
        description: "Secretly repairs forbidden automatons."
    });
    sandbox.storyCards.push({
        title: "Gideon",
        keys: "gideon",
        type: "Person",
        entry: "{ Entity: Gideon\nA dockside guard.\n}",
        description: "{updates: true, limit: 3200}"
    });

    // 1. /ec --redo on non-EC card must refuse cleanly and keep card intact
    sandbox.info.actionCount = 2;
    const redoErr = callHook("input", "/ec --redo Mira Solis") + "\n" + callHook("output", "");
    assert(redoErr.includes("non-Entity-Cards Story Card already exists"),
        `Expected non-EC error on /ec --redo, got: ${redoErr}`);
    assert(redoErr.includes("--convert"), "Error should suggest --convert");
    assert(sandbox.storyCards.some(c => c.title === "Mira Solis" && c.entry === "A clockmaker with brass spectacles."),
        "Non-EC card must remain untouched after refused redo");

    // 2. /ec --convert on already-EC card must refuse cleanly
    sandbox.info.actionCount = 3;
    const convEcErr = callHook("input", "/ec --convert Gideon") + "\n" + callHook("output", "");
    assert(convEcErr.includes("already an Entity-Cards card"),
        `Expected already-EC error on /ec --convert Gideon, got: ${convEcErr}`);

    // 3. /ec -c "Mira Solis" -N converts non-EC card and includes Notes in prompt
    sandbox.info.actionCount = 4;
    const convOk = callHook("input", '/ec -c "Mira Solis" -N') + "\n" + callHook("output", "");
    assert(convOk.includes("/EC convert {Mira Solis} -> Success!"),
        `Expected /ec -c -N to succeed, got: ${convOk}`);
    const pendingMira = sandbox.state.AutoCards.generation.pending[0];
    assert(pendingMira && pendingMira.title === "Mira Solis", "Expected Mira Solis queued for conversion");
    assert(pendingMira.prompt.includes("Secretly repairs forbidden automatons."),
        `Expected -N/--notes to include card description in prompt, got: ${pendingMira.prompt}`);
    assert(sandbox.storyCards.some(c => c.title === "Orig: Mira Solis" && c.keys === "" && c.description.includes("{triggers: mira, mira solis}") && c.entry === "A clockmaker with brass spectacles."),
        "Expected original non-EC card archived as 'Orig: Mira Solis' with triggers moved to Notes");

    console.log("   ✔ Test 17 passed: /ec --redo non-EC guard & /ec --convert (-c) with --notes (-N) verified");
}

// =====================================================================
// Test 18: Multi-Name Person Keys, *Focus / (*Nickname), -k & -L
// =====================================================================
{
    const { sandbox, callHook } = createEnv();
    sandbox.info.maxChars = 16000;
    sandbox.info.actionCount = 1;
    callHook("context", "Story begins.", false);
    callHook("output", "");

    // 1. Multi-name Person card: full name first, then expanded First variants, <= 100 chars
    sandbox.info.actionCount = 2;
    callHook("input", '/ec "Marcus Vale" -p');
    const marcusPending = sandbox.state.AutoCards.generation.pending.pop();
    assert(marcusPending && marcusPending.title === "Marcus Vale", "Expected Marcus Vale pending");
    assert(marcusPending.keys.startsWith("Marcus Vale,Marcus "),
        `Expected full name first then expanded Marcus, got: ${marcusPending.keys}`);
    assert(marcusPending.keys.length > 100 && marcusPending.keys.length <= 1000, `Expected extended keys 101..1000 chars, got ${marcusPending.keys.length}`);
    assert(marcusPending.description.includes(`{triggers: ${marcusPending.keys}}`), "Expected {triggers: ...} overflow backup in description");

    // 2. Non-Person multi-word card: must NOT expand first word
    sandbox.info.actionCount = 3;
    callHook("input", '/ec "Dockside Warehouse" -loc');
    const dockPending = sandbox.state.AutoCards.generation.pending.pop();
    assert(dockPending && dockPending.keys === "Dockside Warehouse",
        `Expected non-Person card not to expand 'Dockside', got: ${dockPending.keys}`);

    // 3. 4-part name + honorific + *marker + -L length
    sandbox.info.actionCount = 4;
    callHook("input", '/ec "Dr. *John Alexander Bartholomew" -p -L 1500');
    const johnPending = sandbox.state.AutoCards.generation.pending.pop();
    assert(johnPending && johnPending.title === "Dr. John Alexander Bartholomew",
        `Expected honorific preserved in title, got: ${johnPending && johnPending.title}`);
    assert(johnPending.limit === 1500, `Expected entry limit 1500, got: ${johnPending.limit}`);
    assert(johnPending.description.includes("{key: John}"),
        `Expected {key: John} tag in description, got: ${johnPending.description}`);
    assert(johnPending.keys.startsWith("Dr. John Alexander Bartholomew, John "),
        `Expected full title then John expansions, got: ${johnPending.keys}`);
    assert(johnPending.keys.length > 100 && johnPending.keys.length <= 1000, `Expected extended keys 101..1000 chars, got ${johnPending.keys.length}`);
    assert(johnPending.description.includes(`{triggers: ${johnPending.keys}}`), "Expected {triggers: ...} overflow backup in description");

    // 4. Inline (*Nickname) stripped from title, expands Nickname
    sandbox.info.actionCount = 5;
    callHook("input", '/ec "Robert Randall (*Randy) Viosca" -p');
    const randyPending = sandbox.state.AutoCards.generation.pending.pop();
    assert(randyPending && randyPending.title === "Robert Randall Viosca",
        `Expected (*Randy) stripped from title, got: ${randyPending && randyPending.title}`);
    assert(randyPending.description.includes("{key: Randy}"),
        `Expected {key: Randy} tag in description, got: ${randyPending.description}`);
    assert(randyPending.keys.startsWith("Robert Randall Viosca, Randy "),
        `Expected Randy expansions after full name, got: ${randyPending.keys}`);

    // 5. Normal (...) without * is NOT stripped from title
    sandbox.info.actionCount = 6;
    callHook("input", '/ec "Elena (Lena) Vance" -p');
    const lenaPending = sandbox.state.AutoCards.generation.pending.pop();
    assert(lenaPending && lenaPending.title === "Elena (Lena) Vance",
        `Expected normal (Lena) content preserved in title, got: ${lenaPending && lenaPending.title}`);

    // 6. -k / --keys instant regeneration & redoCard preserving {key: ...} + oldCard.type
    sandbox.storyCards.push({
        title: "Dr. John Alexander Bartholomew",
        type: "Person",
        keys: "Dr. John Alexander Bartholomew",
        entry: "{title: Dr. John Alexander Bartholomew}\nA renowned surgeon.",
        description: "{updates: true, limit: 3200} {key: John}"
    });
    sandbox.info.actionCount = 7;
    const keysOut = callHook("input", '/ec -k "Dr. John Alexander Bartholomew"') + "\n" + callHook("output", "");
    assert(keysOut.includes("/EC keys {Dr. John Alexander Bartholomew} -> Dr. John Alexander Bartholomew, John "),
        `Expected /ec -k to regenerate keys in-place, got: ${keysOut}`);
    assert(sandbox.state.AutoCards.generation.pending.length === 0,
        "Expected /ec -k not to queue any LLM generation");

    // 7. Invalid -L rejected cleanly
    sandbox.info.actionCount = 8;
    const badLenOut = callHook("input", '/ec "Silas Rourke" -p -L 50') + "\n" + callHook("output", "");
    assert(badLenOut.includes("Invalid --length"), `Expected invalid --length error, got: ${badLenOut}`);

    // 8. {triggers: ...} overflow backup survives getUsedTitles repair & restores via /ec -k after UI 100-char truncation
    const longKeys = "Lady Aurelia Vance, Aurelia , Aurelia',\"Aurelia , Aurelia., Aurelia?, Aurelia!, Aurelia;,'Aurelia ,(Aurelia , Aurelia), Aurelia:, Aurelia\",[Aurelia , Aurelia]";
    sandbox.storyCards.push({
        title: "Lady Aurelia Vance",
        type: "Person",
        keys: longKeys.slice(0, 100),
        entry: "{title: Lady Aurelia Vance}\nentity: Lady Aurelia Vance\ntype: Person\ndescription: A noblewoman.",
        description: `{triggers: ${longKeys}}\n\nAuto-Cards will contextualize these memories:\n{updates: true, limit: 3200}`
    });
    sandbox.info.actionCount = 9;
    callHook("context", "Lady Aurelia Vance arrived.", false);
    callHook("output", "");
    const aureliaAfterRepair = sandbox.storyCards.find(c => c.title === "Lady Aurelia Vance");
    assert(aureliaAfterRepair && aureliaAfterRepair.description.includes(`{triggers: ${longKeys}}`),
        `Expected {triggers: ...} preserved in Notes across getUsedTitles repair, got: ${aureliaAfterRepair && aureliaAfterRepair.description}`);
    sandbox.info.actionCount = 10;
    const restoreOut = callHook("input", '/ec -k "Lady Aurelia Vance"') + "\n" + callHook("output", "");
    assert(aureliaAfterRepair.keys === longKeys, `Expected /ec -k to restore full triggers from Notes, got: ${aureliaAfterRepair.keys}`);
    assert(restoreOut.includes(longKeys), `Expected restored keys reported, got: ${restoreOut}`);

    console.log("   ✔ Test 18 passed: Multi-name Person keys, *focus / (*nickname), {triggers:} overflow backup & restore, -k & -L verified");
}

// =========================================================================
// Test 19: titleCommentMarker ([":", "#"]), ${placeholder} guard, & -C
// =========================================================================
{
    const { sandbox, callHook } = createEnv();
    sandbox.info.maxChars = 16000;
    sandbox.info.actionCount = 1;
    callHook("context", "Story begins.", false);
    callHook("output", "");

    // 1. Colon and # title comments strip comment from card.title, {title:}, and keys while passing role context
    sandbox.info.actionCount = 2;
    callHook("input", '/ec "Christine: Step Aunt" -p');
    const christineP = sandbox.state.AutoCards.generation.pending.pop();
    assert(christineP && christineP.title === "Christine", `Expected clean base title, got: ${christineP && christineP.title}`);
    assert(christineP.keys === "Christine", `Expected keys built from baseTitle 'Christine', got: ${christineP.keys}`);
    assert(christineP.entry.includes("entity: Christine") && !christineP.entry.includes("Step Aunt"),
        `Expected entity header to use baseTitle only, got: ${christineP.entry}`);
    assert(christineP.prompt.includes("Role / Context: Step Aunt"),
        `Expected comment passed as role context in prompt, got: ${christineP.prompt}`);

    sandbox.info.actionCount = 3;
    callHook("input", '/ec "Marine # Ex girlfriend" -p');
    const marineP = sandbox.state.AutoCards.generation.pending.pop();
    assert(marineP && marineP.title === "Marine", `Expected # comment stripped from title, got: ${marineP && marineP.title}`);
    assert(marineP.keys.startsWith("Marine ") || marineP.keys.includes("Marine'"), `Expected Marine keys, got: ${marineP.keys}`);

    // 2. Colon without whitespace ("Re:Zero") must NOT split
    sandbox.info.actionCount = 4;
    callHook("input", '/ec "Re:Zero" -loc');
    const reZeroP = sandbox.state.AutoCards.generation.pending.pop();
    assert(reZeroP && reZeroP.title === "Re:Zero", `Expected Re:Zero preserved intact, got: ${reZeroP && reZeroP.title}`);

    // 3. -C / --convert-all skips EC cards & system cards, preserves originals, and is idempotent
    sandbox.storyCards.push(
        {
            title: "Christine: Step Aunt",
            type: "character",
            keys: "Christine, step, mom",
            entry: "Sam's protective step-aunt. ${playerName} is her nephew.",
            description: "**Role:** Step-aunt"
        },
        {
            title: "Carol # Step sister",
            type: "character",
            keys: "Carol, Step, Sister",
            entry: "Bratty goth stepsister.",
            description: "**Likes:** Gothic art"
        },
        {
            title: "Gideon",
            type: "Person",
            keys: "gideon",
            entry: "{title: Gideon}\nAlready an EC card.",
            description: "{updates: true, limit: 3200}"
        },
        {
            title: "Test Results",
            type: "Test",
            keys: "test_results_do_not_trigger",
            entry: "Automated test summary.",
            description: "Test results"
        }
    );
    sandbox.info.actionCount = 5;
    const convAllOut = callHook("input", "/ec -C -N -L 1200") + "\n" + callHook("output", "");
    assert(convAllOut.includes("/EC convert all -> Success! Proceed to convert 2 cards"),
        `Expected 2 non-EC cards queued by -C, got: ${convAllOut}`);
    const q = sandbox.state.AutoCards.generation.pending;
    assert(q.length === 2, `Expected 2 pending conversions, got: ${q.length}`);
    assert(q[0].title === "Christine" && q[0].limit === 1200, `Unexpected first queued card: ${JSON.stringify(q[0])}`);
    assert(q[0].prompt.includes("${playerName}"), `Expected \${playerName} placeholder preserved in prompt, got: ${q[0].prompt}`);
    assert(q[0].prompt.includes("**Role:** Step-aunt"), `Expected -N notes included in prompt`);
    assert(sandbox.storyCards.some(c => c.title === "Orig: Christine: Step Aunt" && c.keys === ""),
        "Expected Christine original card archived as Orig: with empty keys");

    // Re-running --convert --all while already pending must queue 0 duplicates
    sandbox.info.actionCount = 6;
    const convAllAgain = callHook("input", "/ec --convert --all") + "\n" + callHook("output", "");
    assert(convAllAgain.includes("There were no non-EC cards to convert"),
        `Expected idempotent 0-count on re-run of --convert --all, got: ${convAllAgain}`);

    console.log("   ✔ Test 19 passed: titleCommentMarker ([/:\\s+/, '#']), ${placeholder} guard, & -C/--convert --all verified");
}

// =========================================================================
// Test 20: Container class integration & containerizeForeignContext in onContext
// =========================================================================
{
    const { sandbox, callHook } = createEnv();
    sandbox.info.maxChars = 16000;
    assert.strictEqual(typeof sandbox.Container, "function", "Bundled Container class must be exported");

    sandbox.storyCards.push({
        type: "Bonds",
        title: "Elena",
        keys: "elena",
        entry: "> Tie: Ally\n> Standing: Trusted",
        description: ""
    });
    sandbox.storyCards.push({
        type: "Person",
        title: "Marcus",
        keys: "marcus",
        entry: "{ Entity: Marcus\nA scarred dockmaster.\n}",
        description: ""
    });

    callHook("context", "Init", false);
    callHook("output", "");
    assert.strictEqual(sandbox.state.AutoCards.config.containerizeForeignContext, false,
        "containerizeForeignContext should default to false");

    // When disabled: foreign card stays unwrapped
    const [ctxOff] = callHook("context", [
        "World Lore:",
        "> Tie: Ally\n> Standing: Trusted",
        "{ Entity: Marcus\nA scarred dockmaster.\n}",
        "",
        "Recent Story:",
        "Elena nods."
    ].join("\n"), false);
    callHook("output", "");
    assert(!ctxOff.includes("{ Bonds: Elena"), "When disabled, foreign card must not be wrapped");

    // Enable via SysConfig card -> foreign card wrapped cleanly under rewritten ECContextHeader
    const acCard = sandbox.storyCards.find(c => c.type === "SysConfig" && c.title.startsWith("Auto-Cards"));
    acCard.entry = acCard.entry.replace(
        "> Containerize foreign lore in context: false",
        "> Containerize foreign lore in context: true"
    );
    sandbox.info.actionCount = 2;
    const [ctxOn] = callHook("context", [
        "World Lore:",
        "> Tie: Ally\n> Standing: Trusted",
        "{ Entity: Marcus\nA scarred dockmaster.\n}",
        "",
        "Recent Story:",
        "Elena nods."
    ].join("\n"), false);
    assert(ctxOn.includes("Named Entities (NER):"), `Expected ECContextHeader rewrite, got:\n${ctxOn}`);
    assert(ctxOn.includes("{ Bonds: Elena\n> Tie: Ally\n> Standing: Trusted\n}"),
        `Expected foreign Bonds card wrapped in context, got:\n${ctxOn}`);
    assert(!ctxOn.includes("{ Person: Marcus"),
        "Already containerized Marcus card must not be double-wrapped");
    assert(ctxOn.endsWith("Recent Story:\nElena nods."),
        "Recent Story must remain untouched");

    sandbox.storyCards = sandbox.storyCards.filter(c => c.title !== "Elena");
    sandbox.storyCards.push(
        {
            type: "Bonds",
            title: "Bond: Elena",
            keys: "elena",
            entry: "> Name: Elena\n> Tie: Ally\n> Standing: Trusted",
            description: ""
        },
        {
            type: "Location",
            title: "The Stone Bridge",
            keys: "stone bridge",
            entry: "An ancient stone bridge spanning the river.",
            description: ""
        },
        {
            type: "Event",
            title: "The Guild Task",
            keys: "guild task",
            entry: "Deliver the sealed ledger before midnight.",
            description: ""
        },
        {
            type: "class",
            title: "Bonds Settings",
            keys: "bonds_settings_do_not_edit",
            entry: "Bonds v2 configuration settings block.",
            description: ""
        },
        {
            type: "class",
            title: "Bonds Task (do not edit)",
            keys: "bonds_task",
            entry: "Pending bonds task payload for LLM.",
            description: ""
        },
        {
            type: "class",
            title: "Inner Self Hand-over: Bonds",
            keys: "bonds_handover",
            entry: "Hand-over coordination state block.",
            description: ""
        },
        {
            type: "class",
            title: "Configure Bonds",
            keys: "cfg_bonds",
            entry: "Configure Bonds behavior options here.",
            description: ""
        }
    );
    sandbox.info.actionCount = 3;
    const [ctxBonds] = callHook("context", [
        "World Lore:",
        "> Name: Elena\n> Tie: Ally\n> Standing: Trusted",
        "An ancient stone bridge spanning the river.",
        "Deliver the sealed ledger before midnight.",
        "Bonds v2 configuration settings block.",
        "Pending bonds task payload for LLM.",
        "Hand-over coordination state block.",
        "Configure Bonds behavior options here.",
        "",
        "Recent Story:",
        "Elena crossed the bridge."
    ].join("\n"), false);
    assert(ctxBonds.includes("{ Bonds: Bond: Elena\n> Name: Elena\n> Tie: Ally\n> Standing: Trusted\n}"),
        `Expected 'Bond: Elena' wrapped in context, got:\n${ctxBonds}`);
    assert(ctxBonds.includes("{ Location: The Stone Bridge\nAn ancient stone bridge spanning the river.\n}"),
        "Expected 'The Stone Bridge' wrapped in context");
    assert(ctxBonds.includes("{ Event: The Guild Task\nDeliver the sealed ledger before midnight.\n}"),
        "Expected 'The Guild Task' wrapped in context");
    assert(!ctxBonds.includes("{ class: Bonds Settings"), "Bonds Settings must not be wrapped");
    assert(!ctxBonds.includes("{ class: Bonds Task"), "Bonds Task must not be wrapped");
    assert(!ctxBonds.includes("{ class: Inner Self Hand-over: Bonds"), "Hand-over card must not be wrapped");
    assert(!ctxBonds.includes("{ class: Configure Bonds"), "Configure Bonds must not be wrapped");

    console.log("   ✔ Test 20 passed: Container class integration & containerizeForeignContext verified");
}

// =========================================================================
// Test 21: Plot Essentials (PE) FNV-1a Cache, Auto-Skip & /ec -s --pe
// =========================================================================
{
    const { sandbox, callHook } = createEnv();
    sandbox.info.maxChars = 16000;
    sandbox.state.memory = {
        context: [
            "Setting: A rain-slicked harbor city.",
            "**Elena:** A guarded accountant at Larion Shipping.",
            "- Élodie: Quiet archivist at the Athenaeum.",
            "Marcus: Former dockmaster.",
            "{Joe: Veteran mechanic at the yard.}",
            "{Entity: {title: Ignored}}"
        ].join("\n")
    };

    sandbox.info.actionCount = 1;
    callHook("context", "Init", false);
    callHook("output", "");

    // 1. /ec -s --pe lists structured PE entities without Story Cards (excludes Setting: and Entity:)
    sandbox.info.actionCount = 2;
    const scanPeOut = callHook("input", "/ec -s --pe") + "\n" + callHook("output", "");
    assert(scanPeOut.includes("/EC scan (PE) -> Found 4 uncarded structured entities in Plot Essentials:"),
        `Expected 4 uncarded PE entities, got: ${scanPeOut}`);
    assert(scanPeOut.includes("Elena") && scanPeOut.includes("Élodie") && scanPeOut.includes("Marcus") && scanPeOut.includes("Joe"),
        `Expected Elena, Élodie, Marcus, and Joe listed, got: ${scanPeOut}`);
    assert(!scanPeOut.includes("Setting") && !scanPeOut.includes("Entity"),
        `Generic 'Setting:' / 'Entity:' headers must be excluded, got: ${scanPeOut}`);
    assert(sandbox.state.AutoCards.database.peCache.hash !== null, "Expected FNV-1a peCache.hash populated");

    // 2. Manual /ec "Elena" -p still works even though Elena is in PE
    sandbox.info.actionCount = 3;
    callHook("input", '/ec "Elena" -p');
    const elenaPending = sandbox.state.AutoCards.generation.pending.pop();
    assert(elenaPending && elenaPending.title === "Elena", "Manual /ec Elena -p must not be blocked by PE");

    // 3. Auto-mode candidate detection skips PE-defined names (Marcus) while allowing non-PE names (Silas)
    sandbox.state.AutoCards.config.cardCreationTrigger = "auto";
    sandbox.info.actionCount = 4;
    sandbox.history.push({ text: "Marcus and Silas walked down the pier.", type: "story" });
    callHook("output", "Marcus and Silas walked down the pier.");
    const cands = sandbox.state.AutoCards.database.titles.candidates.map(c => c[0].toLowerCase());
    assert(!cands.includes("marcus"), `Auto-mode should skip PE-defined Marcus, got candidates: ${cands}`);

    // 4. Editing PE updates peCache.hash and invalidates memoized cache immediately
    const oldHash = sandbox.state.AutoCards.database.peCache.hash;
    sandbox.state.memory.context += "\nSilas: Dockside bartender.";
    sandbox.info.actionCount = 5;
    const scanPe2 = callHook("input", "/ec -s --pe") + "\n" + callHook("output", "");
    assert(sandbox.state.AutoCards.database.peCache.hash !== oldHash, "Expected peCache.hash to update when PE changes");
    assert(scanPe2.includes("Silas"), `Expected newly added Silas in PE scan, got: ${scanPe2}`);

    // 5. /ec --skip-pe off/on & Configure Auto-Cards card setting toggle skipPlotEssentialsEntities
    sandbox.info.actionCount = 6;
    const peOffOut = callHook("input", "/ec --skip-pe off") + "\n" + callHook("output", "");
    assert(peOffOut.includes("Skip Plot Essentials entities set to: off"), `Expected --skip-pe off confirmation, got: ${peOffOut}`);
    assert.strictEqual(sandbox.state.AutoCards.config.skipPlotEssentialsEntities, false);
    const cfgAfterOff = sandbox.storyCards.find(c => c.type === "SysConfig" && c.title.startsWith("Auto-Cards"));
    assert(cfgAfterOff && cfgAfterOff.entry.includes("> Skip Plot Essentials entities: false"), "Expected Configure Auto-Cards synced to false");

    // Editing Configure Auto-Cards directly flips it back on
    cfgAfterOff.entry = cfgAfterOff.entry.replace(
        "> Skip Plot Essentials entities: false",
        "> Skip Plot Essentials entities: true"
    );
    sandbox.info.actionCount = 7;
    callHook("context", "Story continues.", false);
    callHook("output", "");
    assert.strictEqual(sandbox.state.AutoCards.config.skipPlotEssentialsEntities, true, "Expected Configure Auto-Cards edit to set skipPlotEssentialsEntities=true");

    sandbox.info.actionCount = 8;
    const peToggleOut = callHook("input", "/ec --skip-pe") + "\n" + callHook("output", "");
    assert(peToggleOut.includes("Skip Plot Essentials entities set to: off"), `Expected bare --skip-pe to toggle off, got: ${peToggleOut}`);
    sandbox.info.actionCount = 9;
    const peOnOut = callHook("input", "/ec --skip-pe on") + "\n" + callHook("output", "");
    assert(peOnOut.includes("Skip Plot Essentials entities set to: on"), `Expected --skip-pe on confirmation, got: ${peOnOut}`);
    assert.strictEqual(sandbox.state.AutoCards.config.skipPlotEssentialsEntities, true);

    console.log("   ✔ Test 21 passed: PE FNV-1a cache, auto-skip, /ec -s --pe, & --skip-pe [on|off] verified");
}

// =========================================================================
// Test 22: Permissive Manual/Convert Titles, (*nick1, nick2, *nick3), *"Big John", & Orig: Guard
// =========================================================================
{
    const { sandbox, callHook } = createEnv();
    sandbox.info.maxChars = 16000;
    sandbox.info.actionCount = 1;
    callHook("context", "Story begins.", false);
    callHook("output", "");

    // 1. Multi-item (*nick1, nick2, *nick3) strips (...) and extracts only *-marked items
    sandbox.info.actionCount = 2;
    callHook("input", '/ec "Robert (*nick1, nick2, *nick3) Viosca" -p');
    const nickP = sandbox.state.AutoCards.generation.pending.pop();
    assert(nickP && nickP.title === "Robert Viosca", `Expected (*) comment stripped, got: ${nickP && nickP.title}`);
    assert(nickP.description.includes("{key: nick1, nick3}"), `Expected {key: nick1, nick3}, got: ${nickP.description}`);
    assert(!nickP.description.includes("nick2"), `Unmarked nick2 should not be a focus key, got: ${nickP.description}`);

    // 2. Hidden (*Big John) and visible *"Big John" preserve multi-word phrase without splitting "Big"
    sandbox.info.actionCount = 3;
    callHook("input", '/ec "Johnathan (*Big John) Smith" -p');
    const bigJohnHidden = sandbox.state.AutoCards.generation.pending.pop();
    assert(bigJohnHidden && bigJohnHidden.title === "Johnathan Smith", `Got: ${bigJohnHidden && bigJohnHidden.title}`);
    assert(bigJohnHidden.keys.includes("Big John") && !bigJohnHidden.keys.split(",").includes("Big"),
        `Expected verbatim 'Big John' without standalone 'Big', got: ${bigJohnHidden.keys}`);

    sandbox.info.actionCount = 4;
    callHook("input", `/ec 'Marcus *"Big Mac" Vance' -p`);
    const bigMacVis = sandbox.state.AutoCards.generation.pending.pop();
    assert(bigMacVis && bigMacVis.title === "Marcus Big Mac Vance", `Got: ${bigMacVis && bigMacVis.title}`);
    assert(bigMacVis.keys.includes("Big Mac") && !bigMacVis.keys.split(",").includes("Big"),
        `Expected verbatim 'Big Mac' without standalone 'Big', got: ${bigMacVis.keys}`);

    // 3. Permissive 1-char & #digit manual cards survive subsequent getUsedTitles turns intact
    sandbox.storyCards.push(
        { title: "Q", type: "Person", keys: "Q", entry: "{title: Q}\nentity: Q\ntype: Person", description: "{updates: true, limit: 3200}" },
        { title: "#1", type: "Person", keys: "#1", entry: "{title: #1}\nentity: #1\ntype: Person", description: "{updates: true, limit: 3200}" },
        { title: "Behind door #5", type: "Location", keys: "Behind door #5", entry: "{title: Behind door #5}\nentity: Behind door #5\ntype: Location", description: "{updates: true, limit: 3200}" }
    );
    sandbox.info.actionCount = 5;
    callHook("context", "Q and #1 stood Behind door #5.", false);
    callHook("output", "");
    assert(sandbox.storyCards.some(c => c.title === "Q" && c.entry.includes("{title: Q}")), "Expected 1-char card Q to survive getUsedTitles");
    assert(sandbox.storyCards.some(c => c.title === "#1" && c.entry.includes("{title: #1}")), "Expected #1 to survive getUsedTitles");
    assert(sandbox.storyCards.some(c => c.title === "Behind door #5" && c.entry.includes("{title: Behind door #5}")), "Expected Behind door #5 to survive getUsedTitles");

    // 4. --convert --all skips "# Notes", ": Divider", and "---", while converting "Dock #4"
    sandbox.storyCards.push(
        { title: "# Notes", type: "character", keys: "", entry: "Just scenario notes.", description: "" },
        { title: ": Divider", type: "character", keys: "", entry: "Section break.", description: "" },
        { title: "---", type: "character", keys: "", entry: "Line break.", description: "" },
        { title: "Dock #4", type: "location", keys: "Dock #4", entry: "A rainy cargo dock.", description: "" },
        { title: "Orig: Legacy", type: "character", keys: "", entry: "Old backup.", description: "{triggers: Legacy}" }
    );
    sandbox.info.actionCount = 6;
    const convAllOut = callHook("input", "/ec -C") + "\n" + callHook("output", "");
    assert(convAllOut.includes("Success!"), `Expected -C to convert Dock #4, got: ${convAllOut}`);
    const convTitles = sandbox.state.AutoCards.generation.pending.map(p => p.title);
    assert(convTitles.includes("Dock #4"), `Expected Dock #4 queued, got: ${convTitles}`);
    assert(!convTitles.some(t => t.includes("Notes") || t.includes("Divider") || t === "---"),
        `Comment/punctuation cards must be skipped by -C, got: ${convTitles}`);

    // 5. Orig: cards cannot be matched as "Orig" or converted via -c
    sandbox.info.actionCount = 7;
    const origConvOut = callHook("input", '/ec -c "Orig: Legacy"') + "\n" + callHook("output", "");
    assert(origConvOut.includes("Cannot convert protected or system Story Card"),
        `Expected Orig: card conversion blocked, got: ${origConvOut}`);

    // 6. /ec --ooc [on|off] toggles ignoreOocBlocks & syncs Configure Auto-Cards
    sandbox.info.actionCount = 8;
    const oocOffOut = callHook("input", "/ec --ooc off") + "\n" + callHook("output", "");
    assert(oocOffOut.includes("Ignore OOC blocks in title scan set to: off"), `Expected --ooc off confirmation, got: ${oocOffOut}`);
    assert.strictEqual(sandbox.state.AutoCards.config.ignoreOocBlocks, false);
    const acCfgOoc = sandbox.storyCards.find(c => c.type === "SysConfig" && c.title.startsWith("Auto-Cards"));
    assert(acCfgOoc && acCfgOoc.entry.includes("> Ignore OOC blocks in title scan: false"), "Expected Configure Auto-Cards synced to false");
    sandbox.info.actionCount = 9;
    const oocOnOut = callHook("input", "/ec --ooc on") + "\n" + callHook("output", "");
    assert(oocOnOut.includes("Ignore OOC blocks in title scan set to: on"), `Expected --ooc on confirmation, got: ${oocOnOut}`);
    assert.strictEqual(sandbox.state.AutoCards.config.ignoreOocBlocks, true);

    console.log("   ✔ Test 22 passed: Permissive titles, (*nick1, nick2, *nick3), *\"Big John\", Orig: guard, & --ooc verified");
}

// =====================================================================
// Test 23: Compression loop guard, {updates: false}, [OFF] title toggle, Archive & custom group preservation
// =====================================================================
{
    const { sandbox, callHook } = createEnv();
    callHook("context", "Opening scene.");
    const acCfg = sandbox.storyCards.find(c => c.type === "SysConfig" && c.title.startsWith("Auto-Cards"));
    assert(acCfg, "Expected Auto-Cards SysConfig card");

    // 1. Bare /ec reports status without toggling; --disable / --enable / --off / --on control state explicitly
    const bareOn = callHook("input", "/ec") + "\n" + callHook("output", "");
    assert(bareOn.includes("Status: Enabled [ON]"), `Expected bare /ec status [ON], got: ${bareOn}`);
    assert.strictEqual(sandbox.state.AutoCards.config.doAC, true, "Bare /ec must NOT toggle EC OFF");
    const offCliOut = callHook("input", "/ec --disable") + "\n" + callHook("output", "");
    assert(offCliOut.includes("Entity-Cards is now [OFF]"), `Expected /ec --disable confirmation, got: ${offCliOut}`);
    assert.strictEqual(sandbox.state.AutoCards.config.doAC, false, "Expected EC disabled after /ec --disable");
    const bareOff = callHook("input", "/ec") + "\n" + callHook("output", "");
    assert(bareOff.includes("Status: Disabled [OFF]"), `Expected bare /ec status [OFF], got: ${bareOff}`);
    assert.strictEqual(sandbox.state.AutoCards.config.doAC, false, "Bare /ec must NOT toggle EC ON");
    const onOut = callHook("input", "/ec --enable") + "\n" + callHook("output", "");
    assert(onOut.includes("Entity-Cards is now [ON]"), `Expected /ec --enable confirmation, got: ${onOut}`);
    assert.strictEqual(sandbox.state.AutoCards.config.doAC, true, "Expected EC enabled after /ec --enable");
    const frozenNotes = "{updates: false, limit: 1750}\n- " + "Old memory detail about the harbor warehouse. ".repeat(50).trim();
    sandbox.storyCards.push({
        type: "Location",
        title: "Old Dock",
        keys: "old dock",
        entry: "{title: Old Dock}\nA weathered wooden pier.",
        description: frozenNotes
    });
    // 2. Oversized compression output gets FIFO-trimmed + cooldown-guarded (no infinite loop)
    // Note: validateMemoryLimit clamps limit to 1750..9900, so fixture memories exceed 1750 chars
    const bigMemCard = {
        type: "Person",
        title: "Garrick",
        keys: "garrick",
        entry: "{title: Garrick}\nA stubborn blacksmith.",
        description: "{updates: true, limit: 1750}\n- " + [
            "Alpha first memory about forging iron blades at the north gate before winter arrived. ".repeat(10).trim(),
            "Beta second memory about arguing with the captain over steel prices and river barge delays. ".repeat(10).trim(),
            "Gamma third memory about repairing the watchtower hinge while sparks drifted across the yard. ".repeat(10).trim()
        ].join("\n- ")
    };
    sandbox.storyCards.push(bigMemCard);
    sandbox.info.actionCount = 3;
    callHook("context", "Recent Story:\nWe walk past the Old Dock while Garrick hammers iron.");
    assert.strictEqual(sandbox.state.AutoCards.compression.titleKey, "garrick",
        "{updates: false} Old Dock must be skipped AND Garrick must start compression");
    // Simulate LLM returning a non-shrunk summary exceeding limit (1750 chars)
    sandbox.state.AutoCards.compression.lastConstructIndex = sandbox.state.AutoCards.compression.oldMemoryBank.length - 1;
    const oversizedSummary = "Garrick still remembers forging blades at the north gate and arguing with the captain over iron prices while waiting for the delayed supply caravan to arrive before winter storms shut down the mountain pass. ".repeat(10).trim();
    callHook("output", oversizedSummary);
    assert.strictEqual(sandbox.state.AutoCards.compression.titleKey, "", "Compression must finish cleanly");
    assert(sandbox.state._ac_comp_cooldowns && sandbox.state._ac_comp_cooldowns.garrick > 3, "Expected per-card compression cooldown set");
    // Next turn must NOT immediately re-enter compression loop
    sandbox.info.actionCount = 4;
    callHook("context", "Recent Story:\nGarrick checks the furnace.");
    assert.strictEqual(sandbox.state.AutoCards.compression.titleKey, "", "Cooldown must prevent immediate compression re-loop");

    // 3. Auto-Cards [OFF] title toggle disables EC & aborts pending compression
    sandbox.state.AutoCards.compression.titleKey = "garrick";
    sandbox.state.AutoCards.compression.vanityTitle = "Garrick";
    acCfg.title = "Auto-Cards [OFF]";
    sandbox.info.actionCount = 5;
    callHook("context", "Recent Story:\nQuiet turn.");
    assert.strictEqual(sandbox.state.AutoCards.config.doAC, false, "Renaming title to [OFF] must disable EC");
    assert.strictEqual(sandbox.state.AutoCards.compression.titleKey, "", "Disabling EC must abort pending compression");
    assert.strictEqual(acCfg.title, "Auto-Cards [OFF]");

    // Re-enable via title toggle [ON]
    acCfg.title = "Auto-Cards [ON]";
    sandbox.info.actionCount = 6;
    callHook("context", "Recent Story:\nAnother turn.");
    assert.strictEqual(sandbox.state.AutoCards.config.doAC, true, "Renaming title to [ON] must re-enable EC");

    // 4. Converting a custom non-entity group ("Relationships") archives Orig: into "Archive" and keeps new card in "Relationships"
    sandbox.storyCards.push({
        type: "Relationships",
        title: "Alice x Bob",
        keys: "alice, bob",
        entry: "Close rivals who slowly trust each other.",
        description: "Met at the academy."
    });
    sandbox.info.actionCount = 7;
    const convRel = callHook("input", '/ec -c "Alice x Bob" -N') + "\n" + callHook("output", "");
    assert(convRel.includes("/EC convert {Alice x Bob} -> Success!"), `Expected custom group convert to succeed, got: ${convRel}`);
    const origRel = sandbox.storyCards.find(c => c.title === "Orig: Alice x Bob");
    assert(origRel, "Expected Orig: Alice x Bob backup card");
    assert.strictEqual(origRel.type, "Archive", "Expected original archived under type 'Archive'");
    assert.strictEqual(origRel.keys, "", "Expected archived original keys cleared");
    assert(origRel.description.includes("{orig_type: Relationships}"), `Expected orig_type saved in Notes, got: ${origRel.description}`);
    assert(origRel.description.includes("{triggers: alice, bob}"), `Expected triggers saved in Notes, got: ${origRel.description}`);
    const pendingRel = sandbox.state.AutoCards.generation.pending.find(p => p.title === "Alice x Bob");
    assert(pendingRel && pendingRel.type === "Relationships",
        `Expected converted card kept in custom group 'Relationships', got: ${JSON.stringify(pendingRel)}`);

    console.log("   ✔ Test 23 passed: Compression loop guard, {updates: false}, [OFF] title toggle, Archive & custom group preservation verified");
}

// =====================================================================
// Test 24: Memory limit clamping (1750..9900), Archive immunity, & --on/--off idempotency
// =====================================================================
{
    const { sandbox, callHook } = createEnv({
        storyCards: [
            {
                type: "Archive",
                title: "Orig: Archived Person",
                keys: "",
                entry: "An archived character entry that must never be re-converted or updated.",
                description: "{orig_type: person} {triggers: archived, person}"
            }
        ],
        history: [{ text: "The archived person is mentioned in passing.", type: "story" }]
    });

    callHook("input", "/ec --on");
    callHook("output", "");
    callHook("context", "Init", false);
    const AC = sandbox.AutoCards();

    // 1. Card memory bank preferred length clamps <1750 -> 1750 and >9900 -> 9900 via Configure Auto-Cards
    const cfgCard = sandbox.storyCards.find(c => c.type === "SysConfig" && /Auto-Cards/i.test(c.title));
    assert(cfgCard, "Expected Configure Auto-Cards SysConfig card");
    cfgCard.entry = cfgCard.entry.replace(/(>\s*Card memory bank preferred length:\s*)\d+/i, "$1200");
    sandbox.info.actionCount = 2;
    callHook("context", "Story", false);
    assert.strictEqual(sandbox.state.AutoCards.config.defaultMemoryLimit, 1750, "Expected memory limit <1750 clamped to 1750");
    cfgCard.entry = cfgCard.entry.replace(/(>\s*Card memory bank preferred length:\s*)\d+/i, "$125000");
    sandbox.info.actionCount = 3;
    callHook("context", "Story", false);
    assert.strictEqual(sandbox.state.AutoCards.config.defaultMemoryLimit, 9900, "Expected memory limit >9900 clamped to 9900");

    // 2. Archive card is immune to --convert-all
    sandbox.info.actionCount = 4;
    const convAll = callHook("input", "/ec --convert-all") + "\n" + callHook("output", "");
    assert(convAll.includes("There were no non-EC cards to convert"), `Archive card must be skipped by --convert-all, got: ${convAll}`);

    // 3. --off/--disable and --on/--enable idempotency
    sandbox.info.actionCount = 5;
    const off1 = callHook("input", "/ec --off") + "\n" + callHook("output", "");
    const off2 = callHook("input", "/ec --disable") + "\n" + callHook("output", "");
    assert(off1.includes("[OFF]") && off2.includes("[OFF]"), "Repeated --off/--disable must remain [OFF] cleanly");
    assert.strictEqual(sandbox.state.AutoCards.config.doAC, false);
    sandbox.info.actionCount = 6;
    const on1 = callHook("input", "/ec --on") + "\n" + callHook("output", "");
    const on2 = callHook("input", "/ec --enable") + "\n" + callHook("output", "");
    assert(on1.includes("[ON]") && on2.includes("[ON]"), "Repeated --on/--enable must remain [ON] cleanly");
    assert.strictEqual(sandbox.state.AutoCards.config.doAC, true);

    console.log("   ✔ Test 24 passed: Memory limit clamping, Archive immunity, & --on/--off idempotency verified");
}

// =====================================================================
// Test 25: Canonical /entity-cards & runtime --alias <name|reset>
// =====================================================================
{
    const { sandbox, callHook } = createEnv({ history: [{ text: "Start.", type: "story" }] });
    callHook("input", "/entity-cards --on");
    callHook("output", "");
    const setOut = callHook("input", "/entity-cards --alias cards") + "\n" + callHook("output", "");
    assert(setOut.includes("Active alias set to /cards"), `Expected /cards confirmation, got: ${setOut}`);
    const cardsStatus = callHook("input", "/cards") + "\n" + callHook("output", "");
    assert(cardsStatus.includes("Status: Enabled [ON]"), `Expected /cards status, got: ${cardsStatus}`);
    const rstOut = callHook("input", "/entity-cards --alias reset") + "\n" + callHook("output", "");
    assert(rstOut.includes("Reset aliases to default: /ec, /ac"), `Expected reset confirmation, got: ${rstOut}`);
    const ecStatus = callHook("input", "/ec") + "\n" + callHook("output", "");
    assert(ecStatus.includes("Status: Enabled [ON]"), `Expected /ec restored after reset, got: ${ecStatus}`);
    console.log("   ✔ Test 25 passed: Canonical /entity-cards & runtime --alias <name|reset> verified");
}

console.log("\n==================================================================");
console.log("  🎉 ALL 25 ENTITY-CARDS CONTENT & SYSCONFIG TESTS PASSED (100%)");
console.log("==================================================================\n");
