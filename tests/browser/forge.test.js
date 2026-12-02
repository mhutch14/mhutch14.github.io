// Browser tests for the Forge workout page (pages/forge.html). The clock is fixed to
// Wed Dec 2, 2026 (week of Sun 11/29). All workout data is made up.
// Run: npm run test:browser
const test = require("node:test");
const assert = require("node:assert/strict");
const { startServer, launch, openPage, hasSideScroll, PHONE } = require("./helpers");

let server, browser;
test.before(async () => { server = await startServer(); browser = await launch(); });
test.after(async () => { await browser?.close(); await server?.close(); });

const KEY = "forge.state.v1";
async function forgePage(opts = {}, saved = null) {
  const page = await openPage(browser, server.url, opts);
  await page.clock.setFixedTime(new Date(2026, 11, 2, 12, 0));
  if (saved) await page.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [KEY, JSON.stringify(saved)]);
  await page.goto(server.url + "/pages/forge.html");
  await page.waitForSelector("#days .day");
  return page;
}
const day = (page, date) => page.locator(`#days .day[data-date="${date}"]`);
// a saved plan that started Monday 11/30: Mon/Wed/Fri full body, gym, 45 min
function savedPlan(extra = {}) {
  return Object.assign({ v: 1, example: false, startDate: "2026-11-30",
    settings: { goal: "strength", weekdays: [1, 3, 5], equipment: "gym", minutes: 45 }, overrides: {}, log: [] }, extra);
}

test("first visit: a labeled example plan, nothing marked missed", async () => {
  const page = await forgePage();
  assert.ok(await page.locator("#exampleNote").isVisible());
  assert.match(await page.locator("#weekName").innerText(), /This week · 11\/29 – 12\/5/);
  assert.equal(await day(page, "2026-11-30").locator("h3").innerText(), "Rest", "plan starts today");
  assert.equal(await day(page, "2026-12-02").locator("h3").innerText(), "Full body B");
  assert.equal(await page.locator("#missed").isVisible(), false);
  assert.equal(await page.locator("#days .day.today").count(), 1);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test("plan setup: preview, then the new plan fills this week and the example note goes away", async () => {
  const page = await forgePage();
  await page.click("#t-setup");
  await page.selectOption("#suGoal", "weightloss");
  await page.selectOption("#suEquip", "none");
  for (const d of ["Mon", "Wed", "Thu", "Sat"]) {
    const box = page.locator(`#suDays label:has-text("${d}") input`);
    if (!(await box.isChecked())) await page.click(`#suDays label:has-text("${d}")`);
  }
  await page.click('#suDays label:has-text("Fri")');   // was on in the example
  assert.match(await page.locator("#suPreview").innerText(), /Full-body circuit[\s\S]*Cardio/);
  await page.click('#setup button[type="submit"]');
  await page.click("#t-week");
  assert.equal(await page.locator("#exampleNote").isVisible(), false);
  // Mon/Wed/Thu/Sat → circuit, cardio, circuit, cardio; Monday is before the plan starts (today)
  assert.equal(await day(page, "2026-11-30").locator("h3").innerText(), "Rest");
  assert.equal(await day(page, "2026-12-02").locator("h3").innerText(), "Cardio");
  assert.equal(await day(page, "2026-12-03").locator("h3").innerText(), "Full-body circuit");
  assert.equal(await day(page, "2026-12-04").locator("h3").innerText(), "Rest");
  assert.doesNotMatch(await page.locator("#days").innerText(), /Barbell/, "no-equipment plan");
  await page.context().close();
});

test("missed workout: shown with a button that moves it to the next open day", async () => {
  const page = await forgePage({}, savedPlan());
  assert.match(await page.locator("#missed").innerText(), /Missed: Full body A on Mon, Nov 30/);
  await page.click('#missed button:has-text("Move to Thu")');
  assert.equal(await page.locator("#missed").isVisible(), false);
  assert.equal(await day(page, "2026-12-03").locator("h3").innerText(), "Full body A");
  assert.equal(await day(page, "2026-11-30").locator("h3").innerText(), "Rest");
  await page.context().close();
});

test("log this: pre-filled from the plan; saving marks the day done and shows in history", async () => {
  const page = await forgePage({}, savedPlan());
  await day(page, "2026-12-02").locator("[data-logplan]").click();
  assert.match(await page.locator("#logTitle").innerText(), /Full body B/);
  assert.equal(await page.inputValue("#lgDate"), "2026-12-02");
  const first = page.locator("#lgItems .item").first();
  assert.equal(await first.locator('input[data-k="reps"]').count(), 3, "3 planned sets");
  await first.locator('input[data-j="0"][data-k="weight"]').fill("185");
  await first.locator('input[data-j="1"][data-k="weight"]').fill("185");
  await first.locator('input[data-j="2"][data-k="weight"]').fill("185");
  await page.fill("#lgNote", "Felt good");
  await page.click('#logForm button[type="submit"]');
  assert.match(await page.locator("#lgMsg").innerText(), /Saved/);
  await page.click("#t-week");
  assert.ok(await day(page, "2026-12-02").locator(".done").isVisible());
  assert.match(await page.locator("#stats").innerText(), /1 \/ 3/);
  await page.click("#t-history");
  assert.match(await page.locator("#entries").innerText(), /Full body B[\s\S]*Felt good/);
  assert.match(await page.locator("#pbs").innerText(), /Romanian deadlift\s+185 lb × 6/);
  await page.context().close();
});

test("progression: after hitting all reps, next week's plan suggests more weight", async () => {
  const log = [{ id: 1, date: "2026-11-30", planDate: "2026-11-30", title: "Full body A",
    items: [{ ex: "back-squat", sets: [{ reps: 6, weight: 185 }, { reps: 6, weight: 185 }, { reps: 6, weight: 185 }] }] }];
  const page = await forgePage({}, savedPlan({ log }));
  await page.click("#nextWeek");
  const fri = await day(page, "2026-12-11").innerText();
  assert.match(fri, /Last: 3×6 @ 185 lb → try 195 lb/);
  await day(page, "2026-12-11").locator("[data-logplan]").click();
  assert.equal(await page.locator('#lgItems .item').first().locator('input[data-k="weight"]').first().inputValue(), "195");
  await page.context().close();
});

test("move and swap: change a day and an exercise for this week only", async () => {
  const page = await forgePage({}, savedPlan());
  await day(page, "2026-12-04").locator("select[data-move]").selectOption("2026-12-05");
  assert.equal(await day(page, "2026-12-05").locator("h3").innerText(), "Full body A");
  assert.equal(await day(page, "2026-12-04").locator("h3").innerText(), "Rest");
  await page.click("#editPlan");
  await day(page, "2026-12-02").locator("select[data-swap]").first().selectOption("db-romanian-deadlift");
  assert.match(await day(page, "2026-12-02").innerText(), /Dumbbell Romanian deadlift/);
  await page.click("#editPlan");   // done editing
  await page.click("#nextWeek");
  assert.doesNotMatch(await day(page, "2026-12-09").innerText(), /Dumbbell Romanian/, "next week unchanged");
  await page.context().close();
});

test("log from scratch with cardio; delete needs a second tap", async () => {
  const page = await forgePage({}, savedPlan());
  await day(page, "2026-12-01").locator("[data-logfree]").click();
  await page.fill("#lgName", "Easy run");
  await page.selectOption("#lgAdd", "run");
  await page.click("#lgAddBtn");
  await page.fill('#lgItems input[data-k="minutes"]', "30");
  await page.fill('#lgItems input[data-k="distance"]', "3.1");
  await page.click('#logForm button[type="submit"]');
  await page.click("#t-week");
  assert.match(await page.locator("#stats").innerText(), /30\s+cardio minutes/);
  await page.click("#t-history");
  assert.match(await page.locator("#pbs").innerText(), /Run\s+3.1 mi/);
  await page.click("#entries [data-del]");
  assert.equal(await page.locator("#entries .entry").count(), 1, "first tap only arms it");
  await page.click("#entries [data-del]");
  assert.match(await page.locator("#entries").innerText(), /No workouts logged yet/);
  await page.context().close();
});

test("saving an empty workout shows a message instead", async () => {
  const page = await forgePage();
  await page.click("#t-log");
  await page.click('#logForm button[type="submit"]');
  assert.match(await page.locator("#lgMsg").innerText(), /Add at least one exercise/);
  await page.context().close();
});

test("workouts survive a reload", async () => {
  const page = await forgePage({}, savedPlan());
  await day(page, "2026-12-02").locator("[data-logplan]").click();
  await page.click('#logForm button[type="submit"]');
  await page.reload(); await page.waitForSelector("#days .day");
  assert.ok(await day(page, "2026-12-02").locator(".done").isVisible());
  await page.context().close();
});

test("Forge fits a phone in dark mode", async () => {
  const page = await forgePage({ viewport: PHONE, colorScheme: "dark" }, savedPlan());
  assert.equal(await hasSideScroll(page), false);
  await day(page, "2026-12-02").locator("[data-logplan]").click();
  assert.equal(await hasSideScroll(page), false, "log form fits");
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test("sync: signed in loads the saved plan and uploads new workouts as page 'forge'", async () => {
  const remote = savedPlan({ settings: { goal: "fitness", weekdays: [2, 4], equipment: "none", minutes: 30 } });
  const page = await forgePage({ fakeSupabase: { signedIn: true, remote } });
  await page.waitForFunction(() => document.querySelector('#days .day[data-date="2026-12-01"] h3').innerText === "Full body A");
  await page.locator('#days .day[data-date="2026-12-01"] [data-logplan]').click();
  await page.click('#logForm button[type="submit"]');
  await page.waitForFunction(() => window.__upserts.some(u => u.page === "forge" && u.data.log.length === 1));
  await page.context().close();
});
