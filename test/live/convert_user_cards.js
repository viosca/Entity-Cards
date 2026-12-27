"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const {
    getRepoBuildMeta,
    sendTurn,
    driveContinues,
    assertCard,
    runSuite
} = require("aid-testlib/live");

const EC_ROOT = path.resolve(__dirname, "../..");
const CARDS_JSON_PATH = "g:\\My Drive\\AI Dungeon\\_test\\adventure-GoV4Z5U8lg4z-story-cards-3.json";

const OPENING_PROMPT = [
    "You, Sam, just got a text from your girlfriend. Where she simultaneously breaks up with you, and admits she's been seeing other people while you've been abstaining from copopulation.",
    "",
    "Plot Essentials: Sam is a tall, dark, handsome 19-year-old male.",
    "Style: Flirty, sensual, romantic, raw and emotional."
].join("\n");

async function main() {
    const libPath = path.join(EC_ROOT, "src/library.js");
    const meta = getRepoBuildMeta(EC_ROOT, libPath);
    const userCards = JSON.parse(fs.readFileSync(CARDS_JSON_PATH, "utf8"));

    console.log("==================================================================");
    console.log("  LIVE TEST: --convert + --notes (-N) + --length (-L) on User Cards");
    console.log("==================================================================");

    await runSuite("EC --convert User Cards (Live Draft)", {
        meta,
        testbed: {
            key: "ec_convert_user_cards",
            title: "[TEST-EC-Convert] User Story Cards",
            prompt: OPENING_PROMPT,
            hooks: {
                sharedLibrary: libPath,
                onInput: path.join(EC_ROOT, "src/input.js"),
                onModelContext: path.join(EC_ROOT, "src/context.js"),
                onOutput: path.join(EC_ROOT, "src/output.js")
            }
        }
    }, async ({ client, adv, step }) => {
        await step("Import 3 user Story Cards onto draft adventure", async () => {
            for (const c of userCards) {
                await client.createStoryCard({
                    shortId: adv.shortId,
                    contentType: "adventure",
                    title: c.title,
                    keys: c.keys,
                    value: c.value,
                    type: c.type,
                    description: c.description
                });
            }
            const cards = await client.getStoryCards(adv.shortId);
            for (const c of userCards) {
                assert(cards.some(sc => sc.title === c.title), `Missing imported card ${c.title}`);
            }
        });

        await step('/ec -c "Christine: Step Aunt" -N -L 1200 (keep original + Notes + length 1200)', async () => {
            await sendTurn(client, adv.id, adv.shortId, '/ec -c "Christine: Step Aunt" -N -L 1200');
            await driveContinues(client, adv.id, adv.shortId, 6);

            const orig = await assertCard(client, adv.shortId, /^Christine: Step Aunt$/i);
            assert((orig.description || "").includes("**Core Motivation:**"), "Original Christine card should remain intact");

            const conv = await assertCard(client, adv.shortId, /^Christine Step Aunt$/i);
            assert(/\{updates:\s*(?:true|false),\s*limit:\s*\d+\}/i.test(conv.description || ""),
                `Converted Christine card missing EC metadata: ${conv.description}`);
            assert((conv.keys || "").toLowerCase().includes("christine"),
                `Expected Christine in keys, got: ${conv.keys}`);
            console.log(`  [Christine Converted] len=${(conv.value || "").length}, keys=${conv.keys}`);
            console.log((conv.value || "").slice(0, 600));
        });

        await step('/ec -c "Marine: Ex girlfriend" -N -L 1000 (keep original + Notes + length 1000)', async () => {
            await sendTurn(client, adv.id, adv.shortId, '/ec -c "Marine: Ex girlfriend" -N -L 1000');
            await driveContinues(client, adv.id, adv.shortId, 6);

            const orig = await assertCard(client, adv.shortId, /^Marine: Ex girlfriend$/i);
            assert((orig.description || "").includes("**Core Motivation:**"), "Original Marine card should remain intact");

            const conv = await assertCard(client, adv.shortId, /^Marine Ex Girlfriend$/i);
            assert(/\{updates:\s*(?:true|false),\s*limit:\s*\d+\}/i.test(conv.description || ""),
                `Converted Marine card missing EC metadata: ${conv.description}`);
            assert((conv.keys || "").toLowerCase().includes("marine"),
                `Expected Marine in keys, got: ${conv.keys}`);
            console.log(`  [Marine Converted] len=${(conv.value || "").length}, keys=${conv.keys}`);
            console.log((conv.value || "").slice(0, 600));
        });

        await step('/ec -c "Carol: Step sister" -L 800 (keep original + no Notes + length 800)', async () => {
            await sendTurn(client, adv.id, adv.shortId, '/ec -c "Carol: Step sister" -L 800');
            await driveContinues(client, adv.id, adv.shortId, 6);

            const orig = await assertCard(client, adv.shortId, /^Carol: Step sister$/i);
            assert((orig.description || "").includes("**Likes:**"), "Original Carol card should remain intact");

            const conv = await assertCard(client, adv.shortId, /^Carol Step Sister$/i);
            assert(/\{updates:\s*(?:true|false),\s*limit:\s*\d+\}/i.test(conv.description || ""),
                `Converted Carol card missing EC metadata: ${conv.description}`);
            assert((conv.keys || "").toLowerCase().includes("carol"),
                `Expected Carol in keys, got: ${conv.keys}`);
            console.log(`  [Carol Converted] len=${(conv.value || "").length}, keys=${conv.keys}`);
            console.log((conv.value || "").slice(0, 600));
        });

        console.log("\n  ✔ All 3 user Story Cards converted cleanly with originals preserved!");
    });
}

main().catch(err => {
    console.error("\n  ✖ User card conversion live test FAILED:", err);
    process.exit(1);
});
