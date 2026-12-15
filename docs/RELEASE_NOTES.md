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

---

## 3. AI Dungeon Publish Modal (`updateTier: STANDARD`)

### Update Title
```text
v3.1.0 — Shell FD Redirections, Generic CSCP InteropPort & EC::<OP> Toasts
```

### Update Body
```markdown
• Added shell FD redirections (`0>null`, `>toast`, `>llm`, `>-toast`, `>+action`, `2>null`) across all `/ec` and `/ac` commands.
• Added generic CSCP `InteropPort` (`HandoverGuard` + `cscp-interop`) for `turnHold` and `foreignPatterns` coordination with 3rd-party scripts (`NEMESIS`, `STATS`, etc.).
• Added structured `EC::<OP>` toast protocol via shared `state._aid_toast_turn` for QoL Tool filtering.
```

---

## 4. Discord Announcement (< 2,000 chars)
```markdown
📇 **Entity Cards (NER) v3.1.0 Released**

**What's New:**
• **Shell FD Redirections (`0>`, `>`, `2>`):** Route any `/ec` or `/ac` command using `0>null`, `>toast`, `>llm`, `>-toast`, `>+action`, or `2>null` (bundled `AID-Getopt v1.2.1` — no extra slot needed).
• **Generic CSCP `InteropPort`:** Decoupled `HandoverGuard` + `cscp-interop` coordination for `turnHold` and `foreignPatterns` with 3rd-party modules (`NEMESIS`, `STATS`, etc.).
• **Structured `EC::<OP>` Toasts:** Shared `state._aid_toast_turn` toast emission for clean multi-script notifications and QoL Tool filtering.

🔗 **GitHub:** https://github.com/viosca/Entity-Cards
```

---

## 5. Reddit Post

### Reddit Title
```text
[Release] Entity Cards (NER) v3.1.0 — Shell FD Redirections, Generic CSCP InteropPort & Structured Toasts
```

### Reddit Body
```markdown
**Entity Cards (NER) v3.1.0** is now live!

### What's New
* **Shell FD Redirections (`aid-getopt v1.2.1` bundled):** Use `0>null`, `>toast`, `>llm`, `>-toast`, `>+action`, and `2>null` on any `/ec` or `/ac` command.
* **Generic CSCP `InteropPort` (`HandoverGuard` + `cscp-interop`):** Cleanly respects `turnHold` and `foreignPatterns` advertised by 3rd-party scripts (`NEMESIS`, `STATS`, etc.) without hardcoding module names.
* **Structured `EC::<OP>` Toasts:** Emits structured `EC::<OP>` notifications via shared `state._aid_toast_turn` so multiple scripts don't overwrite each other's toasts.

🔗 **GitHub (MIT, unminified):** https://github.com/viosca/Entity-Cards
```
