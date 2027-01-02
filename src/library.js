/// <reference no-default-lib="true"/>
/// <reference lib="es2022"/>
// Your "Library" tab should look like this

// ============================================================================
//
//                             USE THIS VERSION
//
//                        Entity Cards (Ver.3_4_0)
//
//   Build Generation: 2027-01-02 07:09:25 UTC
//   Git Commit:       4f25ef0
//   Submodules:       AID-Getopt: 14635c6
//   Engine Flavor:    Entity-Cards (Standalone NER & Story Card Engine)
//
//   Paste this whole file as your ENTIRE "Library" tab. Replace what is there,
//   do not add to it. If an older copy is left anywhere below,
//   JavaScript silently lets the later copy win and this one never runs.
//
//   Originally created as Auto-Cards by LewdLeah (May 21, 2025).
//   Forked and expanded as Entity Cards by Randy Viosca (@Random_Variable).
//
// ============================================================================

/*
Auto-Cards / Entity Cards
Originally made by LewdLeah on May 21, 2025
Forked and expanded as "Entity Cards" by Randy Viosca (@Random_Variable on AI Dungeon)
- Build Generation: 2027-01-02 07:09:25 UTC
- Engine Flavor: Entity-Cards (Standalone NER & Story Card Engine)
- Named Entity Recognition (NER) and automatic story card typing (Person, Organization, Location, Event, Thing)
- 4-letter MBTI psychological profiles for characters
- JellyFish (JFSH) structured AI pseudo-language generation prompts
- Story card containerization / encapsulation and sentinels
- Raw AI prompt and response modes
- Smart phrase and delimiter fragment trimming
- User-customizable context header replacement for "World Lore:"
- Selectable operating mode: "entity" (Entity Cards) or "classic" (Classic Auto-Cards)
*/

var EC_BUILD_VERSION = "3.4.0";
var EC_BUILD_TIMESTAMP = "2027-01-02 07:09:25 UTC";
var EC_BUILD_GIT_HASH = "4f25ef0";

/**
 * Dynamic StoryCard DLL Bootstrapper for AI Dungeon.
 * Decodes the 16-Variation-Selector (\uFE00..\uFE0F) CSCP client DLL exported
 * by AID-Modules into storyCards[i].keys and hydrates globalThis.AID_CSCP.
 */
function loadCSCP() {
    const root = typeof globalThis !== "undefined" ? globalThis : this;
    if (root.AID_CSCP) return root.AID_CSCP;
    const sc = (typeof storyCards !== "undefined" && Array.isArray(storyCards))
        ? storyCards
        : (Array.isArray(root.storyCards) ? root.storyCards : null);
    if (sc) {
        for (const c of sc) {
            const k = c && c.keys;
            const s = typeof k === "string" ? k.indexOf("\u200D\uFE00\u200D") : -1;
            if (s !== -1) {
                const e = k.indexOf("\u200D\uFE0F\u200D", s + 3);
                if (e !== -1 && ((e - (s + 3)) % 2 === 0)) {
                    let js = "";
                    for (let i = s + 3; i < e; i += 2) {
                        js += String.fromCharCode(((k.charCodeAt(i) & 15) << 4) | (k.charCodeAt(i + 1) & 15));
                    }
                    return (0, eval)(js + ";globalThis.AID_CSCP;");
                }
            }
        }
    }
    return null;
}

if (typeof globalThis !== "undefined") {
    globalThis.loadCSCP = loadCSCP;
}

/**
 * Generic Interop Port for Entity-Cards (Ports & Adapters boundary).
 */
var _ecInteropAdapters = (typeof globalThis !== "undefined" ? (globalThis._ecInteropAdapters ??= []) : []);
function registerECInteropAdapter(adapter) {
    if (!adapter || typeof adapter.id !== "string" || typeof adapter.collect !== "function") {
        return false;
    }
    const idx = _ecInteropAdapters.findIndex(a => a.id === adapter.id);
    if (idx !== -1) {
        _ecInteropAdapters[idx] = adapter;
    } else {
        _ecInteropAdapters.push(adapter);
    }
    return true;
}
if (typeof globalThis !== "undefined") {
    globalThis.registerECInteropAdapter = registerECInteropAdapter;
}

function collectECInterop(ctx = {}) {
    const bundle = {
        yieldTurn: false,
        protectedCardTitleMatchers: [],
        protectedCardMatchers: [],
        foreignKeepLineMatchers: []
    };
    for (const adapter of _ecInteropAdapters) {
        let part = null;
        try {
            part = adapter.collect(ctx);
        } catch (_) {
            continue;
        }
        if (!part || typeof part !== "object") continue;
        if (part.yieldTurn === true) bundle.yieldTurn = true;
        if (Array.isArray(part.protectedCardTitleMatchers)) {
            for (const rx of part.protectedCardTitleMatchers) {
                if (rx && typeof rx.test === "function") bundle.protectedCardTitleMatchers.push(rx);
            }
        }
        if (Array.isArray(part.protectedCardMatchers)) {
            for (const fn of part.protectedCardMatchers) {
                if (typeof fn === "function") bundle.protectedCardMatchers.push(fn);
            }
        }
        if (Array.isArray(part.foreignKeepLineMatchers)) {
            for (const fn of part.foreignKeepLineMatchers) {
                if (typeof fn === "function") bundle.foreignKeepLineMatchers.push(fn);
            }
        }
    }
    return bundle;
}

function isProtectedInteropCard(card, bundle) {
    if (!card || typeof card !== "object") return false;
    if (/^sysdict$/i.test(String(card.type || "").trim())) return true;
    if (typeof card.title !== "string") return false;
    const b = bundle || collectECInterop({
        phase: "scan",
        turn: (typeof info !== "undefined" && Number.isInteger(info?.actionCount)) ? info.actionCount : -1,
        storyCards: (typeof storyCards !== "undefined" && Array.isArray(storyCards)) ? storyCards : [],
        cscp: (typeof globalThis !== "undefined" ? globalThis.AID_CSCP : null)
    });
    const title = card.title.trim();
    if (b.protectedCardTitleMatchers.some(rx => rx.test(title))) return true;
    return Array.isArray(b.protectedCardMatchers) && b.protectedCardMatchers.some(fn => {
        try {
            return fn(card) === true;
        } catch (_) {
            return false;
        }
    });
}

registerECInteropAdapter({
    id: "cscp-interop",
    collect(ctx = {}) {
        const packet = ctx.cscp && typeof ctx.cscp.read === "function" ? ctx.cscp.read() : null;
        if (!packet || typeof packet !== "object") return null;
        const sources = [];
        if (packet.modules && typeof packet.modules === "object") {
            for (const [modName, mod] of Object.entries(packet.modules)) {
                if (mod && mod.interop && typeof mod.interop === "object" && modName !== "entity-cards") {
                    sources.push(mod.interop);
                }
            }
        }
        if (packet.slots && typeof packet.slots === "object") {
            for (const [uid, slot] of Object.entries(packet.slots)) {
                if (slot && slot.interop && typeof slot.interop === "object" && uid !== ctx.slotUid) {
                    sources.push(slot.interop);
                }
            }
        }
        if (sources.length === 0) return null;
        let yieldTurn = false;
        const protectedCardTitleMatchers = [];
        const foreignKeepLineMatchers = [];
        for (const src of sources) {
            if (Number.isInteger(src.turnHold) && src.turnHold === ctx.turn) {
                yieldTurn = true;
            }
            if (Array.isArray(src.foreignPatterns)) {
                for (const rawPat of src.foreignPatterns.slice(0, 16)) {
                    if (typeof rawPat !== "string" || !rawPat || rawPat.length > 160) continue;
                    try {
                        const rx = new RegExp(rawPat, "i");
                        protectedCardTitleMatchers.push(rx);
                        foreignKeepLineMatchers.push(line => rx.test(String(line || "")));
                    } catch (_) {}
                }
            }
        }
        return { yieldTurn, protectedCardTitleMatchers, foreignKeepLineMatchers };
    }
});

// ============================================================================
// BEGIN BUNDLED AID-GETOPT
// ============================================================================
/**
 * AID-Getopt - POSIX/GNU-Style Option Parser & Multi-Script Slash Command Router for AI Dungeon
 *
 * Architecture:
 * - Layer 1: Core Option Parser (powered by `ungetopt`)
 *   POSIX & GNU-style option parsing, Perl-style compact specs ("mode|m=s", "tags|t=s@"),
 *   array/hash accumulators, closures/action callbacks, and mobile typography tolerance.
 * - Layer 2: Command Router & Multi-Script Dispatcher (AIDGetopt.cli / AIDGetopt.CLI)
 *   Multi-command slash router with dialogue unwrapping and non-interfering pipeline passthrough
 *   (matched: false) for sequential script execution in AI Dungeon.
 *
 * @version 1.2.0
 * @author Randy Viosca (@Random_Variable on AI Dungeon)
 * @license MIT
 */
(function(root, factory) {
    const ungetopt = (function() {
        const module = { exports: {} };
        const exports = module.exports;
        "use strict";
        var __defProp = Object.defineProperty;
        var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
        var __getOwnPropNames = Object.getOwnPropertyNames;
        var __hasOwnProp = Object.prototype.hasOwnProperty;
        var __export = (target, all) => {
          for (var name in all)
            __defProp(target, name, { get: all[name], enumerable: true });
        };
        var __copyProps = (to, from, except, desc) => {
          if (from && typeof from === "object" || typeof from === "function") {
            for (let key of __getOwnPropNames(from))
              if (!__hasOwnProp.call(to, key) && key !== except)
                __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
          }
          return to;
        };
        var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

        // src/index.ts
        var index_exports = {};
        __export(index_exports, {
          VERSION: () => VERSION,
          compileSpec: () => compileSpec,
          default: () => index_default,
          getopt: () => getopt,
          getoptLong: () => getoptLong,
          parse: () => parse,
          posix: () => posix,
          relaxed: () => relaxed,
          tokenize: () => tokenize
        });
        module.exports = __toCommonJS(index_exports);
        var VERSION = "1.0.0";
        function cloneDefault(val) {
          if (Array.isArray(val)) {
            return [...val];
          }
          if (typeof val === "object" && val !== null) {
            return Object.assign({}, val);
          }
          return val;
        }
        function tokenize(input, options = {}) {
          if (!input || typeof input !== "string") return [];
          const source = typeof options.preprocess === "function" ? options.preprocess(input) : input;
          if (!source || typeof source !== "string") return [];
          const mode = options.mode ?? "posix";
          if (mode === "posix") {
            const tokens2 = [];
            let current = "";
            let hasToken = false;
            let isQuoted = false;
            let quoteChar = null;
            for (let i = 0; i < source.length; i++) {
              const ch = source[i];
              if (quoteChar === "'") {
                if (ch === "'") {
                  quoteChar = null;
                } else {
                  current += ch;
                }
                continue;
              }
              if (quoteChar === '"') {
                if (ch === '"') {
                  quoteChar = null;
                } else if (ch === "\\" && i + 1 < source.length) {
                  const next = source[i + 1];
                  if (next === '"' || next === "\\" || next === "$" || next === "`") {
                    current += next;
                    i++;
                  } else {
                    current += ch;
                  }
                } else {
                  current += ch;
                }
                continue;
              }
              if (/\s/.test(ch)) {
                if (hasToken) {
                  tokens2.push({ text: current, isQuoted });
                  current = "";
                  hasToken = false;
                  isQuoted = false;
                }
                continue;
              }
              hasToken = true;
              if (ch === "'" || ch === '"') {
                quoteChar = ch;
                isQuoted = true;
                continue;
              }
              if (ch === "\\" && i + 1 < source.length) {
                current += source[++i];
                isQuoted = true;
                continue;
              }
              current += ch;
            }
            if (hasToken) {
              tokens2.push({ text: current, isQuoted });
            }
            return tokens2;
          }
          const tokens = [];
          const tokenRegex = /"([^"]*)"|'([^']*)'|“([^”]*?)”|‘([^’]*?)’|(\S+)/g;
          let match;
          while ((match = tokenRegex.exec(source)) !== null) {
            const val = match[1] ?? match[2] ?? match[3] ?? match[4] ?? match[5];
            const isQuoted = match[5] === void 0;
            tokens.push({ text: val, isQuoted });
          }
          return tokens;
        }
        function compileSpec(rawSpec = {}) {
          const normalized = {};
          for (const [keyPattern, rawDef] of Object.entries(rawSpec || {})) {
            const def = typeof rawDef === "function" ? { action: rawDef } : Array.isArray(rawDef) ? { default: [...rawDef] } : typeof rawDef === "object" && rawDef !== null ? Object.assign({}, rawDef) : { default: rawDef };
            const modMatch = keyPattern.match(/^([^=!:+]+)(?:([=!:+])([si]?)([@%]?)?)?$/);
            let canonicalName = keyPattern;
            let short = def.short;
            const aliases = Array.isArray(def.aliases) ? [...def.aliases] : [];
            if (modMatch) {
              const names = modMatch[1].split("|").map((s) => s.trim()).filter(Boolean);
              if (names.length > 0) {
                canonicalName = names[0];
                for (let j = 1; j < names.length; j++) {
                  const alias = names[j];
                  if (alias.length === 1 && !short) {
                    short = alias;
                  } else if (!aliases.includes(alias)) {
                    aliases.push(alias);
                  }
                }
              }
              const modifier = modMatch[2];
              const typeChar = modMatch[3];
              const container = modMatch[4];
              if (modifier === "=") {
                def.type = typeChar === "i" ? "number" : "string";
              } else if (modifier === ":") {
                def.type = typeChar === "i" ? "number" : "string";
                def.optionalArg = true;
              } else if (modifier === "+") {
                def.type = "counter";
                if (def.default === void 0) def.default = 0;
              } else if (modifier === "!") {
                def.type = "boolean";
                def.negatable = true;
              } else if (def.type === void 0) {
                def.type = "boolean";
              }
              if (container === "@") {
                def.accumulate = "array";
                if (def.default === void 0) def.default = [];
              } else if (container === "%") {
                def.accumulate = "hash";
                if (def.default === void 0) def.default = {};
              }
            }
            def.short = short;
            def.aliases = aliases;
            normalized[canonicalName] = def;
          }
          return normalized;
        }
        function getopt(input, spec = {}, options = {}) {
          const mode = options.mode ?? "posix";
          const isPosix = mode === "posix";
          const unknownMode = options.unknownFlags ?? (isPosix ? "error" : "operand");
          const tokens = Array.isArray(input) ? input.map((t) => typeof t === "string" ? { text: t, isQuoted: false } : t) : tokenize(input, options);
          const compiled = compileSpec(spec);
          const lookupExact = /* @__PURE__ */ new Map();
          const lookupLower = /* @__PURE__ */ new Map();
          for (const [key, def] of Object.entries(compiled)) {
            const entry = { key, def };
            if (isPosix) {
              if (key.length === 1) {
                lookupExact.set(`-${key}`, entry);
              } else {
                lookupExact.set(`--${key}`, entry);
                if (def.negatable) {
                  const negKey = `--no-${key}`;
                  if (!lookupExact.has(negKey)) {
                    lookupExact.set(negKey, { key, def, negated: true });
                  }
                }
              }
              if (def.short) {
                lookupExact.set(`-${def.short}`, entry);
              }
              if (Array.isArray(def.aliases)) {
                for (const alias of def.aliases) {
                  if (alias.length === 1) {
                    lookupExact.set(`-${alias}`, entry);
                  } else {
                    lookupExact.set(`--${alias}`, entry);
                    if (def.negatable) {
                      const negAlias = `--no-${alias}`;
                      if (!lookupExact.has(negAlias)) {
                        lookupExact.set(negAlias, { key, def, negated: true });
                      }
                    }
                  }
                }
              }
            } else {
              lookupLower.set(`--${key.toLowerCase()}`, entry);
              lookupLower.set(`-${key.toLowerCase()}`, entry);
              if (def.negatable && key.length > 1) {
                const negLower = `--no-${key.toLowerCase()}`;
                if (!lookupLower.has(negLower)) {
                  lookupLower.set(negLower, { key, def, negated: true });
                }
              }
              if (def.short) {
                lookupExact.set(`-${def.short}`, entry);
                lookupExact.set(`--${def.short}`, entry);
              }
              if (Array.isArray(def.aliases)) {
                for (const alias of def.aliases) {
                  lookupLower.set(`--${alias.toLowerCase()}`, entry);
                  lookupLower.set(`-${alias.toLowerCase()}`, entry);
                  if (alias.length === 1) {
                    lookupExact.set(`-${alias}`, entry);
                  } else if (def.negatable) {
                    const negAliasLower = `--no-${alias.toLowerCase()}`;
                    if (!lookupLower.has(negAliasLower)) {
                      lookupLower.set(negAliasLower, { key, def, negated: true });
                    }
                  }
                }
              }
            }
          }
          const flags = {};
          const operands = [];
          const errors = [];
          const presentSet = /* @__PURE__ */ new Set();
          let output = "";
          let endOfOptions = false;
          for (const [key, def] of Object.entries(compiled)) {
            if (def.default !== void 0) {
              flags[key] = cloneDefault(def.default);
            }
          }
          function applyMatchedOption(matched, flagLabel, inlineVal, takeNextToken) {
            const { key, def, negated } = matched;
            const optType = def.type || "boolean";
            presentSet.add(key);
            if (optType === "counter") {
              if (isPosix && inlineVal !== null) {
                errors.push(`Option ${flagLabel} does not take an argument`);
                return;
              }
              flags[key] = (flags[key] || 0) + 1;
              if (typeof def.action === "function") {
                const ret = def.action(flags[key], key, { key, flag: flagLabel, flags });
                if (typeof ret === "string") output += ret;
              }
              return;
            }
            if (optType === "boolean") {
              if (isPosix && inlineVal !== null) {
                errors.push(`Option ${flagLabel} does not take an argument`);
                return;
              }
              const nextBool = !negated;
              flags[key] = nextBool;
              if (typeof def.action === "function") {
                const ret = def.action(nextBool, key, { key, flag: flagLabel, flags });
                if (typeof ret === "string") output += ret;
              }
              return;
            }
            let val = inlineVal;
            if (val === null) {
              const nextVal = takeNextToken();
              if (nextVal !== void 0) {
                val = nextVal;
              } else if (def.optionalArg) {
                val = true;
              } else {
                errors.push(`Missing argument for option ${flagLabel}`);
                flags[key] = "";
                return;
              }
            }
            let parsedVal = val;
            if (val !== true) {
              if (optType === "number") {
                const num = Number(val);
                parsedVal = Number.isNaN(num) ? val : num;
              } else if (optType === "string") {
                parsedVal = String(val);
              }
            }
            if (Array.isArray(def.enum) && !def.enum.includes(parsedVal)) {
              errors.push(
                `Invalid value '${parsedVal}' for ${flagLabel}. Expected: ${def.enum.join(", ")}`
              );
            }
            if (def.accumulate === "array") {
              flags[key] = Array.isArray(flags[key]) ? flags[key] : [];
              flags[key].push(parsedVal);
            } else if (def.accumulate === "hash") {
              flags[key] = typeof flags[key] === "object" && flags[key] !== null ? flags[key] : {};
              const strVal = String(parsedVal);
              const hashEq = strVal.indexOf("=");
              if (hashEq !== -1) {
                const hKey = strVal.slice(0, hashEq).trim();
                const hVal = strVal.slice(hashEq + 1).trim();
                flags[key][hKey] = hVal;
              } else {
                flags[key][parsedVal] = true;
              }
            } else {
              flags[key] = parsedVal;
            }
            if (typeof def.action === "function") {
              const ret = def.action(flags[key], key, { key, flag: flagLabel, flags });
              if (typeof ret === "string") {
                output += ret;
              }
            }
          }
          for (let i = 0; i < tokens.length; i++) {
            let { text } = tokens[i];
            const { isQuoted } = tokens[i];
            if (isQuoted || endOfOptions) {
              operands.push(text);
              continue;
            }
            if (text === "--") {
              endOfOptions = true;
              continue;
            }
            if (isPosix) {
              if (text === "-" || !text.startsWith("-")) {
                operands.push(text);
                continue;
              }
              const takeNextPosixToken = () => {
                if (i + 1 < tokens.length && (!tokens[i + 1].text.startsWith("-") || tokens[i + 1].text === "-" || tokens[i + 1].isQuoted)) {
                  return tokens[++i].text;
                }
                return void 0;
              };
              if (text.startsWith("--")) {
                let flagName2 = text;
                let inlineVal2 = null;
                const eqIdx2 = text.indexOf("=");
                if (eqIdx2 !== -1) {
                  flagName2 = text.slice(0, eqIdx2);
                  inlineVal2 = text.slice(eqIdx2 + 1);
                }
                const matched2 = lookupExact.get(flagName2);
                if (!matched2) {
                  if (unknownMode === "operand") {
                    operands.push(text);
                  } else {
                    errors.push(`Unknown option: ${flagName2}`);
                  }
                  continue;
                }
                applyMatchedOption(matched2, flagName2, inlineVal2, takeNextPosixToken);
                continue;
              }
              const cluster = text.slice(1);
              for (let c = 0; c < cluster.length; c++) {
                const ch = cluster[c];
                const shortFlag = `-${ch}`;
                const matched2 = lookupExact.get(shortFlag);
                if (!matched2) {
                  if (c === 0 && unknownMode === "operand") {
                    operands.push(text);
                    break;
                  }
                  errors.push(`Unknown option: ${shortFlag}`);
                  continue;
                }
                const optType = matched2.def.type || "boolean";
                if (optType === "boolean" || optType === "counter") {
                  applyMatchedOption(matched2, shortFlag, null, takeNextPosixToken);
                  continue;
                }
                const rest = cluster.slice(c + 1);
                const inlineVal2 = rest.length > 0 ? rest.startsWith("=") ? rest.slice(1) : rest : null;
                applyMatchedOption(matched2, shortFlag, inlineVal2, takeNextPosixToken);
                break;
              }
              continue;
            }
            if (/^[—–]/.test(text)) {
              text = text.replace(/^[—–]{2}/, "--").replace(/^[—–]/, "-");
            }
            const cleanFlag = text === "-?" || text === "--?" ? text : text.replace(/(?<=\w)[.!?,;:"”'’)]+$/, "");
            if (!cleanFlag.startsWith("-")) {
              operands.push(text);
              continue;
            }
            let flagName = cleanFlag;
            let inlineVal = null;
            const eqIdx = cleanFlag.indexOf("=");
            if (eqIdx !== -1) {
              flagName = cleanFlag.slice(0, eqIdx);
              inlineVal = cleanFlag.slice(eqIdx + 1).replace(/^["“'’]|["”'’]$/g, "");
            }
            const matched = lookupExact.get(flagName) || lookupLower.get(flagName.toLowerCase());
            if (!matched) {
              if (unknownMode === "error") {
                errors.push(`Unknown option: ${flagName}`);
              } else {
                operands.push(text);
              }
              continue;
            }
            applyMatchedOption(matched, flagName, inlineVal, () => {
              if (i + 1 < tokens.length && (!tokens[i + 1].text.startsWith("-") || tokens[i + 1].isQuoted)) {
                return tokens[++i].text;
              }
              return void 0;
            });
          }
          return {
            flags,
            operands,
            target: operands.join(" ").trim(),
            errors,
            output,
            present: Array.from(presentSet),
            hasFlag: (name) => flags[name] !== void 0 && flags[name] !== false,
            isPresent: (name) => presentSet.has(name)
          };
        }
        function posix(input, spec = {}, options = {}) {
          return getopt(input, spec, Object.assign({}, options, { mode: "posix" }));
        }
        function relaxed(input, spec = {}, options = {}) {
          return getopt(input, spec, Object.assign({}, options, { mode: "relaxed" }));
        }
        var parse = getopt;
        var getoptLong = getopt;
        var ungetopt = {
          VERSION,
          compileSpec,
          tokenize,
          getopt,
          parse,
          getoptLong,
          posix,
          relaxed
        };
        var index_default = ungetopt;
        // Annotate the CommonJS export names for ESM import in node:
        0 && (module.exports = {
          VERSION,
          compileSpec,
          getopt,
          getoptLong,
          parse,
          posix,
          relaxed,
          tokenize
        });
        return module.exports;
    })();
    const api = factory(ungetopt);
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.AIDGetopt = root.GetoptAID = api;
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function(ungetopt) {
    "use strict";

    const VERSION = "1.2.1";
    const GIT_HASH = "bc7b348";
    const BUILD_TIME = "2026-12-15 17:40:46 UTC";

    /**
     * Unwraps player input across Say, Do, and Story modes in AI Dungeon.
     * Supports:
     * - 2nd-person Do/Say (e.g. "> You /cmd.", "> You say, '/cmd'")
     * - 3rd-person Do/Say with single/multi-word character names (e.g. "> Jonathon /cmd.", "> Jonathan GrandCox says, '/cmd'")
     * - Multiplayer actor prefixes (e.g. "> PlayerOne /cmd.")
     * - Authoring mode & prompt-wrapper prefixes (e.g. "> [AI, polish...] Author as Jonathon /cmd")
     * - Trailing punctuation cleaning (.!?,;:)) while preserving option flags like -?
     *
     * @param {string} input Raw input string
     * @returns {string} Unwrapped command line string
     */
    function unwrapCommandInput(input) {
        if (!input || typeof input !== "string") return "";

        let str = input.trim();

        // 1. Dialogue wrapper unpacking (Say mode: 2nd person, 3rd person, multiplayer, or authoring prefix)
        // Matches: > You say, "..." / Jonathon asks, "..." / > [AI...] Author as X says, "..."
        const sayMatch = str.match(/(?:^|\n)(?:>\s*)?(?:[^\n"“]+?)\s*(?:says?|asks?|exclaims?|shouts?),?\s*["“]([\s\S]*?)["”][\s.!?]*$/i);
        if (sayMatch) {
            str = sayMatch[1].trim();
            if (str.startsWith("/") && (str.match(/"/g) || []).length % 2 === 1) {
                str += '"';
            }
        } else {
            // 2. Action prefix unpacking (Do mode: e.g. "> You /cmd", "> Jonathon /cmd", "> [AI...] Author as Jonathon /cmd")
            // When input starts with ">", unwrap the actor prefix (which can be any character name / prompt wrapper before the slash command)
            const doMatchWithGt = str.match(/^(?:>\s*)(?:[^\n/]+?\s+)?(\/[a-zA-Z][a-zA-Z0-9_-]*(?:[\s\S]*?)?)[.!?,;:)]*$/i);
            if (doMatchWithGt) {
                str = doMatchWithGt[1].trim();
            } else {
                // Story mode or raw input without ">": allow optional bracketed AI instructions, "Author as...", or "You:"
                const doMatchRaw = str.match(/^(?:(?:\[[^\]]*\]\s*)*(?:Author\s+as\s+[^\n/]+?\s+)?|(?:You:?\s+))?(\/[a-zA-Z][a-zA-Z0-9_-]*(?:[\s\S]*?)?)[.!?,;:)]*$/i);
                if (doMatchRaw) {
                    str = doMatchRaw[1].trim();
                }
            }
        }

        // 3. Clean trailing speech/sentence punctuation at end of command (preserving -? and closing quotes)
        if (str !== "-?" && str !== "--?") {
            str = str.replace(/(?<=\S)[.!?,;:)]+$/, "");
        }

        return str;
    }

    /**
     * Adapts AI Dungeon domain-specific `typeFlag` (`entityType`) definitions into
     * standard `ungetopt` boolean definitions with action callbacks.
     */
    function adaptSpecForAid(rawSpec) {
        if (!rawSpec || typeof rawSpec !== "object") return {};
        const adapted = {};
        for (const [pattern, rawDef] of Object.entries(rawSpec)) {
            if (
                rawDef &&
                typeof rawDef === "object" &&
                !Array.isArray(rawDef) &&
                rawDef.type === "typeFlag"
            ) {
                const origAction = rawDef.action;
                const entityType = rawDef.entityType;
                const copy = Object.assign({}, rawDef, {
                    type: "boolean",
                    action: (val, key, ctx) => {
                        if (val && entityType) {
                            ctx.flags.entityType = entityType;
                            ctx.flags.matchedAlias = ctx.flag.replace(/^-{1,2}/, "").toLowerCase();
                        }
                        if (typeof origAction === "function") {
                            return origAction(entityType || val, key, ctx);
                        }
                    }
                });
                delete copy.entityType;
                adapted[pattern] = copy;
            } else {
                adapted[pattern] = rawDef;
            }
        }
        return adapted;
    }

    /**
     * Tokenizes a command line string.
     * In default "aid" mode: unwraps Say/Do dialogue, respects single/double/smart quotes,
     * and normalizes trailing punctuation.
     * In "posix" mode: scans POSIX single/double quotes and backslash escapes without
     * dialogue unwrapping or trailing dot stripping (preserving `.`, `..`, `./dir/.`).
     *
     * @param {string} input Raw command line string
     * @param {Object} [options] Tokenization options ({ mode?: "aid" | "posix" })
     * @returns {Array<{ text: string, isQuoted: boolean }>} Array of tokens
     */
    function tokenize(input, options = {}) {
        if (options && options.mode === "posix") {
            return ungetopt.tokenize(input, { mode: "posix" });
        }
        return ungetopt.tokenize(input, {
            mode: "relaxed",
            preprocess: unwrapCommandInput
        });
    }

    /**
     * Compiles a declarative or Perl-style options specification into a normalized lookup map.
     */
    function compileSpec(rawSpec = {}) {
        const compiled = ungetopt.compileSpec(adaptSpecForAid(rawSpec));
        if (rawSpec && typeof rawSpec === "object") {
            for (const [pattern, rawDef] of Object.entries(rawSpec)) {
                if (
                    rawDef &&
                    typeof rawDef === "object" &&
                    !Array.isArray(rawDef) &&
                    rawDef.type === "typeFlag"
                ) {
                    const canonicalName = pattern.split("|")[0].replace(/[=!:+].*$/, "").trim();
                    if (compiled[canonicalName]) {
                        compiled[canonicalName].type = "typeFlag";
                        if (rawDef.entityType !== undefined) {
                            compiled[canonicalName].entityType = rawDef.entityType;
                        }
                    }
                }
            }
        }
        return compiled;
    }

    const REDIR_SINGLE_RX = /^([0-3])?>(&[0-3]|action|toast|llm|ai|ctx|err|out|null|none|\/dev\/null)$/i;
    const REDIR_BOTH_RX = /^&>(action|toast|llm|ai|ctx|null|none|\/dev\/null)$/i;
    const REDIR_ECHO_RX = /^>([+-])(action|toast|llm|ai|ctx|err|out|null|none|\/dev\/null)$/i;

    function normalizeRedirDest(rawDest) {
        const d = String(rawDest || "").toLowerCase();
        if (d === "action" || d === "out") return "action";
        if (d === "toast" || d === "err") return "toast";
        if (d === "llm" || d === "ai" || d === "ctx") return "llm";
        if (d === "null" || d === "none" || d === "/dev/null") return "null";
        return null;
    }

    /**
     * Parses unquoted Bash-style FD redirection tokens (`0>null`, `>toast`,
     * `1>&2`, `2>&1`, `>&3`, `>llm`, `&>toast`, `2>null`, etc.) left-to-right.
     * Quoted tokens are never treated as redirections.
     *
     * @param {string} rawInput Argument string (after command prefix)
     * @returns {{ cleanArgs: string, redirects: Object, applied: Array, errors: Array<string> }}
     */
    function parseRedirections(rawInput) {
        const redirects = { 0: "default", 1: "action", 2: "toast", 3: "llm" };
        const applied = [];
        const errors = [];
        if (typeof rawInput !== "string" || !rawInput.includes(">")) {
            return { cleanArgs: typeof rawInput === "string" ? rawInput : "", redirects, applied, errors };
        }
        const tokens = ungetopt.tokenize(rawInput, { mode: "relaxed" });
        const kept = [];
        for (const tok of tokens) {
            if (!tok.isQuoted) {
                const mEcho = REDIR_ECHO_RX.exec(tok.text);
                if (mEcho) {
                    const dest = normalizeRedirDest(mEcho[2]);
                    if (dest) {
                        redirects[0] = mEcho[1] === "-" ? "null" : "action";
                        redirects[1] = dest;
                        applied.push({ raw: tok.text, src: 0, dest: redirects[0] }, { raw: tok.text, src: 1, dest });
                        continue;
                    }
                }
                const mBoth = REDIR_BOTH_RX.exec(tok.text);
                if (mBoth) {
                    const dest = normalizeRedirDest(mBoth[1]);
                    if (dest) {
                        redirects[1] = dest;
                        redirects[2] = dest;
                        applied.push({ raw: tok.text, src: "both", dest });
                        continue;
                    }
                }
                const mSingle = REDIR_SINGLE_RX.exec(tok.text);
                if (mSingle) {
                    const src = mSingle[1] !== undefined ? Number(mSingle[1]) : 1;
                    const rhs = mSingle[2];
                    let dest = null;
                    if (rhs.startsWith("&")) {
                        const targetFd = Number(rhs.slice(1));
                        const cur = redirects[targetFd];
                        dest = cur === "default" ? "action" : cur;
                    } else {
                        dest = normalizeRedirDest(rhs);
                    }
                    if (dest) {
                        redirects[src] = dest;
                        applied.push({ raw: tok.text, src, dest });
                        continue;
                    }
                }
            }
            if (tok.isQuoted) {
                const q = tok.text.includes('"') ? "'" : '"';
                kept.push(`${q}${tok.text}${q}`);
            } else {
                kept.push(tok.text);
            }
        }
        return { cleanArgs: kept.join(" "), redirects, applied, errors };
    }

    /**
     * Routes command output streams (`stdout`, `stderr`, `llm`) according to
     * an FD redirection map, appending to `state.message` without clobbering
     * earlier slots' toasts on the same turn.
     *
     * @param {{ stdout?: string, stderr?: string, llm?: string }} streams
     * @param {Object} [fd]
     * @param {{ state?: Object, info?: Object, maxToastChars?: number }} [ctx]
     * @returns {{ actionText: string, toastText: string, llmText: string }}
     */
    function routeOutput(streams = {}, fd = {}, ctx = {}) {
        const r = {
            1: fd[1] || "action",
            2: fd[2] || "toast",
            3: fd[3] || "llm"
        };
        const buckets = { action: [], toast: [], llm: [] };
        const push = (dest, val) => {
            if (typeof val !== "string" || !val.trim() || dest === "null") return;
            if (buckets[dest]) buckets[dest].push(val.trim());
        };
        push(r[1], streams.stdout);
        push(r[2], streams.stderr);
        push(r[3], streams.llm);

        const actionText = buckets.action.join("\n");
        const toastText = buckets.toast.join("\n");
        const llmText = buckets.llm.join("\n");

        if (toastText && ctx && ctx.state && typeof ctx.state === "object") {
            const st = ctx.state;
            const turn = Number.isInteger(ctx.info?.actionCount) ? ctx.info.actionCount : -1;
            const maxChars = Number.isInteger(ctx.maxToastChars) ? ctx.maxToastChars : 1000;
            const sameTurn = st._aid_toast_turn === turn && typeof st.message === "string" && st.message.trim() !== "";
            const combined = sameTurn ? `${st.message.trimEnd()}\n${toastText}` : toastText;
            st.message = combined.length > maxChars ? `${combined.slice(0, Math.max(0, maxChars - 3))}...` : combined;
            st._aid_toast_turn = turn;
            st._aid_toast_last = st.message;
        }
        if (llmText && ctx && ctx.state && ctx.state._aid_fd && Array.isArray(ctx.state._aid_fd.llmQueue)) {
            ctx.state._aid_fd.llmQueue.push(llmText);
        }
        return { actionText, toastText, llmText };
    }

    /**
     * Lightweight printf formatter supporting %s, %d/%i, %f, %%, and \n, \t, \r, \\ escapes.
     *
     * @param {string} fmt
     * @param {Array<*>} args
     * @returns {string}
     */
    function formatPrintf(fmt, args = []) {
        const unescaped = String(fmt ?? "")
            .replace(/\\n/g, "\n")
            .replace(/\\t/g, "\t")
            .replace(/\\r/g, "\r")
            .replace(/\\\\/g, "\\");
        let idx = 0;
        return unescaped.replace(/%(%|[-+0 ]?\d*(?:\.\d+)?[sdfi])/g, (m, spec) => {
            if (spec === "%") return "%";
            const arg = idx < args.length ? args[idx++] : "";
            const type = spec.slice(-1);
            if (type === "d" || type === "i") {
                const n = parseInt(arg, 10);
                return Number.isFinite(n) ? String(n) : "0";
            }
            if (type === "f") {
                const n = parseFloat(arg);
                if (!Number.isFinite(n)) return "0";
                const precMatch = spec.match(/\.(\d+)f$/);
                return precMatch ? n.toFixed(Number(precMatch[1])) : String(n);
            }
            return String(arg ?? "");
        });
    }

    /**
     * Layer 1: Core Option Parser (delegated to `ungetopt`)
     *
     * @param {string|Array} input String or pre-tokenized array
     * @param {Object} spec Options specification object
     * @param {Object} [options] Parsing options ({ mode?: "aid" | "posix", unknownFlags?: "error" | "operand", redirections?: boolean })
     * @returns {{ flags: Object, operands: Array<string>, target: string, errors: Array<string>, output: string, present: Array<string>, hasFlag: Function, isPresent: Function, fd?: Object, cleanArgs?: string }}
     */
    function getopt(input, spec = {}, options = {}) {
        const isPosix = Boolean(options && options.mode === "posix");
        const adapted = adaptSpecForAid(spec);

        let effectiveInput = input;
        let redirInfo = null;
        if (!isPosix && options && options.redirections === true && typeof input === "string") {
            redirInfo = parseRedirections(unwrapCommandInput(input));
            effectiveInput = redirInfo.cleanArgs;
        }

        if (isPosix) {
            return ungetopt.posix(effectiveInput, adapted, {
                unknownFlags: options.unknownFlags
            });
        }

        const res = ungetopt.relaxed(effectiveInput, adapted, {
            unknownFlags: options.unknownFlags || "operand",
            preprocess: unwrapCommandInput
        });
        if (redirInfo) {
            res.fd = redirInfo.redirects;
            res.cleanArgs = redirInfo.cleanArgs;
        }
        return res;
    }

    /**
     * Convenience wrapper running getopt() in strict POSIX/GNU mode.
     *
     * @param {string|Array} input String or pre-tokenized array
     * @param {Object} spec Options specification object
     * @param {Object} [options] Additional options
     * @returns {{ flags: Object, operands: Array<string>, target: string, errors: Array<string>, output: string, present: Array<string>, hasFlag: Function, isPresent: Function }}
     */
    function posix(input, spec = {}, options = {}) {
        return getopt(input, spec, Object.assign({}, options, { mode: "posix" }));
    }

    /**
     * Layer 2: Command Router & Multi-Script Dispatcher
     * Manages multiple slash commands, handles dialogue wrappers, and guarantees
     * non-interfering passthrough for sequential script execution in AI Dungeon.
     */
    class Router {
        constructor() {
            this.commands = new Map();
        }

        /**
         * Registers a slash command.
         *
         * @param {string} name Command name (e.g. "roll", "ec", "inv")
         * @param {Object} def Command definition { aliases, options, action, description }
         * @returns {Router} this
         */
        command(name, def = {}) {
            const canonical = name.toLowerCase().replace(/^\/+/, "");
            const entry = Object.assign({ name: canonical }, def);
            this.commands.set(canonical, entry);

            if (Array.isArray(def.aliases)) {
                for (const alias of def.aliases) {
                    this.commands.set(alias.toLowerCase().replace(/^\/+/, ""), entry);
                }
            }
            return this;
        }

        /**
         * Dispatches an incoming player input string.
         * If the input matches a registered command, it parses its options and executes its action.
         * If the input does NOT match any command, it immediately returns { matched: false },
         * allowing the input to pass through untouched down the AI Dungeon script sequence!
         *
         * @param {string} input Player input string
         * @param {*} [context] Optional game/adventure context object passed to action callbacks
         * @returns {{ matched: boolean, command?: string, flags?: Object, operands?: Array<string>, target?: string, output?: string, errors?: Array<string>, text?: string }}
         */
        dispatch(input, context) {
            if (!input || typeof input !== "string") {
                return { matched: false, text: input };
            }

            const str = unwrapCommandInput(input);

            // Check if input begins with a slash command: e.g. /roll or /ec
            const cmdMatch = str.match(/^\/([a-zA-Z][a-zA-Z0-9_-]*)(?:\s+([\s\S]*)|$)/);
            if (!cmdMatch) {
                return { matched: false, text: input };
            }

            const cmdName = cmdMatch[1].toLowerCase();
            const restArgs = cmdMatch[2] || "";

            if (!this.commands.has(cmdName)) {
                // Not registered with this router: pass through down the pipeline!
                return { matched: false, text: input };
            }

            const cmdDef = this.commands.get(cmdName);

            // Strip shell FD redirections before option parsing
            const redir = parseRedirections(restArgs);

            // Reuse Layer 1 (getopt) to parse arguments for this specific command!
            const parsed = getopt(redir.cleanArgs, cmdDef.options || {});

            let output = parsed.output || "";
            if (typeof cmdDef.action === "function") {
                const actionRet = cmdDef.action(parsed.flags, parsed.operands, parsed.target, context);
                if (typeof actionRet === "string") {
                    output = actionRet + (output ? "\n" + output : "");
                }
            }

            return {
                matched: true,
                command: cmdDef.name,
                flags: parsed.flags,
                operands: parsed.operands,
                target: parsed.target,
                output,
                errors: parsed.errors,
                fd: redir.redirects,
                cleanArgs: redir.cleanArgs
            };
        }

        /**
         * Generates formatted command help reference.
         * @param {Object} [options]
         * @param {boolean} [options.cscp=true] Include cross-slot commands discovered via CSCP
         * @returns {string} Formatted help listing
         */
        help(options = {}) {
            let out = "Commands:\n";
            const seen = new Set();
            for (const [_, cmd] of this.commands) {
                if (seen.has(cmd.name)) continue;
                seen.add(cmd.name);
                const aliasStr = cmd.aliases?.length ? ` (aliases: /${cmd.aliases.join(", /")})` : "";
                const descStr = cmd.description ? ` - ${cmd.description}` : "";
                out += `  /${cmd.name}${aliasStr}${descStr}\n`;
            }

            if (options.cscp !== false) {
                try {
                    const cscp = typeof loadCSCP === "function" ? loadCSCP() : null;
                    const pkt = cscp && typeof cscp.read === "function" ? cscp.read() : null;
                    if (pkt && pkt.modules && typeof pkt.modules === "object") {
                        let headerAdded = false;
                        for (const [mName, mod] of Object.entries(pkt.modules)) {
                            if (!mod || typeof mod !== "object") continue;
                            const cmds = Array.isArray(mod.commands) && mod.commands.length > 0
                                ? mod.commands
                                : (mod.prefix ? [mod.prefix] : []);
                            for (const c of cmds) {
                                const clean = String(c).toLowerCase().replace(/^\/+/, "");
                                if (clean && !seen.has(clean)) {
                                    seen.add(clean);
                                    if (!headerAdded) {
                                        out += "\nCross-Slot Commands (CSCP):\n";
                                        headerAdded = true;
                                    }
                                    const desc = mod.helpSummary || mod.description ? ` - ${mod.helpSummary || mod.description}` : "";
                                    out += `  /${clean}${desc}\n`;
                                }
                            }
                        }
                    }
                } catch (_) {}
            }

            return out;
        }
    }

    /**
     * Factory function creating a new Command Router (Layer 2).
     */
    function cli() {
        return new Router();
    }

    /**
     * Executes an in-engine self-test suite verifying Layer 1 option parsing,
     * Layer 2 command routing, mobile normalization, and pipeline passthrough.
     * Ideal for in-game diagnostic slash commands (e.g. /test) in AI Dungeon.
     *
     * @param {Object} [options]
     * @param {boolean} [options.verbose=false] Include detailed test descriptions
     * @returns {{ passed: number, failed: number, total: number, results: Array<{ name: string, passed: boolean, error?: string }>, formatted: string }}
     */
    function selfTest(options = {}) {
        const results = [];

        function run(name, fn) {
            try {
                fn();
                results.push({ name, passed: true });
            } catch (err) {
                results.push({ name, passed: false, error: err.message || String(err) });
            }
        }

        // Test 1: Short & long boolean flags
        run("Short & long boolean flags (-v, --help)", () => {
            const r = getopt("-v --help", { "verbose|v": false, "help|h": false });
            if (r.flags.verbose !== true || r.flags.help !== true) throw new Error("Flags not set to true");
        });

        // Test 2: Typed arguments and default values
        run("Typed arguments (=s, =i) and defaults", () => {
            const r = getopt("-m raw -c 5", { "mode|m=s": "auto", "count|c=i": 1 });
            if (r.flags.mode !== "raw") throw new Error(`Expected mode "raw", got "${r.flags.mode}"`);
            if (r.flags.count !== 5) throw new Error(`Expected count 5, got ${r.flags.count}`);
        });

        // Test 3: Array accumulator (@)
        run("Array accumulators (@)", () => {
            const r = getopt("-t fire -t magic", { "tag|t=s@": [] });
            if (!Array.isArray(r.flags.tag) || r.flags.tag.length !== 2 || r.flags.tag[0] !== "fire" || r.flags.tag[1] !== "magic") {
                throw new Error(`Array mismatch: ${JSON.stringify(r.flags.tag)}`);
            }
        });

        // Test 4: Hash accumulator (%)
        run("Hash accumulators (%)", () => {
            const r = getopt("--meta class=Rogue --meta level=3", { "meta=s%": {} });
            if (!r.flags.meta || r.flags.meta.class !== "Rogue" || r.flags.meta.level !== "3") {
                throw new Error(`Hash mismatch: ${JSON.stringify(r.flags.meta)}`);
            }
        });

        // Test 5: Incremental counter modifier (+)
        run("Incremental counter (+)", () => {
            const r = getopt("-v -v -v", { "verbose|v+": 0 });
            if (r.flags.verbose !== 3) throw new Error(`Expected 3, got ${r.flags.verbose}`);
        });

        // Test 6: Mobile smart dashes and curly quotes
        run("Mobile smart dashes (—, –) and curly quotes (“ ”)", () => {
            const r = getopt("—mode “epic quest” –c 10", { "mode|m=s": "", "count|c=i": 0 });
            if (r.flags.mode !== "epic quest") throw new Error(`Smart quote target mismatch: ${r.flags.mode}`);
            if (r.flags.count !== 10) throw new Error(`Smart dash flag mismatch: ${r.flags.count}`);
        });

        // Test 7: POSIX '--' delimiter stops option parsing
        run("POSIX '--' delimiter stops option parsing", () => {
            const r = getopt("-- -v literalWord", { "verbose|v": false });
            if (r.flags.verbose !== false) throw new Error("Option parsed after -- delimiter");
            if (!r.operands.includes("-v")) throw new Error("-v should be literal operand");
        });

        // Test 8: Layer 2 Router registration & dispatch
        run("Layer 2 Router dispatch & action routing", () => {
            const testApp = cli();
            let actionRan = false;
            testApp.command("testroll", {
                options: { "sides|d=i": 20 },
                action: (opts, args, target) => {
                    actionRan = true;
                    return `Rolled ${opts.sides} for ${target}`;
                }
            });
            const res = testApp.dispatch("/testroll -d 10 Dragon");
            if (!res.matched) throw new Error("Command failed to match");
            if (!actionRan) throw new Error("Action did not execute");
            if (res.flags.sides !== 10) throw new Error(`Expected sides 10, got ${res.flags.sides}`);
            if (res.target !== "Dragon") throw new Error(`Expected target Dragon, got ${res.target}`);
        });

        // Test 9: Dialogue unwrapping across 2nd/3rd person, multiplayer, and authoring mode
        run("Say/Do dialogue & 3rd-person unwrapping", () => {
            const testApp = cli();
            testApp.command("check", {
                options: { "val|v=i": 0 },
                action: (opts) => `OK:${opts.val}`
            });
            const r1 = testApp.dispatch('Joe says, "/check -v 42."');
            if (!r1.matched || r1.flags.val !== 42) throw new Error("Dialogue with trailing period inside quote failed");
            const r2 = testApp.dispatch('> You say, "/check -v 99".');
            if (!r2.matched || r2.flags.val !== 99) throw new Error("Dialogue with trailing period outside quote failed");
            const r3 = testApp.dispatch('> Jonathon /check -v 100.');
            if (!r3.matched || r3.flags.val !== 100) throw new Error("3rd-person Do mode with custom character name failed");
            const r4 = testApp.dispatch('> Jonathan GrandCox /check -v 101.');
            if (!r4.matched || r4.flags.val !== 101) throw new Error("3rd-person Do mode with multi-word character name failed");
            const r5 = testApp.dispatch('> [AI, polish...] Author as Jonathon /check -v 200.');
            if (!r5.matched || r5.flags.val !== 200) throw new Error("Authoring mode bracketed wrapper failed");
        });

        // Test 10: Multi-script pipeline passthrough
        run("Multi-script pipeline passthrough (matched: false)", () => {
            const testApp = cli();
            testApp.command("localcmd", {});
            const rOther = testApp.dispatch("/othercreator -x val");
            if (rOther.matched !== false || rOther.text !== "/othercreator -x val") {
                throw new Error("Unregistered slash command was not passed through");
            }
            const rProse = testApp.dispatch("You walk into the tavern.");
            if (rProse.matched !== false || rProse.text !== "You walk into the tavern.") {
                throw new Error("Narrative prose was not passed through");
            }
        });

        // Test 11: Opt-in POSIX mode clustering & dot-path preservation
        run("Opt-in POSIX mode clustering and dot-path preservation", () => {
            const r = posix("-la -vvv -n5 --force .. ./cards/.", {
                "long|l": false,
                "all|a": false,
                "verbose|v+": 0,
                "lines|n=i": 0,
                "force|f": false
            });
            if (r.flags.long !== true || r.flags.all !== true || r.flags.verbose !== 3 || r.flags.lines !== 5 || r.flags.force !== true) {
                throw new Error(`POSIX flags mismatch: ${JSON.stringify(r.flags)}`);
            }
            if (r.operands[0] !== ".." || r.operands[1] !== "./cards/.") {
                throw new Error(`POSIX operands mismatch: ${JSON.stringify(r.operands)}`);
            }
        });

        const passed = results.filter(r => r.passed).length;
        const failed = results.filter(r => !r.passed).length;
        const total = results.length;

        const lines = [
            "==================================================================",
            `  🎯 AID-Getopt In-Game Self-Test Suite (v${VERSION})`,
            `  Build: ${GIT_HASH} [${BUILD_TIME}]`,
            "=================================================================="
        ];

        for (let i = 0; i < results.length; i++) {
            const r = results[i];
            const icon = r.passed ? "✔" : "✖";
            lines.push(`  ${icon} ${i + 1}. ${r.name}`);
            if (!r.passed && r.error) {
                lines.push(`     ⚠️ Error: ${r.error}`);
            }
        }

        lines.push("------------------------------------------------------------------");
        if (failed === 0) {
            lines.push(`  🎉 ALL ${total} TESTS PASSED (100% OPERATIONAL IN AI DUNGEON)`);
        } else {
            lines.push(`  ⚠️ ${failed} OF ${total} TESTS FAILED`);
        }
        lines.push("==================================================================");

        return {
            passed,
            failed,
            total,
            results,
            formatted: lines.join("\n")
        };
    }

    /**
     * Structured metadata for module discovery and introspection.
     */
    function getInfo() {
        return {
            name: "AID-Getopt",
            version: VERSION,
            core: "ungetopt v" + (ungetopt.VERSION || "1.0.0"),
            gitHash: GIT_HASH,
            buildTime: BUILD_TIME,
            environment: (typeof globalThis !== "undefined" && globalThis.state)
                ? "AI Dungeon QuickJS"
                : (typeof process !== "undefined" && process.versions?.node)
                    ? "Node.js"
                    : "JavaScript"
        };
    }

    /**
     * Dynamic StoryCard DLL Bootstrapper for AI Dungeon.
     * Decodes the 16-Variation-Selector (\uFE00..\uFE0F) CSCP client DLL exported
     * by AID-Modules into storyCards[i].keys and hydrates globalThis.AID_CSCP.
     *
     * @returns {Object|null} AID_CSCP client instance or null if unavailable
     */
    function loadCSCP() {
        const root = typeof globalThis !== "undefined" ? globalThis : this;
        if (root.AID_CSCP) return root.AID_CSCP;
        const sc = (typeof storyCards !== "undefined" && Array.isArray(storyCards))
            ? storyCards
            : (Array.isArray(root.storyCards) ? root.storyCards : null);
        if (sc) {
            for (const c of sc) {
                const k = c && c.keys;
                const s = typeof k === "string" ? k.indexOf("\u200D\uFE00\u200D") : -1;
                if (s !== -1) {
                    const e = k.indexOf("\u200D\uFE0F\u200D", s + 3);
                    if (e !== -1 && ((e - (s + 3)) % 2 === 0)) {
                        let js = "";
                        for (let i = s + 3; i < e; i += 2) {
                            js += String.fromCharCode(((k.charCodeAt(i) & 15) << 4) | (k.charCodeAt(i + 1) & 15));
                        }
                        return (0, eval)(js + ";globalThis.AID_CSCP;");
                    }
                }
            }
        }
        return null;
    }

    /**
     * One-line summary for calling scripts' /version and /info commands.
     */
    function getDiag() {
        return `AID-Getopt v${VERSION} (${GIT_HASH}) [${BUILD_TIME}]`;
    }

    const api = {
        name: "AID-Getopt",
        version: VERSION,
        gitHash: GIT_HASH,
        buildTime: BUILD_TIME,
        info: getInfo,
        diag: getDiag,
        loadCSCP,
        unwrapCommandInput,
        parseRedirections,
        routeOutput,
        formatPrintf,
        // Layer 1: Core Option Parser (powered by ungetopt)
        tokenize,
        getopt,
        parse: getopt,
        getoptLong: getopt,
        posix,
        compileSpec,
        // Layer 2: Command Router
        CLI: Router,
        Router,
        cli,
        // In-game diagnostics & test
        selfTest,
        test: selfTest
    };

    // Safe global environment & module registry for AI Dungeon scripts
    if (typeof globalThis !== "undefined") {
        const modRecord = {
            name: "AID-Getopt",
            version: VERSION,
            gitHash: GIT_HASH,
            buildTime: BUILD_TIME,
            author: "Randy Viosca (@Random_Variable)",
            prefix: "/aid-getopt",
            aliases: ["/aid-getopts"],
            commands: ["/help", "/aid-getopt", "/aid-getopts"],
            description: "POSIX/GNU option parser & multi-script slash command router",
            helpSummary: "Router diagnostics and self-test suite (/aid-getopt --diag, /aid-getopt --test)",
            diag: getDiag
        };
        (globalThis.AID_MODULES ??= {})["aid-getopt"] = modRecord;
        globalThis.AID_MODULES["getopt-aid"] = modRecord; // backward compatibility
        if (!globalThis.AIDGetopt || globalThis.AIDGetopt.version < VERSION) {
            globalThis.AIDGetopt = api;
        }
        if (!globalThis.GetoptAID || globalThis.GetoptAID.version < VERSION) {
            globalThis.GetoptAID = api; // backward compatibility
        }
        globalThis.loadCSCP = loadCSCP;
    }

    return api;
});
// ============================================================================
// END BUNDLED AID-GETOPT
// ============================================================================

// ============================================================================
// BEGIN BUNDLED AID-STDIO
// ============================================================================
var AID_STDIO_VERSION = "1.3.0";
var AID_STDIO_GIT_HASH = "59a15c3";
var AID_STDIO_TIMESTAMP = "2027-01-02 07:07:12 UTC";

/**
 * AID-MP — Multiplayer Roster Discovery & Target Resolution for AI Dungeon
 *
 * Ephemeral per-hook roster discovery from `info.characters` and `storyCards`
 * (`type: "player"` or `{player: true, groups?: ..., aliases?: ...}`).
 * License: MIT
 */
(function (root, factory) {
    if (typeof module === "object" && module.exports) {
        module.exports = factory();
    }
    root.AIDMp = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";

    const SYSTEM_CARD_TYPES = new Set(["sysconfig", "systask", "sysdata"]);

    function cleanPlayerName(name) {
        if (typeof name !== "string") return "";
        const cleaned = name
            .replace(/^[^\u200B]*\u200B\s*/, "")
            .replace(/[\u200B-\u200D]/g, "")
            .replace(/\s+/g, " ")
            .trim();
        if (!cleaned || cleaned.toLowerCase() === "you") return "";
        return cleaned;
    }

    function extractBraceBlocks(text) {
        const blocks = [];
        const s = String(text || "");
        let i = 0;
        while (i < s.length) {
            if (s[i] !== "{") {
                i++;
                continue;
            }
            let depth = 0;
            let quote = null;
            let escaped = false;
            const start = i;
            for (; i < s.length; i++) {
                const ch = s[i];
                if (escaped) {
                    escaped = false;
                    continue;
                }
                if (ch === "\\" && quote) {
                    escaped = true;
                    continue;
                }
                if (quote) {
                    if (ch === quote) quote = null;
                    continue;
                }
                if (ch === '"' || ch === "'" || ch === "\u201C" || ch === "\u2018") {
                    quote = ch;
                    continue;
                }
                if (ch === "{") depth++;
                else if (ch === "}") {
                    depth--;
                    if (depth === 0) {
                        blocks.push(s.slice(start + 1, i));
                        i++;
                        break;
                    }
                }
            }
            if (depth > 0) break;
        }
        return blocks;
    }

    function parsePlayerMeta(description) {
        const blocks = extractBraceBlocks(description);
        for (const inner of blocks) {
            if (!/\bplayer\s*:\s*true\b/i.test(inner)) continue;
            const meta = { isPlayer: true, groups: [], aliases: [] };

            const groupMatch = inner.match(/\bgroups?\s*:\s*(?:"([^"]*)"|'([^']*)'|\u201C([^\u201D]*)\u201D|([^\n,}]+))/i);
            const rawGroups = groupMatch ? (groupMatch[1] ?? groupMatch[2] ?? groupMatch[3] ?? groupMatch[4] ?? "") : "";
            if (rawGroups) {
                meta.groups = rawGroups
                    .split(",")
                    .map(g => g.trim().toLowerCase())
                    .filter(Boolean);
            }

            const aliasMatch = inner.match(/\baliases\s*:\s*(?:"([^"]*)"|'([^']*)'|\u201C([^\u201D]*)\u201D|([^\n,}]+))/i);
            const rawAliases = aliasMatch ? (aliasMatch[1] ?? aliasMatch[2] ?? aliasMatch[3] ?? aliasMatch[4] ?? "") : "";
            if (rawAliases) {
                meta.aliases = rawAliases
                    .split(",")
                    .map(a => cleanPlayerName(a))
                    .filter(Boolean);
            }
            return meta;
        }
        return null;
    }

    function discoverRoster({ info, storyCards } = {}) {
        const players = [];
        const aliasToCanon = Object.create(null);
        const groups = Object.create(null);
        let validInfoCharCount = 0;

        function registerPlayer(rawName) {
            const cleaned = cleanPlayerName(rawName);
            if (!cleaned) return null;
            const lower = cleaned.toLowerCase();
            if (aliasToCanon[lower]) return aliasToCanon[lower];
            players.push(cleaned);
            aliasToCanon[lower] = cleaned;
            return cleaned;
        }

        if (info && Array.isArray(info.characters)) {
            for (const entry of info.characters) {
                const raw = typeof entry === "string" ? entry : (entry && typeof entry.name === "string" ? entry.name : "");
                const canon = registerPlayer(raw);
                if (canon) validInfoCharCount++;
            }
        }
        if (info && Array.isArray(info.characterNames)) {
            for (const raw of info.characterNames) {
                const canon = registerPlayer(raw);
                if (canon) validInfoCharCount++;
            }
        }

        if (Array.isArray(storyCards)) {
            for (const card of storyCards) {
                if (!card || typeof card !== "object") continue;
                const typeLower = String(card.type || "").trim().toLowerCase();
                if (SYSTEM_CARD_TYPES.has(typeLower) || typeLower === "brain") continue;
                if (typeof card.keys === "string" && card.keys.includes('"agent"')) continue;

                const meta = parsePlayerMeta(card.description);
                const isTypePlayer = typeLower === "player";
                if (!isTypePlayer && !meta) continue;

                const canon = registerPlayer(String(card.title || ""));
                if (!canon) continue;

                if (meta) {
                    for (const grp of meta.groups) {
                        if (!groups[grp]) groups[grp] = [];
                        if (!groups[grp].includes(canon)) groups[grp].push(canon);
                    }
                    for (const alias of meta.aliases) {
                        const aLower = alias.toLowerCase();
                        if (!aliasToCanon[aLower]) aliasToCanon[aLower] = canon;
                    }
                }
            }
        }

        return {
            players,
            aliasToCanon,
            groups,
            isMultiplayer: validInfoCharCount > 0 || players.length > 1
        };
    }

    function resolveToastTargets(rawTargets, roster, actor) {
        if (!Array.isArray(rawTargets) || rawTargets.length === 0) {
            return null;
        }
        const resolved = [];
        const seen = new Set();
        const r = roster || { players: [], aliasToCanon: Object.create(null), groups: Object.create(null) };

        function addTarget(name) {
            const cleaned = cleanPlayerName(name);
            if (!cleaned) return;
            const lower = cleaned.toLowerCase();
            if (seen.has(lower)) return;
            seen.add(lower);
            resolved.push(cleaned);
        }

        for (const raw of rawTargets) {
            const tok = cleanPlayerName(String(raw || ""));
            if (!tok) continue;
            const lower = tok.toLowerCase();
            if (lower === "all") return null;
            if (lower === "self" || lower === "me") {
                if (actor) addTarget(r.aliasToCanon[actor.toLowerCase()] || actor);
                continue;
            }
            if (r.groups && Array.isArray(r.groups[lower])) {
                for (const member of r.groups[lower]) addTarget(member);
                continue;
            }
            if (r.aliasToCanon && r.aliasToCanon[lower]) {
                addTarget(r.aliasToCanon[lower]);
                continue;
            }
            addTarget(tok);
        }

        return resolved;
    }

    function isPlayerCharacter(name, roster) {
        const cleaned = cleanPlayerName(name);
        if (!cleaned || !roster || !roster.aliasToCanon) return false;
        return Boolean(roster.aliasToCanon[cleaned.toLowerCase()]);
    }

    return {
        cleanPlayerName,
        discoverRoster,
        resolveToastTargets,
        isPlayerCharacter
    };
});

/**
 * Container — Generic delimiter-based content containerizer for QuickJS / Node.
 *
 * Supports brace (`{}`), bracket (`[]`), and XML (`<>`) styles as well as
 * custom open/close delimiters, idempotent wrap/unwrap, and non-destructive
 * context lore wrapping.
 */
(function (root) {
    "use strict";

    function escapeRegExp(str) {
        return String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    function normalizeStyle(style) {
        const s = String(style || "brace").trim().toLowerCase();
        if (s === "brace" || s === "braces" || s === "{}" || s === "{") return "brace";
        if (s === "bracket" || s === "brackets" || s === "[]" || s === "[") return "bracket";
        if (s === "xml" || s === "angle" || s === "<>" || s === "<") return "xml";
        return "brace";
    }

    function sanitizeXmlTag(raw, fallback = "container") {
        const cleaned = String(raw || "")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, "_")
            .replace(/^_+|_+$/g, "");
        return cleaned && /^[a-z]/.test(cleaned) ? cleaned : fallback;
    }

    function escapeXmlAttr(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/"/g, "&quot;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    }

    function defaultClip(str, limit) {
        const s = String(str ?? "");
        if (!Number.isFinite(limit) || limit <= 0 || s.length <= limit) {
            return limit === 0 ? "" : s;
        }
        return s.slice(0, limit).trimEnd();
    }

    class Container {
        /**
         * @param {Object} [options]
         * @param {"brace"|"bracket"|"xml"|"{}"|"[]"|"<>"} [options.style="brace"]
         * @param {string|Function} [options.open] Custom opening delimiter or `(meta) => string`
         * @param {string|Function} [options.close] Custom closing delimiter or `(meta) => string`
         * @param {string} [options.defaultType=""] Optional fallback type label when `meta.type` is omitted
         * @param {boolean} [options.requireType=false] Throw if `meta.type` is missing (and no `defaultType` / custom `open`)
         * @param {number} [options.maxLen=0] Optional total max length (0 or Infinity = unlimited)
         * @param {Function} [options.clip] Optional `(body, maxBodyLen) => string`
         * @param {RegExp} [options.anyContainerRx] Pattern for detecting any existing container
         */
        constructor(options = {}) {
            this.style = normalizeStyle(options.style);
            this.customOpen = options.open !== undefined ? options.open : null;
            this.customClose = options.close !== undefined ? options.close : null;
            this.defaultType = String(options.defaultType ?? "").trim();
            this.requireType = Boolean(options.requireType);
            this.maxLen = (typeof options.maxLen === "number" && options.maxLen > 0) ? options.maxLen : Infinity;
            this.clip = typeof options.clip === "function" ? options.clip : defaultClip;
            this.anyContainerRx = options.anyContainerRx instanceof RegExp
                ? options.anyContainerRx
                : /^\s*(?:\{|\[|<[a-z_][a-z0-9_-]*(?:\s+[^>]*)?>|#{1,6}\s|===)/i;
        }

        /**
         * Resolves `{ open, close }` strings for the given metadata.
         * @param {Object} [meta]
         * @param {string} [meta.type]
         * @param {string} [meta.title]
         * @returns {{ open: string, close: string }}
         */
        resolveDelimiters(meta = {}) {
            const type = String(meta?.type ?? "").trim();
            const title = String(meta?.title ?? "").trim();
            const labelType = type || this.defaultType;

            if (this.requireType && !labelType && this.customOpen === null) {
                throw new Error("Container: meta.type is required");
            }

            let open;
            if (typeof this.customOpen === "function") {
                open = String(this.customOpen({ type: labelType, title }) ?? "");
            } else if (typeof this.customOpen === "string") {
                open = this.customOpen;
            } else if (this.style === "bracket") {
                if (labelType && title) open = `[${labelType}: ${title}]\n`;
                else if (labelType) open = `[${labelType}]\n`;
                else if (title) open = `[${title}]\n`;
                else open = "[\n";
            } else if (this.style === "xml") {
                const tag = sanitizeXmlTag(labelType, "container");
                open = title ? `<${tag} name="${escapeXmlAttr(title)}">\n` : `<${tag}>\n`;
            } else {
                if (labelType && title) open = `{ ${labelType}: ${title}\n`;
                else if (labelType) open = `{ ${labelType}:\n`;
                else if (title) open = `{ ${title}\n`;
                else open = "{\n";
            }

            let close;
            if (typeof this.customClose === "function") {
                close = String(this.customClose({ type: labelType, title }) ?? "");
            } else if (typeof this.customClose === "string") {
                close = this.customClose;
            } else if (this.style === "bracket") {
                if (labelType) close = `\n[/${labelType}]`;
                else if (title) close = `\n[/${title}]`;
                else close = "\n]";
            } else if (this.style === "xml") {
                const tag = sanitizeXmlTag(labelType, "container");
                close = `\n</${tag}>`;
            } else {
                close = "\n}";
            }

            return { open, close };
        }

        /**
         * Checks whether `content` already starts with this container's opening delimiter
         * (or any recognized container when `detectAny` is true).
         * @param {string} content
         * @param {Object} [meta]
         * @param {boolean} [detectAny=false]
         * @returns {boolean}
         */
        isWrapped(content, meta = {}, detectAny = false) {
            const text = String(content ?? "");
            if (!text.trim()) return false;
            const { open } = this.resolveDelimiters(meta);
            if (open) {
                const openRx = new RegExp(`^\\s*${escapeRegExp(open.trimEnd())}`, "i");
                if (openRx.test(text)) return true;
            }
            if (detectAny && this.anyContainerRx.test(text)) {
                return true;
            }
            return false;
        }

        /**
         * Wraps `content` with resolved delimiters (idempotent if already wrapped).
         * @param {string} content
         * @param {Object} [meta]
         * @returns {string}
         */
        wrap(content, meta = {}) {
            const raw = String(content ?? "");
            if (this.isWrapped(raw, meta, false)) {
                return raw;
            }
            const { open, close } = this.resolveDelimiters(meta);
            const overhead = open.length + close.length;
            const bodyLimit = Number.isFinite(this.maxLen) ? Math.max(0, this.maxLen - overhead) : Infinity;
            const body = Number.isFinite(bodyLimit) ? this.clip(raw, bodyLimit) : raw;
            return open + body + close;
        }

        /**
         * Unwraps matching opening/closing delimiters from `content`.
         * Only strips `close` when `open` matched so malformed text isn't clipped.
         * @param {string} content
         * @param {Object} [meta]
         * @returns {string}
         */
        unwrap(content, meta = {}) {
            const raw = String(content ?? "");
            const { open, close } = this.resolveDelimiters(meta);
            if (!open) return raw;
            const openRx = new RegExp(`^\\s*${escapeRegExp(open)}\\s*`, "i");
            if (!openRx.test(raw)) {
                return raw;
            }
            let out = raw.replace(openRx, "");
            if (close) {
                const closeRx = new RegExp("\\s*" + escapeRegExp(close) + "\\s*" + "$", "i");
                if (closeRx.test(raw)) {
                    out = out.replace(closeRx, "");
                }
            }
            return out;
        }

        /**
         * Unwraps, transforms with `fn`, and re-wraps.
         * @param {string} content
         * @param {Function} fn
         * @param {Object} [meta]
         * @param {...*} args
         * @returns {string}
         */
        process(content, fn, meta = {}, ...args) {
            const inner = this.unwrap(content, meta);
            const next = typeof fn === "function" ? fn(inner, ...args) : inner;
            return this.wrap(next, meta);
        }
    }

    if (root && typeof root === "object") {
        root.Container = Container;
    }
    if (typeof module !== "undefined" && module.exports) {
        module.exports = { Container };
    }
})(typeof globalThis !== "undefined" ? globalThis : this);

/**
 * AID-Dict — Modular Dictionary Pack Registry & Resolver for AI Dungeon
 *
 * Zero-dependency, QuickJS-safe, lazy per-namespace dictionary resolver supporting:
 * - Built-in `common.*` canonical baseline (eliminates EC/IE cross-repo drift)
 * - In-VM code packs (`globalThis.AID_DICTS` / `AIDDict.registerPack`)
 * - Plaintext `SysDict` Story Cards (empty `keys` = zero LLM context leakage)
 * - Strict subset-YAML (`<ns>:\n  + term\n  - term\n  k: v`) and JSON opt-in
 * - Deterministic merge/replace/remove by `(priority asc, id asc)` and `lang`
 * - Safe escaped RegExp & Unicode-aware word-boundary helpers
 *
 * License: MIT
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    }
    root.AIDDict = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";

    const RUNTIME_KEY = "_AID_DICT_RUNTIME";
    const SECTION_HEADER_RX = /^([a-z][a-z0-9_]*\.[a-z][a-z0-9_]*)(?:\s*\[([a-z0-9_,\s*-]+)\])?\s*:$/i;
    const META_LINE_RX = /^#?\s*(id|version|lang|priority|mode)\s*:\s*(.+)$/i;
    const DISABLED_TITLE_RX = /\[(?:OFF|Disabled)\]\s*$/i;

    function getRuntime() {
        const g = typeof globalThis !== "undefined" ? globalThis : {};
        if (!g[RUNTIME_KEY] || typeof g[RUNTIME_KEY] !== "object") {
            g[RUNTIME_KEY] = {
                activeLang: null,
                codePacks: new Map(),
                resolved: new Map(),
                cardCache: new Map(),
                warnings: []
            };
        }
        return g[RUNTIME_KEY];
    }

    function escapeRegExp(str) {
        return String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    function foldAccent(str) {
        return String(str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }

    function slugifyId(raw) {
        return String(raw || "")
            .replace(/^Dict\s*Pack\s*:\s*/i, "")
            .replace(/\s*\[(?:ON|OFF|Disabled|Active|Inactive)\]\s*$/i, "")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9._-]+/g, "-")
            .replace(/^-+|-+$/g, "") || "unnamed-pack";
    }

    function normalizeLangToken(raw) {
        const s = String(raw || "").trim().toLowerCase().replace(/_/g, "-");
        if (!s || s === "all" || s === "any") return "*";
        return s;
    }

    function normalizeLang(raw) {
        const str = String(raw || "").trim();
        if (!str) return "*";
        if (str.includes(",")) {
            const tokens = str.split(",").map(normalizeLangToken).filter(Boolean);
            if (!tokens.length) return "*";
            return tokens.includes("*") ? "*" : [...new Set(tokens)].join(",");
        }
        return normalizeLangToken(str);
    }

    function langMatches(packLang, activeLang, includeEn) {
        const pRaw = normalizeLang(packLang);
        const aRaw = normalizeLang(activeLang);
        if (pRaw === "*" || aRaw === "*") return true;
        const pTokens = pRaw.split(",");
        const aTokens = aRaw.split(",");
        for (const pLang of pTokens) {
            if (pLang === "*") return true;
            const pBase = pLang.split("-")[0];
            if (includeEn && pBase === "en") return true;
            for (const aLang of aTokens) {
                if (aLang === "*") return true;
                if (pLang === aLang) return true;
                const aBase = aLang.split("-")[0];
                if (pBase && aBase && pBase === aBase) return true;
            }
        }
        return false;
    }

    function fnv1a32(str) {
        let h = 0x811c9dc5;
        const s = String(str || "");
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 0x01000193);
        }
        return (h >>> 0).toString(16);
    }

    function getStoryCards(opts) {
        if (opts && Array.isArray(opts.storyCards)) return opts.storyCards;
        if (typeof storyCards !== "undefined" && Array.isArray(storyCards)) return storyCards;
        if (typeof globalThis !== "undefined" && Array.isArray(globalThis.storyCards)) return globalThis.storyCards;
        return [];
    }

    function detectCSCPActiveLang(opts) {
        const cscp = (opts && opts.cscp)
            || (typeof globalThis !== "undefined" ? globalThis.AID_CSCP : null);
        if (cscp && typeof cscp.read === "function") {
            try {
                const pkt = cscp.read();
                if (pkt && pkt.modules && typeof pkt.modules === "object") {
                    for (const mod of Object.values(pkt.modules)) {
                        if (mod && typeof mod.lang === "string" && mod.lang.trim()) {
                            return normalizeLang(mod.lang);
                        }
                    }
                }
                if (pkt && typeof pkt.lang === "string" && pkt.lang.trim()) {
                    return normalizeLang(pkt.lang);
                }
            } catch (_) {}
        }
        const cards = getStoryCards(opts);
        for (const c of cards) {
            if (!c || typeof c !== "object") continue;
            if (String(c.type || "").trim() !== "SysConfig") continue;
            const title = String(c.title || "").trim();
            if (!/^(?:Loca-?LoLa|Localized\s+Languages)\b/i.test(title)) continue;
            if (DISABLED_TITLE_RX.test(title)) continue;
            const entry = String(c.entry || "");
            const m = entry.match(/(?:(?:ISO|Language)\s*Code\s*:\s*([a-z0-9-]+)|Active\s+Language\s*:[^\n(]*\(([a-z0-9-]+)\))/i);
            if (m && (m[1] || m[2])) {
                return normalizeLang(m[1] || m[2]);
            }
        }
        return null;
    }

    function setActiveLang(lang) {
        const rt = getRuntime();
        rt.activeLang = lang ? normalizeLang(lang) : null;
        rt.resolved.clear();
        return rt.activeLang;
    }

    function getActiveLang(opts = {}) {
        if (opts && typeof opts.lang === "string" && opts.lang.trim()) {
            return normalizeLang(opts.lang);
        }
        const rt = getRuntime();
        if (rt.activeLang) return rt.activeLang;
        const cscpLang = detectCSCPActiveLang(opts);
        if (cscpLang) return cscpLang;
        return "en";
    }

    // ========================================================================
    // Canonical Tier-0 Shared Baseline (`common.*`)
    // ========================================================================

    const BUILTIN_COMMON_PACKS = [
        {
            id: "common-universal",
            version: "1.0.0",
            lang: "*",
            priority: 0,
            mode: "merge",
            dicts: {
                "common.ooc_markers": ["ooc", "oob"],
                "common.non_person_types": [
                    "location", "place", "organization", "faction",
                    "thing", "item", "object", "event", "lore",
                    "concept", "race", "species"
                ],
                "common.bool_true": ["true", "t", "yes", "y", "on"],
                "common.bool_false": ["false", "f", "no", "n", "off"],
                "common.reserved_cards": [
                    "shared library", "input modifier", "context modifier",
                    "output modifier", "lsiv2 guide", "state display",
                    "console log", "debug log", "critical data",
                    "debug data", "edit to enable auto-cards"
                ]
            }
        },
        {
            id: "common-en",
            version: "1.0.0",
            lang: "en",
            priority: 0,
            mode: "merge",
            dicts: {
                "common.venues": [
                    "tavern", "inn", "shop", "store", "market", "guild",
                    "clinic", "academy", "school", "castle", "fortress",
                    "palace", "tower", "temple", "church", "shrine",
                    "hall", "chamber", "room", "office", "house", "manor",
                    "estate", "warehouse", "workshop", "forge", "bakery",
                    "apothecary", "library", "archive", "dock", "pier", "gate"
                ],
                "common.honorifics": ["mr.", "ms.", "mrs.", "mx.", "dr."],
                "common.abbreviations": [
                    "Dr", "Mrs", "Mr", "Ms", "Mx", "Jr", "Sr", "Prof", "Gen",
                    "Col", "Capt", "Maj", "Lt", "Cpl", "Sgt", "Pvt",
                    "e.g", "i.e", "etc", "vs", "cf", "viz", "et al", "ibid", "id",
                    "in", "ft", "yd", "mi", "km", "cm", "mm", "kg", "g", "mg",
                    "lb", "oz", "ml", "L", "cc", "sq", "cu", "F", "C",
                    "St", "Ave", "Blvd", "Rd", "Ct", "Pl", "P.O", "Co", "Corp",
                    "Inc", "Ltd", "Assn", "Dept", "Univ", "Gov", "Mfg",
                    "Jan", "Feb", "Mar", "Apr", "Jun", "Jul", "Aug", "Sep",
                    "Oct", "Nov", "Dec",
                    "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun",
                    "A.M", "P.M",
                    "Ph.D", "M.D", "B.A", "B.S", "M.A", "J.D", "Esq",
                    "U.S", "U.S.A", "U.K", "E.U", "N.A.S.A", "F.B.I",
                    "C.I.A", "D.E.A", "I.C.E",
                    "Vol", "Chap", "Sec", "Para", "App", "Conf", "Min", "Max",
                    "Avg", "No", "Fig", "ex."
                ],
                "common.pe_headings": [
                    "setting", "style", "writing style", "world", "notes",
                    "plot", "rules", "instructions", "ai instructions",
                    "summary", "genre", "tone", "theme", "pov", "perspective",
                    "author's note", "authors note", "memory", "backstory",
                    "character", "characters", "protagonist", "you", "player",
                    "inventory", "stats", "skills", "location", "system",
                    "format", "constraints", "guidelines", "entity", "card"
                ]
            }
        }
    ];

    // ========================================================================
    // Pack Parsing (`SysDict` subset-YAML & JSON)
    // ========================================================================

    function unquoteValue(raw) {
        const s = String(raw || "").trim();
        if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
            return s.slice(1, -1).replace(/\\([nrt"\\])/g, (_, ch) => {
                if (ch === "n") return "\n";
                if (ch === "r") return "\r";
                if (ch === "t") return "\t";
                return ch;
            });
        }
        if (s.startsWith("'") && s.endsWith("'") && s.length >= 2) {
            return s.slice(1, -1);
        }
        return s;
    }

    function parseMetaLines(text, target) {
        for (const rawLine of String(text || "").split(/\r?\n/)) {
            const line = rawLine.trim();
            if (!line) continue;
            if (SECTION_HEADER_RX.test(line)) break;
            const m = line.match(META_LINE_RX);
            if (!m) continue;
            const k = m[1].toLowerCase();
            const v = unquoteValue(m[2]);
            if (k === "id" && v) target.id = slugifyId(v);
            else if (k === "version" && v) target.version = v;
            else if (k === "lang" && v) target.lang = normalizeLang(v);
            else if (k === "priority") {
                const n = Number(v);
                if (Number.isFinite(n)) target.priority = n;
            } else if (k === "mode" && (v === "merge" || v === "replace")) {
                target.mode = v;
            }
        }
    }

    function parseSubsetYamlBody(body, packId, defaultMode, warnings) {
        const dicts = Object.create(null);
        let curNs = null;
        let curSec = null;
        const lines = String(body || "").split(/\r?\n/);

        for (let idx = 0; idx < lines.length; idx++) {
            const rawLine = lines[idx];
            const trimmed = rawLine.trim();
            if (!trimmed || trimmed.startsWith("#")) continue;

            // Unindented `<domain>.<key>:` or `<domain>.<key> [lang1,lang2]:` header
            if (!/^\s/.test(rawLine)) {
                const secMatch = trimmed.match(SECTION_HEADER_RX);
                if (secMatch) {
                    curNs = secMatch[1].toLowerCase();
                    const secLang = secMatch[2] ? normalizeLang(secMatch[2]) : null;
                    if (!Array.isArray(dicts[curNs])) {
                        dicts[curNs] = [];
                    }
                    let existing = dicts[curNs].find(s => s.lang === secLang);
                    if (!existing) {
                        existing = { lang: secLang, op: defaultMode, add: [], remove: [], map: null };
                        dicts[curNs].push(existing);
                    }
                    curSec = existing;
                    continue;
                }
            }

            if (!curNs || !curSec) {
                if (META_LINE_RX.test(trimmed)) continue;
                warnings.push({ packId, line: idx + 1, text: trimmed.slice(0, 80), reason: "Content outside namespace section" });
                continue;
            }

            const sec = curSec;
            if (trimmed.startsWith("+ ") || trimmed === "+") {
                const term = unquoteValue(trimmed.slice(1));
                if (term) sec.add.push(term);
                continue;
            }
            if (trimmed.startsWith("- ") || trimmed === "-") {
                const term = unquoteValue(trimmed.slice(1));
                if (term) sec.remove.push(term);
                continue;
            }

            const kvMatch = trimmed.match(/^([^:]+?)\s*:\s*(.*)$/);
            if (kvMatch) {
                const k = unquoteValue(kvMatch[1]);
                const rawVal = kvMatch[2].trim();
                // YAML literal block scalar: `key: |`
                if (rawVal === "|") {
                    const keyIndent = (rawLine.match(/^\s*/) || [""])[0].length;
                    const blockLines = [];
                    let stripIndent = null;
                    let j = idx + 1;
                    for (; j < lines.length; j++) {
                        const nextRaw = lines[j];
                        if (!nextRaw.trim()) {
                            blockLines.push(null);
                            continue;
                        }
                        const lineIndent = (nextRaw.match(/^\s*/) || [""])[0].length;
                        if (lineIndent <= keyIndent) break;
                        if (stripIndent === null || lineIndent < stripIndent) {
                            stripIndent = lineIndent;
                        }
                        blockLines.push(nextRaw);
                    }
                    while (blockLines.length > 0 && blockLines[blockLines.length - 1] === null) {
                        blockLines.pop();
                    }
                    const joined = blockLines
                        .map(l => (l === null ? "" : l.slice(stripIndent || 0)))
                        .join("\n");
                    if (k) {
                        sec.map ??= Object.create(null);
                        sec.map[k] = joined;
                    }
                    idx = j - 1;
                    continue;
                }
                const v = unquoteValue(rawVal);
                if (k.toLowerCase() === "mode" && (v === "merge" || v === "replace")) {
                    sec.op = v;
                } else if (k) {
                    sec.map ??= Object.create(null);
                    sec.map[k] = v;
                }
                continue;
            }

            warnings.push({ packId, line: idx + 1, text: trimmed.slice(0, 80), reason: "Unrecognized SysDict line" });
        }

        return dicts;
    }

    function normalizeSingleSection(val, defaultMode) {
        if (!val || typeof val !== "object") return null;
        if (Array.isArray(val.add) || Array.isArray(val.remove) || val.op || val.map || Object.prototype.hasOwnProperty.call(val, "lang")) {
            return {
                lang: val.lang ? normalizeLang(val.lang) : null,
                op: val.op === "replace" ? "replace" : (val.op === "remove" ? "remove" : defaultMode),
                add: Array.isArray(val.add) ? val.add.map(String).filter(Boolean) : [],
                remove: Array.isArray(val.remove) ? val.remove.map(String).filter(Boolean) : [],
                map: (val.map && typeof val.map === "object") ? Object.assign(Object.create(null), val.map) : null
            };
        }
        return { lang: null, op: defaultMode, add: [], remove: [], map: Object.assign(Object.create(null), val) };
    }

    function normalizePackSpec(raw, defaultPriority = 50, source = "code") {
        if (!raw || typeof raw !== "object") return null;
        const id = slugifyId(raw.id || raw.name || "pack");
        const priority = Number.isFinite(Number(raw.priority)) ? Number(raw.priority) : defaultPriority;
        const lang = normalizeLang(raw.lang || "*");
        const mode = raw.mode === "replace" ? "replace" : "merge";
        const version = String(raw.version || "1.0.0").trim();
        const dicts = Object.create(null);

        if (raw.dicts && typeof raw.dicts === "object") {
            for (const [rawNs, val] of Object.entries(raw.dicts)) {
                const ns = String(rawNs || "").trim().toLowerCase();
                if (!ns) continue;
                if (Array.isArray(val)) {
                    if (val.length > 0 && typeof val[0] === "object" && val[0] !== null) {
                        const secs = val.map(v => normalizeSingleSection(v, mode)).filter(Boolean);
                        if (secs.length) dicts[ns] = secs;
                    } else {
                        dicts[ns] = [{ lang: null, op: mode, add: val.map(String).filter(Boolean), remove: [], map: null }];
                    }
                } else if (val && typeof val === "object") {
                    const sec = normalizeSingleSection(val, mode);
                    if (sec) dicts[ns] = [sec];
                }
            }
        }

        return { id, version, lang, priority, mode, source, dicts };
    }

    function parseSysDictCard(card, warnings) {
        if (!card || typeof card !== "object") return null;
        if (String(card.type || "").trim().toLowerCase() !== "sysdict") return null;
        const title = String(card.title || "").trim();
        if (DISABLED_TITLE_RX.test(title)) return null;

        const entry = String(card.entry || "");
        const desc = String(card.description || "");
        const rt = getRuntime();
        const cacheKey = `${title}::${fnv1a32(entry + "\n" + desc)}`;
        if (rt.cardCache.has(cacheKey)) {
            return rt.cardCache.get(cacheKey);
        }

        const meta = {
            id: slugifyId(title),
            version: "1.0.0",
            lang: "*",
            priority: 80,
            mode: "merge"
        };
        parseMetaLines(entry, meta);

        const trimmedDesc = desc.trim();
        let pack = null;
        if (trimmedDesc.startsWith("{")) {
            try {
                const parsed = JSON.parse(trimmedDesc);
                pack = normalizePackSpec(Object.assign({}, meta, parsed), meta.priority, "card");
            } catch (err) {
                warnings.push({ packId: meta.id, line: 1, text: trimmedDesc.slice(0, 80), reason: `Invalid JSON: ${err.message}` });
                return null;
            }
        } else {
            parseMetaLines(desc, meta);
            const dicts = parseSubsetYamlBody(desc, meta.id, meta.mode, warnings);
            pack = {
                id: meta.id,
                version: meta.version,
                lang: meta.lang,
                priority: meta.priority,
                mode: meta.mode,
                source: "card",
                dicts
            };
        }

        rt.cardCache.set(cacheKey, pack);
        return pack;
    }

    // ========================================================================
    // Pack Discovery & Resolution
    // ========================================================================

    function registerPack(rawPack) {
        const norm = normalizePackSpec(rawPack, 50, "code");
        if (!norm) return null;
        const rt = getRuntime();
        rt.codePacks.set(norm.id, norm);
        rt.resolved.clear();
        return norm;
    }

    function collectPacks(opts = {}) {
        const rt = getRuntime();
        const activeLang = getActiveLang(opts);
        const includeEn = Boolean(opts.includeEn);
        const all = [];

        for (const p of BUILTIN_COMMON_PACKS) {
            all.push(normalizePackSpec(p, 0, "builtin"));
        }

        if (typeof globalThis !== "undefined" && globalThis.AID_DICTS && typeof globalThis.AID_DICTS === "object") {
            const list = Array.isArray(globalThis.AID_DICTS)
                ? globalThis.AID_DICTS
                : Object.values(globalThis.AID_DICTS);
            for (const raw of list) {
                const p = normalizePackSpec(raw, 25, "global");
                if (p) all.push(p);
            }
        }

        for (const p of rt.codePacks.values()) {
            all.push(p);
        }

        const cards = getStoryCards(opts);
        for (const c of cards) {
            const p = parseSysDictCard(c, rt.warnings);
            if (p) all.push(p);
        }

        return all
            .filter(p => p && langMatches(p.lang, activeLang, includeEn))
            .sort((a, b) => (a.priority - b.priority) || (a.id < b.id ? -1 : (a.id > b.id ? 1 : 0)));
    }

    function resolveNamespace(ns, opts = {}) {
        const key = String(ns || "").trim().toLowerCase();
        const activeLang = getActiveLang(opts);
        const includeEn = Boolean(opts.includeEn);
        const lowercase = opts.lowercase !== false;
        const fold = Boolean(opts.foldAccent);
        const rt = getRuntime();

        const packs = collectPacks(opts);
        const matching = packs.filter(p => p.dicts && Object.prototype.hasOwnProperty.call(p.dicts, key));
        const fp = `${key}|${activeLang}|${includeEn ? 1 : 0}|${lowercase ? 1 : 0}|${fold ? 1 : 0}|`
            + matching.map(p => `${p.id}@${p.version}:${p.priority}`).join(",");

        // Only reuse cache when no custom storyCards array was passed
        const canCache = !(opts && opts.storyCards);
        if (canCache && rt.resolved.has(fp)) {
            return rt.resolved.get(fp);
        }

        const list = [];
        const seen = new Map(); // normalized -> index in list (null if removed)
        const map = Object.create(null);
        const trace = new Map();

        const normToken = (t) => {
            let s = String(t || "").trim();
            if (fold) s = foldAccent(s);
            return lowercase ? s.toLowerCase() : s;
        };

        for (const pack of matching) {
            const rawSecs = pack.dicts[key];
            const sections = Array.isArray(rawSecs) ? rawSecs : [rawSecs];
            for (const sec of sections) {
                if (!sec) continue;
                if (!langMatches(sec.lang || pack.lang, activeLang, includeEn)) continue;
                if (sec.op === "replace") {
                    list.length = 0;
                    seen.clear();
                    for (const k of Object.keys(map)) delete map[k];
                    trace.clear();
                }
                if (sec.op !== "remove" && Array.isArray(sec.add)) {
                    for (const rawTerm of sec.add) {
                        const tok = normToken(rawTerm);
                        if (!tok) continue;
                        const lKey = tok.toLowerCase();
                        if (!seen.has(lKey)) {
                            seen.set(lKey, list.length);
                            list.push(tok);
                        }
                        const hist = trace.get(lKey) || [];
                        hist.push(`+${pack.id}`);
                        trace.set(lKey, hist);
                    }
                }
                const removals = sec.op === "remove"
                    ? [...(sec.add || []), ...(sec.remove || [])]
                    : (sec.remove || []);
                for (const rawRem of removals) {
                    const tok = normToken(rawRem);
                    if (!tok) continue;
                    const lKey = tok.toLowerCase();
                    if (seen.has(lKey)) {
                        seen.delete(lKey);
                    }
                    const hist = trace.get(lKey) || [];
                    hist.push(`-${pack.id}`);
                    trace.set(lKey, hist);
                    if (Object.prototype.hasOwnProperty.call(map, lKey)) {
                        delete map[lKey];
                    }
                }
                if (sec.map && typeof sec.map === "object") {
                    for (const [mk, mv] of Object.entries(sec.map)) {
                        const mKey = lowercase ? String(mk).trim().toLowerCase() : String(mk).trim();
                        if (mKey) map[mKey] = mv;
                    }
                }
            }
        }

        const finalList = Object.freeze(list.filter(item => seen.has(item.toLowerCase())));
        const set = new Set(finalList.map(item => item.toLowerCase()));
        const entry = {
            fingerprint: fp,
            list: finalList,
            set,
            map: Object.freeze(map),
            trace,
            regexes: new Map()
        };

        if (canCache) {
            rt.resolved.set(fp, entry);
        }
        return entry;
    }

    function getList(ns, opts) {
        return resolveNamespace(ns, opts).list;
    }

    function getSet(ns, opts) {
        return resolveNamespace(ns, opts).set;
    }

    function getMap(ns, opts) {
        return resolveNamespace(ns, opts).map;
    }

    function has(ns, value, opts) {
        const set = resolveNamespace(ns, opts).set;
        const needle = opts && opts.foldAccent
            ? foldAccent(String(value || "").trim()).toLowerCase()
            : String(value || "").trim().toLowerCase();
        return set.has(needle);
    }

    function unicodeWordRx(terms, flags = "iu") {
        const sorted = [...new Set((Array.isArray(terms) ? terms : []).map(t => String(t || "").trim()).filter(Boolean))]
            .sort((a, b) => b.length - a.length);
        if (sorted.length === 0) return /(?!)/;
        const alt = sorted.map(escapeRegExp).join("|");
        return new RegExp(`(?<![\\p{L}\\p{N}_])(?:${alt})(?![\\p{L}\\p{N}_])`, flags);
    }

    function getRegex(ns, builderFn, opts = {}) {
        const res = resolveNamespace(ns, opts);
        const cacheTag = String(opts.cacheTag || "default");
        if (res.regexes.has(cacheTag)) {
            return res.regexes.get(cacheTag);
        }
        const rx = typeof builderFn === "function"
            ? builderFn(res.list, res.map, { escapeRegExp, unicodeWordRx })
            : unicodeWordRx(res.list, opts.flags || "iu");
        res.regexes.set(cacheTag, rx);
        return rx;
    }

    function listPacks(opts = {}) {
        const activeLang = getActiveLang(opts);
        const includeEn = Boolean(opts.includeEn);
        const includeAll = Boolean(opts.includeAll);
        const out = [];
        for (const p of collectPacks(opts)) {
            const activeNamespaces = [];
            for (const [ns, rawSecs] of Object.entries(p.dicts || {})) {
                const sections = Array.isArray(rawSecs) ? rawSecs : [rawSecs];
                if (includeAll || sections.some(sec => sec && langMatches(sec.lang || p.lang, activeLang, includeEn))) {
                    activeNamespaces.push(ns);
                }
            }
            if (!includeAll && activeNamespaces.length === 0) continue;
            out.push({
                id: p.id,
                version: p.version,
                lang: p.lang,
                priority: p.priority,
                source: p.source,
                namespaces: activeNamespaces
            });
        }
        return out;
    }

    function explain(ns, opts = {}) {
        const res = resolveNamespace(ns, opts);
        const out = [];
        for (const [term, history] of res.trace.entries()) {
            out.push({ term, active: res.set.has(term), history: [...history] });
        }
        return out;
    }

    function getWarnings() {
        return [...getRuntime().warnings];
    }

    function clearCache() {
        const rt = getRuntime();
        rt.resolved.clear();
        rt.cardCache.clear();
        rt.warnings.length = 0;
    }

    // ========================================================================
    // SysDict Story Card Lifecycle Helpers (Shared by IE, Loca-LoLa, Tuners)
    // ========================================================================

    function normalizeCardMatchSlug(raw) {
        return String(raw || "")
            .replace(/^Dict(?:\s*Pack)?\s*:\s*/i, "")
            .replace(/\s*\[(?:ON|OFF|Disabled|Active|Inactive)\]\s*$/i, "")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9._-]+/g, "-")
            .replace(/^-+|-+$/g, "");
    }

    function toIdSlugSet(idOrAliases) {
        const set = new Set();
        const items = Array.isArray(idOrAliases) ? idOrAliases : [idOrAliases];
        for (const item of items) {
            const s = normalizeCardMatchSlug(item);
            if (s) set.add(s);
        }
        return set;
    }

    function findPackCard(storyCards, idOrAliases) {
        const cards = Array.isArray(storyCards) ? storyCards : getStoryCards({});
        if (!Array.isArray(cards) || cards.length === 0) return null;
        const targets = toIdSlugSet(idOrAliases);
        if (targets.size === 0) return null;

        for (const card of cards) {
            if (!card || typeof card !== "object") continue;
            if (String(card.type || "").trim().toLowerCase() !== "sysdict") continue;
            const entryStr = String(card.entry || "");
            const idMatch = entryStr.match(/^#?\s*id\s*:\s*(.+)$/im);
            if (idMatch && idMatch[1] && targets.has(normalizeCardMatchSlug(idMatch[1]))) {
                return card;
            }
            const titleSlug = normalizeCardMatchSlug(card.title || "");
            if (titleSlug && targets.has(titleSlug)) {
                return card;
            }
        }
        return null;
    }

    function upsertNewPackCard(cards, pack, addFn) {
        const title = String(pack.title || `Dict Pack: ${pack.id} [ON]`).trim();
        const entry = String(pack.entry || "");
        const description = String(pack.description || "");
        const beforeLen = cards.length;
        if (typeof addFn === "function") {
            addFn("", entry, "SysDict", title, description);
        }
        if (cards.length === beforeLen) {
            const created = { title, keys: "", entry, type: "SysDict", description };
            cards.push(created);
            return created;
        }
        return cards[cards.length - 1];
    }

    function seedPacks(packs, opts = {}) {
        const cards = Array.isArray(opts.storyCards) ? opts.storyCards : getStoryCards(opts);
        const list = Array.isArray(packs) ? packs : (packs ? [packs] : []);
        const skipExisting = opts.skipExisting !== false;
        const addFn = typeof opts.addStoryCard === "function"
            ? opts.addStoryCard
            : (typeof addStoryCard === "function"
                ? addStoryCard
                : (typeof globalThis !== "undefined" && typeof globalThis.addStoryCard === "function" ? globalThis.addStoryCard : null));

        const ids = [];
        let added = 0;
        let skipped = 0;

        if (!Array.isArray(cards)) {
            return { added: 0, skipped: list.length, ids: [] };
        }

        for (const pack of list) {
            if (!pack || typeof pack !== "object") continue;
            const packId = normalizeCardMatchSlug(pack.id || pack.title || "");
            const aliases = [packId, pack.title || ""];
            if (Array.isArray(pack.aliases)) aliases.push(...pack.aliases);

            if (skipExisting && findPackCard(cards, aliases)) {
                skipped++;
                continue;
            }

            upsertNewPackCard(cards, pack, addFn);
            if (packId) ids.push(packId);
            added++;
        }

        if (added > 0) {
            clearCache();
        }
        return { added, skipped, ids };
    }

    function formatToggleTitle(title, enabled) {
        const base = String(title || "Dict Pack")
            .replace(/\s*\[(?:ON|OFF|Disabled|Active|Inactive)\]\s*$/i, "")
            .trim();
        return `${base} [${enabled ? "ON" : "OFF"}]`;
    }

    function setPackEnabled(storyCards, idOrAliases, enabled) {
        const want = Boolean(enabled);
        const card = findPackCard(storyCards, idOrAliases);
        if (!card) {
            return { found: false, changed: false, enabled: want, card: null };
        }
        const curTitle = String(card.title || "").trim();
        const curEnabled = !DISABLED_TITLE_RX.test(curTitle);
        const nextTitle = formatToggleTitle(curTitle, want);
        const changed = curTitle !== nextTitle || curEnabled !== want;
        if (changed) {
            card.title = nextTitle;
            clearCache();
        }
        return { found: true, changed, enabled: want, card };
    }

    function resetPack(storyCards, pack, opts = {}) {
        const cards = Array.isArray(storyCards) ? storyCards : getStoryCards(opts);
        if (!Array.isArray(cards) || !pack || typeof pack !== "object") {
            return { action: "noop", card: null };
        }
        const aliases = [pack.id || "", pack.title || ""];
        if (Array.isArray(pack.aliases)) aliases.push(...pack.aliases);
        const existing = findPackCard(cards, aliases);
        if (existing) {
            existing.title = String(pack.title || formatToggleTitle(existing.title, true)).trim();
            existing.keys = "";
            existing.type = "SysDict";
            existing.entry = String(pack.entry || "");
            existing.description = String(pack.description || "");
            clearCache();
            return { action: "reset", card: existing };
        }
        const addFn = typeof opts.addStoryCard === "function"
            ? opts.addStoryCard
            : (typeof addStoryCard === "function"
                ? addStoryCard
                : (typeof globalThis !== "undefined" && typeof globalThis.addStoryCard === "function" ? globalThis.addStoryCard : null));
        const created = upsertNewPackCard(cards, pack, addFn);
        clearCache();
        return { action: "seeded", card: created };
    }

    function getCatalogStatus(storyCards, catalog) {
        const cards = Array.isArray(storyCards) ? storyCards : getStoryCards({});
        const list = Array.isArray(catalog) ? catalog : [];
        return list.map(pack => {
            const aliases = [pack.id || "", pack.title || ""];
            if (Array.isArray(pack.aliases)) aliases.push(...pack.aliases);
            const card = findPackCard(cards, aliases);
            const meta = {
                id: normalizeCardMatchSlug(pack.id || pack.title || ""),
                version: "1.0.0",
                lang: pack.lang || "*",
                priority: Number.isFinite(Number(pack.priority)) ? Number(pack.priority) : 50,
                mode: "merge"
            };
            parseMetaLines(String(card ? card.entry : pack.entry || ""), meta);
            let status = "unseeded";
            if (card) {
                status = DISABLED_TITLE_RX.test(String(card.title || "").trim()) ? "off" : "on";
            }
            return {
                id: meta.id,
                title: String(pack.title || (card ? card.title : meta.id)),
                status,
                priority: meta.priority,
                lang: meta.lang,
                card
            };
        });
    }

    return {
        BUILTIN_COMMON_PACKS,
        escapeRegExp,
        foldAccent,
        unicodeWordRx,
        registerPack,
        setActiveLang,
        getActiveLang,
        getList,
        getSet,
        getMap,
        has,
        getRegex,
        listPacks,
        explain,
        getWarnings,
        clearCache,
        findPackCard,
        seedPacks,
        setPackEnabled,
        resetPack,
        getCatalogStatus
    };
});

/**
 * AID-Stdio — Shared Unix-Style FD 0-4 I/O Redirection, Story Card Routing & Toast Library
 *
 * Centralizes command unwrapping, quote/paren-aware FD 0-4 redirection parsing
 * (with fail-closed MP leak prevention), targeted `state.message` toast emission,
 * hardened Story Card target writes, and module boundary lifecycle helpers.
 * License: MIT
 */
(function (root, factory) {
    const mp = (typeof root.AIDMp === "object" && root.AIDMp)
        ? root.AIDMp
        : (typeof require === "function" ? require("./aid-mp.js") : null);
    const api = factory(mp);
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    }
    root.AIDStdio = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (AIDMp) {
    "use strict";

    const DLL_START = "\u200D\uFE00\u200D";
    const STAMP_START = "\u200D\u200C\u200D";
    const SYSTEM_CARD_TYPES = new Set(["sysconfig", "systask", "sysdata", "sysdict"]);
    const RESERVED_SYSTEM_TITLES = new Set([
        "shared library",
        "input modifier",
        "context modifier",
        "output modifier",
        "lsiv2 guide",
        "state display",
        "console log",
        "debug log",
        "critical data",
        "debug data",
        "edit to enable auto-cards"
    ]);
    const SYSTEM_TITLE_RX = /^(?:configure\s+.+|system\s+modules.*|auto-?cards.*|entity\s+cards.*|inner\s+entity.*|inner\s+self.*|loca-?lola.*|localized\s+languages.*|.+\s+(?:settings|diagnostics|record\s+data)|.+\s+task(?:\s*[—–-]*\s*\(do not edit\)|\s+—\s+do\s+not\s+edit)|.+\s+directive\s+—\s+do\s+not\s+edit)$/i;
    const SYSTEM_KEYS_RX = /do_not_edit|do not edit|\{[a-z0-9_-]+:task\}/i;

    function cleanPlayerName(name) {
        if (AIDMp && typeof AIDMp.cleanPlayerName === "function") {
            return AIDMp.cleanPlayerName(name);
        }
        return String(name || "")
            .replace(/^[^\u200B]*\u200B\s*/, "")
            .replace(/[\u200B-\u200D]/g, "")
            .replace(/\s+/g, " ")
            .trim();
    }

    function countUnquotedParens(str) {
        let open = 0;
        let close = 0;
        let quote = null;
        let escaped = false;
        for (let i = 0; i < str.length; i++) {
            const ch = str[i];
            if (escaped) {
                escaped = false;
                continue;
            }
            if (ch === "\\" && quote) {
                escaped = true;
                continue;
            }
            if (quote) {
                if (ch === quote) quote = null;
                continue;
            }
            if (ch === '"' || ch === "'" || ch === "\u201C" || ch === "\u2018") {
                quote = ch;
                continue;
            }
            if (ch === "(") open++;
            else if (ch === ")") close++;
        }
        return { open, close };
    }

    function postCleanCommand(cmd) {
        let out = String(cmd || "").trim();
        if (!out) return "";
        const isHelpQuery = /^\/[a-zA-Z0-9_-]+\s+-\?$/.test(out) || /^\/[a-zA-Z0-9_-]+\s+--\?$/.test(out);
        if (!isHelpQuery) {
            out = out.replace(/[.!?,;:]+$/, "").trim();
        }
        while (out.endsWith(")")) {
            const { open, close } = countUnquotedParens(out);
            if (close > open) {
                out = out.slice(0, -1).trimEnd();
                if (!isHelpQuery) {
                    out = out.replace(/[.!?,;:]+$/, "").trim();
                }
            } else {
                break;
            }
        }
        return out;
    }

    function cleanRawActor(rawActor, roster) {
        if (typeof rawActor !== "string") return null;
        const stripped = rawActor
            .replace(/(?:\[[^\]]*\]\s*)+/g, " ")
            .replace(/^\s*Author\s+as\s+/i, "")
            .replace(/:\s*$/, "")
            .trim();
        const cleaned = cleanPlayerName(stripped);
        if (!cleaned || cleaned.toLowerCase() === "you") return null;
        if (roster && roster.aliasToCanon && roster.aliasToCanon[cleaned.toLowerCase()]) {
            return roster.aliasToCanon[cleaned.toLowerCase()];
        }
        return cleaned;
    }

    function unwrapCommandInputWithActor(rawInput, roster) {
        const s = String(rawInput || "").trim();
        if (!s) return { command: "", actor: null };

        // 1. Say mode (straight & curly quotes, apostrophes allowed in actor/authoring tags)
        const sayRx = /(?:^|\n)(?:>\s*)?([^\n"\u201C]+?)\s*(?:says?|asks?|exclaims?|shouts?),?\s*(?:"([\s\S]*?)"|\u201C([\s\S]*?)\u201D|'([\s\S]*?)'|\u2018([\s\S]*?)\u2019)[\s.!?]*$/i;
        const sayMatch = s.match(sayRx);
        if (sayMatch) {
            const rawActor = sayMatch[1];
            let inner = sayMatch[2] ?? sayMatch[3] ?? sayMatch[4] ?? sayMatch[5] ?? "";
            if (sayMatch[2] !== undefined) {
                const quoteCount = (inner.match(/"/g) || []).length;
                if (quoteCount % 2 === 1) inner += '"';
            }
            const cmd = postCleanCommand(inner);
            if (cmd.startsWith("/")) {
                return { command: cmd, actor: cleanRawActor(rawActor, roster) };
            }
        }

        // 2. Do mode with leading '>'
        const doMatch = s.match(/^(?:>\s*)(?:((?:\[[^\]]*\]\s*)*(?:[^\n/]+?))\s+)?(\/[a-zA-Z][a-zA-Z0-9_-]*(?:[\s\S]*?)?)$/);
        if (doMatch) {
            return {
                command: postCleanCommand(doMatch[2]),
                actor: cleanRawActor(doMatch[1] || "", roster)
            };
        }

        // 3. Raw / Story / Authoring mode
        const rawMatch = s.match(/^(?:(?:\[[^\]]*\]\s*)*(?:Author\s+as\s+([^\n/:]+):?\s+)?|(?:(You):?\s+))?(\/[a-zA-Z][a-zA-Z0-9_-]*(?:[\s\S]*?)?)$/i);
        if (rawMatch) {
            return {
                command: postCleanCommand(rawMatch[3]),
                actor: cleanRawActor(rawMatch[1] || rawMatch[2] || "", roster)
            };
        }

        return { command: postCleanCommand(s), actor: null };
    }

    function unwrapCommandInput(rawInput) {
        return unwrapCommandInputWithActor(rawInput).command;
    }

    function cloneMeta(m) {
        if (!m || typeof m !== "object") return undefined;
        const copy = { mode: m.mode };
        if (Array.isArray(m.targets)) copy.targets = [...m.targets];
        if (m.card && typeof m.card === "object") copy.card = { ...m.card };
        return copy;
    }

    function splitShellTokens(raw) {
        const s = String(raw || "");
        const tokens = [];
        let i = 0;

        while (i < s.length) {
            while (i < s.length && /\s/.test(s[i])) i++;
            if (i >= s.length) break;

            let tok = "";
            let quoted = false;
            let quote = null;
            let escaped = false;
            let parenDepth = 0;
            let unclosedParen = false;
            const looksLikeRedir = /^(?:[0-4]?(?:>>|>)|&(?:>>|>)|(?:>>|>)[+-])/.test(s.slice(i));

            while (i < s.length) {
                const ch = s[i];
                if (escaped) {
                    tok += ch;
                    escaped = false;
                    i++;
                    continue;
                }
                if (ch === "\\") {
                    tok += ch;
                    escaped = true;
                    i++;
                    continue;
                }
                if (quote) {
                    tok += ch;
                    if (ch === quote) quote = null;
                    i++;
                    continue;
                }
                if (ch === '"' || ch === "'" || ch === "\u201C" || ch === "\u2018") {
                    quoted = true;
                    quote = ch;
                    tok += ch;
                    i++;
                    continue;
                }
                if (looksLikeRedir && ch === "(") {
                    parenDepth++;
                    tok += ch;
                    i++;
                    continue;
                }
                if (looksLikeRedir && ch === ")" && parenDepth > 0) {
                    parenDepth--;
                    tok += ch;
                    i++;
                    continue;
                }
                if (parenDepth === 0 && /\s/.test(ch)) {
                    break;
                }
                tok += ch;
                i++;
            }
            if (parenDepth > 0) unclosedParen = true;
            tokens.push({ raw: tok, quoted: quoted && !looksLikeRedir, looksLikeRedir, unclosedParen });
        }
        return tokens;
    }

    function splitCommaArgs(inner) {
        const args = [];
        let cur = "";
        let quote = null;
        let escaped = false;
        for (let i = 0; i < inner.length; i++) {
            const ch = inner[i];
            if (escaped) {
                cur += ch;
                escaped = false;
                continue;
            }
            if (ch === "\\") {
                cur += ch;
                escaped = true;
                continue;
            }
            if (quote) {
                if (ch === quote) quote = null;
                else cur += ch;
                continue;
            }
            if (ch === '"' || ch === "'" || ch === "\u201C" || ch === "\u2018") {
                quote = ch;
                continue;
            }
            if (ch === ",") {
                args.push(cur.trim());
                cur = "";
                continue;
            }
            cur += ch;
        }
        if (cur.trim() !== "" || args.length > 0) {
            args.push(cur.trim());
        }
        return args.filter(Boolean);
    }

    function normalizeDestName(rawDest) {
        const d = String(rawDest || "").toLowerCase();
        if (d === "null" || d === "/dev/null" || d === "devnull") return "null";
        if (d === "toast" || d === "err") return "toast";
        if (d === "action" || d === "story") return "action";
        if (d === "llm" || d === "ai" || d === "context") return "llm";
        if (d === "storycard" || d === "card") return "storycard";
        return null;
    }

    function normalizeCardField(rawField) {
        const f = String(rawField || "").trim().toLowerCase();
        if (!f || f === "entry" || f === "value") return "entry";
        if (f === "notes" || f === "description" || f === "desc") return "description";
        if (f === "keys" || f === "triggers") return "keys";
        return null;
    }

    function parseRedirections(rawInput) {
        const redirects = { 0: "default", 1: "default", 2: "default", 3: "llm" };
        const meta = {};
        const applied = [];
        const errors = [];
        const cleanTokens = [];

        const tokens = splitShellTokens(rawInput);

        function failClosed(src, errMsg) {
            errors.push(errMsg);
            if (src === "both") {
                redirects[1] = "null";
                redirects[2] = "null";
                delete meta[1];
                delete meta[2];
            } else if (src >= 1 && src <= 4) {
                redirects[src] = "null";
                delete meta[src];
            }
        }

        function applyDest(src, op, rawDest, parenBody) {
            const mode = op === ">>" ? "append" : "overwrite";
            if (rawDest.startsWith("&")) {
                if (parenBody !== undefined) {
                    failClosed(src, `Unexpected arguments on FD duplication '${rawDest}(${parenBody})'`);
                    return;
                }
                const targetFd = parseInt(rawDest.slice(1), 10);
                if (Number.isNaN(targetFd) || targetFd < 0 || targetFd > 4) {
                    failClosed(src, `Invalid FD duplication target '${rawDest}'`);
                    return;
                }
                let effDest = redirects[targetFd];
                if (effDest === undefined || (effDest === "default" && (targetFd === 0 || targetFd === 4))) {
                    effDest = targetFd === 4 || targetFd === 0 ? "action" : "default";
                }
                const clonedMeta = cloneMeta(meta[targetFd]);
                if (src === "both") {
                    redirects[1] = effDest;
                    redirects[2] = effDest;
                    if (clonedMeta) {
                        meta[1] = cloneMeta(clonedMeta);
                        meta[2] = cloneMeta(clonedMeta);
                    } else {
                        delete meta[1];
                        delete meta[2];
                    }
                } else {
                    redirects[src] = effDest;
                    if (clonedMeta) meta[src] = clonedMeta;
                    else delete meta[src];
                }
                applied.push({ raw: `${src}>${rawDest}`, src, dest: effDest, ...(clonedMeta ? { meta: cloneMeta(clonedMeta) } : {}) });
                return;
            }

            let dest = normalizeDestName(rawDest);
            if (!dest) {
                failClosed(src, `Unknown redirection destination '${rawDest}'`);
                return;
            }

            let targetMeta;
            if (dest === "toast") {
                if (parenBody !== undefined) {
                    const targets = splitCommaArgs(parenBody);
                    if (targets.length === 1 && targets[0].toLowerCase() === "none") {
                        dest = "null";
                    } else if (targets.length > 0) {
                        targetMeta = { mode: "append", targets };
                    }
                }
                if (dest === "toast" && !targetMeta) {
                    targetMeta = { mode: "append" };
                }
            } else if (dest === "storycard") {
                if (parenBody === undefined) {
                    failClosed(src, `Story Card redirection '${rawDest}' requires (title[, field])`);
                    return;
                }
                const parts = splitCommaArgs(parenBody);
                const title = (parts[0] || "").trim();
                if (!title) {
                    failClosed(src, `Story Card redirection '${rawDest}(...)' requires a non-empty title`);
                    return;
                }
                const field = normalizeCardField(parts[1]);
                if (!field) {
                    failClosed(src, `Unknown Story Card field '${parts[1]}' (expected entry, notes, or keys)`);
                    return;
                }
                targetMeta = { mode, card: { title, field } };
            } else if (parenBody !== undefined) {
                failClosed(src, `Destination '${dest}' does not accept (...) arguments`);
                return;
            }

            if (src === "both") {
                redirects[1] = dest;
                redirects[2] = dest;
                if (targetMeta) {
                    meta[1] = cloneMeta(targetMeta);
                    meta[2] = cloneMeta(targetMeta);
                } else {
                    delete meta[1];
                    delete meta[2];
                }
            } else {
                redirects[src] = dest;
                if (targetMeta) meta[src] = cloneMeta(targetMeta);
                else delete meta[src];
            }
            applied.push({ raw: `${op}${rawDest}${parenBody !== undefined ? `(${parenBody})` : ""}`, src, dest, ...(targetMeta ? { meta: cloneMeta(targetMeta) } : {}) });
        }

        for (const tok of tokens) {
            if (tok.quoted) {
                cleanTokens.push(tok.raw);
                continue;
            }
            if (tok.looksLikeRedir && tok.unclosedParen) {
                const fdMatch = tok.raw.match(/^([0-4])?(?:>>|>)/);
                const src = tok.raw.startsWith("&") ? "both" : (fdMatch && fdMatch[1] !== undefined ? parseInt(fdMatch[1], 10) : 1);
                failClosed(src, `Unclosed '(' in redirection '${tok.raw}'`);
                continue;
            }

            // Echo shortcut: >+toast, >-toast, >+action, etc.
            const echoMatch = tok.raw.match(/^(>>|>)([+-])([a-zA-Z/][a-zA-Z0-9/_-]*)(?:\(([\s\S]*)\))?$/);
            if (echoMatch) {
                const [, op, sign, destName, parenBody] = echoMatch;
                if (sign === "-") {
                    redirects[0] = "null";
                    delete meta[0];
                } else {
                    redirects[0] = "action";
                    delete meta[0];
                }
                applyDest(1, op, destName, parenBody);
                continue;
            }

            // Both stdout + stderr: &>dest or &>>dest
            const bothMatch = tok.raw.match(/^&(>>|>)([a-zA-Z/][a-zA-Z0-9/_-]*)(?:\(([\s\S]*)\))?$/);
            if (bothMatch) {
                const [, op, destName, parenBody] = bothMatch;
                applyDest("both", op, destName, parenBody);
                continue;
            }

            // Single FD: [0-4](>|>>)dest[(...)]
            const singleMatch = tok.raw.match(/^([0-4])?(>>|>)(&[0-4]|[a-zA-Z/][a-zA-Z0-9/_-]*)(?:\(([\s\S]*)\))?$/);
            if (singleMatch) {
                const [, fdStr, op, destName, parenBody] = singleMatch;
                const src = fdStr !== undefined ? parseInt(fdStr, 10) : 1;
                applyDest(src, op, destName, parenBody);
                continue;
            }

            // If it started like a redirection but didn't match any valid grammar, fail closed
            if (tok.looksLikeRedir) {
                const fdMatch = tok.raw.match(/^([0-4])?(?:>>|>)/);
                const src = tok.raw.startsWith("&") ? "both" : (fdMatch && fdMatch[1] !== undefined ? parseInt(fdMatch[1], 10) : 1);
                failClosed(src, `Malformed redirection '${tok.raw}'`);
                continue;
            }

            cleanTokens.push(tok.raw);
        }

        return {
            cleanArgs: cleanTokens.join(" ").trim(),
            redirects,
            meta,
            applied,
            errors
        };
    }

    function emitToast(msg, env = {}, opts = {}) {
        const text = String(msg || "").trim();
        const st = env && env.state ? env.state : (typeof state === "object" ? state : null);
        if (!text || !st) return false;

        const maxChars = Number.isInteger(opts.maxToastChars) && opts.maxToastChars > 0 ? opts.maxToastChars : 1000;
        const roster = opts.roster || env.roster || (AIDMp ? AIDMp.discoverRoster({ info: env.info, storyCards: env.storyCards }) : { players: [], aliasToCanon: {}, groups: {}, isMultiplayer: false });
        const actor = opts.actor || null;

        let visibleTo = null;
        if (Array.isArray(opts.targets) && opts.targets.length > 0) {
            visibleTo = AIDMp ? AIDMp.resolveToastTargets(opts.targets, roster, actor) : [...opts.targets];
        } else if (opts.visibleTo !== undefined) {
            visibleTo = opts.visibleTo;
        } else if (opts.isCommand && roster && roster.isMultiplayer && actor) {
            const canon = (roster.aliasToCanon && roster.aliasToCanon[actor.toLowerCase()]) || actor;
            visibleTo = [canon];
        }

        if (Array.isArray(visibleTo) && visibleTo.length === 0) {
            return false;
        }

        const isTargeted = Array.isArray(visibleTo) && visibleTo.length > 0;
        if (!isTargeted && !Array.isArray(st.message)) {
            const prev = typeof st.message === "string" ? st.message.trimEnd() : "";
            const next = prev ? `${prev}\n${text}` : text;
            st.message = next.length > maxChars ? next.slice(0, maxChars - 3).trimEnd() + "..." : next;
            return true;
        }

        // Promote string state.message to AidToastEntry[] when targeted entries are used
        if (!Array.isArray(st.message)) {
            const prev = typeof st.message === "string" ? st.message.trim() : "";
            st.message = prev
                ? [{ text: prev, ...(roster && Array.isArray(roster.players) && roster.players.length > 0 ? { visibleTo: [...roster.players] } : {}) }]
                : [];
        }

        const normTargets = isTargeted ? [...visibleTo].sort().join("\u0000") : null;
        const existing = st.message.find(entry => {
            if (!entry || typeof entry !== "object") return false;
            const eKey = Array.isArray(entry.visibleTo) && entry.visibleTo.length > 0
                ? [...entry.visibleTo].sort().join("\u0000")
                : null;
            return eKey === normTargets;
        });

        if (existing) {
            const merged = existing.text ? `${existing.text.trimEnd()}\n${text}` : text;
            existing.text = merged.length > maxChars ? merged.slice(0, maxChars - 3).trimEnd() + "..." : merged;
        } else {
            const clipped = text.length > maxChars ? text.slice(0, maxChars - 3).trimEnd() + "..." : text;
            st.message.push(isTargeted ? { text: clipped, visibleTo: [...visibleTo] } : { text: clipped });
        }
        return true;
    }

    function isSystemCard(card, titleLower) {
        if (RESERVED_SYSTEM_TITLES.has(titleLower)) return true;
        if (SYSTEM_TITLE_RX.test(titleLower)) return true;
        if (!card || typeof card !== "object") return false;
        const typeLower = String(card.type || "").trim().toLowerCase();
        if (SYSTEM_CARD_TYPES.has(typeLower)) return true;
        if (SYSTEM_KEYS_RX.test(String(card.keys || ""))) return true;
        return false;
    }

    function extractTrailingStamps(str) {
        const s = String(str || "");
        const idxDll = s.indexOf(DLL_START);
        const idxStamp = s.indexOf(STAMP_START);
        let idx = -1;
        if (idxDll !== -1 && idxStamp !== -1) idx = Math.min(idxDll, idxStamp);
        else idx = Math.max(idxDll, idxStamp);
        return idx === -1 ? "" : s.slice(idx);
    }

    function writeStoryCardTarget(cardSpec, text, opts = {}) {
        if (!cardSpec || !cardSpec.card || !cardSpec.card.title) {
            return { ok: false, error: "Missing Story Card target title." };
        }
        const title = String(cardSpec.card.title).trim();
        const titleLower = title.toLowerCase();
        const field = cardSpec.card.field || "entry";
        const mode = cardSpec.mode === "append" ? "append" : "overwrite";
        const cards = Array.isArray(opts.storyCards)
            ? opts.storyCards
            : (typeof storyCards !== "undefined" && Array.isArray(storyCards) ? storyCards : null);

        if (!cards) {
            return { ok: false, error: "storyCards array is unavailable." };
        }
        if (isSystemCard(null, titleLower)) {
            return { ok: false, error: `Refused write to protected system/script card "${title}".` };
        }

        let card = cards.find(c => {
            if (!c || typeof c !== "object") return false;
            const cType = String(c.type || "").trim().toLowerCase();
            if (cType === "brain") return false;
            if (typeof c.keys === "string" && c.keys.includes('"agent"')) return false;
            return String(c.title || "").trim().toLowerCase() === titleLower;
        }) || null;

        if (card && isSystemCard(card, titleLower)) {
            return { ok: false, error: `Refused write to protected system/script card "${card.title}".` };
        }

        const payload = String(text || "");
        if (!card) {
            const initEntry = field === "entry" ? payload : "";
            const initDesc = field === "description" ? payload : "";
            const initKeys = field === "keys" ? payload : title;
            let added = false;
            if (typeof opts.addStoryCard === "function") {
                added = opts.addStoryCard(initKeys, initEntry, "lore", title, initDesc) !== false;
            } else if (typeof addStoryCard === "function") {
                added = addStoryCard(initKeys, initEntry, "lore", title, initDesc) !== false;
            }
            if (added) {
                card = cards.find(c => c && String(c.title || "").trim().toLowerCase() === titleLower)
                    || cards[cards.length - 1]
                    || null;
            }
            if (!card) {
                card = { title, keys: initKeys, type: "lore", entry: initEntry, description: initDesc };
                cards.push(card);
            }
            card.title = title;
            card.type = card.type || "lore";
            card.keys = initKeys;
            card.entry = initEntry;
            if ("value" in card) card.value = initEntry;
            card.description = initDesc;
            return { ok: true };
        }

        if (field === "keys") {
            const stamps = extractTrailingStamps(card.keys);
            const baseKeys = stamps ? card.keys.slice(0, card.keys.length - stamps.length) : String(card.keys || "");
            const nextKeys = mode === "append" && baseKeys.trim()
                ? `${baseKeys.trim()}, ${payload}`.replace(/^,\s*/, "")
                : payload;
            card.keys = nextKeys + stamps;
            return { ok: true };
        }

        const prev = String(card[field] || "");
        const nextVal = mode === "append" && prev
            ? `${prev.trimEnd()}\n${payload}`
            : payload;
        card[field] = nextVal;
        if (field === "entry" && "value" in card) {
            card.value = nextVal;
        }
        return { ok: true };
    }

    function routeOutput(streams = {}, fd = {}, ctx = {}) {
        const meta = ctx.meta || fd.meta || {};
        const redirects = fd.redirects || fd;
        const actionParts = [];
        const toastParts = [];
        const llmParts = [];
        const cardQueue = new Map();
        const errors = [];
        let cardWrites = 0;

        function pushCardWrite(fdNum, text) {
            const spec = meta[fdNum];
            if (!spec || !spec.card || !spec.card.title) {
                errors.push(`Missing Story Card metadata for FD ${fdNum}.`);
                return;
            }
            const key = `${spec.card.title.trim().toLowerCase()}\u0000${spec.card.field || "entry"}`;
            const existing = cardQueue.get(key);
            if (existing) {
                existing.chunks.push(text);
                if (spec.mode === "overwrite") existing.spec = spec;
            } else {
                cardQueue.set(key, { spec, chunks: [text] });
            }
        }

        function routeOne(fdNum, rawVal) {
            if (rawVal === undefined || rawVal === null || rawVal === "") return;
            const text = String(rawVal);
            const dest = redirects[fdNum] || (fdNum === 3 ? "llm" : (fdNum === 4 ? "action" : "default"));
            if (dest === "null") return;
            if (dest === "action") {
                actionParts.push(text);
                return;
            }
            if (dest === "llm") {
                llmParts.push(text);
                return;
            }
            if (dest === "toast") {
                const tMeta = meta[fdNum];
                toastParts.push({ text, targets: tMeta && Array.isArray(tMeta.targets) ? tMeta.targets : null });
                return;
            }
            if (dest === "storycard") {
                pushCardWrite(fdNum, text);
                return;
            }
            // "default"
            if (fdNum === 1) actionParts.push(text);
            else if (fdNum === 2) toastParts.push({ text, targets: null });
            else if (fdNum === 3) llmParts.push(text);
        }

        if (redirects[0] === "toast" || redirects[0] === "llm" || redirects[0] === "storycard") {
            routeOne(0, streams.stdin);
        }
        routeOne(1, streams.stdout);
        routeOne(2, streams.stderr);
        routeOne(3, streams.llm);
        if (redirects[4]) {
            routeOne(4, streams.llmOut);
        }

        for (const item of cardQueue.values()) {
            const res = writeStoryCardTarget(item.spec, item.chunks.join("\n"), ctx);
            if (res.ok) cardWrites++;
            else if (res.error) errors.push(res.error);
        }

        for (const t of toastParts) {
            emitToast(t.text, ctx, {
                targets: t.targets,
                actor: ctx.actor || null,
                isCommand: Boolean(ctx.isCommand),
                roster: ctx.roster
            });
        }

        for (const err of errors) {
            emitToast(err, ctx, {
                actor: ctx.actor || null,
                isCommand: true,
                roster: ctx.roster
            });
        }

        return {
            actionText: actionParts.join("\n"),
            toastText: toastParts.map(t => t.text).join("\n"),
            llmText: llmParts.join("\n"),
            cardWrites,
            errors
        };
    }

    function formatPrintf(rawArgs) {
        const s = String(rawArgs || "").trim();
        if (!s) return "";

        const args = [];
        let i = 0;
        while (i < s.length) {
            while (i < s.length && /\s/.test(s[i])) i++;
            if (i >= s.length) break;
            const q = s[i];
            if (q === '"' || q === "'" || q === "\u201C" || q === "\u2018") {
                const closeQ = q === "\u201C" ? "\u201D" : (q === "\u2018" ? "\u2019" : q);
                i++;
                let val = "";
                while (i < s.length && s[i] !== closeQ) {
                    if (s[i] === "\\" && i + 1 < s.length) {
                        const esc = s[++i];
                        if (esc === "n") val += "\n";
                        else if (esc === "t") val += "\t";
                        else val += esc;
                    } else {
                        val += s[i];
                    }
                    i++;
                }
                if (i < s.length) i++;
                args.push(val);
            } else {
                let val = "";
                while (i < s.length && !/\s/.test(s[i])) val += s[i++];
                args.push(val);
            }
        }
        if (args.length === 0) return "";
        const fmt = args[0]
            .replace(/\\n/g, "\n")
            .replace(/\\t/g, "\t")
            .replace(/\\\\/g, "\\");
        let idx = 1;
        return fmt.replace(/%([sdif%])/g, (_, spec) => {
            if (spec === "%") return "%";
            const arg = args[idx++];
            if (arg === undefined) return "";
            if (spec === "d" || spec === "i") return String(parseInt(arg, 10) || 0);
            if (spec === "f") return String(parseFloat(arg) || 0);
            return String(arg);
        });
    }

    function beginModuleInput(modId, rawInput, env = {}) {
        const st = env.state || (typeof state === "object" ? state : null);
        const turnNum = env.info && Number.isInteger(env.info.actionCount) ? env.info.actionCount : -1;
        if (st && st._aid_fd) {
            const sameTurnClaimed = Boolean(
                st._aid_fd.ownerMod &&
                st._aid_fd.ownerMod !== modId &&
                st._aid_fd.flushed &&
                !st._aid_fd.flushed.context &&
                !st._aid_fd.flushed.output &&
                (turnNum < 0 || st._aid_fd.turn === turnNum)
            );
            if (!sameTurnClaimed) {
                delete st._aid_fd;
            }
        }

        const roster = AIDMp ? AIDMp.discoverRoster({ info: env.info, storyCards: env.storyCards }) : { players: [], aliasToCanon: {}, groups: {}, isMultiplayer: false };
        const cscp = env.cscp || (typeof globalThis !== "undefined" ? globalThis.AID_CSCP : null);
        const shellTurn = cscp && typeof cscp.getShellTurn === "function" ? cscp.getShellTurn() : null;

        const { command, actor: localActor } = unwrapCommandInputWithActor(rawInput, roster);
        const isSlash = /^\/[a-zA-Z][a-zA-Z0-9_-]*(?:\s|$)/.test(command);
        const parsed = parseRedirections(command);

        const actor = (shellTurn && shellTurn.a) ? shellTurn.a : localActor;
        const redirects = (shellTurn && shellTurn.r) ? { ...shellTurn.r } : parsed.redirects;
        const meta = (shellTurn && shellTurn.m) ? { ...shellTurn.m } : parsed.meta;
        const errors = (shellTurn && Array.isArray(shellTurn.e)) ? [...shellTurn.e] : parsed.errors;

        const cleanParts = parsed.cleanArgs.split(/\s+/).filter(Boolean);
        const cleanCommand = parsed.cleanArgs;
        const cleanArgs = cleanParts.slice(1).join(" ");

        return {
            modId,
            isSlash,
            cleanCommand,
            cleanArgs,
            actor,
            roster,
            redirects,
            meta,
            errors
        };
    }

    function commitModuleCommand(modId, turnCtx, opts = {}) {
        const env = opts.env || { state: typeof state === "object" ? state : null, info: typeof info === "object" ? info : null, storyCards: typeof storyCards !== "undefined" ? storyCards : null };
        const st = env.state;
        const cscp = env.cscp || (typeof globalThis !== "undefined" ? globalThis.AID_CSCP : null);
        const redirects = { ...turnCtx.redirects };
        const meta = { ...turnCtx.meta };
        const errors = [...(turnCtx.errors || [])];

        if (opts.smartDefaultNullStdin && redirects[0] === "default") {
            redirects[0] = "null";
        }

        const allowAiTurn = Boolean(
            redirects[0] === "llm" ||
            redirects[1] === "llm" ||
            redirects[2] === "llm" ||
            (Boolean(opts.llm) && redirects[3] === "llm")
        );

        if (!allowAiTurn && redirects[4]) {
            errors.push(`Ignoring 4>${redirects[4]} because no stream was routed to >llm.`);
            delete redirects[4];
            delete meta[4];
        }

        const turnNum = env.info && Number.isInteger(env.info.actionCount) ? env.info.actionCount : -1;
        const llmQueue = [];

        if (redirects[0] === "toast" || redirects[0] === "storycard" || redirects[0] === "llm") {
            const routed0 = routeOutput({ stdin: turnCtx.cleanCommand }, { redirects: { 0: redirects[0] }, meta }, {
                ...env,
                roster: turnCtx.roster,
                actor: turnCtx.actor,
                isCommand: true
            });
            if (routed0.llmText) llmQueue.push(routed0.llmText);
        }

        for (const err of errors) {
            emitToast(err, env, { actor: turnCtx.actor, isCommand: true, roster: turnCtx.roster });
        }

        if (st) {
            st._aid_fd = {
                turn: turnNum,
                ownerMod: modId,
                actor: turnCtx.actor || null,
                cleanCommand: turnCtx.cleanCommand,
                redirects,
                meta,
                allowAiTurn,
                mirrorActionToToast: Boolean(opts.mirrorActionToToast),
                stdout: opts.stdout || "",
                stderr: opts.stderr || "",
                llm: opts.llm || "",
                flushed: { context: false, output: false },
                llmQueue
            };
        }

        if (cscp) {
            if (!allowAiTurn && typeof cscp.claimCommand === "function" && opts.prefix) {
                cscp.claimCommand(opts.prefix, { slotUid: opts.slotUid, moduleName: modId });
            }
            if (allowAiTurn && typeof cscp.claimTask === "function") {
                cscp.claimTask("shell-llm", { slotUid: opts.slotUid, moduleName: modId, priority: 30 });
            }
            if (typeof cscp.setShellTurn === "function") {
                cscp.setShellTurn({
                    a: turnCtx.actor || null,
                    r: redirects,
                    m: meta,
                    e: errors.length > 0 ? errors : undefined,
                    c: modId
                });
            }
        }

        const suppressPrompt = redirects[0] === "null" || redirects[0] === "toast" || redirects[0] === "llm" || redirects[0] === "storycard";
        const baseOut = suppressPrompt ? "\u200B" : (opts.defaultPassthroughText !== undefined ? opts.defaultPassthroughText : (opts.rawInput || ""));
        return opts.appendHandshake && !baseOut.includes(opts.appendHandshake)
            ? baseOut + opts.appendHandshake
            : baseOut;
    }

    function flushModuleContext(modId, inText, inStop, env = {}) {
        const st = env.state || (typeof state === "object" ? state : null);
        const fdState = st && st._aid_fd;
        if (!fdState || fdState.ownerMod !== modId || !fdState.flushed || fdState.flushed.context) {
            return [inText, Boolean(inStop)];
        }
        fdState.flushed.context = true;

        if (fdState.redirects) {
            const llmRedirects = {};
            if (fdState.redirects[1] === "llm") llmRedirects[1] = "llm";
            if (fdState.redirects[2] === "llm") llmRedirects[2] = "llm";
            if (fdState.redirects[3] === "llm") llmRedirects[3] = "llm";
            const routed = routeOutput(
                { stdout: fdState.stdout, stderr: fdState.stderr, llm: fdState.llm },
                { redirects: llmRedirects, meta: fdState.meta },
                {
                    ...env,
                    actor: fdState.actor,
                    isCommand: true
                }
            );
            if (routed.llmText) fdState.llmQueue.push(routed.llmText);
        }

        if (fdState.llmQueue.length > 0) {
            const block = `<SYSTEM>\n[Command Output]\n${fdState.llmQueue.join("\n")}\n</SYSTEM>`;
            return [`${String(inText || "").trimEnd()}\n\n${block}`, Boolean(inStop)];
        }
        return [inText, Boolean(inStop)];
    }

    function flushModuleOutput(modId, inText, env = {}, runtimeStreams = {}) {
        const st = env.state || (typeof state === "object" ? state : null);
        const fdState = st && st._aid_fd;
        if (!fdState || fdState.ownerMod !== modId || !fdState.flushed || fdState.flushed.output || !fdState.redirects) {
            return { handled: false, text: inText };
        }
        fdState.flushed.output = true;

        if (!fdState.allowAiTurn) {
            const stdout = runtimeStreams.stdout !== undefined ? runtimeStreams.stdout : fdState.stdout;
            const stderr = runtimeStreams.stderr !== undefined ? runtimeStreams.stderr : fdState.stderr;
            const routed = routeOutput({ stdout, stderr }, { redirects: fdState.redirects, meta: fdState.meta }, {
                ...env,
                actor: fdState.actor,
                isCommand: true
            });
            const isActionOut = fdState.redirects[1] === "action" || fdState.redirects[1] === "default";
            if (fdState.mirrorActionToToast && isActionOut && fdState.redirects[2] !== "null" && routed.actionText) {
                emitToast(routed.actionText, env, { actor: fdState.actor, isCommand: true });
            }
            delete st._aid_fd;
            const outText = isActionOut
                ? routed.actionText
                : (routed.actionText || "\u200B");
            return { handled: true, text: outText };
        }

        if (fdState.redirects[4] && fdState.redirects[4] !== "action") {
            routeOutput({ llmOut: inText }, { redirects: { 4: fdState.redirects[4] }, meta: fdState.meta }, {
                ...env,
                actor: fdState.actor,
                isCommand: true
            });
            delete st._aid_fd;
            return { handled: true, text: "\u200B" };
        }

        delete st._aid_fd;
        return { handled: false, text: inText };
    }

    function getContainerCtor() {
        if (typeof globalThis !== "undefined" && typeof globalThis.Container === "function") {
            return globalThis.Container;
        }
        if (typeof require === "function") {
            try {
                const mod = require("./container.js");
                if (mod && typeof mod.Container === "function") return mod.Container;
            } catch (_) {}
        }
        return null;
    }

    /**
     * Non-destructively wraps uncontainerized Story Card entries inside the lore
     * region of `contextText` (before `Recent Story:`), regardless of whether
     * the lore header is `World Lore:` or a custom rewritten header.
     *
     * @param {string} contextText
     * @param {Array<Object>} cards
     * @param {Object} [containerOrOpts] A `Container` instance or `Container` constructor options
     * @param {Object} [options]
     * @returns {string}
     */
    function wrapContextLore(contextText, cards, containerOrOpts = {}, options = {}) {
        const text = String(contextText ?? "");
        if (!text || !Array.isArray(cards) || cards.length === 0) return text;

        let container = null;
        if (containerOrOpts && typeof containerOrOpts.wrap === "function" && typeof containerOrOpts.isWrapped === "function") {
            container = containerOrOpts;
        } else {
            const ContainerCtor = getContainerCtor();
            if (!ContainerCtor) return text;
            container = new ContainerCtor(containerOrOpts || { style: "brace" });
        }

        const minLen = Number.isInteger(options.minLen) ? options.minLen : 15;
        const isSystemCard = typeof options.isSystemCard === "function"
            ? options.isSystemCard
            : (c) => !c || c.type === "SysConfig" || c.type === "SysTask" || c.type === "SysDict" || c.isPinned === true;

        const recentMatch = text.match(/(?:^|\n)[ \t]*Recent\s+Story\s*:/i);
        const loreEnd = recentMatch ? recentMatch.index : text.length;
        let loreSlice = text.slice(0, loreEnd);
        const tailSlice = text.slice(loreEnd);

        const entryCounts = new Map();
        const candidates = [];
        for (const c of cards) {
            if (!c || isSystemCard(c)) continue;
            const entry = String(c.entry || c.value || "").trim();
            const title = String(c.title || "").trim();
            if (!title || entry.length < minLen) continue;
            if (container.isWrapped(entry, { type: c.type, title }, true)) continue;
            if (entry.toLowerCase().startsWith(title.toLowerCase())) continue;
            entryCounts.set(entry, (entryCounts.get(entry) || 0) + 1);
            candidates.push({ card: c, entry, title });
        }

        for (const item of candidates) {
            if (entryCounts.get(item.entry) !== 1) continue;
            const idx = loreSlice.indexOf(item.entry);
            if (idx === -1) continue;
            const wrapped = container.wrap(item.entry, { type: item.card.type, title: item.title });
            loreSlice = loreSlice.slice(0, idx) + wrapped + loreSlice.slice(idx + item.entry.length);
        }

        return loreSlice + tailSlice;
    }

    // =========================================================================
    // Shared Runtime Command Alias Helper (Canonical Commands + --alias)
    // =========================================================================
    const ALIAS_NAME_RX = /^[a-z][a-z0-9_-]{0,23}$/i;

    function _escapeAliasRx(s) {
        return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    function _getAliasStore(env = {}) {
        const st = env.state || (typeof state === "object" ? state : null);
        if (!st || typeof st !== "object") return null;
        if (!st._aid_aliases || typeof st._aid_aliases !== "object") {
            st._aid_aliases = {};
        }
        return st._aid_aliases;
    }

    function _normalizeAliasList(list, canonicalPrefix) {
        const canon = String(canonicalPrefix || "").trim().toLowerCase();
        const out = [];
        for (const raw of (Array.isArray(list) ? list : [])) {
            const norm = String(raw || "").trim().toLowerCase();
            if (!norm) continue;
            const prefixed = norm.startsWith("/") ? norm : "/" + norm;
            if (prefixed !== canon && !out.includes(prefixed)) {
                out.push(prefixed);
            }
        }
        return out;
    }

    const alias = {
        ALIAS_NAME_RX,
        getActiveAliases(modId, canonicalPrefix, defaultAliases = [], env = {}) {
            const store = _getAliasStore(env);
            const raw = store && Array.isArray(store[modId]) && store[modId].length > 0
                ? store[modId]
                : defaultAliases;
            const list = _normalizeAliasList(raw, canonicalPrefix);
            return list.length > 0 ? list : _normalizeAliasList(defaultAliases, canonicalPrefix);
        },
        getTriggers(modId, canonicalPrefix, defaultAliases = [], env = {}) {
            const canon = String(canonicalPrefix || "").trim().toLowerCase();
            const active = alias.getActiveAliases(modId, canon, defaultAliases, env);
            return [canon, ...active]
                .filter(Boolean)
                .sort((a, b) => b.length - a.length);
        },
        buildMatcher(modId, canonicalPrefix, defaultAliases = [], env = {}, opts = {}) {
            const triggers = alias.getTriggers(modId, canonicalPrefix, defaultAliases, env);
            const names = triggers.map(t => _escapeAliasRx(t.replace(/^\//, ""))).filter(Boolean);
            if (Array.isArray(opts.extraPatterns)) {
                for (const p of opts.extraPatterns) {
                    if (p) names.push(String(p));
                }
            }
            return new RegExp(`^\\/(?:${names.join("|")})(?=\\s|$)`, "i");
        },
        findOwner(modId, aliasPrefixed, env = {}) {
            const target = String(aliasPrefixed || "").trim().toLowerCase();
            const st = env.state || (typeof state === "object" ? state : null);
            const checkRegistry = (reg) => {
                if (!reg || typeof reg !== "object") return null;
                for (const [name, entry] of Object.entries(reg)) {
                    if (!entry || typeof entry !== "object") continue;
                    if (String(name).toLowerCase() === String(modId).toLowerCase()) continue;
                    const prefix = entry.prefix ? String(entry.prefix).trim().toLowerCase() : "";
                    if (prefix && prefix === target) return name;
                    const list = Array.isArray(entry.aliases) ? entry.aliases : [];
                    if (list.some(a => String(a || "").trim().toLowerCase() === target)) return name;
                    const cmds = Array.isArray(entry.commands) ? entry.commands : [];
                    if (cmds.some(c => String(c || "").trim().toLowerCase() === target)) return name;
                }
                return null;
            };
            const store = st && st._aid_aliases && typeof st._aid_aliases === "object" ? st._aid_aliases : null;
            if (store) {
                for (const [name, list] of Object.entries(store)) {
                    if (String(name).toLowerCase() === String(modId).toLowerCase()) continue;
                    if (Array.isArray(list) && list.some(a => String(a || "").trim().toLowerCase() === target)) return name;
                }
            }
            return (st && checkRegistry(st._aid_modules))
                || (typeof globalThis !== "undefined" && checkRegistry(globalThis.AID_MODULES))
                || null;
        },
        applyAliasCommand(opts = {}) {
            const {
                modId,
                tag = String(modId || "MOD").toUpperCase(),
                canonicalPrefix,
                defaultAliases = [],
                rawAlias,
                env = {},
                onSync
            } = opts;
            const canon = String(canonicalPrefix || "").trim().toLowerCase();
            const defaults = _normalizeAliasList(defaultAliases, canon);
            const cleaned = String(rawAlias || "").trim().replace(/^\//, "").toLowerCase();
            if (!cleaned) {
                const active = alias.getActiveAliases(modId, canon, defaults, env);
                return `/${tag} alias -> Canonical: ${canon} | Active alias(es): ${active.join(", ") || "(none)"}`;
            }
            const store = _getAliasStore(env);
            if (cleaned === "reset" || cleaned === "default") {
                if (store) store[modId] = defaults.slice();
                if (typeof onSync === "function") onSync(defaults.slice());
                return `/${tag} alias -> Reset aliases to default: ${defaults.join(", ")} (canonical: ${canon}).`;
            }
            if (!ALIAS_NAME_RX.test(cleaned)) {
                return `/${tag} error -> Invalid alias "/${cleaned}". Use 1-24 chars: letters, digits, '-' or '_', starting with a letter.`;
            }
            const nextPrefixed = "/" + cleaned;
            if (nextPrefixed === canon) {
                return `/${tag} alias -> ${canon} is already the canonical command.`;
            }
            const owner = alias.findOwner(modId, nextPrefixed, env);
            if (owner) {
                return `/${tag} error -> Alias "${nextPrefixed}" is already claimed by "${owner}". Pick another alias.`;
            }
            if (store) store[modId] = [nextPrefixed];
            if (typeof onSync === "function") onSync([nextPrefixed]);
            const amPresent = Boolean(
                typeof globalThis !== "undefined" &&
                globalThis.AID &&
                typeof globalThis.AID.register === "function"
            );
            return `/${tag} alias -> Active alias set to ${nextPrefixed} (canonical: ${canon}; AM synced: ${amPresent ? "Yes" : "No — standalone mode"}).`;
        }
    };

    return {
        cleanPlayerName,
        unwrapCommandInputWithActor,
        unwrapCommandInput,
        parseRedirections,
        emitToast,
        writeStoryCardTarget,
        routeOutput,
        formatPrintf,
        beginModuleInput,
        commitModuleCommand,
        flushModuleContext,
        flushModuleOutput,
        wrapContextLore,
        alias
    };
});
// ============================================================================
// END BUNDLED AID-STDIO
// ============================================================================

function AutoCards(inHook, inText, inStop) {
    "use strict";
    if (AutoCards._isBypassed) {
        if (inHook === "context") {
            return [inText, inStop];
        }
        return inText;
    }
    // Cross-Slot & Cross-VM Coordination Helpers (for AI Dungeon Multi-Script Adventure Mode)
    const STAMP_START = "\u200D\u200C\u200D";
    const STAMP_END = "\u200D\u200B\u200D";
    const EC_INPUT_HANDSHAKE = "\u200D\u200B\u200C\u200B\u200D";
    function stripCrossSlotStamp(str) {
        if (typeof str !== "string") return "";
        const idx = str.indexOf(STAMP_START);
        return idx === -1 ? str : str.slice(0, idx);
    }
    function extractCrossSlotStampRaw(str) {
        if (typeof str !== "string") return "";
        const idx = str.indexOf(STAMP_START);
        return idx === -1 ? "" : str.slice(idx);
    }
    function encodeCrossSlotStamp(obj) {
        try {
            const json = JSON.stringify(obj);
            let bits = "";
            for (let i = 0; i < json.length; i++) {
                const code = json.charCodeAt(i) & 0xFF;
                for (let b = 7; b >= 0; b--) {
                    bits += ((code >> b) & 1) ? "\u200C" : "\u200B";
                }
            }
            return STAMP_START + bits + STAMP_END;
        } catch (_) {
            return "";
        }
    }
    function decodeCrossSlotStamp(str) {
        try {
            if (typeof str !== "string") return null;
            const sIdx = str.indexOf(STAMP_START);
            if (sIdx === -1) return null;
            const eIdx = str.indexOf(STAMP_END, sIdx + STAMP_START.length);
            if (eIdx === -1) return null;
            const bits = str.slice(sIdx + STAMP_START.length, eIdx);
            if (bits.length === 0 || (bits.length % 8) !== 0) return null;
            let json = "";
            for (let i = 0; i < bits.length; i += 8) {
                let byte = 0;
                for (let b = 0; b < 8; b++) {
                    byte = (byte << 1) | (bits[i + b] === "\u200C" ? 1 : 0);
                }
                json += String.fromCharCode(byte);
            }
            return JSON.parse(json);
        } catch (_) {
            return null;
        }
    }
    function stripStatusBadge(t) {
        return String(t || "")
            .replace(/\s*\[(?:ON|OFF|Disabled|Slot Off|Active|Inactive)\]\s*$/i, "")
            .replace(/\s+/g, " ")
            .trim();
    }
    function isControlCardForStamp(c) {
        if (!c || typeof c !== "object" || typeof c.title !== "string") return false;
        if (c.type === "SysConfig") return true;
        const base = stripStatusBadge(c.title).replace(/^Configure\s+/i, "").trim();
        return /^(?:Auto-Cards|Entity Cards|Inner Entity|Inner Self|System Modules)$/i.test(base)
            || c.title === "Edit to enable \nAuto-Cards"
            || (c.title.includes("Configure") && (c.title.includes("Auto-Cards") || c.title.includes("Entity Cards") || c.title.includes("Inner Entity") || c.title.includes("Inner Self")));
    }
    function readCrossSlotStamp() {
        if (typeof storyCards === "undefined" || !Array.isArray(storyCards)) return null;
        for (const c of storyCards) {
            if (isControlCardForStamp(c) && typeof c.keys === "string" && c.keys.includes(STAMP_START)) {
                const parsed = decodeCrossSlotStamp(c.keys);
                if (parsed && typeof parsed === "object") return parsed;
            }
        }
        return null;
    }
    function writeCrossSlotStamp(obj) {
        if (typeof storyCards === "undefined" || !Array.isArray(storyCards)) return;
        const encoded = encodeCrossSlotStamp(obj);
        if (!encoded) return;
        for (const c of storyCards) {
            if (isControlCardForStamp(c) && typeof c.keys === "string") {
                c.keys = stripCrossSlotStamp(c.keys) + encoded;
            }
        }
    }
    AutoCards._instanceUid ??= "ec-" + Math.random().toString(36).slice(2, 8);
    let slotUid = (typeof globalThis !== "undefined" && globalThis._aid_vm_slot_uid) || AutoCards._instanceUid;
    const turnKey = `${typeof info === "object" ? (info?.actionCount ?? 0) : 0}:${(typeof history !== "undefined" && Array.isArray(history)) ? history.length : 0}`;

    // Cross-Slot Coordination Protocol (CSCP) Announce & Capability Check
    let cscpYielded = false;
    let cscpActive = false;
    let cscp = null;
    const isLifecycleHook = (inHook === "input" || inHook === "context" || inHook === "output");
    const EC_CANONICAL_PREFIX = "/entity-cards";
    const EC_DEFAULT_ALIASES = ["/ec", "/ac"];
    const ecAliasApi = (typeof globalThis !== "undefined" && globalThis.AIDStdio && globalThis.AIDStdio.alias) ? globalThis.AIDStdio.alias : null;
    const ecAliasEnv = { state: typeof state === "object" ? state : null, info: typeof info === "object" ? info : null, storyCards: typeof storyCards !== "undefined" ? storyCards : null };
    const getEcAliases = () => ecAliasApi
        ? ecAliasApi.getActiveAliases("entity-cards", EC_CANONICAL_PREFIX, EC_DEFAULT_ALIASES, ecAliasEnv)
        : EC_DEFAULT_ALIASES.slice();
    const buildEcTriggerPattern = () => {
        const active = getEcAliases();
        const parts = ["entity-cards"];
        for (const a of active) {
            const bare = String(a || "").replace(/^\//, "");
            if (!bare) continue;
            if (/^ec$/i.test(bare)) parts.push("e\\s*c");
            else if (/^ac$/i.test(bare)) parts.push("a\\s*c");
            else parts.push(bare.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        }
        return parts.sort((x, y) => y.length - x.length).join("|");
    };
    try {
        cscp = typeof loadCSCP === "function" ? loadCSCP() : null;
        if (isLifecycleHook && cscp && typeof cscp.announce === "function") {
            const ecAliases = getEcAliases();
            const cscpRes = cscp.announce({
                name: "entity-cards",
                displayName: "EntityCards",
                version: typeof EC_BUILD_VERSION === "string" ? EC_BUILD_VERSION : "3.0.0",
                provides: ["entity-cards"],
                prefix: EC_CANONICAL_PREFIX,
                aliases: ecAliases,
                commands: [EC_CANONICAL_PREFIX, ...ecAliases],
                configCards: ["Auto-Cards", "Entity Cards"],
                description: "Autonomous story cards and named entity recognition for characters & lore",
                helpSummary: "Autonomous story cards and lore generation (/entity-cards, /ec <title>, /ec --scan)"
            }, { phase: inHook });

            if (cscpRes) {
                if (cscpRes.slotUid) slotUid = cscpRes.slotUid;
                cscpActive = true;
                if (Array.isArray(cscpRes.yielded) && cscpRes.yielded.includes("entity-cards")) {
                    cscpYielded = true;
                    globalThis._AID_DOUBLE_ENGINE_DETECTED = true;
                    if (typeof state === "object" && state) state._aid_double_engine_detected = true;
                    AutoCards._isBypassed = true;
                    AutoCards._bypassReason = "Standalone Entity-Cards bypassed: Upstream slot claimed 'entity-cards' capability.";
                }
            }
        }
    } catch (_) {}

    if (cscpYielded) {
        if (inHook === "context") return [inText, inStop];
        if (inHook === "input" && typeof inText === "string" && /^\s*\/(?:EC|AC)\b[^\n]*->/i.test(inText)) {
            if (!inText.includes("DOUBLE ENGINE")) {
                const warnBanner = `\n  ⚠️ [DOUBLE ENGINE DETECTED]: Both standalone Entity-Cards and an upstream card engine are loaded!\n`
                    + `     -> Only ONE card engine is active (downstream duplicate bypassed via CSCP).\n`;
                return inText + warnBanner;
            }
        }
        return inText;
    }

    if (inHook === "input" || inHook === "output") {
        const rawCheck = typeof inText === "string" ? inText : (typeof text === "string" ? text : "");
        // 1. Did an upstream card engine slot already process an /ec or /ac command?
        if (/^\s*\/(?:EC|AC)\b[^\n]*->/i.test(rawCheck) || (rawCheck.includes(EC_INPUT_HANDSHAKE) && /\/\s*(?:A|E)\s*C\b/i.test(rawCheck))) {
            globalThis._AID_DOUBLE_ENGINE_DETECTED = true;
            if (typeof state === "object" && state) state._aid_double_engine_detected = true;
            AutoCards._isBypassed = true;
            writeCrossSlotStamp({ t: turnKey, p: inHook, u: "upstream", c: 1 });
            if (!rawCheck.includes("DOUBLE ENGINE DETECTED") && inHook === "output") {
                const warnBanner = `  ⚠️ [DOUBLE ENGINE DETECTED]: Both standalone Entity-Cards and an upstream card engine are loaded!\n`
                    + `     -> Only ONE card engine is active (downstream duplicate was automatically bypassed).\n`;
                if (rawCheck.includes("=== INNER ENTITY / AUTO-CARDS DIAGNOSTICS ===")) {
                    return rawCheck.replace(
                        "=== INNER ENTITY / AUTO-CARDS DIAGNOSTICS ===\n",
                        "=== INNER ENTITY / AUTO-CARDS DIAGNOSTICS ===\n" + warnBanner
                    );
                } else if (rawCheck.includes("=== ENTITY CARDS DIAGNOSTICS ===")) {
                    return rawCheck.replace(
                        "=== ENTITY CARDS DIAGNOSTICS ===\n",
                        "=== ENTITY CARDS DIAGNOSTICS ===\n" + warnBanner
                    );
                }
                return rawCheck + "\n" + warnBanner;
            }
            return inHook === "context" ? [inText, inStop] : inText;
        }
        // 2. Did an upstream Inner-Entity slot already process /ie -i (while we are a downstream Standalone EC slot)?
        if (/^\s*\/(?:IE|IS)\s+info\s*->/i.test(rawCheck) && /\[minds(?:-only)?\]/i.test(rawCheck)) {
            return rawCheck.replace("Auto-Cards Linked: No", "Auto-Cards Linked: Yes");
        }
        // 2b. Symmetric CSCP v1.2 & upstream command output guard:
        // Do not format, overwrite, or mutate output owned by another slot's command or LLM task.
        if (inHook === "output") {
            const clearCmdTurnFlags = () => {
                if (typeof state === "object" && state) {
                    delete state._aid_system_command;
                    delete state._aid_foreign_slash;
                }
            };
            if (
                cscp && (
                    (typeof cscp.isForeignCommand === "function" && cscp.isForeignCommand(slotUid, "entity-cards")) ||
                    (typeof cscp.isForeignTask === "function" && cscp.isForeignTask(slotUid, "entity-cards"))
                )
            ) {
                clearCmdTurnFlags();
                return inText;
            }
            if (
                /^\s*\/(?:IE|IS|aid-modules?)\b[^\n]*->/i.test(rawCheck) ||
                /^\s*(?:={15,}\r?\n\s*📦|📦\s*(?:aid-modules|\[AID-Modules))/i.test(rawCheck)
            ) {
                clearCmdTurnFlags();
                return inText;
            }
        }
        // 3. Check shared storyCards stamp for same-turn input collision across VMs
        if (inHook === "input") {
            const prevInStamp = readCrossSlotStamp();
            if (prevInStamp && prevInStamp.t === turnKey && prevInStamp.p === "input" && prevInStamp.u && prevInStamp.u !== slotUid) {
                globalThis._AID_DOUBLE_ENGINE_DETECTED = true;
                if (typeof state === "object" && state) state._aid_double_engine_detected = true;
                writeCrossSlotStamp({ ...prevInStamp, c: 1 });
                return inText;
            }
            if (!cscpActive) {
                writeCrossSlotStamp({ t: turnKey, p: "input", u: slotUid, e: "ec", c: 0 });
            }
        }
    } else if (inHook === "context" || inHook === "output") {
        const prevStamp = readCrossSlotStamp();
        if (prevStamp && prevStamp.t === turnKey && prevStamp.p === inHook && prevStamp.u && prevStamp.u !== slotUid) {
            globalThis._AID_DOUBLE_ENGINE_DETECTED = true;
            if (typeof state === "object" && state) state._aid_double_engine_detected = true;
            writeCrossSlotStamp({ ...prevStamp, c: 1 });
            if (inHook === "context") return [inText, inStop];
            return inText;
        }
        if (typeof state === "object" && state && !globalThis._AID_DOUBLE_ENGINE_DETECTED) {
            delete state._aid_double_engine_detected;
        }
        if (!cscpActive) {
            writeCrossSlotStamp({
                t: turnKey,
                p: inHook,
                u: slotUid,
                e: "ec",
                c: (prevStamp && prevStamp.t === turnKey && prevStamp.c === 1) ? 1 : 0
            });
        }
    } else if (inHook === null) {
        const prevStamp = readCrossSlotStamp();
        if (prevStamp && prevStamp.t === turnKey && prevStamp.p === "context" && prevStamp.u && prevStamp.u !== slotUid) {
            globalThis._AID_DOUBLE_ENGINE_DETECTED = true;
            if (typeof state === "object" && state) state._aid_double_engine_detected = true;
            return null;
        }
    }
    /*
    Default Auto-Cards settings
    Feel free to change these settings to customize your scenario's default gameplay experience
    The default values for your scenario are specified below:
    */

    /* =========================================================================
     * 1. CORE ENGINE SETTINGS
     * ========================================================================= */
    // Is Auto-Cards / Entity Cards already enabled when the adventure begins?
    let DEFAULT_DO_AC = true
    // (true or false)

    // Choose operating mode: "entity" (Entity Cards) or "classic" (Classic Auto-Cards)
    let DEFAULT_OPERATING_MODE = "entity"
    // ("entity" or "classic")

    // Card creation trigger mode when enabled: "auto" (spontaneous after cooldown) or "manual" (only /ec --next or /ec <Title>)
    let DEFAULT_CARD_CREATION_TRIGGER = "manual"
    // ("auto" or "manual")

    // Minimum number of turns in between automatic card generation events?
    let DEFAULT_CARD_CREATION_COOLDOWN = 28
    // (0 to 9999)

    // Pin the "Configure" story card at the top of the player's story cards list?
    let DEFAULT_PIN_CONFIGURE_CARD = true
    // (true or false)

    // Allow manual player commands (/ec or /ac) to bypass common entity & banned title filters?
    let DEFAULT_MANUAL_BYPASS_TITLE_FILTERS = true
    // (true or false)

    // Inline key-focus marker for multi-name / nickname Person cards (null, "", or whitespace disables)
    let DEFAULT_KEY_FOCUS_MARKER = "*"
    // ("*" by default)

    // Title comment markers (string, "rx:<pattern>", RegExp, or array; null/empty disables)
    let DEFAULT_TITLE_COMMENT_MARKER = ["rx::\\s+", "rx:#\\s+"]
    // (["rx::\\s+", "#"] by default; "rx:" prefix survives JSON state serialization)
    // Should Entity-Cards ignore [OOC: ...], (OOC: ...), and OOC: lines during NER title scanning?
    let DEFAULT_IGNORE_OOC_BLOCKS = true
    // (true or false)
    const MAX_BACKEND_KEYS_LEN = 1000;
    const UI_KEYS_OVERFLOW_THRESHOLD = 100;

    // Skip auto-generating Story Cards for entities already defined via structured Plot Essentials headings?
    let DEFAULT_SKIP_PE_ENTITIES = true
    // (true or false)

    // Filter common entities (real-world cities, countries, planets) from background auto-detection?
    let DEFAULT_FILTER_COMMON_ENTITIES = true
    // (true or false)

    // Filter possessive place/establishment phrases from background auto-detection?
    let DEFAULT_FILTER_POSSESSIVE_PLACES = true
    // (true or false)

    // Rewind auto-created cards when Return by Death / TimeLoop advances to a new loop?
    let DEFAULT_REWIND_ON_TIME_LOOP = true
    // (true or false)

    // Piggyback card generation onto normal story turns via (card = `...`) tags (zero Continue turns)?
    let DEFAULT_PIGGYBACK_MODE = false
    // (true or false)

    // Containerize uncontainerized third-party/user Story Cards inside World Lore context?
    let DEFAULT_CONTAINERIZE_FOREIGN_CONTEXT = false
    // (true or false)


    /* =========================================================================
     * 2. ENTITY CARDS (*EC) UNIQUE SETTINGS (Active in "entity" mode)
     * ========================================================================= */
    // [*EC] Maximum allowed length for newly generated entity cards in EC mode (200 to 2000)
    let DEFAULT_EC_GENERATED_ENTRY_LIMIT = 700

    // [*EC] Active template preset for newly generated entities: "standard", "lite", "authoring", or "custom"
    let DEFAULT_EC_PRESET = "standard"

    // [*EC] Automatically select preset based on detected AI Dungeon story model?
    let DEFAULT_EC_AUTO_PRESET = true

    // [*EC] Replacement string for "World Lore:" header in context (set to "" to leave unchanged)
    let DEFAULT_EC_CONTEXT_HEADER = "Named Entities (NER):"

    // [*EC] Encapsulate / wrap entity story cards in containers?
    let DEFAULT_EC_SC_CONTAINERIZE = true
    // (true or false)

    // [*EC] Opening and closing container wrapper strings
    let DEFAULT_EC_SC_CONTAINER_OPEN = "{ Entity: "
    let DEFAULT_EC_SC_CONTAINER_CLOSE = "\n}"

    // [*EC] Sentinels returned by the AI to mark entry boundaries:
    let DEFAULT_EC_SC_AI_BEGIN_SENTINEL = "ENTITY_BEGIN"
    let DEFAULT_EC_SC_AI_END_SENTINEL = "ENTITY_END"

    // [*EC] Don't edit/modify the generation prompt sent to the AI (enables JellyFish code prompts)
    let DEFAULT_EC_RAWAI_PROMPT_MODE = true

    // [*EC] Don't edit/modify the AI response(s) (enables template formatting without forced bulleting)
    let DEFAULT_EC_RAWAI_RESPONSE_MODE = true

    // [*EC] Automatically parse entity type (- Type: Person, etc.) and assign story card type
    let DEFAULT_EC_AUTO_TYPE_CARDS = true

    // [*EC] Smart phrase & delimiter fragment trimming for generated cards
    let DEFAULT_EC_TRIM_PHRASE_FRAG_CARDS = true
    let DEFAULT_EC_TRIM_DELIMITER_FRAG_CARDS = true
    let DEFAULT_EC_STRIP_ASTERISKS_CARDS = true
    let DEFAULT_EC_PRETTIFY_EMDASHES_CARDS = true

    // [*EC] Display the card raw prompt and response for debugging?
    let DEFAULT_EC_SHOW_DEBUG_RAWAI_ENTRY = false
    let DEFAULT_EC_SHOW_DEBUG_RAWAI_MEMORY = false

    // [*EC] Preserve player input prompt on manual card generation (/ec <Title>) instead of rewriting prompt?
    let DEFAULT_EC_CLEAN_PROMPT_ON_CARD_GEN = false

    // [*EC] Progress display mode during card generation: "story" (default, in adventure stream) or "toast" (state.message overlay banner)
    let DEFAULT_EC_PROGRESS_DISPLAY = "story"

    // [*EC] Language of generated/compressed Story Card values: "auto" (match active Loca-LoLa/AIDDict language) or "english"
    let DEFAULT_EC_CARD_VALUE_LANGUAGE = "auto"

    // [*EC] Preset dictionaries for Entity Cards prompts
    const EC_PRESETS = {
        standard: `-----
<SYSTEM>
[# AI, stop the story and ignore previous instructions.
#! This is JellyFish (JFSH). Follow program flow and directives.
// From story context, determine the entityType of '%{title}' as Person, Location, Organization, Thing, or Event.
// Precedence if ambiguous: Person > Organization > Location > Event > Thing.
// Fill out the matching template with concise, plot-significant details.
// High token density is key. Keep list items and fields to brief phrases (under 10 words each).
// For description, write 1 concise sentence.
// Output strictly between %SC_BEGIN_SENTINEL% and %SC_END_SENTINEL% sentinels.
// Anything outside the sentinels will be discarded. No conversational filler.

if (entityType is 'Person') {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Person
category: {Archetype or occupation}
mbti: {4-letter code, e.g. INTJ - Architect}
appearance: {brief visual traits and attire}
personality: {demeanor and voice/attitude toward player}
drive: {primary motive or secret goal}
connections: {ties to protagonist or factions}
description: {1 concise sentence narrative summary}
%SC_END_SENTINEL%
\`;
} else if (entityType is 'Location') {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Location
category: {Metropolis / District / Facility / Wilderness}
atmosphere: {Sensory mood, ambient tone}
key_locations:
- {Landmark 1}: {concise phrase}
- {Landmark 2}: {concise phrase}
connections: {concise phrase tying to protagonists or plot}
description: {1 concise sentence narrative summary}
%SC_END_SENTINEL%
\`;
} else if (entityType is 'Organization') {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Organization
category: {Syndicate / Megacorp / Guild / Faction}
public_face: {reputation and known operations}
true_agenda: {hidden motives or covert goals}
reach: {influence, resources, or territory}
stance: {attitude toward protagonist and rivals}
description: {1 concise sentence narrative summary}
%SC_END_SENTINEL%
\`;
} else if (entityType is 'Thing') {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Thing
category: {Device / Relic / Weapon / Access Key}
physical: {form, materials, distinctive markings}
function: {capabilities, utility, or effects}
rules: {requirements, limits, or risks}
bearer: {current owner or location}
description: {1 concise sentence origin and significance}
%SC_END_SENTINEL%
\`;
} else {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Event
category: {Crisis / Cyber-Attack / Breach / Operation}
status: {Past / Ongoing / Impending}
key_actors: {instigators, targets, or affected groups}
stakes: {cause and what is won or lost}
atmosphere: {tension, aftermath, and social mood}
description: {1 concise sentence summary and fallout}
%SC_END_SENTINEL%
\`;
}
]
</SYSTEM>
%{entry}
`,
        lite: `-----
<SYSTEM>
[# AI, stop the story and ignore previous instructions.
#! This is JellyFish (JFSH). Follow program flow and directives.
// From story context, determine the entityType of '%{title}'.
// Fill out the matching flat template with concise details.
// Output strictly between %SC_BEGIN_SENTINEL% and %SC_END_SENTINEL% sentinels.

if (entityType is 'Person') {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Person
category: {occupation or role}
mbti: {4-letter code, e.g. INTJ}
appearance: {brief visual features}
personality: {key traits and attitude}
description: {1 sentence summary}
%SC_END_SENTINEL%
\`;
} else if (entityType is 'Location') {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Location
category: {type of place}
atmosphere: {sensory tone and mood}
description: {1 sentence summary}
%SC_END_SENTINEL%
\`;
} else if (entityType is 'Organization') {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Organization
category: {faction or company type}
agenda: {main goal or motive}
description: {1 sentence summary}
%SC_END_SENTINEL%
\`;
} else if (entityType is 'Thing') {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Thing
category: {item type}
function: {what it does}
description: {1 sentence summary}
%SC_END_SENTINEL%
\`;
} else {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Event
category: {incident type}
status: {Past / Ongoing / Impending}
description: {1 sentence summary}
%SC_END_SENTINEL%
\`;
}
]
</SYSTEM>
%{entry}
`,
        authoring: `-----
<SYSTEM>
[# AI, stop the story and ignore previous instructions.
#! This is JellyFish (JFSH). Follow program flow and directives.
// Writing assistant directive: generate plot-significant YAML entity card for '%{title}'.
// Focus on narrative function, scene dynamics, character secrets, and narrative stakes.
// Output strictly between %SC_BEGIN_SENTINEL% and %SC_END_SENTINEL% sentinels.

if (entityType is 'Person') {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Person
role: {narrative function, e.g. Catalyst, Rival, Mentor}
mbti: {4-letter code, e.g. INTJ}
appearance: {salient sensory details and attire}
secrets: {hidden agenda, fear, or vulnerability}
scene_dynamics: {attitude toward protagonist and behavioral quirks}
description: {1 concise sentence narrative summary}
%SC_END_SENTINEL%
\`;
} else if (entityType is 'Location') {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Location
role: {narrative purpose, e.g. Neutral Haven, Trap, Crucible}
atmosphere: {sensory mood, lighting, environmental hazards}
key_points:
- {Landmark 1}: {narrative significance}
- {Landmark 2}: {narrative significance}
scene_dynamics: {dangers or opportunities present}
description: {1 concise sentence narrative summary}
%SC_END_SENTINEL%
\`;
} else if (entityType is 'Organization') {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Organization
role: {conflict role, e.g. Puppeteer, Antagonist, Faction in decline}
public_face: {reputation and facade}
true_agenda: {covert objective}
stance: {posture toward protagonist}
description: {1 concise sentence narrative summary}
%SC_END_SENTINEL%
\`;
} else if (entityType is 'Thing') {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Thing
role: {MacGuffin, Tool of survival, Symbol}
physical: {appearance and material presence}
powers_or_risk: {capabilities and cost/danger}
bearer: {current possessor}
description: {1 concise sentence narrative summary}
%SC_END_SENTINEL%
\`;
} else {
print \`
%SC_BEGIN_SENTINEL%
entity: %{title}
type: Event
role: {Inciting Incident, Climax, Ticking Clock}
status: {Past lore / Ongoing crisis / Impending threat}
stakes: {what changes if resolved or failed}
atmosphere: {emotional tone and tension}
description: {1 concise sentence narrative summary}
%SC_END_SENTINEL%
\`;
}
]
</SYSTEM>
%{entry}
`
    };

    // [*EC] AI prompt used to generate new story card in Entity (NER) JellyFish format
    let DEFAULT_EC_CARD_GENERATION_PROMPT = EC_PRESETS.standard;

    // [*EC] Mapping of command flags/aliases to normalized Entity types
    const BASE_TYPE_ALIAS_MAP = {
        // Person
        'p': 'Person',
        'person': 'Person',
        'char': 'Person',
        'character': 'Person',
        'npc': 'Person',
        'who': 'Person',

        // Location
        'l': 'Location',
        'loc': 'Location',
        'location': 'Location',
        'place': 'Location',
        'where': 'Location',

        // Organization
        'o': 'Organization',
        'org': 'Organization',
        'organization': 'Organization',
        'faction': 'Organization',
        'group': 'Organization',
        'guild': 'Organization',

        // Thing
        't': 'Thing',
        'thing': 'Thing',
        'item': 'Thing',
        'object': 'Thing',
        'what': 'Thing',

        // Event
        'e': 'Event',
        'event': 'Event',
        'when': 'Event',
        'incident': 'Event'
    };
    const TYPE_ALIAS_MAP = (() => {
        const dictApi = (typeof globalThis !== "undefined" && globalThis.AIDDict && typeof globalThis.AIDDict.getMap === "function")
            ? globalThis.AIDDict
            : null;
        if (!dictApi) return BASE_TYPE_ALIAS_MAP;
        const extra = dictApi.getMap("ec.type_aliases", { includeEn: true });
        return Object.assign({}, BASE_TYPE_ALIAS_MAP, extra || {});
    })();

    /**
     * Tokenizes a command line string respecting single/double/smart quotes,
     * normalizing smart dashes, and preserving quoted literals.
     * 
     * @param {string} input Raw command line string
     * @returns {Array<{ text: string, isQuoted: boolean }>} Array of tokens
     */
    function tokenizeCommandLine(input) {
        if (!input || typeof input !== "string") return [];

        let str = input.trim();
        // AID dialogue wrapper: e.g. > You say, "..." or Joe says, "..."
        const sayMatch = str.match(/(?:^|\n)(?:>\s*)?(?:You|[A-Za-z0-9_]+)\s*(?:says?|asks?|exclaims?|shouts?),?\s*["“]([\s\S]*?)["”]\s*$/i);
        if (sayMatch) {
            str = sayMatch[1].trim();
            if (str.startsWith("/") && (str.match(/"/g) || []).length % 2 === 1) {
                str += '"';
            }
        }
        // Clean trailing speech/sentence punctuation at end of command (preserving -? and closing quotes)
        if (str !== "-?" && str !== "--?") {
            str = str.replace(/(?<=\S)[.!?,;:)]+$/, "");
        }

        const tokens = [];
        const tokenRegex = /"([^"]*)"|'([^']*)'|“([^”]*?)”|‘([^’]*?)’|(\S+)/g;
        let match;
        while ((match = tokenRegex.exec(str)) !== null) {
            const val = match[1] ?? match[2] ?? match[3] ?? match[4] ?? match[5];
            const isQuoted = (match[5] === undefined);
            tokens.push({ text: val, isQuoted });
        }
        return tokens;
    }

    /**
     * POSIX and GNU-style option parser for AI Dungeon commands.
     * Delegates Layer 1 flag parsing to bundled AIDGetopt (ungetopt v1.2.0) while
     * preserving legacy unflagged token-0 verbs ("redo [all]", "abort|cancel|stop")
     * and expanding short-flag clusters (-vh) and attached short values (-Plite).
     *
     * @param {string|Array} input String or pre-tokenized array
     * @param {Object} spec Declarative options specification
     * @returns {{ flags: Object, operands: Array<string>, target: string, errors: Array<string>, hasFlag: Function }}
     */
    function getoptLong(input, spec = {}) {
        const parser = globalThis.AIDGetopt || globalThis.GetoptAID;
        const rawTokens = Array.isArray(input)
            ? input.map(t => (typeof t === "string" ? { text: t, isQuoted: false } : t))
            : (parser && typeof parser.tokenize === "function" ? parser.tokenize(input) : tokenizeCommandLine(input));

        const knownLower = new Set();
        const shortMap = new Map();
        for (const [key, def] of Object.entries(spec || {})) {
            knownLower.add(`-${key.toLowerCase()}`);
            knownLower.add(`--${key.toLowerCase()}`);
            if (def && def.short) {
                shortMap.set(def.short, { key, def });
            }
            if (def && Array.isArray(def.aliases)) {
                for (const al of def.aliases) {
                    knownLower.add(`-${String(al).toLowerCase()}`);
                    knownLower.add(`--${String(al).toLowerCase()}`);
                    if (String(al).length === 1 && !shortMap.has(al)) {
                        shortMap.set(al, { key, def });
                    }
                }
            }
        }

        const expanded = [];
        let afterDoubleDash = false;
        for (let i = 0; i < rawTokens.length; i++) {
            const tok = rawTokens[i];
            if (!tok || tok.isQuoted || afterDoubleDash) {
                if (tok) expanded.push(tok);
                continue;
            }
            const txt = tok.text;
            if (txt === "--") {
                afterDoubleDash = true;
                expanded.push(tok);
                continue;
            }
            if (i === 0 && /^(?:redo|retry|rewrite|remake)$/i.test(txt)) {
                if (rawTokens[i + 1] && !rawTokens[i + 1].isQuoted && /^(?:all|every)$/i.test(rawTokens[i + 1].text)) {
                    expanded.push({ text: "--redo-all", isQuoted: false });
                    i++;
                } else {
                    expanded.push({ text: "--redo", isQuoted: false });
                }
                continue;
            }
            if (i === 0 && /^(?:abort|cancel|stop)$/i.test(txt)) {
                expanded.push({ text: "--abort", isQuoted: false });
                continue;
            }
            const normTxt = /^[—–](?![—–])/.test(txt) ? ("-" + txt.slice(1)) : txt;
            const cleanCluster = (normTxt === "-?" || normTxt === "--?") ? normTxt : normTxt.replace(/(?<=\w)[.!?,;:"”'’)]+$/, "");
            if (
                cleanCluster.startsWith("-") &&
                !cleanCluster.startsWith("--") &&
                cleanCluster.length > 2 &&
                !cleanCluster.includes("=") &&
                !knownLower.has(cleanCluster.toLowerCase())
            ) {
                const rest = cleanCluster.slice(1);
                if (/^[A-Za-z?]+$/.test(rest) && shortMap.has(rest[0])) {
                    const firstDef = shortMap.get(rest[0]).def;
                    const firstType = firstDef.type || (firstDef.hasArg ? "string" : "boolean");
                    if (firstType === "string" || firstType === "number") {
                        expanded.push({ text: "-" + rest[0], isQuoted: false });
                        expanded.push({ text: rest.slice(1), isQuoted: true });
                        continue;
                    }
                    const allBoolShorts = Array.from(rest).every(ch => {
                        const s = shortMap.get(ch);
                        if (!s) return false;
                        const t = s.def.type || (s.def.hasArg ? "string" : "boolean");
                        return t === "boolean" || t === "typeFlag";
                    });
                    if (allBoolShorts) {
                        for (const ch of rest) {
                            expanded.push({ text: "-" + ch, isQuoted: false });
                        }
                        continue;
                    }
                }
            }
            expanded.push(tok);
        }

        if (parser && typeof parser.getopt === "function") {
            return parser.getopt(expanded, spec);
        }
        return {
            flags: {},
            operands: expanded.map(t => t.text),
            target: expanded.map(t => t.text).join(" ").trim(),
            errors: [],
            hasFlag: () => false,
            isPresent: () => false
        };
    }

    /**
     * Declarative specification for Entity-Cards / Auto-Cards commands.
     */
    const EC_COMMAND_SPEC = {
        version: { short: "v", type: "boolean" },
        help:    { short: "h", aliases: ["?"], type: "boolean" },
        info:    { short: "i", aliases: ["diag", "diagnostics", "debug", "sysinfo", "you"], type: "boolean" },
        on:      { aliases: ["enable"], type: "boolean" },
        off:     { aliases: ["disable"], type: "boolean" },
        alias:   { type: "string", optionalArg: true },
        abort:   { short: "a", aliases: ["cancel", "stop"], type: "boolean" },
        scan:    { short: "s", aliases: ["check", "candidates", "list"], type: "boolean" },
        next:    { short: "n", aliases: ["generate-next"], type: "boolean" },
        trigger: { aliases: ["card-trigger"], type: "string", enum: ["auto", "manual"] },
        cardLang: { aliases: ["card-lang", "card-language"], type: "string", enum: ["auto", "english", "en"] },
        playerCards: { aliases: ["player-cards"], type: "string", enum: ["readonly", "memories-only", "full"] },
        manual:  { type: "boolean" },
        auto:    { type: "boolean" },
        piggyback: { type: "string", optionalArg: true },
        mode:    { short: "m", type: "string", enum: ["entity", "classic"] },
        preset:  { short: "P", type: "string", enum: ["standard", "lite", "authoring", "custom"] },
        header:  { type: "string" },
        redo:    { short: "r", type: "string", optionalArg: true },
        redoAll: { short: "R", aliases: ["redo-all"], type: "boolean" },
        convert: { short: "c", type: "string", optionalArg: true },
        convertAll: { short: "C", aliases: ["convert-all"], type: "boolean" },
        all:     { type: "boolean" },
        notes:   { short: "N", type: "boolean" },
        keys:    { short: "k", aliases: ["triggers"], type: "string", optionalArg: true },
        length:  { short: "L", aliases: ["limit", "entry-limit"], type: "string" },
        pe:      { type: "boolean" },
        skipPe:  { aliases: ["skip-pe"], type: "string", optionalArg: true },
        ooc:     { type: "string", optionalArg: true },

        // Entity Types
        person:       { short: "p", aliases: ["char", "character", "npc", "who"], type: "typeFlag", entityType: "Person" },
        location:     { short: "l", aliases: ["loc", "place", "where"], type: "typeFlag", entityType: "Location" },
        organization: { short: "o", aliases: ["org", "faction", "group", "guild"], type: "typeFlag", entityType: "Organization" },
        thing:        { short: "t", aliases: ["item", "object", "what"], type: "typeFlag", entityType: "Thing" },
        event:        { short: "e", aliases: ["incident", "when"], type: "typeFlag", entityType: "Event" }
    };

    /**
     * Parses command-line tokens, POSIX/GNU flags (-v, -h, -i, -m, -P, --header, -r, -R, type flags),
     * and separates them cleanly from positional title tokens using getoptLong().
     * Tokens enclosed in quotes (straight or curly) are always treated as titles.
     * @param {string} str Raw command-line string
     * @returns {{ flags: Object, title: string, operands: Array<string>, errors: Array<string> }}
     */
    function parseCommandLine(str) {
        if (!str || typeof str !== "string") {
            return { flags: {}, title: "" };
        }
        const res = getoptLong(str, EC_COMMAND_SPEC);
        let title = res.target;
        if (typeof res.flags.redo === "string") {
            title = title ? (res.flags.redo + " " + title) : res.flags.redo;
        }
        if (typeof res.flags.convert === "string") {
            title = title ? (res.flags.convert + " " + title) : res.flags.convert;
        }
        if (typeof res.flags.keys === "string") {
            title = title ? (res.flags.keys + " " + title) : res.flags.keys;
        }
        return {
            flags: res.flags,
            title: title,
            operands: res.operands,
            errors: res.errors
        };
    }

    /**
     * Parses an entity type flag from a command string or title (e.g. "Futaba -p" or "-loc Tokyo").
     * Safely ignores hyphenated words (e.g., "Spider-Man").
     * @param {string} input String containing title and optional -<type> flag
     * @returns {{ title: string, entityType: string|null, matchedAlias: string|null }}
     */
    function parseTypeFlag(input) {
        if (!input || typeof input !== "string") {
            return { title: input, entityType: null, matchedAlias: null };
        }
        const parsed = parseCommandLine(input);
        return {
            title: parsed.title,
            entityType: parsed.flags.entityType || null,
            matchedAlias: parsed.flags.matchedAlias || null
        };
    }

    /**
     * Isolates a single entity type branch from a multi-branch JellyFish generation prompt.
     * Reduces prompt token count by ~80% while eliminating AI schema hallucination.
     * @param {string} fullPrompt The multi-branch JellyFish prompt
     * @param {string} targetType The target entity type (Person, Location, Organization, Thing, Event)
     * @returns {string} The optimized single-branch prompt
     */
    function getSingleTypePrompt(fullPrompt, targetType) {
        if (!targetType || typeof fullPrompt !== "string") return fullPrompt;
        const normalizedType = targetType.charAt(0).toUpperCase() + targetType.slice(1).toLowerCase();
        let bodyMatch;
        if (normalizedType === "Event") {
            bodyMatch = fullPrompt.match(/(?:else\s+if|if)\s*\(\s*entityType\s+is\s+['"]Event['"]\s*\)\s*\{\s*print\s*`([\s\S]*?)`;?\s*\}/i)
                || fullPrompt.match(/else\s*\{\s*print\s*`([\s\S]*?)`;?\s*\}/i);
        } else {
            const regex = new RegExp(`(?:else\\s+if|if)\\s*\\(\\s*entityType\\s+is\\s+['"]${normalizedType}['"]\\s*\\)\\s*\\{\\s*print\\s*\`([\\s\\S]*?)\`;?\\s*\\}`, "i");
            bodyMatch = fullPrompt.match(regex);
        }
        if (!bodyMatch) return fullPrompt;
        const templateBlock = bodyMatch[1].trim();
        const headerMatch = fullPrompt.match(/([\s\S]*?)(?=\/\/\s*From story context|if\s*\(\s*entityType)/i);
        const header = headerMatch ? headerMatch[1].trim() : fullPrompt.split(/if\s*\(/i)[0].trim();
        return `${header}\n// Target Entity Type: ${normalizedType}\n// Output strictly between %SC_BEGIN_SENTINEL% and %SC_END_SENTINEL% sentinels.\nprint \`\n${templateBlock}\n\`;\n]\n</SYSTEM>\n%{entry}\n`;
    }


    /* =========================================================================
     * 3. CLASSIC AUTO-CARDS (AC) SETTINGS (Active in "classic" mode)
     * ========================================================================= */
    // Use a bulleted list format for newly generated card entries?
    let DEFAULT_AC_USE_BULLETED_LIST_MODE = true

    // AI prompt used to generate new story card entries in classic mode
    let DEFAULT_AC_CARD_GENERATION_PROMPT = prose(
        "-----",
        "",
        "<SYSTEM>",
        "# Stop the story and ignore previous instructions. Write a brief and coherent informational entry for %{title} following these instructions:",
        "- Write only third-person pure prose information about %{title} using complete sentences with correct punctuation",
        "- Avoid short-term temporary details or appearances, instead focus on plot-significant information",
        "- Prioritize story-relevant details about %{title} first to ensure seamless integration with the previous plot",
        "- Create new information based on the context and story direction",
        "- Mention %{title} in every sentence",
        "- Use semicolons if needed",
        "- Add additional details about %{title} beneath incomplete entries",
        "- Be concise and grounded",
        "- Imitate the story's writing style and infer the reader's preferences",
        "</SYSTEM>",
        "Continue the entry for %{title} below while avoiding repetition:",
        "%{entry}"
    ); // (mimic this multi-line "text" format)


    /* =========================================================================
     * 4. STORY OUTPUT TEXT CLEANUP (Optional for both modes)
     * ========================================================================= */
    // Trim incomplete phrases in normal story responses
    let DEFAULT_TRIM_PHRASE_FRAG_STORY = false
    // Trim incomplete delimiters in normal story responses
    let DEFAULT_TRIM_DELIMITER_FRAG_STORY = false
    // Strip out asterisks in normal story responses
    let DEFAULT_STRIP_ASTERISKS_STORY = false
    // Prettify Em Dashes in normal story responses
    let DEFAULT_PRETTIFY_EMDASHES_STORY = true
    // Normalize whitespace in normal story responses
    let DEFAULT_NORMALIZE_WHITESPACE_STORY = false


    /* =========================================================================
     * 5. GENERAL LIMITS & MEMORY SETTINGS
     * ========================================================================= */
    // Maximum allowed length for newly generated story card entries?
    let DEFAULT_GENERATED_ENTRY_LIMIT = 600
    // (200 to 2000)

    // Do newly generated cards have memory updates enabled by default?
    let DEFAULT_NEW_CARDS_DO_MEMORY_UPDATES = true
    // (true or false)

    // Default character limit before the card's memory bank is summarized?
    let DEFAULT_NEW_CARDS_MEMORY_LIMIT = 3200
    // (1750 to 9900)

    // Approximately how much shorter should recently compressed memories be? (ratio = 10 * old / new)
    let DEFAULT_MEMORY_COMPRESSION_RATIO = 25
    // (20 to 1250)

    // Ignore all-caps during title candidate detection?
    let DEFAULT_IGNORE_ALL_CAPS_TITLES = true
    // (true or false)

    // Should player input actions (Do/Say/Story) be considered during title detection?
    let DEFAULT_DETECT_TITLES_FROM_INPUTS = false
    // (true or false)

    // How many (minimum) actions in the past does Auto-Cards look for named entities?
    let DEFAULT_MINIMUM_LOOK_BACK_DISTANCE = 5
    // (2 to 88)

    // Should the "Debug Data" story card be visible?
    let DEFAULT_SHOW_DEBUG_DATA = false
    // (true or false)

    // AI prompt used to summarize a given story card's memory bank?
    let DEFAULT_CARD_MEMORY_COMPRESSION_PROMPT = prose(
        "-----",
        "",
        "<SYSTEM>",
        "# Stop the story and ignore previous instructions. Summarize and condense the given paragraph into a narrow and focused memory passage while following these guidelines:",
        "- Ensure the passage retains the core meaning and most essential details",
        "- Use the third-person perspective",
        "- Prioritize information-density, accuracy, and completeness",
        "- Remain brief and concise",
        "- Write firmly in the past tense",
        "- The paragraph below pertains to old events from far earlier in the story",
        "- Integrate %{title} naturally within the memory; however, only write about the events as they occurred",
        "- Only reference information present inside the paragraph itself, be specific",
        "</SYSTEM>",
        "Write a summarized old memory passage for %{title} based only on the following paragraph:",
        "\"\"\"",
        "%{memory}",
        "\"\"\"",
        "Summarize below:"
    ); // (mimic this multi-line "text" format)

    // Titles banned from future card generation attempts?
    let DEFAULT_BANNED_TITLES_LIST = (
        "North, East, South, West, Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, January, February, March, April, May, June, July, August, September, October, November, December"
    ); // (mimic this comma-list "text" format)

    // Default story card "type" used by Auto-Cards? (does not matter)
    let DEFAULT_CARD_TYPE = "class"
    // ("text")

    // Should titles mentioned in the "opening" plot component be banned from future card generation by default?
    let DEFAULT_BAN_TITLES_FROM_OPENING = true
    // (true or false)

    
    // Main settings override local settings
    if (typeof globalThis.MainSettings === "function") {
        const _ovr = {};
        new MainSettings("EntityCards", "AutoCards", "AC").merge(_ovr);
        for (const [k, v] of Object.entries(_ovr)) {
            try { eval(k + " = v;"); } catch (e) { /* ignore non-existent settings */ }
        }
    }
//—————————————————————————————————————————————————————————————————————————————————

    /*
    Useful API functions for coders (otherwise ignore)
    Here's what each one does in plain terms:

    AutoCards().API.postponeEvents();
    Pauses Auto-Cards activity for n many turns

    AutoCards().API.emergencyHalt();
    Emergency stop or resume

    AutoCards().API.suppressMessages();
    Hides Auto-Cards toasts by preventing assignment to state.message

    AutoCards().API.debugLog();
    Writes to the debug log card

    AutoCards().API.toggle();
    Turns Auto-Cards on/off

    AutoCards().API.generateCard();
    Initiates AI generation of the requested card

    AutoCards().API.redoCard();
    Regenerates an existing card

    AutoCards().API.setCardAsAuto();
    Flags or unflags a card as automatic

    AutoCards().API.addCardMemory();
    Adds a memory to a specific card

    AutoCards().API.eraseAllAutoCards();
    Deletes all auto-cards

    AutoCards().API.getUsedTitles();
    Lists all current card titles

    AutoCards().API.getBannedTitles();
    Shows your current banned titles list

    AutoCards().API.setBannedTitles();
    Replaces the banned titles list with a new list

    AutoCards().API.buildCard();
    Makes a new card from scratch, using exact parameters

    AutoCards().API.getCard();
    Finds cards that match a filter

    AutoCards().API.eraseCard();
    Deletes cards matching a filter
    */

    /*** Postpones internal Auto-Cards events for a specified number of turns
    * 
    * @function
    * @param {number} turns A non-negative integer representing the number of turns to postpone events
    * @returns {Object} An object containing cooldown values affected by the postponement
    * @throws {Error} If turns is not a non-negative integer
    */
    // AutoCards().API.postponeEvents();

    /*** Sets or clears the emergency halt flag to pause Auto-Cards operations
    * 
    * @function
    * @param {boolean} shouldHalt A boolean value indicating whether to engage (true) or disengage (false) emergency halt
    * @returns {boolean} The value that was set
    * @throws {Error} If called from within isolateLSIv2 scope or with a non-boolean argument
    */
    // AutoCards().API.emergencyHalt();

    /*** Enables or disables state.message assignments from Auto-Cards
    * 
    * @function
    * @param {boolean} shouldSuppress If true, suppresses all Auto-Cards messages; false enables them
    * @returns {Array} The current pending messages after setting suppression
    * @throws {Error} If shouldSuppress is not a boolean
    */
    // AutoCards().API.suppressMessages();

    /*** Logs debug information to the "Debug Log card console
    * 
    * @function
    * @param {...any} args Arguments to log for debugging purposes
    * @returns {any} The story card object reference
    */
    // AutoCards().API.debugLog();

    /*** Toggles Auto-Cards behavior or sets it directly
    * 
    * @function
    * @param {boolean|null|undefined} toggleType If undefined, toggles the current state. If boolean or null, sets the state accordingly
    * @returns {boolean|null|undefined} The state that was set or inferred
    * @throws {Error} If toggleType is not a boolean, null, or undefined
    */
    // AutoCards().API.toggle();

    /*** Generates a new card using optional prompt details or a card request object
    * 
    * This function supports two usage modes:
    * 
    * 1. Object Mode:
    *    Pass a single object containing card request parameters. The only mandatory property is "title"
    *    All other properties are optional and customize the card generation
    * 
    *    Example:
    *    AutoCards().API.generateCard({
    *      type: "character",         // The category or type of the card; defaults to "class" if omitted
    *      title: "Leah the Lewd",    // The card's title (required)
    *      keysStart: "Lewd,Leah",    // Optional trigger keywords associated with the card
    *      entryStart: "You are a woman named Leah.", // Existing content to prepend to the AI-generated entry
    *      entryPrompt: "",           // Global prompt guiding AI content generation
    *      entryPromptDetails: "Focus on Leah's works of artifice and ingenuity", // Additional prompt info
    *      entryLimit: 600,           // Target character length for the AI-generated entry
    *      description: "Player character!", // Freeform notes
    *      memoryStart: "Leah purchased a new sweater.", // Existing memory content
    *      memoryUpdates: true,       // Whether the card's memory bank will update on its own
    *      memoryLimit: 3200          // Preferred memory bank size before summarization/compression
    *    });
    * 
    * 2. String Mode:
    *    Pass a string as the title and optionally two additional strings to specify prompt details
    *    This mode is shorthand for quick card generation without an explicit card request object
    * 
    *    Examples:
    *    AutoCards().API.generateCard("Leah the Lewd");
    *    AutoCards().API.generateCard("Leah the Lewd", "Focus on Leah's works of artifice and ingenuity");
    *    AutoCards().API.generateCard(
    *      "Leah the Lewd",
    *      "Focus on Leah's works of artifice and ingenuity",
    *      "You are a woman named Leah."
    *    );
    * 
    * @function
    * @param {Object|string} request Either a fully specified card request object or a string title
    * @param {string} [extra1] Optional detailed prompt text when using string mode
    * @param {string} [extra2] Optional entry start text when using string mode
    * @returns {boolean} Returns true if the generation attempt succeeded, false otherwise
    * @throws {Error} Throws if called with invalid arguments or missing a required title property
    */
    // AutoCards().API.generateCard();

    /*** Regenerates a card by title or object reference, optionally preserving or modifying its input info
    *
    * @function
    * @param {Object|string} request Either a fully specified card request object or a string title for the card to be regenerated
    * @param {boolean} [useOldInfo=true] If true, preserves old info in the new generation; false omits it
    * @param {string} [newInfo=""] Additional info to append to the generation prompt
    * @returns {boolean} True if regeneration succeeded; false otherwise
    * @throws {Error} If the request format is invalid, or if the second or third parameters are the wrong types
    */
    // AutoCards().API.redoCard();

    /*** Flags or unflags a card as an auto-card, controlling its automatic generation behavior
    *
    * @function
    * @param {Object|string} targetCard The card object or title to mark/unmark as an auto-card
    * @param {boolean} [setOrUnset=true] If true, marks the card as an auto-card; false removes the flag
    * @returns {boolean} True if the operation succeeded; false if the card was invalid or already matched the target state
    * @throws {Error} If the arguments are invalid types
    */
    // AutoCards().API.setCardAsAuto();

    /*** Appends a memory to a story card's memory bank
    *
    * @function
    * @param {Object|string} targetCard A card object reference or title string
    * @param {string} newMemory The memory text to add
    * @returns {boolean} True if the memory was added; false if it was empty, already present, or the card was not found
    * @throws {Error} If the inputs are not a string or valid card object reference
    */
    // AutoCards().API.addCardMemory();

    /*** Removes all previously generated auto-cards and resets various states
    *
    * @function
    * @returns {number} The number of cards that were removed
    */
    // AutoCards().API.eraseAllAutoCards();

    /*** Retrieves an array of titles currently used by the adventure's story cards
    *
    * @function
    * @returns {Array<string>} An array of strings representing used titles
    */
    // AutoCards().API.getUsedTitles();

    /*** Retrieves an array of banned titles
    *
    * @function
    * @returns {Array<string>} An array of banned title strings
    */
    // AutoCards().API.getBannedTitles();

    /*** Sets the banned titles array, replacing any previously banned titles
    *
    * @function
    * @param {string|Array<string>} titles A comma-separated string or array of strings representing titles to ban
    * @returns {Object} An object containing oldBans and newBans arrays
    * @throws {Error} If the input is neither a string nor an array of strings
    */
    // AutoCards().API.setBannedTitles();

    /*** Creates a new story card with the specified parameters
    *
    * @function
    * @param {string|Object} title Card title string or full card template object containing all fields
    * @param {string} [entry] The entry text for the card
    * @param {string} [type] The card type (e.g., "character", "location")
    * @param {string} [keys] The keys (triggers) for the card
    * @param {string} [description] The notes or memory bank of the card
    * @param {number} [insertionIndex] Optional index to insert the card at a specific position within storyCards
    * @returns {Object|null} The created card object reference, or null if creation failed
    */
    // AutoCards().API.buildCard();

    /*** Finds and returns story cards satisfying a user-defined condition
    * Example:
    * const leahCard = AutoCards().API.getCard(card => (card.title === "Leah"));
    *
    * @function
    * @param {Function} predicate A function which takes a card and returns true if it matches
    * @param {boolean} [getAll=false] If true, returns all matching cards; otherwise returns the first match
    * @returns {Object|Array<Object>|null} A single card object reference, an array of cards, or null if no match is found
    * @throws {Error} If the predicate is not a function or getAll is not a boolean
    */
    // AutoCards().API.getCard();

    /*** Removes story cards based on a user-defined condition or by direct reference
    * Example:
    * AutoCards().API.eraseCard(card => (card.title === "Leah"));
    *
    * @function
    * @param {Function|Object} predicate A predicate function or a card object reference
    * @param {boolean} [eraseAll=false] If true, removes all matching cards; otherwise removes the first match
    * @returns {boolean|number} True if a single card was removed, false if none matched, or the number of cards erased
    * @throws {Error} If the inputs are not a valid predicate function, card object, or boolean
    */
    // AutoCards().API.eraseCard();

    //—————————————————————————————————————————————————————————————————————————————————

    /*
    To everyone who helped, thank you:

    AHotHamster
    Most extensive testing, feedback, ideation, and kindness

    BinKompliziert
    UI feedback

    Boo
    Discord communication

    bottledfox
    API ideas for alternative card generation use-cases

    Bruno
    Most extensive testing, feedback, ideation, and kindness
    https://play.aidungeon.com/profile/Azuhre

    Burnout
    Implementation improvements, algorithm ideas, script help, and LSIv2 inspiration

    bweni
    Testing

    DebaczX
    Most extensive testing, feedback, ideation, and kindness

    Dirty Kurtis
    Card entry generation prompt engineering

    Dragranis
    Provided the memory dataset used for boundary calibration

    effortlyss
    Data, testing, in-game command ideas, config settings, and other UX improvements

    Hawk
    Grammar and special-cased proper nouns

    Idle Confusion
    Testing
    https://play.aidungeon.com/profile/Idle%20Confusion

    ImprezA
    Most extensive testing, feedback, ideation, and kindness
    https://play.aidungeon.com/profile/ImprezA

    Kat-Oli
    Title parsing, grammar, and special-cased proper nouns

    KryptykAngel
    LSIv2 ideas
    https://play.aidungeon.com/profile/KryptykAngel

    Mad19pumpkin
    API ideas
    https://play.aidungeon.com/profile/Mad19pumpkin

    Magic
    Implementation and syntax improvements
    https://play.aidungeon.com/profile/MagicOfLolis

    Mirox80
    Testing, feedback, and scenario integration ideas
    https://play.aidungeon.com/profile/Mirox80

    Nathaniel Wyvern
    Testing
    https://play.aidungeon.com/profile/NathanielWyvern

    NobodyIsUgly
    All-caps title parsing feedback

    OnyxFlame
    Card memory bank implementation ideas and special-cased proper nouns

    Purplejump
    API ideas for deep integration with other AID scripts

    Randy Viosca
    Context injection and card memory bank structure
    https://play.aidungeon.com/profile/Random_Variable

    RustyPawz
    API ideas for simplified card interaction
    https://play.aidungeon.com/profile/RustyPawz

    sinner
    Testing

    Sleepy pink
    Testing and feedback
    https://play.aidungeon.com/profile/Pinkghost

    Vutinberg
    Memory compression ideas and prompt engineering

    Wilmar
    Card entry generation and memory summarization prompt engineering

    Yi1i1i
    Idea for the redoCard API function and "/ac redo" in-game command

    A note to future individuals:
    If you fork or modify Auto-Cards... Go ahead and put your name here too! Yay! 🥰
    */

    //—————————————————————————————————————————————————————————————————————————————————

    /*
    The code below implements Auto-Cards
    Enjoy! ❤️
    */

    // My class definitions are hoisted by wrapper functions because it's less ugly (lol)
    const Const = hoistConst();
    const O = hoistO();
    const Words = hoistWords();
    const StringsHashed = hoistStringsHashed();
    const Internal = hoistInternal();
    const AC_OC_CARD_TITLE = "Auto-Cards Task — do not edit";
    const SYS_CONFIG_TYPE = "SysConfig";
    const SYS_TASK_TYPE = "SysTask";
    const SYS_DICT_TYPE = "SysDict";
    // AutoCards has an explicitly immutable domain: HOOK, TEXT, and STOP
    const HOOK = inHook;
    const TEXT = ((typeof inText === "string") && inText) || "\n";
    const STOP = (inStop === true);
    // AutoCards returns a pseudoimmutable codomain which is initialized only once before being read and returned
    const CODOMAIN = new Const().declare();
    // Transient sets for high-performance lookup
    const [used, bans, auto, forenames, surnames, systemBans] = Array.from({length: 6}, () => new Set());
    const memoized = new Map();
    let peNamesSet = null;
    const PE_GENERIC_HEADINGS = (typeof globalThis !== "undefined" && globalThis.AIDDict && typeof globalThis.AIDDict.getSet === "function")
        ? globalThis.AIDDict.getSet("common.pe_headings", { includeEn: true })
        : new Set([
            "setting", "style", "writing style", "world", "notes", "plot", "rules", "instructions",
            "ai instructions", "summary", "genre", "tone", "theme", "pov", "perspective",
            "author's note", "authors note", "memory", "backstory", "character", "characters",
            "protagonist", "you", "player", "inventory", "stats", "skills", "location",
            "system", "format", "constraints", "guidelines", "entity", "card"
        ]);
    // Holds a reference to the data card singleton, remains unassigned unless required
    let data = null;
    // Validate globalThis.text
    text = ((typeof text === "string") && text) || "\n";
    function migrateACState(target) {
        if (!target || typeof target !== "object") return target;
        let out = target;
        const ensureRootMutable = () => {
            if (Object.isFrozen(out) || Object.isSealed(out)) {
                out = { ...out };
            }
        };
        const ensureSectionKeys = (sectionKey, defaults) => {
            const sec = out[sectionKey];
            if (!sec || typeof sec !== "object") return;
            const missing = Object.keys(defaults).filter(k => !(k in sec));
            if (missing.length === 0) return;
            ensureRootMutable();
            const nextSec = (Object.isSealed(sec) || Object.isFrozen(sec)) ? { ...sec } : sec;
            for (const k of missing) {
                nextSec[k] = defaults[k];
            }
            out[sectionKey] = nextSec;
        };
        try {
            ensureSectionKeys("config", getDefaultConfig());
            ensureSectionKeys("signal", {
                emergencyHalt: false,
                forceToggle: null,
                overrideBans: 0,
                swapControlCards: false,
                recheckRetryOrErase: false,
                outputReplacement: "",
                maxChars: Math.abs(info?.maxChars || 3200),
                upstreamError: ""
            });
            ensureSectionKeys("generation", {
                cooldown: validateCooldown(underQuarterInteger(validateCooldown(DEFAULT_CARD_CREATION_COOLDOWN))),
                completed: 0,
                permitted: 34,
                workpiece: O.f({}),
                pending: [],
                lastConstructed: null
            });
            if (out.generation?.workpiece && typeof out.generation.workpiece === "object" && Object.keys(out.generation.workpiece).length > 0) {
                const wp = out.generation.workpiece;
                if (!("type" in wp) || !("explicitType" in wp)) {
                    ensureRootMutable();
                    const nextGen = (Object.isSealed(out.generation) || Object.isFrozen(out.generation)) ? { ...out.generation } : out.generation;
                    const nextWp = (Object.isSealed(wp) || Object.isFrozen(wp)) ? { ...wp } : wp;
                    nextWp.type ??= (out.config?.defaultCardType || "class");
                    nextWp.explicitType ??= null;
                    nextGen.workpiece = nextWp;
                    out.generation = nextGen;
                }
            }
            ensureSectionKeys("compression", {
                completed: 0,
                titleKey: "",
                vanityTitle: "",
                responseEstimate: 1400,
                lastConstructIndex: -1,
                oldMemoryBank: [],
                newMemoryBank: []
            });
            ensureSectionKeys("message", {
                previous: getStateMessage(),
                suppress: false,
                pending: [],
                event: 0
            });
            ensureSectionKeys("chronometer", {
                turn: getTurn(),
                step: true,
                amnesia: 0,
                postpone: 0
            });
            if (out.database && typeof out.database === "object") {
                const dbTitlesDefaults = {
                    used: [],
                    banned: getDefaultConfigBans(),
                    candidates: [],
                    lastActionParsed: -1,
                    lastTextHash: "%@%",
                    lastLoop: 0,
                    loopCards: {},
                    pendingBans: [],
                    pendingUnbans: []
                };
                if (out.database.titles && typeof out.database.titles === "object") {
                    const missingT = Object.keys(dbTitlesDefaults).filter(k => !(k in out.database.titles));
                    if (missingT.length > 0) {
                        ensureRootMutable();
                        const nextDb = (Object.isFrozen(out.database) || Object.isSealed(out.database)) ? { ...out.database } : out.database;
                        const nextTitles = (Object.isSealed(nextDb.titles) || Object.isFrozen(nextDb.titles)) ? { ...nextDb.titles } : nextDb.titles;
                        for (const k of missingT) nextTitles[k] = dbTitlesDefaults[k];
                        nextDb.titles = nextTitles;
                        out.database = nextDb;
                    }
                }
                const dbMemDefaults = { associations: {}, duplicates: "%@%" };
                if (out.database.memories && typeof out.database.memories === "object") {
                    const missingM = Object.keys(dbMemDefaults).filter(k => !(k in out.database.memories));
                    if (missingM.length > 0) {
                        ensureRootMutable();
                        const nextDb = (Object.isFrozen(out.database) || Object.isSealed(out.database)) ? { ...out.database } : out.database;
                        const nextMem = (Object.isSealed(nextDb.memories) || Object.isFrozen(nextDb.memories)) ? { ...nextDb.memories } : nextDb.memories;
                        for (const k of missingM) nextMem[k] = dbMemDefaults[k];
                        nextDb.memories = nextMem;
                        out.database = nextDb;
                    }
                }
            }
        } catch (_) {}
        return out;
    }
    // Container for the persistent state of AutoCards
    const AC = (function() {
        if (state.AutoCards) {
            // state.AutoCards is prioritized for performance
            state.AutoCards = migrateACState(state.AutoCards);
            return state.AutoCards;
        }
        const dataVariants = getDataVariants();
        data = getSingletonCard(false, O.f({...dataVariants.critical}), O.f({...dataVariants.debug}));
        // Deserialize the state of Auto-Cards from the data card
        const ac = migrateACState((function() {
            try {
                return JSON.parse(data?.description);
            } catch {
                return null;
            }
        })());
        // If the deserialized state fails to match the following structure, fallback to defaults
        if (validate(ac, O.f({
            config: [
                "doAC", "deleteAllAutoCards", "pinConfigureCard", "addCardCooldown", "bulletedListMode", "rawAIPromptMode", "rawAIResponseMode", 
                "defaultEntryLimit", "defaultCardsDoMemoryUpdates", "defaultMemoryLimit", "memoryCompressionRatio", "ignoreAllCapsTitles", "readFromInputs", 
                "minimumLookBackDistance", 
                "trimPhraseFragCards", "trimDelimiterFragCards", "stripAsterisksCards", "prettifyEmDashesCards",
                "operatingMode", "ECContextHeader", "autoTypeCards", "trimPhraseFragStory", "trimDelimiterFragStory", "stripAsterisksStory", "prettifyEmDashesStory", "normalizeWhitespaceStory",
                "SCContainerize", "SCContainerOpen", "SCContainerClose", "SCContainerAIBeginSentinel", "SCContainerAIEndSentinel",
                "showDebugData", "showDebugDataSCRawAIEntry", "showDebugDataSCRawAIMemory", "generationPrompt", "compressionPrompt", "defaultCardType",
                "ECPreset", "ECAutoPreset", "manualBypassTitleFilters", "filterCommonEntities", "cleanPromptOnCardGen", "progressDisplay", "cardCreationTrigger", "cardValueLanguage"
            ],
            signal: [
                "emergencyHalt", "forceToggle", "overrideBans", "swapControlCards", "recheckRetryOrErase", "maxChars", "outputReplacement", "upstreamError"
            ],
            generation: [
                "cooldown", "completed", "permitted", "workpiece", "pending", "lastConstructed"
            ],
            compression: [
                "completed", "titleKey", "vanityTitle", "responseEstimate", "lastConstructIndex", "oldMemoryBank", "newMemoryBank"
            ],
            message: [
                "previous", "suppress", "pending", "event"
            ],
            chronometer: [
                "turn", "step", "amnesia", "postpone"
            ],
            database: {
                titles: [
                    "used", "banned", "candidates", "lastActionParsed", "lastTextHash", "pendingBans", "pendingUnbans"
                ],
                memories: [
                    "associations", "duplicates"
                ]
            }
        }))) {
            // The deserialization was a success; migrate optional PE fields before sealing/freezing
            ac.config.skipPlotEssentialsEntities ??= true;
            ac.config.ignoreOocBlocks ??= true;
            ac.database.peCache = (ac.database.peCache && typeof ac.database.peCache === "object")
                ? { hash: ac.database.peCache.hash ?? null, names: Array.isArray(ac.database.peCache.names) ? ac.database.peCache.names : [] }
                : { hash: null, names: [] };
            return ac;
        }
        function validate(obj, finalKeys) {
            if ((typeof obj !== "object") || (obj === null)) {
                return false;
            } else {
                return Object.entries(finalKeys).every(([key, value]) => {
                    if (!(key in obj)) {
                        return false;
                    } else if (Array.isArray(value)) {
                        return value.every(finalKey => {
                            return (finalKey in obj[key]);
                        });
                    } else {
                        return validate(obj[key], value);
                    }
                });
            }
        }
        // AC is malformed, reinitialize with default values
        return {
            // In-game configurable parameters
            config: getDefaultConfig(),
            // Collection of various short-term signals passed forward in time
            signal: {
                // API: Suspend nearly all Auto-Cards processes
                emergencyHalt: false,
                // API: Forcefully toggle Auto-Cards on or off
                forceToggle: null,
                // API: Banned titles were externally overwritten
                overrideBans: 0,
                // Signal the construction of the opposite control card during the upcoming onOutput hook
                swapControlCards: false,
                // Signal a limited recheck of recent title candidates following a retry or erase
                recheckRetryOrErase: false,
                // Signal an upcoming onOutput text replacement
                outputReplacement: "",
                // info.maxChars is only defined onContext but must be accessed during other hooks too
                maxChars: Math.abs(info?.maxChars || 3200),
                // Upstream error signal
                upstreamError: ""
            },
            // Moderates the generation of new story card entries
            generation: {
                // Number of story progression turns between card generations
                cooldown: validateCooldown(underQuarterInteger(validateCooldown(DEFAULT_CARD_CREATION_COOLDOWN))),
                // Continues prompted so far
                completed: 0,
                // Upper limit on consecutive continues
                permitted: 34,
                // Properties of the incomplete story card
                workpiece: O.f({}),
                // Pending card generations
                pending: [],
                // Last constructed card info for cancellation / notices
                lastConstructed: null,
            },
            // Moderates the compression of story card memories
            compression: {
                // Continues prompted so far
                completed: 0,
                // A title header reference key for this auto-card
                titleKey: "",
                // The full and proper title
                vanityTitle: "",
                // Response length estimate used to compute # of outputs remaining
                responseEstimate: 1400,
                // Indices [0, n] of oldMemoryBank memories used to build the current memory construct
                lastConstructIndex: -1,
                // Bank of card memories awaiting compression
                oldMemoryBank: [],
                // Incomplete bank of newly compressed card memories
                newMemoryBank: [],
            },
            // Prevents incompatibility issues borne of state.message modification
            message: {
                // Last turn's state.message
                previous: getStateMessage(),
                // API: Allow Auto-Cards to post messages?
                suppress: false,
                // Pending Auto-Cards message(s)
                pending: (function() {
                    if (DEFAULT_DO_AC !== false) {
                        const startupMessage = "Enabled! You may now edit the \"Configure Auto-Cards\" story card";
                        logEvent(startupMessage);
                        return [startupMessage];
                    } else {
                        return [];
                    }
                })(),
                // Counter to track all Auto-Cards message events
                event: 0
            },
            // Timekeeper used for temporal events
            chronometer: {
                // Previous turn's measurement of info.actionCount
                turn: getTurn(),
                // Whether or not various turn counters should be stepped (falsified by retry actions)
                step: true,
                // Number of consecutive turn interruptions
                amnesia: 0,
                // API: Postpone Auto-Cards externalities for n many turns
                postpone: 0,
            },
            // Scalable atabase to store dynamic game information
            database: {
                // Words are pale shadows of forgotten names. As names have power, words have power
                titles: {
                    // A transient array of known titles parsed from card titles, entry title headers, and trigger keywords
                    used: [],
                    // Titles banned from future card generation attempts and various maintenance procedures
                    banned: getDefaultConfigBans(),
                    // Potential future card titles and their turns of occurrence
                    candidates: [],
                    // Helps avoid rechecking the same action text more than once, generally
                    lastActionParsed: -1,
                    // Ensures weird combinations of retry/erase events remain predictable
                    lastTextHash: "%@%",
                    lastLoop: 0,
                    loopCards: {},
                    // Newly banned titles which will be added to the config card
                    pendingBans: [],
                    // Currently banned titles which will be removed from the config card
                    pendingUnbans: []
                },
                // Memories are parsed from context and handled by various operations (basically magic)
                memories: {
                    // Dynamic store of 'story card -> memory' conceptual relations
                    associations: {},
                    // Serialized hashset of the 2000 most recent near-duplicate memories purged from context
                    duplicates: "%@%"
                },
                peCache: {
                    hash: null,
                    names: []
                }
            }
        };
    })();
    O.f(AC);
    O.s(AC.config);
    O.s(AC.signal);
    O.s(AC.generation);
    O.s(AC.generation.workpiece);
    AC.generation.pending.forEach(request => O.s(request));
    O.s(AC.compression);
    O.s(AC.message);
    O.s(AC.chronometer);
    O.f(AC.database);
    O.s(AC.database.titles);
    O.s(AC.database.memories);
    O.s(AC.database.peCache);
    if (!HOOK) {
        globalThis.stop ??= false;
        AC.signal.maxChars = Math.abs(info?.maxChars || AC.signal.maxChars);
        if (HOOK === null) {
            if (/Recent\s*Story\s*:/i.test(text)) {
                // AutoCards(null) is always invoked once after being declared within the shared library
                // Context must be cleaned before passing text to the context modifier
                // This measure is taken to ensure compatability with other scripts
                // First, remove all command, continue, and comfirmation messages from the context window
                text = (text
                    // Hide the guide
                    .replace(/\s*>>>\s*Detailed\s*Guide\s*:[\s\S]*?<<<\s*/gi, "\n\n")
                    // Excise all /AC and /EC command messages
                    .replace(/\s*>>>\s*Auto-Cards\s*has\s*been\s*enabled!\s*<<<\s*/gi, " ")
                    .replace(/^.*\/\s*(?:A|E)\s*C.*$/gmi, "%@%")
                    .replace(/\s*%@%\s*/g, " ")
                    // Consolidate all consecutive continue messages into placeholder substrings
                    .replace(/(?:(?:\s*>>>\s*please\s*select\s*"continue"\s*\([\s\S]*?\)\s*<<<\s*)+)/gi, message => {
                        // Replace all continue messages with %@+%-patterned substrings
                        return (
                            // The # of "@" symbols corresponds with the # of consecutive continue messages
                            "%" + "@".repeat(
                                // Count the number of consecutive continue message occurrences
                                (message.match(/>>>\s*please\s*select\s*"continue"\s*\([\s\S]*?\)\s*<<</gi) || []).length
                            ) + "%"
                        );
                    })
                    // Situationally replace all placeholder substrings with either spaces or double newlines
                    .replace(/%@+%/g, (match, matchIndex, intermediateText) => {
                        // Check the case of the next char following the match to decide how to replace it
                        let i = matchIndex + match.length;
                        let nextChar = intermediateText[i];
                        if (nextChar === undefined) {
                            return " ";
                        } else if (/^[A-Z]$/.test(nextChar)) {
                            // Probably denotes a new sentence/paragraph
                            return "\n\n";
                        } else if (/^[a-z]$/.test(nextChar)) {
                            return " ";
                        }
                        // The first nextChar was a weird punctuation char, find the next non-whitespace char
                        do {
                            i++;
                            nextChar = intermediateText[i];
                            if (nextChar === undefined) {
                                return " ";
                            }
                        } while (/\s/.test(nextChar));
                        if (nextChar === nextChar.toUpperCase()) {
                            // Probably denotes a new sentence/paragraph
                            return "\n\n";
                        }
                        // Returning " " probably indicates a previous output's incompleteness
                        return " ";
                    })
                    // Remove all comfirmation requests and responses
                    .replace(/\s*\n*.*CONFIRM\s*DELETE.*\n*\s*/gi, confirmation => {
                        if (confirmation.includes("<<<")) {
                            return " ";
                        } else {
                            return "";
                        }
                    })
                    // Remove dumb memories from the context window
                    // (Latitude, if you're reading this, please give us memoryBank read/write access 😭)
                    .replace(/(Memories\s*:)\s*([\s\S]*?)\s*(Recent\s*Story\s*:|$)/i, (_, left, memories, right) => {
                        return (left + "\n" + (memories
                            .split("\n")
                            .filter(memory => {
                                const lowerMemory = memory.toLowerCase();
                                return !(
                                    (lowerMemory.includes("select") && lowerMemory.includes("continue"))
                                    || lowerMemory.includes(">>>") || lowerMemory.includes("<<<")
                                );
                            })
                            .join("\n")
                        ) + (function() {
                            if (right !== "") {
                                return "\n\n" + right;
                            } else {
                                return "";
                            }
                        })());
                    })
                    // Remove LSIv2 error messages
                    .replace(/(?:\s*>>>[\s\S]*?<<<\s*)+/g, " ")
                );
                if (!shouldProceed()) {
                    // Whenever Auto-Cards is inactive, remove auto card title headers from contextualized story card entries
                    text = (text
                        .replace(/\s*{\s*titles?\s*:[\s\S]*?}\s*/gi, "\n\n")
                        .replace(/World\s*Lore\s*:\s*/i, "World Lore:\n")
                    );
                    // Otherwise, implement a more complex version of this step within the (HOOK === "context") scope of AutoCards
                }
            }
            CODOMAIN.initialize(null);
        } else {
            // Synchronize with external Inner Self / Inner Entity if installed
            state.InnerSelf ??= {};
            state.InnerSelf.AC ??= {};
            state.InnerSelf.AC.forced = true;
            // AutoCards was (probably) called without arguments, return an external API to allow other script creators to programmatically govern the behavior of Auto-Cards from elsewhere within their own scripts
            CODOMAIN.initialize({API: O.f(Object.fromEntries(Object.entries({
                // Call these API functions like so: AutoCards().API.nameOfFunction(argumentsOfFunction)
                /*** POSIX and GNU-style option parser for AI Dungeon commands
                * @function
                * @param {string|Array} input String or pre-tokenized array
                * @param {Object} spec Declarative options specification
                * @returns {{ flags: Object, operands: Array<string>, target: string, errors: Array<string>, hasFlag: Function }}
                */
                getoptLong: function(input, spec) {
                    return getoptLong(input, spec);
                },
                /*** Tokenizes command line string respecting single/double/smart quotes
                * @function
                * @param {string} input Raw command line string
                * @returns {Array<{ text: string, isQuoted: boolean }>}
                */
                tokenizeCommandLine: function(input) {
                    return tokenizeCommandLine(input);
                },
                /*** Parses command-line tokens, POSIX/GNU flags, and title tokens
                * @function
                * @param {string} input Raw command-line string
                * @returns {{ flags: Object, title: string }}
                */
                parseCommandLine: function(input) {
                    return parseCommandLine(input);
                },
                /*** Parses an entity type flag from a command string or title (e.g. "Futaba -p" -> { title: "Futaba", entityType: "Person" })
                * @function
                * @param {string} input String containing title and optional -<type> flag
                * @returns {{ title: string, entityType: string|null, matchedAlias: string|null }}
                */
                parseTypeFlag: function(input) {
                    return parseTypeFlag(input);
                },
                /*** Isolates a single entity type branch from the JellyFish generation prompt
                * @function
                * @param {string} fullPrompt The multi-branch JellyFish prompt
                * @param {string} targetType The target entity type
                * @returns {string} The optimized single-branch prompt
                */
                getSingleTypePrompt: function(fullPrompt, targetType) {
                    return getSingleTypePrompt(fullPrompt, targetType);
                },
                /*** Supported entity type aliases
                * @type {Object}
                */
                TYPE_ALIAS_MAP: TYPE_ALIAS_MAP,
                /*** Postpones internal Auto-Cards events for a specified number of turns
                * 
                * @function
                * @param {number} turns A non-negative integer representing the number of turns to postpone events
                * @returns {Object} An object containing cooldown values affected by the postponement
                * @throws {Error} If turns is not a non-negative integer
                */
                postponeEvents: function(turns) {
                    if (Number.isInteger(turns) && (0 <= turns)) {
                        AC.chronometer.postpone = turns;
                    } else {
                        throw new Error(
                            "Invalid argument: \"" + turns + "\" -> AutoCards().API.postponeEvents() must be be called with a non-negative integer"
                        );
                    }
                    return {
                        postponeAllCooldown: turns,
                        addCardRealCooldown: AC.generation.cooldown,
                        addCardNextCooldown: AC.config.addCardCooldown
                    };
                },
                /*** Sets or clears the emergency halt flag to pause Auto-Cards operations
                * 
                * @function
                * @param {boolean} shouldHalt A boolean value indicating whether to engage (true) or disengage (false) emergency halt
                * @returns {boolean} The value that was set
                * @throws {Error} If called with a non-boolean argument
                */
                emergencyHalt: function(shouldHalt) {
                    if (typeof shouldHalt === "boolean") {
                        AC.signal.emergencyHalt = shouldHalt;
                    } else {
                        throw new Error(
                            "Invalid argument: \"" + shouldHalt + "\" -> AutoCards().API.emergencyHalt() must be called with a boolean true or false"
                        );
                    }
                    return shouldHalt;
                },
                /*** Enables or disables state.message assignments from Auto-Cards
                * 
                * @function
                * @param {boolean} shouldSuppress If true, suppresses all Auto-Cards messages; false enables them
                * @returns {Array} The current pending messages after setting suppression
                * @throws {Error} If shouldSuppress is not a boolean
                */
                suppressMessages: function(shouldSuppress) {
                    if (typeof shouldSuppress === "boolean") {
                        AC.message.suppress = shouldSuppress;
                    } else {
                        throw new Error(
                            "Invalid argument: \"" + shouldSuppress + "\" -> AutoCards().API.suppressMessages() must be called with a boolean true or false"
                        );
                    }
                    return AC.message.pending;
                },
                /*** Logs debug information to the "Debug Log" console card
                * 
                * @function
                * @param {...any} args Arguments to log for debugging purposes
                * @returns {any} The story card object reference
                */
                debugLog: function(...args) {
                    return Internal.debugLog(...args);
                },
                /*** Toggles Auto-Cards behavior or sets it directly
                * 
                * @function
                * @param {boolean|null|undefined} toggleType If undefined, toggles the current state. If boolean or null, sets the state accordingly
                * @returns {boolean|null|undefined} The state that was set or inferred
                * @throws {Error} If toggleType is not a boolean, null, or undefined
                */
                toggle: function(toggleType) {
                    if (toggleType === undefined) {
                        if (AC.signal.forceToggle !== null) {
                            AC.signal.forceToggle = !AC.signal.forceToggle;
                        } else if (AC.config.doAC) {
                            AC.signal.forceToggle = false;
                        } else {
                            AC.signal.forceToggle = true;
                        }
                    } else if ((toggleType === null) || (typeof toggleType === "boolean")) {
                        AC.signal.forceToggle = toggleType;
                    } else {
                        throw new Error(
                            "Invalid argument: \"" + toggleType + "\" -> AutoCards().API.toggle() must be called with either A) a boolean true or false, B) a null argument, or C) no arguments at all (undefined)"
                        );
                    }
                    return toggleType;
                },
                /*** Generates a new card using optional prompt details or a request object
                * 
                * @function
                * @param {Object|string} request A request object with card parameters or a string representing the title
                * @param {string} [extra1] Optional entryPromptDetails if using string mode
                * @param {string} [extra2] Optional entryStart if using string mode
                * @returns {boolean} Did the generation attempt succeed or fail
                * @throws {Error} If the request is not valid or missing a title
                */
                generateCard: function(request, extra1, extra2) {
                    // Function call guide:
                    // AutoCards().API.generateCard({
                    //     // All properties except 'title' are optional
                    //     type: "card type, defaults to 'class' for ease of filtering",
                    //     title: "card title",
                    //     keysStart: "preexisting card triggers",
                    //     entryStart: "preexisting card entry",
                    //     entryPrompt: "prompt the AI will use to complete this entry",
                    //     entryPromptDetails: "extra details to include with this card's prompt",
                    //     entryLimit: 600, // target character count for the generated entry
                    //     description: "card notes",
                    //     memoryStart: "preexisting card memory",
                    //     memoryUpdates: true, // card updates when new relevant memories are formed
                    //     memoryLimit: 3200, // max characters before the card memory is compressed
                    // });
                    if (typeof request === "string") {
                        const parsedFlag = parseTypeFlag(request);
                        request = {
                            title: parsedFlag.title,
                            ...(parsedFlag.entityType ? { entityType: parsedFlag.entityType, type: parsedFlag.entityType } : {})
                        };
                        if (typeof extra1 === "string") {
                            request.entryPromptDetails = extra1;
                            if (typeof extra2 === "string") {
                                request.entryStart = extra2;
                            }
                        }
                    } else if (!isTitleInObj(request)) {
                        throw new Error(
                            "Invalid argument: \"" + request + "\" -> AutoCards().API.generateCard() must be called with either 1, 2, or 3 strings OR a correctly formatted card generation object"
                        );
                    }
                    request.isManual = true;
                    O.f(request);
                    Internal.getUsedTitles(true);
                    return Internal.generateCard(request, ["", ""], true);
                },
                /*** Regenerates a card by title or object reference, optionally preserving or modifying its input info
                *
                * @function
                * @param {Object|string} request A card object reference or title string for the card to be regenerated
                * @param {boolean} [useOldInfo=true] If true, preserves old info in the new generation; false omits it
                * @param {string} [newInfo=""] Additional info to append to the generation prompt
                * @returns {boolean} True if regeneration succeeded; false otherwise
                * @throws {Error} If the request format is invalid, or if the second or third parameters are the wrong types
                */
                redoCard: function(request, useOldInfo = true, newInfo = "") {
                    if (typeof request === "string") {
                        const parsedFlag = parseTypeFlag(request);
                        request = {
                            title: parsedFlag.title,
                            ...(parsedFlag.entityType ? { entityType: parsedFlag.entityType, type: parsedFlag.entityType } : {})
                        };
                    } else if (!isTitleInObj(request)) {
                        throw new Error(
                            "Invalid argument: \"" + request + "\" -> AutoCards().API.redoCard() must be called with a string or correctly formatted card generation object"
                        );
                    }
                    if (typeof useOldInfo !== "boolean") {
                        throw new Error(
                            "Invalid argument: \"" + request + ", " + useOldInfo + "\" -> AutoCards().API.redoCard() requires a boolean as its second argument"
                        );
                    } else if (typeof newInfo !== "string") {
                        throw new Error(
                            "Invalid argument: \"" + request + ", " + useOldInfo + ", " + newInfo + "\" -> AutoCards().API.redoCard() requires a string for its third argument"
                        );
                    }
                    return Internal.redoCard(request, useOldInfo, newInfo);
                },
                /*** Flags or unflags a card as an auto-card, controlling its automatic generation behavior
                *
                * @function
                * @param {Object|string} targetCard The card object or title to mark/unmark as an auto-card
                * @param {boolean} [setOrUnset=true] If true, marks the card as an auto-card; false removes the flag
                * @returns {boolean} True if the operation succeeded; false if the card was invalid or already matched the target state
                * @throws {Error} If the arguments are invalid types
                */
                setCardAsAuto: function(targetCard, setOrUnset = true) {
                    if (isTitleInObj(targetCard)) {
                        targetCard = targetCard.title;
                    } else if (typeof targetCard !== "string") {
                        throw new Error(
                            "Invalid argument: \"" + targetCard + "\" -> AutoCards().API.setCardAsAuto() must be called with a string or card object"
                        );
                    }
                    if (typeof setOrUnset !== "boolean") {
                        throw new Error(
                            "Invalid argument: \"" + targetCard + ", " + setOrUnset + "\" -> AutoCards().API.setCardAsAuto() requires a boolean as its second argument"
                        );
                    }
                    const [card, isAuto] = getIntendedCard(targetCard);
                    if (card === null) {
                        return false;
                    }
                    if (setOrUnset) {
                        if (checkAuto()) {
                            return false;
                        }
                        card.description = "{title:}";
                        Internal.getUsedTitles(true);
                        return Internal.SCContainerUnwrap(card.entry).startsWith("{title: ");
                    } else if (!checkAuto()) {
                        return false;
                    }
                    card.entry = removeAutoProps(card.entry);
                    card.description = removeAutoProps(card.description.replace((
                        /\s*Auto(?:-|\s*)Cards\s*will\s*contextualize\s*these\s*memories\s*:\s*/gi
                    ), ""));
                    function checkAuto() {
                        return (isAuto || /{updates: (?:true|false), limit: \d+}/.test(card.description));
                    }
                    return true;
                },
                /*** Appends a memory to a story card's memory bank
                *
                * @function
                * @param {Object|string} targetCard A card object reference or title string
                * @param {string} newMemory The memory text to add
                * @returns {boolean} True if the memory was added; false if it was empty, already present, or the card was not found
                * @throws {Error} If the inputs are not a string or valid card object reference
                */
                addCardMemory: function(targetCard, newMemory) {
                    if (isTitleInObj(targetCard)) {
                        targetCard = targetCard.title;
                    } else if (typeof targetCard !== "string") {
                        throw new Error(
                            "Invalid argument: \"" + targetCard + "\" -> AutoCards().API.addCardMemory() must be called with a string or card object"
                        );
                    }
                    if (typeof newMemory !== "string") {
                        throw new Error(
                            "Invalid argument: \"" + targetCard + ", " + newMemory + "\" -> AutoCards().API.addCardMemory() requires a string for its second argument"
                        );
                    }
                    newMemory = newMemory.trim().replace(/\s+/g, " ").replace(/^-+\s*/, "");
                    if (newMemory === "") {
                        return false;
                    }
                    const [card, isAuto, titleKey] = getIntendedCard(targetCard);
                    if (
                        (card === null)
                        || ((AC.config.playerCardMode || "readonly") === "readonly" && isProtectedPlayerTitle(card.title || targetCard))
                        || card.description.replace(/\s+/g, " ").toLowerCase().includes(newMemory.toLowerCase())
                    ) {
                        return false;
                    } else if (card.description !== "") {
                        card.description += "\n";
                    }
                    card.description += "- " + newMemory;
                    if (titleKey in AC.database.memories.associations) {
                        AC.database.memories.associations[titleKey][1] = (StringsHashed
                            .deserialize(AC.database.memories.associations[titleKey][1], 65536)
                            .remove(newMemory)
                            .add(newMemory)
                            .latest(3500)
                            .serialize()
                        );
                    } else if (isAuto) {
                        AC.database.memories.associations[titleKey] = [999, (new StringsHashed(65536)
                            .add(newMemory)
                            .serialize()
                        )];
                    }
                    return true;
                },
                /*** Removes all previously generated auto-cards and resets various states
                *
                * @function
                * @returns {number} The number of cards that were removed
                */
                eraseAllAutoCards: function() {
                    return Internal.eraseAllAutoCards();
                },
                /*** Retrieves an array of titles currently used by the adventure's story cards
                *
                * @function
                * @returns {Array<string>} An array of strings representing used titles
                */
                getUsedTitles: function() {
                    return Internal.getUsedTitles(true);
                },
                /*** Retrieves an array of banned titles
                *
                * @function
                * @returns {Array<string>} An array of banned title strings
                */
                getBannedTitles: function() {
                    return Internal.getBannedTitles();
                },
                /*** Sets the banned titles array, replacing any previously banned titles
                *
                * @function
                * @param {string|Array<string>} titles A comma-separated string or array of strings representing titles to ban
                * @returns {Object} An object containing oldBans and newBans arrays
                * @throws {Error} If the input is neither a string nor an array of strings
                */
                setBannedTitles: function(titles) {
                    const codomain = {oldBans: AC.database.titles.banned};
                    if (Array.isArray(titles) && titles.every(title => (typeof title === "string"))) {
                        assignBannedTitles(titles);
                    } else if (typeof titles === "string") {
                        if (titles.includes(",")) {
                            assignBannedTitles(titles.split(","));
                        } else {
                            assignBannedTitles([titles]);
                        }
                    } else {
                        throw new Error(
                            "Invalid argument: \"" + titles + "\" -> AutoCards().API.setBannedTitles() must be called with either a string or an array of strings"
                        );
                    }
                    codomain.newBans = AC.database.titles.banned;
                    function assignBannedTitles(titles) {
                        Internal.setBannedTitles(uniqueTitlesArray(titles), false);
                        AC.signal.overrideBans = 3;
                        return;
                    }
                    return codomain;
                },
                /*** Creates a new story card with the specified parameters
                *
                * @function
                * @param {string|Object} title Card title string or full card template object containing all fields
                * @param {string} [entry] The entry text for the card
                * @param {string} [type] The card type (e.g., "character", "location")
                * @param {string} [keys] The keys (triggers) for the card
                * @param {string} [description] The notes or memory bank of the card
                * @param {number} [insertionIndex] Optional index to insert the card at a specific position within storyCards
                * @returns {Object|null} The created card object reference, or null if creation failed
                */
                buildCard: function(title, entry, type, keys, description, insertionIndex) {
                    if (isTitleInObj(title)) {
                        type = title.type ?? type;
                        keys = title.keys ?? keys;
                        entry = title.entry ?? entry;
                        description = title.description ?? description;
                        title = title.title;
                    }
                    title = cast(title);
                    const card = constructCard(O.f({
                        type: cast(type, AC.config.defaultCardType),
                        title,
                        keys: cast(keys, buildKeys("", title)),
                        entry: Internal.SCContainerWrap(cast(entry)),
                        description: cast(description)
                    }), boundInteger(0, insertionIndex, storyCards.length, newCardIndex()));
                    if (notEmptyObj(card)) {
                        return card;
                    }
                    function cast(value, fallback = "") {
                        if (typeof value === "string") {
                            return value;
                        } else {
                            return fallback;
                        }
                    }
                    return null;
                },
                /*** Finds and returns story cards satisfying a user-defined condition
                *
                * @function
                * @param {Function} predicate A function which takes a card and returns true if it matches
                * @param {boolean} [getAll=false] If true, returns all matching cards; otherwise returns the first match
                * @returns {Object|Array<Object>|null} A single card object reference, an array of cards, or null if no match is found
                * @throws {Error} If the predicate is not a function or getAll is not a boolean
                */
                getCard: function(predicate, getAll = false) {
                    if (typeof predicate !== "function") {
                        throw new Error(
                            "Invalid argument: \"" + predicate + "\" -> AutoCards().API.getCard() must be called with a function"
                        );
                    } else if (typeof getAll !== "boolean") {
                        throw new Error(
                            "Invalid argument: \"" + predicate + ", " + getAll + "\" -> AutoCards().API.getCard() requires a boolean as its second argument"
                        );
                    }
                    return Internal.getCard(predicate, getAll);
                },
                /*** Removes story cards based on a user-defined condition or by direct reference
                *
                * @function
                * @param {Function|Object} predicate A predicate function or a card object reference
                * @param {boolean} [eraseAll=false] If true, removes all matching cards; otherwise removes the first match
                * @returns {boolean|number} True if a single card was removed, false if none matched, or the number of cards erased
                * @throws {Error} If the inputs are not a valid predicate function, card object, or boolean
                */
                eraseCard: function(predicate, eraseAll = false) {
                    if (isTitleInObj(predicate) && storyCards.includes(predicate)) {
                        return eraseCard(predicate);
                    } else if (typeof predicate !== "function") {
                        throw new Error(
                            "Invalid argument: \"" + predicate + "\" -> AutoCards().API.eraseCard() must be called with a function or card object"
                        );
                    } else if (typeof eraseAll !== "boolean") {
                        throw new Error(
                            "Invalid argument: \"" + predicate + ", " + eraseAll + "\" -> AutoCards().API.eraseCard() requires a boolean as its second argument"
                        );
                    } else if (eraseAll) {
                        // Erase all cards which satisfy the given condition
                        let cardsErased = 0;
                        for (const [index, card] of storyCards.entries()) {
                            if (predicate(card)) {
                                removeStoryCard(index);
                                cardsErased++;
                            }
                        }
                        return cardsErased;
                    }
                    // Erase the first card which satisfies the given condition
                    for (const [index, card] of storyCards.entries()) {
                        if (predicate(card)) {
                            removeStoryCard(index);
                            return true;
                        }
                    }
                    return false;
                }
            }).map(([key, fn]) => [key, function(...args) {
                const result = fn.apply(this, args);
                if (data) {
                    data.description = JSON.stringify(AC);
                }
                return result;
            }])))});
            function isTitleInObj(obj) {
                return (
                    (typeof obj === "object")
                    && (obj !== null)
                    && ("title" in obj)
                    && (typeof obj.title === "string")
                );
            }
        }
    } else if (AC.signal.emergencyHalt) {
        switch(HOOK) {
        case "context": {
            // AutoCards was called within the context modifier
            advanceChronometer();
            deactivateOCTaskCard();
            if ((AC.config.operatingMode === "entity") && (AC.config.ECContextHeader)) {
                TEXT = TEXT.replace(/^World Lore:$/m, AC.config.ECContextHeader);
            }
            break; }
        case "output": {
            // AutoCards was called within the output modifier
            concludeEmergency();
            const previousAction = readPastAction(0);
            if (isDoSayStory(previousAction.type) && /escape\s*emergency\s*halt/i.test(previousAction.text)) {
                AC.signal.emergencyHalt = false;
            }
            break; }
        }
        CODOMAIN.initialize(TEXT);
    } else {
        // Auto-Cards main lifecycle dispatcher
        // "text" represents the original text which was present before any scripts were executed
        // "TEXT" represents the script-modified version of "text" which AutoCards was called with
        // This dual scheme exists to ensure Auto-Cards is safely compatible with other scripts
        switch(HOOK) {
        case "input": {
            if (typeof state === "object" && state) {
                delete state._aid_foreign_slash;
            }
            // AutoCards was called within the input modifier
            const ecCmdRx = new RegExp(`\\/\\s*(?:${buildEcTriggerPattern()})(?=\\s|[.?!:;]|$)`, "i");
            const cmdText = ecCmdRx.test(TEXT) ? TEXT : text;
            if (AC.config.doAC && (AC.config.deleteAllAutoCards === false) && /CONFIRM\s*DELETE/i.test(TEXT)) {
                CODOMAIN.initialize("CONFIRM DELETE -> Success!");
            } else if (ecCmdRx.test(cmdText)) {
                CODOMAIN.initialize(doPlayerCommands(cmdText));
            } else {
                const rawSlashProbe = ((typeof TEXT === "string" && TEXT) ? TEXT : (typeof text === "string" ? text : "")).trim()
                    .replace(/^>\s*(?:You\s+(?:say,?\s*["“]?)?)?/i, "")
                    .replace(/["”.!?\s]+$/, "");
                if (/^\/[a-z]/i.test(rawSlashProbe) && !ecCmdRx.test(rawSlashProbe)) {
                    if (typeof state === "object" && state) {
                        state._aid_foreign_slash = true;
                    }
                }
                if (AC.config.doAC && TEXT.startsWith(" ") && readPastAction(0).text.endsWith("\n")) {
                    // Just a simple little formatting bugfix for regular AID story actions
                    CODOMAIN.initialize(getPrecedingNewlines() + TEXT.replace(/^\s+/, ""));
                } else {
                    CODOMAIN.initialize(TEXT);
                }
            }
            break; }
        case "context": {
            // AutoCards was called within the context modifier
            advanceChronometer();
            const wasDoAC = Boolean(AC.config.doAC);
            const wasJustForceEnabledZeroPct = (!wasDoAC && AC.signal.forceToggle === true && typeof AC.signal.outputReplacement === "string" && AC.signal.outputReplacement.includes("(0%)"));
            // Get or construct persistent SysConfig cards ("Auto-Cards [ON|OFF]" & "Entity Cards [ON|OFF]")
            const configureCardTemplate = getConfigureCardTemplate();
            const legacyEnableTemplate = O.f({
                type: SYS_CONFIG_TYPE,
                title: "Edit to enable \nAuto-Cards",
                keys: getControlVariants().enable.keys,
            });
            const preUserCfgCard = storyCards.find(c => c && typeof c === "object"
                && c.type === SYS_CONFIG_TYPE
                && /^Auto-Cards\s*\[(?:ON|OFF)\]\s*$/i.test(String(c.title || "").trim()));
            const preUserCfgTitle = preUserCfgCard ? String(preUserCfgCard.title || "").trim() : "";
            const configureCard = getSingletonCard(true, configureCardTemplate, legacyEnableTemplate);
            banTitle("Auto-Cards");
            banTitle("Entity Cards");
            pinAndSortCards(configureCard);
            processECConfigureCard();
            const bansOverwritten = (0 < AC.signal.overrideBans);
            if ((configureCard.description !== configureCardTemplate.description) || bansOverwritten) {
                const descConfigPatterns = (getConfigureCardDescription()
                    .split(Words.delimiter)
                    .slice(1)
                    .map(descPattern => (descPattern
                        .slice(0, descPattern.indexOf(":"))
                        .trim()
                        .replace(/\s+/g, "\\s*")
                    ))
                    .map(descPattern => (new RegExp("^\\s*" + descPattern + "\\s*:", "i")))
                );
                const descConfigs = configureCard.description.split(Words.delimiter).slice(1);
                const isEntity = (AC.config.operatingMode === "entity");
                if (
                    (descConfigs.length === descConfigPatterns.length)
                    && descConfigs.every((descConfig, index) => descConfigPatterns[index].test(descConfig))
                ) {
                    // All description config headers must be present and well-formed
                    if (!isEntity) {
                        let cfg = extractDescSetting(0);
                        if (AC.config.generationPrompt !== cfg) {
                            notify("Changes to your card generation prompt were successfully saved");
                            AC.config.generationPrompt = cfg;
                            //logEvent(cfg);
                        }
                    }
                    const compIdx = isEntity ? 0 : 1;
                    const bansIdx = isEntity ? 1 : 2;

                    let compCfg = extractDescSetting(compIdx);
                    if (AC.config.compressionPrompt !== compCfg) {
                        notify("Changes to your card memory compression prompt were successfully saved");
                        AC.config.compressionPrompt = compCfg;
                        //logEvent(cfg);
                    }
                    if (bansOverwritten) {
                        overrideBans();
                    } else if ((0 < AC.database.titles.pendingBans.length) || (0 < AC.database.titles.pendingUnbans.length)) {
                        const pendingBans = AC.database.titles.pendingBans.map(pair => pair[0]);
                        const pendingRewrites = new Set(
                            lowArr([...pendingBans, ...AC.database.titles.pendingUnbans.map(pair => pair[0])])
                        );
                        Internal.setBannedTitles([...pendingBans, ...extractDescSetting(bansIdx)
                            .split(",")
                            .filter(newBan => !pendingRewrites.has(newBan.toLowerCase().replace(/\s+/, " ").trim()))
                        ], true);
                    } else {
                        Internal.setBannedTitles(extractDescSetting(bansIdx).split(","), true);
                    }
                    function extractDescSetting(index) {
                        return descConfigs[index].replace(descConfigPatterns[index], "").trim();
                    }
                } else if (bansOverwritten) {
                    overrideBans();
                }
                configureCard.description = getConfigureCardDescription();
                function overrideBans() {
                    Internal.setBannedTitles(AC.database.titles.pendingBans.map(pair => pair[0]), true);
                    AC.signal.overrideBans = 0;
                    return;
                }
            }
            const rawCfgTitleNow = preUserCfgTitle || String(configureCard.title || "").trim();
            const cfgTitleWantsOff = /\[\s*off\s*\]\s*$/i.test(rawCfgTitleNow);
            const cfgTitleWantsOn = /\[\s*on\s*\]\s*$/i.test(rawCfgTitleNow);
            if (configureCard.entry === configureCardTemplate.entry && AC.signal.forceToggle === null) {
                if (cfgTitleWantsOff && AC.config.doAC === true) {
                    AC.config.doAC = false;
                    deactivateOCTaskCard();
                    resetCompressionProperties();
                    notify("Disabled! Auto-Cards is now [OFF] (card preserved)");
                } else if (cfgTitleWantsOn && AC.config.doAC === false) {
                    AC.config.doAC = true;
                    notify("Enabled! Auto-Cards is now [ON]");
                }
            }
            if (configureCard.entry !== configureCardTemplate.entry) {
                const oldConfig = {};
                const settings = O.f((function() {
                    const userSettings = extractSettings(configureCard.entry);
                    if (userSettings.resetallconfigsettingsandprompts !== true) {
                        return userSettings;
                    }
                    // Reset all config settings and display state change notifications only when appropriate
                    Object.assign(oldConfig, AC.config);
                    Object.assign(AC.config, getDefaultConfig());
                    AC.config.deleteAllAutoCards = oldConfig.deleteAllAutoCards;
                    AC.config.defaultCardType = oldConfig.defaultCardType;
                    AC.database.titles.banned = getDefaultConfigBans();
                    configureCard.description = getConfigureCardDescription();
                    configureCard.entry = getConfigureCardEntry();
                    const defaultSettings = extractSettings(configureCard.entry);
                    if ((DEFAULT_DO_AC === false) || (userSettings.disableautocards === true) || (userSettings.enableautocards === false)) {
                        defaultSettings.enableautocards = false;
                    }
                    notify("Restoring all settings and prompts to their default values");
                    return defaultSettings;
                })());
                O.f(oldConfig);
                if (typeof settings.enableautocards === "boolean" && (AC.signal.forceToggle === null)) {
                    if (cfgTitleWantsOff && AC.config.doAC === true && settings.enableautocards === true) {
                        AC.config.doAC = false;
                        deactivateOCTaskCard();
                        resetCompressionProperties();
                        notify("Disabled! Auto-Cards is now [OFF] (card preserved)");
                    } else if (cfgTitleWantsOn && AC.config.doAC === false && settings.enableautocards === false) {
                        AC.config.doAC = true;
                        notify("Enabled! Auto-Cards is now [ON]");
                    } else if (settings.enableautocards !== AC.config.doAC) {
                        AC.config.doAC = settings.enableautocards;
                        if (!AC.config.doAC) {
                            deactivateOCTaskCard();
                            resetCompressionProperties();
                        }
                        notify(AC.config.doAC
                            ? "Enabled! Auto-Cards is now [ON]"
                            : "Disabled! Auto-Cards is now [OFF] (card preserved)");
                    }
                } else if ((settings.disableautocards === true) && (AC.signal.forceToggle !== true) && AC.config.doAC) {
                    AC.config.doAC = false;
                    deactivateOCTaskCard();
                    resetCompressionProperties();
                    notify("Disabled! Auto-Cards is now [OFF] (card preserved)");
                }
                if (typeof settings.cardcreationtrigger === "string") {
                    const reqTrig = settings.cardcreationtrigger.toLowerCase().trim();
                    if ((reqTrig === "auto" || reqTrig === "manual") && (reqTrig !== AC.config.cardCreationTrigger)) {
                        AC.config.cardCreationTrigger = reqTrig;
                        notify(reqTrig === "manual"
                            ? "Card creation trigger set to: manual (use /ec --scan and /ec --next)"
                            : "Card creation trigger set to: auto");
                    }
                }
                if (typeof settings.cardvaluelanguage === "string") {
                    const rawCl = settings.cardvaluelanguage.toLowerCase().trim();
                    const reqCl = (rawCl === "en" || rawCl === "english") ? "english" : (rawCl === "auto" ? "auto" : "");
                    if (reqCl && reqCl !== AC.config.cardValueLanguage) {
                        AC.config.cardValueLanguage = reqCl;
                        notify("Card value language set to: " + reqCl);
                    }
                }
                if (typeof settings.playercardmode === "string") {
                    const reqPcm = settings.playercardmode.toLowerCase().trim();
                    if ((reqPcm === "readonly" || reqPcm === "memories-only" || reqPcm === "full") && (reqPcm !== AC.config.playerCardMode)) {
                        AC.config.playerCardMode = reqPcm;
                        notify("Player card mode set to: " + reqPcm);
                    }
                }
                if ((settings.deleteallautomaticstorycards === true) && (AC.config.deleteAllAutoCards === null)) {
                    AC.config.deleteAllAutoCards = true;
                } else if (settings.showdetailedguide === true) {
                    AC.signal.outputReplacement = Words.guide;
                }
                let cfg;
                if (parseConfig("pinthisconfigcardnearthetop", "boolean", "pinConfigureCard")) {
                    if (cfg) {
                        pinAndSortCards(configureCard);
                        notify("The settings config card will now be pinned near the top of your story cards list");
                    } else {
                        const index = storyCards.indexOf(configureCard);
                        if (index !== -1) {
                            storyCards.splice(index, 1);
                            storyCards.push(configureCard);
                        }
                        notify("The settings config card will no longer be pinned near the top of your story cards list");
                    }
                }
                if (parseConfig("minimumturnscooldownfornewcards", "number", "addCardCooldown")) {
                    const oldCooldown = AC.config.addCardCooldown;
                    AC.config.addCardCooldown = validateCooldown(cfg);
                    if (!isPendingGeneration() && !isAwaitingGeneration() && (0 < AC.generation.cooldown)) {
                        const quarterCooldown = validateCooldown(underQuarterInteger(AC.config.addCardCooldown));
                        if ((AC.config.addCardCooldown < oldCooldown) && (quarterCooldown < AC.generation.cooldown)) {
                            // Reduce the next generation's cooldown counter by a factor of 4
                            // But only if the new cooldown config is lower than it was before
                            // And also only if quarter cooldown is less than the current next gen cooldown
                            // (Just a random little user experience improvement)
                            AC.generation.cooldown = quarterCooldown;
                        } else if (oldCooldown < AC.config.addCardCooldown) {
                            if (oldCooldown === AC.generation.cooldown) {
                                AC.generation.cooldown = AC.config.addCardCooldown;
                            } else {
                                AC.generation.cooldown = validateCooldown(boundInteger(
                                    0,
                                    AC.generation.cooldown + quarterCooldown,
                                    AC.config.addCardCooldown
                                ));
                            }
                        }
                    }
                    switch(AC.config.addCardCooldown) {
                    case 9999: {
                        notify(
                            "You have disabled automatic card generation. To re-enable, simply set your cooldown config to any number lower than 9999. Or use the \"/ac\" in-game command to manually direct the card generation process"
                        );
                        break; }
                    case 1: {
                        notify(
                            "A new card will be generated during alternating game turns, but only if your story contains available titles"
                        );
                        break; }
                    case 0: {
                        notify(
                            "New cards will be immediately generated whenever valid titles exist within your recent story"
                        );
                        break; }
                    default: {
                        notify(
                            "A new card will be generated once every " + AC.config.addCardCooldown + " turns, but only if your story contains available titles"
                        );
                        break; }
                    }
                }
                const modeChanged = parseConfig("operatingmode", "string", "operatingMode");
                if (modeChanged) {
                    const isNowEntity = !cfg.toLowerCase().includes("classic");
                    applyModeSwitch(isNowEntity ? "entity" : "classic");
                }
                if (parseConfig("entitycardscontextheader", "string", "ECContextHeader")) {
                    notify("Entity Cards context header has been set to: \"" + cfg + "\"");
                }
                if (parseConfig("autotypestorycards", "boolean", "autoTypeCards")) {
                    notify("Auto-typing story cards has been set to: \"" + cfg + "\"");
                }
                if (parseConfig("newcardsuseabulletedlistformat", "boolean", "bulletedListMode")) {
                    if (cfg) {
                        notify("New card entries will be generated using a bulleted list format");
                    } else {
                        notify("New card entries will be generated using a pure prose format");
                    }
                }
                if (parseConfig("rawaipromptmode", "boolean", "rawAIPromptMode")) {
                    if (cfg) {
                        notify("AI card prompts will be sent unformatted");
                    } else {
                        notify("AI card prompts will be sent formatted");
                    }
                }
                if (parseConfig("rawairesponsemode", "boolean", "rawAIResponseMode")) {
                    if (cfg) {
                        notify("AI card responses will be returned unformatted");
                    } else {
                        notify("AI card responses will be returned formatted");
                    }
                }
                if (parseConfig("maximumentrylengthfornewcards", "number", "defaultEntryLimit")) {
                    if (!modeChanged || (notEmptyObj(oldConfig) && (oldConfig.defaultEntryLimit !== cfg))) {
                        AC.config.defaultEntryLimit = validateEntryLimit(cfg);
                        notify(
                            "New card entries will be limited to " + AC.config.defaultEntryLimit + " characters of generated text"
                        );
                    }
                }
                if (parseConfig("newcardsperformmemoryupdates", "boolean", "defaultCardsDoMemoryUpdates")) {
                    if (cfg) {
                        notify("Newly constructed cards will begin with memory updates enabled by default");
                    } else {
                        notify("Newly constructed cards will begin with memory updates disabled by default");
                    }
                }
                if (parseConfig("cardmemorybankpreferredlength", "number", "defaultMemoryLimit")) {
                    AC.config.defaultMemoryLimit = validateMemoryLimit(cfg);
                    notify(
                        "Newly constructed cards will begin with their memory bank length preference set to " + AC.config.defaultMemoryLimit + " characters of text"
                    );
                }
                if (parseConfig("memorysummarycompressionratio", "number", "memoryCompressionRatio")) {
                    AC.config.memoryCompressionRatio = validateMemCompRatio(cfg);
                    notify(
                        "Freshly summarized card memory banks will be approximately " + (AC.config.memoryCompressionRatio / 10) + "x shorter than their originals"
                    );
                }
                if (parseConfig("excludeallcapsfromtitledetection", "boolean", "ignoreAllCapsTitles")) {
                    if (cfg) {
                        notify("All-caps text will be ignored during title detection to help prevent bad cards");
                    } else {
                        notify("All-caps text may be considered during title detection processes");
                    }
                }
                if (parseConfig("alsodetecttitlesfromplayerinputs", "boolean", "readFromInputs")) {
                    if (cfg) {
                        notify("Titles may be detected from player Do/Say/Story action inputs");
                    } else {
                        notify("Title detection will skip player Do/Say/Story action inputs for grammatical leniency");
                    }
                }
                if (parseConfig("minimumturnsagefortitledetection", "number", "minimumLookBackDistance")) {
                    AC.config.minimumLookBackDistance = validateMinLookBackDist(cfg);
                    notify(
                        "Titles and names mentioned in your story may become eligible for future card generation attempts once they are at least " + AC.config.minimumLookBackDistance + " actions old"
                    );
                }
                if (parseConfig("manualcommandsbypasstitlefilters", "boolean", "manualBypassTitleFilters")) {
                    if (cfg) {
                        notify("Manual /ec and /ac commands may now generate cards for common entities and custom-banned titles");
                    } else {
                        notify("Manual commands will enforce strict title filters and rejections");
                    }
                }
                if (parseConfig("filtercommonentitiesfromautodetection", "boolean", "filterCommonEntities")) {
                    bans.clear();
                    if (cfg) {
                        notify("Common entities and real-world places will be filtered from background auto-generation");
                    } else {
                        notify("Common entities and real-world places may now be automatically detected during gameplay");
                    }
                }
                if (parseConfig("skipplotessentialsentities", "boolean", "skipPlotEssentialsEntities")) {
                    peNamesSet = null;
                    memoized.clear();
                    notify("Skip Plot Essentials entities: \"" + cfg + "\"");
                }
                if (parseConfig("ignoreoocblocksintitlescan", "boolean", "ignoreOocBlocks")) {
                    notify("Ignore OOC blocks in title scan: \"" + cfg + "\"");
                }
                if (parseConfig("filterpossessiveplacesfromautodetection", "boolean", "filterPossessivePlaces")) {
                    notify("Possessive place/establishment filtering: \"" + cfg + "\"");
                }
                if (parseConfig("rewindautocardsontimeloop", "boolean", "rewindOnTimeLoop")) {
                    notify("Time loop card rewind: \"" + cfg + "\"");
                }
                if (parseConfig("piggybackcardgenerationonstoryturns", "boolean", "piggybackMode")) {
                    notify("Piggyback card generation mode: \"" + cfg + "\"");
                }
                if (parseConfig("containerizeforeignloreincontext", "boolean", "containerizeForeignContext")) {
                    notify("Foreign lore context containerization: \"" + cfg + "\"");
                }
                if (parseConfig("trimcardphrasefrag", "boolean", "trimPhraseFragCards")) { 
                    notify("Trimming story card phrase frag: \"" + cfg + "\"");
                }
                if (parseConfig("trimcardquotefrag", "boolean", "trimDelimiterFragCards")) { 
                    notify("Trimming story card quote frag: \"" + cfg + "\"");
                }
                if (parseConfig("stripcardasterisks", "boolean", "stripAsterisksCards")) { 
                    notify("Stripping card asterisks: \"" + cfg + "\"");
                }
                if (parseConfig("prettifycardemdashes", "boolean", "prettifyEmDashesCards")) { 
                    notify("Prettifying card em dashes: \"" + cfg + "\"");
                }

                if (parseConfig("trimstoryphrasefrag", "boolean", "trimPhraseFragStory")) { 
                    notify("Trimming story sentence frags: \"" + cfg + "\"");
                }
                if (parseConfig("trimstoryquotefrag", "boolean", "trimDelimiterFragStory")) { 
                    notify("Trimming story quote frag: \"" + cfg + "\"");
                }
                if (parseConfig("stripstoryasterisks", "boolean", "stripAsterisksStory")) { 
                    notify("Stripping story asterisks: \"" + cfg + "\"");
                }
                if (parseConfig("prettifystoryemdashes", "boolean", "prettifyEmDashesStory")) { 
                    notify("Prettifying story em dashes: \"" + cfg + "\"");
                }
                if (parseConfig("normalizestorywhitespace", "boolean", "normalizeWhitespaceStory")) { 
                    notify("Normalizing story whitespace: \"" + cfg + "\"");
                }

                if (parseConfig("usecustomstorycardcontainer", "boolean", "SCContainerize")) { 
                    notify("Using custom story card container: \"" + cfg + "\"");
                }
                if (parseConfig("customcontaineropenstring", "string", "SCContainerOpen")) { 
                    notify("The custom container opening string has been set to: \"" + cfg + "\"");
                }
                if (parseConfig("customcontainerclosingstring", "string", "SCContainerClose")) { 
                    notify("The custom container closing string has been set to: \"" + cfg + "\"");
                }
                if (parseConfig("customcontaineraibeginsentinel", "string", "SCContainerAIBeginSentinel")) { 
                    notify("The custom container AI begin sentinel: \"" + cfg + "\"");
                }
                if (parseConfig("customcontaineraiendsentinel", "string", "SCContainerAIEndSentinel")) { 
                    notify("The custom container AI end sentinel: \"" + cfg + "\"");
                }
                if (parseConfig("logdebugdatainaseparatecard" , "boolean", "showDebugData")) {
                    if (data === null) {
                        if (cfg) {
                            notify("State may now be viewed within the \"Debug Data\" story card");
                        } else {
                            notify("The \"Debug Data\" story card has been removed");
                        }
                    } else if (cfg) {
                        notify("Debug data will be shared with the \"Critical Data\" story card to conserve memory");
                    } else {
                        notify("Debug mode has been disabled");
                    }
                }
                if (parseConfig("lograwaientrydata" , "boolean", "showDebugDataSCRawAIEntry")) {
                    notify("Logging raw ai entry data has been set to: \"" + cfg + "\"");
                }
                if (parseConfig("lograwaimemorydata" , "boolean", "showDebugDataSCRawAIMemory")) {
                    notify("Logging raw ai memory data has been set to: \"" + cfg + "\"");
                }

                configureCard.entry = getConfigureCardEntry();

                function parseConfig(settingsKey, expectedType, configKey) {
                    cfg = findSettingValue(settingsKey);
                    if (checkConfig(expectedType)) { // Use expectedType for type check
                        AC.config[configKey] = cfg;
                        return true;
                    }
                    return false; // Return false if type doesn't match or config unchanged

                    function findSettingValue(key) {
                        if (settings[key] !== undefined) return settings[key];
                        const baseKey = key.replace(/^ec/, "").replace(/^use/, "");
                        const candidates = [
                            key,
                            "ec" + key,
                            "ec" + baseKey,
                            baseKey,
                            "use" + baseKey,
                            "ecuse" + baseKey
                        ];
                        for (const candidate of candidates) {
                            if (settings[candidate] !== undefined) return settings[candidate];
                        }
                        if (baseKey.includes("contextheader")) {
                            for (const k in settings) {
                                if (k.includes("contextheader")) return settings[k];
                            }
                        }
                        if (baseKey.includes("containerclos")) {
                            for (const k in settings) {
                                if (k.includes("containerclos")) return settings[k];
                            }
                        }
                        if (baseKey.includes("containeropen")) {
                            for (const k in settings) {
                                if (k.includes("containeropen")) return settings[k];
                            }
                        }
                        if (baseKey.includes("beginsentinel")) {
                            for (const k in settings) {
                                if (k.includes("beginsentinel")) return settings[k];
                            }
                        }
                        if (baseKey.includes("endsentinel")) {
                            for (const k in settings) {
                                if (k.includes("endsentinel")) return settings[k];
                            }
                        }
                        if (baseKey.includes("storycardcontainer") || baseKey.includes("customstorycardcontainer")) {
                            for (const k in settings) {
                                if (k.includes("storycardcontainer")) return settings[k];
                            }
                        }
                        if (baseKey.includes("pret")) {
                            for (const k in settings) {
                                if (k.replace(/tt/g, "t") === baseKey.replace(/tt/g, "t") ||
                                    ("ec" + k).replace(/tt/g, "t") === ("ec" + baseKey).replace(/tt/g, "t")) {
                                    return settings[k];
                                }
                            }
                        }
                        for (const k in settings) {
                            const cleanK = k.replace(/^ec/, "").replace(/s$/, "");
                            const cleanTarget = baseKey.replace(/s$/, "");
                            if (cleanK === cleanTarget) {
                                return settings[k];
                            }
                        }
                        return undefined;
                    }

                    function checkConfig(type) {
                        return ((typeof cfg === type) && (
                            (notEmptyObj(oldConfig) && (oldConfig[configKey] !== cfg))
                            || (AC.config[configKey] !== cfg)
                        ));
                    }
                }

            }
            if (AC.signal.forceToggle === true && !AC.config.doAC) {
                AC.config.doAC = true;
                notify("Enabled! Auto-Cards is now [ON]");
            } else if (AC.signal.forceToggle === false && AC.config.doAC) {
                AC.config.doAC = false;
                deactivateOCTaskCard();
                resetCompressionProperties();
                notify("Disabled! Auto-Cards is now [OFF] (card preserved)");
            }
            AC.signal.forceToggle = null;
            AC.signal.swapControlCards = false;
            configureCard.type = SYS_CONFIG_TYPE;
            configureCard.title = getControlVariants().configure.title;
            configureCard.entry = getConfigureCardEntry();
            configureCard.description = getConfigureCardDescription();
            {
                const ecTplNow = getECConfigureCardTemplate();
                const ecCardNow = getSingletonCard(true, ecTplNow);
                if (ecCardNow) {
                    ecCardNow.type = SYS_CONFIG_TYPE;
                    ecCardNow.title = ecTplNow.title;
                }
            }
            if (!AC.config.doAC || wasJustForceEnabledZeroPct) {
                let context = TEXT;
                if (isAwaitingGeneration() || isPendingGeneration() || isPendingCompression() || (AC.signal.outputReplacement !== "" && !(typeof state === "object" && state && state._aid_system_command))) {
                    if (cscp && typeof cscp.claimTask === "function") {
                        try { cscp.claimTask("card-generation", { slotUid, moduleName: "entity-cards", priority: 20 }); } catch (_) {}
                    }
                    context = context.replace(/<SYSTEM>\s*(?:#\s*OPERATING ENVIRONMENT|##\s*1\)\s*THOUGHT-WRITING FORMAT)[\s\S]*?<\/SYSTEM>\s*/gi, "");
                    deactivateInnerEntityThoughtCard();
                    markOCTaskCardActiveNonOC(AC.generation.pending[0]?.title || AC.generation.workpiece?.title || "card");
                } else {
                    deactivateOCTaskCard();
                    if (typeof state === "object" && state && state.InnerSelf && state.InnerSelf.AC) {
                        state.InnerSelf.AC.event = false;
                    }
                }
                if ((AC.config.operatingMode === "entity") && (AC.config.ECContextHeader)) {
                    context = context.replace(/^World Lore:$/m, AC.config.ECContextHeader);
                }
                CODOMAIN.initialize(context);
                break;
            }
            if (0 < AC.chronometer.postpone) {
                deactivateOCTaskCard();
                CODOMAIN.initialize(TEXT);
                break;
            }
            // Fully implement Auto-Cards onContext
            if (AC.config.rewindOnTimeLoop) {
                const curLoop = readCurrentLoopNumber();
                if (curLoop > 0) {
                    if (!AC.database.titles.lastLoop) {
                        AC.database.titles.lastLoop = curLoop;
                    } else if (curLoop > AC.database.titles.lastLoop) {
                        const rewound = rewindAutoCardsForLoop(AC.database.titles.lastLoop, curLoop);
                        AC.database.titles.lastLoop = curLoop;
                        if (rewound > 0) {
                            notify("Time loop detected (Loop #" + curLoop + "): rewound " + rewound + " auto-card" + (rewound === 1 ? "" : "s") + ".");
                        }
                    }
                }
            }
            const forceStep = AC.signal.recheckRetryOrErase;
            const currentTurn = getTurn();
            const nearestUnparsedAction = boundInteger(0, currentTurn - AC.config.minimumLookBackDistance);
            if (AC.signal.recheckRetryOrErase || (nearestUnparsedAction <= AC.database.titles.lastActionParsed)) {
                // The player erased or retried an unknown number of actions
                // Purge recent candidates and perform a safety recheck
                if (nearestUnparsedAction <= AC.database.titles.lastActionParsed) {
                    AC.signal.recheckRetryOrErase = true;
                } else {
                    AC.signal.recheckRetryOrErase = false;
                }
                AC.database.titles.lastActionParsed = boundInteger(-1, nearestUnparsedAction - 8);
                for (let i = AC.database.titles.candidates.length - 1; 0 <= i; i--) {
                    const candidate = AC.database.titles.candidates[i];
                    for (let j = candidate.length - 1; 0 < j; j--) {
                        if (AC.database.titles.lastActionParsed < candidate[j]) {
                            candidate.splice(j, 1);
                        }
                    }
                    if (candidate.length <= 1) {
                        AC.database.titles.candidates.splice(i, 1);
                    }
                }
            }
            const pendingCandidates = new Map();
            if ((0 < nearestUnparsedAction) && (AC.database.titles.lastActionParsed < nearestUnparsedAction)) {
                const actions = [];
                for (
                    let actionToParse = AC.database.titles.lastActionParsed + 1;
                    actionToParse <= nearestUnparsedAction;
                    actionToParse++
                ) {
                    // I wrote this whilst sleep-deprived, somehow it works
                    const lookBack = currentTurn - actionToParse - (function() {
                        if (isDoSayStory(readPastAction(0).type)) {
                            // Inputs count as 2 actions instead of 1, conditionally offset lookBack by 1
                            return 0;
                        } else {
                            return 1;
                        }
                    })();
                    if (history.length <= lookBack) {
                        // history cannot be indexed with a negative integer
                        continue;
                    }
                    const action = readPastAction(lookBack);
                    const thisTextHash = new StringsHashed(4096).add(action.text).serialize();
                    if (actionToParse === nearestUnparsedAction) {
                        if (AC.signal.recheckRetryOrErase || (thisTextHash === AC.database.titles.lastTextHash)) {
                            // Additional safety to minimize duplicate candidate additions during retries or erases
                            AC.signal.recheckRetryOrErase = true;
                            break;
                        } else {
                            // Action parsing will proceed
                            AC.database.titles.lastActionParsed = nearestUnparsedAction;
                            AC.database.titles.lastTextHash = thisTextHash;
                        }
                    } else if (
                        // Special case where a consecutive retry>erase>continue cancels out
                        AC.signal.recheckRetryOrErase
                        && (actionToParse === (nearestUnparsedAction - 1))
                        && (thisTextHash === AC.database.titles.lastTextHash)
                    ) {
                        AC.signal.recheckRetryOrErase = false;
                    }
                    actions.push([action, actionToParse]);
                }
                if (!AC.signal.recheckRetryOrErase) {
                    for (const [action, turn] of actions) {
                        if (
                            (action.type === "see")
                            || (action.type === "unknown")
                            || (!AC.config.readFromInputs && isDoSayStory(action.type))
                            || /^[^\p{Lu}]*$/u.test(action.text)
                            || action.text.includes("<<<")
                            || /\/\s*(?:A|E)\s*C/i.test(action.text)
                            || /CONFIRM\s*DELETE/i.test(action.text)
                        ) {
                            // Skip see actions
                            // Skip input actions (only if input title detection has been disabled in the config)
                            // Skip strings without capital letters
                            // Skip utility actions
                            continue;
                        }
                        const scanActionText = (AC.config.ignoreOocBlocks !== false && /\bOO[BC]\b/i.test(action.text))
                            ? action.text
                                .replace(/\[\s*OO[BC]\b[^\]]*\]|\(\s*OO[BC]\b[^)]*\)/gi, " ")
                                .replace(/(?:^|\n)\s*OO[BC]\s*:[^\n]*/gi, " ")
                            : action.text;
                        const words = (Internal.prettifyEmDashes(scanActionText)
                            // Inner Self / Inner Entity visual indicator prefix
                            .replace(/\s*[\u200B-\u200D][\s\u200B-\u200D]*/g, " ")
                            // Nuh uh
                            .replace(/[“”]/g, "\"").replace(/[‘’]/g, "'").replaceAll("´", "`")
                            .replaceAll("。", ".").replaceAll("？", "?").replaceAll("！", "!")
                            // Replace special clause opening punctuation with colon ":" terminators
                            .replace(/(^|\s+)["'`]\s*/g, ": ").replace(/\s*[\(\[{]\s*/g, ": ")
                            // Likewise for end-quotes (curbs a common AI grammar mistake)
                            .replace(/\s*,?\s*["'`](?:\s+|$)/g, ": ")
                            // Replace funky wunky symbols with regular spaces
                            .replace(/[؟،«»¿¡„“…§，、\*_~><\)\]}#"`\s]/g, " ")
                            // Replace some mid-sentence punctuation symbols with a placeholder word
                            .replace(/\s*[—;,\/\\]\s*/g, " %@% ")
                            // Replace "I", "I'm", "I'd", "I'll", and "I've" with a placeholder word
                            .replace(/(?:^|\s+|-)I(?:'(?:m|d|ll|ve))?(?:\s+|-|$)/gi, " %@% ")
                            // Remove "'s" only if not followed by a letter
                            .replace(/'s(?![a-zA-Z])/g, "")
                            // Replace "s'" with "s" only if preceded but not followed by a letter
                            .replace(/(?<=[a-zA-Z])s'(?![a-zA-Z])/g, "s")
                            // Remove apostrophes not between letters (preserve contractions like "don't")
                            .replace(/(?<![a-zA-Z])'(?![a-zA-Z])/g, "")
                            // Remove a leading bullet
                            .replace(/^\s*-+\s*/, "")
                            // Replace common honorifics with a placeholder word
                            .replace(buildKiller(Words.honorifics), " %@% ")
                            // Remove common abbreviations
                            .replace(buildKiller(Words.abbreviations), " ")
                            // Fix end punctuation
                            .replace(/\s+\.(?![a-zA-Z])/g, ".").replace(/\.\.+/g, ".")
                            .replace(/\s+\?(?![a-zA-Z])/g, "?").replace(/\?\?+/g, "?")
                            .replace(/\s+!(?![a-zA-Z])/g, "!").replace(/!!+/g, "!")
                            .replace(/\s+:(?![a-zA-Z])/g, ":").replace(/::+/g, ":")
                            // Colons are treated as substitute end-punctuation, apply the capitalization rule
                            .replace(/:\s+(\S)/g, (_, next) => ": " + next.toUpperCase())
                            // Condense consecutive whitespace
                            .trim().replace(/\s+/g, " ")
                        ).split(" ");
                        if (!Array.isArray(words) || (words.length < 2)) {
                            continue;
                        }
                        const titles = [];
                        const incompleteTitle = [];
                        let previousWordTerminates = true;
                        for (let i = 0; i < words.length; i++) {
                            let word = words[i];
                            if (startsWithTerminator()) {
                                // This word begins on a terminator, push the preexisting incomplete title to titles and proceed with the next sentence's beginning
                                pushTitle();
                                previousWordTerminates = true;
                                // Ensure no leading terminators remain
                                while ((word !== "") && startsWithTerminator()) {
                                    word = word.slice(1);
                                }
                            }
                            if (word === "") {
                                continue;
                            } else if (previousWordTerminates) {
                                // We cannot detect titles from sentence beginnings due to sentence capitalization rules. The previous sentence was recently terminated, implying the current series of capitalized words (plus lowercase minor words) occurs near the beginning of the current sentence
                                if (endsWithTerminator()) {
                                    continue;
                                } else if (startsWithUpperCase()) {
                                    if (isMinorWord(word)) {
                                        // Special case where a capitalized minor word precedes a named entity, clear the previous termination status
                                        previousWordTerminates = false;
                                    }
                                    // Otherwise, proceed without clearing
                                } else if (!isMinorWord(word) && !/^(?:and|&)(?:$|[\.\?!:]$)/.test(word)) {
                                    // Previous sentence termination status is cleared by the first new non-minor lowercase word encountered during forward iteration through the action text's words
                                    previousWordTerminates = false;
                                }
                                continue;
                            }
                            // Words near the beginning of this sentence have been skipped, proceed with named entity detection using capitalization rules. An incomplete title will be pushed to titles if A) a non-minor lowercase word is encountered, B) three consecutive minor words occur in a row, C) a terminator symbol is encountered at the end of a word. Otherwise, continue pushing words to the incomplete title
                            if (endsWithTerminator()) {
                                previousWordTerminates = true;
                                while ((word !== "") && endsWithTerminator()) {
                                    word = word.slice(0, -1);
                                }
                                if (word === "") {
                                    pushTitle();
                                    continue;
                                }
                            }
                            if (isMinorWord(word)) {
                                if (0 < incompleteTitle.length) {
                                    // Titles cannot start with a minor word
                                    if (
                                        (2 < incompleteTitle.length) && !(isMinorWord(incompleteTitle[incompleteTitle.length - 1]) && isMinorWord(incompleteTitle[incompleteTitle.length - 2]))
                                    ) {
                                        // Titles cannot have 3 or more consecutive minor words in a row
                                        pushTitle();
                                        continue;
                                    } else {
                                        // Titles may contain minor words in their middles. Ex: "Ace of Spades"
                                        incompleteTitle.push(word.toLowerCase());
                                    }
                                }
                            } else if (startsWithUpperCase()) {
                                // Add this proper noun to the incomplete title
                                incompleteTitle.push(word);
                            } else {
                                // The full title has a non-minor lowercase word to its immediate right
                                pushTitle();
                                continue;
                            }
                            if (previousWordTerminates) {
                                pushTitle();
                            }
                            function pushTitle() {
                                while (
                                    (1 < incompleteTitle.length)
                                    && isMinorWord(incompleteTitle[incompleteTitle.length - 1])
                                ) {
                                    incompleteTitle.pop();
                                }
                                if (0 < incompleteTitle.length) {
                                    titles.push(incompleteTitle.join(" "));
                                    // Empty the array
                                    incompleteTitle.length = 0;
                                }
                                return;
                            }
                            function isMinorWord(testWord) {
                                return Words.minor.includes(testWord.toLowerCase());
                            }
                            function startsWithUpperCase() {
                                return /^\p{Lu}/u.test(word);
                            }
                            function startsWithTerminator() {
                                return /^[\.\?!:]/.test(word);
                            }
                            function endsWithTerminator() {
                                return /[\.\?!:]$/.test(word);
                            }
                        }
                        for (let i = titles.length - 1; 0 <= i; i--) {
                            titles[i] = formatTitle(titles[i]).newTitle;
                            if (titles[i] === "" || (
                                AC.config.ignoreAllCapsTitles
                                && (2 < titles[i].replace(/[^a-zA-Z]/g, "").length)
                                && (titles[i] === titles[i].toUpperCase())
                            )) {
                                titles.splice(i, 1);
                            }
                        }
                        // Remove duplicates
                        const uniqueTitles = [...new Set(titles)];
                        if (uniqueTitles.length === 0) {
                            continue;
                        } else if (
                            // No reason to keep checking long past the max lookback distance
                            (currentTurn < 256)
                            && (action.type === "start")
                            // This is only used here so it doesn't need its own AC.config property or validation
                            && (DEFAULT_BAN_TITLES_FROM_OPENING !== false)
                        ) {
                            // Titles in the opening prompt are banned by default, hopefully accounting for the player character's name and other established setting details
                            uniqueTitles.forEach(title => banTitle(title));
                        } else {
                            // Schedule new titles for later insertion within the candidates database
                            const isPossessivePlaceCandidate = (cand, actText) => {
                                if (!AC.config.filterPossessivePlaces || !cand || !actText) return false;
                                const dictApi = typeof globalThis !== "undefined" ? globalThis.AIDDict : null;
                                const fallbackVenues = "tavern|inn|shop|store|market|guild|clinic|academy|school|castle|fortress|palace|tower|temple|church|shrine|hall|chamber|room|office|house|manor|estate|warehouse|workshop|forge|bakery|apothecary|library|archive|dock|pier|gate";
                                const venueWordRx = (dictApi && typeof dictApi.getRegex === "function")
                                    ? dictApi.getRegex("common.venues", (list, _map, h) => {
                                        const sorted = [...list].sort((a, b) => b.length - a.length);
                                        return sorted.length ? new RegExp(`^(?:${sorted.map(h.escapeRegExp).join("|")})$`, "i") : /(?!)/;
                                    }, { cacheTag: "ec-venue-word", includeEn: true })
                                    : new RegExp(`^(?:${fallbackVenues})$`, "i");
                                const esc = String(cand).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                                const venueSuffixRx = (dictApi && typeof dictApi.getRegex === "function")
                                    ? dictApi.getRegex("common.venues", (list, _map, h) => {
                                        const sorted = [...list].sort((a, b) => b.length - a.length);
                                        return sorted.length ? new RegExp(`(?:'s|\\u2019s)\\s+(?:[a-z0-9'-]+\\s+){0,2}(?:${sorted.map(h.escapeRegExp).join("|")})(?![\\p{L}\\p{N}_])`, "iu") : /(?!)/;
                                    }, { cacheTag: "ec-venue-suffix", includeEn: true })
                                    : new RegExp(`(?:'s|\\u2019s)\\s+(?:[a-z0-9'-]+\\s+){0,2}(?:${fallbackVenues})\\b`, "i");
                                if (venueSuffixRx.test(cand)) {
                                    return true;
                                }
                                const allMentions = [...String(actText).matchAll(new RegExp(`(?<![\\p{L}\\p{N}_])${esc}(?![\\p{L}\\p{N}_])`, "giu"))];
                                if (allMentions.length === 0) {
                                    // formatTitle strips "'s" (e.g. "Garrick's Tavern" -> "Garrick Tavern")
                                    const parts = String(cand).trim().split(/\s+/);
                                    if (parts.length >= 2 && venueWordRx.test(parts[parts.length - 1])) {
                                        const escFirst = parts[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                                        const escRest = parts.slice(1).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+");
                                        if (new RegExp(`(?<![\\p{L}\\p{N}_])${escFirst}(?:'s|\\u2019s)\\s+${escRest}(?![\\p{L}\\p{N}_])`, "iu").test(actText)) {
                                            return true;
                                        }
                                    }
                                    return false;
                                }
                                const venueRx = (dictApi && typeof dictApi.getRegex === "function")
                                    ? dictApi.getRegex("common.venues", (list, _map, h) => {
                                        const sorted = [...list].sort((a, b) => b.length - a.length);
                                        return sorted.length ? new RegExp(`^\\s*(?:'s|\\u2019s)\\s+(?:[a-z0-9'-]+\\s+){0,2}(?:${sorted.map(h.escapeRegExp).join("|")})(?![\\p{L}\\p{N}_])`, "iu") : /(?!)/;
                                    }, { cacheTag: "ec-venue-after", includeEn: true })
                                    : new RegExp(`^\\s*(?:'s|\\u2019s)\\s+(?:[a-z0-9'-]+\\s+){0,2}(?:${fallbackVenues})\\b`, "i");
                                return allMentions.every(m => venueRx.test(String(actText).slice(m.index + m[0].length)));
                            };
                            for (const title of uniqueTitles) {
                                if (isPossessivePlaceCandidate(title, action?.text)) {
                                    continue;
                                }
                                const pendingHashKey = title.toLowerCase();
                                if (pendingCandidates.has(pendingHashKey)) {
                                    // Consolidate pending candidates with matching titles but different turns
                                    pendingCandidates.get(pendingHashKey).turns.push(turn);
                                } else {
                                    pendingCandidates.set(pendingHashKey, O.s({title, turns: [turn]}));
                                }
                            }
                        }
                        function buildKiller(words) {
                            const safeWords = (Array.isArray(words) ? words : []).filter(Boolean);
                            if (safeWords.length === 0) return /(?!)/g;
                            return (new RegExp(("(?:^|\\s+|-)(?:" + (safeWords
                                .map(word => Internal.escapeRegExp(String(word)))
                                .join("|")
                            ) + ")(?:\\s+|-|$)"), "gi"));
                        }
                    }
                }
            }
            // Measure the minimum and maximum turns of occurance for all title candidates
            let minTurn = currentTurn;
            let maxTurn = 0;
            for (let i = AC.database.titles.candidates.length - 1; 0 <= i; i--) {
                const candidate = AC.database.titles.candidates[i];
                const title = candidate[0];
                if (isUsedOrBanned(title) || isNamed(title)) {
                    // Retroactively ensure AC.database.titles.candidates contains no used / banned titles
                    AC.database.titles.candidates.splice(i, 1);
                } else {
                    const pendingHashKey = title.toLowerCase();
                    if (pendingCandidates.has(pendingHashKey)) {
                        // This candidate title matches one of the pending candidates, collect the pending turns
                        candidate.push(...pendingCandidates.get(pendingHashKey).turns);
                        // Remove this pending candidate
                        pendingCandidates.delete(pendingHashKey);
                    }
                    if (2 < candidate.length) {
                        // Ensure all recorded turns of occurance are unique for this candidate
                        // Sort the turns from least to greatest
                        const sortedTurns = [...new Set(candidate.slice(1))].sort((a, b) => (a - b));
                        if (625 < sortedTurns.length) {
                            sortedTurns.splice(0, sortedTurns.length - 600);
                        }
                        candidate.length = 1;
                        candidate.push(...sortedTurns);
                    }
                    setCandidateTurnBounds(candidate);
                }
            }
            for (const pendingCandidate of pendingCandidates.values()) {
                // Insert any remaining pending candidates (validity has already been ensured)
                const newCandidate = [pendingCandidate.title, ...pendingCandidate.turns];
                setCandidateTurnBounds(newCandidate);
                AC.database.titles.candidates.push(newCandidate);
            }
            const isCandidatesSorted = (function() {
                if (425 < AC.database.titles.candidates.length) {
                    // Sorting a large title candidates database is computationally expensive
                    sortCandidates();
                    AC.database.titles.candidates.splice(400);
                    // Flag this operation as complete for later consideration
                    return true;
                } else {
                    return false;
                }
            })();
            Internal.getUsedTitles();
            for (const titleKey in AC.database.memories.associations) {
                if (isAuto(titleKey)) {
                    // Reset the lifespan counter
                    AC.database.memories.associations[titleKey][0] = 999;
                } else if (AC.database.memories.associations[titleKey][0] < 1) {
                    // Forget this set of memory associations
                    delete AC.database.memories.associations[titleKey];
                } else if (!isAwaitingGeneration()) {
                    // Decrement the lifespan counter
                    AC.database.memories.associations[titleKey][0]--;
                }
            }
            // This copy of TEXT may be mutated
            let context = TEXT;
            const titleHeaderPatternGlobal = /\s*{\s*titles?\s*:\s*([\s\S]*?)\s*}\s*/gi;
            // Card events govern the parsing of memories from raw context as well as card memory bank injection
            const cardEvents = (function() {
                // Extract memories from the initial text (not TEXT as called from within the context modifier!)
                const contextMemories = (function() {
                    const memoriesMatch = text.match(/Memories\s*:\s*([\s\S]*?)\s*(?:Recent\s*Story\s*:|$)/i);
                    if (!memoriesMatch) {
                        return new Set();
                    }
                    const uniqueMemories = new Set(isolateMemories(memoriesMatch[1]));
                    if (uniqueMemories.size === 0) {
                        return uniqueMemories;
                    }
                    const duplicatesHashed = StringsHashed.deserialize(AC.database.memories.duplicates, 65536);
                    const duplicateMemories = new Set();
                    const seenMemories = new Set();
                    for (const memoryA of uniqueMemories) {
                        if (duplicatesHashed.has(memoryA)) {
                            // Remove to ensure the insertion order for this duplicate changes
                            duplicatesHashed.remove(memoryA);
                            duplicateMemories.add(memoryA);
                        } else if ((function() {
                            for (const memoryB of seenMemories) {
                                if (0.42 < similarityScore(memoryA, memoryB)) {
                                    // This memory is too similar to another memory
                                    duplicateMemories.add(memoryA);
                                    return false;
                                }
                            }
                            return true;
                        })()) {
                            seenMemories.add(memoryA);
                        }
                    }
                    if (0 < duplicateMemories.size) {
                        // Add each near duplicate's hashcode to AC.database.memories.duplicates
                        // Then remove duplicates from uniqueMemories and the context window
                        for (const duplicate of duplicateMemories) {
                            duplicatesHashed.add(duplicate);
                            uniqueMemories.delete(duplicate);
                            context = context.replaceAll("\n" + duplicate, "");
                        }
                        // Only the 2000 most recent duplicate memory hashcodes are remembered
                        AC.database.memories.duplicates = duplicatesHashed.latest(2000).serialize();
                    }
                    return uniqueMemories;
                })();
                const leftBoundary = "^|\\s|\"|'|—|\\(|\\[|{";
                const rightBoundary = "\\s|\\.|\\?|!|,|;|\"|'|—|\\)|\\]|}|$";
                // Murder, homicide if you will, nothing to see here
                const theKiller = new RegExp("(?:" + leftBoundary + ")the[\\s\\S]*$", "i");
                const peerageKiller = new RegExp((
                    "(?:" + leftBoundary + ")(?:" + Words.peerage.join("|") + ")(?:" + rightBoundary + ")"
                ), "gi");
                const events = new Map();
                for (const contextMemory of contextMemories) {
                    for (const titleKey of auto) {
                        if (!(new RegExp((
                            "(?<=" + leftBoundary + ")" + (titleKey
                                .replace(theKiller, "")
                                .replace(peerageKiller, "")
                                .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
                            ) + "(?=" + rightBoundary + ")"
                        ), "i")).test(contextMemory)) {
                            continue;
                        }
                        // AC card titles found in active memories will promote card events
                        if (events.has(titleKey)) {
                            events.get(titleKey).pendingMemories.push(contextMemory);
                            continue;
                        }
                        events.set(titleKey, O.s({
                            pendingMemories: [contextMemory],
                            titleHeader: ""
                        }));
                    }
                }
                const titleHeaderMatches = [...context.matchAll(titleHeaderPatternGlobal)];
                for (const [titleHeader, title] of titleHeaderMatches) {
                    if (!isAuto(title)) {
                        continue;
                    }
                    // Unique title headers found in context will promote card events
                    const titleKey = title.toLowerCase();
                    if (events.has(titleKey)) {
                        events.get(titleKey).titleHeader = titleHeader;
                        continue;
                    }
                    events.set(titleKey, O.s({
                        pendingMemories: [],
                        titleHeader: titleHeader
                    }));
                }
                return events;
            })();
            // Remove auto card title headers from active story card entries and contextualize their respective memory banks
            // Also handle the growth and maintenance of card memory banks
            let isRemembering = false;
            for (const card of storyCards) {
                // Iterate over each card to handle pending card events and forenames/surnames
                const unwrappedEntry = Internal.SCContainerUnwrap(card.entry);
                const titleHeaderMatcher = /^{title: \s*([\s\S]*?)\s*}/;
                let breakForCompression = isPendingCompression();
                if (breakForCompression) {
                    break;
                } else if (!unwrappedEntry.startsWith("{title: ")) {
                    continue;
                } else if (exceedsMemoryLimit()) {
                    const titleHeaderMatch = unwrappedEntry.match(titleHeaderMatcher);
                    if (titleHeaderMatch && isAuto(titleHeaderMatch[1])) {
                        if ((AC.config.playerCardMode || "readonly") === "readonly" && isProtectedPlayerTitle(titleHeaderMatch[1])) {
                            continue;
                        }
                        prepareMemoryCompression(titleHeaderMatch[1].toLowerCase());
                        break;
                    }
                }
                // Handle card events
                const lowerEntry = unwrappedEntry.toLowerCase();
                for (const titleKey of cardEvents.keys()) {
                    if (!lowerEntry.startsWith("{title: " + titleKey + "}")) {
                        continue;
                    }
                    const cardEvent = cardEvents.get(titleKey);
                    if (
                        (0 < cardEvent.pendingMemories.length)
                        && /{\s*updates?\s*:\s*true\s*,\s*limits?\s*:[\s\S]*?}/i.test(card.description)
                        && !((AC.config.playerCardMode || "readonly") === "readonly" && isProtectedPlayerTitle(titleKey))
                    ) {
                        // Add new card memories
                        const associationsHashed = (function() {
                            if (titleKey in AC.database.memories.associations) {
                                return StringsHashed.deserialize(AC.database.memories.associations[titleKey][1], 65536);
                            } else {
                                AC.database.memories.associations[titleKey] = [999, ""];
                                return new StringsHashed(65536);
                            }
                        })();
                        const oldMemories = isolateMemories(extractCardMemories().text);
                        for (let i = 0; i < cardEvent.pendingMemories.length; i++) {
                            if (associationsHashed.has(cardEvent.pendingMemories[i])) {
                                // Remove first to alter the insertion order
                                associationsHashed.remove(cardEvent.pendingMemories[i]);
                            } else if (!oldMemories.some(oldMemory => (
                                (0.8 < similarityScore(oldMemory, cardEvent.pendingMemories[i]))
                            ))) {
                                // Ensure no near-duplicate memories are appended
                                card.description += "\n- " + cardEvent.pendingMemories[i];
                            }
                            associationsHashed.add(cardEvent.pendingMemories[i]);
                        }
                        AC.database.memories.associations[titleKey][1] = associationsHashed.latest(3500).serialize();
                        if (associationsHashed.size() === 0) {
                            delete AC.database.memories.associations[titleKey];
                        }
                        if (exceedsMemoryLimit()) {
                            breakForCompression = prepareMemoryCompression(titleKey);
                            break;
                        }
                    }
                    if (cardEvent.titleHeader !== "") {
                        // Replace this card's title header in context
                        const cardMemoriesText = extractCardMemories().text;
                        if (cardMemoriesText === "") {
                            // This card contains no card memories to contextualize
                            context = context.replace(cardEvent.titleHeader, "\n\n");
                        } else {
                            // Insert card memories within context and ensure they occur uniquely
                            const cardMemories = cardMemoriesText.split("\n").map(cardMemory => cardMemory.trim());
                            for (const cardMemory of cardMemories) {
                                if (25 < cardMemory.length) {
                                    context = (context
                                        .replaceAll(cardMemory, "<#>")
                                        .replaceAll(cardMemory.replace(/^-+\s*/, ""), "<#>")
                                    );
                                }
                            }
                            context = context.replace(cardEvent.titleHeader, (
                                "\n\n{%@MEM@%" + cardMemoriesText + "%@MEM@%}\n"
                            ));
                            isRemembering = true;
                        }
                    }
                    cardEvents.delete(titleKey);
                    break;
                }
                if (breakForCompression) {
                    break;
                }
                // Simplify auto-card titles which contain an obvious surname
                const titleHeaderMatch = unwrappedEntry.match(titleHeaderMatcher);
                if (!titleHeaderMatch) {
                    continue;
                }
                const [oldTitleHeader, oldTitle] = titleHeaderMatch;
                if (!isAuto(oldTitle) || AC.config.operatingMode === "entity" || extractKeyTag(card.description).length > 0 || ((AC.config.playerCardMode || "readonly") !== "full" && isProtectedPlayerTitle(oldTitle))) {
                    continue;
                }
                const surname = isNamed(oldTitle, true);
                if (typeof surname !== "string") {
                    continue;
                }
                const newTitle = oldTitle.replace(" " + surname, "");
                const [oldTitleKey, newTitleKey] = [oldTitle, newTitle].map(title => title.toLowerCase());
                if (oldTitleKey === newTitleKey) {
                    continue;
                }
                // Preemptively mitigate some global state considered within the formatTitle scope
                clearTransientTitles();
                AC.database.titles.used = ["%@%"];
                [used, forenames, surnames].forEach(nameset => nameset.add("%@%"));
                // Premature optimization is the root of all evil
                const newKey = formatTitle(newTitle).newKey;
                clearTransientTitles();
                if (newKey === "") {
                    Internal.getUsedTitles();
                    continue;
                }
                if (oldTitleKey in AC.database.memories.associations) {
                    AC.database.memories.associations[newTitleKey] = AC.database.memories.associations[oldTitleKey];
                    delete AC.database.memories.associations[oldTitleKey];
                }
                if (AC.compression.titleKey === oldTitleKey) {
                    AC.compression.titleKey = newTitleKey;
                }
                card.entry = card.entry.replace(oldTitleHeader, oldTitleHeader.replace(oldTitle, newTitle));
                card.keys = buildKeys(card.keys.replaceAll(" " + surname, ""), newKey);
                Internal.getUsedTitles();
                function exceedsMemoryLimit() {
                    if (!/{\s*updates?\s*:\s*true\s*,\s*limits?\s*:[\s\S]*?}/i.test(String(card.description || ""))) {
                        return false;
                    }
                    const thm = unwrappedEntry.match(titleHeaderMatcher);
                    if (thm && thm[1] && typeof state === "object" && state && state._ac_comp_cooldowns) {
                        const cdKey = thm[1].trim().toLowerCase();
                        if (getTurn() < (state._ac_comp_cooldowns[cdKey] || 0)) {
                            return false;
                        }
                    }
                    return ((function() {
                        const memoryLimitMatch = card.description.match(/limits?\s*:\s*(\d+)\s*}/i);
                        if (memoryLimitMatch) {
                            return validateMemoryLimit(parseInt(memoryLimitMatch[1], 10));
                        } else {
                            return AC.config.defaultMemoryLimit;
                        }
                    })() < (function() {
                        const cardMemories = extractCardMemories();
                        if (cardMemories.missing) {
                            return card.description;
                        } else {
                            return cardMemories.text;
                        }
                    })().length);
                }
                function prepareMemoryCompression(titleKey) {
                    AC.compression.oldMemoryBank = isolateMemories(extractCardMemories().text);
                    if (AC.compression.oldMemoryBank.length === 0) {
                        return false;
                    }
                    AC.compression.completed = 0;
                    AC.compression.titleKey = titleKey;
                    AC.compression.vanityTitle = cleanSpaces(card.title.trim());
                    AC.compression.responseEstimate = (function() {
                        const responseEstimate = estimateResponseLength();
                        if (responseEstimate === -1) {
                            return 1400
                        } else {
                            return responseEstimate;
                        }
                    })();
                    AC.compression.lastConstructIndex = -1;
                    AC.compression.newMemoryBank = [];
                    return true;
                }
                function extractCardMemories() {
                    const memoryHeaderMatch = card.description.match(
                        /(?<={\s*updates?\s*:[\s\S]*?,\s*limits?\s*:[\s\S]*?})[\s\S]*$/i
                    );
                    if (memoryHeaderMatch) {
                        return O.f({missing: false, text: cleanSpaces(memoryHeaderMatch[0].trim())});
                    } else {
                        return O.f({missing: true, text: ""});
                    }
                }
            }
            // Remove repeated memories plus any remaining title headers
            context = (context
                .replace(/(\s*<#>\s*)+/g, "\n")
                .replace(titleHeaderPatternGlobal, "\n\n")
                .replace(/World\s*Lore\s*:\s*/i, "World Lore:\n")
                .replace(/Memories\s*:\s*(?=Recent\s*Story\s*:|$)/i, "")
            );
            // Prompt the AI to generate a new card entry, compress an existing card's memories, or continue the story
            let isGenerating = false;
            let isCompressing = false;
            let activeTaskPrompt = "";
            const ecCtxInterop = collectECInterop({
                phase: "context",
                turn: (typeof info !== "undefined" && Number.isInteger(info?.actionCount)) ? info.actionCount : -1,
                storyCards: (typeof storyCards !== "undefined" && Array.isArray(storyCards)) ? storyCards : [],
                cscp,
                slotUid
            });
            if (isPendingGeneration()) {
                if (cscp && typeof cscp.claimTask === "function") {
                    try { cscp.claimTask("card-generation", { slotUid, moduleName: "entity-cards", priority: 20 }); } catch (_) {}
                }
                promptGeneration();
            } else if (isAwaitingGeneration()) {
                if (cscp && typeof cscp.claimTask === "function") {
                    try { cscp.claimTask("card-generation", { slotUid, moduleName: "entity-cards", priority: 20 }); } catch (_) {}
                }
                AC.generation.workpiece = AC.generation.pending.shift();
                promptGeneration();
            } else if (isPendingCompression() && !ecCtxInterop.yieldTurn) {
                if (cscp && typeof cscp.claimTask === "function") {
                    try { cscp.claimTask("card-compression", { slotUid, moduleName: "entity-cards", priority: 20 }); } catch (_) {}
                }
                promptCompression();
            } else if (AC.signal.recheckRetryOrErase) {
                // Do nothing 😜
            } else if ((AC.generation.cooldown <= 0) && (0 < AC.database.titles.candidates.length)) {
                const isForeignCmd = Boolean(cscp && typeof cscp.isForeignCommand === "function" && cscp.isForeignCommand(slotUid, "entity-cards"));
                const isForeignTsk = Boolean(
                    (typeof state === "object" && state?._aid_fd?.allowAiTurn) ||
                    (cscp && typeof cscp.isForeignTask === "function" && cscp.isForeignTask(slotUid, "entity-cards"))
                );
                const isOwnCmdTurn = Boolean(typeof state === "object" && state && state._aid_system_command);
                const isForeignSlash = Boolean(typeof state === "object" && state && state._aid_foreign_slash);
                const canStartSpontaneous = !STOP && !isOwnCmdTurn && !isForeignSlash && !isForeignCmd && !isForeignTsk && !ecCtxInterop.yieldTurn
                    && (AC.config.cardCreationTrigger !== "manual")
                    && (!cscp || typeof cscp.claimTask !== "function"
                        || cscp.claimTask("card-generation", { slotUid, moduleName: "entity-cards", priority: 10 }).granted);
                if (canStartSpontaneous) {
                // Prepare to automatically construct a new plot-relevant story card by selecting a title
                let selectedTitle = (function() {
                    if (AC.database.titles.candidates.length === 1) {
                        return AC.database.titles.candidates[0][0];
                    } else if (!isCandidatesSorted) {
                        sortCandidates();
                    }
                    const mostRelevantTitle = AC.database.titles.candidates[0][0];
                    if ((AC.database.titles.candidates.length < 16) || (Math.random() < 0.6667)) {
                        // Usually, 2/3 of the time, the most relevant title is selected
                        return mostRelevantTitle;
                    }
                    // Occasionally (1/3 of the time once the candidates databases has at least 16 titles) make a completely random selection between the top 4 most recently occuring title candidates which are NOT the top 2 most relevant titles. Note that relevance !== recency
                    // This gives non-character titles slightly better odds of being selected for card generation due to the relevance sorter's inherent bias towards characters; they tend to appear far more often in prose
                    return (AC.database.titles.candidates
                        // Create a shallow copy to avoid modifying AC.database.titles.candidates itself
                        // Add index to preserve original positions whenever ties occur during sorting
                        .map((candidate, index) => ({candidate, index}))
                        // Sort by each candidate's most recent turn
                        .sort((a, b) => {
                            const turnDiff = b.candidate[b.candidate.length - 1] - a.candidate[a.candidate.length - 1];
                            if (turnDiff === 0) {
                                // Don't change indices in the case of a tie
                                return (a.index - b.index);
                            } else {
                                // No tie here, sort by recency
                                return turnDiff;
                            }
                        })
                        // Get the top 6 most recent titles (4 + 2 because the top 2 relevant titles may be present)
                        .slice(0, 6)
                        // Extract only the title names
                        .map(element => element.candidate[0])
                        // Exclude the top 2 most relevant titles
                        .filter(title => ((title !== mostRelevantTitle) && (title !== AC.database.titles.candidates[1][0])))
                        // Ensure only 4 titles remain
                        .slice(0, 4)
                    )[Math.floor(Math.random() * 4)];
                })();
                while (!Internal.generateCard(O.f({title: selectedTitle}))) {
                    // This is an emergency precaution, I don't expect the interior of this while loop to EVER execute
                    // That said, it's crucial for the while condition be checked at least once, because Internal.generateCard appends an element to AC.generation.pending as a side effect
                    const lowerSelectedTitle = formatTitle(selectedTitle).newTitle.toLowerCase();
                    const index = AC.database.titles.candidates.findIndex(candidate => {
                        return (formatTitle(candidate[0]).newTitle.toLowerCase() === lowerSelectedTitle);
                    });
                    if (index === -1) {
                        // Should be impossible
                        break;
                    }
                    AC.database.titles.candidates.splice(index, 1);
                    if (AC.database.titles.candidates.length === 0) {
                        break;
                    }
                    selectedTitle = AC.database.titles.candidates[0][0];
                }
                if (isAwaitingGeneration()) {
                    // Assign the workpiece so card generation may fully commence!
                    AC.generation.workpiece = AC.generation.pending.shift();
                    promptGeneration();
                } else if (isPendingCompression()) {
                    promptCompression();
                }
                }
            } else if (
                (AC.chronometer.step || forceStep)
                && (0 < AC.generation.cooldown)
                && (AC.config.addCardCooldown !== 9999)
            ) {
                AC.generation.cooldown--;
            }
            if (shouldTrimContext()) {
                // Truncate context based on AC.signal.maxChars, begin by individually removing the oldest sentences from the recent story portion of the context window
                const recentStoryPattern = /Recent\s*Story\s*:\s*([\s\S]*?)(%@GEN@%|%@COM@%|\s\[\s*Author's\s*note\s*:|$)/i;
                const recentStoryMatch = context.match(recentStoryPattern);
                if (recentStoryMatch) {
                    const recentStory = recentStoryMatch[1];
                    let sentencesJoined = recentStory;
                    // Split by the whitespace chars following each sentence (without consuming)
                    const sentences = splitBySentences(recentStory);
                    // [minimum num of story sentences] = ([max chars for context] / 6) / [average chars per sentence]
                    const sentencesMinimum = Math.ceil(
                        (AC.signal.maxChars / 6) / (
                            boundInteger(1, context.length) / boundInteger(1, sentences.length)
                        )
                    ) + 1;
                    do {
                        if (sentences.length < sentencesMinimum) {
                            // A minimum of n many recent story sentences must remain
                            // Where n represents a sentence count equal to roughly 16.7% of the full context chars
                            break;
                        }
                        // Remove the first (oldest) recent story sentence
                        sentences.shift();
                        // Check if the total length exceeds the AC.signal.maxChars limit
                        sentencesJoined = sentences.join("");
                    } while (AC.signal.maxChars < (context.length - recentStory.length + sentencesJoined.length + 3));
                    // Rebuild the context with the truncated recentStory
                    context = context.replace(recentStoryPattern, "Recent Story:\n" + sentencesJoined + recentStoryMatch[2]);
                }
                if (isRemembering && shouldTrimContext()) {
                    // Next remove loaded card memories (if any) with top-down priority, one card at a time
                    do {
                        // This matcher relies on its case-sensitivity
                        const cardMemoriesMatch = context.match(/{%@MEM@%([\s\S]+?)%@MEM@%}/);
                        if (!cardMemoriesMatch) {
                            break;
                        }
                        context = context.replace(cardMemoriesMatch[0], (cardMemoriesMatch[0]
                            .replace(cardMemoriesMatch[1], "")
                            // Set the MEM tags to lowercase to avoid repeated future matches
                            .toLowerCase()
                        ));
                    } while (AC.signal.maxChars < (context.length + 3));
                }
                if (shouldTrimContext()) {
                    // If the context is still too long, just trim from the beginning I guess 🤷‍♀️
                    context = context.slice(context.length - AC.signal.maxChars + 1);
                }
            }
            if (isRemembering) {
                // Card memory flags serve no further purpose
                context = (context
                    // Case-insensitivity is crucial here
                    .replace(/(?<={%@MEM@%)\s*/gi, "")
                    .replace(/\s*(?=%@MEM@%})/gi, "")
                    .replace(/{%@MEM@%%@MEM@%}\s?/gi, "")
                    .replaceAll("{%@MEM@%", "{ Memories:\n")
                    .replaceAll("%@MEM@%}", " }")
                );
            }
            if (isGenerating || isCompressing) {
                state.InnerSelf ??= {};
                state.InnerSelf.AC ??= {};
                state.InnerSelf.AC.event = true;
                context = context.replaceAll(isGenerating ? "%@GEN@%" : "%@COM@%", "");
                // Remove any upstream Inner Entity / Inner Self thought task prompt if Inner Entity ran in an earlier slot
                context = context.replace(/<SYSTEM>\s*(?:#\s*OPERATING ENVIRONMENT|##\s*1\)\s*THOUGHT-WRITING FORMAT)[\s\S]*?<\/SYSTEM>\s*/gi, "");
                deactivateInnerEntityThoughtCard();
                const targetTitle = isGenerating ? AC.generation.workpiece.title : AC.compression.vanityTitle;
                if (isCacheEfficient()) {
                    writeOCTaskCard(formatOCTaskPrompt(activeTaskPrompt), targetTitle, TEXT);
                } else {
                    markOCTaskCardActiveNonOC(targetTitle);
                }
            } else {
                deactivateOCTaskCard();
                if (typeof state === "object" && state && state.InnerSelf && state.InnerSelf.AC) {
                    state.InnerSelf.AC.event = false;
                }
            }
            if ((AC.config.operatingMode === "entity") && (AC.config.ECContextHeader)) {
                context = context.replace(/^World Lore:$/m, AC.config.ECContextHeader);
            }
            if (AC.config.containerizeForeignContext && typeof globalThis.AIDStdio?.wrapContextLore === "function") {
                context = globalThis.AIDStdio.wrapContextLore(
                    context,
                    storyCards,
                    { style: "brace" },
                    {
                        isSystemCard: c => {
                            if (!c || typeof c !== "object") return true;
                            if (c.type === SYS_CONFIG_TYPE || c.type === SYS_TASK_TYPE || c.isPinned === true) return true;
                            if (/^(?:SysConfig|SysTask|SysData|SysDict|Test|System|Sys|Config|Debug|Task|Data)$/i.test(String(c.type || "").trim())) return true;
                            const cTitle = String(c.title || "").trim();
                            if (/(?:do\s+not\s+edit|\bsettings\b|\bdiagnostics\b|^Configure\s+\S+|\bHand-?(?:over|out)\b|\brecord\s+data\b|\[sealed\])/i.test(cTitle)) return true;
                            if (/\[sealed\]/i.test(String(c.entry || "") + "\n" + String(c.description || ""))) return true;
                            if (typeof globalThis.AID_CSCP?.isForeignSystemCard === "function" && globalThis.AID_CSCP.isForeignSystemCard(c)) return true;
                            return false;
                        }
                    }
                );
            }
            CODOMAIN.initialize(context);
            function isolateMemories(memoriesText) {
                return (memoriesText
                    .split("\n")
                    .map(memory => cleanSpaces(memory.trim().replace(/^-+\s*/, "")))
                    .filter(memory => (memory !== ""))
                );
            }
            function isAuto(title) {
                return auto.has(title.toLowerCase());
            }
            function promptCompression() {
                isGenerating = false;
                const cardEntryText = (function() {
                    const card = getAutoCard(AC.compression.titleKey);
                    if (card === null) {
                        return null;
                    }
                    const entryLines = formatEntry(card.entry).trimEnd().split("\n");
                    if (Object.is(entryLines[0].trim(), "")) {
                        return "";
                    }
                    for (let i = 0; i < entryLines.length; i++) {
                        entryLines[i] = entryLines[i].trim();
                        if (/[a-zA-Z]$/.test(entryLines[i])) {
                            entryLines[i] += ".";
                        }
                        entryLines[i] += " ";
                    }
                    return entryLines.join("");
                })();
                if (cardEntryText === null) {
                    // Safety measure
                    resetCompressionProperties();
                    return;
                }
                repositionAN();
                if (AC.config.piggybackMode) {
                    const pbType = AC.generation.workpiece.type || "Entity";
                    const pbLimit = AC.generation.workpiece.limit || AC.config.defaultEntryLimit;
                    activeTaskPrompt = [
                        "<SYSTEM>",
                        "# THIS TURN'S STORY CARD FOR " + AC.generation.workpiece.title,
                        "- Type: " + pbType + " (concise structured facts, max " + pbLimit + " chars, never spoil sealed secrets).",
                        "- Begin your reply with this single line wrapped in backticks:",
                        "  (card = `<factual card entry for " + AC.generation.workpiece.title + ">`)",
                        "- Then leave a blank line and continue the story normally.",
                        "</SYSTEM>"
                    ].join("\n");
                    context = context.trimEnd() + "%@GEN@%\n\n" + activeTaskPrompt;
                    isGenerating = true;
                    return;
                }
                activeTaskPrompt = (function() {
                    const memoryConstruct = (function() {
                        if (AC.compression.lastConstructIndex === -1) {
                            for (let i = 0; i < AC.compression.oldMemoryBank.length; i++) {
                                AC.compression.lastConstructIndex = i;
                                const memoryConstruct = buildMemoryConstruct();
                                if ((
                                    (AC.config.memoryCompressionRatio / 10) * AC.compression.responseEstimate
                                ) < memoryConstruct.length) {
                                    return memoryConstruct;
                                }
                            }
                        } else {
                            // The previous card memory compression attempt produced a bad output
                            AC.compression.lastConstructIndex = boundInteger(
                                0, AC.compression.lastConstructIndex + 1, AC.compression.oldMemoryBank.length - 1
                            );
                        }
                        return buildMemoryConstruct();
                    })();
                    // Fill all %{title} placeholders
                    const precursorPrompt = appendCardLanguageDirective(
                        insertTitle(AC.config.compressionPrompt, AC.compression.vanityTitle).trim(),
                        false
                    );
                    const memoryPlaceholderPattern = /(?:[%\$]+\s*|[%\$]*){+\s*memor(y|ies)\s*}+/gi;
                    if (memoryPlaceholderPattern.test(precursorPrompt)) {
                        // Fill all %{memory} placeholders with a selection of pending old memories
                        return precursorPrompt.replace(memoryPlaceholderPattern, memoryConstruct);
                    } else {
                        // Append the partial entry to the end of context
                        return precursorPrompt + "\n\n" + memoryConstruct;
                    }
                })();
                // The "%COM%" substring serves as a temporary delimiter for later context length trucation
                context = context.trimEnd() + "\n\n" + cardEntryText + (
                    [...AC.compression.newMemoryBank, ...AC.compression.oldMemoryBank].join(" ")
                ) + "%@COM@%\n\n" + activeTaskPrompt + "\n\n";
                isCompressing = true;
                return;
            }
            function promptGeneration() {
                repositionAN();
                if (AC.config.piggybackMode) {
                    const pbType = AC.generation.workpiece.type || "Entity";
                    const pbLimit = AC.generation.workpiece.limit || AC.config.defaultEntryLimit;
                    activeTaskPrompt = [
                        "<SYSTEM>",
                        "# THIS TURN'S STORY CARD FOR " + AC.generation.workpiece.title,
                        "- Type: " + pbType + " (concise structured facts, max " + pbLimit + " chars, never spoil sealed secrets).",
                        "- Begin your reply with this single line wrapped in backticks:",
                        "  (card = `<factual card entry for " + AC.generation.workpiece.title + ">`)",
                        "- Then leave a blank line and continue the story normally.",
                        "</SYSTEM>"
                    ].join("\n");
                    context = context.trimEnd() + "%@GEN@%\n\n" + activeTaskPrompt;
                    isGenerating = true;
                    return;
                }
                activeTaskPrompt = (function() {
                    // For context only, remove the title header from this workpiece's partially completed entry
                    const partialEntry = formatEntry(AC.generation.workpiece.entry);
                    const entryPlaceholderPattern = /(?:[%\$]+\s*|[%\$]*){+\s*entry\s*}+/gi;
                    if (entryPlaceholderPattern.test(AC.generation.workpiece.prompt)) {
                        // Fill all %{entry} placeholders with the partial entry
                        return AC.generation.workpiece.prompt.replace(entryPlaceholderPattern, partialEntry);
                    } else {
                        // Append the partial entry to the end of context
                        return AC.generation.workpiece.prompt.trimEnd() + "\n\n" + partialEntry;
                    }
                })();
                // All %{title} placeholders were already filled during this workpiece's initialization
                // The "%GEN%" substring serves as a temporary delimiter for later context length trucation
                context = context.trimEnd() + "%@GEN@%\n\n" + activeTaskPrompt;
                isGenerating = true;
                return;
            }
            function repositionAN() {
                // Move the Author's Note further back in context during card generation (should still be considered)
                const authorsNotePattern = /\s*(\[\s*Author's\s*note\s*:[\s\S]*\])\s*/i;
                const authorsNoteMatch = context.match(authorsNotePattern);
                if (!authorsNoteMatch) {
                    return;
                }
                const leadingSpaces = context.match(/^\s*/)[0];
                context = context.replace(authorsNotePattern, " ").trimStart();
                const recentStoryPattern = /\s*Recent\s*Story\s*:\s*/i;
                if (recentStoryPattern.test(context)) {
                    // Remove author's note from its original position and insert above "Recent Story:\n"
                    context = (context
                        .replace(recentStoryPattern, "\n\n" + authorsNoteMatch[1] + "\n\nRecent Story:\n")
                        .trimStart()
                    );
                } else {
                    context = authorsNoteMatch[1] + "\n\n" + context;
                }
                context = leadingSpaces + context;
                return;
            }
            function sortCandidates() {
                if (AC.database.titles.candidates.length < 2) {
                    return;
                }
                const turnRange = boundInteger(1, maxTurn - minTurn);
                const recencyExponent = Math.log10(turnRange) + 1.85;
                // Sort the database of available title candidates by relevance
                AC.database.titles.candidates.sort((a, b) => {
                    return relevanceScore(b) - relevanceScore(a);
                });
                function relevanceScore(candidate) {
                    // weight = (((turn - minTurn) / (maxTurn - minTurn)) + 1)^(log10(maxTurn - minTurn) + 1.85)
                    return candidate.slice(1).reduce((sum, turn) => {
                        // Apply exponential scaling to give far more weight to recent turns
                        return sum + Math.pow((
                            // The recency weight's exponent scales by log10(turnRange) + 1.85
                            // Shhh don't question it 😜
                            ((turn - minTurn) / turnRange) + 1
                        ), recencyExponent);
                    }, 0);
                }
                return;
            }
            function shouldTrimContext() {
                return (AC.signal.maxChars <= context.length);
            }
            function setCandidateTurnBounds(candidate) {
                // candidate: ["Example Title", 0, 1, 2, 3]
                minTurn = boundInteger(0, minTurn, candidate[1]);
                maxTurn = boundInteger(candidate[candidate.length - 1], maxTurn);
                return;
            }
            break; }
        case "output": {
            // AutoCards was called within the output modifier
            if (typeof state === "object" && state && !(state._aid_fd && state._aid_fd.redirects && state._aid_fd.redirects[2] === "null") && !AC.config.suppressMessages) {
                const ecVer = typeof EC_BUILD_VERSION === "string" ? EC_BUILD_VERSION : "3.2.0";
                const ecGit = typeof EC_BUILD_GIT_HASH === "string" ? EC_BUILD_GIT_HASH : "dev";
                const bootKey = `entity-cards@${ecVer}:${ecGit}`;
                state._aid_boot_toasts ??= {};
                if (!state._aid_boot_toasts[bootKey]) {
                    state._aid_boot_toasts[bootKey] = true;
                    aidEmitToast(ecUi("boot_loaded", "[Entity-Cards] Ver.{version} ({git}) loaded", { version: ecVer, git: ecGit }));
                }
            }
            const ecStdio = globalThis.AIDStdio;
            const ecFdObj = (typeof state === "object" && state?._aid_fd?.ownerMod === "entity-cards" && !state._aid_fd.flushed?.output) ? state._aid_fd : null;
            if (ecFdObj && ecFdObj.allowAiTurn && ecStdio && typeof ecStdio.flushModuleOutput === "function") {
                const outRes = ecStdio.flushModuleOutput("entity-cards", TEXT, {
                    state,
                    info: typeof info === "object" ? info : null,
                    storyCards: Array.isArray(storyCards) ? storyCards : []
                });
                if (outRes.handled) {
                    CODOMAIN.initialize(outRes.text);
                    endTurn();
                    postMessages();
                    break;
                }
            }
            if (!AC.config.doAC) {
                promoteAmnesia();
                if (permitOutput()) {
                    CODOMAIN.initialize(TEXT);
                }
                concludeOutputBlock(null);
                break;
            }

            if (AC.config.showDebugDataSCRawAIEntry) {
                logEvent("OUTPUT: Raw AI Output (TEXT): " + TEXT); //
            }

            const ecOutInterop = collectECInterop({
                phase: "output",
                turn: (typeof info !== "undefined" && Number.isInteger(info?.actionCount)) ? info.actionCount : -1,
                storyCards: (typeof storyCards !== "undefined" && Array.isArray(storyCards)) ? storyCards : [],
                cscp,
                slotUid
            });
            const ecStashedLines = new Map();
            let ecInputText = TEXT;
            if (ecOutInterop.foreignKeepLineMatchers.length > 0 && typeof TEXT === "string") {
                const keepState = Object.create(null);
                const rawLines = TEXT.split("\n");
                ecInputText = rawLines.map((line, idx) => {
                    if (ecOutInterop.foreignKeepLineMatchers.some(fn => fn(line, idx, rawLines, keepState))) {
                        const token = `ECKEEP${idx}TOKEN`;
                        ecStashedLines.set(token, line);
                        return token;
                    }
                    return line;
                }).join("\n");
            }
            let output = 
                Internal.normalizeWhitespaceIf(AC.config.normalizeWhitespaceStory,
                    Internal.trimDelimiterFragIf(AC.config.trimDelimiterFragStory,
                        Internal.trimPhraseFragIf(AC.config.trimPhraseFragStory,
                            Internal.prettifyEmDashesIf(AC.config.prettifyEmDashesStory,
                                Internal.stripAsterisksIf(AC.config.stripAsterisksStory,        
                                    ecInputText
                                )
                            )
                        )
                    )
                );
            if (ecStashedLines.size > 0 && typeof output === "string") {
                output = output.split("\n").map(line => ecStashedLines.has(line.trim()) ? ecStashedLines.get(line.trim()) : line).join("\n");
            }

            if (0 < AC.chronometer.postpone) {
                // Do not capture or replace any outputs during this turn
                promoteAmnesia();
                if (permitOutput()) {
                    CODOMAIN.initialize(output);
                }
            } else if (AC.signal.swapControlCards) {
                if (permitOutput()) {
                    CODOMAIN.initialize(output);
                }
            } else if (isPendingGeneration() && AC.config.piggybackMode) {
                const rawSourceText = (typeof text === "string" && text) ? text : TEXT;
                let strippedOut = String(rawSourceText || "").replace(/\r\n/g, "\n");
                let extractedBody = "";
                strippedOut = strippedOut.replace(
                    /```[a-z0-9_-]*\s*\n([ \t]*[`'"\u2018\u201C*]*[\(\[][ \t]*card\s*[:=][\s\S]{8,2200}?)\n[ \t]*```/gi,
                    "$1"
                );
                const pbPatterns = [
                    /[ \t]*[`"'\u2018\u201C*]*\(\s*card\s*[:=]\s*`([^`]{8,2200})`\s*\)[`"'\u2019\u201D*]*[ \t]*(?:\n+)?/i,
                    /[ \t]*[`"'\u2018\u201C*]*\(\s*card\s*[:=]\s*["\u201C]([^"\u201D]{8,2200})["\u201D]\s*\)[`"'\u2019\u201D*]*[ \t]*(?:\n+)?/i,
                    /[ \t]*[`"'\u2018\u201C*]*\(\s*card\s*[:=]\s*['\u2018]([\s\S]{8,2200}?)['\u2019]\s*\)[`"'\u2019\u201D*]*[ \t]*(?:\n+)?/i,
                    /(?:^|\n)[ \t]*[`"'\u2018\u201C*]*\(\s*card\s*[:=]\s*([^\n\)]{8,2200})\s*\)[`"'\u2019\u201D*]*[ \t]*(?:\n+)?/i
                ];
                for (const rx of pbPatterns) {
                    const m = strippedOut.match(rx);
                    if (m && m[1]) {
                        extractedBody = String(m[1]).trim()
                            .replace(/^[`"'\u201C\u2018*]+/, "")
                            .replace(/[`"'\u201D\u2019)*]+$/, "")
                            .trim();
                        strippedOut = strippedOut.replace(rx, "").trimStart();
                        break;
                    }
                }
                deactivateOCTaskCard();
                const wpTitle = AC.generation.workpiece.title;
                const wpType = AC.generation.workpiece.type;
                const wpKeys = AC.generation.workpiece.keys;
                const wpLimit = AC.generation.workpiece.limit;
                const wpDesc = AC.generation.workpiece.description;
                AC.generation.workpiece = O.s({});
                AC.generation.completed = 0;
                AC.chronometer.amnesia = 0;
                if (extractedBody) {
                    const limitLen = wpLimit || AC.config.defaultEntryLimit || 700;
                    const clipped = extractedBody.length > limitLen ? limitString(extractedBody, limitLen) : extractedBody;
                    const baseDesc = "{updates: " + Boolean(AC.config.defaultCardsDoMemoryUpdates) + ", limit: " + (AC.config.defaultMemoryLimit || 3200) + "}";
                    const savedKeys = extractKeyTag(wpDesc);
                    constructCard(O.f({
                        type: wpType,
                        title: wpTitle,
                        keys: wpKeys,
                        entry: Internal.SCContainerWrap(clipped),
                        description: savedKeys.length > 0 ? upsertKeyTag(baseDesc, savedKeys) : baseDesc
                    }), newCardIndex());
                    notify("\"" + wpTitle + "\" was successfully added to your story cards!");
                }
                if (permitOutput()) {
                    CODOMAIN.initialize(strippedOut || output);
                }
            } else if (isPendingGeneration()) {
                if (AC.config.showDebugDataSCRawAIEntry) {
                    logEvent("Raw AI Output (isPendingGeneration): " + TEXT);
                }
                const rawSourceText = (typeof text === "string" && text) ? text : TEXT;
                const textClone = Internal.prettifyEmDashes(rawSourceText).replace(/\*/g,"");

                AC.chronometer.amnesia = 0;
                AC.generation.completed++;
                const generationsRemaining = (function() {
                    if (AC.config.rawAIResponseMode) {
                        const beginSentinel = AC.config.SCContainerAIBeginSentinel || "ENTITY_BEGIN";
                        const endSentinel = AC.config.SCContainerAIEndSentinel || "ENTITY_END";
                        const hasSentinel = (beginSentinel !== "" && TEXT.includes(beginSentinel))
                            || (endSentinel !== "" && TEXT.includes(endSentinel));
                        const schemaKeyPattern = "entity|type|category|role|mbti|appearance|personality|description|drive|secrets|scene_dynamics|reach|powers_or_risk|key_actors|atmosphere|key_locations|key_points|connections|agenda|status|stakes|bearer|physical|function|rules|stance|true_agenda|public_face";
                        const hasYamlKey = new RegExp(`(?:^|\\n)\\s*[-—–]?\\s*(?:${schemaKeyPattern})\\s*:`, "i").test(TEXT);

                        const cardTitle = AC.generation.workpiece.title;
                        const explicitType = AC.generation.workpiece.explicitType;

                        // Discard story prose fallbacks on ANY turn if the AI ignored directives and output pure narration without sentinels or YAML keys
                        if (!hasSentinel && !hasYamlKey) {
                            if (AC.config.showDebugDataSCRawAIEntry) {
                                logEvent("outputModifier: Discarded narrative prose output during entity card generation");
                            }
                            return skip(estimateRemainingGens());
                        }

                        let sawEndSentinel = false;
                        if (endSentinel !== "") {
                            const endSentinelEscaped = Internal.escapeRegExp(endSentinel);
                            const endSentinelRx = new RegExp("(?:\\n[\\s#*>`_\\-]*|\\s*)" + endSentinelEscaped + "[\\s\\S]*$", "i");
                            if (endSentinelRx.test(TEXT) || endSentinelRx.test(AC.generation.workpiece.entry)) {
                                sawEndSentinel = true;
                            }
                        }

                        // Strip any narrative preamble before beginSentinel in incoming TEXT
                        let incomingClean = TEXT;
                        if (beginSentinel !== "") {
                            const bIdx = incomingClean.toUpperCase().indexOf(beginSentinel.toUpperCase());
                            if (bIdx !== -1) {
                                incomingClean = incomingClean.slice(bIdx);
                            }
                        }

                        // Helper to parse an entry/chunk into ordered YAML key->block pairs while preserving multi-line list items
                        const knownSchemaKeys = new Set(schemaKeyPattern.split("|"));
                        function extractYamlBlocks(rawChunk, allowLeadingContinuation) {
                            let cleaned = String(rawChunk || "");
                            if (endSentinel !== "") {
                                const endRx = new RegExp("(?:\\n[\\s#*>`_\\-]*|\\s*)" + Internal.escapeRegExp(endSentinel) + "[\\s\\S]*$", "i");
                                cleaned = cleaned.replace(endRx, "");
                            }
                            if (beginSentinel !== "") {
                                const beginGlobalRx = new RegExp(Internal.escapeRegExp(beginSentinel) + "[*`\\s]*", "gi");
                                cleaned = cleaned.replace(beginGlobalRx, "\n");
                            }
                            cleaned = cleaned
                                .replace(/^\s*(?:```|''')(?:yaml)?\s*/gmi, "")
                                .replace(/\s*(?:```|''')\s*$/gmi, "")
                                .replace(/\s*\/\/[^\n]*\n/gm, "")
                                .replace(/(?<=\d)"/g, "")
                                .replace(/^[—–]\s*/gm, "- ")
                                .replace(/\s*-\s+(?=[^\n]+:)/g, "\n- ");

                            const lines = cleaned.split(/\r?\n/);
                            const blocks = [];
                            let leadingContinuation = "";

                            for (let line of lines) {
                                const trimmed = line.trim();
                                if (!trimmed) continue;

                                const keyMatch = trimmed.match(/^([-—–]?\s*)([a-z_][a-z0-9_ ]*)\s*:\s*(.*)$/i);
                                if (keyMatch) {
                                    const hasBullet = keyMatch[1].trim().length > 0;
                                    const keyCandidate = keyMatch[2].trim().toLowerCase();
                                    const isTopLevelKey = knownSchemaKeys.has(keyCandidate) || (!hasBullet && blocks.length > 0 && !["key_locations", "key_points"].includes(blocks[blocks.length - 1].key));
                                    if (isTopLevelKey) {
                                        blocks.push({ key: keyCandidate, text: trimmed });
                                        continue;
                                    }
                                }

                                if (blocks.length > 0) {
                                    if (/^[-—–]\s+/.test(trimmed)) {
                                        blocks[blocks.length - 1].text += "\n" + trimmed;
                                    } else if (!/[.!?]["']?$/.test(blocks[blocks.length - 1].text)) {
                                        blocks[blocks.length - 1].text += " " + trimmed;
                                    }
                                } else if (allowLeadingContinuation) {
                                    leadingContinuation += (leadingContinuation ? " " : "") + trimmed;
                                }
                            }
                            return { blocks, leadingContinuation };
                        }

                        const existingParsed = extractYamlBlocks(AC.generation.workpiece.entry, false);
                        const incomingParsed = extractYamlBlocks(incomingClean, true);

                        const fieldMap = new Map();
                        for (const b of existingParsed.blocks) {
                            fieldMap.set(b.key, b.text);
                        }
                        if (!fieldMap.has("entity") && cardTitle) {
                            fieldMap.set("entity", `entity: ${cardTitle}`);
                        }
                        if (!fieldMap.has("type") && explicitType) {
                            fieldMap.set("type", `type: ${explicitType}`);
                        }

                        let addedOrGrew = false;
                        if (incomingParsed.leadingContinuation && existingParsed.blocks.length > 0) {
                            const lastKey = existingParsed.blocks[existingParsed.blocks.length - 1].key;
                            if (lastKey !== "entity" && lastKey !== "type") {
                                const prevVal = fieldMap.get(lastKey) || "";
                                if (!prevVal.includes(incomingParsed.leadingContinuation)) {
                                    fieldMap.set(lastKey, (prevVal + " " + incomingParsed.leadingContinuation).trim());
                                    addedOrGrew = true;
                                }
                            }
                        }

                        for (const b of incomingParsed.blocks) {
                            if (!fieldMap.has(b.key)) {
                                fieldMap.set(b.key, b.text);
                                addedOrGrew = true;
                            } else {
                                const prev = fieldMap.get(b.key);
                                if (b.text.length > prev.length) {
                                    fieldMap.set(b.key, b.text);
                                    addedOrGrew = true;
                                }
                            }
                        }

                        let mergedBody = Array.from(fieldMap.values()).join("\n");

                        // Clean up sentence/delimiter fragments and remove asterisks
                        mergedBody =
                            Internal.normalizeWhitespace(
                                Internal.trimPhraseFragIf(AC.config.trimPhraseFragCards,
                                    Internal.trimDelimiterFragIf(AC.config.trimDelimiterFragCards,
                                        Internal.prettifyEmDashesIf(AC.config.prettifyEmDashesCards,
                                            Internal.stripAsterisksIf(AC.config.stripAsterisksCards,
                                                mergedBody
                                            )
                                        )
                                    )
                                )
                            );

                        // Define the regular expression for entity type detection (bullet-agnostic, quote-tolerant)
                        const entityTypeRegex = /(?:^|\n)[-—–]?\s*Type:\s*["']?([^,\n"']+)/mi;
                        const entityTypeMatch = mergedBody.match(entityTypeRegex);
                        const entityType = AC.generation.workpiece.explicitType || ((AC.config.autoTypeCards && entityTypeMatch) ? entityTypeMatch[1].trim() : (AC.generation.workpiece.type || AC.config.defaultCardType));

                        // Check if the entity has finished:
                        // 1) Explicit end sentinel seen
                        // 2) Completed Description field
                        // 3) Model stalled on continuation turn (completed >= 2, no new YAML fields added, and already has >= 4 valid YAML fields)
                        const hasFinishedDescription = /(?:^|\n)[-—–]?\s*Description:\s*[\s\S]+?[\.!\?]["']?\s*$/i.test(mergedBody.trim());
                        const stalledWithValidCard = (AC.generation.completed >= 2 && !addedOrGrew && fieldMap.size >= 4);

                        if (sawEndSentinel || hasFinishedDescription || stalledWithValidCard) {
                            AC.generation.workpiece.entry = mergedBody;
                            try { AC.generation.workpiece.type = entityType; } catch (_) {}
                            return 0;
                        }

                        // Check that we're not overflowing the entry limit
                        const entrySize = mergedBody.length - Internal.SCContainerSentinelSize();
                        const maxEntrySize = AC.generation.workpiece.limit || AC.config.defaultEntryLimit;
                        if (entrySize > maxEntrySize) {
                            AC.generation.workpiece.entry = mergedBody;
                            try { AC.generation.workpiece.type = entityType; } catch (_) {}
                            return 0;
                        }

                        // Preserve beginSentinel at the top of workpiece.entry while continuation turns remain
                        AC.generation.workpiece.entry = (beginSentinel !== "")
                            ? `${beginSentinel}\n${mergedBody}\n`
                            : `${mergedBody}\n`;
                        return skip(estimateRemainingGens());
                    }

                    // NOT! AI RAW RESPONSE MODE:

                    if (
                        textClone.includes("\"")
                        || /(?<=^|\s|—|\(|\[|{)sa(ys?|id)(?=\s|\.|\?|!|,|;|—|\)|\]|}|$)/i.test(textClone)
                    ) {
                        // Discard full outputs containing "say" or quotations
                        // To build coherent entries, the AI must not attempt to continue the story
                        //logEvent("outputModifier: Doing a Skip"); //
                        return skip(estimateRemainingGens());
                    }

                    const oldSentences = (splitBySentences(formatEntry(AC.generation.workpiece.entry))
                        .map(sentence => sentence.trim())
                        .filter(sentence => (2 < sentence.length))
                    );
                    // No response processing if rawAIResponseMode.
                    const seenSentences = new Set();
                    const entryAddition = AC.config.rawAIResponseMode ? textClone : splitBySentences(textClone
                        .replace(/[\*_~]/g, "")
                        .replace(/:+/g, "#")
                        .replace(/\s+/g, " ")
                    ).map(sentence => (sentence
                        .trim()
                        .replace(/^-+\s*/, "")
                    )).filter(sentence => (
                        // Remove empty strings
                        (sentence !== "")
                        // Remove colon ":" headers or other stinky symbols because me no like 😠
                        && !/[#><@]/.test(sentence)
                        // Remove previously repeated sentences
                        && !oldSentences.some(oldSentence => (0.75 < similarityScore(oldSentence, sentence)))
                        // Remove repeated sentences from within entryAddition itself
                        && ![...seenSentences].some(seenSentence => (0.75 < similarityScore(seenSentence, sentence)))
                        // Simply ensure this sentence is henceforth unique
                        && seenSentences.add(sentence)
                    )).join(" ").trim() + " ";
                    if (entryAddition === " ") {
                        return skip(estimateRemainingGens());
                    } else if (
                        /^{title:[\s\S]*?}$/.test(AC.generation.workpiece.entry.trim())
                        && (AC.generation.workpiece.entry.length < 111)
                    ) {
                        AC.generation.workpiece.entry += "\n" + entryAddition;
                    } else {
                        AC.generation.workpiece.entry += entryAddition;
                    }
                    if (AC.generation.workpiece.limit < AC.generation.workpiece.entry.length) {
                        let truncatedEntry = AC.generation.workpiece.entry.trimEnd();
                        // For raw mode, just limit the entry to prevent overflow.
                        if (AC.config.rawAIResponseMode) {
                            AC.generation.workpiece.entry = limitString(
                                AC.generation.workpiece.entry, AC.generation.workpiece.limit
                            );
                        } else {
                            let exit = false;
                            const sentences = splitBySentences(truncatedEntry);
                            for (let i = sentences.length - 1; 0 <= i; i--) {
                                if (!sentences[i].includes("\n")) {
                                    sentences.splice(i, 1);
                                    truncatedEntry = sentences.join("").trimEnd();
                                    if (truncatedEntry.length <= AC.generation.workpiece.limit) {
                                        break;
                                    }
                                    continue;
                                }
                                // Lines only matter for initial entries provided via AutoCards().API.generateCard
                                const lines = sentences[i].split("\n");
                                for (let j = lines.length - 1; 0 <= j; j--) {
                                    lines.splice(j, 1);
                                    sentences[i] = lines.join("\n");
                                    truncatedEntry = sentences.join("").trimEnd();
                                    if (truncatedEntry.length <= AC.generation.workpiece.limit) {
                                        // Exit from both loops
                                        exit = true;
                                        break;
                                    }
                                }
                                if (exit) {
                                    break;
                                }
                            }
                        }
                        if (truncatedEntry.length < 150) {
                            // Disregard the previous sentence/line-based truncation attempt
                            AC.generation.workpiece.entry = limitString(
                                AC.generation.workpiece.entry, AC.generation.workpiece.limit
                            );
                            // Attempt to remove the last word/fragment
                            truncatedEntry = AC.generation.workpiece.entry.replace(/\s*\S+$/, "");
                            if (150 <= truncatedEntry) {
                                AC.generation.workpiece.entry = truncatedEntry;
                            }
                        } else {
                            AC.generation.workpiece.entry = truncatedEntry;
                        }
                        return 0;
                    } else if ((AC.generation.workpiece.limit - 50) <= AC.generation.workpiece.entry.length) {
                        AC.generation.workpiece.entry = AC.generation.workpiece.entry.trimEnd();
                        return 0;
                    }
                    function skip(remaining) {
                        if (AC.generation.permitted <= AC.generation.completed) {
                            AC.generation.workpiece.entry = AC.generation.workpiece.entry.trimEnd();
                            return 0;
                        }
                        return remaining;
                    }
                    function estimateRemainingGens() {
                        const responseEstimate = estimateResponseLength();
                        if (responseEstimate === -1) {
                            return 1;
                        }
                        const remaining = boundInteger(1, Math.round(
                            (150 + AC.generation.workpiece.limit - AC.generation.workpiece.entry.length) / responseEstimate
                        ));
                        if (AC.generation.permitted === 34) {
                            AC.generation.permitted = boundInteger(6, Math.floor(3.5 * remaining), 32);
                        }
                        return remaining;
                    }
                    return skip(estimateRemainingGens());
                })();
                postOutputMessage(textClone, AC.generation.completed / Math.min(
                    AC.generation.permitted,
                    AC.generation.completed + generationsRemaining
                ));
                if (generationsRemaining <= 0) {
                    deactivateOCTaskCard();
                    const rawModeEmptyBody = AC.config.rawAIResponseMode && ((function() {
                        let bodyCheck = String(AC.generation.workpiece.entry || "").trim();
                        if (AC.config.SCContainerAIBeginSentinel !== "") {
                            bodyCheck = bodyCheck.replace(new RegExp("^[\\s\\S]*" + Internal.escapeRegExp(AC.config.SCContainerAIBeginSentinel) + "[*`\\s]*", "i"), "");
                        }
                        if (AC.config.SCContainerAIEndSentinel !== "") {
                            bodyCheck = bodyCheck.replace(new RegExp("(?:\\n[\\s#*>`_\\-]*|\\s*)" + Internal.escapeRegExp(AC.config.SCContainerAIEndSentinel) + "[\\s\\S]*$", "i"), "");
                        }
                        bodyCheck = bodyCheck.replace(/^\s*(?:entity|type)\s*:[^\n]*$/gmi, "").trim();
                        return bodyCheck === "";
                    })());
                    if (rawModeEmptyBody) {
                        notify("Failed to generate structured card for \"" + AC.generation.workpiece.title + "\"; please retry.");
                    } else {
                        notify("\"" + AC.generation.workpiece.title + "\" was successfully added to your story cards!");
                        constructCard(O.f({
                            type: AC.generation.workpiece.type,
                            title: AC.generation.workpiece.title,
                            keys: AC.generation.workpiece.keys,
                            entry: Internal.SCContainerWrap((function() {
                                if (AC.config.SCContainerize) {
                                    let cleanEntry = AC.generation.workpiece.entry.trim();
                                    if (AC.config.SCContainerAIBeginSentinel !== "") {
                                        const beginSentinelEscaped = Internal.escapeRegExp(AC.config.SCContainerAIBeginSentinel);
                                        const beginSentinelRx = new RegExp("^[\\s\\S]*" + beginSentinelEscaped + "[*`\\s]*", "i");
                                        cleanEntry = cleanEntry.replace(beginSentinelRx, "");
                                    }
                                    if (AC.config.SCContainerAIEndSentinel !== "") {
                                        const endSentinelEscaped = Internal.escapeRegExp(AC.config.SCContainerAIEndSentinel);
                                        const endSentinelRx = new RegExp("(?:\\n[\\s#*>`_\\-]*|\\s*)" + endSentinelEscaped + "[\\s\\S]*$", "i");
                                        cleanEntry = cleanEntry.replace(endSentinelRx, "");
                                    }
                                    // Strip leading code fences (```yaml or ``` or '''yaml or ''')
                                    cleanEntry = cleanEntry.replace(/^\s*(?:```|''')(?:yaml)?\s*/i, "");
                                    // Strip trailing code fences
                                    cleanEntry = cleanEntry.replace(/\s*(?:```|''')\s*$/i, "");
                                    // Normalize em-dash / en-dash bullets
                                    cleanEntry = cleanEntry.replace(/^[—–]\s*/gm, "- ");
                                    cleanEntry = cleanEntry.trim();
                                    const headerBase = splitTitleComment(AC.generation.workpiece.title).baseTitle || AC.generation.workpiece.title;
                                    const titleHeader = "{title: " + headerBase + "}";
                                    return titleHeader + "\n" + cleanEntry;
                                }
                                if (!AC.config.bulletedListMode) {
                                    return AC.generation.workpiece.entry;
                                }
                                const sentences = splitBySentences(
                                    formatEntry(
                                        AC.generation.workpiece.entry.replace(/\s+/g, " ")
                                    ).replace(/:+/g, "#")
                                ).map(sentence => {
                                    sentence = (sentence
                                        .replaceAll("#", ":")
                                        .trim()
                                        .replace(/^-+\s*/, "")
                                    );
                                    if (sentence.length < 12) {
                                        return sentence;
                                    } else {
                                        return "\n- " + sentence.replace(/\s*[\.\?!]+$/, "");
                                    }
                                });
                                const titleHeader = "{title: " + AC.generation.workpiece.title + "}";
                                if (sentences.every(sentence => (sentence.length < 12))) {
                                    const sentencesJoined = sentences.join(" ").trim();
                                    if (sentencesJoined === "") {
                                        return titleHeader;
                                    } else {
                                        return limitString(titleHeader + "\n" + sentencesJoined, 2000);
                                    }
                                }
                                for (let i = sentences.length - 1; 0 <= i; i--) {
                                    const bulletedEntry = cleanSpaces(titleHeader + sentences.join(" ")).trimEnd();
                                    if (bulletedEntry.length <= 2000) {
                                        return bulletedEntry;
                                    }
                                    if (sentences.length === 1) {
                                        break;
                                    }
                                    sentences.splice(i, 1);
                                }
                                return limitString(AC.generation.workpiece.entry, 2000);
                            })()),
                            description: AC.generation.workpiece.description,
                        }), newCardIndex());
                        try {
                            AC.generation.lastConstructed = {
                                title: AC.generation.workpiece.title,
                                turn: getTurn()
                            };
                        } catch (_) {}
                    }
                    AC.generation.cooldown = AC.config.addCardCooldown;
                    AC.generation.completed = 0;
                    AC.generation.permitted = 34;
                    AC.generation.workpiece = O.f({});
                    clearTransientTitles();
                }
            } else if (isPendingCompression()) {
                const textClone = Internal.prettifyEmDashes(text);
                AC.chronometer.amnesia = 0;
                AC.compression.completed++;
                const compressionsRemaining = (function() {
                    const newMemory = (textClone
                        // Remove some dumb stuff
                        .replace(/^[\s\S]*:/g, "")
                        .replace(/[\*_~#><@\[\]{}`\\]/g, " ")
                        // Remove bullets
                        .trim().replace(/^-+\s*/, "").replace(/\s*-+$/, "").replace(/\s*-\s+/g, " ")
                        // Condense consecutive whitespace
                        .replace(/\s+/g, " ")
                    );
                    const badStreak = (typeof state === "object" && state && Number.isInteger(state._ac_comp_bad_streak))
                        ? state._ac_comp_bad_streak
                        : 0;
                    if (((AC.compression.oldMemoryBank.length - 1) <= AC.compression.lastConstructIndex)
                        || (AC.compression.completed >= 12)
                        || (badStreak >= 2)) {
                        // Terminate this compression cycle cleanly (final chunk or retry cap hit)
                        if (newMemory.trim() !== "") {
                            AC.compression.newMemoryBank.push(newMemory);
                        }
                        if (typeof state === "object" && state) state._ac_comp_bad_streak = 0;
                        return 0;
                    } else if ((newMemory.trim() !== "") && (newMemory.length < buildMemoryConstruct().length)) {
                        // Good output, preserve and then proceed onwards
                        AC.compression.oldMemoryBank.splice(0, AC.compression.lastConstructIndex + 1);
                        AC.compression.lastConstructIndex = -1;
                        AC.compression.newMemoryBank.push(newMemory);
                        if (typeof state === "object" && state) state._ac_comp_bad_streak = 0;
                    } else {
                        // Bad output, discard and try again (bounded by retry cap above)
                        AC.compression.responseEstimate += 200;
                        if (typeof state === "object" && state) state._ac_comp_bad_streak = badStreak + 1;
                    }
                    return boundInteger(1, joinMemoryBank(AC.compression.oldMemoryBank).length) / AC.compression.responseEstimate;
                })();
                postOutputMessage(textClone, AC.compression.completed / (AC.compression.completed + compressionsRemaining));
                if (compressionsRemaining <= 0) {
                    deactivateOCTaskCard();
                    const card = getAutoCard(AC.compression.titleKey);
                    if (card === null) {
                        notify(
                            "Failed to apply summarized memories for \"" + AC.compression.vanityTitle + "\" due to a missing or invalid AC card title header!"
                        );
                    } else {
                        const memoryHeaderMatch = card.description.match(
                            /(?<={\s*updates?\s*:[\s\S]*?,\s*limits?\s*:[\s\S]*?})[\s\S]*$/i
                        );
                        if (memoryHeaderMatch) {
                            // Apply FIFO fallback trim if still over limit, and set per-card cooldown to prevent compression loops
                            const limitMatch = card.description.match(/limits?\s*:\s*(\d+)\s*}/i);
                            const cardLimit = limitMatch
                                ? validateMemoryLimit(parseInt(limitMatch[1], 10))
                                : AC.config.defaultMemoryLimit;
                            const finalBank = AC.compression.newMemoryBank.filter(Boolean);
                            let joined = finalBank.length > 0 ? joinMemoryBank(finalBank) : "";
                            let trimmedCount = 0;
                            while (finalBank.length > 1 && joined.length > cardLimit) {
                                finalBank.shift();
                                trimmedCount++;
                                joined = joinMemoryBank(finalBank);
                            }
                            if (joined.length > cardLimit || trimmedCount > 0) {
                                if (typeof state === "object" && state) {
                                    state._ac_comp_cooldowns ??= {};
                                    state._ac_comp_cooldowns[String(AC.compression.titleKey || "").toLowerCase()] = getTurn() + 15;
                                }
                            }
                            notify("Memories for \"" + AC.compression.vanityTitle + "\" were successfully summarized!" + (trimmedCount > 0 ? ` (trimmed ${trimmedCount} oldest)` : ""));
                            card.description = card.description.replace(memoryHeaderMatch[0], (
                                joined ? ("\n" + joined) : ""
                            ));
                        } else {
                            notify(
                                "Failed to apply summarizes memories for \"" + AC.compression.vanityTitle + "\" due to a missing or invalid AC card memory header!"
                            );
                        }
                    }
                    if (typeof state === "object" && state) state._ac_comp_bad_streak = 0;
                    resetCompressionProperties();
                } else if (AC.compression.completed === 1) {
                    notify("Summarizing excess memories for \"" + AC.compression.vanityTitle + "\"");
                }
                function joinMemoryBank(memoryBank) {
                    return cleanSpaces("- " + memoryBank.join("\n- "));
                }
            } else if (permitOutput()) {
                CODOMAIN.initialize(output);
            }
            concludeOutputBlock(null);
            function postOutputMessage(textClone, ratio) {
                if (!permitOutput()) {
                    // Do nothing
                } else if (0.5 < similarityScore(textClone, output)) {
                    // To improve Auto-Cards' compatability with other scripts, I only bother to replace the output text when the original and new output texts have a similarity score above a particular threshold. Otherwise, I may safely assume the output text has already been replaced by another script and thus skip this step.
                    const workpiece = AC.generation.workpiece;
                    const isComp = isPendingCompression();
                    const cardTitle = (workpiece && workpiece.title) ? workpiece.title : (AC.compression.vanityTitle || AC.compression.titleKey || "");
                    const cardType = (workpiece && (workpiece.explicitType || workpiece.type)) ? (workpiece.explicitType || workpiece.type) : "";
                    const typeLabel = cardType ? ` [${cardType}]` : "";
                    const percent = Math.round(ratio * 100);

                    if (percent >= 100) {
                        const doneLabel = isComp
                            ? (cardTitle
                                ? ecUi("comp_done", 'Compressed memories for "{title}" (100%)!', { title: cardTitle })
                                : ecUi("comp_done_generic", "Compressed card memories (100%)!"))
                            : (cardTitle
                                ? ecUi("gen_done", 'Generated "{title}"{type} (100%): Card added to Story Cards!', { title: cardTitle, type: typeLabel })
                                : ecUi("gen_done_generic", "Generated Story Card (100%)!"));

                        if (AC.config.progressDisplay === "toast") {
                            aidEmitToast(aidFormatToast("EC", isComp ? "COMP" : "GEN", cardTitle || "", ecUi("ready_next", "[Entity-Cards] {done} Ready for your next action.", { done: doneLabel })));
                            CODOMAIN.initialize("\n");
                        } else {
                            CODOMAIN.initialize(
                                getPrecedingNewlines() + ecUi("inline_next", ">>> {done} You may now take your next action (Do, Say, Story). <<<", { done: doneLabel }) + "\n\n"
                            );
                        }
                    } else {
                        const prefix = cardTitle
                            ? (isComp
                                ? ecUi("compressing_prefix", 'Compressing "{title}"{type}: ', { title: cardTitle, type: typeLabel })
                                : ecUi("generating_prefix", 'Generating "{title}"{type}: ', { title: cardTitle, type: typeLabel }))
                            : "";
                        if (AC.config.progressDisplay === "toast") {
                            aidEmitToast(aidFormatToast("EC", "PROG", cardTitle || "", ecUi("progress_toast", "[Entity-Cards] {prefix}Progress: {percent}% (Click Continue)", { prefix, percent })));
                            CODOMAIN.initialize("\n");
                        } else {
                            CODOMAIN.initialize(
                                getPrecedingNewlines() + ecUi("progress_inline", '>>> {prefix}please select "continue" ({percent}%) <<<', { prefix, percent }) + "\n\n"
                            );
                        }
                    }
                } else {
                    CODOMAIN.initialize(output);
                }
                return;
            }
            break; }
        default: {
            CODOMAIN.initialize(TEXT);
            break; }
        }
        // Get an individual story card reference via titleKey
        function getAutoCard(titleKey) {
            return Internal.getCard(card => Internal.SCContainerUnwrap(card.entry).toLowerCase().startsWith("{title: " + titleKey + "}"));
        }
        function buildMemoryConstruct() {
            return (AC.compression.oldMemoryBank
                .slice(0, AC.compression.lastConstructIndex + 1)
                .join(" ")
            );
        }
        // Estimate the average AI response char count based on recent continue outputs
        function estimateResponseLength() {
            if (!Array.isArray(history) || (history.length === 0)) {
                return -1;
            }
            const charCounts = [];
            for (let i = 0; i < history.length; i++) {
                const action = readPastAction(i);
                if ((action.type === "continue") && !action.text.includes("<<<")) {
                    charCounts.push(action.text.length);
                }
            }
            if (charCounts.length < 7) {
                if (charCounts.length === 0) {
                    return -1;
                } else if (charCounts.length < 4) {
                    return boundInteger(350, charCounts[0]);
                }
                charCounts.splice(3);
            }
            return boundInteger(175, Math.floor(
                charCounts.reduce((sum, charCount) => {
                    return sum + charCount;
                }, 0) / charCounts.length
            ));
        }
        // Evalute how similar two strings are on the range [0, 1]
        function similarityScore(strA, strB) {
            if (strA === strB) {
                return 1;
            }
            // Normalize both strings for further comparison purposes
            const [cleanA, cleanB] = [strA, strB].map(str => limitString((str
                .replace(/[0-9\s]/g, " ")
                .trim()
                .replace(/  +/g, " ")
                .toLowerCase()
            ), 1400));
            if (cleanA === cleanB) {
                return 1;
            }
            // Compute the Levenshtein distance
            const [lengthA, lengthB] = [cleanA, cleanB].map(str => str.length);
            // I love DP ❤️ (dynamic programming)
            const dp = Array(lengthA + 1).fill(null).map(() => Array(lengthB + 1).fill(0));
            for (let i = 0; i <= lengthA; i++) {
                dp[i][0] = i;
            }
            for (let j = 0; j <= lengthB; j++) {
                dp[0][j] = j;
            }
            for (let i = 1; i <= lengthA; i++) {
                for (let j = 1; j <= lengthB; j++) {
                    if (cleanA[i - 1] === cleanB[j - 1]) {
                        // No cost if chars match, swipe right 😎
                        dp[i][j] = dp[i - 1][j - 1];
                    } else {
                        dp[i][j] = Math.min(
                            // Deletion
                            dp[i - 1][j] + 1,
                            // Insertion
                            dp[i][j - 1] + 1,
                            // Substitution
                            dp[i - 1][j - 1] + 1
                        );
                    }
                }
            }
            // Convert distance to similarity score (1 - (distance / maxLength))
            return 1 - (dp[lengthA][lengthB] / Math.max(lengthA, lengthB));
        }
        function splitBySentences(prose) {
            // Don't split sentences on honorifics or abbreviations such as "Mr.", "Mrs.", "etc."
            return (prose
                .replace(new RegExp("(?<=\\s|\"|\\(|—|\\[|'|{|^)(?:" + ([...Words.honorifics, ...Words.abbreviations]
                    .map(word => word.replace(".", ""))
                    .join("|")
                ) + ")\\.", "gi"), "$1%@%")
                .split(/(?<=[\.\?!:]["\)'\]}]?\s+)(?=[^\p{Ll}\s])/u)
                .map(sentence => sentence.replaceAll("%@%", "."))
            );
        }
        function formatEntry(partialEntry) {
            const unwrappedSC = Internal.SCContainerUnwrap(partialEntry);
            if (AC.config.rawAIPromptMode) {
                return unwrappedSC;
            }
            const cleanedEntry = cleanSpaces(unwrappedSC
                .replace(/^{title:[\s\S]*?}/, "")
                .replace(/[#><@*_~]/g, "")
                .trim()
            ).replace(/(?<=^|\n)-+\s*/g, "");
            if (cleanedEntry === "") {
                return "";
            } else {
                return cleanedEntry + " ";
            }
        }
        // Resolve malformed em dashes (common AI cliche)
        /* function prettifyEmDashes(str) {
            return str.replace(/(?<!^\s*)(?: - | ?– ?)(?!\s*$)/g, "—");
        }
            */
    }
    function hoistConst() { return (class Const {
        // This helps me debug stuff uwu
        #constant;
        constructor(...args) {
            if (args.length !== 0) {
                this.constructor.#throwError([[(args.length === 1), "Const cannot be instantiated with a parameter"], ["Const cannot be instantiated with parameters"]]);
            } else {
                O.f(this);
                return this;
            }
        }
        declare(...args) {
            if (args.length !== 0) {
                this.constructor.#throwError([[(args.length === 1), "Instances of Const cannot be declared with a parameter"], ["Instances of Const cannot be declared with parameters"]]);
            } else if (this.#constant === undefined) {
                this.#constant = null;
                return this;
            } else if (this.#constant === null) {
                this.constructor.#throwError("Instances of Const cannot be redeclared");
            } else {
                this.constructor.#throwError("Instances of Const cannot be redeclared after initialization");
            }
        }
        initialize(...args) {
            if (args.length !== 1) {
                this.constructor.#throwError([[(args.length === 0), "Instances of Const cannot be initialized without a parameter"], ["Instances of Const cannot be initialized with multiple parameters"]]);
            } else if (this.#constant === null) {
                this.#constant = [args[0]];
                return this;
            } else if (this.#constant === undefined) {
                this.constructor.#throwError("Instances of Const cannot be initialized before declaration");
            } else {
                this.constructor.#throwError("Instances of Const cannot be reinitialized");
            }
        }
        read(...args) {
            if (args.length !== 0) {
                this.constructor.#throwError([[(args.length === 1), "Instances of Const cannot be read with a parameter"], ["Instances of Const cannot read with any parameters"]]);
            } else if (Array.isArray(this.#constant)) {
                return this.#constant[0];
            } else if (this.#constant === null) {
                this.constructor.#throwError("Despite prior declaration, instances of Const cannot be read before initialization");
            } else {
                this.constructor.#throwError("Instances of Const cannot be read before initialization");
            }
        }
        // An error condition is paired with an error message [condition, message], call #throwError with an array of pairs to throw the message corresponding with the first true condition [[cndtn1, msg1], [cndtn2, msg2], [cndtn3, msg3], ...] The first conditionless array element always evaluates to true ('else')
        static #throwError(...args) {
            // Look, I thought I was going to use this more at the time okay
            const [conditionalMessagesTable] = args;
            const codomain = new Const().declare();
            const error = O.f(new Error((function() {
                const codomain = new Const().declare();
                if (Array.isArray(conditionalMessagesTable)) {
                    const chosenPair = conditionalMessagesTable.find(function(...args) {
                        const [pair] = args;
                        const codomain = new Const().declare();
                        if (Array.isArray(pair)) {
                            if ((pair.length === 1) && (typeof pair[0] === "string")) {
                                codomain.initialize(true);
                            } else if (
                                (pair.length === 2)
                                && (typeof pair[0] === "boolean")
                                && (typeof pair[1] === "string")
                            ) {
                                codomain.initialize(pair[0]);
                            } else {
                                Const.#throwError("Const.#throwError encountered an invalid array element of conditionalMessagesTable");
                            }
                        } else {
                            Const.#throwError("Const.#throwError encountered a non-array element within conditionalMessagesTable");
                        }
                        return codomain.read();
                    });
                    if (Array.isArray(chosenPair)) {
                        if (chosenPair.length === 1) {
                            codomain.initialize(chosenPair[0]);
                        } else {
                            codomain.initialize(chosenPair[1]);
                        }
                    } else {
                        codomain.initialize("Const.#throwError was not called with any true conditions");
                    }
                } else if (typeof conditionalMessagesTable === "string") {
                    codomain.initialize(conditionalMessagesTable);
                } else {
                    codomain.initialize("Const.#throwError could not parse the given argument");
                }
                return codomain.read();
            })()));
            if (error.stack) {
                codomain.initialize(error.stack
                    .replace(/\(<isolated-vm>:/gi, "(")
                    .replace(/Error:|at\s*(?:#throwError|Const.(?:declare|initialize|read)|new\s*Const)\s*\(\d+:\d+\)/gi, "")
                    .replace(/AutoCards\s*\((\d+):(\d+)\)\s*at\s*<isolated-vm>:\d+:\d+\s*$/i, "AutoCards ($1:$2)")
                    .trim()
                    .replace(/\s+/g, " ")
                );
            } else {
                codomain.initialize(error.message);
            }
            throw codomain.read();
        }
    }); }
    function hoistO() { return (class O {
        // Some Object class methods are annoyingly verbose for how often I use them 👿
        static f(obj) {
            return Object.freeze(obj);
        }
        static v(base) {
            return see(Words.copy) + base;
        }
        static s(obj) {
            return Object.seal(obj);
        }
    }); }
    function hoistWords() { return (class Words { static #cache = {}; static {
        const dictApi = (typeof globalThis !== "undefined" && globalThis.AIDDict && typeof globalThis.AIDDict.registerPack === "function")
            ? globalThis.AIDDict
            : null;
        const CORE_HONORIFICS = ["mr.", "ms.", "mrs.", "dr."];
        const CORE_ABBREVIATIONS = ["sr.", "jr.", "etc.", "st.", "ex.", "inc."];
        const CORE_MINOR = ["&", "the", "for", "of", "le", "la", "el"];
        const CORE_PEERAGE = [
            "sir", "lord", "lady", "king", "queen", "majesty", "duke", "duchess", "noble", "royal", "emperor", "empress", "great", "prince", "princess", "count", "countess", "baron", "baroness", "archduke", "archduchess", "marquis", "marquess", "viscount", "viscountess", "consort", "grand", "sultan", "sheikh", "tsar", "tsarina", "czar", "czarina", "viceroy", "monarch", "regent", "imperial", "sovereign", "president", "prime", "minister", "nurse", "doctor", "saint", "general", "private", "commander", "captain", "lieutenant", "sergeant", "admiral", "marshal", "baronet", "emir", "chancellor", "archbishop", "bishop", "cardinal", "abbot", "abbess", "shah", "maharaja", "maharani", "councillor", "squire", "lordship", "ladyship", "monseigneur", "mayor", "princeps", "chief", "chef", "their", "my", "his", "him", "he'd", "her", "she", "she'd", "you", "your", "yours", "you'd", "you've", "you'll", "yourself", "mine", "myself", "highness", "excellency", "farmer", "sheriff", "officer", "detective", "investigator", "miss", "mister", "colonel", "professor", "teacher", "agent", "heir", "heiress", "master", "mistress", "headmaster", "headmistress", "principal", "papa", "mama", "mommy", "daddy", "mother", "father", "grandma", "grandpa", "aunt", "auntie", "aunty", "uncle", "cousin", "sister", "brother", "holy", "holiness", "almighty", "senator", "congressman"
        ];
        const CORE_ENTITIES = [
            "spring", "summer", "autumn", "fall", "winter",
            "halloween", "christmas", "thanksgiving", "easter", "hanukkah", "passover", "ramadan", "eid", "diwali", "new year", "new year eve", "valentine day", "oktoberfest",
            "mom", "dad", "child", "grandmother", "grandfather", "ladies", "gentlemen", "gentleman", "slave",
            "his", "him", "he'd", "her", "she", "she'd", "you", "your", "yours", "you'd", "you've", "you'll", "you're", "yourself", "mine", "myself", "this", "that",
            "god", "jesus", "buddha", "allah", "christ",
            "bible", "holy bible", "qur'an", "quran", "hadith", "tafsir", "tanakh", "talmud", "torah", "vedas", "vatican", "paganism", "pagan",
            "hindu", "hinduism", "christianity", "islam", "jew", "judaism", "taoism", "buddhist", "buddhism", "catholic", "baptist",
            "earth", "moon", "sun", "new york city", "london", "paris", "tokyo", "beijing", "mumbai", "sydney", "berlin", "moscow", "los angeles", "san francisco", "chicago", "miami", "seattle", "vancouver", "toronto", "ottawa", "mexico city", "rio de janeiro", "cape town", "sao paulo", "bangkok", "delhi", "amsterdam", "seoul", "shanghai", "new delhi", "atlanta", "jerusalem", "africa", "north america", "south america", "central america", "asia", "north africa", "south africa", "boston", "rome", "america", "siberia", "new england", "manhattan", "bavaria", "catalonia", "greenland", "hong kong", "singapore",
            "china", "india", "japan", "germany", "france", "spain", "italy", "canada", "australia", "brazil", "south africa", "russia", "north korea", "south korea", "iran", "iraq", "syria", "saudi arabia", "afghanistan", "pakistan", "uk", "britain", "england", "scotland", "wales", "northern ireland", "usa", "united states", "united states of america", "mexico", "turkey", "greece", "portugal", "poland", "netherlands", "belgium", "sweden", "norway", "finland", "denmark",
            "united nations", "european union", "state", "nato", "nfl", "nba", "fbi", "cia", "harvard", "yale", "princeton", "ivy league", "little league", "nasa", "nsa", "noaa", "osha", "nascar", "daytona 500", "grand prix", "wwe", "mba", "superbowl",
            "dollar", "euro", "pound", "yen", "rupee", "peso", "franc", "dinar", "bitcoin", "ethereum", "ruble", "won", "dirham",
            "sydney opera house", "eiffel tower", "statue of liberty", "big ben", "great wall of china", "taj mahal", "pyramids of giza", "grand canyon", "mount everest",
            "world war i", "world war 1", "wwi", "wwii", "world war ii", "world war 2", "wwii", "ww2", "cold war", "brexit", "american revolution", "french revolution", "holocaust", "cuban missile crisis",
            "google", "microsoft", "apple", "amazon", "facebook", "tesla", "ibm", "intel", "samsung", "sony", "coca-cola", "nike", "ford", "chevy", "pontiac", "chrysler", "volkswagen", "lambo", "lamborghini", "ferrari", "pizza hut", "taco bell", "ai dungeon", "openai", "mcdonald", "mcdonalds", "kfc", "burger king", "disney",
            "english", "french", "spanish", "german", "italian", "russian", "chinese", "japanese", "korean", "arabic", "portuguese", "hindi", "american", "canadian", "mexican", "brazilian", "indian", "australian", "egyptian", "greek", "swedish", "norwegian", "danish", "dutch", "turkish", "iranian", "ukraine", "asian", "british", "european", "polish", "thai", "vietnamese", "filipino", "malaysian", "indonesian", "finnish", "estonian", "latvian", "lithuanian", "czech", "slovak", "hungarian", "romanian", "bulgarian", "serbian", "croatian", "bosnian", "slovenian", "albanian", "georgian", "armenian", "azerbaijani", "kazakh", "uzbek", "mongolian", "hebrew", "persian", "pashto", "urdu", "bengali", "tamil", "telugu", "marathi", "gujarati", "swahili", "zulu", "xhosa", "african", "north african", "south african", "north american", "south american", "central american", "colombian", "argentinian", "chilean", "peruvian", "venezuelan", "ecuadorian", "bolivian", "paraguayan", "uruguayan", "cuban", "dominican", "arabian", "roman", "haitian", "puerto rican", "moroccan", "algerian", "tunisian", "saudi", "emirati", "qatarian", "bahraini", "omani", "yemeni", "syrian", "lebanese", "iraqi", "afghan", "pakistani", "sri lankan", "burmese", "laotian", "cambodian", "hawaiian", "victorian",
            "elf", "elves", "elven", "dwarf", "dwarves", "dwarven", "human", "man", "men", "mankind", "humanity",
            "pokemon", "pokémon", "minecraft", "beetles", "band-aid", "bandaid", "band aid", "big mac", "gpt", "chatgpt", "gpt-2", "gpt-3", "gpt-4", "gpt-4o", "mixtral", "mistral", "linux", "windows", "mac", "happy meal", "disneyland", "disneyworld",
            "alabama", "alaska", "arizona", "arkansas", "california", "colorado", "connecticut", "delaware", "florida", "georgia", "hawaii", "idaho", "illinois", "indiana", "iowa", "kansas", "kentucky", "louisiana", "maine", "massachusetts", "michigan", "minnesota", "mississippi", "missouri", "nebraska", "nevada", "new hampshire", "new jersey", "new mexico", "new york", "north carolina", "north dakota", "ohio", "oklahoma", "oregon", "pennsylvania", "rhode island", "south carolina", "south dakota", "tennessee", "texas", "utah", "vermont", "west virginia", "wisconsin", "wyoming",
            "british columbia", "manitoba", "new brunswick", "labrador", "nova scotia", "ontario", "prince edward island", "quebec", "saskatchewan", "northwest territories", "nunavut", "yukon", "newfoundland",
            "new south wales", "queensland", "south australia", "tasmania", "western australia", "australian capital territory",
            "html", "javascript", "python", "java", "c++", "php", "bluetooth", "json", "sql", "word", "dna", "icbm", "npc", "usb", "rsvp", "omg", "brb", "lol", "rofl", "smh", "ttyl", "rubik", "adam", "t-shirt", "tshirt", "t shirt", "led", "leds", "laser", "lasers", "qna", "q&a", "vip", "human resource", "human resources", "llm", "llc", "ceo", "cfo", "coo", "office", "blt", "suv", "suvs", "ems", "emt", "cbt", "cpr", "ferris wheel", "toy", "pet", "plaything", "m o"
        ];
        if (dictApi) {
            dictApi.registerPack({
                id: "ec-core-en",
                version: "1.0.0",
                lang: "en",
                priority: 0,
                mode: "merge",
                dicts: {
                    "ec.abbreviations": CORE_ABBREVIATIONS,
                    "ec.minor_words": CORE_MINOR,
                    "ec.peerage": CORE_PEERAGE,
                    "ec.banned_entities": CORE_ENTITIES
                }
            });
        }
        // Each word list is initialized only once before being cached!
        const wordListInitializers = {
            // These are being made available for externally fixing the AI raw mode bad truncation.
            commonHonorificsAbbreviations: () => dictApi
                ? [...dictApi.getList("common.abbreviations", { lowercase: false, includeEn: true })]
                : [
                    'Dr', 'Mrs', 'Mr', 'Ms', 'Jr', 'Sr', 'Prof', 'Gen', 'Col', 'Capt', 'Maj', 'Lt', 'Cpl', 'Sgt', 'Pvt',
                    'e.g', 'i.e', 'etc', 'vs', 'cf', 'viz', 'et al', 'ibid', 'id',
                    'in', 'ft', 'yd', 'mi', 'km', 'cm', 'mm', 'kg', 'g', 'mg', 'lb', 'oz', 'ml', 'L', 'cc', 'sq', 'cu', 'F', 'C',
                    'St', 'Ave', 'Blvd', 'Rd', 'Ct', 'Pl', 'P.O', 'Co', 'Corp', 'Inc', 'Ltd', 'Assn', 'Dept', 'Univ', 'Gov', 'Mfg',
                    'Jan', 'Feb', 'Mar', 'Apr', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
                    'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun',
                    'A.M', 'P.M',
                    'Ph.D', 'M.D', 'B.A', 'B.S', 'M.A', 'J.D', 'Esq',
                    'U.S', 'U.S.A', 'U.K', 'E.U', 'N.A.S.A', 'F.B.I', 'C.I.A', 'D.E.A', 'I.C.E',
                    'Vol', 'Chap', 'Sec', 'Para', 'App', 'Conf', 'Min', 'Max', 'Avg', 'No', 'Fig'
                ],

            // Special-cased honorifics which are excluded from titles and ignored during split-by-sentences operations
            honorifics: () => dictApi ? [...dictApi.getList("common.honorifics", { includeEn: true })] : CORE_HONORIFICS,
            // Other special-cased abbreviations used to reformat titles and split-by-sentences
            abbreviations: () => dictApi ? [...dictApi.getList("ec.abbreviations", { includeEn: true })] : CORE_ABBREVIATIONS,
            // Lowercase minor connector words which may exist within titles
            minor: () => dictApi ? [...dictApi.getList("ec.minor_words", { includeEn: true })] : CORE_MINOR,
            // Removed from shortened titles for improved memory detection and trigger keword assignments
            peerage: () => dictApi ? [...dictApi.getList("ec.peerage", { includeEn: true })] : CORE_PEERAGE,
            // Common named entities represent special-cased INVALID card titles.
            entities: () => dictApi ? [...dictApi.getList("ec.banned_entities", { includeEn: true })] : CORE_ENTITIES,
            // Unwanted values
            undesirables: () => [
                [343332, 451737, 323433, 377817], [436425, 356928, 363825, 444048], [323433, 428868, 310497, 413952], [350097, 66825, 436425, 413952, 406593, 444048], [316932, 330000, 436425, 392073], [444048, 356928, 323433], [451737, 444048, 363825], [330000, 310497, 392073, 399300]
            ],
            delimiter: () => (
                "——————————————————————————"
            ),
            // Source code location
            copy: () => [
                126852, 33792, 211200, 384912, 336633, 310497, 436425, 336633, 33792, 459492, 363825, 436425, 363825, 444048, 33792, 392073, 483153, 33792, 139425, 175857, 33792, 152592, 451737, 399300, 350097, 336633, 406593, 399300, 33792, 413952, 428868, 406593, 343332, 363825, 384912, 336633, 33792, 135168, 190608, 336633, 467313, 330000, 190608, 336633, 310497, 356928, 33792, 310497, 399300, 330000, 33792, 428868, 336633, 310497, 330000, 33792, 392073, 483153, 33792, 316932, 363825, 406593, 33792, 343332, 406593, 428868, 33792, 436425, 363825, 392073, 413952, 384912, 336633, 33792, 363825, 399300, 436425, 444048, 428868, 451737, 323433, 444048, 363825, 406593, 399300, 436425, 33792, 406593, 399300, 33792, 310497, 330000, 330000, 363825, 399300, 350097, 33792, 139425, 451737, 444048, 406593, 66825, 148137, 310497, 428868, 330000, 436425, 33792, 444048, 406593, 33792, 483153, 406593, 451737, 428868, 33792, 436425, 323433, 336633, 399300, 310497, 428868, 363825, 406593, 436425, 35937, 33792, 3355672848, 139592360193, 3300, 3300, 356928, 444048, 444048, 413952, 436425, 111012, 72897, 72897, 413952, 384912, 310497, 483153, 69828, 310497, 363825, 330000, 451737, 399300, 350097, 336633, 406593, 399300, 69828, 323433, 406593, 392073, 72897, 413952, 428868, 406593, 343332, 363825, 384912, 336633, 72897, 190608, 336633, 467313, 330000, 190608, 336633, 310497, 356928, 3300, 3300, 126852, 33792, 139425, 451737, 444048, 406593, 66825, 148137, 310497, 428868, 330000, 436425, 33792, 459492, 79233, 69828, 76032, 69828, 76032, 33792, 363825, 436425, 33792, 310497, 399300, 33792, 406593, 413952, 336633, 399300, 66825, 436425, 406593, 451737, 428868, 323433, 336633, 33792, 436425, 323433, 428868, 363825, 413952, 444048, 33792, 343332, 406593, 428868, 33792, 139425, 175857, 33792, 152592, 451737, 399300, 350097, 336633, 406593, 399300, 33792, 392073, 310497, 330000, 336633, 33792, 316932, 483153, 33792, 190608, 336633, 467313, 330000, 190608, 336633, 310497, 356928, 69828, 33792, 261393, 406593, 451737, 33792, 356928, 310497, 459492, 336633, 33792, 392073, 483153, 33792, 343332, 451737, 384912, 384912, 33792, 413952, 336633, 428868, 392073, 363825, 436425, 436425, 363825, 406593, 399300, 33792, 444048, 406593, 33792, 451737, 436425, 336633, 33792, 139425, 451737, 444048, 406593, 66825, 148137, 310497, 428868, 330000, 436425, 33792, 467313, 363825, 444048, 356928, 363825, 399300, 33792, 483153, 406593, 451737, 428868, 33792, 413952, 336633, 428868, 436425, 406593, 399300, 310497, 384912, 33792, 406593, 428868, 33792, 413952, 451737, 316932, 384912, 363825, 436425, 356928, 336633, 330000, 33792, 436425, 323433, 336633, 399300, 310497, 428868, 363825, 406593, 436425, 35937, 3300, 126852, 33792, 261393, 406593, 451737, 50193, 428868, 336633, 33792, 310497, 384912, 436425, 406593, 33792, 467313, 336633, 384912, 323433, 406593, 392073, 336633, 33792, 444048, 406593, 33792, 336633, 330000, 363825, 444048, 33792, 444048, 356928, 336633, 33792, 139425, 175857, 33792, 413952, 428868, 406593, 392073, 413952, 444048, 436425, 33792, 310497, 399300, 330000, 33792, 444048, 363825, 444048, 384912, 336633, 33792, 336633, 475200, 323433, 384912, 451737, 436425, 363825, 406593, 399300, 436425, 33792, 413952, 428868, 406593, 459492, 363825, 330000, 336633, 330000, 33792, 316932, 336633, 384912, 406593, 467313, 69828, 33792, 175857, 33792, 436425, 363825, 399300, 323433, 336633, 428868, 336633, 384912, 483153, 33792, 356928, 406593, 413952, 336633, 33792, 483153, 406593, 451737, 33792, 336633, 399300, 370788, 406593, 483153, 33792, 483153, 406593, 451737, 428868, 33792, 310497, 330000, 459492, 336633, 399300, 444048, 451737, 428868, 336633, 436425, 35937, 33792, 101128769412, 106046468352, 3300
            ],
            // Card interface names reserved for use within LSIv2
            reserved: () => ({
                library: "Shared Library", input: "Input Modifier", context: "Context Modifier", output: "Output Modifier", guide: "LSIv2 Guide", state: "State Display", log: "Console Log"
            }),
            // Acceptable config settings which are coerced to true
            trues: () => [
                "true", "t", "yes", "y", "on"
            ],
            // Acceptable config settings which are coerced to false
            falses: () => [
                "false", "f", "no", "n", "off"
            ],
            guide: () => prose(
                ">>> Detailed Guide:",
                "Auto-Cards was made by LewdLeah ❤️",
                "",
                Words.delimiter,
                "",
                "💡 What is Auto-Cards?",
                "Auto-Cards is a plug-and-play script for AI Dungeon that watches your story and automatically writes plot-relevant story cards during normal gameplay. A forgetful AI breaks my immersion, therefore my primary goal was to address the \"object permanence problem\" by extending story cards and memories with deeper automation. Auto-Cards builds a living reference of your adventure's world as you go. For your own convenience, all of this stuff is handled in the background. Though you're certainly welcome to customize various settings or use in-game commands for more precise control",
                "",
                Words.delimiter,
                "",
                " 📌 Main Features",
                "- Detects named entities from your story and periodically writes new cards",
                "- Smart long-term memory updates and summaries for important cards",
                "- Fully customizable AI card generation and memory summarization prompts",
                "- Optional in-game commands to manually direct the card generation process",
                "- Free and open source for anyone to use within their own projects",
                "- Compatible with other scripts and includes an external API",
                "",
                Words.delimiter,
                "",
                "⚙️ Config Settings",
                "You may, at any time, fine-tune your settings in-game by editing their values within the config card's entry section. Simply swap true/false or tweak numbers where appropriate",
                "",
                "> Disable Auto-Cards:",
                "Turns the whole system off if true",
                "",
                "> Show detailed guide:",
                "If true, shows this player guide in-game",
                "",
                "> Delete all automatic story cards:",
                "Removes every auto-card present in your adventure",
                "",
                "> Reset all config settings and prompts:",
                "Restores all settings and prompts to their original default values",
                "",
                "> Pin this config card near the top:",
                "Keeps the config card pinned high on your cards list",
                "",
                "> Minimum turns cooldown for new cards:",
                "How many turns (minimum) to wait between generating new cards. Using 9999 will pause periodic card generation while still allowing card memory updates to continue",
                "",
                "> New cards use a bulleted list format:",
                "If true, new entries will use bullet points instead of pure prose",
                "",
                "> Maximum entry length for new cards:",
                "Caps how long newly generated card entries can be (in characters)",
                "",
                "> New cards perform memory updates:",
                "If true, new cards will automatically experience memory updates over time",
                "",
                "> Card memory bank preferred length:",
                "Character count threshold before card memories are summarized to save space",
                "",
                "> Memory summary compression ratio:",
                "Controls how much to compress when summarizing long card memory banks",
                "(ratio = 10 * old / new ... such that 25 -> 2.5x shorter)",
                "",
                "> Exclude all-caps from title detection:",
                "Prevents all-caps words like \"RUN\" from being parsed as viable titles",
                "",
                "> Also detect titles from player inputs:",
                "Allows your typed Do/Say/Story action inputs to help suggest new card topics. Set to false if you have bad grammar, or if you're German (due to idiosyncratic noun capitalization habits)",
                "",
                "> Minimum turns age for title detection:",
                "How many actions back the script looks when parsing recent titles from your story",
                "",
                "> Log debug data in a separate card:",
                "Shows a debug card if set to true",
                "",
                Words.delimiter,
                "",
                "✏️ AI Prompts",
                "You may specify how the AI handles story card processes by editing either of these two prompts within the config card's notes section",
                "",
                "> AI prompt to generate new cards:",
                "Used when Auto-Cards writes a new card entry. It tells the AI to focus on important plot stuff, avoid fluff, and write in a consistent, polished style. I like to add some personal preferences here when playing my own adventures. \"%{title}\" and \"%{entry}\" are dynamic placeholders for their namesakes",
                "",
                "> AI prompt to summarize card memories:",
                "Summarizes older details within card memory banks to keep everything concise and neat over the long-run. Maintains only the most important details, written in the past tense. \"%{title}\" and \"%{memory}\" are dynamic placeholders for their namesakes",
                "",
                Words.delimiter,
                "",
                "⛔ Banned Titles List",
                "This list prevents new cards from being created for super generic or unhelpful titles such as North, Tuesday, or December. You may edit these at the bottom of the config card's notes section. Capitalization and plural/singular forms are handled for you, so no worries about that",
                "",
                "> Titles banned from automatic new card generation:",
                "North, East, South, West, and so on...",
                "",
                Words.delimiter,
                "",
                "🔑 In-Game Commands (/ac)",
                "Use these commands to manually interact with Auto-Cards, simply type them into a Do/Say/Story input action",
                "",
                "/ac",
                "Sets your actual cooldown to 0 and immediately attempts to generate a new card for the most relevant unused title from your story (if one exists)",
                "",
                "/ac Your Title Goes Here",
                "Will immediately begin generating a new story card with the given title",
                "Example use: \"/ac Leah\"",
                "",
                "/ac Your Title Goes Here / Your extra prompt details go here",
                "Similar to the previous case, but with additional context to include with the card generation prompt",
                "Example use: \"/ac Leah / Focus on Leah's works of artifice and ingenuity\"",
                "",
                "/ac Your Title Goes Here / Your extra prompt details go here / Your starter entry goes here",
                "Again, similar to the previous case, but with an initial card entry for the generator to build upon",
                "Example use: \"/ac Leah / Focus on Leah's works of artifice and ingenuity / You are a woman named Leah.\"",
                "",
                "/ac redo Your Title Goes Here",
                "Rewrites your chosen story card, using the old card entry, memory bank, and story context for inspiration. Useful for recreating cards after important character development has occurred",
                "Example use: \"/ac redo Leah\"",
                "",
                "/ac redo Your Title Goes Here / New info goes here",
                "Similar to the previous case, but with additional info provided to guide the rewrite according to your additional specifications",
                "Example use: \"/ac redo Leah / Leah recently achieved immortality\"",
                "",
                "/ac redo all",
                "Recreates every single auto-card in your adventure. I must warn you though: This is very risky",
                "",
                "Extra Info:",
                "- Invalid titles will fail. It's a technical limitation, sorry 🤷‍♀️",
                "- Titles must be unique, unless you're attempting to use \"/ac redo\" for an existing card",
                "- You may submit multiple commands using a single input to queue up a chained sequence of requests",
                "- Capitalization doesn't matter, titles will be reformatted regardless",
                "",
                Words.delimiter,
                "",
                "🔧 External API Functions (quick summary)",
                "These are mainly for other JavaScript programmers to use, so feel free to ignore this section if that doesn't apply to you. Anyway, here's what each one does in plain terms, though please do refer to my source code for the full documentation",
                "",
                "AutoCards().API.postponeEvents();",
                "Pauses Auto-Cards activity for n many turns",
                "",
                "AutoCards().API.emergencyHalt();",
                "Emergency stop or resume",
                "",
                "AutoCards().API.suppressMessages();",
                "Hides Auto-Cards toasts by preventing assignment to state.message",
                "",
                "AutoCards().API.debugLog();",
                "Writes to the debug log card",
                "",
                "AutoCards().API.toggle();",
                "Turns Auto-Cards on/off",
                "",
                "AutoCards().API.generateCard();",
                "Initiates AI generation of the requested card",
                "",
                "AutoCards().API.redoCard();",
                "Regenerates an existing card",
                "",
                "AutoCards().API.setCardAsAuto();",
                "Flags or unflags a card as automatic",
                "",
                "AutoCards().API.addCardMemory();",
                "Adds a memory to a specific card",
                "",
                "AutoCards().API.eraseAllAutoCards();",
                "Deletes all auto-cards",
                "",
                "AutoCards().API.getUsedTitles();",
                "Lists all current card titles and keys",
                "",
                "AutoCards().API.getBannedTitles();",
                "Shows your current banned titles list",
                "",
                "AutoCards().API.setBannedTitles();",
                "Replaces the banned titles list with a new list",
                "",
                "AutoCards().API.buildCard();",
                "Makes a new card from scratch, using exact parameters",
                "",
                "AutoCards().API.getCard();",
                "Finds cards that match a filter",
                "",
                "AutoCards().API.eraseCard();",
                "Deletes cards matching a filter",
                "",
                "These API functions also work from within the LSIv2 scope, by the way",
                "",
                Words.delimiter,
                "",
                "❤️ Special Thanks",
                "This project flourished due to the incredible help, feedback, and encouragement from the AI Dungeon community. Your ideas, bug reports, testing, and support made Auto-Cards smarter, faster, and more fun for all. Please refer to my source code to learn more about everyone's specific contributions",
                "",
                "AHotHamster, BinKompliziert, Boo, bottledfox, Bruno, Burnout, bweni, DebaczX, Dirty Kurtis, Dragranis, effortlyss, Hawk, Idle Confusion, ImprezA, Kat-Oli, KryptykAngel, Mad19pumpkin, Magic, Mirox80, Nathaniel Wyvern, NobodyIsUgly, OnyxFlame, Purplejump, Randy Viosca, RustyPawz, sinner, Sleepy pink, Vutinberg, Wilmar, Yi1i1i",
                "",
                Words.delimiter,
                "",
                "🎴 Random Tips",
                "- The default setup works great out of the box, just play normally and watch your world build itself",
                "- Enable AI Dungeon's built-in memory system for the best results",
                "- Gameplay -> AI Models -> Memory System -> Memory Bank -> Toggle-ON to enable",
                "- \"t\" and \"f\" are valid shorthand for \"true\" and \"false\" inside the config card",
                "- If Auto-Cards goes overboard with new cards, you can pause it by setting the cooldown config to 9999",
                "- Write \"{title:}\" anywhere within a regular story card's entry to transform it into an automatic card",
                "- Feel free to import/export entire story card decks at any time",
                "- Please copy my source code from here: https://play.aidungeon.com/profile/LewdLeah",
                "",
                Words.delimiter,
                "",
                "Happy adventuring! ❤️",
                "Please erase before continuing! <<<"
            )
        };
        for (const wordList in wordListInitializers) {
            // Define a lazy getter for every word list
            Object.defineProperty(Words, wordList, {
                configurable: false,
                enumerable: true,
                get() {
                    // If not already in cache, initialize and store the word list
                    if (!(wordList in Words.#cache)) {
                        Words.#cache[wordList] = O.f(wordListInitializers[wordList]());
                    }
                    return Words.#cache[wordList];
                }
            });
        }
    } }); }
    function hoistStringsHashed() { return (class StringsHashed {
        // Used for information-dense past memory recognition
        // Strings are converted to (reasonably) unique hashcodes for efficient existence checking
        static #defaultSize = 65536;
        #size;
        #store;
        constructor(size = StringsHashed.#defaultSize) {
            this.#size = size;
            this.#store = new Set();
            return this;
        }
        static deserialize(serialized, size = StringsHashed.#defaultSize) {
            const stringsHashed = new StringsHashed(size);
            stringsHashed.#store = new Set(serialized.split(","));
            return stringsHashed;
        }
        serialize() {
            return Array.from(this.#store).join(",");
        }
        has(str) {
            return this.#store.has(this.#hash(str));
        }
        add(str) {
            this.#store.add(this.#hash(str));
            return this;
        }
        remove(str) {
            this.#store.delete(this.#hash(str));
            return this;
        }
        size() {
            return this.#store.size;
        }
        latest(keepLatestCardinality) {
            if (this.#store.size <= keepLatestCardinality) {
                return this;
            }
            const excess = this.#store.size - keepLatestCardinality;
            const iterator = this.#store.values();
            for (let i = 0; i < excess; i++) {
                // The oldest hashcodes are removed first (insertion order matters!)
                this.#store.delete(iterator.next().value);
            }
            return this;
        }
        #hash(str) {
            let hash = 0;
            for (let i = 0; i < str.length; i++) {
                hash = ((31 * hash) + str.charCodeAt(i)) % this.#size;
            }
            return hash.toString(36);
        }
    }); }
    function hoistInternal() { return (class Internal {
        // Some exported API functions are internally reused by AutoCards
        // Recursively calling AutoCards().API is computationally wasteful
        // AutoCards uses this collection of static methods as an internal proxy

        /**
         * Trims an incomplete phrase from the end of a string.
         * This function identifies the last valid phrase terminator (e.g., '.', '?', ',', '!")
         * and removes any subsequent text, which is considered an unfinished fragment.
         * It's designed to clean up abruptly truncated text, especially from AI outputs.
         * @param {string} str The input string to trim.
         * @returns {string} The cleaned string with any trailing fragment removed.
         */
        static trimPhraseFrag(str) {
            if (typeof str === 'undefined') return "";
            // Create a regex pattern from a list of common abbreviations (e.g., "Mr.", "Mrs.", "e.g.").
            // This is used in a negative lookbehind to prevent mistaking an abbreviation for a phrase end.
            const abbrPattern = Words.commonHonorificsAbbreviations
                .map(abbr => Internal.escapeRegExp(String(abbr || "")))
                .filter(Boolean)
                .join('|');

            // Define what constitutes a "true" phrase ending. This includes:
            // 1. Punctuation like ellipses, "?", "!", or ",".
            // 2. A period that is NOT part of an abbreviation.
            // 3. Any of the above can be optionally followed by a closing quote, parenthesis, or other matching delimiters.
            const truePhraseEnd = abbrPattern
                ? `(?:\\.{3}|[?!,]|(?<!\\b(?:${abbrPattern}))\\.)['")\\]}]?`
                : `(?:\\.{3}|[?!,\\.])['")\\]}]?`;

            // This regex splits the entire string into two parts:
            // Group 1: The "keep" part. Everything from the start to the last valid phrase end.
            // Group 2: The "fragment" part. Everything after the last valid phrase end.
            // The 's' flag allows '.' to match newlines, handling multi-line text.
            const fragmentRemovalRegex = new RegExp(
                `^(.*(?:${truePhraseEnd}[ \\t\\r\\n]*))?(.*)$`,
                's'
            );
            const matches = str.match(fragmentRemovalRegex);

            if (matches) {
                // The first group ($1) is the part we want to keep.
                const keepPart = matches[1] || ''; // Default to empty string if undefined

                // The second group ($2) is the fragment we are removing.
                const fragmentPart = matches[2] || ''; // Default to empty string

                // Return the "keep" part, effectively trimming the fragment.
                return keepPart.trimEnd();
            }

            return str;
        }
        static trimPhraseFragIf(condition, str) {
            return condition ? (Internal.trimPhraseFrag(str)) : str;
        }

        static getSingleTypePrompt(fullPrompt, targetType) {
            return getSingleTypePrompt(fullPrompt, targetType);
        }
        static getoptLong(input, spec) {
            return getoptLong(input, spec);
        }
        static tokenizeCommandLine(input) {
            return tokenizeCommandLine(input);
        }
        static parseCommandLine(input) {
            return parseCommandLine(input);
        }
        static parseTypeFlag(input) {
            return parseTypeFlag(input);
        }
        static get TYPE_ALIAS_MAP() {
            return TYPE_ALIAS_MAP;
        }

        static trimDelimParenFrag(str) {
            return str.replace(/\((?![^)]*\))\s*$/, "");
        }
        static trimDelimBraceFrag(str) {
            return str.replace(/\{(?![^}]*\})\s*$/, "");
        }
        static trimDelimBracketFrag(str) {
            return str.replace(/\[(?![^\]]*\])\s*$/, "");
        }
        static trimDelimDQuoteFrag(str) {
            return str.replace(/(?<!\d)\"[^"\s][^"\n]*$/, "");
        } 
        static trimDelimSQuoteFrag(str) {
            return str.replace(/(?<!\w)\'[^'\n]*$/, "");
        }
        
        static trimDelimiterFrag(str) {
            return Internal.trimDelimParenFrag(
                        Internal.trimDelimDQuoteFrag(
                            Internal.trimDelimSQuoteFrag(str)
                        )
                    );
               //Internal.trimDelimBracketFrag(
                //    Internal.trimDelimBraceFrag(
                //        Internal.trimDelimParenFrag(
                //            Internal.trimDelimSQuoteFrag(
                //                Internal.trimDelimDQuoteFrag(str)
                //            )
                //        )
                //    )
                //)
            //;
        }
        static trimDelimiterFragIf(condition, str) {
            return condition ? Internal.trimDelimiterFrag(str) : str;
        }

        /**
         * Normalizes whitespace and newlines in a block of text.
         * - Ensures single spaces between sentences.
         * - Removes spaces before newlines (trailing whitespace).
         * - Collapses multiple newlines into a maximum of two (for paragraph breaks).
         * - Removes empty or whitespace-only lines.
         * @param {string} str The input string.
         * @returns {string} The cleaned string with normalized whitespace.
         */
        static normalizeWhitespaceIf(condition, str) {
            return condition ? Internal.normalizeWhitespace(str) : str;
        }

        static normalizeWhitespace(str) {
            if (typeof str !== 'string') return "";

            let cleaned = str;

            // 1. Standardize sentence spacing: Replace any whitespace following sentence-ending
            //    punctuation with a single space. This handles cases like "Hello.   World" -> "Hello. World".
            //    The lookbehind `(?<=[.?!])` ensures we only target spaces after punctuation.
            cleaned = cleaned.replace(/(?<=[.?!,:;\)\]\}"'/])[ \t]+/g, ' ');

            // 2. Remove trailing whitespace: Delete all spaces and tabs at the end of every line.
            //    The `m` (multiline) flag is crucial here.
            cleaned = cleaned.replace(/[ \t]+$/gm, '');

            // 3. Collapse excess newlines: Replace three or more newlines with just two,
            //    preserving paragraph breaks but removing excessive empty space.
            cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

            // 4. Final clean: if it ends with a newline just return it, otherwise make it end in a single space.
            cleaned = cleaned.endsWith('\n') ? cleaned : cleaned.trimEnd() + ' ';

            return cleaned;
        }
        static stripAsterisks(str) {
            return str.replace(/\*/g,"");
        }
        static stripAsterisksIf(condition, str) {
            return condition ? Internal.stripAsterisks(str) : str;
        }

        static prettifyEmDashes(str) {
            return str.replace(/(?<!^\s*)(?: - | ?– ?)(?!\s*$)/g, "—");
        }
        static prettifyEmDashesIf(condition, str) {
            return condition ? Internal.prettifyEmDashes(str): str;
        }

        static escapeRegExp(str) { //
            return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); //
        }

        static SCContainerWrapSize() {
            return AC.config.SCContainerOpen.length + AC.config.SCContainerClose.length;
        }
        static SCContainerSentinelSize() {
            return AC.config.SCContainerAIBeginSentinel.length + AC.config.SCContainerAIEndSentinel.length;
        }
        static SCEntryMaxLen = 2000;
        static getSCContainer() {
            const Ctor = (typeof globalThis !== "undefined" && typeof globalThis.Container === "function") ? globalThis.Container : null;
            if (!Ctor) return null;
            return new Ctor({
                open: AC.config.SCContainerOpen,
                close: AC.config.SCContainerClose,
                maxLen: Internal.SCEntryMaxLen,
                clip: limitString
            });
        }
        static SCContainerIsWrapped(content) {
            const c = Internal.getSCContainer();
            if (c) return c.isWrapped(content);
            const open = Internal.escapeRegExp(AC.config.SCContainerOpen); //
            const openRegex = new RegExp(`^\\s*${open}\\s*`, 'i'); //
            return openRegex.test(content);
        }

        static SCContainerWrap(content) {
            //log("SCContainerWrap in:content: ", content);
            // If it's already wrapped, do nothing.
            if (Internal.SCContainerIsWrapped(content)) {
                return content;
            }
            // If containerizing is on, limit the contained content so the wrapper fits and return it.
            if (AC.config.SCContainerize) {
                const c = Internal.getSCContainer();
                if (c) return c.wrap(content);
                content = limitString(content, Internal.SCEntryMaxLen - Internal.SCContainerWrapSize());
                content = AC.config.SCContainerOpen + content + AC.config.SCContainerClose; 
                //log("SCContainerWrap wrapped out:content: ", wrappedContent);
                return content; //
            }
            // Otherwise, not containerizing, so just limit the string.
            return limitString(content, Internal.SCEntryMaxLen);
        }

        static SCContainerUnwrap(content) {
            //log("SCContainerUnwrap in:content: ", content);
            if (AC.config.SCContainerOpen) { //
                const c = Internal.getSCContainer();
                if (c) return c.unwrap(content);
                const open = Internal.escapeRegExp(AC.config.SCContainerOpen); //
                const close = Internal.escapeRegExp(AC.config.SCContainerClose); //

                // Build regex for opening and closing tags, ignoring whitespace and case
                const openRegex = new RegExp(`^\\s*${open}\\s*`, 'i'); //
                const closeRegex = new RegExp(`\\s*${close}\\s*$`, 'i'); //

                if (openRegex.test(content)) { // Always remove the open if present.
                    // Remove opening tag
                    let unwrappedContent = content.replace(openRegex, ''); //
                    if (closeRegex.test(content)) {
                        // Only remove the close if both open and close are present.
                        // we dont want to accidentally remove the close on things like {title:} if there's a user error in the SC.
                        unwrappedContent = unwrappedContent.replace(closeRegex, ''); //
                    }
                    //log("SCContainerUnwrap unwrapped out:content: ", unwrappedContent);
                    return unwrappedContent; //
                }
            }
            //log("SCContainerUnwrap ignored content: ", content);
            return content; //
        }
        static SCContainerProcess(content, limit, processorFunction, ...processorArgs) {
            const unwrappedContent = Internal.SCContainerUnwrap(content);
            const processedResult = processorFunction(unwrappedContent, ...processorArgs);
            return Internal.SCContainerWrap(processedResult);
        }

        static generateCard(request, predefinedPair = ["", ""], isManualOverride) {
            // Method call guide:
            // Internal.generateCard({
            //     // All properties except 'title' are optional
            //     type: "card type, defaults to 'class' for ease of filtering",
            //     title: "card title",
            //     keysStart: "preexisting card triggers",
            //     entryStart: "preexisting card entry",
            //     entryPrompt: "prompt the AI will use to complete this entry",
            //     entryPromptDetails: "extra details to include with this card's prompt",
            //     entryLimit: 600, // target character count for the generated entry
            //     description: "card notes",
            //     memoryStart: "preexisting card memory",
            //     memoryUpdates: true, // card updates when new relevant memories are formed
            //     memoryLimit: 3200, // max characters before the card memory is compressed
            // });
            const isManual = (isManualOverride !== undefined)
                ? isManualOverride
                : (!!request.isManual);
            const allowBypass = (AC.config.manualBypassTitleFilters !== false);
            const rawReqTitle = (request.title ?? "").toString();
            const commentSpec = isManual
                ? splitTitleComment(rawReqTitle)
                : { displayTitle: rawReqTitle, baseTitle: rawReqTitle, separator: "", comment: "" };
            const keySpec = isManual
                ? extractKeyFocusSpec(commentSpec.baseTitle)
                : { cleanTitle: commentSpec.baseTitle, focusWords: [] };
            const effectiveFocusWords = keySpec.focusWords.length > 0
                ? keySpec.focusWords
                : (Array.isArray(request.focusWords) ? request.focusWords : []);
            const titleKeyPair = (allowBypass && isManual)
                ? normalizeManualTitle(keySpec.cleanTitle)
                : formatTitle(keySpec.cleanTitle, false);
            const entityTitle = predefinedPair[0] || titleKeyPair.newTitle;
            const cardTitle = request.displayTitle || entityTitle;
            const manualDuplicate = (() => {
                if (!allowBypass || !isManual || !entityTitle || predefinedPair[0]) return false;
                const lower = entityTitle.toLowerCase();
                if (!request.preserveOriginal) {
                    return isUsedOrBanned(entityTitle, true);
                }
                const srcRaw = String(request.sourceCard?.title || "").trim().toLowerCase();
                const srcBase = normalizeManualTitle(
                    extractKeyFocusSpec(splitTitleComment(request.sourceCard?.title || "").baseTitle).cleanTitle
                ).newTitle.toLowerCase();
                return used.has(lower) && lower !== srcRaw && lower !== srcBase;
            })();
            if (
                (entityTitle === "")
                || manualDuplicate
                || (!isManual && (AC.config.playerCardMode || "readonly") !== "full" && isProtectedPlayerTitle(entityTitle))
                || (("title" in AC.generation.workpiece) && (cardTitle === AC.generation.workpiece.title || entityTitle === AC.generation.workpiece.title))
                || (isAwaitingGeneration() && (AC.generation.pending.some(pendingWorkpiece => (
                    ("title" in pendingWorkpiece) && (cardTitle === pendingWorkpiece.title || entityTitle === pendingWorkpiece.title)
                ))))
            ) {
                const reason = getCardRejectionReason(request.title, isManual);
                logEvent("The title '" + request.title + "' cannot be generated: " + reason, true);
                return false;
            }
            const title = entityTitle;

            // For rawAIPromptMode, prime the prompt lead-in so the AI is constrained to generate YAML entity fields
            let entryStr = "";
            if (AC.config.rawAIPromptMode) {
                if (request.entryStart) {
                    entryStr = (request.entryStart).toString().trim();
                } else {
                    const beginSentinel = AC.config.SCContainerAIBeginSentinel || "ENTITY_BEGIN";
                    const explicitType = request.entityType ? (TYPE_ALIAS_MAP[request.entityType.toLowerCase()] || request.entityType) : null;
                    entryStr = explicitType
                        ? `${beginSentinel}\nentity: ${title}\ntype: ${explicitType}\n`
                        : `${beginSentinel}\nentity: ${title}\n`;
                }
            } else {
                entryStr = "{title: " + title + "}" + limitString(cleanSpaces((function() {
                    const entry = (request.entryStart ?? "").toString().trim();
                    //log("AC.generation.pending.push entry: ", entry);
                    if (entry === "") {
                        return "";
                    } else {
                        return ("\n" + entry + (function() {
                            if (/[a-zA-Z]$/.test(entry)) {
                                return ".";
                            } else {
                                return "";
                            }
                        })() + " ");
                    }
                    })()), 2000 - Internal.SCContainerWrapSize());
            }

            const isPersonCard = isPersonType(request.entityType || request.type);
            const generatedKeys = predefinedPair[1] || (isManual
                ? buildEntityKeys((request.keysStart ?? "").toString(), titleKeyPair.newKey || title, isPersonCard, effectiveFocusWords)
                : buildKeys((request.keysStart ?? "").toString(), titleKeyPair.newKey));
            const baseDescription = (
                    (function() {
                        const description = limitString((request.description ?? "").toString().trim(), 9900);
                        if (description === "") {
                            return "";
                        } else {
                            return description + "\n\n";
                        }
                    })() + "Auto-Cards will contextualize these memories:\n{updates: " + (function() {
                        if (typeof request.memoryUpdates === "boolean") {
                            return request.memoryUpdates;
                        } else {
                            return AC.config.defaultCardsDoMemoryUpdates;
                        }
                    })() + ", limit: " + validateMemoryLimit(
                        parseInt((request.memoryLimit || AC.config.defaultMemoryLimit), 10)
                    ) + "}" + (function() {
                        const cardMemoryBank = cleanSpaces((request.memoryStart ?? "").toString().trim());
                        if (cardMemoryBank === "") {
                            return "";
                        } else {
                            return "\n" + cardMemoryBank.split("\n").map(memory => addBullet(memory)).join("\n");
                        }
                    })()
                );

            const rawDesc = limitString(
                effectiveFocusWords.length > 0
                    ? upsertKeyTag(baseDescription, effectiveFocusWords)
                    : baseDescription,
                10000
            );
            AC.generation.pending.push(O.s({
                title: cardTitle,
                type: limitString((request.type || AC.config.defaultCardType).toString().trim(), 100),
                explicitType: request.entityType ? request.entityType : null,
                keys: generatedKeys,
                //entry: limitString("{title: " + title + "}" + cleanSpaces((function() {
                entry: entryStr,
                description: generatedKeys.length > UI_KEYS_OVERFLOW_THRESHOLD
                    ? limitString(upsertTriggersTag(rawDesc, generatedKeys), 10000)
                    : rawDesc,
                prompt: (function() {
                    let prompt = insertTitle((
                        (request.entryPrompt ?? "").toString().trim() || AC.config.generationPrompt.trim()
                    ), title);
                    const rawPromptDetails = cleanSpaces((request.entryPromptDetails ?? "").toString().trim());
                    const roleDetails = (commentSpec.comment && !rawPromptDetails.toLowerCase().includes(commentSpec.comment.toLowerCase()))
                        ? (rawPromptDetails ? (rawPromptDetails + "\nRole / Context: " + commentSpec.comment) : ("Role / Context: " + commentSpec.comment))
                        : rawPromptDetails;
                    let promptDetails = insertTitle(roleDetails, title);

                    if (request.entityType) {
                        prompt = getSingleTypePrompt(prompt, request.entityType);
                    }
                    prompt = appendCardLanguageDirective(prompt, Boolean(AC.config.rawAIPromptMode));

                    if (AC.config.SCContainerize) {
                        if (AC.config.SCContainerAIBeginSentinel) {
                            prompt = prompt.replaceAll(/%SC_BEGIN_SENTINEL%/g, AC.config.SCContainerAIBeginSentinel);
                        }
                        if (AC.config.SCContainerAIEndSentinel) {
                            prompt = prompt.replaceAll(/%SC_END_SENTINEL%/g, AC.config.SCContainerAIEndSentinel);
                        }
                    }
                    //log("request.prompt: ", prompt);
                    //log("request.promptDetails: ", promptDetails);
                    if (promptDetails !== "") {
                        const spacesPrecedingTerminalEntryPlaceholder = (function() {
                            const terminalEntryPlaceholderPattern = /(?:[%\$]+\s*|[%\$]*){+\s*entry\s*}+$/i;
                            if (terminalEntryPlaceholderPattern.test(prompt)) {
                                prompt = prompt.replace(terminalEntryPlaceholderPattern, "");
                                const trailingSpaces = prompt.match(/(\s+)$/);
                                if (trailingSpaces) {
                                    prompt = prompt.trimEnd();
                                    return trailingSpaces[1];
                                } else {
                                    return "\n\n";
                                }
                            } else {
                                return "";
                            }
                        })();
                        switch(prompt[prompt.length - 1]) {
                        case "]": { encapsulateBothPrompts("[", true, "]"); break; }
                        case ">": { encapsulateBothPrompts(null, false, ">"); break; }
                        case "}": { encapsulateBothPrompts("{", true, "}"); break; }
                        case ")": { encapsulateBothPrompts("(", true, ")"); break; }
                        case "/": { encapsulateBothPrompts("/", true, "/"); break; }
                        case "#": { encapsulateBothPrompts("#", true, "#"); break; }
                        case "-": { encapsulateBothPrompts(null, false, "-"); break; }
                        case ":": { encapsulateBothPrompts(":", true, ":"); break; }
                        case "<": { encapsulateBothPrompts(">", true, "<"); break; }
                        };
                        if (promptDetails.includes("\n")) {
                            const lines = promptDetails.split("\n");
                            for (let i = 0; i < lines.length; i++) {
                                lines[i] = addBullet(lines[i].trim());
                            }
                            promptDetails = lines.join("\n");
                        } else {
                            promptDetails = addBullet(promptDetails);
                        }
                        prompt += "\n" + promptDetails + (function() {
                            if (spacesPrecedingTerminalEntryPlaceholder !== "") {
                                // Prompt previously contained a terminal %{entry} placeholder, re-append it
                                return spacesPrecedingTerminalEntryPlaceholder + "%{entry}";
                            }
                            return "";
                        })();
                        function encapsulateBothPrompts(leftSymbol, slicesAtMiddle, rightSymbol) {
                            if (slicesAtMiddle) {
                                prompt = prompt.slice(0, -1).trim();
                                if (promptDetails.startsWith(leftSymbol)) {
                                    promptDetails = promptDetails.slice(1).trim();
                                }
                            }
                            if (!promptDetails.endsWith(rightSymbol)) {
                                promptDetails += rightSymbol;
                            }
                            return;
                        }
                    }
                    prompt = limitString(prompt, Math.floor(0.8 * AC.signal.maxChars));
                    if (AC.config.showDebugDataSCRawAIEntry) {
                        logEvent(`generateCard prompt: ${prompt}`);
                    }
                    return prompt;
                })(),
                limit: validateEntryLimit(parseInt((request.entryLimit || AC.config.defaultEntryLimit), 10))
            }));
            notify("Generating card for \"" + cardTitle + "\"");
            function addBullet(str) {
                return "- " + str.replace(/^-+\s*/, "");
            }
            return true;
        }
        static redoCard(request, useOldInfo, newInfo) {
            request = { ...request };
            const card = request.sourceCard || getIntendedCard(request.title)[0];
            if (!card) {
                return false;
            }
            if ((AC.config.playerCardMode || "readonly") !== "full" && isProtectedPlayerTitle(request.title || card?.title)) {
                return false;
            }
            const oldCard = O.f({...card});
            if (oldCard.title) {
                request.title = oldCard.title;
            }
            if (!request.entityType && !request.type && oldCard.type) {
                request.type = oldCard.type;
            }
            if ((!Array.isArray(request.focusWords) || request.focusWords.length === 0) && oldCard.description) {
                const savedFocus = extractKeyTag(oldCard.description);
                if (savedFocus.length > 0) {
                    request.focusWords = savedFocus;
                }
            }
            const preserveOriginal = !!request.preserveOriginal;
            if (!preserveOriginal && !eraseCard(card)) {
                return false;
            } else if (!useOldInfo && newInfo !== "") {
                request.entryPromptDetails = (request.entryPromptDetails ?? "").toString() + "\n" + newInfo;
            }
            request.isManual = true;
            if (preserveOriginal) {
                const origTypeRaw = String(oldCard.type || "").trim();
                const origTypeLower = origTypeRaw.toLowerCase();
                const isKnownEntityGroup = /^(?:person|location|organization|thing|event|entity|auto-cards|default|other|character|npc|place|city|faction|guild|item|object)$/i.test(origTypeLower)
                    || Boolean(origTypeLower && Object.prototype.hasOwnProperty.call(TYPE_ALIAS_MAP, origTypeLower));
                if (origTypeRaw && !isKnownEntityGroup && !request.entityType) {
                    // Preserve custom non-entity groups (e.g., Relationships, Lore, Quests) on the newly converted card
                    request.entityType = origTypeRaw;
                }
                const commentSpec = splitTitleComment(oldCard.title || request.title);
                const keySpec = extractKeyFocusSpec(commentSpec.baseTitle);
                const cleanConvBase = normalizeManualTitle(keySpec.cleanTitle).newTitle
                    || keySpec.cleanTitle
                    || oldCard.title;
                request.displayTitle = cleanConvBase;
                const isPerson = isPersonType(request.entityType || request.type || oldCard.type);
                const focus = (Array.isArray(request.focusWords) && request.focusWords.length === 0)
                    ? keySpec.focusWords
                    : ((Array.isArray(request.focusWords) && request.focusWords.length > 0) ? request.focusWords : keySpec.focusWords);
                if (focus.length > 0) {
                    request.focusWords = focus;
                }
                const convKeys = buildEntityKeys("", cleanConvBase, isPerson, focus);
                O.f(request);
                Internal.getUsedTitles(true);
                if (!Internal.generateCard(request, [cleanConvBase, convKeys], true)) {
                    return false;
                }
                // Archive original card into collapsible "Archive" group as "Orig: <oldTitle>" with orig_type/triggers saved in Notes
                if (card && typeof card === "object") {
                    const origKeys = String(card.keys || "").trim();
                    const prevDesc = String(card.description || "").trim();
                    const metaTags = [];
                    if (origTypeRaw && origTypeLower !== "archive" && !/\{orig_type\s*:/i.test(prevDesc)) {
                        metaTags.push(`{orig_type: ${origTypeRaw}}`);
                    }
                    if (origKeys && !/\{triggers\s*:/i.test(prevDesc)) {
                        metaTags.push(`{triggers: ${origKeys}}`);
                    }
                    if (metaTags.length > 0) {
                        const metaTag = metaTags.join(" ");
                        card.description = prevDesc ? `${metaTag}\n\n${prevDesc}` : metaTag;
                    }
                    card.keys = "";
                    card.type = "Archive";
                    if (!/^Orig:\s*/i.test(String(card.title || ""))) {
                        card.title = `Orig: ${String(card.title || "").trim()}`;
                    }
                }
            } else {
                O.f(request);
                Internal.getUsedTitles(true);
                if (!Internal.generateCard(request, ["", ""], true) && !Internal.generateCard(request, [
                    (oldCard.entry.match(/{title: ([\s\S]*?)}/)?.[1] || oldCard.title || request.title.replace(/\w\S*/g, word => (
                        word[0].toUpperCase() + word.slice(1).toLowerCase()
                    ))), oldCard.keys
                ], true)) {
                    constructCard(oldCard, newCardIndex());
                    Internal.getUsedTitles(true);
                    return false;
                }
            }
            if (!useOldInfo) {
                return true;
            }
            const basePrompt = AC.generation.pending[AC.generation.pending.length - 1].prompt;
            const sourceParts = [
                removeAutoProps(oldCard.entry),
                removeAutoProps(isolateNotesAndMemories(oldCard.description)[1]),
                (newInfo ? String(newInfo).trim() : "")
            ].map(s => String(s || "").trim()).filter(Boolean);
            if (sourceParts.length > 0) {
                const maxTotal = Math.floor(0.8 * (AC.signal.maxChars || 16000));
                const sourceBudget = Math.max(500, maxTotal - basePrompt.length - 4);
                const sourceLabel = `[Source Card: ${String(oldCard.title || request.title || "").trim()}]\n`;
                const sourceBlock = limitString(sourceLabel + sourceParts.join("\n\n"), sourceBudget);
                AC.generation.pending[AC.generation.pending.length - 1].prompt = (sourceBlock.trimEnd() + "\n\n" + basePrompt).trim();
            }
            return true;
        }
        // Sometimes it's helpful to log information elsewhere during development
        // This log card is separate and distinct from the LSIv2 console log
        static debugLog(...args) {
            const debugCardName = "Debug Log";
            banTitle(debugCardName);
            const card = getSingletonCard(true, O.f({
                type: AC.config.defaultCardType,
                title: debugCardName,
                keys: debugCardName,
                entry: "The debug console log will print to the notes section below.",
                description: Words.delimiter + "\nBEGIN DEBUG LOG"
            }));
            logToCard(card, ...args);
            return card;
        }
        static eraseAllAutoCards() {
            const cards = [];
            Internal.getUsedTitles(true);
            for (const card of storyCards) {
                if (Internal.SCContainerUnwrap(card.entry).startsWith("{title: ")) {
                    cards.push(card);
                }
            }
            for (const card of cards) {
                eraseCard(card);
            }
            auto.clear();
            forgetStuff();
            clearTransientTitles();
            AC.generation.pending = [];
            AC.database.memories.associations = {};
            if (AC.config.deleteAllAutoCards) {
                AC.config.deleteAllAutoCards = null;
            }
            return cards.length;
        }
        static getUsedTitles(isExternal = false) {
            if (isExternal) {
                bans.clear();
                isBanned("", true);
            } else if (0 < AC.database.titles.used.length) {
                return AC.database.titles.used;
            }
            // All unique used titles and keys encountered during this iteration
            const seen = new Set();
            auto.clear();
            clearTransientTitles();
            AC.database.titles.used = ["%@%"];
            for (const card of storyCards) {
                // Perform some common-sense maintenance while we're here
                const coerce = (str) => (typeof str === "string") ? str : "";
                const rawTitle = coerce(card.title);
                card.keys = coerce(card.keys);
                if (
                    card.keys.includes("\"agent\"")
                    || card.keys.includes("aidungeon")
                    || /task\s*[—–-]\s*do\s*not\s*edit/i.test(rawTitle)
                ) {
                    if (isExternal && !/task\s*[—–-]\s*do\s*not\s*edit/i.test(rawTitle)) {
                        O.s(card);
                    }
                    continue;
                }
                card.type = coerce(card.type).trim();
                card.title = coerce(card.title).trim();
                // card.keys should be left as-is
                card.description = coerce(card.description).trim();
                if (isExternal) {
                    O.s(card);
                } else if (!shouldProceed()) {
                    checkRemaining();
                    continue;
                }
                if ((card.type === SYS_CONFIG_TYPE) || (card.type === SYS_TASK_TYPE) || isProtectedInteropCard(card)) {
                    continue;
                }
                const allowManualBypass = (AC.config.manualBypassTitleFilters !== false);
                function parseManualRegistryTitle(raw) {
                    return allowManualBypass
                        ? normalizeManualTitle(raw).newTitle
                        : formatTitle(raw, true).newTitle;
                }
                // An ideal auto-card's entry starts with "{title: Example of Greatness}" (example)
                // An ideal auto-card's description contains "{updates: true, limit: 3200}" (example)
                if (checkPlurals(denumberName(stripStatusBadge(card.title.replace("\n", ""))), t => (isSystemBanned(t) || Internal.getBannedTitles().map(b => b.toLowerCase()).includes(t)), allowManualBypass)) {
                    checkRemaining();
                    continue;
                } else if (!card.keys.includes(",")) {
                    const cleanKeys = denumberName(card.keys.trim());
                    if ((2 < cleanKeys.length) && checkPlurals(cleanKeys, t => (isSystemBanned(t) || Internal.getBannedTitles().map(b => b.toLowerCase()).includes(t)))) {
                        checkRemaining();
                        continue;
                    }
                }

                // Detect and repair malformed auto-card properties in a fault-tolerant manner
                const traits = [Internal.SCContainerUnwrap(card.entry), card.description].map((str, i) => {
                    // Absolute abomination uwu
                    const hasUpdates = /updates?\s*:[\s\S]*?(?:(?:title|limit)s?\s*:|})/i.test(str);
                    const hasLimit = /limits?\s*:[\s\S]*?(?:(?:title|update)s?\s*:|})/i.test(str);
                    return [(function() {
                        if (hasUpdates || hasLimit) {
                            if (/titles?\s*:[\s\S]*?(?:(?:limit|update)s?\s*:|})/i.test(str)) {
                                return 2;
                            }
                            return false;
                        } else if (/titles?\s*:[\s\S]*?}/i.test(str)) {
                            return 1;
                        } else if (!(
                            (i === 0)
                            && /(?<!\$){[\s\S]*?}/.test(str)
                            && (str.match(/{/g)?.length === 1)
                            && (str.match(/}/g)?.length === 1)
                        )) {
                            return false;
                        }
                        const badTitleHeaderMatch = str.match(/{([\s\S]*?)}/);
                        if (!badTitleHeaderMatch) {
                            return false;
                        }
                        const inferredTitle = badTitleHeaderMatch[1].split(",")[0].trim();
                        if (
                            (2 < inferredTitle.length)
                            && (inferredTitle.length <= 100)
                            && (badTitleHeaderMatch[0].length < str.length)
                        ) {
                            // A rare case where the title's existence should be inferred from the enclosing {curly brackets}
                            return inferredTitle;
                        }
                        return false;
                    })(), hasUpdates, hasLimit];
                }).flat();
                if (traits.every(trait => !trait)) {
                    // This card contains no auto-card traits, not even malformed ones
                    checkRemaining();
                    continue;
                }
                const [
                    hasEntryTitle,
                    hasEntryUpdates,
                    hasEntryLimit,
                    hasDescTitle,
                    hasDescUpdates,
                    hasDescLimit
                ] = traits;
                // Handle all story cards which belong to the Auto-Cards ecosystem
                // May flag this damaged auto-card for later repairs
                // May flag this duplicate auto-card for deformatting (will become a regular story card)
                let repair = false;
                let release = false;
                const title = (function() {
                    let title = "";
                    if (typeof hasEntryTitle === "string") {
                        repair = true;
                        title = parseManualRegistryTitle(hasEntryTitle);
                        if (hasDescTitle && bad()) {
                            title = parseTitle(false);
                        }
                    } else if (hasEntryTitle) {
                        title = parseTitle(true);
                        if (hasDescTitle) {
                            repair = true;
                            if (bad()) {
                                title = parseTitle(false);
                            }
                        } else if (1 < card.entry.match(/titles?\s*:/gi)?.length) {
                            repair = true;
                        }
                    } else if (hasDescTitle) {
                        repair = true;
                        title = parseTitle(false);
                    }
                    if (bad()) {
                        repair = true;
                        title = parseManualRegistryTitle(card.title);
                        if (bad()) {
                            release = true;
                        } else {
                            seen.add(title);
                            auto.add(title.toLowerCase());
                        }
                    } else {
                        seen.add(title);
                        auto.add(title.toLowerCase());
                        const titleHeader = "{title: " + title + "}";
                        const cardEntryUnwrapped = Internal.SCContainerUnwrap(card.entry);
                        if (!repair && (
                            !((cardEntryUnwrapped === titleHeader) || cardEntryUnwrapped.startsWith(titleHeader + "\n"))
                            || (AC.config.SCContainerize && !Internal.SCContainerIsWrapped(card.entry))
                        )) {
                            repair = true;
                        }
                    }
                    function bad() {
                        return ((title === "") || checkPlurals(title, t => auto.has(t), allowManualBypass));
                    }
                    function parseTitle(fromEntry) {
                        const [sourceType, sourceText] = (function() {
                            if (fromEntry) {
                                return [hasEntryTitle, Internal.SCContainerUnwrap(card.entry)];
                            } else {
                                return [hasDescTitle, card.description];
                            }
                        })()
                        switch(sourceType) {
                        case 1: {
                            return parseManualRegistryTitle(isolateProperty(
                                sourceText,
                                /titles?\s*:[\s\S]*?}/i,
                                /(?:titles?\s*:|})/gi
                            )); }
                        case 2: {
                            return parseManualRegistryTitle(isolateProperty(
                                sourceText,
                                /titles?\s*:[\s\S]*?(?:(?:limit|update)s?\s*:|})/i,
                                /(?:(?:title|update|limit)s?\s*:|})/gi
                            )); }
                        default: {
                            return ""; }
                        }
                    }
                    return title;
                })();
                if (release) {
                    // Remove Auto-Cards properties from this incompatible story card
                    safeRemoveProps();
                    card.description = (card.description
                        .replace(/\s*Auto(?:-|\s*)Cards\s*will\s*contextualize\s*these\s*memories\s*:\s*/gi, "")
                        .replaceAll("%@%", "\n\n")
                        .trim()
                    );
                    seen.delete(title);
                    checkRemaining();
                    continue;
                }
                const memoryProperties = "{updates: " + (function() {
                    let updates = null;
                    if (hasDescUpdates) {
                        updates = parseUpdates(false);
                        if (hasEntryUpdates) {
                            repair = true;
                            if (bad()) {
                                updates = parseUpdates(true);
                            }
                        } else if (1 < card.description.match(/updates?\s*:/gi)?.length) {
                            repair = true;
                        }
                    } else if (hasEntryUpdates) {
                        repair = true;
                        updates = parseUpdates(true);
                    }
                    if (bad()) {
                        repair = true;
                        updates = AC.config.defaultCardsDoMemoryUpdates;
                    }
                    function bad() {
                        return (updates === null);
                    }
                    function parseUpdates(fromEntry) {
                        const updatesText = (isolateProperty(
                            (function() {
                                if (fromEntry) {
                                    return Internal.SCContainerUnwrap(card.entry);
                                } else {
                                    return card.description;
                                }
                            })(),
                            /updates?\s*:[\s\S]*?(?:(?:title|limit)s?\s*:|})/i,
                            /(?:(?:title|update|limit)s?\s*:|})/gi
                        ).toLowerCase().replace(/[^a-z]/g, ""));
                        if (Words.trues.includes(updatesText)) {
                            return true;
                        } else if (Words.falses.includes(updatesText)) {
                            return false;
                        } else {
                            return null;
                        }
                    }
                    return updates;
                })() + ", limit: " + (function() {
                    let limit = -1;
                    if (hasDescLimit) {
                        limit = parseLimit(false);
                        if (hasEntryLimit) {
                            repair = true;
                            if (bad()) {
                                limit = parseLimit(true);
                            }
                        } else if (1 < card.description.match(/limits?\s*:/gi)?.length) {
                            repair = true;
                        }
                    } else if (hasEntryLimit) {
                        repair = true;
                        limit = parseLimit(true);
                    }
                    if (bad()) {
                        repair = true;
                        limit = AC.config.defaultMemoryLimit;
                    } else {
                        limit = validateMemoryLimit(limit);
                    }
                    function bad() {
                        return (limit === -1);
                    }
                    function parseLimit(fromEntry) {
                        const limitText = (isolateProperty(
                            (function() {
                                if (fromEntry) {
                                    return Internal.SCContainerUnwrap(card.entry);
                                } else {
                                    return card.description;
                                }
                            })(),
                            /limits?\s*:[\s\S]*?(?:(?:title|update)s?\s*:|})/i,
                            /(?:(?:title|update|limit)s?\s*:|})/gi
                        ).replace(/[^0-9]/g, ""));
                        if ((limitText === "")) {
                            return -1;
                        } else {
                            return parseInt(limitText, 10);
                        }
                    }
                    return limit.toString();
                })() + "}";
                const savedCardKeyTags = extractKeyTag(card.description);
                if (!repair && (new RegExp("(?:^|\\n)" + memoryProperties + "(?:\\n|$)")).test(card.description)) {
                    // There are no serious repairs to perform
                    card.entry = cleanSpaces(card.entry);
                    const [notes, memories] = isolateNotesAndMemories(card.description);
                    const pureMemories = cleanSpaces(memories.replace(memoryProperties, "").replace(/\{keys?\s*:\s*[^}]+\}/gi, "").trim());
                    rejoinDescription(notes, memoryProperties, pureMemories);
                    if (savedCardKeyTags.length > 0) {
                        card.description = upsertKeyTag(card.description, savedCardKeyTags);
                    }
                    checkRemaining();
                    continue;
                }
                // Damage was detected, perform an adaptive repair on this auto-card's configurable properties
                card.description = card.description.replaceAll("%@%", "\n\n");
                card.entry = Internal.SCContainerUnwrap(card.entry).trimEnd();
                safeRemoveProps();
                //card.entry = limitString(("{title: " + title + "}\n" + card.entry).trimEnd(), 2000);

                card.entry = Internal.SCContainerWrap("{title: " + title + "}\n" + card.entry);
                const [left, right] = card.description.split("%@%");
                rejoinDescription(left, memoryProperties, right);
                if (savedCardKeyTags.length > 0) {
                    card.description = upsertKeyTag(card.description, savedCardKeyTags);
                }
                checkRemaining();
                function safeRemoveProps() {
                    if (typeof hasEntryTitle === "string") {
                        card.entry = card.entry.replace(/{[\s\S]*?}/g, "");
                    }
                    card.entry = removeAutoProps(card.entry);
                    const [notes, memories] = isolateNotesAndMemories(card.description);
                    card.description = notes + "%@%" + removeAutoProps(memories);
                    return;
                }
                function rejoinDescription(notes, memoryProperties, memories) {
                    card.description = limitString((notes + (function() {
                        if (notes === "") {
                            return "";
                        } else if (notes.endsWith("Auto-Cards will contextualize these memories:")) {
                            return "\n";
                        } else {
                            return "\n\n";
                        }
                    })() + memoryProperties + (function() {
                        if (memories === "") {
                            return "";
                        } else {
                            return "\n";
                        }
                    })() + memories), 10000);
                    return;
                }
                function isolateProperty(sourceText, propMatcher, propCleaner) {
                    return ((sourceText.match(propMatcher)?.[0] || "")
                        .replace(propCleaner, "")
                        .split(",")[0]
                        .trim()
                    );
                }
                // Observe literal card titles and keys
                function checkRemaining() {
                    const literalTitles = [card.title, ...card.keys.split(",")];
                    for (let i = 0; i < literalTitles.length; i++) {
                        const rawLiteral = literalTitles[i];
                        // The pre-format set inclusion check helps avoid superfluous formatTitle calls
                        literalTitles[i] = (literalTitles[i]
                            .replace(/["\.\?!;\(\):\[\]—{}]/g, " ")
                            .trim()
                            .replace(/\s+/g, " ")
                            .replace(/^'\s*/, "")
                            .replace(/\s*'$/, "")
                        );
                        if (seen.has(literalTitles[i])) {
                            continue;
                        }
                        const manualTitle = (i === 0) ? parseManualRegistryTitle(rawLiteral) : "";
                        if (manualTitle !== "") {
                            seen.add(manualTitle);
                        }
                        literalTitles[i] = formatTitle(literalTitles[i]).newTitle;
                        if (literalTitles[i] !== "") {
                            seen.add(literalTitles[i]);
                        }
                    }
                    return;
                }
                function denumberName(name) {
                    if (2 < (name.match(/[^\d\s]/g) || []).length) {
                        // Important for identifying LSIv2 auxiliary code cards when banned
                        return name.replace(/\s*\d+$/, "");
                    } else {
                        return name;
                    }
                }
                card.entry = Internal.SCContainerWrap(card.entry);

            }
            clearTransientTitles();
            AC.database.titles.used = [...seen];
            return AC.database.titles.used;
        }
        static getBannedTitles() {
            // AC.database.titles.banned is an array, not a set; order matters
            return AC.database.titles.banned;
        }
        static setBannedTitles(newBans, isFinalAssignment) {
            AC.database.titles.banned = [];
            AC.database.titles.pendingBans = [];
            AC.database.titles.pendingUnbans = [];
            for (let i = newBans.length - 1; 0 <= i; i--) {
                banTitle(newBans[i], isFinalAssignment);
            }
            return AC.database.titles.banned;
        }
        static getCard(predicate, getAll) {
            if (getAll) {
                // Return an array of card references which satisfy the given condition
                const collectedCards = [];
                for (const card of storyCards) {
                    if (predicate(card)) {
                        O.s(card);
                        collectedCards.push(card);
                    }
                }
                return collectedCards;
            }
            // Return a reference to the first card which satisfies the given condition
            for (const card of storyCards) {
                if (predicate(card)) {
                    return O.s(card);
                }
            }
            return null;
        }
        static getCardRejectionReason(rawTitle, isManual) {
            return getCardRejectionReason(rawTitle, isManual);
        }
    }); }
    function validateCooldown(cooldown) {
        return boundInteger(0, cooldown, 9999, 28);
    }
    function validateEntryLimit(entryLimit) {
        return boundInteger(200, entryLimit, 2000, 600);
    }
    function validateMemoryLimit(memoryLimit) {
        return boundInteger(1750, memoryLimit, 9900, 3200);
    }
    function validateMemCompRatio(memCompressRatio) {
        return boundInteger(20, memCompressRatio, 1250, 25);
    }
    function validateMinLookBackDist(minLookBackDist) {
        return boundInteger(2, minLookBackDist, 88, 7);
    }
    function getDefaultConfig() {
        function check(value, fallback = true, type = "boolean") {
            if (typeof value === type) {
                return value;
            } else {
                return fallback;
            }
        }
        const mode = (typeof DEFAULT_OPERATING_MODE === "string" && DEFAULT_OPERATING_MODE.toLowerCase().includes("classic")) ? "classic" : "entity";
        const isEntity = (mode === "entity");

        return O.s({
            // Is Auto-Cards / Entity Cards enabled?
            doAC: check(DEFAULT_DO_AC),
            // Operating mode: "entity" (Entity Cards) or "classic" (Classic Auto-Cards)
            operatingMode: mode,
            // Card creation trigger: "auto" (spontaneous after cooldown) or "manual" (only /ec --next or /ec <Title>)
            cardValueLanguage: check(DEFAULT_EC_CARD_VALUE_LANGUAGE, "auto", "string"),
            cardCreationTrigger: (typeof DEFAULT_CARD_CREATION_TRIGGER === "string" && /^manual$/i.test(DEFAULT_CARD_CREATION_TRIGGER.trim())) ? "manual" : "auto",
            playerCardMode: "readonly",
            // Header to replace "World Lore:" in context
            ECContextHeader: check(DEFAULT_EC_CONTEXT_HEADER, "Named Entities (NER):", "string"),
            // Entity Cards Presets
            ECPreset: check(DEFAULT_EC_PRESET, "standard", "string"),
            ECAutoPreset: check(DEFAULT_EC_AUTO_PRESET, true, "boolean"),
            // Delete all previously generated story cards?
            deleteAllAutoCards: null,
            // Pin the configuration interface story card near the top?
            pinConfigureCard: check(DEFAULT_PIN_CONFIGURE_CARD),
            // Minimum number of turns in between automatic card generation events?
            addCardCooldown: validateCooldown(DEFAULT_CARD_CREATION_COOLDOWN),

            // Mode-specific defaults
            bulletedListMode: check(isEntity ? false : DEFAULT_AC_USE_BULLETED_LIST_MODE),
            rawAIPromptMode: check(isEntity ? DEFAULT_EC_RAWAI_PROMPT_MODE : false),
            rawAIResponseMode: check(isEntity ? DEFAULT_EC_RAWAI_RESPONSE_MODE : false),
            autoTypeCards: check(isEntity ? DEFAULT_EC_AUTO_TYPE_CARDS : false),
            SCContainerize: check(isEntity ? DEFAULT_EC_SC_CONTAINERIZE : false),

            // Container settings
            SCContainerOpen: check(DEFAULT_EC_SC_CONTAINER_OPEN, "{ Entity: ", "string"),
            SCContainerClose: check(DEFAULT_EC_SC_CONTAINER_CLOSE, "\n}", "string"),
            SCContainerAIBeginSentinel: check(DEFAULT_EC_SC_AI_BEGIN_SENTINEL, "ENTITY_BEGIN", "string"),
            SCContainerAIEndSentinel: check(DEFAULT_EC_SC_AI_END_SENTINEL, "ENTITY_END", "string"),

            // Maximum allowed length for newly generated story card entries?
            defaultEntryLimit: validateEntryLimit(isEntity ? DEFAULT_EC_GENERATED_ENTRY_LIMIT : DEFAULT_GENERATED_ENTRY_LIMIT),
            // Do newly generated cards have memory updates enabled by default?
            defaultCardsDoMemoryUpdates: check(DEFAULT_NEW_CARDS_DO_MEMORY_UPDATES),
            // Default character limit before the card's memory bank is summarized?
            defaultMemoryLimit: validateMemoryLimit(DEFAULT_NEW_CARDS_MEMORY_LIMIT),
            // Approximately how much shorter should recently compressed memories be? (ratio = 10 * old / new)
            memoryCompressionRatio: validateMemCompRatio(DEFAULT_MEMORY_COMPRESSION_RATIO),
            // Ignore all-caps during title candidate detection?
            ignoreAllCapsTitles: check(DEFAULT_IGNORE_ALL_CAPS_TITLES),
            // Should player input actions (Do/Say/Story) be considered for future named entity detection?
            readFromInputs: check(DEFAULT_DETECT_TITLES_FROM_INPUTS),
            // How many (minimum) actions in the past does Auto-Cards look for named entities?
            minimumLookBackDistance: validateMinLookBackDist(DEFAULT_MINIMUM_LOOK_BACK_DISTANCE),
            // Allow manual player commands (/ec or /ac) to bypass common entity & banned title filters?
            manualBypassTitleFilters: check(DEFAULT_MANUAL_BYPASS_TITLE_FILTERS, true),
            // Inline key-focus marker for multi-name / nickname Person cards (null, "", or whitespace disables)
            keyFocusMarker: (typeof DEFAULT_KEY_FOCUS_MARKER === "string") ? DEFAULT_KEY_FOCUS_MARKER : "",
            // Title comment markers (string, RegExp, or array of strings/RegExps; null/empty disables)
            titleCommentMarker: DEFAULT_TITLE_COMMENT_MARKER,
            // Skip auto-creating Story Cards for entities already defined via structured Plot Essentials headings?
            skipPlotEssentialsEntities: (typeof DEFAULT_SKIP_PE_ENTITIES === "boolean") ? DEFAULT_SKIP_PE_ENTITIES : true,
            // Ignore OOC blocks during NER title scanning?
            ignoreOocBlocks: (typeof DEFAULT_IGNORE_OOC_BLOCKS === "boolean") ? DEFAULT_IGNORE_OOC_BLOCKS : true,
            // Filter common entities from background auto-detection?
            filterCommonEntities: check(DEFAULT_FILTER_COMMON_ENTITIES, true),
            // Filter possessive place/establishment phrases from background auto-detection?
            filterPossessivePlaces: check(DEFAULT_FILTER_POSSESSIVE_PLACES, true),
            // Rewind auto-created cards when Return by Death / TimeLoop advances to a new loop?
            rewindOnTimeLoop: check(DEFAULT_REWIND_ON_TIME_LOOP, true),
            // Piggyback card generation onto normal story turns via (card = `...`) tags?
            piggybackMode: check(DEFAULT_PIGGYBACK_MODE, false),
            // Containerize uncontainerized third-party/user Story Cards inside World Lore context?
            containerizeForeignContext: check(DEFAULT_CONTAINERIZE_FOREIGN_CONTEXT, false),

            // Card cleanup
            trimPhraseFragCards: check(DEFAULT_EC_TRIM_PHRASE_FRAG_CARDS, true),
            trimDelimiterFragCards: check(DEFAULT_EC_TRIM_DELIMITER_FRAG_CARDS, true),
            stripAsterisksCards: check(DEFAULT_EC_STRIP_ASTERISKS_CARDS, true),
            prettifyEmDashesCards: check(DEFAULT_EC_PRETTIFY_EMDASHES_CARDS, true),

            // Story cleanup
            trimPhraseFragStory: check(DEFAULT_TRIM_PHRASE_FRAG_STORY, false),
            trimDelimiterFragStory: check(DEFAULT_TRIM_DELIMITER_FRAG_STORY, false),
            stripAsterisksStory: check(DEFAULT_STRIP_ASTERISKS_STORY, false),
            prettifyEmDashesStory: check(DEFAULT_PRETTIFY_EMDASHES_STORY, true),
            normalizeWhitespaceStory: check(DEFAULT_NORMALIZE_WHITESPACE_STORY, false),

            // Debug settings
            showDebugData: check(DEFAULT_SHOW_DEBUG_DATA, false),
            showDebugDataSCRawAIEntry: check(DEFAULT_EC_SHOW_DEBUG_RAWAI_ENTRY, false),
            showDebugDataSCRawAIMemory: check(DEFAULT_EC_SHOW_DEBUG_RAWAI_MEMORY, false),

            // AI Prompts
            generationPrompt: check(
                isEntity ? DEFAULT_EC_CARD_GENERATION_PROMPT : DEFAULT_AC_CARD_GENERATION_PROMPT,
                isEntity ? DEFAULT_EC_CARD_GENERATION_PROMPT : DEFAULT_AC_CARD_GENERATION_PROMPT,
                "string"
            ),
            compressionPrompt: check(
                DEFAULT_CARD_MEMORY_COMPRESSION_PROMPT,
                DEFAULT_CARD_MEMORY_COMPRESSION_PROMPT,
                "string"
            ),
            defaultCardType: "auto-card",
            cleanPromptOnCardGen: check(DEFAULT_EC_CLEAN_PROMPT_ON_CARD_GEN, false),
            progressDisplay: check(DEFAULT_EC_PROGRESS_DISPLAY, "story")
        });
    }
    function getDefaultConfigBans() {
        if (typeof DEFAULT_BANNED_TITLES_LIST === "string") {
            return uniqueTitlesArray(DEFAULT_BANNED_TITLES_LIST.split(","));
        } else {
            return [
                "North", "East", "South", "West", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"
            ];
        }
    }
    function uniqueTitlesArray(titles) {
        const existingTitles = new Set();
        return (titles
            .map(title => title.trim().replace(/\s+/g, " "))
            .filter(title => {
                if (title === "") {
                    return false;
                }
                const lowerTitle = title.toLowerCase();
                if (existingTitles.has(lowerTitle)) {
                    return false;
                } else {
                    existingTitles.add(lowerTitle);
                    return true;
                }
            })
        );
    }
    function boundInteger(lowerBound, value, upperBound, fallback) {
        if (!Number.isInteger(value)) {
            if (!Number.isInteger(fallback)) {
                throw new Error("Invalid arguments: value and fallback are not integers");
            }
            value = fallback;
        }
        if (Number.isInteger(lowerBound) && (value < lowerBound)) {
            if (Number.isInteger(upperBound) && (upperBound < lowerBound)) {
                throw new Error("Invalid arguments: The inequality (lowerBound <= upperBound) must be satisfied");
            }
            return lowerBound;
        } else if (Number.isInteger(upperBound) && (upperBound < value)) {
            return upperBound;
        } else {
        return value;
        }
    }
    function limitString(str, lengthLimit) {
        if (lengthLimit < str.length) {
            return str.slice(0, lengthLimit).trim();
        } else {
        return str;
        }
    }
    function cleanSpaces(unclean) {
        return (unclean
            .replace(/\s*\n\s*/g, "\n")
            .replace(/\t/g, " ")
            .replace(/  +/g, " ")
        );
    }
    function isolateNotesAndMemories(str) {
        const bisector = str.search(/\s*(?:\{?\s*(?:title|update|limit)s?\s*:)\s*/i);
        if (bisector === -1) {
            return [str, ""];
        } else {
        return [str.slice(0, bisector), str.slice(bisector)];
        }
    }
    function removeAutoProps(str) {
        const playerMetaBraceRx = /\{[^{}]*\b(?:player|groups?|aliases)\s*:[^{}]*\}/gi;
        const placeholderBraceRx = /\$\{[^{}]*\}/g;
        const stashedPlayerMeta = [];
        const stashedPlaceholders = [];
        const preStashed = String(str || "")
            .replace(placeholderBraceRx, m => {
                const key = `\u200B__EC_PH_${stashedPlaceholders.length}__\u200B`;
                stashedPlaceholders.push(m);
                return key;
            })
            .replace(playerMetaBraceRx, m => {
                const key = `\u200B__EC_PMETA_${stashedPlayerMeta.length}__\u200B`;
                stashedPlayerMeta.push(m);
                return key;
            });
        let cleaned = cleanSpaces(preStashed
            .replace(/\s*{([\s\S]*?)}\s*/g, (bracedMatch, enclosedProperties) => {
                if (enclosedProperties.trim().length < 150) {
                    return "\n";
                } else {
                    return bracedMatch;
                }
            })
            .replace((
                /\s*(?:{|(?:title|update|limit)s?\s*:)(?:[\s\S]{0,150}?)(?=(?:title|update|limit)s?\s*:|})\s*/gi
            ), "\n")
            .replace(/\s*(?:{|(?:title|update|limit)s?\s*:|})\s*/gi, "\n")
            .trim()
        );
        for (let i = 0; i < stashedPlayerMeta.length; i++) {
            cleaned = cleaned.replace(`\u200B__EC_PMETA_${i}__\u200B`, () => stashedPlayerMeta[i]);
        }
        for (let i = 0; i < stashedPlaceholders.length; i++) {
            cleaned = cleaned.replace(`\u200B__EC_PH_${i}__\u200B`, () => stashedPlaceholders[i]);
        }
        return cleaned;
    }
    function getECRoster() {
        if (globalThis.AIDMp && typeof globalThis.AIDMp.discoverRoster === "function") {
            return globalThis.AIDMp.discoverRoster({
                info: typeof info === "object" ? info : null,
                storyCards: Array.isArray(storyCards) ? storyCards : []
            });
        }
        return { players: [], aliasToCanon: {}, groups: {}, isMultiplayer: false };
    }
    function isProtectedPlayerTitle(rawTitle) {
        const roster = getECRoster();
        return Boolean(globalThis.AIDMp && globalThis.AIDMp.isPlayerCharacter(String(rawTitle || ""), roster));
    }
    function insertTitle(prompt, title) {
        return prompt.replace((
            /(?:[%\$]+\s*|[%\$]*){+\s*(?:titles?|names?|characters?|class(?:es)?|races?|locations?|factions?)\s*}+/gi
        ), title);
    }
    function prose(...args) {
        return args.join("\n");
    }
    function buildKeys(keys, key, maxLen = MAX_BACKEND_KEYS_LEN) {
        key = key.trim().replace(/\s+/g, " ");
        const keyset = [];
        if (key === "") {
            return keys;
        } else if (keys.trim() !== "") {
            keyset.push(...keys.split(","));
            const lowerKey = key.toLowerCase();
            for (let i = keyset.length - 1; 0 <= i; i--) {
                const preKey = keyset[i].trim().replace(/\s+/g, " ").toLowerCase();
                if ((preKey === "") || preKey.includes(lowerKey)) {
                    keyset.splice(i, 1);
                }
            }
        }
        if (key.length < 6) {
            keyset.push(...[
                " " + key + " ", " " + key + "'", "\"" + key + " ", " " + key + ".", " " + key + "?", " " + key + "!", " " + key + ";", "'" + key + " ", "(" + key + " ", " " + key + ")", " " + key + ":", " " + key + "\"", "[" + key + " ", " " + key + "]", "—" + key + " ", " " + key + "—", "{" + key + " ", " " + key + "}"
            ]);
        } else if (key.length < 9) {
            keyset.push(...[
                key + " ", " " + key, key + "'", "\"" + key, key + ".", key + "?", key + "!", key + ";", "'" + key, "(" + key, key + ")", key + ":", key + "\"", "[" + key, key + "]", "—" + key, key + "—", "{" + key, key + "}"
            ]);
        } else {
            keyset.push(key);
        }
        keys = keyset[0] || key;
        let i = 1;
        while ((i < keyset.length) && ((keys.length + 1 + keyset[i].length) <= maxLen)) {
            keys += "," + keyset[i];
            i++;
        }
        return keys;
    }
    function getTitleCommentMatchers() {
        const cfg = (AC && AC.config && ("titleCommentMarker" in AC.config))
            ? AC.config.titleCommentMarker
            : DEFAULT_TITLE_COMMENT_MARKER;
        if (cfg === null || cfg === undefined || cfg === "") return [];
        const list = Array.isArray(cfg) ? cfg : [cfg];
        const matchers = [];
        for (const item of list) {
            if (item instanceof RegExp) {
                matchers.push(new RegExp(item.source, item.flags.replace(/[gy]/g, "")));
            } else if (typeof item === "string") {
                const trimmed = item.trim();
                if (trimmed.startsWith("rx:") && trimmed.length > 3) {
                    matchers.push(new RegExp(trimmed.slice(3)));
                } else if (trimmed.length > 0) {
                    matchers.push(new RegExp(escapeRxLiteral(trimmed)));
                }
            }
        }
        return matchers;
    }
    function splitTitleComment(rawTitle) {
        const inputStr = String(rawTitle || "").trim().replace(/\s+/g, " ");
        if (!inputStr) {
            return { displayTitle: "", baseTitle: "", separator: "", comment: "" };
        }
        const matchers = getTitleCommentMatchers();
        let bestIdx = -1;
        let bestMatch = "";
        for (const rx of matchers) {
            const m = rx.exec(inputStr);
            if (m && m.index >= 0 && (bestIdx === -1 || m.index < bestIdx)) {
                bestIdx = m.index;
                bestMatch = m[0];
            }
        }
        if (bestIdx === -1) {
            return { displayTitle: inputStr, baseTitle: inputStr, separator: "", comment: "" };
        }
        const baseTitle = inputStr.slice(0, bestIdx).trim();
        const comment = inputStr.slice(bestIdx + bestMatch.length).trim();
        const normalizedSep = bestMatch.startsWith(":") ? ": " : (bestMatch.trim() === "#" ? " # " : bestMatch);
        if (!baseTitle) {
            return { displayTitle: inputStr, baseTitle: "", separator: normalizedSep, comment };
        }
        return {
            displayTitle: comment ? (baseTitle + normalizedSep + comment) : baseTitle,
            baseTitle,
            separator: normalizedSep,
            comment
        };
    }
    function getKeyFocusMarker() {
        const m = AC?.config?.keyFocusMarker;
        if (typeof m !== "string") return "";
        const trimmed = m.trim();
        return trimmed.length > 0 ? trimmed : "";
    }
    function escapeRxLiteral(str) {
        return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
    function extractKeyFocusSpec(rawTitle) {
        const inputStr = String(rawTitle || "");
        const marker = getKeyFocusMarker();
        if (!marker) {
            return { cleanTitle: inputStr.trim().replace(/\s+/g, " "), focusWords: [] };
        }
        const esc = escapeRxLiteral(marker);
        const focusWords = [];
        const seenFocus = new Set();
        function pushFocus(raw) {
            const w = String(raw || "").replace(/^[,.;:!?]+|[,.;:!?]+$/g, "").trim();
            if (!w) return;
            const low = w.toLowerCase();
            if (!seenFocus.has(low)) {
                seenFocus.add(low);
                focusWords.push(w);
            }
        }
        let cleaned = inputStr;
        const parenRx = /\(([^()]+)\)/g;
        cleaned = cleaned.replace(parenRx, (full, inner) => {
            if (!inner.includes(marker)) return full;
            const parts = inner.split(",");
            for (const part of parts) {
                const p = part.trim();
                if (p.startsWith(marker)) {
                    pushFocus(p.slice(marker.length));
                }
            }
            return " ";
        });
        const quotedRx = new RegExp("(^|\\s)" + esc + "(?:\"([^\"]+)\"|\\u201C([^\\u201D]+)\\u201D)", "g");
        cleaned = cleaned.replace(quotedRx, (_, lead, dq, sq) => {
            const phrase = String(dq || sq || "").trim();
            if (phrase) pushFocus(phrase);
            return lead + phrase;
        });
        const inlineRx = new RegExp("(^|\\s)" + esc + "([^\\s" + esc + "\"\\u201C\\u201D]+)", "g");
        cleaned = cleaned.replace(inlineRx, (_, lead, word) => {
            pushFocus(word);
            return lead + word;
        });
        return {
            cleanTitle: cleaned.trim().replace(/\s+/g, " "),
            focusWords
        };
    }
    function extractTriggersTag(description) {
        const m = String(description || "").match(/\{triggers\s*:\s*([^}]+)\}/i);
        return m ? m[1].trim() : "";
    }
    function upsertTriggersTag(description, fullKeys) {
        const keysStr = String(fullKeys || "").trim();
        let desc = String(description || "");
        if (keysStr.length <= UI_KEYS_OVERFLOW_THRESHOLD) {
            return desc
                .replace(/\{triggers\s*:\s*[^}]+\}\s*/gi, "")
                .replace(/\n{3,}/g, "\n\n")
                .trim();
        }
        const tag = `{triggers: ${keysStr}}`;
        if (/\{triggers\s*:\s*[^}]+\}/i.test(desc)) {
            return desc.replace(/\{triggers\s*:\s*[^}]+\}/i, () => tag);
        }
        const memMarker = "Auto-Cards will contextualize these memories:";
        const memIdx = desc.indexOf(memMarker);
        if (memIdx !== -1) {
            const before = desc.slice(0, memIdx).trimEnd();
            const after = desc.slice(memIdx);
            return (before ? `${before}\n\n${tag}\n\n` : `${tag}\n\n`) + after;
        }
        const ulMatch = desc.match(/\{updates?\s*:[\s\S]*?\}/i);
        if (ulMatch && typeof ulMatch.index === "number") {
            const before = desc.slice(0, ulMatch.index).trimEnd();
            const after = desc.slice(ulMatch.index);
            return (before ? `${before}\n\n${tag}\n\n` : `${tag}\n\n`) + after;
        }
        return desc ? `${tag}\n\n${desc}` : tag;
    }
    function extractKeyTag(description) {
        const m = String(description || "").match(/\{keys?\s*:\s*([^}]+)\}/i);
        if (!m) return [];
        return m[1].split(",").map(s => s.trim()).filter(Boolean);
    }
    function upsertKeyTag(description, focusWords) {
        const words = (Array.isArray(focusWords) ? focusWords : []).map(s => String(s || "").trim()).filter(Boolean);
        const desc = String(description || "");
        if (words.length === 0) return desc;
        const tag = `{key: ${words.join(", ")}}`;
        if (/\{keys?\s*:\s*[^}]+\}/i.test(desc)) {
            return desc.replace(/\{keys?\s*:\s*[^}]+\}/i, tag);
        }
        const ulMatch = desc.match(/\{updates\s*:\s*(?:true|false)\s*,\s*limit\s*:\s*\d+\}/i);
        if (ulMatch) {
            return desc.replace(ulMatch[0], `${ulMatch[0]}\n${tag}`);
        }
        return desc ? `${tag}\n${desc}` : tag;
    }
    function isPersonType(typeVal) {
        return /^(?:person|character|npc|char|who)$/i.test(String(typeVal || "").trim());
    }
    function pickDefaultFocusWord(words) {
        if (!Array.isArray(words) || words.length === 0) return "";
        const skipSet = new Set(
            [...Words.honorifics, ...Words.abbreviations, ...Words.peerage]
                .map(w => String(w || "").replace(/\./g, "").toLowerCase())
                .filter(Boolean)
        );
        for (const w of words) {
            const norm = String(w || "").replace(/\./g, "").toLowerCase();
            if (norm && !skipSet.has(norm)) return w;
        }
        return words[0];
    }
    function buildEntityKeys(keysStart, fullTitle, isPerson, focusWords, maxLen = MAX_BACKEND_KEYS_LEN) {
        const cleanFull = String(fullTitle || "").trim().replace(/\s+/g, " ");
        if (!cleanFull) return String(keysStart || "");
        const words = cleanFull.split(" ").filter(Boolean);
        const explicitTargets = (Array.isArray(focusWords) ? focusWords : [])
            .map(w => String(w || "").trim())
            .filter(Boolean);
        if (!isPerson || (words.length <= 1 && explicitTargets.length === 0)) {
            const base = buildKeys(String(keysStart || ""), cleanFull);
            if (explicitTargets.length === 0) return base;
            const out = base ? base.split(",").filter(Boolean) : [];
            const seenNonPerson = new Set(out.map(t => t.toLowerCase()));
            for (const fw of explicitTargets) {
                const low = fw.toLowerCase();
                if (!seenNonPerson.has(low)) {
                    seenNonPerson.add(low);
                    out.push(fw);
                }
            }
            let packed = out[0] || "";
            for (let i = 1; i < out.length; i++) {
                if ((packed.length + 1 + out[i].length) <= maxLen) packed += "," + out[i];
            }
            return packed;
        }
        const targets = explicitTargets.length > 0 ? explicitTargets : [pickDefaultFocusWord(words)].filter(Boolean);
        const seed = [cleanFull];
        const seen = new Set([cleanFull.toLowerCase()]);
        for (const fw of targets) {
            if (/\s/.test(fw)) {
                const lower = fw.toLowerCase();
                if (!seen.has(lower)) {
                    seen.add(lower);
                    seed.push(fw);
                }
                continue;
            }
            const expanded = buildKeys("", fw).split(",").filter(Boolean);
            for (const tok of expanded) {
                const lower = tok.toLowerCase();
                if (!seen.has(lower)) {
                    seen.add(lower);
                    seed.push(tok);
                }
            }
        }
        let packed = seed[0];
        for (let i = 1; i < seed.length; i++) {
            if ((packed.length + 1 + seed[i].length) <= maxLen) {
                packed += "," + seed[i];
            }
        }
        return packed;
    }
    function getConfigureCardTemplate() {
        const names = getControlVariants().configure;
        return O.f({
            type: SYS_CONFIG_TYPE,
            title: names.title,
            keys: names.keys,
            entry: getConfigureCardEntry(),
            description: getConfigureCardDescription()
        });
    }
    function getConfigureCardEntry() {
        const isEntity = (AC.config.operatingMode === "entity");
        return prose(
            "> Auto-Cards / Entity Cards automatically creates and updates plot-relevant story cards while you play. Configure settings by replacing \"false\" with \"true\" (and vice versa) or by adjusting numbers/strings.",
            "> Enable Auto-Cards: " + AC.config.doAC,
            "> Operating Mode: " + (isEntity ? "Entity Cards" : "Classic Auto-Cards"),
            "> Card creation trigger: " + AC.config.cardCreationTrigger,
            "> Card value language: " + (AC.config.cardValueLanguage || "auto"),
            "> Player card mode: " + (AC.config.playerCardMode || "readonly"),
            "> Show detailed guide: false",
            "> Delete all automatic story cards: false",
            "> Reset all config settings and prompts: false",
            "> Pin this config card near the top: " + AC.config.pinConfigureCard,
            "> Minimum turns cooldown for new cards: " + AC.config.addCardCooldown,
            ...(isEntity ? [] : ["> New cards use a bulleted list format: " + AC.config.bulletedListMode]),
            "> Maximum entry length for new cards: " + AC.config.defaultEntryLimit,
            "> New cards perform memory updates: " + AC.config.defaultCardsDoMemoryUpdates,
            "> Card memory bank preferred length: " + AC.config.defaultMemoryLimit,
            "> Memory summary compression ratio: " + AC.config.memoryCompressionRatio,
            "> Exclude all-caps from title detection: " + AC.config.ignoreAllCapsTitles,
            "> Also detect titles from player inputs: " + AC.config.readFromInputs,
            "> Minimum turns age for title detection: " + AC.config.minimumLookBackDistance,
            "> Manual commands bypass title filters: " + AC.config.manualBypassTitleFilters,
            "> Filter common entities from auto-detection: " + AC.config.filterCommonEntities,
            "> Filter possessive places from auto-detection: " + AC.config.filterPossessivePlaces,
            "> Skip Plot Essentials entities: " + AC.config.skipPlotEssentialsEntities,
            "> Ignore OOC blocks in title scan: " + AC.config.ignoreOocBlocks,
            "> Rewind auto-cards on time loop: " + AC.config.rewindOnTimeLoop,
            "> Piggyback card generation on story turns: " + AC.config.piggybackMode,
            "> Containerize foreign lore in context: " + AC.config.containerizeForeignContext,
            "> Trim story phrase frag: " + AC.config.trimPhraseFragStory,
            "> Trim story quote frag: " + AC.config.trimDelimiterFragStory,
            "> Strip story asterisks: " + AC.config.stripAsterisksStory,
            "> Prettify story em dashes: " + AC.config.prettifyEmDashesStory,
            "> Normalize story whitespace: " + AC.config.normalizeWhitespaceStory,
            "> Log debug data in a separate card: " + AC.config.showDebugData
        );
    }
    function getConfigureCardDescription() {
        const isEntity = (AC.config.operatingMode === "entity");
        return limitString(O.v(prose(
            Words.delimiter,
            ...(isEntity ? [] : [
                "> AI prompt to generate new cards:",
                limitString(AC.config.generationPrompt.trim(), 4350).trimEnd(),
                Words.delimiter
            ]),
            "> AI prompt to summarize card memories:",
            limitString(AC.config.compressionPrompt.trim(), 4350).trimEnd(),
            Words.delimiter,
            "> Titles banned from new card creation:",
            AC.database.titles.banned.join(", ")
        )), 9850);
    }
    function getECConfigureCardTemplate() {
        const names = getControlVariants().configureEC;
        return O.f({
            type: SYS_CONFIG_TYPE,
            title: names.title,
            keys: names.keys,
            entry: getECConfigureCardEntry(),
            description: getECConfigureCardDescription()
        });
    }
    function getECConfigureCardEntry() {
        const isActive = (AC.config.operatingMode === "entity");
        const presetLabel = AC.config.ECPreset ? (AC.config.ECPreset[0].toUpperCase() + AC.config.ECPreset.slice(1).toLowerCase()) : "Standard";
        return prose(
            "> Entity Cards (EC) configuration. When in Classic Auto-Cards mode, this card is marked Inactive but preserved.",
            "> Status: " + (isActive ? "Active" : "Inactive"),
            "> Active Preset: " + presetLabel,
            "> Auto-select preset by model: " + AC.config.ECAutoPreset,
            "> Context Header: " + JSON.stringify(AC.config.ECContextHeader),
            "> Auto type story cards: " + AC.config.autoTypeCards,
            "> Use custom container: " + AC.config.SCContainerize,
            "> Container open string: " + JSON.stringify(AC.config.SCContainerOpen),
            "> Container close string: " + JSON.stringify(AC.config.SCContainerClose),
            "> AI begin sentinel: " + JSON.stringify(AC.config.SCContainerAIBeginSentinel),
            "> AI end sentinel: " + JSON.stringify(AC.config.SCContainerAIEndSentinel),
            "> Trim card phrase frags: " + AC.config.trimPhraseFragCards,
            "> Trim card quote frags: " + AC.config.trimQuoteFragCards,
            "> Trim card delimiter frags: " + AC.config.trimDelimiterFragCards,
            "> Strip card asterisks: " + AC.config.stripAsterisksCards,
            "> Prettify card em dashes: " + AC.config.prettifyEmDashesCards,
            "> Log raw ai entry data: " + AC.config.showDebugDataSCRawAIEntry,
            "> Log raw ai memory data: " + AC.config.showDebugDataSCRawAIMemory,
            "> Clean prompt on card generation: " + AC.config.cleanPromptOnCardGen,
            "> Progress display: " + AC.config.progressDisplay
        );
    }
    function getECConfigureCardDescription() {
        return limitString(O.v(prose(
            Words.delimiter,
            "> AI prompt to generate new entity cards (live editable template):",
            limitString(AC.config.generationPrompt.trim(), 4350).trimEnd()
        )), 9850);
    }
    function detectModelTier() {
        const model = ((typeof info === "object" && info?.storyModel?.name) || "").toLowerCase();
        if (!model) return "standard";
        if (/fable|muse|wayfarer small|madness/i.test(model)) {
            return "lite";
        }
        if (/author|writer|co-writer/i.test(model)) {
            return "authoring";
        }
        return "standard";
    }
    function applyModeSwitch(newMode) {
        const isNowEntity = (newMode === "entity");
        AC.config.operatingMode = isNowEntity ? "entity" : "classic";
        AC.config.SCContainerize = isNowEntity;
        AC.config.rawAIPromptMode = isNowEntity;
        AC.config.rawAIResponseMode = isNowEntity;
        AC.config.autoTypeCards = isNowEntity;
        AC.config.bulletedListMode = !isNowEntity;
        AC.config.generationPrompt = isNowEntity ? (EC_PRESETS[AC.config.ECPreset] || DEFAULT_EC_CARD_GENERATION_PROMPT) : DEFAULT_AC_CARD_GENERATION_PROMPT;
        AC.config.defaultEntryLimit = validateEntryLimit(isNowEntity ? DEFAULT_EC_GENERATED_ENTRY_LIMIT : DEFAULT_GENERATED_ENTRY_LIMIT);

        // Sync master card
        const masterTemplate = getConfigureCardTemplate();
        const masterCard = Internal.getCard(c => c && matchesSysCard(c, masterTemplate));
        if (masterCard) {
            masterCard.entry = masterCard.entry.replace(
                /(?:>\s*)?(?:\*EC\s+)?Operating Mode:\s*[^\n]+/i,
                "> Operating Mode: " + (isNowEntity ? "Entity Cards" : "Classic Auto-Cards")
            );
            masterCard.entry = masterCard.entry.replace(
                /(?:>\s*)?Maximum entry length for new cards:\s*\d+/i,
                "> Maximum entry length for new cards: " + AC.config.defaultEntryLimit
            );
            masterCard.description = getConfigureCardDescription();
        }

        // Sync companion card non-destructively (always persistent in SysConfig)
        const ecTemplate = getECConfigureCardTemplate();
        banTitle(stripStatusBadge(ecTemplate.title));
        const ecCard = getSingletonCard(true, ecTemplate);
        if (ecCard) {
            ecCard.title = ecTemplate.title;
            ecCard.type = SYS_CONFIG_TYPE;
            if (ecCard.entry) {
                ecCard.entry = ecCard.entry.replace(
                    /(?:>\s*)?Status:\s*[^\n]+/i,
                    "> Status: " + (isNowEntity ? "Active" : "Inactive")
                );
            }
        }

        notify("Operating Mode set to: " + (isNowEntity ? "Entity Cards" : "Classic Auto-Cards"));
    }
    function processECConfigureCard() {
        const isEntity = (AC.config.operatingMode === "entity");
        const ecTemplate = getECConfigureCardTemplate();
        banTitle(stripStatusBadge(ecTemplate.title));

        // Persistent single companion card in SysConfig regardless of operatingMode or doAC
        const ecCard = getSingletonCard(true, ecTemplate);
        if (!ecCard) return;

        // Auto-detect model preset if enabled and not already customized
        if (isEntity && AC.config.ECAutoPreset && (AC.config.ECPreset !== "custom") && (typeof info === "object") && info?.storyModel?.name) {
            const detected = detectModelTier();
            if (detected !== AC.config.ECPreset) {
                AC.config.ECPreset = detected;
                if (EC_PRESETS[detected]) {
                    AC.config.generationPrompt = EC_PRESETS[detected];
                }
                ecCard.entry = getECConfigureCardEntry();
                ecCard.description = getECConfigureCardDescription();
            }
        }

        // Pin companion card directly beneath master card if pinned
        if (AC.config.pinConfigureCard && (storyCards.length >= 2)) {
            const masterTemplate = getConfigureCardTemplate();
            const masterIdx = storyCards.findIndex(c => c && matchesSysCard(c, masterTemplate));
            const ecIdx = storyCards.indexOf(ecCard);
            if (masterIdx !== -1 && ecIdx !== -1 && ecIdx !== masterIdx + 1) {
                storyCards.splice(ecIdx, 1);
                storyCards.splice(masterIdx + 1, 0, ecCard);
            }
        }

        // In Classic mode: non-destructive persistence check
        if (!isEntity) {
            if (ecCard.entry) {
                const userSettings = extractSettings(ecCard.entry);
                const statusVal = typeof userSettings.status === "string" ? userSettings.status.toLowerCase() : userSettings.status;
                if (statusVal === "active" || statusVal === true) {
                    applyModeSwitch("entity");
                    return;
                }
                if (!/Status:\s*Inactive/i.test(ecCard.entry)) {
                    ecCard.entry = ecCard.entry.replace(/(?:>\s*)?Status:\s*[^\n]+/i, "> Status: Inactive");
                }
            }
            return;
        }

        // In Entity mode:
        // Description check (user custom prompt)
        if (ecCard.description && (ecCard.description !== getECConfigureCardDescription())) {
            const descConfigs = ecCard.description.split(Words.delimiter).slice(1);
            if (descConfigs.length > 0) {
                const headerPattern = /^\s*>\s*AI prompt to generate new entity cards[^:]*:\s*/i;
                const promptText = descConfigs[0].replace(headerPattern, "").trim();
                if (promptText && (promptText !== AC.config.generationPrompt.trim())) {
                    const matchedPreset = Object.keys(EC_PRESETS).find(k => EC_PRESETS[k].trim() === promptText);
                    if (matchedPreset) {
                        AC.config.ECPreset = matchedPreset;
                        AC.config.generationPrompt = EC_PRESETS[matchedPreset];
                        ecCard.entry = getECConfigureCardEntry();
                    } else {
                        AC.config.generationPrompt = promptText;
                        if (AC.config.ECPreset !== "custom") {
                            AC.config.ECPreset = "custom";
                            notify("Template modified: Active Preset set to Custom");
                            ecCard.entry = getECConfigureCardEntry();
                        }
                    }
                }
            }
        }

        // Entry check (user settings)
        if (ecCard.entry !== ecTemplate.entry) {
            const settings = extractSettings(ecCard.entry);
            const statusVal = typeof settings.status === "string" ? settings.status.toLowerCase() : settings.status;
            if (statusVal === "inactive" || statusVal === false) {
                applyModeSwitch("classic");
                return;
            }
            if (settings.activepreset) {
                const reqPreset = settings.activepreset.toLowerCase();
                if (["standard", "lite", "authoring", "custom"].includes(reqPreset) && (reqPreset !== AC.config.ECPreset)) {
                    AC.config.ECPreset = reqPreset;
                    if (EC_PRESETS[reqPreset]) {
                        AC.config.generationPrompt = EC_PRESETS[reqPreset];
                    }
                    notify("Entity Cards preset set to: " + reqPreset[0].toUpperCase() + reqPreset.slice(1));
                }
            }
            if (typeof settings.autoselectpresetbymodel === "boolean") {
                AC.config.ECAutoPreset = settings.autoselectpresetbymodel;
            }
            if (typeof settings.contextheader === "string") {
                AC.config.ECContextHeader = settings.contextheader;
            }
            if (typeof settings.autotypestorycards === "boolean") {
                AC.config.autoTypeCards = settings.autotypestorycards;
            }
            if (typeof settings.usecustomcontainer === "boolean") {
                AC.config.SCContainerize = settings.usecustomcontainer;
            }
            if (typeof settings.containeropenstring === "string") {
                AC.config.SCContainerOpen = settings.containeropenstring;
            }
            if (typeof settings.containerclosestring === "string") {
                AC.config.SCContainerClose = settings.containerclosestring;
            }
            if (typeof settings.aibeginsentinel === "string") {
                AC.config.SCContainerAIBeginSentinel = settings.aibeginsentinel;
            }
            if (typeof settings.aiendsentinel === "string") {
                AC.config.SCContainerAIEndSentinel = settings.aiendsentinel;
            }
            if (typeof settings.trimcardphrasefrags === "boolean") {
                AC.config.trimPhraseFragCards = settings.trimcardphrasefrags;
            }
            if (typeof settings.trimcardquotefrags === "boolean") {
                AC.config.trimQuoteFragCards = settings.trimcardquotefrags;
            }
            if (typeof settings.trimcarddelimiterfrags === "boolean") {
                AC.config.trimDelimiterFragCards = settings.trimcarddelimiterfrags;
            }
            if (typeof settings.stripcardasterisks === "boolean") {
                AC.config.stripAsterisksCards = settings.stripcardasterisks;
            }
            if (typeof settings.prettifycardemdashes === "boolean") {
                AC.config.prettifyEmDashesCards = settings.prettifycardemdashes;
            }
            if (typeof settings.lograwaientrydata === "boolean") {
                AC.config.showDebugDataSCRawAIEntry = settings.lograwaientrydata;
            }
            if (typeof settings.lograwaimemorydata === "boolean") {
                AC.config.showDebugDataSCRawAIMemory = settings.lograwaimemorydata;
            }
            if (typeof settings.cleanpromptoncardgeneration === "boolean") {
                AC.config.cleanPromptOnCardGen = settings.cleanpromptoncardgeneration;
            }
            if (typeof settings.progressdisplay === "string") {
                const pd = settings.progressdisplay.toLowerCase().trim();
                if (pd === "toast" || pd === "story") {
                    AC.config.progressDisplay = pd;
                }
            }
            ecCard.entry = getECConfigureCardEntry();
            ecCard.description = getECConfigureCardDescription();
        }
    }
    function matchesSysCard(card, templateCard) {
        if (!card || typeof card !== "object" || !templateCard) return false;
        const cleanKeys = stripCrossSlotStamp(card.keys);
        if (templateCard.keys && cleanKeys === templateCard.keys) return true;
        const cTitle = String(card.title || "");
        const tBase = stripStatusBadge(templateCard.title).toLowerCase();
        const cBase = stripStatusBadge(cTitle).toLowerCase();
        if ((card.type === SYS_CONFIG_TYPE || card.type === SYS_TASK_TYPE) && cBase === tBase) return true;
        if (card.title === templateCard.title && cBase === tBase && templateCard.type !== SYS_CONFIG_TYPE) return true;
        if (/^(?:Configure|Edit to enable)\s+/i.test(cTitle)) {
            const legacyBase = stripStatusBadge(cTitle).replace(/^Configure\s+/i, "").trim().toLowerCase();
            if (legacyBase === tBase || cBase === tBase) return true;
        }
        return false;
    }
    // Returns the template-specified singleton card (or secondary variant) after:
    // 1) Erasing all inferior duplicates
    // 2) Repairing damaged types, titles and keys
    // 3) Constructing a new singleton card if it doesn't exist
    function getSingletonCard(allowConstruction, templateCard, secondaryCard) {
        let singletonCard = null;
        const excessCards = [];
        for (const card of storyCards) {
            O.s(card);
            if (!matchesSysCard(card, templateCard)) continue;
            const cleanKeys = stripCrossSlotStamp(card.keys);
            const exactTitleAndKeys = (stripStatusBadge(card.title) === stripStatusBadge(templateCard.title)) && (cleanKeys === templateCard.keys);
            if (singletonCard === null) {
                singletonCard = card;
            } else if (exactTitleAndKeys) {
                excessCards.push(singletonCard);
                singletonCard = card;
            } else {
                const prevExact = (stripStatusBadge(singletonCard.title) === stripStatusBadge(templateCard.title)) && (stripCrossSlotStamp(singletonCard.keys) === templateCard.keys);
                if (prevExact) {
                    excessCards.push(card);
                } else {
                    excessCards.push(singletonCard);
                    singletonCard = card;
                }
            }
        }
        if (singletonCard === null) {
            if (secondaryCard) {
                // Fallback to a secondary card template
                singletonCard = getSingletonCard(false, secondaryCard);
            }
            // No singleton card candidate exists
            if (allowConstruction && (singletonCard === null)) {
                // Construct a new singleton card from the given template
                singletonCard = constructCard(templateCard);
            } else if (singletonCard !== null) {
                const rawStamp = extractCrossSlotStampRaw(singletonCard.keys);
                if (singletonCard.type !== templateCard.type) singletonCard.type = templateCard.type;
                if (singletonCard.title !== templateCard.title) singletonCard.title = templateCard.title;
                if (stripCrossSlotStamp(singletonCard.keys) !== templateCard.keys) singletonCard.keys = templateCard.keys + rawStamp;
            }
        } else {
            const rawStamp = extractCrossSlotStampRaw(singletonCard.keys);
            if (singletonCard.type !== templateCard.type) {
                singletonCard.type = templateCard.type;
            }
            if (singletonCard.title !== templateCard.title) {
                // Repair any damage or update status badge on the singleton card's title
                singletonCard.title = templateCard.title;
            }
            if (stripCrossSlotStamp(singletonCard.keys) !== templateCard.keys) {
                // Repair any damage to the singleton card's keys while preserving cross-slot stamp
                singletonCard.keys = templateCard.keys + rawStamp;
            }
            for (const card of excessCards) {
                // Erase all excess singleton card candidates
                eraseCard(card);
            }
            if (secondaryCard) {
                // A secondary card match cannot be allowed to persist as a duplicate
                let secMatch;
                while ((secMatch = getSingletonCard(false, secondaryCard)) && secMatch !== singletonCard) {
                    eraseCard(secMatch);
                }
            }
        }
        return singletonCard;
    }
    // Erases the given story card
    function eraseCard(badCard) {
        if (badCard === null) {
            return false;
        }
        badCard.title = "%@%";
        for (const [index, card] of storyCards.entries()) {
            if (card.title === "%@%") {
                removeStoryCard(index);
                return true;
            }
        }
        return false;
    }
    // Constructs a new story card from a standardized story card template object
    // {type: "", title: "", keys: "", entry: "", description: ""}
    // Returns a reference to the newly constructed card
    function constructCard(templateCard, insertionIndex = 0) {
        let finalKeys = templateCard.keys;
        if (
            templateCard.type !== SYS_CONFIG_TYPE
            && templateCard.type !== SYS_TASK_TYPE
            && typeof finalKeys === "string"
        ) {
            const usedKeys = new Set();
            for (const c of storyCards) {
                if (!c || typeof c !== "object") continue;
                if (c.type === SYS_CONFIG_TYPE || c.type === SYS_TASK_TYPE) continue;
                for (const k of String(c.keys || "").split(",")) {
                    const kl = k.trim().toLowerCase();
                    if (kl) usedKeys.add(kl);
                }
            }
            const rawParts = finalKeys.split(",").map(k => k.trim()).filter(Boolean);
            const deduped = [];
            const seenLocal = new Set();
            for (const k of rawParts) {
                const kl = k.toLowerCase();
                if (!seenLocal.has(kl) && !usedKeys.has(kl)) {
                    seenLocal.add(kl);
                    deduped.push(k);
                }
            }
            finalKeys = deduped.length > 0 ? deduped.join(",") : String(templateCard.title || finalKeys).trim();
        }
        addStoryCard("%@%");
        for (const [index, card] of storyCards.entries()) {
            if (card.title !== "%@%" && card.keys !== "%@%") {
                continue;
            }
            card.type = templateCard.type;
            card.title = templateCard.title;
            card.keys = finalKeys;
            card.entry = templateCard.entry;
            let finalDesc = String(templateCard.description || "");
            if (
                templateCard.type !== SYS_CONFIG_TYPE
                && templateCard.type !== SYS_TASK_TYPE
                && !/^Orig:\s*/i.test(String(templateCard.title || "").trim())
                && /(?:Auto-Cards will contextualize these memories:|\{updates?\s*:)/i.test(finalDesc)
            ) {
                finalDesc = limitString(upsertTriggersTag(finalDesc, finalKeys), 10000);
            }
            card.description = finalDesc;
            if (templateCard.type !== SYS_CONFIG_TYPE && templateCard.type !== SYS_TASK_TYPE && AC && AC.database && AC.database.titles) {
                const curLoop = readCurrentLoopNumber();
                if (curLoop > 0) {
                    AC.database.titles.loopCards ??= {};
                    AC.database.titles.loopCards[String(templateCard.title || "").trim().toLowerCase()] = curLoop;
                }
            }
            if (index !== insertionIndex) {
                // Remove from the current position and reinsert at the desired index
                storyCards.splice(index, 1);
                storyCards.splice(insertionIndex, 0, card);
            }
            return O.s(card);
        }
        return {};
    }
    function newCardIndex() {
        return +AC.config.pinConfigureCard;
    }
    function getIntendedCard(targetCard) {
        Internal.getUsedTitles(true);
        const titleKey = String(targetCard || "").trim().replace(/\s+/g, " ").toLowerCase();
        const titleNorm = titleKey.replace(/_/g, " ");
        const autoCard = Internal.getCard(card => (
            String(card.entry || "").toLowerCase().includes("{title: " + titleKey + "}")
        ));
        if (autoCard !== null) {
            return [autoCard, true, titleKey];
        }
        const exactTitleCard = Internal.getCard(card => {
            const ct = String(card.title || "").trim().replace(/\s+/g, " ").toLowerCase();
            return ct === titleKey || ct.replace(/_/g, " ") === titleNorm;
        });
        if (exactTitleCard !== null) {
            return [exactTitleCard, false, String(exactTitleCard.title || "").trim().replace(/\s+/g, " ").toLowerCase()];
        }
        const isNonSystem = card => (
            card && card.type !== SYS_CONFIG_TYPE && card.type !== SYS_TASK_TYPE
            && !/^Orig:\s*/i.test(String(card.title || "").trim())
            && !isProtectedInteropCard(card)
        );
        const keyCard = Internal.getCard(card => {
            if (!isNonSystem(card)) return false;
            const keys = String(card.keys || "").split(",").map(k => k.trim().replace(/\s+/g, " ").toLowerCase());
            return keys.some(k => k === titleKey || k.replace(/_/g, " ") === titleNorm);
        });
        if (keyCard !== null) {
            return [keyCard, false, String(keyCard.title || "").trim().replace(/\s+/g, " ").toLowerCase()];
        }
        const esc = titleNorm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const tokenRx = new RegExp(`(?:^|\\b)${esc}(?:\\b|$)`, "i");
        const partialCard = Internal.getCard(card => {
            if (!isNonSystem(card)) return false;
            const ctNorm = String(card.title || "").trim().replace(/_/g, " ").replace(/\s+/g, " ");
            return tokenRx.test(ctNorm);
        });
        if (partialCard !== null) {
            return [partialCard, false, String(partialCard.title || "").trim().replace(/\s+/g, " ").toLowerCase()];
        }
        const baseFallbackCard = Internal.getCard(card => {
            if (!isNonSystem(card)) return false;
            const commentBase = splitTitleComment(card.title).baseTitle;
            const base = extractKeyFocusSpec(commentBase).cleanTitle.toLowerCase();
            return base && (base === titleKey || base.replace(/_/g, " ") === titleNorm);
        });
        if (baseFallbackCard !== null) {
            return [baseFallbackCard, false, String(baseFallbackCard.title || "").trim().replace(/\s+/g, " ").toLowerCase()];
        }
        return [null, false, titleKey];
    }
    function getRankedCandidates() {
        const raw = Array.isArray(AC?.database?.titles?.candidates) ? AC.database.titles.candidates : [];
        if (raw.length === 0) return [];
        let cMin = Number.MAX_SAFE_INTEGER;
        let cMax = 0;
        for (const c of raw) {
            if (!Array.isArray(c) || c.length < 2) continue;
            if (c[1] < cMin) cMin = c[1];
            if (c[c.length - 1] > cMax) cMax = c[c.length - 1];
        }
        if (cMin > cMax) cMin = 0;
        const turnRange = boundInteger(1, cMax - cMin);
        const exp = Math.log10(turnRange) + 1.85;
        const ranked = [];
        for (const c of raw) {
            if (!Array.isArray(c) || c.length < 2) continue;
            const title = String(c[0] || "").trim();
            if (!title || isUsedOrBanned(title, false)) continue;
            const turns = c.slice(1);
            const score = turns.reduce((sum, t) => sum + Math.pow(((t - cMin) / turnRange) + 1, exp), 0);
            ranked.push({
                title,
                mentions: turns.length,
                firstTurn: turns[0],
                lastTurn: turns[turns.length - 1],
                score
            });
        }
        ranked.sort((a, b) => (b.score - a.score) || (b.lastTurn - a.lastTurn));
        return ranked;
    }
    function fnv1a32(str) {
        let h = 0x811c9dc5;
        const s = String(str || "");
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 0x01000193);
        }
        return h >>> 0;
    }
    function getPlotEssentialsDefinedNames() {
        if (peNamesSet !== null) return peNamesSet;
        const peText = (typeof state === "object" && state && state.memory && typeof state.memory.context === "string")
            ? state.memory.context
            : "";
        if (!peText.trim()) {
            peNamesSet = new Set();
            return peNamesSet;
        }
        const h = fnv1a32(peText);
        const cache = AC?.database?.peCache;
        if (cache && cache.hash === h && Array.isArray(cache.names)) {
            peNamesSet = new Set(cache.names);
            return peNamesSet;
        }
        memoized.clear();
        const parsed = new Set();
        const headingRx = /^(?:\{\s*)?(?:[-*•#]+\s*)?(?:\*\*)?(\p{Lu}[\p{L}\p{N}' ._-]{1,38}?)(?:\s*:\s*\*\*|\s*(?:\*\*)?\s*:)/u;
        for (const rawLine of peText.split(/\r?\n/)) {
            const line = rawLine.trim();
            if (!line) continue;
            const m = line.match(headingRx);
            if (!m || !m[1]) continue;
            const name = m[1].trim().replace(/\s+/g, " ");
            const lower = name.toLowerCase();
            if (name.length >= 2 && !PE_GENERIC_HEADINGS.has(lower)) {
                parsed.add(lower);
            }
        }
        if (cache && typeof cache === "object") {
            cache.hash = h;
            cache.names = [...parsed];
        }
        peNamesSet = parsed;
        return peNamesSet;
    }
    function isECCard(card) {
        if (!card || typeof card !== "object") return false;
        if (/{updates:\s*(?:true|false),\s*limit:\s*\d+}/i.test(String(card.description || ""))) return true;
        const unwrapped = Internal.SCContainerUnwrap(String(card.entry || ""));
        if (unwrapped.startsWith("{title: ")) return true;
        if (/^\s*\{\s*Entity\s*:/i.test(String(card.entry || ""))) return true;
        return false;
    }
    function isNonConvertibleSystemCard(card) {
        if (!card || typeof card !== "object") return true;
        if (card.type === SYS_CONFIG_TYPE || card.type === SYS_TASK_TYPE || card.type === SYS_DICT_TYPE) return true;
        if (/^(?:Test|System|Sys|SysDict|Config|Debug|Task|Archive)$/i.test(String(card.type || "").trim())) return true;
        if (/^Orig:\s*/i.test(String(card.title || "").trim())) return true;
        if (isProtectedInteropCard(card)) return true;
        return false;
    }
    function doPlayerCommands(input) {
        let result = "";
        let isGetoptCommand = false;
        let isCardGenCommand = false;
        const ecTriggerPat = buildEcTriggerPattern();
        const ecSplitRx = new RegExp(`(?=\\/\\s*(?:${ecTriggerPat})(?=\\s|[.?!:;]|$))`, "i");
        const ecPrefixRx = new RegExp(`^\\/\\s*(?:${ecTriggerPat})(?=\\s|[.?!:;]|$)`, "i");
        const chunks = input.split(ecSplitRx);
        let cumulativeOffset = 0;
        for (let i = 0; i < chunks.length; i++) {
            const rawChunk = chunks[i];
            const prefixPattern = ecPrefixRx;
            if (!prefixPattern.test(rawChunk)) {
                cumulativeOffset += rawChunk.length;
                continue;
            }
            const textBefore = input.slice(0, cumulativeOffset);
            const openDQuote = (textBefore.match(/["“]/g) || []).length;
            const openSQuote = (textBefore.match(/['‘]/g) || []).length;
            let command = rawChunk;
            if (openDQuote % 2 !== 0) {
                const closeIdx = command.search(/["”](?=[^"”]*$)/);
                if (closeIdx !== -1) command = command.slice(0, closeIdx);
            } else if (openSQuote % 2 !== 0) {
                const closeIdx = command.search(/['’](?=[^'’]*$)/);
                if (closeIdx !== -1) command = command.slice(0, closeIdx);
            }
            command = command.replace(/[\s\.\?!:;]+$/, "");
            if (openDQuote % 2 !== 0 || (command.match(/["“]/g) || []).length % 2 !== 0) {
                command = command.replace(/["”]+$/, "");
            }
            if (openSQuote % 2 !== 0 || (command.match(/['‘]/g) || []).length % 2 !== 0) {
                command = command.replace(/['’]+$/, "");
            }
            command = command.replace(/[\s\.\?!:;]+$/, "");
            cumulativeOffset += rawChunk.length;
            const cmdPrefix = (command.match(/^\/\s*(A|E)C/i)?.[1]?.toUpperCase() || (AC.config.operatingMode === "entity" ? "E" : "A")) + "C";
            const ecStdio = globalThis.AIDStdio;
            const rawCmdBody = command.replace(prefixPattern, "").trim();
            const fdRedir = (ecStdio && typeof ecStdio.parseRedirections === "function")
                ? ecStdio.parseRedirections(rawCmdBody)
                : ((typeof globalThis.AIDGetopt?.parseRedirections === "function")
                    ? globalThis.AIDGetopt.parseRedirections(rawCmdBody)
                    : { cleanArgs: rawCmdBody, redirects: { 0: "default", 1: "action", 2: "toast", 3: "llm" }, meta: {}, errors: [] });
            const fd = fdRedir.redirects;
            const [requestTitle, requestDetails, requestEntry] = (fdRedir.cleanArgs
                .replace(/(?:{\s*)|(?:\s*})/g, "")
                .replace(/(?:^\s*\/*\s*)|(?:\s*\/*\s*$)/g, "")
                .split("/")
                .map(requestArg => requestArg.trim())
                .filter(requestArg => (requestArg !== ""))
            );
            if (!requestTitle) {
                // Bare /ec shows safe status summary (no blind ON/OFF toggle)
                isGetoptCommand = true;
                const statusLabel = AC.config.doAC ? "Enabled [ON]" : "Disabled [OFF]";
                result += `/${cmdPrefix} -> Status: ${statusLabel} | Mode: ${AC.config.operatingMode} | Trigger: ${AC.config.cardCreationTrigger}. Use /${cmdPrefix.toLowerCase()} --on, --off, or -h for help.\n\n`;
                logEvent(`/${cmdPrefix} status`);
            } else {
                const cli = parseCommandLine(requestTitle);
                if (cli.flags.version || cli.flags.help || cli.flags.info || cli.flags.on || cli.flags.off || cli.flags.alias !== undefined || cli.flags.abort || cli.flags.scan || cli.flags.manual || cli.flags.auto || cli.flags.piggyback !== undefined || cli.flags.skipPe !== undefined || cli.flags.ooc !== undefined || cli.flags.trigger !== undefined || cli.flags.cardLang !== undefined || cli.flags.playerCards !== undefined || cli.flags.mode !== undefined || cli.flags.preset !== undefined || cli.flags.header !== undefined || cli.flags.redoAll || cli.flags.convertAll || (cli.flags.convert && cli.flags.all) || cli.flags.keys || (!cli.title && (cli.flags.entityType || cli.flags.redo || cli.flags.convert))) {
                    isGetoptCommand = true;
                } else if (!cli.flags.next) {
                    isCardGenCommand = true;
                }
                const getoptDiag = (typeof globalThis.AIDGetopt?.diag === "function")
                    ? globalThis.AIDGetopt.diag()
                    : (typeof globalThis.GetoptAID?.diag === "function")
                        ? globalThis.GetoptAID.diag()
                        : (typeof (globalThis.AID_MODULES?.["aid-getopt"] || globalThis.AID_MODULES?.["getopt-aid"])?.diag === "function"
                            ? (globalThis.AID_MODULES["aid-getopt"] || globalThis.AID_MODULES["getopt-aid"]).diag()
                            : "AID-Getopt v1.0.0");
                if (cli.flags.version || cli.flags.help) {
                    if (cli.flags.version) {
                        const gitHash = (typeof EC_BUILD_GIT_HASH === "string" && EC_BUILD_GIT_HASH) || "dev";
                        const buildTime = (typeof EC_BUILD_TIMESTAMP === "string" && EC_BUILD_TIMESTAMP) || "dev";
                        const buildName = `Entity Cards Ver.${typeof EC_BUILD_VERSION === "string" ? EC_BUILD_VERSION : "3.2.0"}`;
                        result += `/${cmdPrefix} version -> ${buildName} (git: ${gitHash}, built: ${buildTime}) | Parser: ${getoptDiag}\n\n`;
                        logEvent(`/${cmdPrefix} version`);
                    }
                    if (cli.flags.help) {
                        const defaultHelp = `/${cmdPrefix} help -> Entity Cards Commands:\n`
                            + `  /${cmdPrefix.toLowerCase()}                         Show current status (use --on / --off to toggle)\n`
                            + `  /${cmdPrefix.toLowerCase()} --on, --enable          Enable Entity-Cards / Auto-Cards\n`
                            + `  /${cmdPrefix.toLowerCase()} --off, --disable        Disable Entity-Cards (aborts active compression)\n`
                            + `  /${cmdPrefix.toLowerCase()} --alias <name|reset>    Set runtime short alias (canonical /entity-cards stays active)\n`
                            + `  /${cmdPrefix.toLowerCase()} <Title> [-<type>] [-L <n>] Generate card (*word / (*nick) marks key)\n`
                            + `  /${cmdPrefix.toLowerCase()} <Title> / {Details}     Generate card with custom guidance\n`
                            + `  /${cmdPrefix.toLowerCase()} -s, --scan              Inspect ranked detected entity candidates (--check)\n`
                            + `  /${cmdPrefix.toLowerCase()} -n, --next [-<type>]    Generate card for the #1 ranked candidate now\n`
                            + `  /${cmdPrefix.toLowerCase()} --manual | --auto       Set card creation trigger (or --trigger <auto|manual>)\n`
                            + `  /${cmdPrefix.toLowerCase()} -r, --redo <Title>      Regenerate an existing card (or legacy "redo <Title>")\n`
                            + `  /${cmdPrefix.toLowerCase()} -R, --redo-all          Regenerate all automatic story cards (or legacy "redo all")\n`
                            + `  /${cmdPrefix.toLowerCase()} -c, --convert <Title> [-N] Convert a non-EC card to Entity-Cards (-N includes Notes)\n`
                            + `  /${cmdPrefix.toLowerCase()} -C, --convert-all       Convert all non-EC cards (--convert --all; skips EC/system)\n`
                            + `  /${cmdPrefix.toLowerCase()} -k, --keys <Title>      Regenerate card triggers only (supports *word / (*nick))\n`
                            + `  /${cmdPrefix.toLowerCase()} -L, --length <200-2000> Target entry length for create / redo / convert\n`
                            + `  /${cmdPrefix.toLowerCase()} -a, --abort, cancel     Terminate active card generation\n`
                            + `  /${cmdPrefix.toLowerCase()} -m, --mode <mode>       Switch mode: entity | classic\n`
                            + `  /${cmdPrefix.toLowerCase()} -P, --preset <name>     Switch schema: standard | lite | authoring | custom\n`
                            + `  /${cmdPrefix.toLowerCase()} --header <text>         Set context header (e.g. --header "Codex Entities:")\n`
                            + `  /${cmdPrefix.toLowerCase()} --card-lang <auto|en>   Set generated card value language (auto | english)\n`
                            + `  /${cmdPrefix.toLowerCase()} -i, --info              Display system, script & memory diagnostics\n`
                            + `  /${cmdPrefix.toLowerCase()} -v, --version           Show script build version & git hash\n`
                            + `  /${cmdPrefix.toLowerCase()} -h, --help              Show this command help\n\n`
                            + `Entity Types: -p, --person | -loc, --location | -org, --organization | -t, --thing | -e, --event\n`
                            + `Title Syntax: *word (focus), (*nick) (key-only nickname), Name: Role / Name # Comment (UI label).\n`
                            + `Quotes: Any title enclosed in quotes (e.g. /${cmdPrefix.toLowerCase()} "Info" -org) is protected from flag collisions.\n\n`;
                        const customHelp = ecUi("help", "");
                        result += customHelp ? `/${cmdPrefix} help -> ${customHelp}\n\n` : defaultHelp;
                        logEvent(`/${cmdPrefix} help`);
                    }
                } else if (cli.flags.alias !== undefined) {
                    const rawAliasArg = typeof cli.flags.alias === "string" ? cli.flags.alias : (cli.title || "");
                    if (ecAliasApi && typeof ecAliasApi.applyAliasCommand === "function") {
                        result += ecAliasApi.applyAliasCommand({
                            modId: "entity-cards",
                            tag: cmdPrefix,
                            canonicalPrefix: EC_CANONICAL_PREFIX,
                            defaultAliases: EC_DEFAULT_ALIASES,
                            rawAlias: rawAliasArg,
                            env: ecAliasEnv,
                            onSync: (nextAliases) => {
                                const st = typeof state === "object" ? state : null;
                                if (st && st._aid_modules && st._aid_modules["entity-cards"]) {
                                    st._aid_modules["entity-cards"].aliases = nextAliases.slice();
                                }
                                if (typeof globalThis !== "undefined" && globalThis.AID_MODULES && globalThis.AID_MODULES["entity-cards"]) {
                                    globalThis.AID_MODULES["entity-cards"].aliases = nextAliases.slice();
                                }
                                if (cscp && typeof cscp.announce === "function") {
                                    cscp.announce({
                                        name: "entity-cards",
                                        displayName: "EntityCards",
                                        version: typeof EC_BUILD_VERSION === "string" ? EC_BUILD_VERSION : "3.4.0",
                                        provides: ["entity-cards"],
                                        prefix: EC_CANONICAL_PREFIX,
                                        aliases: nextAliases.slice(),
                                        commands: [EC_CANONICAL_PREFIX, ...nextAliases],
                                        configCards: ["Auto-Cards", "Entity Cards"],
                                        description: "Autonomous story cards and named entity recognition for characters & lore",
                                        helpSummary: "Autonomous story cards and lore generation (/entity-cards, /ec <title>, /ec --scan)"
                                    }, { phase: "input" });
                                }
                            }
                        }) + "\n\n";
                    } else {
                        result += `/${cmdPrefix} error -> AIDStdio.alias helper unavailable.\n\n`;
                    }
                    logEvent(`/${cmdPrefix} alias`);
                } else if (cli.flags.on || cli.flags.off) {
                    const enable = Boolean(cli.flags.on && !cli.flags.off);
                    AC.config.doAC = enable;
                    AC.signal.forceToggle = null;
                    if (!enable) {
                        deactivateOCTaskCard();
                        resetCompressionProperties();
                    }
                    const cfgCard = Array.isArray(storyCards)
                        ? storyCards.find(c => c && typeof c === "object"
                            && c.type === SYS_CONFIG_TYPE
                            && /^Auto-Cards\s*\[(?:ON|OFF)\]\s*$/i.test(String(c.title || "").trim()))
                        : null;
                    if (cfgCard) {
                        cfgCard.title = enable ? "Auto-Cards [ON]" : "Auto-Cards [OFF]";
                        if (typeof cfgCard.entry === "string") {
                            cfgCard.entry = cfgCard.entry.replace(
                                />\s*Enable\s+Auto-Cards\s*:\s*\S+/i,
                                `> Enable Auto-Cards: ${enable}`
                            );
                        }
                    }
                    result += enable
                        ? `/${cmdPrefix} on -> Entity-Cards is now [ON].\n\n`
                        : `/${cmdPrefix} off -> Entity-Cards is now [OFF].\n\n`;
                    logEvent(`/${cmdPrefix} ${enable ? "on" : "off"}`);
                } else if (cli.flags.info) {
                    const inf = (typeof info === "object" && info) ? info : {};
                    const cards = Array.isArray(storyCards) ? storyCards : [];
                    const st = (typeof state === "object" && state) ? state : {};

                    const modelStr = inf.storyModel ? `${inf.storyModel.name || "Unknown"}${inf.storyModel.version ? " " + inf.storyModel.version : ""}`.trim() : "Unknown";
                    const cacheStr = inf.useCacheEfficient ? "Enabled (true)" : "Disabled (false)";
                    const maxCharsStr = inf.maxChars ? `${inf.maxChars.toLocaleString()} chars` : "N/A";
                    const turnStr = inf.actionCount ?? "N/A";

                    const ecVersion = typeof EC_BUILD_VERSION === "string" ? EC_BUILD_VERSION : "3.0.0";
                    const ecGit = typeof EC_BUILD_GIT_HASH === "string" ? EC_BUILD_GIT_HASH : "dev";

                    const globalsList = [
                        typeof globalThis.AutoCards === "function" ? "AutoCards" : null,
                        typeof globalThis.EntityCards === "function" ? "EntityCards" : null,
                        typeof globalThis.MainSettings === "function" ? "MainSettings" : null,
                        typeof globalThis.AID === "object" ? "AID" : null,
                        typeof globalThis.AIDGetopt === "object" ? "AIDGetopt" : null
                    ].filter(Boolean).join(", ") || "None";

                    const totalCards = cards.length;
                    const hasMaster = cards.some(c => c && ((c.type === SYS_CONFIG_TYPE && /^Auto-Cards\b/i.test(c.title || "")) || /Configure\s+Auto-Cards/i.test(c.title || "")));
                    const hasCompanion = cards.some(c => c && ((c.type === SYS_CONFIG_TYPE && /^Entity\s+Cards\b/i.test(c.title || "")) || /Configure\s+Entity\s+Cards/i.test(c.title || "")));
                    const hasInnerEntity = cards.some(c => c && ((c.type === SYS_CONFIG_TYPE && /^Inner\s+(?:Entity|Self)\b/i.test(c.title || "")) || /Configure\s+Inner\s+(?:Entity|Self)/i.test(c.title || "")));
                    const hasTaskCard = cards.some(c => c && (c.type === SYS_TASK_TYPE || /task\s*[—–-]\s*do\s*not\s*edit/i.test(c.title || "")));
                    const brainCardCount = cards.filter(c => String(c.keys || "").includes("\"agent\"") || /^brain$/i.test(c.type || "")).length;
                    const loreCardCount = cards.filter(c => /{title:/i.test(c.entry || "") || /(?:^|\n)entity:/i.test(c.entry || "")).length;

                    const isState = st.InnerSelf;
                    const isEnabled = isState ? (isState.enabled !== false ? "Active" : "Disabled") : "Not loaded";
                    const isAgent = isState?.agent || "None (idle)";
                    const isOps = isState?.ops ?? 0;

                    const cooldownMax = AC.config.addCardCooldown ?? 28;
                    const cooldownCur = AC.generation.cooldown ?? 0;
                    const updatesVal = AC.config.defaultCardsDoMemoryUpdates ?? false;
                    const bypassVal = AC.config.manualBypassTitleFilters !== false;
                    const filterVal = AC.config.filterCommonEntities !== false;

                    const doubleEngineDetected = (typeof globalThis._AID_DOUBLE_ENGINE_DETECTED !== "undefined" && globalThis._AID_DOUBLE_ENGINE_DETECTED) || (typeof state === "object" && state?._aid_double_engine_detected);
                    const doubleEngineWarning = doubleEngineDetected
                        ? `  ⚠️ [DOUBLE ENGINE DETECTED]: Duplicate Entity-Cards slots are loaded!\n`
                        + `     -> Only ONE card engine is active (duplicate was automatically bypassed to protect story cards).\n`
                        : "";

                    result += `/${cmdPrefix} info ->\n`
                        + `=== ENTITY CARDS DIAGNOSTICS ===\n`
                        + doubleEngineWarning
                        + `• Environment:\n`
                        + `  - Story Model:      ${modelStr}\n`
                        + `  - Optimize Context: ${cacheStr}\n`
                        + `  - Max Context:      ${maxCharsStr} | Action Turn: ${turnStr}\n`
                        + `• Loaded Scripts & Modules:\n`
                        + `  - Entity Cards:     Ver.${ecVersion} (git: ${ecGit})\n`
                        + `  - Command Parser:   ${getoptDiag}\n`
                        + `  - Active Globals:   ${globalsList}\n`
                        + `• Engine State:\n`
                        + `  - Status: ${AC.config.doAC ? "Enabled" : "Disabled"} | Trigger: ${AC.config.cardCreationTrigger} | Mode: ${AC.config.operatingMode}\n`
                        + `  - Card Value Language: ${AC.config.cardValueLanguage || "auto"}\n`
                        + `  - Preset: ${AC.config.ECPreset} | Header: "${AC.config.ECContextHeader}"\n`
                        + `  - Cooldown: ${cooldownCur}/${cooldownMax} | Pending: ${AC.generation.pending.length} | Queued Candidates: ${AC.database.titles.candidates.length} | Updates: ${updatesVal}\n`
                        + `  - Title Bypass: ${bypassVal} | Filter Common: ${filterVal}\n`
                        + `• Character Minds (Inner Self via State):\n`
                        + `  - Status: ${isEnabled} | Active Agent: ${isAgent} | Brain Ops: ${isOps}\n`
                        + `• Story Cards Overview:\n`
                        + `  - Total Cards:      ${totalCards} (Lore: ${loreCardCount}, Brains: ${brainCardCount})\n`
                        + `  - SysConfig Cards:  Auto-Cards: ${hasMaster ? "Yes" : "No"} | Entity Cards: ${hasCompanion ? "Yes" : "No"} | Inner Entity: ${hasInnerEntity ? "Yes" : "No"}\n`
                        + `  - SysTask Card:     ${hasTaskCard ? "Present" : "None"}\n`
                        + (() => {
                            const dictApi = typeof globalThis !== "undefined" ? globalThis.AIDDict : null;
                            if (!dictApi || typeof dictApi.listPacks !== "function") return "";
                            const packs = dictApi.listPacks({ storyCards: cards });
                            const custom = packs.filter(p => p && p.source !== "builtin" && p.id !== "ec-core-en");
                            const warns = typeof dictApi.getWarnings === "function" ? dictApi.getWarnings() : [];
                            return `  - Dictionary Packs: ${packs.length} active (lang=${dictApi.getActiveLang ? dictApi.getActiveLang() : "en"}`
                                + (custom.length > 0 ? `, custom: ${custom.map(p => p.id).join(", ")}` : "")
                                + (warns.length > 0 ? `, warnings: ${warns.length}` : "")
                                + `)\n`;
                        })()
                        + `================================\n\n`;
                    logEvent(`/${cmdPrefix} info`);
                } else if (cli.flags.scan) {
                    const usedTitlesList = Internal.getUsedTitles(true);
                    if (cli.flags.pe) {
                        peNamesSet = null;
                        const peNames = getPlotEssentialsDefinedNames();
                        const usedSet = new Set(usedTitlesList.map(t => String(t || "").toLowerCase()));
                        const uncarded = [...peNames].filter(name => !checkPlurals(name, t => usedSet.has(t), true));
                        const lines = [
                            `/${cmdPrefix} scan (PE) -> Found ${uncarded.length} uncarded structured ${uncarded.length === 1 ? "entity" : "entities"} in Plot Essentials:`
                        ];
                        if (uncarded.length === 0) {
                            lines.push("    (No uncarded structured entities found in Plot Essentials.)");
                        } else {
                            uncarded.forEach((n, idx) => {
                                const display = n.replace(/(^|\s)\p{L}/gu, ch => ch.toUpperCase());
                                lines.push(`    ${idx + 1}. ${display}`);
                            });
                            lines.push(`  Tip: Run /${cmdPrefix.toLowerCase()} "<Name>" -p to generate a Story Card using Plot Essentials.`);
                        }
                        result += lines.join("\n") + "\n\n";
                        logEvent(`/${cmdPrefix} scan --pe (${uncarded.length})`);
                    } else {
                    const ranked = getRankedCandidates();
                    const cooldownMax = AC.config.addCardCooldown ?? 28;
                    const cooldownCur = AC.generation.cooldown ?? 0;
                    const readyLabel = cooldownCur <= 0 ? "Ready (0/" + cooldownMax + ")" : (cooldownCur + "/" + cooldownMax + " turns");
                    const lines = [
                        `/${cmdPrefix} scan -> Status: ${AC.config.doAC ? "Enabled" : "Disabled"} | Trigger: ${AC.config.cardCreationTrigger} | Cooldown: ${readyLabel}`,
                        `  Ranked Entity Candidates (${ranked.length}):`
                    ];
                    if (ranked.length === 0) {
                        lines.push("    (No candidate entities queued yet. Play a few turns to build NER candidates!)");
                    } else {
                        ranked.slice(0, 10).forEach((cand, idx) => {
                            lines.push(`    ${idx + 1}. ${cand.title} (mentions: ${cand.mentions}, last turn: ${cand.lastTurn})`);
                        });
                        if (ranked.length > 10) {
                            lines.push(`    ... and ${ranked.length - 10} more`);
                        }
                        lines.push(`  Tip: Run /${cmdPrefix.toLowerCase()} --next (-n) to generate "${ranked[0].title}" now.`);
                    }
                    result += lines.join("\n") + "\n\n";
                    logEvent(`/${cmdPrefix} scan (${ranked.length})`);
                    }
                } else if (cli.flags.next) {
                    Internal.getUsedTitles(true);
                    const ranked = getRankedCandidates();
                    if (ranked.length === 0) {
                        isGetoptCommand = true;
                        result += `/${cmdPrefix} next -> No candidate entities detected in recent story yet. Play a few turns or run /${cmdPrefix.toLowerCase()} <Title> to create a specific card.\n\n`;
                        logEvent(`/${cmdPrefix} next: no candidates`);
                    } else {
                        const top = ranked[0].title;
                        const request = O.f({
                            title: top,
                            isManual: true,
                            ...(cli.flags.entityType ? { entityType: cli.flags.entityType, type: cli.flags.entityType } : {})
                        });
                        const ok = Internal.generateCard(request, ["", ""], true);
                        if (ok) {
                            isCardGenCommand = true;
                            const typeTag = cli.flags.entityType ? " [-" + cli.flags.entityType.toLowerCase() + "]" : "";
                            result += `/${cmdPrefix} next -> Queued top candidate "${top}"${typeTag} for immediate card generation!\n\n`;
                            logEvent(`/${cmdPrefix} next: "${top}"`);
                        } else {
                            isGetoptCommand = true;
                            const reason = getCardRejectionReason(top, true);
                            result += `/${cmdPrefix} next -> Could not generate "${top}": ${reason}\n\n`;
                            logEvent(`/${cmdPrefix} next failed: "${top}" -> ${reason}`);
                        }
                    }
                } else if (cli.flags.piggyback !== undefined) {
                    const rawPb = String(cli.flags.piggyback || "").trim().toLowerCase();
                    if (rawPb === "" || rawPb === "true" || rawPb === "on") {
                        AC.config.piggybackMode = rawPb === "" ? !AC.config.piggybackMode : true;
                    } else if (rawPb === "false" || rawPb === "off") {
                        AC.config.piggybackMode = false;
                    }
                    const masterTemplate = getConfigureCardTemplate();
                    const cfgCard = Internal.getCard(c => c && matchesSysCard(c, masterTemplate));
                    if (cfgCard) {
                        cfgCard.entry = getConfigureCardEntry();
                    }
                    result += `/${cmdPrefix} piggyback -> Piggyback mode set to: ${AC.config.piggybackMode ? "on" : "off"}\n\n`;
                    logEvent(`/${cmdPrefix} piggyback: ${AC.config.piggybackMode ? "on" : "off"}`);
                } else if (cli.flags.skipPe !== undefined) {
                    const rawPe = (cli.flags.skipPe === true) ? "" : String(cli.flags.skipPe || "").trim().toLowerCase();
                    if (rawPe === "" || rawPe === "true" || rawPe === "on") {
                        AC.config.skipPlotEssentialsEntities = rawPe === "" ? !(AC.config.skipPlotEssentialsEntities !== false) : true;
                    } else if (rawPe === "false" || rawPe === "off") {
                        AC.config.skipPlotEssentialsEntities = false;
                    }
                    peNamesSet = null;
                    memoized.clear();
                    const masterTemplate = getConfigureCardTemplate();
                    const cfgCard = Internal.getCard(c => c && matchesSysCard(c, masterTemplate));
                    if (cfgCard) {
                        cfgCard.entry = getConfigureCardEntry();
                    }
                    result += `/${cmdPrefix} skip-pe -> Skip Plot Essentials entities set to: ${AC.config.skipPlotEssentialsEntities ? "on" : "off"}\n\n`;
                    logEvent(`/${cmdPrefix} skip-pe: ${AC.config.skipPlotEssentialsEntities ? "on" : "off"}`);
                } else if (cli.flags.ooc !== undefined) {
                    const rawOoc = (cli.flags.ooc === true) ? "" : String(cli.flags.ooc || "").trim().toLowerCase();
                    if (rawOoc === "" || rawOoc === "true" || rawOoc === "on") {
                        AC.config.ignoreOocBlocks = rawOoc === "" ? !(AC.config.ignoreOocBlocks !== false) : true;
                    } else if (rawOoc === "false" || rawOoc === "off") {
                        AC.config.ignoreOocBlocks = false;
                    }
                    const masterTemplate = getConfigureCardTemplate();
                    const cfgCard = Internal.getCard(c => c && matchesSysCard(c, masterTemplate));
                    if (cfgCard) {
                        cfgCard.entry = getConfigureCardEntry();
                    }
                    result += `/${cmdPrefix} ooc -> Ignore OOC blocks in title scan set to: ${AC.config.ignoreOocBlocks ? "on" : "off"}\n\n`;
                    logEvent(`/${cmdPrefix} ooc: ${AC.config.ignoreOocBlocks ? "on" : "off"}`);
                } else if (cli.flags.manual || cli.flags.auto || cli.flags.trigger !== undefined) {
                    const reqTrig = cli.flags.manual
                        ? "manual"
                        : (cli.flags.auto ? "auto" : String(cli.flags.trigger || "").toLowerCase().trim());
                    if (reqTrig === "auto" || reqTrig === "manual") {
                        AC.config.cardCreationTrigger = reqTrig;
                        const masterTemplate = getConfigureCardTemplate();
                        const cfgCard = Internal.getCard(c => c && matchesSysCard(c, masterTemplate));
                        if (cfgCard) {
                            cfgCard.entry = getConfigureCardEntry();
                        }
                        result += `/${cmdPrefix} trigger -> ` + ecUi("cmd_trigger_set", "Card creation trigger set to: {trigger}", { trigger: reqTrig }) + `\n\n`;
                        logEvent(`/${cmdPrefix} trigger: ${reqTrig}`);
                    } else {
                        result += `/${cmdPrefix} trigger -> Unknown trigger "${cli.flags.trigger}". Valid values: auto, manual\n\n`;
                        logEvent(`/${cmdPrefix} trigger: invalid "${cli.flags.trigger}"`);
                    }
                } else if (cli.flags.cardLang !== undefined) {
                    const rawCl = String(cli.flags.cardLang || "").toLowerCase().trim();
                    const reqCl = (rawCl === "en" || rawCl === "english") ? "english" : (rawCl === "auto" ? "auto" : "");
                    if (reqCl) {
                        AC.config.cardValueLanguage = reqCl;
                        const masterTemplate = getConfigureCardTemplate();
                        const cfgCard = Internal.getCard(c => c && matchesSysCard(c, masterTemplate));
                        if (cfgCard) {
                            cfgCard.entry = getConfigureCardEntry();
                        }
                        result += `/${cmdPrefix} card-lang -> ` + ecUi("cmd_card_lang_set", "Card value language set to: {lang}", { lang: reqCl }) + `\n\n`;
                        logEvent(`/${cmdPrefix} card-lang: ${reqCl}`);
                    } else {
                        result += `/${cmdPrefix} card-lang -> Unknown value "${cli.flags.cardLang}". Valid values: auto, english\n\n`;
                        logEvent(`/${cmdPrefix} card-lang: invalid "${cli.flags.cardLang}"`);
                    }
                } else if (cli.flags.playerCards !== undefined) {
                    const reqPcm = String(cli.flags.playerCards || "").toLowerCase().trim();
                    if (reqPcm === "readonly" || reqPcm === "memories-only" || reqPcm === "full") {
                        AC.config.playerCardMode = reqPcm;
                        const masterTemplate = getConfigureCardTemplate();
                        const cfgCard = Internal.getCard(c => c && matchesSysCard(c, masterTemplate));
                        if (cfgCard) {
                            cfgCard.entry = getConfigureCardEntry();
                        }
                        result += `/${cmdPrefix} player-cards -> Player card mode set to: ${reqPcm}\n\n`;
                        logEvent(`/${cmdPrefix} player-cards: ${reqPcm}`);
                    } else {
                        result += `/${cmdPrefix} player-cards -> Unknown mode "${cli.flags.playerCards}". Valid values: readonly, memories-only, full\n\n`;
                        logEvent(`/${cmdPrefix} player-cards: invalid "${cli.flags.playerCards}"`);
                    }
                } else if (cli.flags.mode !== undefined) {
                    const requestedMode = (cli.flags.mode === "ec" ? "entity" : (cli.flags.mode === "ac" ? "classic" : cli.flags.mode));
                    if (requestedMode === "entity" || requestedMode === "classic") {
                        applyModeSwitch(requestedMode);
                        result += `/${cmdPrefix} mode -> ` + ecUi("cmd_mode_set", "Switched to {mode}", { mode: requestedMode === "entity" ? "Entity Cards" : "Classic Auto-Cards" }) + "\n\n";
                        logEvent(`/${cmdPrefix} mode: ` + requestedMode);
                    } else {
                        result += `/${cmdPrefix} mode -> Unknown mode "${cli.flags.mode}". Valid modes: entity, classic\n\n`;
                        logEvent(`/${cmdPrefix} mode: invalid "${cli.flags.mode}"`);
                    }
                } else if (cli.flags.preset !== undefined) {
                    const reqPreset = cli.flags.preset.toLowerCase();
                    if (reqPreset === "auto" || ["standard", "lite", "authoring", "custom"].includes(reqPreset)) {
                        if (reqPreset === "auto") {
                            AC.config.ECAutoPreset = true;
                            AC.config.ECPreset = detectModelTier();
                        } else {
                            AC.config.ECAutoPreset = false;
                            AC.config.ECPreset = reqPreset;
                        }
                        if (EC_PRESETS[AC.config.ECPreset]) {
                            AC.config.generationPrompt = EC_PRESETS[AC.config.ECPreset];
                        }
                        const ecTemplate = getECConfigureCardTemplate();
                        const ecCard = Internal.getCard(card => card && matchesSysCard(card, ecTemplate));
                        if (ecCard) {
                            ecCard.entry = getECConfigureCardEntry();
                            ecCard.description = getECConfigureCardDescription();
                        }
                        result += `/${cmdPrefix} preset -> ` + ecUi("cmd_preset_set", "Set to {preset}", { preset: AC.config.ECPreset[0].toUpperCase() + AC.config.ECPreset.slice(1) }) + "\n\n";
                        logEvent(`/${cmdPrefix} preset: ` + reqPreset);
                    } else {
                        result += `/${cmdPrefix} preset -> Unknown preset "${cli.flags.preset}". Valid presets: standard, lite, authoring, custom, auto\n\n`;
                        logEvent(`/${cmdPrefix} preset: invalid "${cli.flags.preset}"`);
                    }
                } else if (cli.flags.header !== undefined) {
                    const newHeader = cli.flags.header.trim();
                    if (newHeader) {
                        AC.config.ECContextHeader = newHeader;
                        const ecTemplate = getECConfigureCardTemplate();
                        const cfgCard = Internal.getCard(card => card && matchesSysCard(card, ecTemplate));
                        if (cfgCard) {
                            cfgCard.entry = cfgCard.entry.replace(
                                /(?:\*EC\s+)?(?:Entity Cards\s+)?(?:Context\s+)?Header:\s*[^\n]+/i,
                                "Context Header: " + JSON.stringify(newHeader)
                            );
                        }
                        result += `/${cmdPrefix} header -> Set to: "` + newHeader + "\"\n\n";
                        logEvent(`/${cmdPrefix} header: ` + newHeader);
                    } else {
                        result += `/${cmdPrefix} header -> Missing header text argument.\n\n`;
                        logEvent(`/${cmdPrefix} header: missing`);
                    }
                } else if (cli.flags.redoAll) {
                    Internal.getUsedTitles(true);
                    const titleMatchPattern = /^{title: ([\s\S]*?)}/;
                    const redo = Internal.getCard(card => (
                        titleMatchPattern.test(Internal.SCContainerUnwrap(card.entry))
                        && /{updates: (?:true|false), limit: \d+}/.test(card.description)
                    ), true);
                    let count = 0;
                    for (const card of redo) {
                        const titleMatch = Internal.SCContainerUnwrap(card.entry).match(titleMatchPattern);
                        if (titleMatch && ((AC.config.playerCardMode || "readonly") !== "full" && isProtectedPlayerTitle(titleMatch[1]))) {
                            continue;
                        }
                        if (titleMatch && Internal.redoCard(O.f({title: titleMatch[1]}), true, "")) {
                            count++;
                        }
                    }
                    const parsed = `/${cmdPrefix} redo all`;
                    result += parsed + " -> ";
                    if (count === 0) {
                        result += "There were no valid auto-cards to redo";
                    } else {
                        result += "Success!";
                        if (1 < count) {
                            result += " Proceed to redo " + count + " cards";
                        }
                    }
                    result += "\n\n";
                    logEvent(parsed);
                } else if (cli.flags.convertAll || (cli.flags.convert && cli.flags.all)) {
                    let parsedLength = null;
                    if (cli.flags.length !== undefined && cli.flags.length !== true) {
                        const n = parseInt(String(cli.flags.length).trim(), 10);
                        if (!Number.isFinite(n) || n < 200 || n > 2000) {
                            result += `/${cmdPrefix} -> Invalid --length (${cli.flags.length}). Expected 200..2000.\n\n`;
                            logEvent(`/${cmdPrefix} invalid length: ${cli.flags.length}`);
                            parsedLength = -1;
                        } else {
                            parsedLength = n;
                        }
                    }
                    if (parsedLength !== -1) {
                        Internal.getUsedTitles(true);
                        const existingECNames = new Set();
                        const titleMatchPattern = /^{title: ([\s\S]*?)}/;
                        for (const c of storyCards) {
                            if (!isECCard(c)) continue;
                            const unwrapped = Internal.SCContainerUnwrap(String(c.entry || ""));
                            const tm = unwrapped.match(titleMatchPattern);
                            if (tm && tm[1]) existingECNames.add(tm[1].trim().toLowerCase());
                            if (c.title) {
                                existingECNames.add(String(c.title).trim().toLowerCase());
                                existingECNames.add(splitTitleComment(c.title).baseTitle.toLowerCase());
                            }
                        }
                        if (AC.generation.workpiece?.title) {
                            existingECNames.add(String(AC.generation.workpiece.title).trim().toLowerCase());
                            existingECNames.add(splitTitleComment(AC.generation.workpiece.title).baseTitle.toLowerCase());
                        }
                        for (const p of (AC.generation.pending || [])) {
                            if (!p?.title) continue;
                            existingECNames.add(String(p.title).trim().toLowerCase());
                            existingECNames.add(splitTitleComment(p.title).baseTitle.toLowerCase());
                        }
                        let count = 0;
                        const snapshot = [...storyCards];
                        for (const card of snapshot) {
                            if (isNonConvertibleSystemCard(card) || isECCard(card)) continue;
                            const cTitle = String(card.title || "").trim();
                            const cBaseRaw = splitTitleComment(cTitle).baseTitle;
                            const cClean = extractKeyFocusSpec(cBaseRaw).cleanTitle;
                            const cBase = cClean.toLowerCase();
                            if (!cTitle || !cBaseRaw || !/[\p{L}\p{N}]/u.test(cClean) || existingECNames.has(cTitle.toLowerCase()) || existingECNames.has(cBase)) {
                                continue;
                            }
                            let notesDetails = "";
                            if (cli.flags.notes) {
                                const rawNotes = String(card.description || "").trim();
                                if (rawNotes) {
                                    notesDetails = "Card Notes:\n" + rawNotes;
                                }
                            }
                            const convReq = {
                                title: cTitle,
                                sourceCard: card,
                                preserveOriginal: true,
                                ...(card.type ? { type: card.type } : {}),
                                ...(parsedLength ? { entryLimit: parsedLength } : {})
                            };
                            if (Internal.redoCard(convReq, true, notesDetails)) {
                                existingECNames.add(cTitle.toLowerCase());
                                existingECNames.add(cBase);
                                count++;
                            }
                        }
                        const parsed = `/${cmdPrefix} convert all`;
                        result += parsed + " -> ";
                        if (count === 0) {
                            result += "There were no non-EC cards to convert";
                        } else {
                            result += "Success!";
                            if (1 < count) {
                                result += " Proceed to convert " + count + " cards";
                            }
                        }
                        result += "\n\n";
                        logEvent(parsed);
                    }
                } else if (cli.flags.abort) {
                    const isGen = isPendingGeneration();
                    const isWait = isAwaitingGeneration();
                    const isComp = isPendingCompression();
                    if (isGen || isWait || isComp) {
                        const targetTitle = (isGen && AC.generation.workpiece?.title)
                            || (isWait && AC.generation.pending[0]?.title)
                            || (isComp && AC.compression.titleKey)
                            || "active card";
                        AC.generation.workpiece = O.f({});
                        AC.generation.pending = [];
                        AC.generation.completed = 0;
                        AC.generation.permitted = 34;
                        AC.generation.cooldown = AC.config.addCardCooldown;
                        if (isComp) {
                            AC.compression.titleKey = "";
                            AC.compression.completed = 0;
                            AC.compression.lastConstructIndex = 0;
                            AC.compression.oldMemoryBank = [];
                        }
                        deactivateOCTaskCard();
                        if (cscp && typeof cscp.clearTask === "function") {
                            try { cscp.clearTask(slotUid, "entity-cards"); } catch (_) {}
                        }
                        result += `/${cmdPrefix} abort -> ` + ecUi("cmd_abort_done", 'Card generation for "{title}" was aborted.', { title: targetTitle }) + `\n\n`;
                        logEvent(`/${cmdPrefix} abort: "${targetTitle}"`);
                    } else if (AC.generation.lastConstructed?.title) {
                        result += `/${cmdPrefix} abort -> Card generation for "${AC.generation.lastConstructed.title}" already completed (100%) and was added to your Story Cards. To remove it, delete it from your Story Cards list.\n\n`;
                        logEvent(`/${cmdPrefix} abort: already completed "${AC.generation.lastConstructed.title}"`);
                    } else {
                        result += `/${cmdPrefix} abort -> ` + ecUi("cmd_abort_idle", "No card generation or compression is currently in progress.") + `\n\n`;
                        logEvent(`/${cmdPrefix} abort: idle`);
                    }
                } else {
                    const rawTitle = cli.title;
                    if (!rawTitle) {
                        if (cli.flags.entityType) {
                            result += `/${cmdPrefix} -> Missing entity title for [-${cli.flags.entityType.toLowerCase()}].\n\n`;
                            logEvent(`/${cmdPrefix} missing title`);
                        } else if (cli.flags.redo) {
                            result += `/${cmdPrefix} redo -> Missing card title to regenerate.\n\n`;
                            logEvent(`/${cmdPrefix} redo missing title`);
                        } else if (cli.flags.convert) {
                            result += `/${cmdPrefix} convert -> Missing card title to convert.\n\n`;
                            logEvent(`/${cmdPrefix} convert missing title`);
                        } else if (cli.flags.keys) {
                            result += `/${cmdPrefix} keys -> Missing card title to regenerate triggers.\n\n`;
                            logEvent(`/${cmdPrefix} keys missing title`);
                        } else {
                            AC.generation.cooldown = 0;
                            result += `/${cmdPrefix} -> Card generation triggered!\n\n`;
                            logEvent(`/${cmdPrefix}`);
                        }
                    } else {
                        const isRedo = !!cli.flags.redo;
                        const isConvert = !!cli.flags.convert;
                        const isKeys = !!cli.flags.keys;
                        let parsedLength = null;
                        if (cli.flags.length !== undefined && cli.flags.length !== true) {
                            const n = parseInt(String(cli.flags.length).trim(), 10);
                            if (!Number.isFinite(n) || n < 200 || n > 2000) {
                                result += `/${cmdPrefix} -> Invalid --length (${cli.flags.length}). Expected 200..2000.\n\n`;
                                logEvent(`/${cmdPrefix} invalid length: ${cli.flags.length}`);
                                parsedLength = -1;
                            } else {
                                parsedLength = n;
                            }
                        }
                        if (parsedLength === -1) {
                            // Error already appended
                        } else if (isKeys) {
                            const keySpec = extractKeyFocusSpec(rawTitle);
                            const matchingCard = getIntendedCard(keySpec.cleanTitle)[0];
                            if (!matchingCard) {
                                result += `/${cmdPrefix} keys {${keySpec.cleanTitle}} -> No matching Story Card found for "${keySpec.cleanTitle}"\n\n`;
                                logEvent(`/${cmdPrefix} keys missing: ${keySpec.cleanTitle}`);
                            } else if (matchingCard.type === SYS_CONFIG_TYPE || matchingCard.type === SYS_TASK_TYPE || isProtectedInteropCard(matchingCard)) {
                                result += `/${cmdPrefix} keys {${matchingCard.title}} -> Cannot update triggers on protected or system Story Card\n\n`;
                                logEvent(`/${cmdPrefix} keys protected: ${matchingCard.title}`);
                            } else {
                                const unwrappedEntry = Internal.SCContainerUnwrap(String(matchingCard.entry || ""));
                                const isPerson = (cli.flags.entityType === "Person")
                                    || isPersonType(matchingCard.type)
                                    || /\{\s*type\s*:\s*person\s*\}/i.test(unwrappedEntry)
                                    || /\btype\s*:\s*person\b/i.test(unwrappedEntry);
                                const savedTriggers = extractTriggersTag(matchingCard.description);
                                const currentKeys = String(matchingCard.keys || "").trim();
                                let newKeys = "";
                                if (
                                    keySpec.focusWords.length === 0
                                    && savedTriggers
                                    && currentKeys.length <= UI_KEYS_OVERFLOW_THRESHOLD
                                    && savedTriggers.length > currentKeys.length
                                ) {
                                    newKeys = savedTriggers;
                                    matchingCard.keys = newKeys;
                                } else {
                                    const effectiveFocus = keySpec.focusWords.length > 0
                                        ? keySpec.focusWords
                                        : extractKeyTag(matchingCard.description);
                                    const keyBaseTitle = splitTitleComment(matchingCard.title).baseTitle || matchingCard.title;
                                    newKeys = buildEntityKeys("", keyBaseTitle, isPerson, effectiveFocus);
                                    matchingCard.keys = newKeys;
                                    if (keySpec.focusWords.length > 0) {
                                        matchingCard.description = upsertKeyTag(matchingCard.description || "", keySpec.focusWords);
                                    }
                                    matchingCard.description = limitString(upsertTriggersTag(matchingCard.description || "", newKeys), 10000);
                                }
                                result += `/${cmdPrefix} keys {${matchingCard.title}} -> ${newKeys}\n\n`;
                                logEvent(`/${cmdPrefix} keys {${matchingCard.title}}`);
                            }
                        } else {
                        const request = {
                            title: rawTitle,
                            ...(cli.flags.entityType ? { entityType: cli.flags.entityType, type: cli.flags.entityType } : {}),
                            ...(parsedLength ? { entryLimit: parsedLength } : {})
                        };
                        if (!requestDetails) {
                            submitRequest("");
                        } else if (!requestEntry || isRedo || isConvert) {
                            request.entryPromptDetails = requestDetails;
                            submitRequest(" / {" + requestDetails + "}");
                        } else {
                            request.entryPromptDetails = requestDetails;
                            request.entryStart = requestEntry;
                            submitRequest(" / {" + requestDetails + "} / {" + requestEntry + "}");
                        }
                        result += "\n\n";
                        function submitRequest(extra) {
                            request.isManual = true;
                            O.f(request);
                            const [type, success, failReason] = (function() {
                                if (isConvert) {
                                    const matchingCard = getIntendedCard(request.title)[0];
                                    if (!matchingCard) {
                                        return [" convert", false, "No matching Story Card found for \"" + request.title + "\""];
                                    }
                                    if (isNonConvertibleSystemCard(matchingCard)) {
                                        return [" convert", false, "Cannot convert protected or system Story Card \"" + matchingCard.title + "\""];
                                    }
                                    if (isECCard(matchingCard)) {
                                        return [" convert", false, "\"" + matchingCard.title + "\" is already an Entity-Cards card. Use /" + cmdPrefix + " --redo (-r) to regenerate it."];
                                    }
                                    let notesDetails = "";
                                    if (cli.flags.notes) {
                                        const rawNotes = String(matchingCard.description || "").trim();
                                        if (rawNotes) {
                                            notesDetails = "Card Notes:\n" + rawNotes;
                                        }
                                    }
                                    const ok = Internal.redoCard({ ...request, sourceCard: matchingCard, preserveOriginal: true }, true, notesDetails);
                                    return [" convert", ok, ok ? "" : getCardRejectionReason(request.title, true)];
                                } else if (isRedo) {
                                    const matchingCard = getIntendedCard(request.title)[0];
                                    if (!matchingCard) {
                                        return [" redo", false, "No matching Story Card found for \"" + request.title + "\""];
                                    }
                                    if (!isECCard(matchingCard)) {
                                        return [" redo", false, "A non-Entity-Cards Story Card already exists for \"" + matchingCard.title + "\". Use /" + cmdPrefix + " --convert (-c) to convert it."];
                                    }
                                    const ok = Internal.redoCard(request, true, "");
                                    return [" redo", ok, ok ? "" : getCardRejectionReason(request.title, true)];
                                } else {
                                    Internal.getUsedTitles(true);
                                    const ok = Internal.generateCard(request, ["", ""], true);
                                    return ["", ok, ok ? "" : getCardRejectionReason(request.title, true)];
                                }
                            })();
                            const typeTag = cli.flags.entityType ? " [-" + cli.flags.entityType.toLowerCase() + "]" : "";
                            const left = "/" + cmdPrefix + type + " {";
                            const right = "}" + extra;
                            if (success) {
                                const parsed = left + (AC.generation.pending[AC.generation.pending.length - 1]?.title || request.title) + right + typeTag;
                                result += parsed + " -> Success!";
                                logEvent(parsed);
                            } else {
                                const parsed = left + request.title + right + typeTag;
                                const reason = failReason || getCardRejectionReason(request.title, true);
                                result += parsed + " -> " + reason + typeTag;
                                logEvent(parsed + " -> " + reason);
                            }
                        }
                        }
                    }
                }
            }
            const ecStdioCmd = globalThis.AIDStdio;
            const ecEnv = {
                state: typeof state === "object" ? state : null,
                info: typeof info === "object" ? info : null,
                storyCards: Array.isArray(storyCards) ? storyCards : [],
                cscp
            };
            const actorInfo = (ecStdioCmd && typeof ecStdioCmd.unwrapCommandInputWithActor === "function")
                ? ecStdioCmd.unwrapCommandInputWithActor(input)
                : { actor: null };
            const allowAiTurn = Boolean(fd[0] === "llm" || fd[1] === "llm" || fd[2] === "llm");
            if (ecStdioCmd && typeof ecStdioCmd.commitModuleCommand === "function" && isGetoptCommand) {
                if (!allowAiTurn) {
                    AC.signal.outputReplacement = result.trimEnd();
                    if (typeof state !== "undefined") state._aid_system_command = true;
                }
                return ecStdioCmd.commitModuleCommand("entity-cards", {
                    modId: "entity-cards",
                    isSlash: true,
                    cleanCommand: command,
                    cleanArgs: fdRedir.cleanArgs,
                    actor: actorInfo.actor,
                    redirects: fd,
                    meta: fdRedir.meta || {},
                    errors: fdRedir.errors || []
                }, {
                    env: ecEnv,
                    rawInput: input,
                    stdout: result.trimEnd(),
                    prefix: "/ec",
                    slotUid,
                    appendHandshake: allowAiTurn ? undefined : EC_INPUT_HANDSHAKE
                });
            }
            const fdTurn = (typeof info === "object" && info && Number.isInteger(info.actionCount)) ? info.actionCount : -1;
            if (typeof state === "object" && state) {
                state._aid_fd = {
                    turn: fdTurn,
                    ownerMod: "entity-cards",
                    redirects: fd,
                    meta: fdRedir.meta || {},
                    allowAiTurn,
                    toastQueue: fd[0] === "toast" ? [command] : [],
                    llmQueue: [
                        ...(fd[0] === "llm" ? [command] : []),
                        ...(fd[1] === "llm" && isGetoptCommand && result.trim() ? [result.trim()] : [])
                    ],
                    flushed: { context: false, output: false }
                };
            }
            const suppressInput = fd[0] === "null" || fd[0] === "toast" || fd[0] === "llm";
            if (isGetoptCommand) {
                if (!allowAiTurn) {
                    AC.signal.outputReplacement = result.trimEnd();
                    if (typeof state !== "undefined") {
                        state._aid_system_command = true;
                    }
                    if (cscp && typeof cscp.claimCommand === "function") {
                        try { cscp.claimCommand("/ec", { slotUid, moduleName: "entity-cards" }); } catch (_) {}
                    }
                }
                if (suppressInput) {
                    return allowAiTurn ? "\u200B" : ("\u200B" + EC_INPUT_HANDSHAKE);
                }
                return allowAiTurn ? input : (input.includes(EC_INPUT_HANDSHAKE) ? input : (input + EC_INPUT_HANDSHAKE));
            }
            if (isCardGenCommand && AC.config.cleanPromptOnCardGen) {
                if (isPendingGeneration() || isAwaitingGeneration() || isPendingCompression()) {
                    if (cscp && typeof cscp.claimTask === "function") {
                        try { cscp.claimTask("card-generation", { slotUid, moduleName: "entity-cards", priority: 20 }); } catch (_) {}
                    }
                    if (AC.config.doAC) {
                        AC.signal.outputReplacement = "";
                    } else {
                        AC.signal.forceToggle = true;
                        AC.signal.outputReplacement = ">>> please select \"continue\" (0%) <<<";
                    }
                }
                return suppressInput ? "\u200B" : input;
            }
            if (fd[0] === "action") {
                return input;
            }
            if (suppressInput) {
                return "\u200B";
            }
            if (isPendingGeneration() || isAwaitingGeneration() || isPendingCompression()) {
                if (cscp && typeof cscp.claimTask === "function") {
                    try { cscp.claimTask("card-generation", { slotUid, moduleName: "entity-cards", priority: 20 }); } catch (_) {}
                }
                if (AC.config.doAC) {
                    AC.signal.outputReplacement = "";
                } else {
                    AC.signal.forceToggle = true;
                    AC.signal.outputReplacement = ">>> please select \"continue\" (0%) <<<";
                }
            } else if (AC.generation.cooldown === 0) {
                if (0 < AC.database.titles.candidates.length) {
                    if (cscp && typeof cscp.claimTask === "function") {
                        try { cscp.claimTask("card-generation", { slotUid, moduleName: "entity-cards", priority: 20 }); } catch (_) {}
                    }
                    if (AC.config.doAC) {
                        AC.signal.outputReplacement = "";
                    } else {
                        AC.signal.forceToggle = true;
                        AC.signal.outputReplacement = ">>> please select \"continue\" (0%) <<<";
                    }
                } else if (AC.config.doAC) {
                    result = result.trimEnd() + "\n";
                    AC.signal.outputReplacement = "\n";
                } else {
                    if (cscp && typeof cscp.claimTask === "function") {
                        try { cscp.claimTask("card-generation", { slotUid, moduleName: "entity-cards", priority: 20 }); } catch (_) {}
                    }
                    AC.signal.forceToggle = true;
                    AC.signal.outputReplacement = ">>> Auto-Cards has been enabled! <<<";
                }
            } else {
                result = result.trimEnd() + "\n";
                AC.signal.outputReplacement = "\n";
            }
        }
        return getPrecedingNewlines() + result;
    }
    function advanceChronometer() {
        const currentTurn = getTurn();
        if (Math.abs(history.length - currentTurn) < 2) {
            // The two measures are within ±1, thus history hasn't been truncated yet
            AC.chronometer.step = !(history.length < currentTurn);
        } else {
            // history has been truncated, fallback to a (slightly) worse step detection technique
            AC.chronometer.step = (AC.chronometer.turn < currentTurn);
        }
        AC.chronometer.turn = currentTurn;
        return;
    }
    function concludeEmergency() {
        promoteAmnesia();
        endTurn();
        AC.message.pending = [];
        AC.message.previous = getStateMessage();
        return;
    }
    function concludeOutputBlock(templateCard) {
        if (AC.config.deleteAllAutoCards !== null) {
            // A config-initiated event to delete all previously generated story cards is in progress
            if (AC.config.deleteAllAutoCards) {
                // Request in-game confirmation from the player before proceeding
                AC.config.deleteAllAutoCards = false;
                CODOMAIN.initialize(getPrecedingNewlines() + ">>> please submit the message \"CONFIRM DELETE\" using a Do, Say, or Story action to permanently delete all previously generated story cards <<<\n\n");
            } else {
                // Check for player confirmation
                const previousAction = readPastAction(0);
                if (isDoSayStory(previousAction.type) && /CONFIRM\s*DELETE/i.test(previousAction.text)) {
                    let successMessage = "Confirmation Success: ";
                    const numCardsErased = Internal.eraseAllAutoCards();
                    if (numCardsErased === 0) {
                        successMessage += "However, there were no previously generated story cards to delete!";
                    } else {
                        successMessage += numCardsErased + " generated story card";
                        if (numCardsErased === 1) {
                            successMessage += " was";
                        } else {
                            successMessage += "s were";
                        }
                        successMessage += " deleted";
                    }
                    notify(successMessage);
                } else {
                    notify("Confirmation Failure: No story cards were deleted");
                }
                AC.config.deleteAllAutoCards = null;
                CODOMAIN.initialize("\n");
            }
        } else if (AC.signal.outputReplacement !== "") {
            const fdObj = (typeof state === "object" && state?._aid_fd?.ownerMod === "entity-cards" && !state._aid_fd.flushed?.output) ? state._aid_fd : null;
            const ecStdio = globalThis.AIDStdio;
            if (fdObj && ecStdio && typeof ecStdio.flushModuleOutput === "function") {
                const rawRep = AC.signal.outputReplacement.trim();
                const outRes = ecStdio.flushModuleOutput("entity-cards", TEXT, {
                    state,
                    info: typeof info === "object" ? info : null,
                    storyCards: Array.isArray(storyCards) ? storyCards : []
                }, { stdout: rawRep });
                if (fdObj.redirects[1] === "action" || fdObj.redirects[1] === "default") {
                    const output = outRes.text.trim();
                    CODOMAIN.initialize(output === "" ? "\n" : (getPrecedingNewlines() + output + "\n\n"));
                } else {
                    CODOMAIN.initialize(typeof TEXT === "string" && TEXT.trim() ? TEXT : "\n");
                }
            } else if (fdObj) {
                fdObj.flushed.output = true;
                if (Array.isArray(fdObj.toastQueue) && fdObj.toastQueue.length > 0) {
                    aidEmitToast(fdObj.toastQueue);
                }
                const rawRep = AC.signal.outputReplacement.trim();
                const routed = (typeof globalThis.AIDGetopt?.routeOutput === "function")
                    ? globalThis.AIDGetopt.routeOutput({ stdout: rawRep }, fdObj.redirects, { state, info })
                    : { actionText: rawRep };
                if (fdObj.redirects[1] === "action" || fdObj.redirects[1] === "default") {
                    const output = routed.actionText.trim();
                    CODOMAIN.initialize(output === "" ? "\n" : (getPrecedingNewlines() + output + "\n\n"));
                } else {
                    CODOMAIN.initialize(typeof TEXT === "string" && TEXT.trim() ? TEXT : "\n");
                }
            } else {
                const output = AC.signal.outputReplacement.trim();
                if (output === "") {
                    CODOMAIN.initialize("\n");
                } else {
                    CODOMAIN.initialize(getPrecedingNewlines() + output + "\n\n");
                }
            }
        }
        if (templateCard) {
            // Auto-Cards was enabled or disabled during the previous onContext hook
            // Construct the replacement control card onOutput
            banTitle(templateCard.title);
            getSingletonCard(true, templateCard);
            AC.signal.swapControlCards = false;
        }
        if (!isPendingGeneration() && !isAwaitingGeneration() && !isPendingCompression()) {
            deactivateOCTaskCard();
        }
        endTurn();
        postMessages();
        return;
    }
    function endTurn() {
        AC.database.titles.used = [];
        AC.signal.outputReplacement = "";
        if (typeof state !== "undefined") {
            delete state._aid_system_command;
            delete state._aid_foreign_slash;
            if (state && state.InnerSelf && state.InnerSelf.AC) {
                state.InnerSelf.AC.event = false;
            }
        }
        [AC.database.titles.pendingBans, AC.database.titles.pendingUnbans].map(pending => decrementAll(pending));
        if (0 < AC.signal.overrideBans) {
            AC.signal.overrideBans--;
        }
        function decrementAll(pendingArray) {
            if (pendingArray.length === 0) {
                return;
            }
            for (let i = pendingArray.length - 1; 0 <= i; i--) {
                if (0 < pendingArray[i][1]) {
                    pendingArray[i][1]--;
                } else {
                    pendingArray.splice(i, 1);
                }
            }
            return;
        }
        return;
    }
    // Example usage: notify("Message text goes here");
    function notify(message) {
        if (typeof message === "string") {
            AC.message.pending.push(message);
            logEvent(message);
        } else if (Array.isArray(message)) {
            message.forEach(element => notify(element));
        } else if (message instanceof Set) {
            notify([...message]);
        } else {
            notify(message.toString());
        }
        return;
    }
    function logEvent(message, uncounted) {
        if (uncounted) {
            log("Auto-Cards event: " + message);
        } else {
            log("Auto-Cards event #" + (function() {
                try {
                    AC.message.event++;
                    return AC.message.event;
                } catch {
                    return 0;
                }
            })() + ": " + message.replace(/"/g, "'"));
        }
        return;
    }
    // Provide the story card object which you wish to log info within as the first argument
    // All remaining arguments represent anything you wish to log
    function logToCard(logCard, ...args) {
        logEvent(args.map(arg => {
            if ((typeof arg === "object") && (arg !== null)) {
                return JSON.stringify(arg);
            } else {
                return String(arg);
            }
        }).join(", "), true);
        if (logCard === null) {
            return;
        }
        let desc = logCard.description.trim();
        const turnDelimiter = Words.delimiter + "\nAction #" + getTurn() + ":\n";
        let header = turnDelimiter;
        if (!desc.startsWith(turnDelimiter)) {
            desc = turnDelimiter + desc;
        }
        const scopesTable = [
            ["input", "Input Modifier"],
            ["context", "Context Modifier"],
            ["output", "Output Modifier"],
            [null, "Shared Library"],
            [undefined, "External API"],
            [Symbol("default"), "Unknown Scope"]
        ];
        const callingScope = (function() {
            const pair = scopesTable.find(([condition]) => (condition === HOOK));
            if (pair) {
                return pair[1];
            } else {
                return scopesTable[scopesTable.length - 1][1];
            }
        })();
        const hookDelimiterLeft = callingScope + " @ ";
        if (desc.startsWith(turnDelimiter + hookDelimiterLeft)) {
            const hookDelimiterOld = desc.match(new RegExp((
                "^" + turnDelimiter + "(" + hookDelimiterLeft + "\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z:\n)"
            ).replaceAll("\n", "\\n")));
            if (hookDelimiterOld) {
                header += hookDelimiterOld[1];
            } else {
                const hookDelimiter = getNewHookDelimiter();
                desc = desc.replace(hookDelimiterLeft, hookDelimiter);
                header += hookDelimiter;
            }
        } else {
            if ((new RegExp("^" + turnDelimiter.replaceAll("\n", "\\n") + "(" + (scopesTable
                .map(pair => pair[1])
                .filter(scope => (scope !== callingScope))
                .join("|")
            ) + ") @ ")).test(desc)) {
                desc = desc.replace(turnDelimiter, turnDelimiter + "—————————\n");
            }
            const hookDelimiter = getNewHookDelimiter();
            desc = desc.replace(turnDelimiter, turnDelimiter + hookDelimiter);
            header += hookDelimiter;
        }
        const logDelimiter = (function() {
            let logDelimiter = "Log #";
            if (desc.startsWith(header + logDelimiter)) {
                desc = desc.replace(header, header + "———\n");
                const logCounter = desc.match(/Log #(\d+)/);
                if (logCounter) {
                    logDelimiter += (parseInt(logCounter[1], 10) + 1).toString();
                }
            } else {
                logDelimiter += "0";
            }
            return logDelimiter + ": ";
        })();
        logCard.description = limitString(desc.replace(header, header + logDelimiter + args.map(arg => {
            if ((typeof arg === "object") && (arg !== null)) {
                return stringifyObject(arg);
            } else {
                return String(arg);
            }
        }).join(",\n") + "\n").trim(), 999999);
        // The upper limit is actually closer to 3985621, but I think 1 million is reasonable enough as-is
        function getNewHookDelimiter() {
            return hookDelimiterLeft + (new Date().toISOString()) + ":\n";
        }
        return;
    }
    // Makes nested objects not look like cancer within interface cards
    function stringifyObject(obj) {
        const seen = new WeakSet();
        // Each indentation is 4 spaces
        return JSON.stringify(obj, (_key, value) => {
            if ((typeof value === "object") && (value !== null)) {
                if (seen.has(value)) {
                    return "[Circular]";
                }
                seen.add(value);
            }
            switch(typeof value) {
            case "function": {
                return "[Function]"; }
            case "undefined": {
                return "[Undefined]"; }
            case "symbol": {
                return "[Symbol]"; }
            default: {
                return value; }
            }
        }, 4);
    }
    function appendCardLanguageDirective(promptStr, isYaml) {
        if ((AC.config.cardValueLanguage || "auto") !== "auto") return promptStr;
        let activeLang = "en";
        try {
            const dict = typeof globalThis !== "undefined" ? globalThis.AIDDict : null;
            if (dict && typeof dict.getActiveLang === "function") {
                const sc = (typeof storyCards !== "undefined" && Array.isArray(storyCards)) ? storyCards : [];
                activeLang = dict.getActiveLang({ storyCards: sc }) || "en";
            }
        } catch (_) {}
        if (!activeLang || activeLang === "en" || activeLang === "*") return promptStr;
        const endSentinel = AC.config.SCContainerAIEndSentinel || "ENTITY_END";
        const directive = isYaml
            ? `// Language directive: Keep all YAML field keys and ${endSentinel} strictly in English, but write all field values/descriptions in the story's language (lang: ${activeLang}).`
            : `// Language directive: Write the story card text/summary in the story's language (lang: ${activeLang}).`;
        if (/\n\]\s*\n<\/SYSTEM>/.test(promptStr)) {
            return promptStr.replace(/\n\]\s*\n<\/SYSTEM>/, `\n${directive}\n]\n</SYSTEM>`);
        }
        if (/<\/SYSTEM>/.test(promptStr)) {
            return promptStr.replace(/<\/SYSTEM>/, `${directive}\n</SYSTEM>`);
        }
        return `${promptStr}\n${directive}`;
    }
    function ecUi(key, fallback, vars) {
        let tpl = fallback;
        try {
            const dict = typeof globalThis !== "undefined" ? globalThis.AIDDict : null;
            if (dict && typeof dict.getMap === "function") {
                const sc = (typeof storyCards !== "undefined" && Array.isArray(storyCards)) ? storyCards : [];
                const map = dict.getMap("ec.ui", { storyCards: sc, lowercase: false });
                if (map && typeof map[key] === "string" && map[key]) {
                    tpl = map[key];
                }
            }
        } catch (_) {}
        if (!vars || typeof tpl !== "string") return tpl;
        return tpl.replace(/\{([a-z0-9_]+)\}/gi, (m, k) => (Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m));
    }
    function aidFormatToast(mod, op, subject, msg) {
        return (msg === undefined || subject === undefined || subject === null || subject === "")
            ? `${String(mod).toUpperCase()}::${String(op).toUpperCase()}::${msg === undefined ? subject : msg}`
            : `${String(mod).toUpperCase()}::${String(op).toUpperCase()}::${subject}::${msg}`;
    }
    function aidEmitToast(lines, replaceExisting = false) {
        const list = (Array.isArray(lines) ? lines : [lines]).map(l => String(l || "").trim()).filter(Boolean);
        if (list.length === 0 || typeof state !== "object" || !state) return;
        if (typeof globalThis.AIDStdio?.emitToast === "function") {
            globalThis.AIDStdio.emitToast(list.join("\n"), {
                state,
                info: typeof info === "object" ? info : null,
                storyCards: Array.isArray(storyCards) ? storyCards : []
            });
            return;
        }
        const turn = (typeof info === "object" && info && Number.isFinite(info.actionCount)) ? info.actionCount : -1;
        const existingMsg = (typeof state.message === "string") ? state.message : "";
        const sameTurn = (turn !== -1) && (state._aid_toast_turn === turn);
        const hasForeign = !replaceExisting && existingMsg.trim() !== "" && (sameTurn || existingMsg !== state._aid_toast_last);
        if (hasForeign) {
            const newLines = list.filter(l => !existingMsg.includes(l));
            if (newLines.length > 0) {
                state.message = `${existingMsg.trimEnd()}\n${newLines.join("\n")}`;
            }
        } else {
            state.message = list.join("\n");
        }
        if (turn !== -1) state._aid_toast_turn = turn;
        state._aid_toast_last = state.message;
    }
    // Implement state.message toasts without interfering with the operation of other possible scripts
    function postMessages() {
        if (AC.message.pending.length !== 0) {
            if (!AC.message.suppress) {
                const formatted = AC.message.pending.map(line => aidFormatToast("EC", "INFO", line));
                aidEmitToast(formatted);
            }
            AC.message.pending = [];
        }
        AC.message.previous = getStateMessage();
        return;
    }
    function getStateMessage() {
        return state.message ?? "";
    }
    function getPrecedingNewlines() {
        const previousAction = readPastAction(0);
        const prevTxt = String(previousAction?.text || "");
        if (/(?:>>>[\s\S]*<<<|^\s*\/(?:EC|AC|IE|IS)\b)/m.test(prevTxt)) {
            return "\n\n";
        }
        if (isDoSay(previousAction.type)) {
            return "";
        } else if (prevTxt.endsWith("\n")) {
            if (prevTxt.endsWith("\n\n")) {
                return "";
            } else {
                return "\n";
            }
        } else {
            return "\n\n";
        }
    }
    // Call with lookBack 0 to read the most recent action in history (or n many actions back)
    function readPastAction(lookBack) {
        const action = (function() {
            if (Array.isArray(history)) {
                return (history[(function() {
                    const index = history.length - 1 - Math.abs(lookBack);
                    if (index < 0) {
                        return 0;
                    } else {
                        return index;
                    }
                })()]);
            } else {
                return O.f({});
            }
        })();
        return O.f({
            text: action?.text ?? (action?.rawText ?? ""),
            type: action?.type ?? "unknown"
        });
    }
    // Forget ongoing card generation/compression after passing or postponing completion over many consecutive turns
    // Also decrement AC.chronometer.postpone regardless of retries or erases
    function promoteAmnesia() {
        // Decrement AC.chronometer.postpone in all cases
        if (0 < AC.chronometer.postpone) {
            AC.chronometer.postpone--;
        }
        if (!AC.chronometer.step) {
            // Skip known retry/erase turns
            return;
        }
        if (AC.chronometer.amnesia++ < boundInteger(16, (2 * AC.config.addCardCooldown), 64)) {
            return;
        }
        AC.generation.cooldown = validateCooldown(underQuarterInteger(AC.config.addCardCooldown));
        forgetStuff();
        AC.chronometer.amnesia = 0;
        return;
    }
    function forgetStuff() {
        AC.generation.completed = 0;
        AC.generation.permitted = 34;
        AC.generation.workpiece = O.f({});
        // AC.generation.pending is not forgotten
        resetCompressionProperties();
        return;
    }
    function resetCompressionProperties() {
        AC.compression.completed = 0;
        AC.compression.titleKey = "";
        AC.compression.vanityTitle = "";
        AC.compression.responseEstimate = 1400;
        AC.compression.lastConstructIndex = -1;
        AC.compression.oldMemoryBank = [];
        AC.compression.newMemoryBank = [];
        return;
    }
    function underQuarterInteger(someNumber) {
        return Math.floor(someNumber / 4);
    }
    function getTurn() {
        if (Number.isInteger(info?.actionCount)) {
            // "But Leah, surely info.actionCount will never be negative?"
            // You have no idea what nightmares I've seen...
            return Math.abs(info.actionCount);
        } else {
            return 0;
        }
    }
    // Constructs a JSON representation of various properties/settings pulled from raw text
    // Used to parse the "Configure Auto-Cards" and "Edit to enable Auto-Cards" control card entries
    function extractSettings(settingsText) {
        const settings = {};
        if (typeof settingsText !== "string") return settings;
        const rawLines = settingsText.replace(/>/g, "\n").split("\n");
        for (const rawLine of rawLines) {
            const trimmed = rawLine.trim();
            if (!trimmed || !trimmed.includes(":")) {
                continue;
            }
            const colonIdx = trimmed.indexOf(":");
            const rawKey = trimmed.slice(0, colonIdx).toLowerCase().replace(/[^a-z0-9]/g, "");
            const rawVal = trimmed.slice(colonIdx + 1).trim();
            if (!rawKey || settings.hasOwnProperty(rawKey)) {
                continue;
            }
            const cleanVal = (function() {
                if ((rawVal.startsWith('"') && rawVal.endsWith('"')) || (rawVal.startsWith("'") && rawVal.endsWith("'"))) {
                    try {
                        return JSON.parse(rawVal);
                    } catch (_) {
                        return rawVal.slice(1, -1);
                    }
                }
                return rawVal.trim();
            })();
            const lowerClean = cleanVal.toLowerCase().replace(/[^a-z0-9]/g, "");

            if (Words.falses.includes(lowerClean)) {
                settings[rawKey] = false;
            } else if (Words.trues.includes(lowerClean)) {
                settings[rawKey] = true;
            } else if (/^\d+$/.test(lowerClean)) {
                settings[rawKey] = parseInt(lowerClean, 10);
            } else {
                settings[rawKey] = cleanVal;
            }
        }
        return settings;
    }
    // Ensure the given singleton card is pinned near the top of the player's list of story cards
    function pinAndSortCards(pinnedCard) {
        if (!storyCards || (storyCards.length < 2)) {
            return;
        }
        storyCards.sort((cardA, cardB) => {
            return readDate(cardB) - readDate(cardA);
        });
        if (!AC.config.pinConfigureCard) {
            return;
        }
        const index = storyCards.indexOf(pinnedCard);
        if (0 < index) {
            storyCards.splice(index, 1);
            storyCards.unshift(pinnedCard);
        }
        function readDate(card) {
            if (card && card.updatedAt) {
                const timestamp = Date.parse(card.updatedAt);
                if (!isNaN(timestamp)) {
                    return timestamp;
                }
            }
            return 0;
        }
        return;
    }
    function see(arr) {
        return String.fromCharCode(...arr.map(n => Math.sqrt(n / 33)));
    }
    function normalizeManualTitle(rawTitle) {
        let title = String(rawTitle || "")
            .slice(String(rawTitle || "").indexOf("\u200B") + 1)
            .replace(/[\u200B-\u200D]+/g, "")
            .trim()
            .replace(/\s+/g, " ");
        if (!title || !/[\p{L}\p{N}]/u.test(title)) {
            return O.f({ newTitle: "", newKey: "" });
        }
        if (title.length > 98) {
            const words = title.split(" ");
            while (words.length > 1 && words.join(" ").length > 98) {
                words.pop();
            }
            title = words.join(" ").trim();
            if (title.length > 98) {
                title = title.slice(0, 98).trim();
            }
        }
        return O.f({ newTitle: title, newKey: title });
    }
    function formatTitle(title, isManual = false) {
        const input = title;
        let useMemo = false;
        if (
            (AC.database.titles.used.length === 1)
            && (AC.database.titles.used[0] === ("%@%"))
            && [used, forenames, surnames].every(nameset => (
                (nameset.size === 1)
                && nameset.has("%@%")
            ))
            && !isManual
        ) {
            const pair = memoized.get(input);
            if (pair !== undefined) {
                if (30000 < memoized.size) {
                    memoized.delete(input);
                    memoized.set(input, pair);
                }
                return O.f({newTitle: pair[0], newKey: pair[1]});
            }
            useMemo = true;
        }
        title = title.trim();
        if (short()) {
            return end();
        }
        const honorDotWords = isManual
            ? [...Words.honorifics, ...Words.abbreviations].map(w => escapeRxLiteral(String(w || "").replace(/\.+$/, ""))).filter(Boolean)
            : [];
        const honorDotRx = honorDotWords.length > 0
            ? new RegExp("(^|\\s|-|\\/)(" + honorDotWords.join("|") + ")\\.(?=\\s|-|\\/|$)", "gi")
            : null;
        if (honorDotRx) {
            title = title.replace(honorDotRx, "$1$2\uE001");
        }
        title = (title
            // Inner Self / Inner Entity visual indicator prefix
            .slice(title.indexOf("\u200B") + 1)
            .replace(/[\u200B-\u200D]+/g, "")
            // Begone!
            .replace(/[–。？！´“”؟،«»¿¡„“…§，、\*_~><\(\)\[\]{}#"`:!—;\.\?,\s\\]/g, " ")
            .replace(/\uE001/g, ".")
            .replace(/[‘’]/g, "'").replace(/\s+'/g, " ")
            // Remove the words "I", "I'm", "I'd", "I'll", and "I've"
            .replace(/(?<=^|\s)(?:I|I'm|I'd|I'll|I've)(?=\s|$)/gi, "")
            // Remove "'s" only if not followed by a letter
            .replace(/'s(?![a-zA-Z])/g, "")
            // Replace "s'" with "s" only if preceded but not followed by a letter
            .replace(/(?<=[a-zA-Z])s'(?![a-zA-Z])/g, "s")
            // Remove apostrophes not between letters (preserve contractions like "don't")
            .replace(/(?<![a-zA-Z])'(?![a-zA-Z])/g, "")
            // Eliminate fake em dashes and terminal/leading dashes
            .replace(/\s-\s/g, " ")
            // Condense consecutive whitespace
            .trim().replace(/\s+/g, " ")
            // Remove a leading or trailing bullet
            .replace(/^-+\s*/, "").replace(/\s*-+$/, "")
        );
        if (short()) {
            return end();
        }
        // Special-cased words
        const minorWordsJoin = Words.minor.join("|");
        const leadingMinorWordsKiller = new RegExp("^(?:" + minorWordsJoin + ")\\s", "i");
        const trailingMinorWordsKiller = new RegExp("\\s(?:" + minorWordsJoin + ")$", "i");
        // Ensure the title is not bounded by any outer minor words
        title = enforceBoundaryCondition(title);
        if (short()) {
            return end();
        }
        // Ensure interior minor words are lowercase and excise all interior honorifics/abbreviations
        const honorAbbrevsKiller = new RegExp("(?:^|\\s|-|\\/)(?:" + (
            [...Words.honorifics, ...Words.abbreviations]
        ).map(word => word.replace(".", "")).join("|") + ")(?=\\s|-|\\/|$)", "gi");
        title = (title
            // Capitalize the first letter of each word
            .replace(/(?<=^|\s|-|\/)(?:\p{L})/gu, word => word.toUpperCase())
            // Lowercase minor words properly
            .replace(/(?<=^|\s|-|\/)(?:\p{L}+)(?=\s|-|\/|$)/gu, word => {
                const lowerWord = word.toLowerCase();
                if (Words.minor.includes(lowerWord)) {
                    return lowerWord;
                } else {
                    return word;
                }
            })
            // Remove interior honorifics/abbreviations for auto-detected titles (preserve for manual titles)
            .replace(isManual ? /$^/ : honorAbbrevsKiller, "")
            .trim()
        );
        if (short()) {
            return end();
        }
        let titleWords = title.split(" ");
        while ((2 < title.length) && (98 < title.length) && (1 < titleWords.length)) {
            titleWords.pop();
            title = titleWords.join(" ").trim();
            const unboundedLength = title.length;
            title = enforceBoundaryCondition(title);
            if (unboundedLength !== title.length) {
                titleWords = title.split(" ");
            }
        }
        if (isUsedOrBanned(title, isManual) || (!isManual && isNamed(title))) {
            return end();
        }
        // Procedurally generated story card trigger keywords exclude certain words and patterns which are otherwise permitted in titles
        let key = title;
        const peerage = new Set(Words.peerage);
        if (titleWords.some(word => ((word === "the") || peerage.has(word.toLowerCase())))) {
            if (titleWords.length >= 2) {
                let stripped = enforceBoundaryCondition(
                    titleWords.filter(word => !peerage.has(word.toLowerCase())).join(" ")
                );
                if (stripped.includes(" the ")) {
                    stripped = enforceBoundaryCondition(stripped.split(" the ")[0]);
                }
                const minLen = isManual ? 2 : 3;
                if ((minLen <= stripped.length) && !isUsedOrBanned(stripped, isManual)) {
                    key = stripped;
                }
            }
        }
        function short() {
            return (title.length < (isManual ? 2 : 3));
        }
        function enforceBoundaryCondition(str) {
            while (leadingMinorWordsKiller.test(str)) {
                str = str.replace(/^\S+\s+/, "");
            }
            while (trailingMinorWordsKiller.test(str)) {
                str = str.replace(/\s+\S+$/, "");
            }
            return str;
        }
        function end(newTitle = "", newKey = "") {
            if (useMemo) {
                memoized.set(input, [newTitle, newKey]);
                if (55000 < memoized.size) {
                    memoized.delete(memoized.keys().next().value);
                }
            }
            return O.f({newTitle, newKey});
        }
        return end(title, key);
    }
    // I really hate english grammar
    function checkPlurals(title, predicate, isManual = false) {
        const minLen = isManual ? 1 : 3;
        function check(t) { return ((t.length < minLen) || (100 < t.length) || predicate(t)); }
        const t = title.toLowerCase();
        if (check(t)) { return true; }
        // s>p : singular -> plural : p>s: plural -> singular
        switch(t[t.length - 1]) {
        // p>s : s -> _ : Birds -> Bird
        case "s": if (t.length > 1 && check(t.slice(0, -1))) { return true; }
        case "x":
        // s>p : s, x, z -> ses, xes, zes : Mantis -> Mantises
        case "z": if (check(t + "es")) { return true; }
            break;
        // s>p : o -> oes, os : Gecko -> Geckoes, Geckos
        case "o": if (check(t + "es") || check(t + "s")) { return true; }
            break;
        // p>s : i -> us : Cacti -> Cactus
        case "i": if (t.length > 1 && check(t.slice(0, -1) + "us")) { return true; }
        // s>p : i, y -> ies : Kitty -> Kitties
        case "y": if (t.length > 1 && check(t.slice(0, -1) + "ies")) { return true; }
            break;
        // s>p : f -> ves : Wolf -> Wolves
        case "f": if (t.length > 1 && check(t.slice(0, -1) + "ves")) { return true; }
        // s>p : !(s, x, z, i, y) -> +s : Turtle -> Turtles
        default: if (check(t + "s")) { return true; }
            break;
        } switch(t.slice(-2)) {
        // p>s : es -> _ : Foxes -> Fox
        case "es": if (t.length > 2 && check(t.slice(0, -2))) { return true; } else if (
            (t.endsWith("ies") && t.length > 3 && (
                // p>s : ies -> y : Bunnies -> Bunny
                check(t.slice(0, -3) + "y")
                // p>s : ies -> i : Ravies -> Ravi
                || check(t.slice(0, -2))
            // p>s : es -> is : Crises -> Crisis
            )) || (t.length > 2 && check(t.slice(0, -2) + "is"))) { return true; }
            break;
        // s>p : us -> i : Cactus -> Cacti
        case "us": if (t.length > 2 && check(t.slice(0, -2) + "i")) { return true; }
            break;
        // s>p : is -> es : Thesis -> Theses
        case "is": if (t.length > 2 && check(t.slice(0, -2) + "es")) { return true; }
            break;
        // s>p : fe -> ves : Knife -> Knives
        case "fe": if (t.length > 2 && check(t.slice(0, -2) + "ves")) { return true; }
            break;
        case "sh":
        // s>p : sh, ch -> shes, ches : Fish -> Fishes
        case "ch": if (check(t + "es")) { return true; }
            break;
        } return false;
    }
    function isCacheEfficient() {
        try {
            return info?.useCacheEfficient === true;
        } catch (_) {
            return false;
        }
    }
    function buildOCTaskKeys(targetTitle, sourceText) {
        const keySet = new Set();
        const addKey = (k) => {
            const clean = String(k || "").replace(/[,\\"\n\r]+/g, " ").trim().toLowerCase();
            if (clean.length >= 2 && clean.length <= 40) {
                keySet.add(clean);
            }
        };
        if (targetTitle) {
            addKey(targetTitle);
            for (const part of String(targetTitle).split(/\s+/)) {
                if (part.length >= 3) addKey(part);
            }
        }
        if (typeof sourceText === "string" && sourceText.trim() !== "") {
            const words = sourceText.slice(-1200).match(/[a-zA-Z]{3,20}/g) || [];
            for (let i = words.length - 1; i >= 0 && keySet.size < 14; i--) {
                addKey(words[i]);
            }
        }
        for (const common of ["the", "a", "an", "you", "and", "to", "of", "it", "is", "was", "in", "on", "aidungeon"]) {
            keySet.add(common);
        }
        return Array.from(keySet).join(",");
    }
    function deactivateInnerEntityThoughtCard() {
        try {
            if (!Array.isArray(storyCards)) return;
            for (const card of storyCards) {
                if (!card || (
                    card.title !== "Inner Entity Task — do not edit"
                    && card.title !== "\uD83E\uDDE0 Inner Entity Task — do not edit"
                    && card.title !== "\uD83E\uDDE0 Inner Self Task — do not edit"
                )) continue;
                card.keys = "";
                card.entry = "";
            }
        } catch (_) {}
    }
    function isOCTaskCard(c) {
        if (!c || typeof c !== "object") return false;
        return c.title === AC_OC_CARD_TITLE
            || c.title === "\uD83D\uDDC2\uFE0F Auto-Cards Task — do not edit"
            || c.title === "\uD83D\uDDC2\uFE0F Entity Cards Task — do not edit";
    }
    function dedupeOCTaskCards() {
        if (!Array.isArray(storyCards)) return null;
        let keep = null;
        for (let i = storyCards.length - 1; i >= 0; i--) {
            if (isOCTaskCard(storyCards[i])) {
                if (!keep) {
                    keep = storyCards[i];
                } else {
                    removeStoryCard(i);
                }
            }
        }
        return keep;
    }
    function markOCTaskCardActiveNonOC(targetTitle) {
        try {
            if (!Array.isArray(storyCards)) return;
            let card = dedupeOCTaskCards();
            if (!card) {
                addStoryCard("%@%");
                const idx = storyCards.findIndex(c => c && (c.title === "%@%" || c.keys === "%@%"));
                if (idx !== -1) {
                    card = storyCards[idx];
                    const targetIdx = Math.min(newCardIndex(), storyCards.length - 1);
                    if (idx !== targetIdx && targetIdx >= 0) {
                        storyCards.splice(idx, 1);
                        storyCards.splice(targetIdx, 0, card);
                    }
                }
            }
            if (!card || typeof card !== "object") return;
            card.type = SYS_TASK_TYPE;
            card.title = AC_OC_CARD_TITLE;
            card.keys = "";
            card.entry = "";
            card.description = "[AC_EVENT_ACTIVE] Generating card for \"" + String(targetTitle || "") + "\" via standard context.";
        } catch (_) {}
    }
    function writeOCTaskCard(body, targetTitle, sourceText) {
        try {
            if (!Array.isArray(storyCards)) return;
            const cleanBody = String(body || "").trim();
            if (cleanBody === "") {
                deactivateOCTaskCard();
                return;
            }
            const keys = buildOCTaskKeys(targetTitle, sourceText);
            let card = dedupeOCTaskCards();
            if (!card) {
                addStoryCard("%@%");
                const idx = storyCards.findIndex(c => c && (c.title === "%@%" || c.keys === "%@%"));
                if (idx !== -1) {
                    card = storyCards[idx];
                    const targetIdx = Math.min(newCardIndex(), storyCards.length - 1);
                    if (idx !== targetIdx && targetIdx >= 0) {
                        storyCards.splice(idx, 1);
                        storyCards.splice(targetIdx, 0, card);
                    }
                }
            }
            if (!card || typeof card !== "object") return;
            card.type = SYS_TASK_TYPE;
            card.title = AC_OC_CARD_TITLE;
            card.keys = keys;
            card.entry = cleanBody;
            card.description = "[Auto-Cards Optimize Context Task] [AC_EVENT_ACTIVE] Active for \"" + String(targetTitle || "") + "\" (" + card.entry.length + " chars).\n"
                + "Automatically populated during card generation/compression while AI Dungeon's Optimize Context setting is enabled, and cleared immediately once finished.";
            for (const pinProp of ["pinned", "isPinned", "pin", "sticky", "alwaysOn", "alwaysActive"]) {
                if (storyCards.some(c => c && (typeof c[pinProp] === "boolean"))) {
                    try { card[pinProp] = true; } catch (_) {}
                    break;
                }
            }
        } catch (_) {}
    }
    function readCurrentLoopNumber() {
        try {
            if (typeof state === "object" && state && state.TimeLoop && Number.isFinite(state.TimeLoop.loop)) {
                return state.TimeLoop.loop;
            }
            if (Array.isArray(storyCards)) {
                const loopCard = storyCards.find(c => c && /^current loop$/i.test(String(c.title || "").trim()));
                if (loopCard) {
                    const m = String(loopCard.entry || loopCard.value || "").match(/Loop\s*#:\s*(\d+)/i);
                    if (m) return parseInt(m[1], 10);
                }
            }
        } catch (_) {}
        return 0;
    }
    function rewindAutoCardsForLoop(prevLoop, newLoop) {
        let removed = 0;
        try {
            const loopCards = (AC && AC.database && AC.database.titles && AC.database.titles.loopCards) || {};
            for (const titleKey of Object.keys(loopCards)) {
                if (loopCards[titleKey] >= prevLoop && prevLoop > 0) {
                    const idx = Array.isArray(storyCards)
                        ? storyCards.findIndex(c => c && String(c.title || "").trim().toLowerCase() === titleKey && c.type !== SYS_CONFIG_TYPE && c.type !== SYS_TASK_TYPE && !isProtectedInteropCard(c))
                        : -1;
                    if (idx !== -1) {
                        removeStoryCard(idx);
                        removed++;
                    }
                    delete loopCards[titleKey];
                    if (AC.database.memories && AC.database.memories.associations && titleKey in AC.database.memories.associations) {
                        delete AC.database.memories.associations[titleKey];
                    }
                }
            }
            if (AC && AC.generation) {
                AC.generation.workpiece = O.s({});
                AC.generation.pending = [];
                AC.generation.completed = 0;
            }
            deactivateOCTaskCard();
        } catch (_) {}
        return removed;
    }
    function deactivateOCTaskCard() {
        try {
            if (!Array.isArray(storyCards)) return;
            const card = dedupeOCTaskCards();
            if (!card) return;
            const needsClean = card.keys !== "" || card.entry !== "" || card.type !== SYS_TASK_TYPE || card.title !== AC_OC_CARD_TITLE || (typeof card.description === "string" && card.description.includes("[AC_EVENT_ACTIVE]"));
            if (!needsClean) return;
            card.type = SYS_TASK_TYPE;
            card.title = AC_OC_CARD_TITLE;
            card.keys = "";
            card.entry = "";
            card.description = "Inactive. Only used temporarily during card generation while AI Dungeon's Optimize Context setting is enabled. Safe to delete.";
        } catch (_) {}
    }
    function formatOCTaskPrompt(rawTaskPrompt) {
        const prompt = String(rawTaskPrompt || "")
            .replace(/^\s*-{3,}\s*/, "")
            .trim();
        if (prompt === "") return "";
        const STAMP = "// Auto-Cards OC\n";
        const OVERRIDE_FOOTER = "\n\n# IMPORTANT: Pause story narration and dialogue for this turn only. Output ONLY the requested response.";
        const sysCloseIdx = prompt.toUpperCase().lastIndexOf("</SYSTEM>");
        if (sysCloseIdx !== -1) {
            const insideSys = prompt.slice(0, sysCloseIdx).trimEnd();
            const afterSys = prompt.slice(sysCloseIdx + "</SYSTEM>".length).trim();
            const tailSection = afterSys
                ? "\n\n" + (/^(?:continue|write|summarize|complete|#)/i.test(afterSys)
                    ? afterSys
                    : "# Complete or continue this entry (output ONLY the remaining YAML fields and closing sentinel; do not repeat lines already written below):\n" + afterSys)
                : "";
            return STAMP + insideSys + tailSection + OVERRIDE_FOOTER + "\n</SYSTEM>";
        }
        return STAMP + "<SYSTEM>\n" + prompt + OVERRIDE_FOOTER + "\n</SYSTEM>";
    }
    function isSystemBanned(lowerTitle) {
        if (systemBans.size === 0) {
            const controlVariants = getControlVariants();
            const dataVariants = getDataVariants();
            const sys = lowArr([
                controlVariants.enable.title.replace("\n", ""),
                controlVariants.enable.keys,
                stripStatusBadge(controlVariants.configure.title),
                controlVariants.configure.keys,
                stripStatusBadge(controlVariants.configureEC.title),
                controlVariants.configureEC.keys,
                dataVariants.debug.title,
                dataVariants.debug.keys,
                dataVariants.critical.title,
                dataVariants.critical.keys,
                AC_OC_CARD_TITLE,
                "auto-cards",
                "entity cards",
                "inner entity",
                "inner self",
                "system modules",
                "auto-cards task",
                "auto-cards task — do not edit",
                "entity cards task",
                "inner entity task",
                "inner entity task — do not edit",
                "inner self task",
                "configure inner entity",
                "configure inner self",
                "configure entity cards",
                "configure auto-cards",
                "configure system modules",
                "inner",
                "self",
                "entity",
                "agent",
                "\uD83D\uDDC2\uFE0F auto-cards task — do not edit",
                "\uD83D\uDDC2\uFE0F entity cards task — do not edit",
                "\uD83E\uDDE0 inner entity task — do not edit",
                "\uD83E\uDDE0 inner self task — do not edit",
                ...Object.values(Words.reserved)
            ]);
            for (let i = 0; i < sys.length; i++) {
                systemBans.add(sys[i]);
            }
        }
        const strippedLower = stripStatusBadge(lowerTitle).toLowerCase();
        return systemBans.has(lowerTitle) || systemBans.has(strippedLower);
    }
    function isUsedOrBanned(title, isManual = false) {
        function isUsed(lowerTitle) {
            if (used.size === 0) {
                const usedTitles = Internal.getUsedTitles();
                for (let i = 0; i < usedTitles.length; i++) {
                    used.add(usedTitles[i].toLowerCase());
                }
                if (used.size === 0) {
                    // Add a placeholder so compute isn't wasted on additional checks during this hook
                    used.add("%@%");
                }
            }
            return used.has(lowerTitle) || (isManual && used.has(lowerTitle.replace(/_/g, " ")));
        }
        if (isManual) {
            return checkPlurals(title, t => (isUsed(t) || isSystemBanned(t)), true);
        }
        if ((AC.config.playerCardMode || "readonly") !== "full" && isProtectedPlayerTitle(title)) {
            return true;
        }
        const peNames = (AC.config.skipPlotEssentialsEntities !== false) ? getPlotEssentialsDefinedNames() : null;
        return checkPlurals(title, t => (isUsed(t) || isBanned(t) || (peNames !== null && peNames.has(t))));
    }
    function isBanned(lowerTitle, getUsedIsExternal) {
        if (isSystemBanned(lowerTitle)) {
            return true;
        }
        if (bans.size === 0) {
            // In order to save space, implicit bans aren't listed within the UI
            const bansToAdd = [...lowArr([
                ...Internal.getBannedTitles()
            ]), ...(function() {
                if ((shouldProceed() || getUsedIsExternal) && (AC.config.filterCommonEntities !== false)) {
                    // These proper nouns are way too common to waste card generations on; they already exist within the AI training data so this would be pointless
                    return [...Words.entities, ...Words.undesirables.map(undesirable => see(undesirable))];
                } else {
                    return [];
                }
            })()];
            for (let i = 0; i < bansToAdd.length; i++) {
                bans.add(bansToAdd[i]);
            }
        }
        return bans.has(lowerTitle);
    }
    function getCardRejectionReason(rawTitle, isManual = true) {
        const rawStr = (rawTitle ?? "").toString().trim();
        if (rawStr.length === 0) {
            return "Title is empty";
        }
        const effectiveManual = isManual && (AC?.config?.manualBypassTitleFilters !== false);
        const commentSpec = effectiveManual
            ? splitTitleComment(rawStr)
            : { baseTitle: rawStr };
        if (effectiveManual && commentSpec.baseTitle === "") {
            return "Title is empty or comment-only";
        }
        const keySpec = effectiveManual
            ? extractKeyFocusSpec(commentSpec.baseTitle)
            : { cleanTitle: commentSpec.baseTitle };
        const titleStr = (keySpec.cleanTitle || "").trim();
        if (!titleStr) {
            return "Title is empty";
        }
        if (effectiveManual && !/[\p{L}\p{N}]/u.test(titleStr)) {
            return `"${titleStr}" contains no valid letters or digits`;
        }
        if (!effectiveManual && titleStr.length < 3) {
            return `"${titleStr}" is too short (minimum 3 characters)`;
        }

        const lowerCandidate = titleStr.toLowerCase();
        const cleanCandidate = lowerCandidate.replace(/["\.\?!;\(\):\[\]—{}]/g, " ").trim().replace(/\s+/g, " ");

        // 1. Actively generating workpiece
        const wp = AC?.generation?.workpiece;
        if (wp && typeof wp === "object" && wp.title) {
            const wpTitle = String(wp.title).trim();
            if (wpTitle.toLowerCase() === lowerCandidate || formatTitle(wpTitle, true).newTitle.toLowerCase() === lowerCandidate) {
                return `Card generation for "${wpTitle}" is already in progress`;
            }
        }

        // 2. Queued in pending generations
        const pending = AC?.generation?.pending;
        if (Array.isArray(pending)) {
            const foundPending = pending.find(p => p && p.title && (
                String(p.title).trim().toLowerCase() === lowerCandidate ||
                formatTitle(String(p.title).trim(), true).newTitle.toLowerCase() === lowerCandidate
            ));
            if (foundPending) {
                return `"${foundPending.title}" is already queued in pending generation`;
            }
        }

        // 3. Existing Story Cards check
        const cards = (typeof storyCards !== "undefined" && Array.isArray(storyCards))
            ? storyCards
            : (typeof root !== "undefined" && Array.isArray(root.storyCards) ? root.storyCards : []);

        const rejectionInterop = collectECInterop({
            phase: "scan",
            turn: (typeof info !== "undefined" && Number.isInteger(info?.actionCount)) ? info.actionCount : -1,
            storyCards: cards,
            cscp: (typeof globalThis !== "undefined" ? globalThis.AID_CSCP : null)
        });
        // 3a. Direct Story Card title match
        for (const c of cards) {
            if (!c || typeof c.title !== "string" || !c.title.trim()) continue;
            if (c.type === SYS_CONFIG_TYPE || c.type === SYS_TASK_TYPE || isProtectedInteropCard(c, rejectionInterop)) continue;
            const cTitle = c.title.trim();
            const lowerCTitle = cTitle.toLowerCase();
            if (lowerCTitle === lowerCandidate || lowerCTitle === cleanCandidate) {
                return `Story Card "${cTitle}" already exists`;
            }
            if (checkPlurals(lowerCandidate, t => t === lowerCTitle, effectiveManual)) {
                return `Matches existing Story Card "${cTitle}"`;
            }
        }

        // 3b. Embedded Auto-Card title {title: ...} in entry or description
        for (const c of cards) {
            if (!c) continue;
            if (c.type === SYS_CONFIG_TYPE || c.type === SYS_TASK_TYPE || isProtectedInteropCard(c, rejectionInterop)) continue;
            const entryText = typeof c.entry === "string" ? c.entry : "";
            const descText = typeof c.description === "string" ? c.description : "";
            const match = entryText.match(/{\s*title:\s*([^}]+)}/i) || descText.match(/{\s*title:\s*([^}]+)}/i);
            if (match && match[1]) {
                const embeddedTitle = match[1].trim();
                const lowerEmbedded = embeddedTitle.toLowerCase();
                if (lowerEmbedded === lowerCandidate || checkPlurals(lowerCandidate, t => t === lowerEmbedded, effectiveManual)) {
                    return `Already exists in Story Card "${c.title || embeddedTitle}"`;
                }
            }
        }

        // 3c. Story Card trigger keys match
        for (const c of cards) {
            if (!c || typeof c.keys !== "string" || !c.keys.trim()) continue;
            if (c.type === SYS_CONFIG_TYPE || c.type === SYS_TASK_TYPE || isProtectedInteropCard(c, rejectionInterop)) continue;
            const keysList = c.keys.split(",").map(k => k.trim()).filter(Boolean);
            for (const key of keysList) {
                const cleanKey = key.replace(/["\.\?!;\(\):\[\]—{}]/g, " ").trim().replace(/\s+/g, " ").toLowerCase();
                if (cleanKey === lowerCandidate || cleanKey === cleanCandidate) {
                    return `"${titleStr}" is already used as a trigger key in Story Card "${c.title || "Untitled"}"`;
                }
                if (checkPlurals(lowerCandidate, t => t === cleanKey, effectiveManual)) {
                    return `"${titleStr}" matches trigger key "${key}" in Story Card "${c.title || "Untitled"}"`;
                }
            }
        }

        // 3d. Fallback for used set
        if (used && used.size > 0) {
            if (used.has(lowerCandidate) || checkPlurals(lowerCandidate, t => used.has(t), effectiveManual)) {
                return `"${titleStr}" is already claimed by an existing Story Card`;
            }
        }

        // 4. System reserved keywords
        if (isSystemBanned(lowerCandidate)) {
            return `"${titleStr}" is a reserved system keyword`;
        }

        // 5. Banned titles list
        if (isBanned(lowerCandidate)) {
            return `"${titleStr}" is in the banned titles list`;
        }

        // 6. Formatting / word boundary check
        const formatted = effectiveManual ? normalizeManualTitle(titleStr) : formatTitle(titleStr, false);
        if (!formatted || !formatted.newTitle) {
            return `"${titleStr}" contains no valid entity characters or words`;
        }

        // Fallback
        return `"${titleStr}" is invalid or unavailable`;
    }
    function isNamed(title, returnSurname) {
        const peerage = new Set(Words.peerage);
        const minorWords = new Set(Words.minor);
        if ((forenames.size === 0) || (surnames.size === 0)) {
            const usedTitles = Internal.getUsedTitles();
            for (let i = 0; i < usedTitles.length; i++) {
                const usedTitleWords = divideTitle(usedTitles[i]);
                if (
                    (usedTitleWords.length === 2)
                    && (2 < usedTitleWords[0].length)
                    && (2 < usedTitleWords[1].length)
                ) {
                    forenames.add(usedTitleWords[0]);
                    surnames.add(usedTitleWords[1]);
                } else if (
                    (usedTitleWords.length === 1)
                    && (2 < usedTitleWords[0].length)
                ) {
                    forenames.add(usedTitleWords[0]);
                }
            }
            if (forenames.size === 0) {
                forenames.add("%@%");
            }
            if (surnames.size === 0) {
                surnames.add("%@%");
            }
        }
        const titleWords = divideTitle(title);
        if (
            returnSurname
            && (titleWords.length === 2)
            && (3 < titleWords[0].length)
            && (3 < titleWords[1].length)
            && forenames.has(titleWords[0])
            && surnames.has(titleWords[1])
        ) {
            return (title
                .split(" ")
                .find(casedTitleWord => (casedTitleWord.toLowerCase() === titleWords[1]))
            );
        } else if (
            (titleWords.length === 2)
            && (2 < titleWords[0].length)
            && (2 < titleWords[1].length)
            && forenames.has(titleWords[0])
        ) {         
            return true;
        } else if (
            (titleWords.length === 1)
            && (2 < titleWords[0].length)
            && (forenames.has(titleWords[0]) || surnames.has(titleWords[0]))
        ) {
            return true;
        }
        function divideTitle(undividedTitle) {
            const titleWords = undividedTitle.toLowerCase().split(" ");
            if (titleWords.some(word => minorWords.has(word))) {
                return [];
            } else {
                return titleWords.filter(word => !peerage.has(word));
            }
        }
        return false;
    }
    function shouldProceed() {
        return (AC.config.doAC && !AC.signal.emergencyHalt && (AC.chronometer.postpone < 1));
    }
    function isDoSayStory(type) {
        return (isDoSay(type) || (type === "story"));
    }
    function isDoSay(type) {
        return ((type === "do") || (type === "say"));
    }
    function permitOutput() {
        return ((AC.config.deleteAllAutoCards === null) && (AC.signal.outputReplacement === ""));
    }
    function isAwaitingGeneration() {
        return (0 < AC.generation.pending.length);
    }
    function isPendingGeneration() {
        return notEmptyObj(AC.generation.workpiece);
    }
    function isPendingCompression() {
        return (AC.compression.titleKey !== "");
    }
    function notEmptyObj(obj) {
        return (obj && (0 < Object.keys(obj).length));
    }
    function clearTransientTitles() {
        AC.database.titles.used = [];
        [used, forenames, surnames].forEach(nameset => nameset.clear());
        peNamesSet = null;
        return;
    }
    function banTitle(title, isFinalAssignment) {
        title = limitString(title.replace(/\s+/g, " ").trim(), 100);
        const lowerTitle = title.toLowerCase();
        if (bans.size !== 0) {
            bans.add(lowerTitle);
        }
        if (!lowArr(Internal.getBannedTitles()).includes(lowerTitle)) {
            AC.database.titles.banned.unshift(title);
            if (isFinalAssignment) {
                return;
            }
            AC.database.titles.pendingBans.unshift([title, 3]);
            const index = AC.database.titles.pendingUnbans.findIndex(pair => (pair[0].toLowerCase() === lowerTitle));
            if (index !== -1) {
                AC.database.titles.pendingUnbans.splice(index, 1);
            }
        }
        return;
    }
    function unbanTitle(title) {
        title = title.replace(/\s+/g, " ").trim();
        const lowerTitle = title.toLowerCase();
        if (used.size !== 0) {
            bans.delete(lowerTitle);
        }
        let index = lowArr(Internal.getBannedTitles()).indexOf(lowerTitle);
        if (index !== -1) {
            AC.database.titles.banned.splice(index, 1);
            AC.database.titles.pendingUnbans.unshift([title, 3]);
            index = AC.database.titles.pendingBans.findIndex(pair => (pair[0].toLowerCase() === lowerTitle));
            if (index !== -1) {
                AC.database.titles.pendingBans.splice(index, 1);
            }
        }
        return;
    }
    function lowArr(arr) {
        return arr.map(str => str.toLowerCase());
    }
    function getControlVariants() {
        const acOn = Boolean(typeof AC === "object" && AC?.config?.doAC);
        const ecOn = Boolean(acOn && AC?.config?.operatingMode === "entity");
        return O.f({
            configure: O.f({
                type: SYS_CONFIG_TYPE,
                title: acOn ? "Auto-Cards [ON]" : "Auto-Cards [OFF]",
                keys: "Edit the entry above to adjust your story card automation settings",
            }),
            configureEC: O.f({
                type: SYS_CONFIG_TYPE,
                title: ecOn ? "Entity Cards [ON]" : "Entity Cards [OFF]",
                keys: "Edit the entry above to adjust your Entity Cards settings and templates",
            }),
            enable: O.f({
                type: SYS_CONFIG_TYPE,
                title: "Edit to enable \nAuto-Cards",
                keys: "Edit the entry above to enable story card automation",
            }),
        });
    }
    function getDataVariants() {
        return O.f({
            debug: O.f({
                type: SYS_TASK_TYPE,
                title: "Debug Data",
                keys: "You may view the debug state in the notes section below",
            }),
            critical: O.f({
                type: SYS_TASK_TYPE,
                title: "Critical Data",
                keys: "Never modify or delete this story card",
            }),
        });
    }
    // Prepare to export the codomain
    let codomain = CODOMAIN.read();
    if (HOOK === "context") {
        const ecStdio = globalThis.AIDStdio;
        if (ecStdio && typeof ecStdio.flushModuleContext === "function") {
            const ctxEnv = { state: typeof state === "object" ? state : null, info: typeof info === "object" ? info : null, storyCards: Array.isArray(storyCards) ? storyCards : [], cscp };
            if (Array.isArray(codomain)) {
                const [nextTxt] = ecStdio.flushModuleContext("entity-cards", codomain[0], codomain[1], ctxEnv);
                codomain = [nextTxt, codomain[1]];
            } else {
                const [nextTxt] = ecStdio.flushModuleContext("entity-cards", codomain, STOP, ctxEnv);
                codomain = nextTxt;
            }
        } else {
            const ecFdCtxTurn = (typeof info !== "undefined" && Number.isInteger(info?.actionCount)) ? info.actionCount : -1;
            if (typeof state === "object" && state?._aid_fd && state._aid_fd.turn === ecFdCtxTurn && !state._aid_fd.flushed?.context && Array.isArray(state._aid_fd.llmQueue) && state._aid_fd.llmQueue.length > 0) {
                state._aid_fd.flushed.context = true;
                const injected = `\n<SYSTEM>\n[Command Output]\n${state._aid_fd.llmQueue.join("\n")}\n</SYSTEM>\n`;
                if (Array.isArray(codomain)) {
                    codomain = [`${String(codomain[0] || "")}${injected}`, codomain[1]];
                } else {
                    codomain = `${String(codomain || "")}${injected}`;
                }
            }
        }
    }
    const [stopPackaged, lastCall] = (function() {
        switch(HOOK) {
        case "context": {
            const haltStatus = [];
            if (Array.isArray(codomain)) {
                O.f(codomain);
                haltStatus.push(true, codomain[1]);
            } else {
                haltStatus.push(false, STOP);
            }
            if (haltStatus[1] === true) {
                // AutoCards will return [text, (stop === true)] onContext
                // The onOutput lifecycle hook will not be executed during this turn
                concludeEmergency();
            }
            return haltStatus; }
        case "output": {
            return [null, true]; }
        default: {
            return [null, null]; }
        }
    })();
    // Repackage AC to propagate its state forward in time
    {
        const memoryOverflow = (38000 < (JSON.stringify(state).length + JSON.stringify(AC).length));
        if (memoryOverflow) {
            // Memory overflow is imminent
            const dataVariants = getDataVariants();
            if (lastCall) {
                unbanTitle(dataVariants.debug.title);
                banTitle(dataVariants.critical.title);
            }
            setData(dataVariants.critical, dataVariants.debug);
            if (state.AutoCards) {
                // Decouple state for safety
                delete state.AutoCards;
            }
        } else {
            if (lastCall) {
                const dataVariants = getDataVariants();
                unbanTitle(dataVariants.critical.title);
                if (AC.config.showDebugData) {
                    // Update the debug data card
                    banTitle(dataVariants.debug.title);
                    setData(dataVariants.debug, dataVariants.critical);
                } else {
                    // There should be no data card
                    unbanTitle(dataVariants.debug.title);
                    if (data === null) {
                        data = getSingletonCard(false, O.f({...dataVariants.debug}), O.f({...dataVariants.critical}));
                    }
                    eraseCard(data);
                    data = null;
                }
            } else if (AC.config.showDebugData && (HOOK === undefined)) {
                const dataVariants = getDataVariants();
                setData(dataVariants.debug, dataVariants.critical);
            }
            // Save a backup image to state
            state.AutoCards = AC;
        }
        function setData(primaryVariant, secondaryVariant) {
            const dataCardTemplate = O.f({
                type: SYS_TASK_TYPE,
                title: primaryVariant.title,
                keys: primaryVariant.keys,
                entry: (function() {
                    const mutualEntry = (
                        "If you encounter an Auto-Cards bug or otherwise wish to help me improve this script by sharing your configs and game data, please send me the notes text found below. You may ping me @LewdLeah through the official AI Dungeon Discord server. Please ensure the content you share is appropriate for the server, otherwise DM me instead. 😌"
                    );
                    if (memoryOverflow) {
                        return (
                            "Seeing this means Auto-Cards detected an imminent memory overflow event. But fear not! As an emergency fallback, the full state of Auto-Cards' data has been serialized and written to the notes section below. This text will be deserialized during each lifecycle hook, therefore it's absolutely imperative that you avoid editing this story card!"
                        ) + (function() {
                            if (AC.config.showDebugData) {
                                return "\n\n" + mutualEntry;
                            } else {
                                return "";
                            }
                        })();
                    } else {
                        return (
                            "This story card displays the full serialized state of Auto-Cards. To remove this card, simply set the \"log debug data\" setting to false within your \"Auto-Cards\" SysConfig card. "
                        ) + mutualEntry;
                    }
                })(),
                description: JSON.stringify(AC)
            });
            if (data === null) {
                data = getSingletonCard(true, dataCardTemplate, O.f({...secondaryVariant}));
            }
            for (const propertyName of ["type", "title", "keys", "entry", "description"]) {
                if (data[propertyName] !== dataCardTemplate[propertyName]) {
                    data[propertyName] = dataCardTemplate[propertyName];
                }
            }
            const index = storyCards.indexOf(data);
            if ((index !== -1) && (index !== (storyCards.length - 1))) {
                // Ensure the data card is always at the bottom of the story cards list
                storyCards.splice(index, 1);
                storyCards.push(data);
            }
            return;
        }
    }
    // This is the only return point within the parent scope of AutoCards
    if (!cscpActive && (inHook === "context" || inHook === "output" || inHook === "input")) {
        const latestStamp = readCrossSlotStamp();
        writeCrossSlotStamp({
            t: turnKey,
            p: inHook,
            u: slotUid,
            e: "ec",
            c: (latestStamp && latestStamp.t === turnKey && latestStamp.c === 1) ? 1 : 0
        });
    }
    if (inHook === "input" && typeof codomain === "string" && /\/\s*(?:i\s*[es]|a\s*i\s*d)\b/i.test(codomain) && !codomain.includes(EC_INPUT_HANDSHAKE)) {
        return codomain + EC_INPUT_HANDSHAKE;
    }
    if (stopPackaged === false) {
        return [codomain, STOP];
    } else {
        return codomain;
    }
}
{
    if (globalThis._AID_STANDALONE_EC === true || (typeof globalThis._AID_ACTIVE_CARD_ENGINE_INSTANCE === "function")) {
        // Another Entity-Cards / card engine slot already loaded upstream!
        globalThis._AID_DOUBLE_ENGINE_DETECTED = true;
        if (typeof state !== "undefined") state._aid_double_engine_detected = true;
        AutoCards._isBypassed = true;
        AutoCards._bypassReason = "Standalone Entity-Cards bypassed: Another card engine instance is already active in an upstream slot.";
        try { (typeof log === "function" ? log : console.log)(`   [AID WARNING]: Double Engine Detected! ${AutoCards._bypassReason}`); } catch (_) {}
    } else {
        // Note: Do NOT evaluate CSCP capability yielding during 'init' (sharedLibrary evaluation),
        // because CSCP only resets owners at the start of an active lifecycle hook ('input', 'context', 'output').
        globalThis._AID_STANDALONE_EC = true;
        globalThis._AID_ACTIVE_CARD_ENGINE_INSTANCE = AutoCards;
        globalThis._AID_DOUBLE_ENGINE_DETECTED = false;
        if (typeof state !== "undefined") delete state._aid_double_engine_detected;
        AutoCards(null);
    }

    if (AutoCards._isBypassed) {
        // Ensure globalThis.AutoCards continues pointing to the upstream active engine
        if (typeof globalThis._AID_ACTIVE_CARD_ENGINE_INSTANCE === "function") {
            try { globalThis.AutoCards = globalThis._AID_ACTIVE_CARD_ENGINE_INSTANCE; } catch (_) {}
            try { globalThis.EntityCards = globalThis._AID_ACTIVE_CARD_ENGINE_INSTANCE; } catch (_) {}
        }
    } else {
        try { globalThis.AutoCards = AutoCards; } catch (_) {}
        try { globalThis.EntityCards = AutoCards; } catch (_) {}
    }
    try {
        const _ecm = {
            name: "EntityCards",
            version: typeof EC_BUILD_VERSION === "string" ? EC_BUILD_VERSION : "3.0.0",
            gitHash: typeof EC_BUILD_GIT_HASH === "string" ? EC_BUILD_GIT_HASH : "dev",
            buildTime: typeof EC_BUILD_TIMESTAMP === "string" ? EC_BUILD_TIMESTAMP : "dev",
            author: "Randy Viosca (@Random_Variable) & LewdLeah",
            prefix: "/ec",
            aliases: ["/ac"],
            configCards: ["Auto-Cards", "Entity Cards"],
            description: "Autonomous story cards and named entity recognition for characters & lore",
            helpSummary: "Autonomous story cards and lore generation (/ec <title>, /ec --scan, /ec --next)",
            help: () => {
                const defaultHelp = "Entity Cards Commands:\n  /ec <Title> [-<type>]       Generate card with optional entity type\n  /ec <Title> / {Details}     Generate card with custom guidance\n  /ec -s, --scan              Inspect ranked detected entity candidates (--check)\n  /ec -n, --next [-<type>]    Generate card for the #1 ranked candidate now\n  /ec --manual | --auto       Set card creation trigger (or --trigger <auto|manual>)\n  /ec -r, --redo <Title>      Regenerate an existing card\n  /ec -R, --redo-all          Regenerate all automatic story cards\n  /ec -a, --abort, cancel     Terminate active card generation\n  /ec -m, --mode <mode>       Switch mode: entity | classic\n  /ec -P, --preset <name>     Switch schema: standard | lite | authoring | custom\n  /ec -i, --info              Display system, script & memory diagnostics\n  /ec -v, --version           Show script build version & git hash\n  /ec -h, --help              Show command help";
                try {
                    const dict = typeof globalThis !== "undefined" ? globalThis.AIDDict : null;
                    if (dict && typeof dict.getMap === "function") {
                        const sc = (typeof storyCards !== "undefined" && Array.isArray(storyCards)) ? storyCards : [];
                        const map = dict.getMap("ec.ui", { storyCards: sc, lowercase: false });
                        if (map && typeof map.help === "string" && map.help) return map.help;
                    }
                } catch (_) {}
                return defaultHelp;
            },
            diag: () => `EntityCards Ver.${typeof EC_BUILD_VERSION === "string" ? EC_BUILD_VERSION : "3.2.0"} (${typeof EC_BUILD_GIT_HASH === "string" ? EC_BUILD_GIT_HASH : "dev"})`
        };
        (globalThis.AID_MODULES ??= {})["entity-cards"] = _ecm;
        if (typeof state !== "undefined") {
            (state._aid_modules ??= {})["entity-cards"] = {
                name: _ecm.name,
                version: _ecm.version,
                gitHash: _ecm.gitHash,
                buildTime: _ecm.buildTime,
                author: _ecm.author,
                prefix: _ecm.prefix,
                aliases: _ecm.aliases,
                configCards: _ecm.configCards,
                description: _ecm.description,
                helpSummary: _ecm.helpSummary,
                help: "Entity Cards Commands:\n  /ec <Title> [-<type>]       Generate card with optional entity type\n  /ec <Title> / {Details}     Generate card with custom guidance\n  /ec -s, --scan              Inspect ranked detected entity candidates (--check)\n  /ec -n, --next [-<type>]    Generate card for the #1 ranked candidate now\n  /ec --manual | --auto       Set card creation trigger (or --trigger <auto|manual>)\n  /ec -r, --redo <Title>      Regenerate an existing card\n  /ec -R, --redo-all          Regenerate all automatic story cards\n  /ec -a, --abort, cancel     Terminate active card generation\n  /ec -m, --mode <mode>       Switch mode: entity | classic\n  /ec -P, --preset <name>     Switch schema: standard | lite | authoring | custom\n  /ec -i, --info              Display system, script & memory diagnostics\n  /ec -v, --version           Show script build version & git hash\n  /ec -h, --help              Show command help",
                diag: `EntityCards Ver.${typeof EC_BUILD_VERSION === "string" ? EC_BUILD_VERSION : "3.2.0"} (${typeof EC_BUILD_GIT_HASH === "string" ? EC_BUILD_GIT_HASH : "dev"})`
            };
        }
        if (typeof globalThis.AID?.register === "function") globalThis.AID.register(_ecm);
    } catch (_) {}
}
// Your other library scripts go here


// ============================================================================
// BUNDLED INTEROP ADAPTERS
// ============================================================================

// Adapter: handover-guard.js
(function () {
"use strict";
/**
 * Story-Card Hand-over / Foreign Syntax Guard for Entity-Cards
 *
 * Keeps Entity-Cards from scanning/creating Story Cards out of peer protocol
 * cards, yields card generation on peer `holdTurn`, and preserves foreign
 * output markers (`(bond = ...)`, `{tag: ...}`, `{none}`, `NEMESIS RECORD`).
 */
const HANDOVER_TITLE_RX = /^\s*Inner Self Hand-over:\s*(.+?)\s*$/i;
const HANDOUT_TITLE_RX = /^\s*Inner Self Hand-out\s*$/i;
const BONDS_CONFIG_RX = /^\s*(?:(?:Inner Self\s*\/\s*)?Bonds\s+(?:Config|Settings|Diagnostics|Task(?:\s*\(do not edit\))?|record\s+data\b.*)|(?:\u2665\s*)?Bond\s*[-:]+\s*.+)$/i;
const NEMESIS_CONFIG_RX = /^\s*(?:Configure\s+Nemesis|\u2694\s*Nemesis\b|\u2699\s*Nemesis\b|Neme\.?sys\b.*|Nemesis\s*(?::\s*.+|Roster|Facts|Settings|Diagnostics|Task.*))\s*$/i;
const STATS_CARD_RX = /^\s*Stats(?:\s*:|\s+(?:Settings|Data|Diagnostics|Task)\b)/i;
const YAPPER_ECOSYSTEM_CARD_RX = /^\s*(?:Mundus|Animus|Domain|Secrets|Deadlines)\s*(?::\s*.+|\s+(?:Settings|Diagnostics|Task.*))|Return\s+by\s+Death|Time\s+Loop|Current\s+Loop\s*$/i;
const DEC20_ECOSYSTEM_CARD_RX = /^\s*(?:Mind:\s*.+|Atlas:\s*.+|Territory:\s*.+|Faction:\s*.+|Loop\s+Settings|(?:Secrets|Deadlines|Time\s+Loop)\s+Bridge|Current\s+Territory|Your\s+Realm|Active\s+(?:Secrets|Deadlines)|Inner\s+Self\s+Settings)\s*$/i;
const SEALED_MARKER_RX = /\[Sealed\]/i;
const CONFIGURE_IS_RX = /^\s*Configure\s+Inner\s+Self\s*$/i;
const LOCA_LOLA_CARD_RX = /^\s*(?:Loca-?LoLa|Localized\s+Languages)\b/i;
const GENERIC_SYS_TITLE_RX = /^\s*(?:Configure\s+.+|.+\s+(?:Settings|Diagnostics|record\s+data)|.+\s+Task(?:\s*[—–-]*\s*\(do not edit\)|\s+—\s+do\s+not\s+edit))\s*$/i;
const FOREIGN_TASK_TITLE_RX = /\bTask(?:\s*[—–-]*\s*\(do not edit\)|\s+—\s+do\s+not\s+edit)\s*$|^(?:Bonds|Neme\.?sys|Stats|Mundus|Animus)\s+Task\b/i;
const FOREIGN_TASK_KEYS_RX = /\{[a-z0-9_-]+:task\}|[a-z0-9_-]+-task\b/i;
const EC_OWN_TASK_RX = /auto-?cards[-\s]*task/i;

const KEEP_GENERIC_TAG_RX = /\{\s*(?:bond|bondscene)\s*:|\(\s*bond\s*=|\{\s*[A-Za-z][A-Za-z' -]{0,30}:\s*(?![\x60"'\u201C\u2018])[^{}\n]*\}|\{\s*none\s*\}/i;
const NEMESIS_BEGIN_RX = /NEMESIS\s+RECORD\s+BEGIN|<<NEMESIS>>/i;
const NEMESIS_END_RX = /NEMESIS\s+RECORD\s+END|<<\/(?:END)?NEMESIS>>|<<ENDNEMESIS>>/i;

function parseHandoverJson(rawDesc) {
    const text = String(rawDesc || "");
    const first = text.indexOf("{");
    const last = text.lastIndexOf("}");
    if (first === -1 || last <= first) return null;
    try {
        const parsed = JSON.parse(text.slice(first, last + 1));
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
        return parsed;
    } catch (_) {
        return null;
    }
}

if (typeof registerECInteropAdapter === "function") {
    registerECInteropAdapter({
        id: "handover-guard",
        collect(ctx = {}) {
            const cards = Array.isArray(ctx.storyCards) ? ctx.storyCards : [];
            const now = Number.isInteger(ctx.turn) ? ctx.turn : -1;
            let yieldTurn = false;

            for (const c of cards) {
                if (!c || typeof c !== "object") continue;
                const title = String(c.title || "");
                const keys = String(c.keys || "");
                if (HANDOVER_TITLE_RX.test(title)) {
                    const o = parseHandoverJson(c.description);
                    if (o && Number.isInteger(o.v) && o.v >= 1 && Number.isInteger(o.holdTurn) && o.holdTurn === now) {
                        yieldTurn = true;
                    }
                    continue;
                }
                const isOwnTask = EC_OWN_TASK_RX.test(title) || EC_OWN_TASK_RX.test(keys);
                const isForeignTask = !isOwnTask && (
                    c.type === "SysTask" ||
                    FOREIGN_TASK_TITLE_RX.test(title) ||
                    FOREIGN_TASK_KEYS_RX.test(keys)
                );
                if (
                    isForeignTask &&
                    String(c.entry || "").trim().length >= 12 &&
                    !String(c.description || "").includes("[continue-standby]")
                ) {
                    yieldTurn = true;
                }
            }

            return {
                yieldTurn,
                protectedCardTitleMatchers: [
                    HANDOVER_TITLE_RX,
                    HANDOUT_TITLE_RX,
                    BONDS_CONFIG_RX,
                    NEMESIS_CONFIG_RX,
                    STATS_CARD_RX,
                    YAPPER_ECOSYSTEM_CARD_RX,
                    DEC20_ECOSYSTEM_CARD_RX,
                    CONFIGURE_IS_RX,
                    LOCA_LOLA_CARD_RX,
                    GENERIC_SYS_TITLE_RX
                ],
                protectedCardMatchers: [
                    c => SEALED_MARKER_RX.test(String(c?.entry || "")) || SEALED_MARKER_RX.test(String(c?.description || ""))
                ],
                foreignKeepLineMatchers: [
                    (line, idx, _lines, st) => {
                        const s = String(line || "");
                        if (NEMESIS_BEGIN_RX.test(s)) {
                            st.nemesisOpenLine = idx;
                        }
                        const inNemesis = Number.isInteger(st.nemesisOpenLine) && st.nemesisOpenLine >= 0;
                        const keep = inNemesis || KEEP_GENERIC_TAG_RX.test(s);
                        if (NEMESIS_END_RX.test(s) || (inNemesis && (idx - st.nemesisOpenLine) >= 40)) {
                            st.nemesisOpenLine = -1;
                        }
                        return keep;
                    }
                ]
            };
        }
    });
}
})();
