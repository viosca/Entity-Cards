"use strict";

/**
 * Pre-Publish Live Regression for Entity-Cards (EC)
 *
 * Tests the local built src/library.js in a persistent unpublished
 * [TEST-Regression] draft scenario (viewPublished: false), keeping only the
 * latest adventure unless --keep is passed (or --ephemeral to delete on exit).
 */

const assert = require("assert");
const path = require("path");
const {
    REGRESSION_PROMPT,
    getRepoBuildMeta,
    sendTurn,
    driveContinues,
    sendAndExpect,
    findCard,
    assertCard,
    assertNoLeak,
    runSuite
} = require("aid-testlib/live");

const EC_ROOT = path.resolve(__dirname, "../..");

async function main() {
    const libPath = path.join(EC_ROOT, "src/library.js");
    const meta = getRepoBuildMeta(EC_ROOT, libPath);

    console.log("==================================================================");
    console.log("  PRE-PUBLISH REGRESSION: Entity-Cards (Live Draft)");
    console.log("==================================================================");

    await runSuite("Entity-Cards (EC)", {
        meta,
        reportPath: path.join(EC_ROOT, "TEST_RESULTS.md"),
        reportMeta: {
            unitSuites: [
                "test_aid_getopt.js",
                "test_autocards_lifecycle.js",
                "test_double_engine.js",
                "test_cscp_entity_cards.js",
                "test_card_content.js",
                "test_interop_guard.js",
                "test_fd_redirection.js"
            ]
        },
        testbed: {
            key: "ec",
            title: "[TEST-Regression] Entity-Cards",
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

        await step("/ec -v", async () => {
            const { text } = await sendAndExpect(client, adv, "/ec -v", /Entity[- ]Cards|Ver\./i);
            meta.runtimeVersion = text.replace(/^\/EC version ->\s*/i, "").trim();
        });

        await step("/ec -v >-toast (FD redirection)", async () => {
            const toastAdv = await sendTurn(client, adv.id, adv.shortId, "/ec -v >-toast");
            assert(/\/EC version ->/i.test(toastAdv.gameState?.message || ""), "Expected /EC version in gameState.message via >-toast");
        });

        await step("/ec -h", async () => {
            await sendAndExpect(client, adv, "/ec -h", "/ec");
        });

        await step("/ec -i (Do-mode -you alias)", async () => {
            await sendAndExpect(client, adv, "/ec -i", /Entity[- ]Cards|Diagnostics|Mode/i);
        });

        await step("/ec -s (scan rich opening prompt)", async () => {
            await sendAndExpect(client, adv, "/ec -s", /scan/i);
        });

        await step('/ec "Elena" -p (live Person card gen)', async () => {
            await sendTurn(client, adv.id, adv.shortId, '/ec "Elena" -p');
            await driveContinues(client, adv.id, adv.shortId, 6);
            await assertCard(
                client,
                adv.shortId,
                c => /Configure[\s\S]*(?:Auto-Cards|Entity\s*Cards)|^Entity\s*Cards/i.test(c.title || ""),
                "Expected Configure Auto-Cards / Entity Cards card"
            );
            const elenaCard = await assertCard(client, adv.shortId, /^Elena$/i, "Expected generated 'Elena' Story Card");
            assertNoLeak(elenaCard.value || "", [/ENTITY_BEGIN/, ">>>", "<<<"], "Sentinel/marker leaked into Elena card");
        });

        await step("post-generation continue cleanliness", async () => {
            const { text } = await sendAndExpect(client, adv, "", () => true, { type: "continue" });
            assertNoLeak(text, [/>>>/, /<<</, /ENTITY_BEGIN/, /\/ec\b/i], "Post-generation prose leaked EC markers");
        });

        await step('/ec "Valdor" -loc + /ec --abort', async () => {
            const valdorTurn = await sendTurn(client, adv.id, adv.shortId, '/ec "Valdor" -loc');
            const lastText = ((valdorTurn.actionWindow || []).slice(-1)[0] || {}).text || "";
            if (lastText.includes("100%")) {
                await sendAndExpect(client, adv, "/ec --abort", /already completed/i);
            } else {
                await sendAndExpect(client, adv, "/ec --abort", /abort/i);
                const valdor = await findCard(client, adv.shortId, /^Valdor$/i);
                assert(!valdor, "Aborted 'Valdor' card should not have been created");
            }
        });

        await step('/ec -r "Elena" (redoCard)', async () => {
            await sendTurn(client, adv.id, adv.shortId, '/ec -r "Elena"');
            await driveContinues(client, adv.id, adv.shortId, 6);
            const elenaCard = await assertCard(client, adv.shortId, /^Elena$/i);
            assert((elenaCard.value || "").trim().length > 10, "Expected Elena card populated after /ec -r");
        });

        await step('/ec "Dr. *John Alexander Bartholomew" -p -L 1200 + /ec -k', async () => {
            await sendTurn(client, adv.id, adv.shortId, '/ec "Dr. *John Alexander Bartholomew" -p -L 1200');
            await driveContinues(client, adv.id, adv.shortId, 6);
            const johnCard = await assertCard(client, adv.shortId, /^Dr\. John Alexander Bartholomew$/i);
            assert((johnCard.keys || "").startsWith("Dr. John Alexander Bartholomew,") && (johnCard.keys || "").includes("John'"),
                `Expected multi-name keys with John expansions, got: ${johnCard.keys}`);
            assert((johnCard.description || "").includes("{key: John}"),
                `Expected {key: John} in description, got: ${johnCard.description}`);
            await sendAndExpect(client, adv, '/ec -k "Dr. John Alexander Bartholomew"', /\/EC keys \{Dr\. John Alexander Bartholomew\} -> Dr\. John Alexander Bartholomew,\s*John/i);
        });

        await step('/ec "Robert Randall (*Randy) Viosca" -p (inline nickname)', async () => {
            await sendTurn(client, adv.id, adv.shortId, '/ec "Robert Randall (*Randy) Viosca" -p');
            await driveContinues(client, adv.id, adv.shortId, 6);
            const randyCard = await assertCard(client, adv.shortId, /^Robert Randall Viosca$/i);
            assert((randyCard.keys || "").startsWith("Robert Randall Viosca,") && (randyCard.keys || "").includes("Randy'"),
                `Expected Randy expansions after full name, got: ${randyCard.keys}`);
            assert((randyCard.description || "").includes("{key: Randy}"),
                `Expected {key: Randy} in description, got: ${randyCard.description}`);
        });

        await step('/ec "Marcus (*Marc) Vale" -p + --keys "Marcus Vale" (live (*nick) & --keys)', async () => {
            await sendTurn(client, adv.id, adv.shortId, '/ec "Marcus (*Marc) Vale" -p');
            await driveContinues(client, adv.id, adv.shortId, 6);
            const marcusCard = await assertCard(client, adv.shortId, /^Marcus Vale$/i);
            assert((marcusCard.keys || "").includes("Marc"), `Expected 'Marc' in Marcus Vale keys, got: ${marcusCard.keys}`);
            assert(/^\s*\{\s*Entity\s*:/i.test(marcusCard.value || ""), `Expected Marcus Vale wrapped in { Entity: ... }, got: ${(marcusCard.value || "").slice(0, 60)}`);
            await sendAndExpect(client, adv, '/ec --keys "Marcus Vale"', /\/EC keys \{Marcus Vale\} -> Marcus Vale,\s*Marc/i);
        });

        await step('/ec -c "Harbor Pier #3" -N (live --convert + Orig: backup)', async () => {
            await client.createStoryCard({
                shortId: adv.shortId,
                contentType: "adventure",
                title: "Harbor Pier #3",
                keys: "pier 3, dock",
                value: "{An old wooden pier jutting into Larion Bay.}",
                description: "Smugglers meet here at low tide.",
                type: "location"
            });
            await sendTurn(client, adv.id, adv.shortId, '/ec -c "Harbor Pier #3" -N');
            await driveContinues(client, adv.id, adv.shortId, 6);
            const pierCard = await assertCard(client, adv.shortId, /^Harbor Pier #3$/i);
            assert(/^\s*\{\s*Entity\s*:/i.test(pierCard.value || ""), `Expected converted Harbor Pier #3 wrapped in { Entity: ... }, got: ${(pierCard.value || "").slice(0, 60)}`);
            const origPier = await assertCard(client, adv.shortId, /^Orig:\s*Harbor Pier #3$/i);
            assert((origPier.description || "").includes("{triggers: pier 3, dock}"), `Expected {triggers: ...} in Orig: Notes, got: ${origPier.description}`);
        });

        await step("/ec -m classic -> /ec -m entity", async () => {
            await sendAndExpect(client, adv, "/ec -m classic", /classic/i);
            await sendAndExpect(client, adv, "/ec -m entity", /entity/i);
        });

        await step("FD redirection (/ec -s >llm) + container re-wrap check", async () => {
            const llmAdv = await sendTurn(client, adv.id, adv.shortId, "/ec -s >llm");
            const last = (llmAdv.actionWindow || []).slice(-1)[0];
            assert(last && last.type === "continue" && last.text.trim().length > 0 && !/\/EC scan ->/i.test(last.text),
                "Expected clean AI prose continuation on /ec -s >llm");
            const johnCard = await assertCard(client, adv.shortId, /^Dr\. John Alexander Bartholomew$/i);
            assert(/^\s*\{\s*Entity\s*:\s*\{title:/i.test(johnCard.value || ""), `Expected single { Entity: {title:... wrapper after -m entity, got: ${(johnCard.value || "").slice(0, 60)}`);
            const randyCard = await assertCard(client, adv.shortId, /^Robert Randall Viosca$/i);
            assert(/^\s*\{\s*Entity\s*:\s*\{title:/i.test(randyCard.value || ""), `Expected single { Entity: {title:... wrapper after -m entity, got: ${(randyCard.value || "").slice(0, 60)}`);
        });

        console.log("\n  ✔ Entity-Cards pre-publish regression PASSED!");
    });
}

main().catch(err => {
    console.error("\n  ✖ Entity-Cards regression FAILED:", err);
    process.exit(1);
});
