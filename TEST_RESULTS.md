# Entity-Cards (EC) — Test Results

- **Status:** PASS
- **Timestamp:** `2026-12-28T09:05:35.368Z` (started `2026-12-28T09:01:32.666Z`)
- **Version:** `v3.2.0` | **Branch:** `main` | **Git:** `0695c5d`
- **Build:** 2026-12-28 09:01:25 UTC
- **Runtime:** Entity Cards Ver.3.2.0 (git: 0695c5d, built: 2026-12-28 09:01:25 UTC) | Parser: AID-Getopt v1.2.1 (bc7b348) [2026-12-15 17:40:46 UTC]
- **Draft Testbed:** Scenario `j-Ag9vw1pc-0` / Adventure `YXjLwnyxd20h`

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
- ✔ /ec -v >-toast (FD redirection)
- ✔ /ec -h
- ✔ /ec -i (Do-mode -you alias)
- ✔ /ec -s (scan rich opening prompt)
- ✔ /ec "Elena" -p (live Person card gen)
- ✔ post-generation continue cleanliness
- ✔ /ec "Valdor" -loc + /ec --abort
- ✔ /ec -r "Elena" (redoCard)
- ✔ /ec "Dr. *John Alexander Bartholomew" -p -L 1200 + /ec -k
- ✔ /ec "Robert Randall (*Randy) Viosca" -p (inline nickname)
- ✔ /ec "Marcus (*Marc) Vale" -p + --keys "Marcus Vale" (live (*nick) & --keys)
- ✔ /ec -c "Harbor Pier #3" -N (live --convert + Orig: backup)
- ✔ /ec -m classic -> /ec -m entity
- ✔ FD redirection (/ec -s >llm) + container re-wrap check
