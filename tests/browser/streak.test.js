// Browser tests for the Streak habit tracker (pages/streak.html). Run: npm run test:browser
const test = require("node:test");
const assert = require("node:assert/strict");
const { startServer, launch, openPage, hasSideScroll, PHONE } = require("./helpers");

let server, browser;
test.before(async () => { server = await startServer(); browser = await launch(); });
test.after(async () => { await browser?.close(); await server?.close(); });

async function streakPage(opts) {
  const page = await openPage(browser, server.url, opts);
  await page.goto(server.url + "/pages/streak.html");
  await page.waitForSelector("article.card");
  return page;
}
const card = (page, name) => page.locator("article.card", { has: page.locator("h3", { hasText: name }) });
const names = page => page.locator("article.card h3").allInnerTexts();

test("starts with two clearly labeled example habits and a calendar", async () => {
  const page = await streakPage();
  assert.equal(await page.locator("#exampleNote").isVisible(), true);
  assert.deepEqual(await names(page), ["Work out", "No drinking"]);
  assert.equal(await card(page, "Work out").locator(".chip").innerText(), "2× a week");
  assert.equal(await card(page, "No drinking").locator(".strip button").count(), 14);
  assert.equal(await page.locator("#detail").isVisible(), true);
  assert.ok(await page.locator("#detail .heat button").count() > 150);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test("ticking today updates the button and the summary, and survives a reload", async () => {
  const page = await streakPage();
  const btn = card(page, "No drinking").locator(".today");
  assert.equal(await btn.getAttribute("aria-pressed"), "false");
  const before = Number(await card(page, "No drinking").locator(".streak b").innerText());
  await btn.click();
  assert.equal(await card(page, "No drinking").locator(".today").getAttribute("aria-pressed"), "true");
  assert.equal(await card(page, "No drinking").locator(".today").innerText(), "Clear today ✓");
  assert.equal(Number(await card(page, "No drinking").locator(".streak b").innerText()), before + 1);
  await page.reload();
  await page.waitForSelector("article.card");
  assert.equal(await card(page, "No drinking").locator(".today").getAttribute("aria-pressed"), "true");
  await page.context().close();
});

test("a past day in the 14-day strip can be ticked and cleared", async () => {
  const page = await streakPage();
  await page.click("#clearEx");
  await page.fill("#hname", "Stretch");
  await page.click("#add button[type=submit]");
  const day = card(page, "Stretch").locator(".strip button").nth(10);
  await day.click();
  assert.equal(await card(page, "Stretch").locator(".strip button").nth(10).getAttribute("aria-pressed"), "true");
  await card(page, "Stretch").locator(".strip button").nth(10).click();
  assert.equal(await card(page, "Stretch").locator(".strip button").nth(10).getAttribute("aria-pressed"), "false");
  await page.context().close();
});

test("adding a habit with a weekly goal replaces the examples", async () => {
  const page = await streakPage();
  await page.fill("#hname", "Gym");
  await page.click('label:has(#afreq-week)');
  await page.selectOption("#an", "3");
  await page.click("#add button[type=submit]");
  assert.equal(await page.locator("#exampleNote").isVisible(), false);
  assert.deepEqual(await names(page), ["Gym"]);
  assert.equal(await card(page, "Gym").locator(".chip").innerText(), "3× a week");
  assert.match(await card(page, "Gym").locator(".wkline").innerText(), /This week: 0 of 3/);
  assert.equal(await page.isChecked("#afreq-daily"), true, "the form goes back to every day");
  await page.context().close();
});

test("a quit habit goes in the Quitting column", async () => {
  const page = await streakPage();
  await page.fill("#hname", "No soda");
  await page.click('label:has(#kind-quit)');
  await page.click("#add button[type=submit]");
  assert.deepEqual(await page.locator("#list-quit article h3").allInnerTexts(), ["No soda"]);
  assert.equal(await page.locator("#list-build article").count(), 0);
  await page.context().close();
});

test("edit renames a habit and changes it to set weekdays", async () => {
  const page = await streakPage();
  await card(page, "Work out").locator('[data-act="edit"]').click();
  await page.fill("#rn", "Lift");
  await page.click('#dlg label:has(#efreq-days)');
  await page.click('#dlg label:has(#ed1)');   // Monday off (it starts checked)
  await page.click('#dlg button[value="ok"]');
  assert.equal(await card(page, "Lift").locator(".chip").innerText(), "Wed · Fri");
  assert.equal(await page.locator("#dlg").evaluate(d => d.open), false);
  await page.context().close();
});

test("delete asks first, and Keep it changes nothing", async () => {
  const page = await streakPage();
  await card(page, "No drinking").locator('[data-act="del"]').click();
  await page.click('#dlg button[value="cancel"]');
  assert.equal(await page.locator("article.card").count(), 2);
  await card(page, "No drinking").locator('[data-act="del"]').click();
  await page.click('#dlg button[value="ok"]');
  assert.deepEqual(await names(page), ["Work out"]);
  await page.context().close();
});

test("quick add skips names already on the list", async () => {
  const page = await streakPage();
  await page.click('#quick [data-n="Work out"]');
  assert.deepEqual(await names(page), ["Work out"]);
  assert.equal(await page.locator('#quick [data-n="Work out"]').count(), 0);
  await page.context().close();
});

test("fits a phone screen", async () => {
  const page = await streakPage({ viewport: PHONE });
  assert.equal(await hasSideScroll(page), false);
  await page.context().close();
});

test("sync: signed in, the habits save to Supabase as page \"streak\"", async () => {
  const page = await streakPage({ fakeSupabase: { signedIn: true } });
  await page.waitForFunction(() => window.__upserts.length >= 1);
  const row = await page.evaluate(() => window.__upserts[0]);
  assert.equal(row.page, "streak");
  assert.ok(Array.isArray(row.data.habits));
  await page.context().close();
});

test("sync: habits from another device replace this device's", async () => {
  const remote = { habits: [{ id: "r1", name: "Read", kind: "build", sched: "daily", created: "2026-12-01", order: 1, days: {} }] };
  const page = await streakPage({ fakeSupabase: { signedIn: true, remote } });
  await page.waitForFunction(() => [...document.querySelectorAll("article.card h3")].map(h => h.textContent).join() === "Read");
  assert.equal(await page.locator("#exampleNote").isVisible(), false);
  await page.context().close();
});
