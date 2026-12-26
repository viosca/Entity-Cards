"use strict";

/**
 * Option 2 Live Draft Cascade:
 *   Host Draft: Entity-Cards (feat/context-containerization)
 *   Attached Published Siblings: AID-Modules (jHwEbn7_bYGC), Inner-Entity (bL_qS9DsI5wI), BONDS (RepPsnDwdRkg)
 *
 * Verifies coexistence, enabling `Containerize foreign lore in context: true`,
 * and that BONDS cards remain intact without false hand-edit triggers.
 */

const assert = require("assert");
const path = require("path");
const {
    REGRESSION_PROMPT,
    getRepoBuildMeta,
    sendTurn,
    findCard,
    assertCard,
    runSuite
} = require("aid-testlib/live");

const EC_ROOT = path.resolve(__dirname, "../..");
const SIBLINGS = [
    { name: "AID-Modules", shortId: "jHwEbn7_bYGC" },
    { name: "Inner-Entity", shortId: "bL_qS9DsI5wI" },
    { name: "BONDS", shortId: "RepPsnDwdRkg" }
];

async function main() {
    const libPath = path.join(EC_ROOT, "src/library.js");
    const meta = getRepoBuildMeta(EC_ROOT, libPath);

    console.log("==================================================================");
    console.log("  LIVE DRAFT CASCADE (Option 2): EC Draft + AM + IE + BONDS");
    console.log("==================================================================");

    await runSuite("EC Draft + AM + IE + BONDS Containerization", {
        meta,
        testbed: {
            key: "ec_bonds_container",
            title: "[TEST-Container] Entity-Cards + BONDS",
            prompt: REGRESSION_PROMPT,
            hooks: {
                sharedLibrary: libPath,
                onInput: path.join(EC_ROOT, "src/input.js"),
                onModelContext: path.join(EC_ROOT, "src/context.js"),
                onOutput: path.join(EC_ROOT, "src/output.js")
            }
        }
    }, async ({ client, bed, adv, step }) => {
        console.log(`  Draft Adventure: ${adv.shortId} (Scenario: ${bed.hostId})`);

        await step("Attach published AM, IE, and BONDS slots", async () => {
            for (const s of SIBLINGS) {
                try {
                    await client.attachAdventureScript(adv.shortId, s.shortId);
                    console.log(`   Attached ${s.name} (${s.shortId})`);
                } catch (e) {
                    console.log(`   (Note: ${s.name} attach skipped/already attached: ${e.message})`);
                }
            }
        });

        await step("Warm up turn & seed BONDS-style + SysConfig toggle", async () => {
            await sendTurn(client, adv.id, adv.shortId, "You step into the rain-slicked alley near the warehouse.");
            const acCard = await assertCard(client, adv.shortId, /^Auto-Cards\s*\[/i, "Expected Auto-Cards SysConfig card");
            const acText = String(acCard.value ?? acCard.entry ?? "");
            assert(acText.includes("> Containerize foreign lore in context:"), "Expected Containerize foreign lore toggle on SysConfig");

            // Enable containerizeForeignContext on SysConfig
            const nextEntry = acText.replace(
                /> Containerize foreign lore in context:\s*false/i,
                "> Containerize foreign lore in context: true"
            );
            await client.updateStoryCard(adv.shortId, acCard, { value: nextEntry });

            // Create a BONDS-style card if BONDS hasn't emitted one yet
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
                bondCard = await findCard(client, adv.shortId, /Bond.*Elena/i);
            }
            assert(bondCard, "Expected Bond: Elena card to exist");
        });

        await step("Play story turn mentioning Elena & verify Bond card integrity", async () => {
            await sendTurn(client, adv.id, adv.shortId, "Elena checks the warehouse ledger beside you.");
            const bondCard = await assertCard(client, adv.shortId, /Bond.*Elena/i, "Bond: Elena must remain intact");
            assert(!String(bondCard.entry || bondCard.value || "").startsWith("{ Bonds:"),
                "onContext wrapping must NOT mutate Bond: Elena storyCard entry");
        });

        await step("/ec -i diagnostics & /ie -i diagnostics", async () => {
            const ecDiag = await sendTurn(client, adv.id, adv.shortId, "/ec -i");
            assert(!/Error|TypeError|ReferenceError/i.test(ecDiag.lastActionText || ""), `Unexpected error in /ec -i: ${ecDiag.lastActionText}`);
            const ieDiag = await sendTurn(client, adv.id, adv.shortId, "/ie -i");
            assert(!/Error|TypeError|ReferenceError/i.test(ieDiag.lastActionText || ""), `Unexpected error in /ie -i: ${ieDiag.lastActionText}`);
        });
    });
}

main().catch(err => {
    console.error("\n❌ Live cascade test FAILED:", err.message || err);
    process.exit(1);
});
