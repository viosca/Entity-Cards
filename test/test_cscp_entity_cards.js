#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ROOT_DIR = path.resolve(__dirname, "..");
const LIB_PATH = path.join(ROOT_DIR, "src", "library.js");
const ecCode = fs.readFileSync(LIB_PATH, "utf8");

// Path to aid-modules library artifact
const aidModulesLibPath = path.resolve(__dirname, "../../aid-modules/library-aid-modules.js");
const cscpClientPath = path.resolve(__dirname, "../../aid-modules/src/cscp-client.js");

console.log("==================================================================");
console.log("  TEST SUITE: Entity-Cards CSCP Capability Yielding & Multi-VM");
console.log("  Target: " + LIB_PATH);
console.log("==================================================================");

function createSlotVM(sharedCards, sharedInfo, sharedHistory, slotState) {
    const sandbox = {
        log: () => {},
        console: { log: () => {}, error: console.error },
        Math, String, Array, Object, Number, RegExp, Set, Map, JSON,
        parseInt, parseFloat, isNaN, isFinite, Date,
        text: "",
        stop: false,
        history: sharedHistory,
        storyCards: sharedCards,
        info: sharedInfo,
        state: slotState,
        addStoryCard(...args) {
            let card = (args.length === 1)
                ? { title: args[0], entry: "", keys: "", type: "class", description: "" }
                : { keys: args[0], entry: args[1], type: args[2], title: args[3], description: args[4] };
            sharedCards.push(card);
            return card;
        },
        removeStoryCard(index) {
            sharedCards.splice(index, 1);
        }
    };
    sandbox.globalThis = sandbox;
    return { sandbox, ctx: vm.createContext(sandbox) };
}

// ----------------------------------------------------------------------------
// Test 1: loadCSCP() Unit Verification inside Entity-Cards
// ----------------------------------------------------------------------------
console.log("\n--- Part 1: loadCSCP() Unit Verification ---");
{
    const { sandbox, ctx } = createSlotVM([], { actionCount: 1 }, [], {});
    vm.runInContext(ecCode, ctx);

    // With no story cards, loadCSCP() returns null safely
    assert.strictEqual(typeof sandbox.loadCSCP, "function", "loadCSCP must be exported");
    assert.strictEqual(sandbox.loadCSCP(), null, "loadCSCP() must return null with empty cards");
    console.log("   ✔ loadCSCP() safely returns null when no storyCards are present");
}

// ----------------------------------------------------------------------------
// Test 2: Primary Standalone Operation with AID-Modules in Slot 1
// ----------------------------------------------------------------------------
console.log("\n--- Part 2: Primary Operation with CSCP (No Capability Collision) ---");
{
    const sharedCards = [];
    const sharedInfo = { actionCount: 1 };
    const sharedHistory = [];

    // Slot 1: AID-Modules
    const slot1 = createSlotVM(sharedCards, sharedInfo, sharedHistory, {});
    const aidModulesCode = fs.readFileSync(aidModulesLibPath, "utf8");
    vm.runInContext(aidModulesCode, slot1.ctx);
    vm.runInContext("AID.hook('context', 'Story beginning...', false)", slot1.ctx);

    // Slot 2: Entity-Cards (Standalone)
    const slot2 = createSlotVM(sharedCards, sharedInfo, sharedHistory, {});
    vm.runInContext(ecCode, slot2.ctx);

    // Execute input and context hooks
    slot2.sandbox.AutoCards("input", "A warrior approaches.");
    const [ctxOut, stopOut] = slot2.sandbox.AutoCards("context", "Recent Story:\nA warrior approaches.", false);

    assert.strictEqual(slot2.sandbox._AID_DOUBLE_ENGINE_DETECTED, false, "Double engine must NOT be detected for single instance");
    assert.strictEqual(slot2.sandbox.AutoCards._isBypassed, undefined, "AutoCards must NOT be bypassed");
    assert.strictEqual(stopOut, false, "stop flag preserved");

    // Read CSCP packet from storyCards
    const cscpPacket = vm.runInContext("loadCSCP().read()", slot2.ctx);
    assert(cscpPacket, "CSCP packet must exist on storyCards");
    assert(cscpPacket.modules["entity-cards"], "entity-cards must be registered in CSCP modules");
    assert.deepStrictEqual(cscpPacket.owners["entity-cards"].moduleName, "entity-cards", "entity-cards must own the card capability");
    assert.strictEqual(cscpPacket.collisions.length, 0, "Collisions must be zero");

    console.log("   ✔ Entity-Cards announced and claimed 'entity-cards' capability with 0 collisions");
}

// ----------------------------------------------------------------------------
// Test 3: Downstream Entity-Cards yields when Upstream Slot claims 'entity-cards'
// ----------------------------------------------------------------------------
console.log("\n--- Part 3: Capability Collision Yielding to Upstream Slot ---");
{
    const sharedCards = [];
    const sharedInfo = { actionCount: 1 };
    const sharedHistory = [];

    // Slot 1: AID-Modules
    const slot1 = createSlotVM(sharedCards, sharedInfo, sharedHistory, {});
    const aidModulesCode = fs.readFileSync(aidModulesLibPath, "utf8");
    vm.runInContext(aidModulesCode, slot1.ctx);
    vm.runInContext("AID.hook('context', 'Story beginning...', false)", slot1.ctx);

    // Slot 2: Upstream All-in-One Engine (claims both "inner-entity" and "entity-cards")
    const slot2 = createSlotVM(sharedCards, sharedInfo, sharedHistory, {});
    const loaderCode = fs.readFileSync(path.resolve(__dirname, "../../aid-modules/library-cscp-loader.js"), "utf8");
    vm.runInContext(loaderCode, slot2.ctx);
    vm.runInContext(`
        const cscp = loadCSCP();
        cscp.announce({
            name: "inner-entity",
            displayName: "Inner-Entity [All-in-One]",
            version: "2.1.0",
            buildType: "all-in-one",
            provides: ["inner-entity", "entity-cards"],
            prefix: "/ie",
            commands: ["/ie", "/ec"]
        }, { phase: "input" });
    `, slot2.ctx);

    // Slot 3: Downstream Standalone Entity-Cards loads
    const slot3 = createSlotVM(sharedCards, sharedInfo, sharedHistory, {});
    vm.runInContext(ecCode, slot3.ctx);

    // Run input hook
    const inOut = slot3.sandbox.AutoCards("input", "Player talks to vendor.");

    // Run context hook
    const [ctxOut, stopOut] = slot3.sandbox.AutoCards("context", "Recent Story:\nPlayer talks to vendor.", false);

    // Assert that Slot 3 yielded gracefully
    assert.strictEqual(slot3.sandbox._AID_DOUBLE_ENGINE_DETECTED, true, "Double engine flag must be true in globalThis");
    assert.strictEqual(slot3.sandbox.state._aid_double_engine_detected, true, "Double engine flag must be true in state");
    assert.strictEqual(slot3.sandbox.AutoCards._isBypassed, true, "Downstream AutoCards must be bypassed");
    assert(slot3.sandbox.AutoCards._bypassReason.includes("entity-cards"), "Bypass reason must mention capability yield");
    assert.strictEqual(ctxOut, "Recent Story:\nPlayer talks to vendor.", "Context text must be returned untouched");

    // Verify CSCP packet recorded the collision cleanly
    const cscpPacket = vm.runInContext("loadCSCP().read()", slot3.ctx);
    assert.strictEqual(cscpPacket.collisions.length, 1, "Exactly 1 collision recorded in CSCP packet");
    assert.strictEqual(cscpPacket.collisions[0].capability, "entity-cards");
    assert.strictEqual(cscpPacket.collisions[0].primaryModule, "inner-entity");
    assert.strictEqual(cscpPacket.collisions[0].yieldedModule, "entity-cards");

    console.log("   ✔ Downstream Entity-Cards detected collision via CSCP, yielded gracefully, and bypassed context");
}

// ----------------------------------------------------------------------------
// Test 4: CSCP v1.2 Turn Arbitration Across Multi-VM DLL Clients
// ----------------------------------------------------------------------------
console.log("\n--- Part 4: CSCP v1.2 Turn Arbitration Across Multi-VM DLL Clients ---");
{
    const sharedCards = [];
    const sharedInfo = { actionCount: 10 };
    const sharedHistory = [{ text: "Molly entered the tavern.", type: "story" }];
    const slot1State = {}; // AID-Modules
    const slot2State = {}; // Entity-Cards (Standalone)
    const slot3State = {}; // Downstream peer DLL client

    const aidModulesCode = fs.readFileSync(aidModulesLibPath, "utf8");
    const loaderCode = fs.readFileSync(path.resolve(__dirname, "../../aid-modules/library-cscp-loader.js"), "utf8");

    // Step 1: /ec -v claims cmd === "/ec" and avoids fake "aid-getopt" collision
    {
        const s1 = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot1State);
        vm.runInContext(aidModulesCode, s1.ctx);
        s1.sandbox.AID.hook("input", "/ec -v");

        const s2 = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot2State);
        vm.runInContext(ecCode, s2.ctx);
        s2.sandbox.AutoCards("input", "/ec -v");

        const s3 = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot3State);
        vm.runInContext(loaderCode, s3.ctx);
        const c3 = s3.sandbox.loadCSCP();
        c3.announce({ name: "peer-mod", version: "1.0.0", provides: ["peer-mod"] }, { phase: "input" });
        const cmd = c3.getCommand();
        assert(cmd && cmd.cmd === "/ec" && cmd.moduleName === "entity-cards", "Expected /ec command lock in CSCP packet");
        assert.strictEqual(c3.isForeignCommand(undefined, "peer-mod"), true, "Downstream peer must see /ec command lock as foreign");

        const pkt = c3.read();
        assert.strictEqual(pkt.collisions.some(c => c.capability === "aid-getopt"), false, "Bundled aid-getopt must NOT create fake cross-slot CSCP collision");
    }

    // Step 2: Manual /ec -p Molly claims card-generation priority 20; /ec -a clears task lock
    {
        sharedInfo.actionCount = 11;
        const s1 = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot1State);
        vm.runInContext(aidModulesCode, s1.ctx);
        s1.sandbox.AID.hook("input", "/ec -p Molly");

        const s2 = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot2State);
        vm.runInContext(ecCode, s2.ctx);
        s2.sandbox.AutoCards("input", "/ec -p Molly");

        const s3 = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot3State);
        vm.runInContext(loaderCode, s3.ctx);
        const c3 = s3.sandbox.loadCSCP();
        c3.announce({ name: "peer-mod", version: "1.0.0", provides: ["peer-mod"] }, { phase: "input" });
        const tsk = c3.getTask();
        assert(tsk && tsk.task === "card-generation" && tsk.priority === 20, "Manual /ec -p Molly must claim priority 20 card-generation lock");
        assert.strictEqual(c3.isForeignTask(undefined, "peer-mod"), true, "Peer must see card-generation lock as foreign");

        // Abort clears the task lock on the next turn
        sharedInfo.actionCount = 12;
        const s1Abort = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot1State);
        vm.runInContext(aidModulesCode, s1Abort.ctx);
        s1Abort.sandbox.AID.hook("input", "/ec -a");

        const s2Abort = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot2State);
        vm.runInContext(ecCode, s2Abort.ctx);
        s2Abort.sandbox.AutoCards("input", "/ec -a");

        const s3Check = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot3State);
        vm.runInContext(loaderCode, s3Check.ctx);
        assert.strictEqual(s3Check.sandbox.loadCSCP().getTask(), null, "/ec -a must clear active CSCP task lock");
    }

    // Step 3: Upstream foreign task / command forces Entity-Cards to defer spontaneous gen & preserve output
    {
        sharedInfo.actionCount = 13;
        const s1 = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot1State);
        vm.runInContext(aidModulesCode, s1.ctx);
        s1.sandbox.AID.hook("context", "Turn 13", false);

        // Warm EC config & set doAC = true, cooldown = 0 with a candidate
        const s2Warm = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot2State);
        vm.runInContext(ecCode, s2Warm.ctx);
        s2Warm.sandbox.AutoCards("input", "/ec");
        s2Warm.sandbox.AutoCards("context", "Warmup context", false);
        assert.strictEqual(slot2State.AutoCards.config.doAC, true);
        slot2State.AutoCards.generation.cooldown = 0;
        slot2State.AutoCards.database.titles.candidates.push(["Garrick", 1, 2]);
        slot2State.AutoCards.generation.workpiece = {};
        slot2State.AutoCards.generation.pending = [];

        // Turn 14: Upstream peer claims task at priority 10 before Entity-Cards runs context
        sharedInfo.actionCount = 14;
        const s1T14 = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot1State);
        vm.runInContext(aidModulesCode, s1T14.ctx);
        s1T14.sandbox.AID.hook("context", "Turn 14", false);

        const s3Peer = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot3State);
        vm.runInContext(loaderCode, s3Peer.ctx);
        const c3 = s3Peer.sandbox.loadCSCP();
        c3.announce({ name: "peer-mod", version: "1.0.0", provides: ["peer-mod"] }, { phase: "context" });
        const peerClaim = c3.claimTask("npc-thought", { moduleName: "peer-mod", priority: 10 });
        assert.strictEqual(peerClaim.granted, true);

        const s2Ctx = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot2State);
        vm.runInContext(ecCode, s2Ctx.ctx);
        s2Ctx.sandbox.AutoCards("context", "Recent Story:\nGarrick spoke.", false);
        assert.strictEqual(slot2State.AutoCards.generation.workpiece.title, undefined, "Entity-Cards must defer spontaneous gen when upstream peer holds task lock");

        const s2Out = createSlotVM(sharedCards, sharedInfo, sharedHistory, slot2State);
        vm.runInContext(ecCode, s2Out.ctx);
        const peerText = "Some peer output untouched";
        assert.strictEqual(s2Out.sandbox.AutoCards("output", peerText), peerText, "Entity-Cards must leave output untouched when foreign task lock is active");
    }

    console.log("   ✔ CSCP v1.2 Turn Arbitration (/ec cmd, card-generation prio 20, /ec -a clear, foreign yield, zero fake aid-getopt collision) verified");
}

console.log("\n==================================================================");
console.log("  🎉 ALL Entity-Cards CSCP TESTS PASSED (100% SUCCESS)");
console.log("==================================================================");
