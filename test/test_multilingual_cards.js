#!/usr/bin/env node
"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ecCode = fs.readFileSync(path.resolve(__dirname, "../src/library.js"), "utf8");

function createVM({ storyCards = [], info = {}, history = [], state = {} } = {}) {
    const sandbox = {
        storyCards,
        info,
        history,
        state,
        text: "",
        stop: false,
        log: () => {},
        console,
        addStoryCard(keys = "", entry = "", type = "class", title = "", description = "") {
            storyCards.push({ keys, entry, type, title, description });
            return storyCards.length - 1;
        },
        removeStoryCard(idx) {
            if (idx >= 0 && idx < storyCards.length) storyCards.splice(idx, 1);
        }
    };
    sandbox.globalThis = sandbox;
    const ctx = vm.createContext(sandbox);
    vm.runInContext(ecCode, ctx);
    return { sandbox, ctx };
}

function runCmd(v, cmd) {
    vm.runInContext(`AutoCards("input", ${JSON.stringify(cmd)})`, v.ctx);
    return vm.runInContext(`AutoCards("output", "")`, v.ctx);
}

console.log("==================================================================");
console.log("  TEST SUITE: Entity-Cards Multilingual Output & ecUi CLI Hooks");
console.log("==================================================================");

// 1. Default cardValueLanguage='auto' injects YAML-keys-English / values-in-es directive only when activeLang != en
{
    const cards = [];
    const state = {};
    const v = createVM({ storyCards: cards, info: { actionCount: 1, maxChars: 8000 }, history: [{ type: "story", text: "Elena enters." }], state });

    // Warm up & check default in /ec -i
    const infoOut = runCmd(v, "/ec -i");
    assert(infoOut.includes("Card Value Language: auto"), `Expected Card Value Language: auto in /ec -i, got:\n${infoOut}`);

    // English mode -> NO language directive added
    runCmd(v, '/ec "Elena" -p');
    const enPrompt = v.sandbox.state.AutoCards?.generation?.pending?.[0]?.prompt
        || v.sandbox.state.AutoCards?.generation?.workpiece?.prompt
        || "";
    assert(!enPrompt.includes("Language directive:"), "English mode must NOT add a Language directive");
    runCmd(v, "/ec -a");

    // Spanish mode via Loca-LoLa [ON] SysConfig -> injects directive keeping YAML keys + ENTITY_END in English
    cards.push({
        type: "SysConfig",
        title: "Loca-LoLa [ON]",
        keys: "",
        entry: "> Active Language: Spanish (es)\n> Language Code: es",
        description: ""
    });
    v.sandbox.AIDDict.clearCache();
    v.sandbox.info.actionCount = 2;
    runCmd(v, '/ec "Marcus" -p');
    const esPrompt = v.sandbox.state.AutoCards?.generation?.pending?.[0]?.prompt
        || v.sandbox.state.AutoCards?.generation?.workpiece?.prompt
        || "";
    assert(esPrompt.includes("Keep all YAML field keys and ENTITY_END strictly in English"), `Expected YAML English-key directive in es mode, got:\n${esPrompt}`);
    assert(esPrompt.includes("lang: es"), `Expected lang: es in directive, got:\n${esPrompt}`);
    runCmd(v, "/ec -a");

    // /ec --card-lang english disables the directive even while activeLang === 'es'
    const clOut = runCmd(v, "/ec --card-lang english");
    assert(clOut.includes("Card value language set to: english"), `Expected confirmation, got: ${clOut}`);
    v.sandbox.info.actionCount = 3;
    runCmd(v, '/ec "Darius" -p');
    const enForcedPrompt = v.sandbox.state.AutoCards?.generation?.pending?.[0]?.prompt
        || v.sandbox.state.AutoCards?.generation?.workpiece?.prompt
        || "";
    assert(!enForcedPrompt.includes("Language directive:"), "cardValueLanguage=english must suppress directive even when activeLang=es");
    runCmd(v, "/ec -a");
    console.log("   ✔ 1. cardValueLanguage auto/english prompt directive verified");
}

// 2. ecUi CLI confirmation hooks override in Spanish & fall back to exact English
{
    const cards = [
        {
            type: "SysDict",
            title: "Dict: EC CLI Test",
            keys: "",
            entry: "id: ec-cli-test\nlang: es\npriority: 30",
            description: [
                "ec.ui [es]:",
                '  cmd_abort_idle: "No hay generación en curso."',
                '  cmd_card_lang_set: "Idioma de tarjetas: {lang}"'
            ].join("\n")
        },
        {
            type: "SysConfig",
            title: "Loca-LoLa [ON]",
            keys: "",
            entry: "> Active Language: Spanish (es)\n> Language Code: es",
            description: ""
        }
    ];
    const v = createVM({ storyCards: cards, info: { actionCount: 1, maxChars: 8000 }, history: [], state: {} });
    const abortEs = runCmd(v, "/ec -a");
    assert(abortEs.includes("No hay generación en curso."), `Expected Spanish cmd_abort_idle, got: ${abortEs}`);
    const clEs = runCmd(v, "/ec --card-lang auto");
    assert(clEs.includes("Idioma de tarjetas: auto"), `Expected Spanish cmd_card_lang_set, got: ${clEs}`);

    // Switch back to English -> exact English fallback
    cards[1].entry = "> Active Language: English (en)\n> Language Code: en";
    v.sandbox.AIDDict.clearCache();
    const abortEn = runCmd(v, "/ec -a");
    assert(abortEn.includes("No card generation or compression is currently in progress."), `Expected English fallback, got: ${abortEn}`);
    console.log("   ✔ 2. ecUi CLI confirmation hooks & English fallback verified");
}

console.log("\n==================================================================");
console.log("  🎉 ALL ENTITY-CARDS MULTILINGUAL OUTPUT TESTS PASSED!");
console.log("==================================================================");
