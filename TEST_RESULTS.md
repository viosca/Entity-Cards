# Entity-Cards (EC) — Test Results

- **Status:** PASS
- **Timestamp:** `2026-12-14T07:15:36.281Z` (started `2026-12-14T07:13:38.136Z`)
- **Version:** `v3.1.0` | **Branch:** `feat/bonds-nemesis-interop` | **Git:** `f364434`
- **Build:** 2026-12-14 07:08:38 UTC
- **Runtime:** Entity Cards Ver.3.1.0 (git: 7987710, built: 2026-12-14 07:08:38 UTC) | Parser: AID-Getopt v1.2.0 (dd078ec) [2026-12-13 05:57:01 UTC]
- **Draft Testbed:** Scenario `j-Ag9vw1pc-0` / Adventure `bmDNvi67oCyH`

## Unit Suites
- test_aid_getopt.js
- test_autocards_lifecycle.js
- test_double_engine.js
- test_cscp_entity_cards.js
- test_card_content.js
- test_interop_guard.js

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
