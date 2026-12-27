# Multi-Name Trigger Generation Design

## Problem Statement

AI Dungeon's Story Card `keys` (Triggers) field enforces a **100-character maximum** (both in the Story Card editor `<input maxlength="100">` and in Entity-Cards' `buildKeys()` packing loop `< 101`).

Currently, two edge cases affect multi-word Person names (e.g., `"Marcus Vale"` or `"Marcus Aurelius Vale"`):

1. **Manual creation (`/ec "Marcus Vale" -p`):**
   `buildKeys("", "Marcus Vale")` sees `key.length >= 9`, skips Leah's boundary-padded variants, and emits only `"Marcus Vale"`. Mentioning `"Marcus"` alone in the story never triggers the card.
2. **Auto surname-merge (`buildKeys(existingKeys, newKey)`):**
   When Auto-Cards merges a surname onto an existing first-name card, `existingKeys` already holds up to ~18–19 expanded `" Marcus "` variants at the front. Appending `"Marcus Vale"` at the end can be truncated off by the 100-character cap.

---

## Design Rules

1. **Person-Only Scoping:**
   Multi-name splitting only applies to **Person** cards (explicit `-p` / `--person`, or an existing card whose `type` is `"Person"` / `"character"`). Multi-word Locations, Organizations, Things, and Events (e.g., `"Dockside Warehouse"`, `"Silver Dawn"`) must **not** trigger on their first word alone.
2. **Priority Ordering (Full Name First, Focus-Word Expansions Last):**
   Because the Story Card UI enforces `<input maxlength="100">` when editing (and `buildKeys` packs tokens greedily up to `< 101`), the full name must come first so it is never drowned out:
   - **Any multi-word Person name (2, 3, or 4+ words):**
     1. **Pick the focus word:** Use the `keyFocusMarker`-prefixed word (`*name`) if present; otherwise pick the first word after skipping prefix honorifics/peerage.
     2. **Story Card Title:** Always the clean **full name** (with `keyFocusMarker` stripped and honorifics preserved for manual titles).
     3. **`keys` (Triggers):**
        - `"Full Clean Title"` first (e.g. `"Dr. John Alexander Bartholomew"`)
        - Leah's expanded variants of the picked focus word next (`" John "`, `" John'"`, `"\"John "`, `" John."`, etc.), appended while total length `< 101`.
   - **1 word (`First`):**
     - Standard `buildKeys("", First)` behavior (unchanged).
   - **No `First Last` synthesis or standalone `Last`:** Keeps the rule uniform for 2, 3, or 4+ word names and avoids surname collisions.
3. **Honorifics, Focus Marker (`AC.config.keyFocusMarker`), & `{key: ...}` Persistence:**
   - **Preserve honorifics in manual titles:** Titles like `"Dr. Jekyll"`, `"Mr. Spock"`, and `"Capt. Picard"` keep their honorifics in the card title and full-title trigger, while known honorifics/peerage/suffixes are skipped when choosing the default expansion word.
   - **Configurable focus marker:** `AC.config.keyFocusMarker` defaults to `"*"` (keeping `~` free for future `$HOME` / multiplayer shorthand and `@` free for `@player`). Setting it to `null`, `""`, or whitespace disables marker parsing. The marker is escaped dynamically via `escapeRegExp` rather than hardcoded in a regex.
   - **Clean title + `{key: ...}` tag in `card.description`:** Stripping `*` from `card.title` keeps `card.title`, `card.entry` (`{title: Sensei Wu}`), and interop with other scripts (Inner-Entity, Bonds) clean. Saving `{key: Wu}` as a standalone tag beside `{updates: true, limit: 3200}` in `card.description` preserves the focus word across `--redo`, `--redo-all`, and `--keys` without breaking existing `{updates: ..., limit: \d+}` regexes, and is automatically stripped from LLM prompts by `removeAutoProps()`.
   - **Out-of-title nicknames (e.g., `Robert Randall Viosca` → `Randy`):** `*` marks a word *in* the title (`Robert *Randall Viosca`), whereas `{key: Randy}` (or comma-separated `{key: Randy, Randall}`) in `card.description` lets a card expand on a nickname that isn't part of `card.title` itself.
4. **Preserving `oldCard.type` on Redo / Redo-All:**
   `redoCard(request)` must copy `oldCard.type` when `request.entityType` / `request.type` is not explicitly provided so `/ec -r` and `/ec -R` (`--redo-all`) know whether an existing card is a Person.
5. **Instant Keys-Only Regeneration (`-k` / `--keys`):**
   `/ec -k <Title>` (or `--keys`, `--triggers`) rebuilds `card.keys` in-place via `getIntendedCard(title)` without queuing an LLM generation turn—also serving as a one-command recovery if a user's UI edit truncates `triggers` to 100 chars.

---

## Flow Architecture

```mermaid
flowchart TD
    %% Manual & Redo Entry Points (Planned / Target)
    A["/ec &quot;Title&quot; [-p] (Manual Create)"] --> G["generateCard(request, ['', ''], isManual=true)"]
    B["/ec -r / -R / -c (Redo / Redo-All / Convert)"] --> R["redoCard(request)"]
    R -->|"Copy oldCard.type if request.entityType unset"| G
    K["/ec -k &lt;Title&gt; [-p] (Keys-Only Update)"] --> K1["Find card via getIntendedCard(title)"]
    K1 --> K2["Determine isPerson: flag -p OR card.type is Person/character"]
    K2 --> KB["buildEntityKeys(keysStart, titleKey, isPerson)"]
    K2 -->|"Update card.keys in-place (no LLM turn)"| K3["Return updated keys"]

    %% Auto-Detection Entry Point (Future / Sketched - Not Yet Implemented)
    subgraph FUTURE ["Future Sketch: Auto-Detection & Surname Merge (Not Yet Implemented)"]
        AUTO_NEW["Auto-Detect New Entity<br/>(NER / Capitalized Candidate)"] -->|"If classified as Person"| KB
        AUTO_NEW -->|"If non-Person or unclassified"| STD
        AUTO_MERGE["Auto Surname Merge<br/>(First -> First Last)"] -->|"Strip old First-only keys,<br/>rebuild with First Last + First variants"| KB
    end

    %% Current Auto Fallback
    AUTO_CUR["Current Auto-Detection / Surname Merge"] --> STD["Standard buildKeys(keysStart, key)"]

    %% generateCard branch
    G -->|"predefinedPair[1] set?"| PRE["Use predefinedPair[1]"]
    G -->|"isManual && no predefinedPair[1]"| G2["Determine isPerson: request.entityType OR request.type is Person/character"]
    G2 --> KB

    %% Multi-name Person key builder
    KB -->|"!isPerson OR single word"| STD
    KB -->|"isPerson && 2+ words"| FOCUS["Pick focusWord: *name if marked,<br/>else first non-honorific word"]
    FOCUS --> SEED["Seed: [Full Clean Title]"]
    SEED --> EXP["Append Leah's buildKeys('', focusWord) variants<br/>(skipping any token already in seed)"]
    EXP --> CAP["Join with ',' while total length &lt; 101"]
```

---

## Future Auto-Detection Notes (Not Yet Implemented)

When we are ready to extend this to automatic card creation and surname merging:

- **Auto Surname Merge (`src/core.js`):** Currently calls `buildKeys(card.keys.replaceAll(" " + surname, ""), newKey)`. Instead of prepending `card.keys` (which already contains ~18–19 expanded first-name tokens that push `newKey` past the 100-char cap), it can check whether the card is a Person and call `buildEntityKeys("", newKey, true)` so `"First Last"` is placed first and Leah's `First` variants fill the remaining budget.
- **Auto New Card:** If Entity-Cards' NER / candidate classifier has already tagged a multi-word candidate as `Person` before `generateCard(..., isManual=false)` runs, passing `entityType: "Person"` into `buildEntityKeys` would give auto-created multi-word Person cards the same behavior.
