# Entity-Cards (EC) — Test Results

- **Status:** PASS
- **Timestamp:** `2026-12-27T01:45:56.762Z` (started `2026-12-27T01:40:13.909Z`)
- **Version:** `v3.1.0` | **Branch:** `feat/ec-convert-and-redo` | **Git:** `f0ba818`
- **Build:** 2026-12-27 01:40:09 UTC
- **Runtime:** Entity Cards Ver.3.1.0 (git: f0ba818, built: 2026-12-27 01:40:09 UTC) | Parser: AID-Getopt v1.2.1 (bc7b348) [2026-12-15 17:40:46 UTC]
- **Draft Testbed:** Scenario `j-Ag9vw1pc-0` / Adventure `UcathOLBbFwh`

## Unit Suites
- test_aid_getopt.js
- test_autocards_lifecycle.js
- test_double_engine.js
- test_cscp_entity_cards.js
- test_card_content.js
- test_interop_guard.js
- test_fd_redirection.js

## Live Regression Checks
- ✔ /ec -v
- ✔ /ec -h
- ✔ /ec -i (Do-mode -you alias)
- ✔ /ec -s (scan rich opening prompt)
- ✔ /ec "Elena" -p (live Person card gen)
- ✔ post-generation continue cleanliness
- ✔ /ec "Valdor" -loc + /ec --abort
- ✔ /ec -r "Elena" (redoCard)
- ✔ /ec "Dr. *John Alexander Bartholomew" -p -L 1200 + /ec -k
- ✔ /ec "Robert Randall (*Randy) Viosca" -p (inline nickname)
- ✔ /ec -m classic -> /ec -m entity
- ✔ FD redirection (/ec -v >-toast & /ec -s >llm)
