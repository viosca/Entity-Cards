# Discord Announcement & Thread Update Kit: Entity Cards

> **Note on Discord Markdown:** Discord uses a simplified Markdown engine. It does not support tables, HTML tags, or complex styling. The copy below uses Discord-safe formatting (headers, bold, bullet points `•`, backticks, code blocks, and blockquotes). Every post is verified to be under Discord's 2,000-character limit.

---

## Part 1: Thread Reply (Post This as a New Reply in Your Existing Thread)

```markdown
📇 **Entity Cards v3.0.0-EC Release: Clean `SysConfig` Tabs, Manual Mode (`--scan`/`--next`), Bundled Getopt & CSCP v1.2**

A major **v3.0.0-EC** update is live for **Entity Cards**, extending LewdLeah's Auto-Cards with structured Named Entity Recognition (NER) and 4-letter MBTI profiles!

### 🌟 What's New in v3.0.0-EC:
• **Clean `SysConfig` & `SysTask` Categories:** System cards live in their own `SysConfig` (`Auto-Cards [OFF|ON]`, `Entity Cards [OFF|ON]`) and `SysTask` (`Auto-Cards Task — do not edit`) tabs—keeping `Person`/`Location`/`Organization`/`Thing`/`Event` tabs 100% pure lore!
• **Persistent Card State & `6B` Auto-Respawn:** Disabling keeps your settings and custom templates in place (no more confusing card-swapping or double negatives), `[ON]`/`[OFF]`/`[Disabled]` badges show live status at a glance, and deleting a config card mid-game auto-respawns it from saved state.
• **Manual Card Trigger Mode (`--manual`):** Pause automatic mid-story card creation while keeping passive scanning/memory active, inspect ranked candidates with `/ec --scan`, and generate the top pick on demand with `/ec --next`!
• **Zero Extra Slots Needed (`AID-Getopt` Bundled):** `aid-getopt` `v1.2.0` (`ungetopt`) is now built directly into `Entity Cards`—fixing bundled flags like `/ec -vh` and eliminating the need for an `AID-Getopt` Script Manager slot!
• **CSCP v1.2 Turn Locks & Wild-Script Defense:** Coordinates cleanly with `AID-Modules` (`v1.2.0`) & `Inner Entity` (`v3.0.0`), and respects upstream third-party `stop` flags.

### 🎮 Quick Commands:
• `/ec --manual`, `/ec --scan`, `/ec --next` — Manual mode & candidate queue
• `/ec <Title> -<type>` — Typed card generation (`-p`, `-loc`, `-org`, `-item`, `-event`)
• `/ec -a` — Abort active generation cleanly

🔗 **GitHub:** https://github.com/viosca/Entity-Cards
```

---

## Part 2: Improved Original Post (OP) for the Thread

```markdown
📇 **[RELEASE] Entity Cards (NER) v3.0.0 — Automated Named Entity Recognition & Living World Lore**
*An extension of LewdLeah's legendary Auto-Cards engine ❤️ by Randy Viosca (@Random_Variable)*

**Entity Cards (`v3.0.0-EC`)** extends Auto-Cards with structured Named Entity Recognition (NER), 4-letter MBTI profiles, calibrated YAML schemas, clean `SysConfig`/`SysTask` card isolation, and CSCP v1.2 multi-slot coordination!

🌟 **Key Capabilities:**
• **5 Typed Entity Schemas + MBTI:** Indexes **Person** (with 4-letter MBTI), **Location**, **Organization**, **Thing**, and **Event** (~94 tokens).
• **Clean `SysConfig` / `SysTask` Tabs:** Controller cards (`Auto-Cards [OFF|ON]`, `Entity Cards [OFF|ON]`) stay tucked in `SysConfig`, preserve settings when off, auto-respawn if deleted, and never clutter your lore tabs.
• **Manual or Auto Creation:** Generate automatically on cooldown, or use `--manual` + `/ec --scan` + `/ec --next` to approve candidates on demand!
• **Bundled `aid-getopt` (`v1.2.0`) — No Extra Slot Needed:** Works **100% Solo (1 slot)** with full flag bundling (`-vh`) and Say-mode unwrapping, or stack with **AID-Modules (`Slot 1`)** + **Inner Entity (`Slot 3`)** in Script Manager.
• **Abort Controls & Diagnostics:** Cancel anytime with `/ec -a`; inspect engine/slot state with `/ec -i`.
• **Classic Mode Compatible:** Toggle to LewdLeah's classic prose Auto-Cards anytime via `/ec -m classic`.

🎮 **Quick Commands:**
• `/ec <Title> -<type>` (`-p`, `-loc`, `-org`, `-item`, `-event`)
• `/ec --manual`, `/ec --scan`, `/ec --next`, `/ec -a`
• `/ec -P <standard|lite|authoring|custom>`

🔗 **Add to your Scenario (Script Loader):**
https://play.aidungeon.com/script/05_w3s9zrrvt/entity-cards-ner

📖 **GitHub:** https://github.com/viosca/Entity-Cards
```

---

## Part 3: Unified Ecosystem Announcement (Overarching Post)

```markdown
🚀 **AI Dungeon Modular Ecosystem v3.0.0 + CSCP v1.2 Is Live!** 📦📇🎭

Major updates are now live across **AID-Modules (`v1.2.0`)**, **Entity Cards (`v3.0.0`)**, and **Inner Entity (`v3.0.0`)**!

### ⚡ Simpler Setup — No `AID-Getopt` Slot Needed!
`aid-getopt` (`v1.2.0`) is now bundled inside **Entity Cards** and **Inner Entity** (`AID-Getopt` on AID is now dev-library only). You can run either script **Solo (1 slot)**, or stack all three cleanly in Script Manager:
• **Slot 1:** `AID-Modules` (`v1.2.0`) — *only needed when stacking multiple scripts*
• **Slots 2 & 3 (either order):** `Entity Cards` (`v3.0.0`) + `Inner Entity (Minds)` (`v3.0.0`)

### 🌟 What's New?
📦 **AID-Modules (`v1.2.0`):** CSCP v1.2 Turn Arbitration across isolated VMs, `System Modules [ON]` (`SysConfig`), and `[Disabled]` slot reconciliation.
📇 **Entity Cards (`v3.0.0`):** Clean `SysConfig` (`Auto-Cards [OFF|ON]`, `Entity Cards [OFF|ON]`) & `SysTask` card tabs, persistent settings, `6B` auto-respawn if deleted, and **Manual Mode** (`/ec --manual`, `/ec --scan`, `/ec --next`)!
🎭 **Inner Entity (`v3.0.0`):** Pure Modular Minds engine (`Inner Entity [ON|OFF]` in `SysConfig`), `6B` NPC list auto-respawn, duplicate/lore collision guards, and bundled `aid-getopt` `v1.2.0`.

🔗 **Repositories:**
• https://github.com/viosca/aid-modules
• https://github.com/viosca/Entity-Cards
• https://github.com/viosca/Inner-Entity
```

---

## Part 4: Latest Release Update (`-i` Do-Mode & `--redo` Fixes)

```markdown
📇 **Entity Cards (`Ver.3.0.0-EC`) — Bugfix Update**

A quick bugfix update is live on AI Dungeon and GitHub!

### 🛠️ What's Fixed:
• **`/ec -i` in Do Mode:** Added `"you"` as an alias on `info` so AI Dungeon's Do-mode `-i` → `-you` pronoun substitution prints diagnostics cleanly instead of creating a `"You"` Story Card.
• **`/ec -r "<Title>"` (`redoCard`):** Fixed a crash (`TypeError` on frozen request objects) when regenerating an existing Story Card.

🔗 **GitHub:** https://github.com/viosca/Entity-Cards
```
