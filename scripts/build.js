#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execSync } = require("child_process");

const ROOT_DIR = path.resolve(__dirname, "..");
const CORE_PATH = path.join(ROOT_DIR, "src", "core.js");
const OUTPUT_PATH = path.join(ROOT_DIR, "src", "library.js");
const PKG_PATH = path.join(ROOT_DIR, "package.json");

const GETOPT_SUBMODULE_PATH = path.join(ROOT_DIR, "submodules", "aid-getopt", "library-aid-getopt.js");
const GETOPT_SIBLING_PATH = path.resolve(ROOT_DIR, "..", "aid-getopt", "library-aid-getopt.js");
const STDIO_VENDOR_PATH = path.join(ROOT_DIR, "vendor", "aid-stdio", "library-aid-stdio.js");
const STDIO_SIBLING_PATH = path.resolve(ROOT_DIR, "..", "aid-stdio", "library-aid-stdio.js");

function getGitHash(dir) {
    try {
        return execSync("git rev-parse --short HEAD", { cwd: dir, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    } catch (_) {
        return "unknown";
    }
}

function getTimestamp() {
    return new Date().toISOString().replace("T", " ").replace(/\..+/, "") + " UTC";
}

function loadBundledGetopt() {
    const srcPath = fs.existsSync(GETOPT_SUBMODULE_PATH)
        ? GETOPT_SUBMODULE_PATH
        : (fs.existsSync(GETOPT_SIBLING_PATH) ? GETOPT_SIBLING_PATH : null);
    if (!srcPath) {
        throw new Error("Could not locate submodules/aid-getopt/library-aid-getopt.js or ../aid-getopt/library-aid-getopt.js");
    }
    const raw = fs.readFileSync(srcPath, "utf8");
    const getoptDir = path.dirname(srcPath);
    const getoptHash = getGitHash(getoptDir);

    // Strip leading library header banner
    let code = raw.replace(/^\/\/\s*={60,}[\s\S]*?\/\/\s*={60,}\s*/, "").trim();

    // Strip standalone CSCP announcement so Entity-Cards bundles AIDGetopt in-VM without
    // falsely announcing a separate aid-getopt / /help slot on the cross-slot CSCP bus.
    code = code.replace(
        /\n?\s*\/\/\s*Announce to Cross-Slot Coordination Protocol \(CSCP\) if available[\s\S]*?try\s*\{[\s\S]*?CSCP\.announce\([\s\S]*?\}\s*catch\s*\([^)]*\)\s*\{\s*\}/,
        ""
    );

    const wrapped = [
        "// ============================================================================",
        "// BEGIN BUNDLED AID-GETOPT",
        "// ============================================================================",
        code,
        "// ============================================================================",
        "// END BUNDLED AID-GETOPT",
        "// ============================================================================"
    ].join("\n");

    return { wrapped, getoptHash, srcPath };
}

function loadBundledStdio() {
    if (fs.existsSync(STDIO_SIBLING_PATH)) {
        fs.mkdirSync(path.dirname(STDIO_VENDOR_PATH), { recursive: true });
        fs.copyFileSync(STDIO_SIBLING_PATH, STDIO_VENDOR_PATH);
    }
    if (!fs.existsSync(STDIO_VENDOR_PATH)) {
        throw new Error("Could not locate vendor/aid-stdio/library-aid-stdio.js or ../aid-stdio/library-aid-stdio.js");
    }
    const raw = fs.readFileSync(STDIO_VENDOR_PATH, "utf8").replace(/^\/\/\s*={60,}[\s\S]*?\/\/\s*={60,}\s*/, "").trim();
    return [
        "// ============================================================================",
        "// BEGIN BUNDLED AID-STDIO",
        "// ============================================================================",
        raw,
        "// ============================================================================",
        "// END BUNDLED AID-STDIO",
        "// ============================================================================"
    ].join("\n");
}

function loadAdapters() {
    const adaptersDir = path.join(ROOT_DIR, "src", "adapters");
    if (!fs.existsSync(adaptersDir)) {
        return "";
    }
    const files = fs.readdirSync(adaptersDir).filter(f => f.endsWith(".js")).sort();
    if (files.length === 0) {
        return "";
    }
    const parts = [
        "",
        "// ============================================================================",
        "// BUNDLED INTEROP ADAPTERS",
        "// ============================================================================",
        ""
    ];
    for (const file of files) {
        const raw = fs.readFileSync(path.join(adaptersDir, file), "utf8").trim();
        parts.push(`// Adapter: ${file}`);
        parts.push(`(function () {\n"use strict";\n${raw}\n})();`);
        parts.push("");
    }
    return parts.join("\n");
}

function main() {
    console.log("==================================================================");
    console.log("  BUILDING Entity-Cards Standalone Artifact (src/library.js)");
    console.log("==================================================================");

    if (!fs.existsSync(CORE_PATH)) {
        console.error(`Error: Source file not found at ${CORE_PATH}`);
        process.exit(1);
    }

    const pkg = JSON.parse(fs.readFileSync(PKG_PATH, "utf8"));
    const version = pkg.version || "2.8.1";
    const verUnderscore = version.replace(/\./g, "_");
    const gitHash = getGitHash(ROOT_DIR);
    const timestamp = getTimestamp();

    const { wrapped: bundledGetopt, getoptHash, srcPath: getoptSrcPath } = loadBundledGetopt();
    const bundledStdio = loadBundledStdio();
    console.log(`   Version:    ${version}`);
    console.log(`   Git Commit: ${gitHash}`);
    console.log(`   AID-Getopt: ${getoptHash} (${path.relative(ROOT_DIR, getoptSrcPath)})`);
    console.log(`   Build Time: ${timestamp}`);

    let coreCode = fs.readFileSync(CORE_PATH, "utf8");

    const newBanner = `// ============================================================================
//
//                             USE THIS VERSION
//
//                        Entity Cards (Ver.${verUnderscore})
//
//   Build Generation: ${timestamp}
//   Git Commit:       ${gitHash}
//   Submodules:       AID-Getopt: ${getoptHash}
//   Engine Flavor:    Entity-Cards (Standalone NER & Story Card Engine)
//
//   Paste this whole file as your ENTIRE "Library" tab. Replace what is there,
//   do not add to it. If an older copy is left anywhere below,
//   JavaScript silently lets the later copy win and this one never runs.
//
//   Originally created as Auto-Cards by LewdLeah (May 21, 2025).
//   Forked and expanded as Entity Cards by Randy Viosca (@Random_Variable).
//
// ============================================================================`;

    coreCode = coreCode.replace(/\/\/\s*={60,}[\s\S]*?\/\/\s*={60,}/, newBanner);
    coreCode = coreCode.replace(/- Build Generation: [^\r\n]*/g, `- Build Generation: ${timestamp}`);
    coreCode = coreCode.replace(/var EC_BUILD_VERSION = "[^"]*";/, `var EC_BUILD_VERSION = "${version}";`);
    coreCode = coreCode.replace(/var EC_BUILD_TIMESTAMP = "[^"]*";/, `var EC_BUILD_TIMESTAMP = "${timestamp}";`);
    coreCode = coreCode.replace(/var EC_BUILD_GIT_HASH = "[^"]*";/, `var EC_BUILD_GIT_HASH = "${gitHash}";`);

    const anchor = "function AutoCards(inHook, inText, inStop) {";
    if (!coreCode.includes(anchor)) {
        console.error("Error: Could not find AutoCards function anchor in src/core.js");
        process.exit(1);
    }

    const adaptersSection = loadAdapters();
    const finalCode = coreCode.replace(anchor, () => `${bundledGetopt}\n\n${bundledStdio}\n\n${anchor}`) + (adaptersSection ? `\n${adaptersSection}` : "");

    try {
        new vm.Script(finalCode);
        console.log("   ✔ Syntax validation passed for src/library.js");
    } catch (err) {
        console.error("   ✖ Syntax validation FAILED for src/library.js:", err);
        process.exit(1);
    }

    fs.writeFileSync(OUTPUT_PATH, finalCode, "utf8");
    const lines = finalCode.split("\n").length;
    const kb = (Buffer.byteLength(finalCode, "utf8") / 1024).toFixed(1);
    console.log(`   ✔ Wrote src/library.js (${lines.toLocaleString()} lines, ${kb} KB)`);
    console.log("==================================================================");
    console.log("  🎉 BUILD COMPLETE!");
    console.log("==================================================================");
}

main();
