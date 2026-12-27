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

        await step('/ec -C -N -L 1200 (convert all 3 non-EC cards, keep originals)', async () => {
            await sendTurn(client, adv.id, adv.shortId, "/ec -C -N -L 1200");
            let cards = [];
            for (let t = 0; t < 12; t++) {
                await sendTurn(client, adv.id, adv.shortId, "", "continue");
                cards = await client.getStoryCards(adv.shortId);
                const convertedCount = userCards.filter(origSpec =>
                    cards.some(c => c.title === origSpec.title && /\{updates:\s*(?:true|false),\s*limit:\s*\d+\}/i.test(c.description || ""))
                ).length;
                if (convertedCount >= userCards.length) break;
            }
            for (const origSpec of userCards) {
                const matching = cards.filter(c => c.title === origSpec.title);
                assert(matching.length >= 2, `Expected both original and converted cards for "${origSpec.title}", found ${matching.length}`);
                const orig = matching.find(c => !/\{updates:\s*(?:true|false),\s*limit:\s*\d+\}/i.test(c.description || ""));
                const conv = matching.find(c => /\{updates:\s*(?:true|false),\s*limit:\s*\d+\}/i.test(c.description || ""));
                assert(orig, `Original card "${origSpec.title}" should be preserved`);
                assert(conv, `Converted EC card "${origSpec.title}" should exist`);
                const base = origSpec.title.split(":")[0].trim();
                assert((conv.keys || "").toLowerCase().includes(base.toLowerCase()),
                    `Expected "${base}" in converted keys, got: ${conv.keys}`);
                assert((conv.value || "").includes(`entity: ${base}`),
                    `Expected "entity: ${base}" in converted value, got: ${conv.value}`);
                console.log(`  [${base} Converted] title="${conv.title}", len=${(conv.value || "").length}, keys=${conv.keys}`);
            }

            // Re-running --convert --all must be idempotent (0 new cards queued)
            await sendTurn(client, adv.id, adv.shortId, "/ec --convert --all");
            const afterCards = await client.getStoryCards(adv.shortId);
            assert(afterCards.length === cards.length, `Expected idempotent --convert --all, card count changed ${cards.length} -> ${afterCards.length}`);
        });

        console.log("\n  ✔ All 3 user Story Cards converted cleanly with originals preserved!");
    });
}

main().catch(err => {
    console.error("\n  ✖ User card conversion live test FAILED:", err);
    process.exit(1);
});
