# Entity Cards — Test Results

Latest verified test run:

- **Version:** `Ver.3.1.0` (`a45c4f8`)
- **Timestamp:** `2026-12-13T06:40:53Z`

## Automated Unit & Multi-VM Suites (`npm test`) — PASS (100%)
- **`test/test_autocards_lifecycle.js`:**
  - ✔ All 14 Auto-Cards / Entity-Cards standalone lifecycle tests passed (bundled `aid-getopt` `v1.2.0`, `-vh`, `-Plite`, `-mclassic`, `-loc`, `/ec abort`, wild-script `stop` deferral)
- **`test/test_double_engine.js`:**
  - ✔ All 5 double-engine & collision guard tests passed (duplicate bypass, downstream yield, dynamic mid-adventure reconfiguration, multi-VM sandbox coordination)
- **`test/test_cscp_ec.js`:**
  - ✔ CSCP `loadCSCP()`, primary announce, capability collision yielding, and CSCP v1.2 turn arbitration passed
- **`test/test_card_content.js`:**
  - ✔ All 13 card content integrity, `SysConfig`/`SysTask`, `Optimize Context` YAML continuation, `Person` `mbti`, manual mode (`--manual`, `--scan`, `--next`), and `EC::<OP>` toast tests passed
