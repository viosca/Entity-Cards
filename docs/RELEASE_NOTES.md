# Release Kit — Entity Cards (NER) (`v3.2.0`)

> Scenario ID: [`05_w3s9zrrvt`](https://play.aidungeon.com/scenario/05_w3s9zrrvt)  
> Every field below is placed in a fenced code block for one-click copying.

---

## 1. Scenario Title
```text
Entity Cards (NER)
```

## 2. Scenario Description
```text
Automated Named Entity Recognition (NER), multi-name Person triggers, --convert/-C, -k/-L, Containerization, MBTI character profiles, structured YAML lore, SysConfig/SysTask isolation, manual --scan/--next mode, EC::<OP> toasts, shell FD redirections, and CSCP v1.2 InteropPort (v3.2.0)
```

## 2b. Scenario Markdown Description (Full)
```markdown
# Entity Cards 📇
### Automated Named Entity Recognition (NER) & Structured Lore for AI Dungeon
**An extension of Auto-Cards by LewdLeah ❤️**  
**Created and maintained by Randy Viosca ([@Random_Variable](https://play.aidungeon.com/profile/Random_Variable))**

Entity Cards automatically detects plot-significant people, places, factions, relics, and events in your adventure and summarizes them into structured, token-dense YAML story cards with 4-letter MBTI profiles.

---

### Key Capabilities
* **Named Entity Recognition (NER):** 5 distinct entity types (`Person`, `Location`, `Organization`, `Thing`, `Event`) formatted in token-dense YAML schemas.
* **MBTI Psychological Grounding:** Character cards include 4-letter MBTI profiles (e.g. `INTJ - Architect`, `ENFP - Campaigner`) to pack immense behavioral and dialogue depth into just 4 to 8 tokens.
* **100-Token Slider Calibrated:** Entity schemas are carefully engineered to fit neatly under AI Dungeon's default 100-token response length slider in a single turn (~94 tokens).
* **Multi-Turn Card Continuation:** Automatically prompts for continuation if generation exceeds a single turn, with companion card controls (`cleanPromptOnCardGen`, `progressDisplay`).
* **Generation Abort Controls:** Easily cancel or stop unwanted card generation in progress with `/ec -a`, `/ec --abort`, or `/ec cancel`.
* **Specific Rejection Diagnostics:** Clear, descriptive feedback for duplicate titles, short names, or empty prompts.
* **Model Awareness & Adaptive Presets:** Automatically detects your active AI Dungeon model and adapts schema complexity (`Standard`, `Lite`, `Authoring`, or `Custom`).
* **Instant Type Pruning:** Type `/ec Molly -p` or `/ec Neo-Tokyo -loc` to immediately generate a specific card with ~80% prompt token savings.
* **Cross-Slot Coordination (CSCP):** Fully coordinates with **Inner Entity** and **AID-Modules** in multi-slot setups to prevent duplicate generation and double-engine collisions.
* **100% Backward Compatible:** Supports all legacy `/ac` commands, `AutoCards()` function calls, and toggling to LewdLeah's classic Auto-Cards mode via `/ec -m classic`.

---

### In-Game Commands
* `/ec <Title>` — Generates a story card for a specific name or title.
* `/ec <Title> -<type>` — Generates with an explicit type flag (`-p` person, `-loc` location, `-org` organization, `-item` thing, `-event` event).
* `/ec -a`, `/ec --abort`, `/ec cancel` — Aborts active card generation in progress.
* `/ec -P <preset>` — Switches schema preset (`standard`, `lite`, `authoring`, `custom`).
* `/ec --manual` / `/ec --auto` — Toggles between passive manual candidate scoring and automatic cooldown generation.
* `/ec -s`, `--scan`, `--check` — Lists ranked NER candidates detected in recent turns without generating a card.
* `/ec -n`, `--next` — Immediately generates a card for the top-ranked candidate.
* `/ec -m <mode>` — Switches operating mode (`entity` or `classic`).
* `/ec -i`, `--info`, `--diag` — Displays comprehensive cognitive engine and cache diagnostics.
* `/ec -v`, `--version` — Displays script build version, generation timestamp, and git commit hash.
* `/ec -h`, `--help` — Displays command syntax and flag options.

---

### Recommended Slot Setup (Pure Modular)
* **Solo (Lore & Cards only):** Add **Entity Cards (`v3.2.0`)** by itself — runs 100% standalone with `aid-getopt` `v1.2.1` bundled directly inside.
* **Multi-Script Stack (with Inner Entity or other CSCP scripts):** Place **AID-Modules (`v1.3.1`)** in **Slot 1**, and place **Entity Cards (`v3.2.0`)** and **Inner Entity (Minds `v3.2.1`)** in **Slots 2 & 3** (in either order). **No separate `AID-Getopt` slot is needed.**

---

### Configuration Cards (`SysConfig`)
When your adventure starts, two persistent `SysConfig` story cards are created (`[ON]` / `[OFF]` / `[Disabled]` badges show live status without deleting settings):
1. **"Auto-Cards [OFF|ON]" (Master Card):** Manages enable toggle, cooldowns, trigger mode (`auto`/`manual`), turn delays, memory limits, and operating mode switcher.
2. **"Entity Cards [OFF|ON]" (Companion Card):** Manages entity presets, container sentinels, prompt cleaning, and live editable template blocks.

---

### Documentation & Source Code
* **GitHub Repository:** [github.com/viosca/Entity-Cards](https://github.com/viosca/Entity-Cards)
* **Dynamic Slot Management Guide:** [DYNAMIC_SLOT_MANAGEMENT_GUIDE.md](https://github.com/viosca/Entity-Cards/blob/main/docs/DYNAMIC_SLOT_MANAGEMENT_GUIDE.md)
* **Original Auto-Cards by LewdLeah:** [play.aidungeon.com/scenario/Ddt0Akd-lVtj/auto-cards](https://play.aidungeon.com/scenario/Ddt0Akd-lVtj/auto-cards)
```

---

## 3. AI Dungeon Publish Modal (`updateTier: STANDARD`)

### Update Title
```text
v3.2.0 — Multi-Name Keys, --convert / -C, -k / -L, Containerization, FD 0–4 & CSCP InteropPort
```

### Update Body
```markdown
• Added Person-scoped multi-name trigger generation (`*word` focus, `(*nickname)` inline syntax, `{key: ...}` persistence, honorific preservation), `Name: Role` / `Name # Comment` UI title comments (`titleCommentMarker`), and `${...}` placeholder protection.
• Added `-k` / `--keys` (instant trigger regeneration), `-L` / `--length` (`200–2000` entry cap), `-c` / `--convert` (`-N` / `--notes`, preserving originals), and `-C` / `--convert-all` (`--convert --all`, skipping EC/system/CSCP cards).
• Added `Container` integration & optional `containerizeForeignContext` to wrap foreign Story Card lore cleanly in `onModelContext` under `ECContextHeader`.
• Added shared `AIDStdio` (`FD 0–4`), Multiplayer `playerCardMode` (`readonly` | `memories-only` | `full`), standalone `aid-lsi` extraction, generic CSCP `InteropPort` (`HandoverGuard` + `cscp-interop`), and structured `EC::<OP>` toasts.
```

---

## 4. Discord Announcement (< 2,000 chars)
```markdown
📇 **Entity Cards (NER) v3.2.0 Released**

**What's New:**
• **Multi-Name Keys & Title Syntax:** Person-scoped full-name + focus-word triggers (`*word`, `(*nickname)`, `Name: Role` / `Name # Comment`), honorific preservation, and `{key: ...}` persistence.
• **New Commands (`-k`, `-L`, `-c`, `-C`):** Instant `/ec -k` trigger regen, `-L <200-2000>` length cap, `/ec -c <Title> [-N]` (keeps original), and `/ec -C` (`--convert --all`).
• **`Container` Context Wrapping & `AIDStdio` (`FD 0–4`):** Optional `containerizeForeignContext` for foreign lore + `0>null`, `>toast(actor)`, `>llm`, `>-toast`, `>+action`, `>>card`, `4>card`.
• **Multiplayer `playerCardMode`, `aid-lsi` & CSCP `InteropPort`:** Protects player cards, keeps `Entity Cards` `eval()`-free, and coexists cleanly with `Inner Entity`, `AID-Modules`, `BONDS`, `Neme.sys v2`, `Mundus`, `STATS`, and `Return by Death`.

🔗 **AI Dungeon:** <https://play.aidungeon.com/scenario/05_w3s9zrrvt>
🔗 **GitHub:** <https://github.com/viosca/Entity-Cards>
```

### Follow-Up Note: Optimized Context (OC) Compatibility
```markdown
📇 **Quick Note on Entity Cards & Optimized Context (OC):**
**Entity Cards** has been **Optimized Context / prompt-cache friendly since `v3.0.0`**!
• Card generation prompts run through an isolated `SysTask` card (`type: "SysTask"`) that clears itself when idle, leaving `AI Instructions` and `Plot Essentials` untouched on normal turns so your prefix KV cache stays intact.
• Pair with **Inner Entity (`v3.2.1`)** + **AID-Modules (`v1.3.1`)** for full OC-friendly lore + NPC minds.

🔗 **AI Dungeon:** <https://play.aidungeon.com/scenario/05_w3s9zrrvt>
🔗 **GitHub:** <https://github.com/viosca/Entity-Cards>
```

---

## 5. Reddit Post

### Reddit Title
```text
[Release] Entity Cards (NER) v3.2.0 — Multi-Name Keys, --convert/-C, -k/-L, Containerization, FD 0–4 & Multiplayer Modes
```

### Reddit Body
```markdown
**Entity Cards (NER) v3.2.0** is now live!

### What's New
* **Multi-Name Person Keys & Title Syntax:** Person cards seed the full name first followed by expanded focus-word triggers, supporting `*word` focus markers, `(*nickname)` inline nicknames, `Name: Role` / `Name # Comment` UI title comments, honorific preservation, `{key: ...}` persistence, and `${...}` placeholder protection.
* **Commands `-k`, `-L`, `-c`, & `-C`:** Instant `/ec -k` trigger regeneration, `-L <200-2000>` entry length cap, `/ec -c <Title> [-N]` non-EC conversion (preserving originals), and `/ec -C` (`--convert --all`).
* **`Container` Context Wrapping:** Optional `containerizeForeignContext` wraps unwrapped foreign Story Card lore cleanly under `ECContextHeader` in `onModelContext`.
* **Shared `AIDStdio` (`FD 0–4`) & Multiplayer `playerCardMode`:** Use `0>null`, `>toast(actor)`, `>llm`, `>-toast`, `>+action`, `2>null`, `>>card`, and `4>card`, plus `readonly` / `memories-only` / `full` protection across 6 generation/update boundaries.
* **Standalone `LSIv2` (`aid-lsi`) & CSCP `InteropPort`:** Keeps `Entity Cards` `eval()`-free and coexists cleanly with `Inner Entity`, `AID-Modules`, `BONDS`, `Neme.sys v2`, `Mundus`, `STATS`, and `Return by Death`.

🔗 **GitHub (MIT, unminified):** https://github.com/viosca/Entity-Cards
```
