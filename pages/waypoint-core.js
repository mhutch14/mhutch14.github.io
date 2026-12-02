/*
 * Waypoint logic with no DOM access: card picker scoring, airline lookup, comparison filters
 * and data-age checks. The card/partner data lives in waypoint-data.js. Loaded by
 * pages/waypoint.html (as window.WaypointCore) and required by tests/unit/waypoint-core.test.js.
 *
 * Scoring is deliberately simple and shown to the user: yearly points from their spending,
 * times a point value, minus the annual fee, plus a bump when the card reaches an airline
 * they fly. Credits and sign-up bonuses are listed, not scored (they vary too much by person).
 */
const WaypointCore = (() => {
  const CATS = ["dining", "groceries", "flights", "hotels", "gas", "other", "rent"];
  const DAY = 86400000;

  const ratioValue = r => r[1] / r[0];                       // [1000, 800] -> 0.8 miles per point
  const ratioText = r => r[0] === r[1] ? "1:1" : `${r[0].toLocaleString("en-US")} : ${r[1].toLocaleString("en-US")}`;
  const parseDay = s => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / DAY);
  const stale = (checked, today, maxDays = 180) => daysBetween(checked, today) > maxDays;

  // points or miles a card earns per $1 in a category (falls back to "other")
  const rate = (card, cat) => (card.earn[cat] != null ? card.earn[cat] : (cat === "rent" ? 0 : card.earn.other));

  // airlines a card can reach: its program's transfer partners, or the airline on a co-brand card
  function reach(card, data) {
    if (card.cobrand) return [{ airline: card.cobrand, ratio: [1, 1], via: "cobrand", status: "ok" }];
    const prog = data.programs[card.program];
    return prog ? prog.partners.map(p => Object.assign({ via: "transfer" }, p)) : [];
  }

  /**
   * Rank cards for a person.
   * profile: { spend: { dining, groceries, flights, hotels, gas, other, rent } (dollars per month),
   *            airlines: [airline ids they fly], feeMax: number, recentCards: number opened in 24 months }
   * Returns [{ card, points, value, net, fits: [airline ids reachable], score, reasons: [text], warnings: [text] }]
   * best first: when airlines are picked, cards that reach at least one of them come first, then by
   * score (yearly value minus fee, plus a bump per airline reached). Cards over the fee limit are left out.
   */
  function recommend(profile, data) {
    const spend = profile.spend || {}, wanted = profile.airlines || [];
    const out = [];
    for (const card of data.cards) {
      if (card.fee > (profile.feeMax == null ? Infinity : profile.feeMax)) continue;
      let points = 0;
      for (const cat of CATS) points += (spend[cat] || 0) * 12 * rate(card, cat);
      points = Math.round(points);
      const cpp = card.cobrand ? data.pointValue.cobrand : data.pointValue[card.program];   // cents per point
      const value = Math.round(points * cpp / 100);
      const reachable = reach(card, data);
      const fits = wanted.filter(a => reachable.some(r => r.airline === a && ratioValue(r.ratio) >= 0.75));
      const net = value - card.fee;
      // within a group, more airlines reached is better: +15% of earn value (at least $100) per airline
      const fitBonus = fits.length ? Math.max(100, Math.round(value * 0.15)) * fits.length : 0;
      let score = net + fitBonus;
      const reasons = [], warnings = [];
      reasons.push(`About ${points.toLocaleString("en-US")} ${card.cobrand ? "miles" : "points"} a year from your spending (≈ $${value.toLocaleString("en-US")} at ${cpp}¢ each)`);
      if (card.fee) reasons.push(`$${card.fee} annual fee`); else reasons.push("No annual fee");
      if (fits.length) reasons.push(`Reaches ${fits.map(a => data.airlines[a].name).join(", ")}`);
      else if (wanted.length) warnings.push("Doesn't transfer to the airlines you picked");
      if (card.bank === "chase" && (profile.recentCards || 0) >= 5) {
        warnings.push("Chase usually declines people who opened 5+ cards in the last 24 months (the \"5/24\" rule)");
        score -= 100000;                                          // keep it listed, but last
      }
      out.push({ card, points, value, net, fits, score, reasons, warnings });
    }
    const group = r => (wanted.length && !r.fits.length ? 1 : 0);   // cards reaching your airlines first
    return out.sort((a, b) => group(a) - group(b) || b.score - a.score || a.card.fee - b.card.fee);
  }

  /** For one airline: every card that reaches it, best transfer ratio first, then co-brand cards.
   *  A partner without its own status takes the program's partnersStatus / partnersNote. */
  function airlineOptions(airlineId, data) {
    const rows = [];
    for (const [pid, prog] of Object.entries(data.programs)) {
      const p = prog.partners.find(x => x.airline === airlineId);
      if (!p) continue;
      const cards = data.cards.filter(c => c.program === pid && !c.cobrand);
      rows.push({ kind: "transfer", program: pid, programName: prog.name, ratio: p.ratio, ratioText: ratioText(p.ratio),
        milesPer1000: Math.round(1000 * ratioValue(p.ratio)), status: p.status || prog.partnersStatus || "ok",
        note: p.status ? p.note || "" : p.note || prog.partnersNote || "", cards });
    }
    rows.sort((a, b) => b.milesPer1000 - a.milesPer1000 || a.programName.localeCompare(b.programName));
    const cobrands = data.cards.filter(c => c.cobrand === airlineId);
    return { airline: data.airlines[airlineId], transfers: rows, cobrands };
  }

  /** Airlines that at least one program or card reaches, sorted by name. */
  function airlineList(data) {
    const ids = new Set();
    Object.values(data.programs).forEach(p => p.partners.forEach(x => ids.add(x.airline)));
    data.cards.forEach(c => c.cobrand && ids.add(c.cobrand));
    return [...ids].filter(id => data.airlines[id]).sort((a, b) => data.airlines[a].name.localeCompare(data.airlines[b].name));
  }

  /** Cards for the compare table: filter by bank ids (empty = all) and max fee, sorted by fee. */
  function compare(data, { banks = [], feeMax = Infinity } = {}) {
    return data.cards.filter(c => (!banks.length || banks.includes(c.bank)) && c.fee <= feeMax)
      .sort((a, b) => a.fee - b.fee || a.name.localeCompare(b.name));
  }

  /** Sanity checks on the data file (used by the tests): every reference resolves, ratios are sane. */
  function validate(data) {
    const errs = [];
    for (const [pid, p] of Object.entries(data.programs)) {
      p.partners.forEach(x => {
        if (!data.airlines[x.airline]) errs.push(`${pid}: unknown airline ${x.airline}`);
        if (!Array.isArray(x.ratio) || x.ratio.length !== 2 || !(x.ratio[0] > 0 && x.ratio[1] > 0)) errs.push(`${pid}/${x.airline}: bad ratio`);
      });
      if (!/^https:\/\//.test(p.url || "")) errs.push(`${pid}: needs an official https url`);
    }
    const ids = new Set();
    data.cards.forEach(c => {
      if (ids.has(c.id)) errs.push(`duplicate card ${c.id}`); ids.add(c.id);
      if (!c.cobrand && !data.programs[c.program]) errs.push(`${c.id}: unknown program ${c.program}`);
      if (c.cobrand && !data.airlines[c.cobrand]) errs.push(`${c.id}: unknown airline ${c.cobrand}`);
      if (typeof c.fee !== "number" || c.fee < 0) errs.push(`${c.id}: bad fee`);
      if (typeof c.earn.other !== "number") errs.push(`${c.id}: needs an "other" earn rate`);
      if (!/^https:\/\//.test(c.url || "")) errs.push(`${c.id}: needs an official https url`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(c.checked || "")) errs.push(`${c.id}: needs a checked date`);
    });
    return errs;
  }

  return { CATS, ratioValue, ratioText, daysBetween, stale, rate, reach, recommend, airlineOptions, airlineList, compare, validate };
})();
if (typeof module !== "undefined") module.exports = WaypointCore;
else window.WaypointCore = WaypointCore;
