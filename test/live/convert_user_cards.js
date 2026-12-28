"use strict";

const assert = require("assert");
const path = require("path");
const {
    getRepoBuildMeta,
    sendTurn,
    runSuite
} = require("aid-testlib/live");

const EC_ROOT = path.resolve(__dirname, "../..");

const SYNTHETIC_USER_CARDS = [
    {
        title: "Nora: Harbor Pilot",
        type: "character",
        keys: "Nora, pilot, harbor, captain",
        value: "{Nora is a seasoned harbor pilot in her late thirties with weathered hands, a salt-stained oilskin coat, and a brass compass she never parts with.}",
        description: "**Name:** Nora\n**Role:** Harbor Pilot\n**Personality:** Calm under pressure, dry wit, fiercely loyal to her crew.\n**Notes:** Knows every hidden shoal in Larion Bay."
    },
    {
        title: "Bram # Dock Foreman",
        type: "character",
        keys: "foreman, pier, union, dock",
        value: "{Bram is a broad-shouldered dock foreman with iron-gray muttonchops and a booming voice that carries over foghorns.}",
        description: "**Name:** Bram\n**Role:** Dock Foreman\n**Motivation:** Keeps the night-shift loaders safe and paid on time."
    },
    {
        title: "Tessa: Night Courier",
        type: "character",
        keys: "Tessa, courier, messenger",
        value: "{Tessa is a nimble courier who rides a battered courier bike through Larion's rain-slicked alleys after midnight.}",
        description: "**Name:** Tessa\n**Role:** Night Courier\n**Traits:** Observant, fast on her feet, distrusts precinct brass."
    }
];

const OPENING_PROMPT = [
    "You stand on Pier 4 beneath a flickering sodium lamp as rain sweeps across Larion Bay.",
    "Nora checks the tide tables while Bram shouts orders to the night shift, and Tessa wheels her mud-splattered bike up the gangplank with a sealed manifest."
].join("\n\n");

async function main() {
    const libPath = path.join(EC_ROOT, "src/library.js");
    const meta = getRepoBuildMeta(EC_ROOT, libPath);

    console.log("==================================================================");
    console.log("  LIVE TEST: --convert (-C) + --notes (-N) + --length (-L) (Synthetic Cards)");
    console.log("==================================================================");

    await runSuite("EC --convert Synthetic Cards (Live Draft)", {
        meta,
        testbed: {
            key: "ec_convert_user_cards",
            title: "[TEST-EC-Convert] Synthetic Story Cards",
            prompt: OPENING_PROMPT,
            hooks: {
                sharedLibrary: libPath,
                onInput: path.join(EC_ROOT, "src/input.js"),
                onModelContext: path.join(EC_ROOT, "src/context.js"),
                onOutput: path.join(EC_ROOT, "src/output.js")
            }
        }
    }, async ({ client, adv, step }) => {
        await step("Import 3 synthetic non-EC Story Cards onto draft adventure", async () => {
            for (const c of SYNTHETIC_USER_CARDS) {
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
            for (const c of SYNTHETIC_USER_CARDS) {
                assert(cards.some(sc => sc.title === c.title), `Missing imported card ${c.title}`);
            }
        });

        await step("/ec -C -N -L 1200 (archive Orig: + clean base title + clean triggers)", async () => {
            await sendTurn(client, adv.id, adv.shortId, "/ec -C -N -L 1200");
            let cards = [];
            for (let t = 0; t < 12; t++) {
                await sendTurn(client, adv.id, adv.shortId, "", "continue");
                cards = await client.getStoryCards(adv.shortId);
                const convertedCount = SYNTHETIC_USER_CARDS.filter(origSpec => {
                    const base = origSpec.title.split(/:\s+|#/)[0].trim();
                    return cards.some(c => c.title === base && /\{updates:\s*(?:true|false),\s*limit:\s*\d+\}/i.test(c.description || ""));
                }).length;
                if (convertedCount >= SYNTHETIC_USER_CARDS.length) break;
            }

            for (const origSpec of SYNTHETIC_USER_CARDS) {
                const base = origSpec.title.split(/:\s+|#/)[0].trim();
                const orig = cards.find(c => c.title === `Orig: ${origSpec.title}`);
                const conv = cards.find(c => c.title === base && /\{updates:\s*(?:true|false),\s*limit:\s*\d+\}/i.test(c.description || ""));
                assert(orig, `Expected archived backup card "Orig: ${origSpec.title}"`);
                assert((orig.keys || "").trim() === "", `Expected archived card keys cleared, got: ${orig.keys}`);
                assert((orig.description || "").includes(`{triggers: ${origSpec.keys}}`),
                    `Expected original triggers saved in Notes, got: ${orig.description}`);
                assert(conv, `Expected converted EC card "${base}"`);
                assert((conv.keys || "").toLowerCase().includes(base.toLowerCase()),
                    `Expected "${base}" in converted keys, got: ${conv.keys}`);
                assert((conv.value || "").includes(`{title: ${base}}`),
                    `Expected "{title: ${base}}" in converted value, got: ${conv.value}`);
                console.log(`  [${base} Converted] title="${conv.title}", len=${(conv.value || "").length}, keys=${conv.keys}`);
            }

            // Re-running --convert --all must be idempotent (0 new cards queued)
            await sendTurn(client, adv.id, adv.shortId, "/ec --convert --all");
            const afterCards = await client.getStoryCards(adv.shortId);
            assert(afterCards.length === cards.length, `Expected idempotent --convert --all, card count changed ${cards.length} -> ${afterCards.length}`);
        });

        console.log("\n  ✔ All 3 synthetic Story Cards converted cleanly with Orig: backups!");
    });
}

main().catch(err => {
    console.error("\n  ✖ Synthetic card conversion live test FAILED:", err);
    process.exit(1);
});
