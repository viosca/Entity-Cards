/**
 * Story-Card Hand-over / Foreign Syntax Guard for Entity-Cards
 *
 * Keeps Entity-Cards from scanning/creating Story Cards out of peer protocol
 * cards, yields card generation on peer `holdTurn`, and preserves foreign
 * output markers (`(bond = ...)`, `{tag: ...}`, `{none}`, `NEMESIS RECORD`).
 */
const HANDOVER_TITLE_RX = /^\s*Inner Self Hand-over:\s*(.+?)\s*$/i;
const HANDOUT_TITLE_RX = /^\s*Inner Self Hand-out\s*$/i;
const BONDS_CONFIG_RX = /^\s*(?:(?:Inner Self\s*\/\s*)?Bonds\s+(?:Config|Diagnostics|record\s+data\b.*)|\u2665\s*Bond\b.*)$/i;
const NEMESIS_CONFIG_RX = /^\s*(?:Configure\s+Nemesis|\u2694\s*Nemesis\b|\u2699\s*Nemesis\b)\s*$/i;
const STATS_CARD_RX = /^\s*Stats(?:\s*:|\s+(?:Settings|Data|Diagnostics)\b)/i;
const CONFIGURE_IS_RX = /^\s*Configure\s+Inner\s+Self\s*$/i;

const KEEP_GENERIC_TAG_RX = /\{\s*(?:bond|bondscene)\s*:|\(\s*bond\s*=|\{\s*[A-Za-z][A-Za-z' -]{0,30}:\s*(?![\x60"'\u201C\u2018])[^{}\n]*\}|\{\s*none\s*\}/i;
const NEMESIS_BEGIN_RX = /NEMESIS\s+RECORD\s+BEGIN|<<NEMESIS>>/i;
const NEMESIS_END_RX = /NEMESIS\s+RECORD\s+END|<<\/(?:END)?NEMESIS>>|<<ENDNEMESIS>>/i;

function parseHandoverJson(rawDesc) {
    const text = String(rawDesc || "");
    const first = text.indexOf("{");
    const last = text.lastIndexOf("}");
    if (first === -1 || last <= first) return null;
    try {
        const parsed = JSON.parse(text.slice(first, last + 1));
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
        return parsed;
    } catch (_) {
        return null;
    }
}

if (typeof registerECInteropAdapter === "function") {
    registerECInteropAdapter({
        id: "handover-guard",
        collect(ctx = {}) {
            const cards = Array.isArray(ctx.storyCards) ? ctx.storyCards : [];
            const now = Number.isInteger(ctx.turn) ? ctx.turn : -1;
            let yieldTurn = false;

            for (const c of cards) {
                if (!c || typeof c !== "object") continue;
                if (!HANDOVER_TITLE_RX.test(String(c.title || ""))) continue;
                const o = parseHandoverJson(c.description);
                if (o && Number.isInteger(o.v) && o.v >= 1 && Number.isInteger(o.holdTurn) && o.holdTurn === now) {
                    yieldTurn = true;
                }
            }

            return {
                yieldTurn,
                protectedCardTitleMatchers: [
                    HANDOVER_TITLE_RX,
                    HANDOUT_TITLE_RX,
                    BONDS_CONFIG_RX,
                    NEMESIS_CONFIG_RX,
                    STATS_CARD_RX,
                    CONFIGURE_IS_RX
                ],
                foreignKeepLineMatchers: [
                    (line, idx, _lines, st) => {
                        const s = String(line || "");
                        if (NEMESIS_BEGIN_RX.test(s)) {
                            st.nemesisOpenLine = idx;
                        }
                        const inNemesis = Number.isInteger(st.nemesisOpenLine) && st.nemesisOpenLine >= 0;
                        const keep = inNemesis || KEEP_GENERIC_TAG_RX.test(s);
                        if (NEMESIS_END_RX.test(s) || (inNemesis && (idx - st.nemesisOpenLine) >= 40)) {
                            st.nemesisOpenLine = -1;
                        }
                        return keep;
                    }
                ]
            };
        }
    });
}
