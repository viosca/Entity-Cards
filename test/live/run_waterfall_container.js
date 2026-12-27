"use strict";

/**
 * Option 1 Live Draft Waterfall:
 *   Host Draft Bundle: AID-Modules + Entity-Cards + Inner-Entity (all from feat/context-containerization)
 *   Attached Published Sibling: BONDS (RepPsnDwdRkg)
 *
 * Tests all three unpublished builds together with BONDS in a real AI Dungeon
 * draft adventure (viewPublished: false) without publishing any scripts.
 */

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const {
    REGRESSION_PROMPT,
    getRepoBuildMeta,
    sendTurn,
    sendAndExpect,
    findCard,
    assertCard,
    runSuite
} = require("aid-testlib/live");

const EC_ROOT = path.resolve(__dirname, "../..");
const AM_LIB = path.resolve(EC_ROOT, "../aid-modules/library-aid-modules.js");
const EC_LIB = path.join(EC_ROOT, "src/library.js");
const IE_LIB = path.resolve(EC_ROOT, "../Inner-Entity/src/library.js");

async function main() {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "aid-waterfall-"));
    const bundlePath = path.join(tmpDir, "sharedLibrary.js");
    const inPath = path.join(tmpDir, "onInput.js");
    const ctxPath = path.join(tmpDir, "onModelContext.js");
    const outPath = path.join(tmpDir, "onOutput.js");

    const minifyJs = (src) => src
        .replace(/\/\*\*[\s\S]*?\*\//g, "")
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line.length > 0 && !line.startsWith("//"))
        .join("\n");
    const combinedLib = [
        minifyJs(fs.readFileSync(AM_LIB, "utf8")),
        minifyJs(fs.readFileSync(EC_LIB, "utf8")),
        minifyJs(fs.readFileSync(IE_LIB, "utf8"))
    ].join("\n");
    console.log(`  Combined bundle size: ${(Buffer.byteLength(combinedLib, "utf8") / 1024).toFixed(1)} KB`);

    new vm.Script(combinedLib, { filename: "waterfall-sharedLibrary.js" });
    fs.writeFileSync(bundlePath, combinedLib, "utf8");
    fs.writeFileSync(inPath, [
        "text = AID.input(text);",
        "text = AutoCards(\"input\", text);",
        "InnerEntity(\"input\");",
        "const modifier = (text) => ({ text });",
        "modifier(text);"
    ].join("\n"), "utf8");
    fs.writeFileSync(ctxPath, [
        "[text, stop] = AID.context(text, stop);",
        "[text, stop] = AutoCards(\"context\", text, stop);",
        "InnerEntity(\"context\");",
        "const modifier = (text) => ({ text, stop });",
        "modifier(text);"
    ].join("\n"), "utf8");
    fs.writeFileSync(outPath, [
        "text = AID.output(text);",
        "text = AutoCards(\"output\", text);",
        "InnerEntity(\"output\");",
        "const modifier = (text) => ({ text });",
        "modifier(text);"
    ].join("\n"), "utf8");

    const meta = getRepoBuildMeta(EC_ROOT, EC_LIB);

    console.log("==================================================================");
    console.log("  LIVE DRAFT WATERFALL (Option 1): AM + EC + IE Draft + BONDS");
    console.log("==================================================================");

    try {
        await runSuite("AM + EC + IE Draft + BONDS Waterfall", {
            meta,
            testbed: {
                key: "ec_am_ie_bonds_waterfall",
                title: "[TEST-Waterfall] AM + EC + IE + BONDS",
                prompt: REGRESSION_PROMPT,
                hooks: {
                    sharedLibrary: bundlePath,
                    onInput: inPath,
                    onModelContext: ctxPath,
                    onOutput: outPath
                }
            }
        }, async ({ client, bed, adv, step }) => {
            console.log(`  Draft Adventure: ${adv.shortId} (Scenario: ${bed.hostId})`);

            await step("Attach published BONDS (RepPsnDwdRkg)", async () => {
                try {
                    await client.attachAdventureScript(adv.shortId, "RepPsnDwdRkg");
                    console.log("   Attached BONDS (RepPsnDwdRkg)");
                } catch (e) {
                    console.log(`   (Note: BONDS attach skipped/already attached: ${e.message})`);
                }
            });

            await step("Warm up turn & enable foreign lore containerization", async () => {
                await sendTurn(client, adv.id, adv.shortId, "You step into the rain-slicked alley near the warehouse.");
                await assertCard(client, adv.shortId, /^System Modules/i, "Expected System Modules card from AM");
                const acCard = await assertCard(client, adv.shortId, /^Auto-Cards\s*\[/i, "Expected Auto-Cards SysConfig card");
                await assertCard(client, adv.shortId, /^Inner Entity\s*\[/i, "Expected Inner Entity SysConfig card");

                const acText = String(acCard.value ?? acCard.entry ?? "");
                assert(acText.includes("> Containerize foreign lore in context:"), "Expected Containerize foreign lore toggle");
                const nextEntry = acText.replace(
                    /> Containerize foreign lore in context:\s*false/i,
                    "> Containerize foreign lore in context: true"
                );
                await client.updateStoryCard(adv.shortId, acCard, { value: nextEntry });

                let bondCard = await findCard(client, adv.shortId, /Bond.*Elena/i);
                if (!bondCard) {
                    await client.createStoryCard({
                        shortId: adv.shortId,
                        type: "Bonds",
                        title: "Bond: Elena",
                        keys: "Elena",
                        value: "> Name: Elena\n> Tie: Ally\n> Standing: Trusted",
                        description: ""
                    });
                }
            });

            await step("Story turn mentioning Elena & verify Bond card untouched", async () => {
                await sendTurn(client, adv.id, adv.shortId, "Elena checks the warehouse ledger beside you.");
                const bondCard = await assertCard(client, adv.shortId, /Bond.*Elena/i, "Bond: Elena must remain intact");
                assert(!String(bondCard.entry || bondCard.value || "").startsWith("{ Bonds:"),
                    "onContext wrapping must NOT mutate Bond: Elena storyCard entry");
            });

            await step("Verify /aid-modules -v, /ec -i, /ie -i", async () => {
                await sendAndExpect(client, adv, "/aid-modules -v", /Active AI Dungeon Modules/);
                await sendAndExpect(client, adv, "/ec -i", /ENTITY CARDS DIAGNOSTICS/);
                await sendAndExpect(client, adv, "/ie -i", /Inner Entity Diagnostics/);
            });
        });
    } finally {
        try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}
    }
}

main().catch(err => {
    console.error("\n❌ Option 1 waterfall test FAILED:", err.stack || err.message || err);
    process.exit(1);
});
