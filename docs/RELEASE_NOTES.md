# Release Kit — Entity Cards (NER) (`v3.1.0`)

> Scenario ID: [`05_w3s9zrrvt`](https://play.aidungeon.com/scenario/05_w3s9zrrvt)  
> Every field below is placed in a fenced code block for one-click copying.

---

## 1. Scenario Title
```text
Entity Cards (NER)
```

## 2. Scenario Description
```text
Automated Named Entity Recognition (NER), MBTI character profiles, structured YAML lore, SysConfig/SysTask isolation, manual --scan/--next mode, EC::<OP> toasts, shell FD redirections, and CSCP v1.2 InteropPort (v3.1.0)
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
* **Solo (Lore & Cards only):** Add **Entity Cards (`v3.1.0`)** by itself — runs 100% standalone with `aid-getopt` `v1.2.1` bundled directly inside.
* **Multi-Script Stack (with Inner Entity or other CSCP scripts):** Place **AID-Modules (`v1.2.1`)** in **Slot 1**, and place **Entity Cards (`v3.1.0`)** and **Inner Entity (Minds `v3.2.0`)** in **Slots 2 & 3** (in either order). **No separate `AID-Getopt` slot is needed.**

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
v3.1.0 — Shell FD Redirections, Generic CSCP InteropPort & EC::<OP> Toasts
```

### Update Body
```markdown
• Added shared `AIDStdio` (`FD 0–4`: `0>null`, `>toast(actor)`, `>llm`, `>-toast`, `>+action`, `2>null`, `>>card`, `4>card`) across all `/ec` and `/ac` commands.
• Added Multiplayer `playerCardMode` (`readonly` | `memories-only` | `full`) across 6 generation/update boundaries plus player metadata brace stashing.
• Extracted `LSIv2` into standalone `aid-lsi` so `Entity Cards` remains `eval()`-free while preserving full in-game Story Card scripting in its own slot.
• Added generic CSCP `InteropPort` (`HandoverGuard` + `cscp-interop`) with Dec 20 ecosystem guards (`Neme.sys v2`, `Mundus`, `Stats`, `Return by Death`, `Inner Self v4` / `Animus v2`) and structured `EC::<OP>` toasts.
```

---

## 4. Discord Announcement (< 2,000 chars)
```markdown
📇 **Entity Cards (NER) v3.1.0 Released**

**What's New:**
• **Shared `AIDStdio` (`FD 0–4`):** Route `/ec` and `/ac` commands with `0>null`, `>toast(actor)`, `>llm`, `>-toast`, `>+action`, `2>null`, `>>card`, or `4>card`.
• **Multiplayer `playerCardMode` (`AIDMp`):** Protects player-maintained Story Cards (`readonly` | `memories-only` | `full`) with actor-scoped toasts.
• **Standalone `LSIv2` Extraction:** `LSIv2` moved to its own `aid-lsi` slot (<https://github.com/viosca/aid-lsi>), keeping `Entity Cards` `eval()`-free.
• **Generic CSCP `InteropPort` & Dec 20 Guards:** Coexists cleanly with `Inner Entity`, `AID-Modules`, and 3rd-party modules (`BONDS`, `Neme.sys v2`, `Mundus`, `STATS`, `Return by Death`).

🔗 **AI Dungeon:** <https://play.aidungeon.com/scenario/05_w3s9zrrvt>
🔗 **GitHub:** <https://github.com/viosca/Entity-Cards>
```

### Follow-Up Note: Optimized Context (OC) Compatibility
```markdown
📇 **Quick Note on Entity Cards & Optimized Context (OC):**
**Entity Cards** has been **Optimized Context / prompt-cache friendly since `v3.0.0`**!
• Card generation prompts run through an isolated `SysTask` card (`type: "SysTask"`) that clears itself when idle, leaving `AI Instructions` and `Plot Essentials` untouched on normal turns so your prefix KV cache stays intact.
• Pair with **Inner Entity (`v3.2.0`)** + **AID-Modules (`v1.3.0`)** for full OC-friendly lore + NPC minds.

🔗 **AI Dungeon:** <https://play.aidungeon.com/scenario/05_w3s9zrrvt>
🔗 **GitHub:** <https://github.com/viosca/Entity-Cards>
```

---

## 5. Reddit Post

### Reddit Title
```text
[Release] Entity Cards (NER) v3.1.0 — Shared FD 0–4 Redirections, Multiplayer Player-Card Modes & Standalone LSIv2
```

### Reddit Body
```markdown
**Entity Cards (NER) v3.1.0** is now live!

### What's New
* **Shared `AIDStdio` (`FD 0–4`):** Use `0>null`, `>toast(actor)`, `>llm`, `>-toast`, `>+action`, `2>null`, `>>card`, and `4>card` on any `/ec` or `/ac` command.
* **Multiplayer `playerCardMode` (`AIDMp`):** Supports `readonly`, `memories-only`, and `full` modes across 6 generation/update boundaries so scripts don't overwrite player-owned cards.
* **Standalone `LSIv2` (`aid-lsi`):** Extracted `LSIv2` into a dedicated standalone slot (https://github.com/viosca/aid-lsi), keeping `Entity Cards` completely `eval()`-free.
* **Generic CSCP `InteropPort` & Structured `EC::<OP>` Toasts:** Respects `turnHold` and `foreignPatterns` with Dec 20 ecosystem guards (`BONDS`, `Neme.sys v2`, `Mundus`, `STATS`, `Return by Death`).

🔗 **GitHub (MIT, unminified):** https://github.com/viosca/Entity-Cards
```
