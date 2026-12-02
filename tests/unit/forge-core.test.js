// Unit tests for pages/forge-core.js (Forge workout planner and log). All data is made up.
// Run: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const F = require("../../pages/forge-core.js");

const names = w => w.items.map(i => F.exercise(i.ex).name);
const plan = (settings, extra = {}) => Object.assign({ settings, template: F.buildTemplate(settings), startDate: null, overrides: {}, log: [] }, extra);
const WEEK = "2026-11-29";   // Sun 11/29 - Sat 12/5/2026

/* ---------- dates ---------- */

test("dates: weekday, week start and the 7 dates of a week", () => {
  assert.equal(F.weekday("2026-12-02"), 3);
  assert.equal(F.sundayOf("2026-12-02"), WEEK);
  assert.deepEqual(F.weekDates(WEEK), ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"]);
  assert.equal(F.addDays("2026-12-31", 1), "2027-01-01");
});

/* ---------- exercise library ---------- */

test("equipment: a gym includes dumbbell and bodyweight moves; no equipment means bodyweight only", () => {
  assert.deepEqual(F.options("squat", "none").map(e => e.id), ["bodyweight-squat"]);
  assert.deepEqual(F.options("squat", "dumbbells").map(e => e.id), ["goblet-squat", "bodyweight-squat"]);
  assert.equal(F.options("squat", "gym")[0].needs, "gym", "best equipment first");
  assert.ok(F.options("cardio", "none").every(e => e.needs === "none"));
  assert.ok(F.EXERCISES.every(e => F.LEVEL[e.needs] != null));
  assert.equal(new Set(F.EXERCISES.map(e => e.id)).size, F.EXERCISES.length, "unique ids");
});

test("an unknown (custom) exercise still has a name", () => {
  assert.deepEqual([F.exercise("my-move").name, F.exercise("my-move").custom], ["my-move", true]);
});

/* ---------- plan builder ---------- */

test("strength: 3 days = full body A/B/A; 4 = upper/lower; 5-6 = push/pull/legs plus more", () => {
  assert.deepEqual(F.split("strength", 3), ["fullA", "fullB", "fullA"]);
  assert.deepEqual(F.split("strength", 2), ["fullA", "fullB"]);
  assert.deepEqual(F.split("strength", 4), ["upper", "lower", "upper", "lower"]);
  assert.deepEqual(F.split("strength", 5), ["push", "pull", "legs", "upper", "lower"]);
  assert.equal(F.split("strength", 6).length, 6);
  assert.deepEqual(F.split("strength", 7).slice(6), ["mobility"], "a 7th day is active recovery");
});

test("weight loss mixes circuits and more cardio; general fitness mixes strength, cardio and mobility", () => {
  assert.deepEqual(F.split("weightloss", 4), ["circuit", "cardio", "circuit", "cardio"]);
  assert.deepEqual(F.split("weightloss", 5).filter(x => x === "cardio").length, 3);
  assert.deepEqual(F.split("fitness", 5), ["fullA", "cardio", "fullB", "cardio", "mobility"]);
});

test("template: workouts land on the chosen weekdays; other days are rest", () => {
  const t = F.buildTemplate({ goal: "strength", weekdays: [5, 1, 3], equipment: "gym", minutes: 45 });
  assert.deepEqual(Object.keys(t).map(Number), [1, 3, 5]);
  assert.deepEqual([t[1].title, t[3].title, t[5].title], ["Full body A", "Full body B", "Full body A"]);
  assert.deepEqual(names(t[1]), ["Barbell back squat", "Barbell bench press", "Lat pulldown", "Romanian deadlift", "Plank"]);
  assert.ok(names(t[3]).includes("Barbell row") && !names(t[3]).includes("Dumbbell Romanian deadlift"), "B day varies within gym equipment");
});

test("template: reps follow the goal; session length sets the number of exercises", () => {
  const reps = goal => F.buildTemplate({ goal, weekdays: [1], equipment: "gym", minutes: 45 })[1].items[0].reps;
  assert.deepEqual([reps("strength"), reps("fitness"), reps("weightloss")], ["6", "10", "12"]);
  const count = minutes => F.buildTemplate({ goal: "strength", weekdays: [1], equipment: "gym", minutes })[1].items.length;
  assert.deepEqual([count(30), count(45), count(60)], [4, 5, 6]);
});

test("template: home and no-equipment plans only use what you have", () => {
  for (const equipment of ["none", "dumbbells"]) for (const goal of ["strength", "fitness", "weightloss"]) {
    const t = F.buildTemplate({ goal, weekdays: [0, 1, 2, 3, 4, 5, 6], equipment, minutes: 60 });
    for (const w of Object.values(t)) for (const it of w.items)
      assert.ok(F.allowed(F.exercise(it.ex), equipment), `${goal}/${equipment}: ${it.ex}`);
  }
});

test("template: cardio days are timed; timed holds show seconds; no exercise repeats in a workout", () => {
  const t = F.buildTemplate({ goal: "weightloss", weekdays: [1, 2, 3, 4], equipment: "gym", minutes: 45 });
  assert.deepEqual(t[2].items.map(i => [F.exercise(i.ex).kind, i.minutes]), [["cardio", 45]]);
  assert.notEqual(t[2].items[0].ex, t[4].items[0].ex, "two cardio days use different activities");
  const plank = Object.values(t).flatMap(w => w.items).find(i => i.ex === "plank");
  assert.equal(plank.reps, "30 sec");
  for (const w of Object.values(t)) assert.equal(new Set(w.items.map(i => i.ex)).size, w.items.length);
});

/* ---------- plan edits ---------- */

test("planned workout comes from the template unless edited, and not before the plan's start", () => {
  const s = plan(F.DEFAULT_SETTINGS);
  assert.equal(F.plannedOn(s, "2026-11-30").title, "Full body A");
  assert.equal(F.plannedOn(s, "2026-12-01"), null, "Tuesday is a rest day");
  s.startDate = "2026-12-02";
  assert.equal(F.plannedOn(s, "2026-11-30"), null, "before the plan started");
  assert.equal(F.plannedOn(s, "2026-12-02").title, "Full body B");
});

test("move: a workout moves to another day, swapping with what was there; the template is untouched", () => {
  const s = plan(F.DEFAULT_SETTINGS);
  F.move(s, "2026-11-30", "2026-12-01");
  assert.equal(F.plannedOn(s, "2026-11-30"), null);
  assert.equal(F.plannedOn(s, "2026-12-01").title, "Full body A");
  assert.equal(F.plannedOn(s, "2026-12-07").title, "Full body A", "next Monday unchanged");
  F.move(s, "2026-12-01", "2026-12-02");
  assert.equal(F.plannedOn(s, "2026-12-01").title, "Full body B", "swapped with Wednesday");
});

test("swap: replaces one exercise on one day, keeping sets and reps", () => {
  const s = plan(F.DEFAULT_SETTINGS);
  F.swap(s, "2026-11-30", 0, "leg-press");
  const w = F.plannedOn(s, "2026-11-30");
  assert.deepEqual([w.items[0].ex, w.items[0].sets, w.items[0].reps], ["leg-press", 3, "6"]);
  assert.equal(F.plannedOn(s, "2026-12-04").items[0].ex, "back-squat", "Friday unchanged");
  assert.equal(s.template[1].items[0].ex, "back-squat", "template unchanged");
});

test("missed days: unlogged workouts earlier this week, and moving one to the next open day", () => {
  const s = plan(F.DEFAULT_SETTINGS);
  assert.deepEqual(F.missed(s, "2026-12-02"), ["2026-11-30"]);
  s.log.push({ id: 1, date: "2026-11-30", planDate: "2026-11-30", title: "Full body A", items: [] });
  assert.deepEqual(F.missed(s, "2026-12-02"), [], "logged, so not missed");
  s.log = [];
  assert.equal(F.nextOpenDay(s, "2026-12-02"), "2026-12-03", "Thursday is free");
  assert.equal(F.rollForward(s, "2026-11-30", "2026-12-02"), "2026-12-03");
  assert.equal(F.plannedOn(s, "2026-12-03").title, "Full body A");
  assert.deepEqual(F.missed(s, "2026-12-02"), []);
});

test("missed days: nothing to roll to when the rest of the week is full", () => {
  const s = plan({ goal: "strength", weekdays: [1, 3, 4, 5, 6], equipment: "gym", minutes: 45 });
  assert.equal(F.nextOpenDay(s, "2026-12-03"), null);
  assert.equal(F.rollForward(s, "2026-11-30", "2026-12-03"), null);
});

/* ---------- log, progression, bests ---------- */

const LOG = [
  { id: 1, date: "2026-11-16", items: [{ ex: "bench-press", sets: [{ reps: 6, weight: 135 }, { reps: 6, weight: 135 }, { reps: 6, weight: 135 }] }] },
  { id: 2, date: "2026-11-23", items: [{ ex: "bench-press", sets: [{ reps: 6, weight: 140 }, { reps: 5, weight: 140 }, { reps: 4, weight: 140 }] },
    { ex: "back-squat", sets: [{ reps: 6, weight: 185 }, { reps: 6, weight: 185 }, { reps: 6, weight: 185 }] },
    { ex: "run", minutes: 30, distance: 3.1 }] },
  { id: 3, date: "2026-11-25", items: [{ ex: "run", minutes: 45, distance: 4 }, { ex: "push-up", sets: [{ reps: 20, weight: 0 }, { reps: 15, weight: 0 }] }] }
];

test("progression: hit every target rep → add weight (5 lb upper, 10 lb squat); missed reps → repeat", () => {
  assert.deepEqual(F.suggest(LOG, "back-squat", "6"), { last: "3×6 @ 185 lb", weight: 195, up: true });
  assert.deepEqual(F.suggest(LOG, "bench-press", "6"), { last: "3×6/5/4 @ 140 lb", weight: 140, up: false });
  assert.deepEqual(F.suggest(LOG, "bench-press", "6", "2026-11-20"), { last: "3×6 @ 135 lb", weight: 140, up: true }, "history before a date");
  assert.equal(F.suggest(LOG, "deadlift", "6"), null, "no history");
  assert.deepEqual(F.suggest(LOG, "push-up", "10"), { last: "2×20/15", weight: null, up: false }, "bodyweight: no weight to suggest");
});

test("personal bests: heaviest set, longest run by distance and by time", () => {
  const b = F.bests(LOG);
  assert.deepEqual([b["bench-press"].weight, b["bench-press"].reps, b["bench-press"].date], [140, 6, "2026-11-23"]);
  assert.equal(b["back-squat"].weight, 185);
  assert.deepEqual([b.run.distance, b.run.minutes], [4, 45]);
  assert.deepEqual([b["push-up"].weight, b["push-up"].reps], [0, 20]);
});

test("week stats: planned vs done, sets and cardio minutes", () => {
  const s = plan(F.DEFAULT_SETTINGS, { log: [
    { id: 1, date: "2026-11-30", items: [{ ex: "bench-press", sets: [{ reps: 6, weight: 135 }, { reps: 6, weight: 135 }] }] },
    { id: 2, date: "2026-12-01", items: [{ ex: "run", minutes: 25, distance: 2 }] },
    { id: 3, date: "2026-11-20", items: [{ ex: "run", minutes: 99 }] }
  ] });
  assert.deepEqual(F.weekStats(s, "2026-12-02"), { planned: 3, done: 2, sets: 2, cardio: 25 });
});

test("draft from plan: one row per planned set with target reps and the suggested weight", () => {
  const s = plan(F.DEFAULT_SETTINGS, { log: LOG });
  const d = F.draftFromPlan(s, "2026-11-30");
  assert.deepEqual([d.date, d.planDate, d.title], ["2026-11-30", "2026-11-30", "Full body A"]);
  const squat = d.items.find(i => i.ex === "back-squat"), bench = d.items.find(i => i.ex === "bench-press");
  assert.deepEqual(squat.sets, [{ reps: 6, weight: 195 }, { reps: 6, weight: 195 }, { reps: 6, weight: 195 }]);
  assert.equal(bench.sets[0].weight, 140);
  assert.deepEqual(d.items.find(i => i.ex === "plank").sets[0], { reps: 30, weight: "" });
  assert.equal(F.draftFromPlan(s, "2026-12-01"), null, "rest day");
});

/* ---------- saved state ---------- */

test("saved state: missing parts are filled with defaults; the default is a labeled example", () => {
  const d = F.defaultState();
  assert.equal(d.example, true);
  assert.deepEqual(Object.keys(d.template).map(Number), [1, 3, 5]);
  const old = F.normalize({ settings: { goal: "fitness" }, log: [{ id: 1, date: "2026-11-30", items: [] }] });
  assert.equal(old.settings.goal, "fitness");
  assert.equal(old.settings.minutes, 45);
  assert.equal(old.template[1].title, "Full body A");
  assert.equal(old.log.length, 1);
  assert.deepEqual(F.normalize(null), d);
});
