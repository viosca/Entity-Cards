# Dynamic Slot Management & Graceful Degradation Guide 🎛️
### *A Practical Guide for Scenario Creators and Adventure Players (Pure Modular v3.0.0 / CSCP v1.2)*

In AI Dungeon **Adventure Mode**, players and scenario creators can attach multiple scripts to an adventure via the Script Manager. At any point during a game, scripts can be **toggled ON or OFF**, **reordered**, **added**, or **removed**.

This guide explains how the **Pure Modular v3.0.0** ecosystem (**AID-Modules**, **Entity-Cards**, and **Inner-Entity**) handles slot deactivation, dynamic reordering, `[Disabled]` badge reconciliation, and graceful degradation with **zero crashes, zero lost data, and zero single points of failure**.

---

## 1. Quick Answer: Can I Turn Off a Slot Mid-Adventure?

> **YES. Toggling off or removing any slot is 100% safe.**  
> - **No crashes:** Surviving scripts detect missing companions and fall back cleanly.
> - **No lost data:** Disabling a script preserves all existing Story Cards, character Brain cards, and saved settings (`Auto-Cards [OFF|ON]`, `Entity Cards [OFF|ON]`, `Inner Entity [ON|OFF]`).
> - **Live `[Disabled]` status badge:** When **AID-Modules (`v1.2.0`)** is present in Slot 1, toggling a downstream script OFF in Script Manager flips its `SysConfig` card title badge to `[Disabled]` while preserving your settings inside the card, and restores `[ON]` / `[OFF]` automatically when re-enabled.
> - **Self-healing on the next turn:** Re-enabling or reordering a slot re-synchronizes CSCP v1.2 negotiation immediately on the very next turn.

> [!NOTE]
> **`AID-Getopt` is no longer a runtime Script Manager slot.**
> Starting in v3.0.0 (with v1.2.0 bundled parser integration), both **Entity-Cards** and **Inner-Entity** include `aid-getopt` (`ungetopt`) directly inside their `src/library.js`, and **AID-Modules** handles `/aid-modules` natively. You do **not** need an `AID-Getopt` slot in your adventure or scenario run order (`AID-Getopt` remains a standalone library strictly for developers writing custom scripts).

---

## 2. Recommended Topologies (1, 2, or 3 Slots)

### A. Full 3-Slot CSCP Stack (Recommended When Pairing Scripts)

```mermaid
flowchart LR
    S1["Slot 1: AID-Modules v1.2.0<br/>(CSCP Bus & Reconciler)"] --> S2["Slot 2: Entity-Cards v3.0.0<br/>(NER + Classic AC + Built-in Getopt)"]
    S2 --> S3["Slot 3: Inner-Entity v3.0.0<br/>(Minds Only + Built-in Getopt)"]
```

| Slot | Script | Role & Primary Responsibility |
| :---: | :--- | :--- |
| **1** | **`AID-Modules` (`jHwEbn7_bYGC`, `v1.2.0`)** | Hosts CSCP v1.2 cross-VM turn arbitration (`claimCommand` / `claimTask`), exposes `/aid-modules`, manages `System Modules [ON]`, and updates `[Disabled]` badges when slots are switched off. |
| **2** | **`Entity-Cards` (`05_w3s9zrrvt`, `v3.0.0`)** | Autonomous Named Entity Recognition (NER) and Classic prose mode (`/ec`), generating token-calibrated YAML cards (`Person`, `Location`, `Organization`, `Thing`, `Event`). *Can sit in Slot 2 or 3.* |
| **3** | **`Inner-Entity` (`bL_qS9DsI5wI`, `v3.0.0`)** | Autonomous character minds, private NPC goals, internal monologues, secrets, and `🎭` reflection badges (`/ie`). *Can sit in Slot 2 or 3.* |

### B. Minimal 2-Slot Pair (`Entity-Cards` + `Inner-Entity`)
You can omit `AID-Modules` and run just **Entity-Cards** + **Inner-Entity** (in either order). Core commands (`/ec`, `/ie`) continue working 100% via bundled `aid-getopt`, and both scripts fall back cleanly on direct `storyCards` inspection (`state` / `Stop` coordination) without throwing errors. *(Centralized `/aid-modules` diagnostics, CSCP Turn Arbitration priority locks, and automatic `[Disabled]` badge updates on toggled-off slots pause until `AID-Modules` is re-added to Slot 1.)*

### C. Solo Deployment (1 Slot Only)
* **Worldbuilder Solo:** Install only **Entity-Cards (`v3.0.0`)** (`05_w3s9zrrvt`) for living lore cards with zero NPC thought simulation.
* **Minds Solo:** Install only **Inner-Entity (`v3.0.0`)** (`bL_qS9DsI5wI`) for NPC minds and `🎭` thoughts with clean Story Cards.

---

## 3. What Happens When Slots Are Deactivated?

### Case 1: Slot 1 (`AID-Modules`) is turned OFF
* **What pauses:**
  * `/aid-modules -v` and `/aid-modules -h` stop responding.
  * CSCP v1.2 cross-VM bus refreshes (`System Modules [ON]` shared carrier, `claimTask` / `claimCommand` turn locks, and automatic `[Disabled]` badge reconciliation) pause.
* **What continues working:**
  * **100% of gameplay continues cleanly.** Slots 2 and 3 call `loadCSCP()`, which safely returns `null` when `AID-Modules` isn't active.
  * `Entity-Cards` and `Inner-Entity` fall back to direct `storyCards` checks and `stop`/output banner guards so commands and generations continue running safely.

### Case 2: Slot 2 (`Entity-Cards`) is turned OFF
* **What pauses:**
  * Automatic lorebook generation, NER cards, and `/ec` / `/ac` commands pause.
* **What continues working:**
  * **All existing Story Cards & settings are preserved.** Your `Auto-Cards [OFF|ON]` and `Entity Cards [OFF|ON]` `SysConfig` cards retain all custom templates and cooldowns.
  * If `AID-Modules` is in Slot 1, CSCP reconciles the missing slot on the next turn and flips `Auto-Cards` / `Entity Cards` titles to `[Disabled]` so players immediately see why `/ec` isn't responding. Turning the slot back ON restores `[ON]` / `[OFF]` automatically.
  * **Inner-Entity** continues running NPC cognition and `🎭` thoughts normally.

### Case 3: Slot 3 (`Inner-Entity`) is turned OFF
* **What pauses:**
  * Character mind simulation, NPC thoughts, `🎭` badges, and `/ie` / `/is` commands pause.
* **What continues working:**
  * **All existing NPC Brain cards & character lists are preserved.**
  * If `AID-Modules` is in Slot 1, CSCP flips `Inner Entity [...]` to `Inner Entity [Disabled]` on the next turn, and restores it cleanly when re-enabled.
  * **Entity-Cards** continues generating lore cards and memory updates uninterrupted.

---

## 4. Deactivation & Impact Matrix

| Deactivated Component | Direct Impact on Adventure | Surviving Components Status | Data Safety |
| :--- | :--- | :--- | :--- |
| **`AID-Modules` (Slot 1)** | No `/aid-modules`; CSCP arbitration & `[Disabled]` badges pause | **100% Functional:** EC & IE run independently via bundled `aid-getopt` | All Cards Preserved |
| **`Entity-Cards`** | Lore card generation & `/ec` commands pause; card marked `[Disabled]` (with AM) | **100% Functional:** Character minds & monologues continue | All Cards & Templates Preserved |
| **`Inner-Entity`** | NPC mind simulation & `/ie` commands pause; card marked `[Disabled]` (with AM) | **100% Functional:** Lore card generation continues | All Brains & NPC List Preserved |

---

## 5. Architectural Resilience: Why Scripts Never Crash or Lose Data

1. **Isolated QuickJS VMs (`CSCP v1.2` + Safe Hydration):**  
   AI Dungeon runs each script slot in its own isolated QuickJS VM. Slots never crash on missing globals—`loadCSCP()` returns `null` when `AID-Modules` is absent, and every module guards `if (cscp)`.
2. **Bundled `aid-getopt` (`v1.2.0`):**  
   Both `Entity-Cards` and `Inner-Entity` inline `aid-getopt` (`ungetopt`) directly, guaranteeing short-flag bundling (`-vh`), 3rd-person dialogue unwrapping, and quote protection even in Solo 1-slot setups.
3. **No Bare `/help` Squatting:**  
   Utility scripts only bind their own prefixes (`/aid-modules`, `/ec`/`/ac`, `/ie`/`/is`), leaving scenario `/help` commands free from collision.
4. **Persistent `SysConfig` + `6B` Auto-Respawn:**  
   Disabling never deletes config cards or settings, and deleting a `SysConfig` card in the UI automatically respawns it on the next turn from backup state (including Entity-Cards' templates/triggers and Inner-Entity's configured NPC list).
