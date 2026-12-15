# Entity-Cards (EC) — Test Results

- **Status:** PASS
- **Timestamp:** `2026-12-15T07:34:46.149Z` (started `2026-12-15T07:32:51.670Z`)
- **Version:** `v3.1.0` | **Branch:** `feat/fd-redirection` | **Git:** `1552a24`
- **Build:** 2026-12-15 07:11:06 UTC
- **Runtime:** Entity Cards Ver.3.1.0 (git: 8e1d92a, built: 2026-12-15 07:11:06 UTC) | Parser: AID-Getopt v1.2.0 (9d9d5c0) [2026-12-15 07:10:42 UTC]
- **Draft Testbed:** Scenario `j-Ag9vw1pc-0` / Adventure `n3UrL-noNPti`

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
- ✔ /ec -m classic -> /ec -m entity
- ✔ FD redirection (/ec -v >-toast & /ec -s >llm)
