// Unit tests for pages/meal-plan-core.js (Mise: Quick Week Meal Plan data and grocery list).
// Run: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../../pages/meal-plan-core.js");

test("the week has 7 days, each with a dinner of 30 minutes or less", () => {
  assert.equal(M.WEEK.length, 7);
  assert.deepEqual(M.WEEK.map(w => w[0]), ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
  for (const [day, , , dinner] of M.WEEK) assert.ok(dinner[1] > 0 && dinner[1] <= 30, `${day} dinner is ${dinner[1]} min`);
});

test("every dinner has a recipe with ingredients and steps", () => {
  for (const [day, , , dinner] of M.WEEK) {
    const r = M.RECIPES.find(x => x.day === day);
    assert.ok(r, `${day} has a recipe`);
    assert.equal(r.name, dinner[0], `${day} recipe matches the table`);
    assert.equal(r.mins, dinner[1]);
    assert.ok(r.ing.length && r.steps.length);
  }
});

test("Sunday prep has steps with times", () => {
  assert.ok(M.PREP.length >= 3);
  assert.ok(M.PREP.every(([title, time, text]) => title && time && text));
});

test("grocery items: unique ids in list order, unique names, pantry staples flagged", () => {
  const it = M.items();
  assert.equal(it.length, 50);
  assert.deepEqual(it.slice(0, 2).map(x => x.id), ["g0", "g1"], "ids saved checkmarks rely on");
  assert.equal(it[it.length - 1].id, "g49");
  assert.equal(new Set(it.map(x => x.name.toLowerCase())).size, it.length, "no duplicate items");
  assert.ok(it.filter(x => x.pantry).every(x => x.aisle === "Pantry staples"));
  assert.equal(it.filter(x => x.aisle === "Pantry staples").length, it.filter(x => x.pantry).length);
});

test("progress: counts checked items, and leaves pantry items out when hidden", () => {
  const pantry = M.items().filter(x => x.pantry).map(x => x.id);
  assert.deepEqual(M.progress({}, false), { got: 0, total: 50, pct: 0 });
  assert.deepEqual(M.progress({ g0: true, g1: true, g2: false }, false), { got: 2, total: 50, pct: 4 });
  const p = M.progress({ g0: true, [pantry[0]]: true }, true);
  assert.deepEqual([p.got, p.total], [1, 50 - pantry.length], "checked pantry item doesn't count while hidden");
  const all = Object.fromEntries(M.items().map(x => [x.id, true]));
  assert.equal(M.progress(all, false).pct, 100);
});

test("copy text: unchecked items grouped by aisle, with quantities", () => {
  const text = M.copyText({ g0: true }, false);
  const lines = text.split("\n");
  assert.equal(lines[0], "PRODUCE");
  assert.ok(!text.includes(`- ${M.items()[0].name} `), "checked item left out");
  assert.ok(text.includes(`- ${M.items()[1].name} (${M.items()[1].qty})`));
  assert.ok(text.includes("PANTRY STAPLES"));
  assert.ok(!M.copyText({}, true).includes("PANTRY STAPLES"), "hidden pantry left out");
});

test("copy text: an aisle disappears when it's all checked; all done gives a message", () => {
  const produce = M.items().filter(x => x.aisle === M.LIST[0][0]).map(x => x.id);
  assert.ok(!M.copyText(Object.fromEntries(produce.map(id => [id, true])), false).startsWith("PRODUCE"));
  const all = Object.fromEntries(M.items().map(x => [x.id, true]));
  assert.equal(M.copyText(all, false), "Everything is checked off.");
  const allButPantry = Object.fromEntries(M.items().filter(x => !x.pantry).map(x => [x.id, true]));
  assert.equal(M.copyText(allButPantry, true), "Everything is checked off.");
});
