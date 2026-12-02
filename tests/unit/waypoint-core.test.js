// Unit tests for pages/waypoint-core.js (Waypoint travel card picker) and the data file it reads.
// Run: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const W = require("../../pages/waypoint-core.js");
const DATA = require("../../pages/waypoint-data.js");

// A small made-up dataset so the scoring tests don't change when real card terms are updated.
const FAKE = {
  checked: "2026-12-02",
  pointValue: { alpha: 1.5, beta: 1.0, cobrand: 1.2 },
  banks: { alpha: "Alpha Bank", beta: "Beta Bank" },
  airlines: {
    blue: { name: "Blue Air", program: "BlueMiles", alliance: "none" },
    red: { name: "Red Air", program: "RedMiles", alliance: "none" },
    green: { name: "Green Air", program: "GreenMiles", alliance: "none" }
  },
  programs: {
    alpha: { name: "Alpha Points", bank: "alpha", url: "https://example.com/a",
      partners: [{ airline: "blue", ratio: [1, 1] }, { airline: "red", ratio: [5, 3] }] },
    beta: { name: "Beta Points", bank: "beta", url: "https://example.com/b",
      partners: [{ airline: "red", ratio: [1, 1] }, { airline: "green", ratio: [1, 1], status: "unconfirmed", note: "new" }] }
  },
  cards: [
    { id: "alpha-basic", name: "Alpha Basic", bank: "alpha", program: "alpha", fee: 0, earn: { other: 1 }, url: "https://example.com/1", checked: "2026-12-02", notes: [] },
    { id: "alpha-dine", name: "Alpha Dine", bank: "alpha", program: "alpha", fee: 95, earn: { dining: 4, other: 1 }, url: "https://example.com/2", checked: "2026-12-02", notes: [] },
    { id: "beta-flat", name: "Beta Flat", bank: "beta", program: "beta", fee: 95, earn: { other: 2 }, url: "https://example.com/3", checked: "2026-12-02", notes: [] },
    { id: "beta-rent", name: "Beta Rent", bank: "beta", program: "beta", fee: 0, earn: { other: 1, rent: 1 }, url: "https://example.com/4", checked: "2026-12-02", notes: [] },
    { id: "green-card", name: "Green Air Card", bank: "alpha", cobrand: "green", fee: 99, earn: { flights: 2, other: 1 }, url: "https://example.com/5", checked: "2026-12-02", notes: [] },
    { id: "premium", name: "Premium", bank: "beta", program: "beta", fee: 695, earn: { other: 3 }, url: "https://example.com/6", checked: "2026-12-02", notes: [] }
  ]
};
const profile = (o = {}) => Object.assign({ spend: { dining: 500, other: 1000 }, airlines: [], feeMax: 400, recentCards: 0 }, o);

/* ---------- helpers ---------- */

test("ratios: value and display", () => {
  assert.equal(W.ratioValue([1, 1]), 1);
  assert.equal(W.ratioValue([1000, 800]), 0.8);
  assert.equal(W.ratioText([1, 1]), "1:1");
  assert.equal(W.ratioText([1000, 1600]), "1,000 : 1,600");
});

test("data age: stale after about 6 months", () => {
  assert.equal(W.daysBetween("2026-12-02", "2027-01-01"), 30);
  assert.equal(W.stale("2026-12-02", "2027-05-01"), false);
  assert.equal(W.stale("2026-12-02", "2027-06-15"), true);
});

test("earn rate falls back to the card's base rate, except rent", () => {
  const dine = FAKE.cards[1];
  assert.equal(W.rate(dine, "dining"), 4);
  assert.equal(W.rate(dine, "groceries"), 1);
  assert.equal(W.rate(dine, "rent"), 0, "rent only earns on cards that say so");
  assert.equal(W.rate(FAKE.cards[3], "rent"), 1);
});

/* ---------- picker ---------- */

test("picker: yearly points, value and net after the fee", () => {
  const r = W.recommend(profile(), FAKE);
  const dine = r.find(x => x.card.id === "alpha-dine");
  assert.equal(dine.points, (500 * 4 + 1000) * 12);       // 36,000
  assert.equal(dine.value, 540);                           // at 1.5 cents
  assert.equal(dine.net, 445);
  assert.equal(r[0].card.id, "alpha-dine", "best value first when no airlines are picked");
});

test("picker: cards over the fee limit are left out", () => {
  assert.ok(W.recommend(profile({ feeMax: 800 }), FAKE).some(x => x.card.id === "premium"));
  assert.ok(!W.recommend(profile(), FAKE).some(x => x.card.id === "premium"));
  assert.deepEqual(W.recommend(profile({ feeMax: 0 }), FAKE).map(x => x.card.fee), [0, 0]);
});

test("picker: cards that reach your airline come first, even if they earn less", () => {
  const r = W.recommend(profile({ airlines: ["green"] }), FAKE);
  assert.deepEqual(r.slice(0, 3).map(x => x.card.id).sort(), ["beta-flat", "beta-rent", "green-card"], "the three cards that reach Green Air");
  assert.ok(r.findIndex(x => x.card.id === "alpha-dine") > r.findIndex(x => x.card.id === "green-card"));
  assert.deepEqual(r.find(x => x.card.id === "green-card").fits, ["green"]);
  assert.match(r.find(x => x.card.id === "alpha-dine").warnings[0], /Doesn't transfer to the airlines you picked/);
});

test("picker: poor transfer ratios (below 0.75) don't count as reaching an airline", () => {
  const r = W.recommend(profile({ airlines: ["red"] }), FAKE);
  assert.deepEqual(r.find(x => x.card.id === "alpha-dine").fits, [], "Alpha transfers to Red at 5:3");
  assert.deepEqual(r.find(x => x.card.id === "beta-flat").fits, ["red"]);
  assert.equal(r[0].card.program, "beta");
});

test("picker: rent spending only counts on cards that earn on rent", () => {
  const r = W.recommend(profile({ spend: { rent: 2000 } }), FAKE);
  assert.equal(r.find(x => x.card.id === "beta-rent").points, 24000);
  assert.equal(r.find(x => x.card.id === "beta-flat").points, 0);
});

test("picker: Chase cards drop to the bottom with a warning at 5+ new cards (5/24)", () => {
  const r = W.recommend({ spend: { dining: 500, other: 1000 }, airlines: [], feeMax: 400, recentCards: 5 }, DATA);
  const chase = r.filter(x => x.card.bank === "chase");
  assert.ok(chase.length > 0);
  assert.ok(r.indexOf(chase[0]) > r.findIndex(x => x.card.bank !== "chase"), "after every non-Chase card");
  assert.ok(chase.every(x => /5\/24/.test(x.warnings.join(" "))));
  const fresh = W.recommend({ spend: { dining: 500, other: 1000 }, airlines: [], feeMax: 400, recentCards: 4 }, DATA);
  assert.ok(fresh.filter(x => x.card.bank === "chase").every(x => !/5\/24/.test(x.warnings.join(" "))));
});

test("picker: reasons explain the numbers", () => {
  const [best] = W.recommend(profile({ airlines: ["blue"] }), FAKE);
  assert.equal(best.card.id, "alpha-dine");
  assert.deepEqual(best.reasons, ["About 36,000 points a year from your spending (≈ $540 at 1.5¢ each)", "$95 annual fee", "Reaches Blue Air"]);
});

/* ---------- airlines and compare ---------- */

test("airline lookup: programs best ratio first, with their cards, then airline cards", () => {
  const o = W.airlineOptions("red", FAKE);
  assert.deepEqual(o.transfers.map(t => [t.program, t.milesPer1000, t.ratioText]), [["beta", 1000, "1:1"], ["alpha", 600, "5 : 3"]]);
  assert.deepEqual(o.transfers[0].cards.map(c => c.id), ["beta-flat", "beta-rent", "premium"]);
  const g = W.airlineOptions("green", FAKE);
  assert.equal(g.transfers[0].status, "unconfirmed");
  assert.deepEqual(g.cobrands.map(c => c.id), ["green-card"]);
});

test("airline lookup: a program-wide status applies to partners without their own", () => {
  const data = JSON.parse(JSON.stringify(FAKE));
  data.programs.beta.partnersStatus = "unconfirmed";
  data.programs.beta.partnersNote = "ratio not shown";
  const beta = id => W.airlineOptions(id, data).transfers.find(t => t.program === "beta");
  assert.deepEqual([beta("red").status, beta("red").note], ["unconfirmed", "ratio not shown"]);
  assert.deepEqual([beta("green").status, beta("green").note], ["unconfirmed", "new"], "own status and note win");
  const alpha = W.airlineOptions("red", data).transfers.find(t => t.program === "alpha");
  assert.deepEqual([alpha.status, alpha.note], ["ok", ""], "other programs unaffected");
});

test("airline list and compare filters", () => {
  assert.deepEqual(W.airlineList(FAKE), ["blue", "green", "red"]);
  assert.deepEqual(W.compare(FAKE, { banks: ["beta"] }).map(c => c.id), ["beta-rent", "beta-flat", "premium"]);
  assert.equal(W.compare(FAKE).length, 6);
  assert.deepEqual(W.compare(FAKE, { feeMax: 0 }).map(c => c.id), ["alpha-basic", "beta-rent"]);
});

/* ---------- the real data file ---------- */

test("data file: every card, program and partner reference is valid", () => {
  assert.deepEqual(W.validate(DATA), []);
  assert.deepEqual(W.validate(FAKE), []);
});

test("data file: validation catches broken entries", () => {
  const bad = JSON.parse(JSON.stringify(FAKE));
  bad.cards.push({ id: "alpha-basic", name: "Dup", bank: "alpha", program: "nope", fee: -1, earn: {}, url: "http://x", checked: "soon" });
  bad.programs.alpha.partners.push({ airline: "purple", ratio: [0, 1] });
  const errs = W.validate(bad).join("\n");
  for (const want of ["duplicate card alpha-basic", "unknown program nope", "bad fee", "\"other\" earn rate", "official https url", "checked date", "unknown airline purple", "bad ratio"])
    assert.ok(errs.includes(want), want);
});

test("data file: key facts the tool depends on", () => {
  const partnersOf = p => DATA.programs[p].partners.map(x => x.airline);
  assert.ok(partnersOf("citi").includes("american"), "Citi reaches American");
  assert.ok(partnersOf("amex").includes("delta"), "Amex reaches Delta");
  assert.ok(!partnersOf("bilt").includes("delta"), "Bilt doesn't reach Delta");
  assert.ok(!partnersOf("amex").includes("etihad"), "Etihad left Amex in 2026");
  assert.ok(partnersOf("chase").includes("united") && partnersOf("chase").includes("southwest"));
  assert.ok(!partnersOf("bilt").includes("american"), "Bilt's own page doesn't list American");
  assert.ok(partnersOf("bilt").includes("jetblue") && partnersOf("capone").includes("finnair"));
  const capVirgin = DATA.programs.capone.partners.find(x => x.airline === "virgin");
  assert.equal(capVirgin.status, "unconfirmed", "Capital One lists Virgin Red, not Flying Club");
  const card = id => DATA.cards.find(c => c.id === id);
  assert.equal(card("united-explorer").fee, 150);
  assert.equal(card("chase-sapphire-preferred").earn.gas, 3);
  assert.deepEqual([card("citi-strata-elite").earn.dining, card("citi-strata-elite").earn.other], [3, 1.5]);
  assert.ok(DATA.cards.filter(c => c.status === "unconfirmed").every(c => c.statusNote), "every unconfirmed card says why");
  assert.ok(DATA.cards.length >= 12);
  assert.ok(DATA.cards.every(c => c.checked <= "2026-12-02" || c.checked === DATA.checked));
  assert.ok(Object.keys(DATA.banks).every(b => DATA.cards.some(c => c.bank === b)), "every bank has a card");
});
