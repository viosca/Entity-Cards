# Changelog

All notable changes to **Entity-Cards** are documented in this file.

## [3.2.0] — 2026-12-27
### Added
- **Multi-Name Person Triggers & Title Field Syntax:** Added Person-scoped `buildEntityKeys()`, `AC.config.keyFocusMarker` (`*word` and `(*nickname)` inline syntax, `{key: ...}` persistence in `card.description`, honorific preservation in manual titles), and `AC.config.titleCommentMarker` (`["rx::\\s+", "#"]`) so `Name: Role` / `Name # Comment` labels stay intact in `card.title` while `{title: ...}` and `keys` use the base name.
- **Commands `-k`, `-L`, `-c`, & `-C`:** Added `-k`/`--keys` (instant in-place trigger regeneration), `-L`/`--length` (`200–2000` entry cap for create/redo/convert), `-c`/`--convert` with `-N`/`--notes` (preserving the original Story Card intact), and `-C`/`--convert-all` (`--convert --all`, skipping existing EC, system, and CSCP-protected cards).
- **Placeholder & Mode Guards:** Protected `${...}` placeholders in `removeAutoProps()` and `getUsedTitles()`, and skipped `isNamed()` title-chopping in `entity` mode.
- **Shell FD Redirections & `AIDStdio`:** Synced `aid-getopt` (`453fe4d`), migrated to shared `AIDStdio` (`library-aid-stdio.js`), and wired FD redirections (`0>null`, `>toast`, `>llm`, `>-toast`, `>+action`, `2>null`, `>>card`, `4>card`) on `/ec` and `/ac` (`751f369`).
- **Multiplayer Player Card Modes (`AIDMp`):** Added `playerCardMode` (`readonly` | `memories-only` | `full`) across 6 generation/update boundaries plus `PLAYER_META_BRACE_RX` stashing.
- **Standalone `LSIv2` Extraction:** Extracted `LSIv2` from `Entity-Cards` into standalone `aid-lsi` (`library-aid-lsi.js`).
- **Generic CSCP Interop Port & Dec 20 Ecosystem Guards:** Added `InteropPort` (`HandoverGuard` + `cscp-interop`) for `turnHold` and `foreignPatterns` coordination (`38cea7c`) and Dec 20 mind-engine / ecosystem card guards.

## [3.1.0] — 2026-12-13
### Added
- **Structured Toast Protocol (`EC::<OP>`):** Added `aidFormatToast` / `aidEmitToast` helpers using shared `state._aid_toast_turn` and short 4-char tags (`ERR`, `PROG`, `COMP`, `GEN`, `INFO`) for QoL Tool filtering (`bbf7b71`, `d134ad3`).
- **Live Regression Harness:** Migrated unit tests to `aid-testlib/unit` and added `test/live/run.js` (`ea99734`).

### Fixed
- **CLI & Redo Fixes:** Restored Say-mode merged trailing quotes (`0e7e9fd`), supported Do-mode `-you` alias for `/ec -i`, and cloned frozen requests in `redoCard` (`960d2ae`).

## [3.0.0] — 2026-12-02
### Added
- **Entity-Cards v3.0.0 (`fa22138`, `b957a96`):**
  - Persistent **SysConfig** / **SysTask** cards and in-place `[OFF]` ↔ `[ON]` toggling.
  - Manual trigger mode (`--manual`), `/ec --scan`, `/ec --next`, and `--auto`.
  - Bundled **AID-Getopt v1.2.0** (`f155632`) and **CSCP v1.2** turn arbitration.
- **Progress, Abort & Diagnostics:**
  - Added `/ec abort` command, card title in progress prompt, and `progressDisplay` option (`38dfd92`).
  - Provided specific card generation rejection reasons (`2c85975`).
  - Added `cleanPromptOnCardGen` config option and output-hook command delivery (`b478ff5`).
- **Docs & Assets:** Added `AID_DESCRIPTION.md`, `DISCORD_ANNOUNCEMENT.md`, Dynamic Slot Management guide, and hero banner (`580de53`, `bc46668`, `e9f3883`, `0e1ad26`).

### Fixed
- **Multi-VM & State Integrity:** Migrated legacy `state.AutoCards` schema before sealing (`384a231`), suppressed cross-VM thought tasks during card generation and merged multi-turn YAML fields (`78feb21`), announced 100% completion cleanly across retries (`fb6cf7a`), and kept `state._aid_modules` serializable (`5ad17ac`).

## [2.8.0] — 2026-11-19
### Added
- **Double-Engine & CSCP Yielding:** Added cross-slot/cross-VM `storyCards` coordination, mid-adventure self-healing reset, per-turn idempotency, double-engine collision guard, and `state._aid_modules` registration (`1cda3fa`, `44fd735`, `4aa6e6d`, `a80e609`, `f293890`).
