// Unit tests for pages/streak-core.js (the Streak habit tracker's logic).
// Run: npm test   (uses Node's built-in test runner, no install needed)
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../../pages/streak-core.js");

const TODAY = new Date(2026, 11, 23, 15, 30);   // Wed Dec 23 2026, mid-afternoon
const habit = (sched, days, extra = {}) => ({ id: "h1", name: "Test", kind: "build", sched, created: "2026-11-01", order: 1,
  days: Object.fromEntries(days.map(d => [d, true])), ...extra });

test("key, parse and add work in local days, across month and year ends", () => {
  assert.equal(S.key(TODAY), "2026-12-23");
  assert.equal(S.key(S.add(S.parse("2026-12-31"), 1)), "2027-01-01");
  assert.equal(S.key(S.add(S.parse("2026-03-01"), -1)), "2026-02-28");
  assert.equal(S.key(S.monday(TODAY)), "2026-12-21");
  assert.equal(S.key(S.monday(S.parse("2026-12-27"))), "2026-12-21");   // Sunday belongs to the week before
});

test("sched reads every kind and falls back to every day", () => {
  assert.deepEqual(S.sched("daily"), { t: "daily" });
  assert.deepEqual(S.sched("week:2"), { t: "week", n: 2 });
  assert.deepEqual(S.sched("week:99"), { t: "week", n: 6 });
  assert.equal(S.sched("days:1,3,5").t, "days");
  assert.deepEqual([...S.sched("days:1,3,5").d], [1, 3, 5]);
  assert.deepEqual(S.sched("days:"), { t: "daily" });
  assert.deepEqual(S.sched("days:0,1,2,3,4,5,6"), { t: "daily" });   // all seven days is just every day
  assert.deepEqual(S.sched(undefined), { t: "daily" });
  assert.deepEqual(S.sched("nonsense"), { t: "daily" });
});

test("schedString and schedText round-trip the form's choices", () => {
  assert.equal(S.schedString("week", "3", []), "week:3");
  assert.equal(S.schedString("days", null, [5, 1, 3]), "days:1,3,5");
  assert.equal(S.schedString("days", null, []), "daily");
  assert.equal(S.schedString("daily"), "daily");
  assert.equal(S.schedText("daily"), "Every day");
  assert.equal(S.schedText("week:2"), "2× a week");
  assert.equal(S.schedText("days:0,1,3"), "Mon · Wed · Sun");
});

test("daily streak: today unticked doesn't break it; a missed day does", () => {
  const h = habit("daily", ["2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22"]);
  assert.equal(S.streak(h, TODAY), 4);
  h.days["2026-12-23"] = true;
  assert.equal(S.streak(h, TODAY), 5);
  const gap = habit("daily", ["2026-12-18", "2026-12-20", "2026-12-21"]);
  assert.equal(S.streak(gap, TODAY), 0, "yesterday missed");
  assert.equal(S.best(gap, TODAY), 2);
});

test("set-day streak counts only scheduled days and skips rest days", () => {
  // Mon / Wed / Fri; Dec 14 (Mon), 16 (Wed), 18 (Fri), 21 (Mon) ticked; today (Wed 23) not yet
  const h = habit("days:1,3,5", ["2026-12-14", "2026-12-16", "2026-12-18", "2026-12-21"]);
  assert.equal(S.streak(h, TODAY), 4);
  assert.equal(S.best(h, TODAY), 4);
  h.days["2026-12-19"] = true;   // a bonus Saturday doesn't change the count
  assert.equal(S.streak(h, TODAY), 4);
  delete h.days["2026-12-18"];   // missing a scheduled Friday breaks it
  assert.equal(S.streak(h, TODAY), 1);
});

test("weekly streak counts weeks that hit the goal; this week counts once met", () => {
  // weeks start Monday: Nov 30, Dec 7, Dec 14 and this week Dec 21
  const h = habit("week:2", ["2026-12-02", "2026-12-08", "2026-12-10", "2026-12-15", "2026-12-18", "2026-12-22"]);
  assert.equal(S.streak(h, TODAY), 2, "Dec 7 and Dec 14 weeks; this week is 1 of 2 so far");
  assert.deepEqual(S.thisWeek(h, TODAY), { c: 1, span: 2, p: 50 });
  h.days["2026-12-23"] = true;
  assert.equal(S.streak(h, TODAY), 3, "this week now counts");
  assert.equal(S.best(h, TODAY), 3);
  assert.deepEqual(S.lastWeeks(h, 4, TODAY), { c: 2, span: 4, p: 50 });
});

test("weekly goal: a short week in the past breaks the streak, the current one doesn't", () => {
  const h = habit("week:3", ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-14", "2026-12-15"], { created: "2026-12-07" });
  assert.equal(S.streak(h, TODAY), 0, "the Dec 14 week only had 2 of 3");
  assert.equal(S.best(h, TODAY), 1);
  assert.equal(S.dueToday(h, TODAY), true);
});

test("pct counts scheduled days since the habit started; today only once ticked", () => {
  const h = habit("daily", ["2026-12-20", "2026-12-21", "2026-12-22"]);
  assert.deepEqual(S.pct(h, 7, TODAY), { c: 3, span: 6, p: 50 });
  h.days["2026-12-23"] = true;
  assert.deepEqual(S.pct(h, 7, TODAY), { c: 4, span: 7, p: 57 });
  const fresh = habit("daily", [], { created: "2026-12-23" });
  assert.deepEqual(S.pct(fresh, 30, TODAY), { c: 0, span: 0, p: 0 });
  const mwf = habit("days:1,3,5", ["2026-12-18", "2026-12-21"]);
  assert.deepEqual(S.pct(mwf, 7, TODAY), { c: 2, span: 2, p: 100 }, "Dec 17-23 has Fri, Mon and today");
});

test("a ticked day before the start date moves the start back", () => {
  const h = habit("daily", ["2026-10-01"], { created: "2026-12-01" });
  assert.equal(S.startOf(h, TODAY), "2026-10-01");
});

test("dueToday follows the schedule", () => {
  assert.equal(S.dueToday(habit("daily", []), TODAY), true);
  assert.equal(S.dueToday(habit("days:1,5", []), TODAY), false, "Wednesday isn't scheduled");
  assert.equal(S.dueToday(habit("days:1,5", ["2026-12-23"]), TODAY), true, "ticked anyway");
  assert.equal(S.dueToday(habit("week:2", ["2026-12-21", "2026-12-22"]), TODAY), false, "goal already met this week");
});

test("unit words match the schedule and kind", () => {
  assert.equal(S.unit(habit("daily", []), 3), "days in a row");
  assert.equal(S.unit(habit("daily", [], { kind: "quit" }), 1), "clean day in a row");
  assert.equal(S.unit(habit("week:2", []), 2), "weeks in a row");
  assert.equal(S.unit(habit("days:1", []), 1), "scheduled day in a row");
});

test("clean keeps good habits, fills defaults and drops junk", () => {
  const out = S.clean({ habits: [
    { id: "a", name: "Run", kind: "build", sched: "week:2", created: "2026-12-01", order: 3, days: { "2026-12-02": true, "2026-12-03": false, "junk": true } },
    { id: "b", kind: "weird", days: null },
    null, { name: "no id" }, "text"
  ] }, TODAY);
  assert.equal(out.example, undefined);
  assert.equal(out.habits.length, 2);
  assert.deepEqual(out.habits[0].days, { "2026-12-02": true });
  assert.deepEqual(out.habits[1], { id: "b", name: "Habit", kind: "build", sched: "daily", created: "2026-12-23", order: 0, days: {} });
  assert.deepEqual(S.clean(null, TODAY), { habits: [] });
  assert.equal(S.clean({ example: true, habits: [] }, TODAY).example, true);
});

test("example data is marked as an example and has no future days", () => {
  let n = 0;
  const d = S.exampleData(TODAY, () => "x" + ++n);
  assert.equal(d.example, true);
  assert.deepEqual(d.habits.map(h => [h.name, h.kind, h.sched]), [["Work out", "build", "week:2"], ["No drinking", "quit", "daily"]]);
  for (const h of d.habits) for (const k of Object.keys(h.days)) assert.ok(k < "2026-12-23", `${k} is before today`);
  assert.ok(S.streak(d.habits[1], TODAY) > 0);
});

test("esc makes text safe for HTML", () => {
  assert.equal(S.esc(`<b>"Tom" & 'Jerry'</b>`), "&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;");
});
