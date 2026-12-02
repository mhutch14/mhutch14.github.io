// Browser tests for the Waypoint travel card page (pages/waypoint.html).
// Run: npm run test:browser
const test = require("node:test");
const assert = require("node:assert/strict");
const { startServer, launch, openPage, hasSideScroll, PHONE } = require("./helpers");

let server, browser;
test.before(async () => { server = await startServer(); browser = await launch(); });
test.after(async () => { await browser?.close(); await server?.close(); });

async function wpPage(opts) {
  const page = await openPage(browser, server.url, opts);
  await page.clock.setFixedTime(new Date(2026, 11, 2, 12, 0));
  await page.goto(server.url + "/pages/waypoint.html");
  await page.waitForSelector("#results .result");
  return page;
}
const names = page => page.locator("#results .result h3").allInnerTexts();

test("shows the data date and a not-financial-advice note", async () => {
  const page = await wpPage();
  const n = await page.locator("#notice").innerText();
  assert.match(n, /last checked Dec 2, 2026 on the banks' own pages, except items marked Unconfirmed/);
  assert.match(n, /not financial advice/);
  assert.equal(await page.locator("#notice.old").count(), 0);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test("data older than about 6 months is flagged", async () => {
  const page = await openPage(browser, server.url);
  await page.clock.setFixedTime(new Date(2027, 6, 1, 12, 0));
  await page.goto(server.url + "/pages/waypoint.html");
  assert.match(await page.locator("#notice").innerText(), /may be out of date/);
  assert.equal(await page.locator("#notice.old").count(), 1);
  await page.context().close();
});

test("picker: starts with example spending and shows the top 3 with reasons", async () => {
  const page = await wpPage();
  assert.equal(await page.inputValue('input[name="dining"]'), "400");
  assert.equal((await names(page)).length, 3);
  const first = await page.locator("#results .result").first().innerText();
  assert.match(first, /a year after the fee/);
  assert.match(first, /points a year from your spending/);
  assert.match(first, /Check on .+'s page/);
  await page.context().close();
});

test("picker: picking an airline moves cards that reach it to the top", async () => {
  const page = await wpPage();
  await page.click('#airChips label:has-text("American Airlines")');
  await page.waitForFunction(() => /Reaches American Airlines/.test(document.querySelector("#results .result").innerText));
  const top = await page.locator("#results .result").first().innerText();
  assert.match(top, /Reaches American Airlines/);
  assert.match(top, /Citi|Bilt|AAdvantage/);
  await page.context().close();
});

test("picker: $0 fee limit only shows no-fee cards; show all lists the rest", async () => {
  const page = await wpPage();
  await page.selectOption('select[name="feeMax"]', "0");
  await page.waitForFunction(() => document.querySelectorAll("#results .result").length >= 1);
  const texts = await page.locator("#results .result").allInnerTexts();
  assert.ok(texts.every(t => /No annual fee/.test(t)));
  await page.selectOption('select[name="feeMax"]', "99999");
  await page.click("#showAll");
  assert.ok((await names(page)).length >= 12);
  await page.context().close();
});

test("picker: 5+ recent cards warns about Chase's 5/24 rule", async () => {
  const page = await wpPage();
  await page.selectOption('select[name="feeMax"]', "99999");
  await page.fill('input[name="recentCards"]', "6");
  await page.click("#showAll");
  await page.waitForFunction(() => /5\/24/.test(document.querySelector("#results").innerText));
  const chase = page.locator('#results .result:has(h3:text-matches("Chase Sapphire"))');
  assert.match(await chase.first().innerText(), /5\/24/);
  await page.context().close();
});

test("picker: answers are remembered in this browser, and Clear answers resets them", async () => {
  const page = await wpPage();
  await page.fill('input[name="dining"]', "999");
  await page.click('#airChips label:has-text("Delta")');
  await page.reload(); await page.waitForSelector("#results .result");
  assert.equal(await page.inputValue('input[name="dining"]'), "999");
  assert.ok(await page.isChecked('#airChips input[value="delta"]'));
  await page.click("#reset");
  assert.equal(await page.inputValue('input[name="dining"]'), "400");
  assert.equal(await page.isChecked('#airChips input[value="delta"]'), false);
  await page.context().close();
});

test("compare: table of all cards, filtered by bank", async () => {
  const page = await wpPage();
  await page.click("#t-compare");
  assert.ok(await page.locator("#p-compare").isVisible());
  const all = await page.locator("#cmpTable tbody tr").count();
  assert.ok(all >= 12);
  await page.click('#bankChips label:has-text("Capital One")');
  const rows = await page.locator("#cmpTable tbody tr td:first-child a").allInnerTexts();
  assert.deepEqual(rows, ["Capital One Venture", "Capital One Venture X"]);
  assert.ok(await page.locator('#cmpTable tr[data-card="bilt-blue"] .badge').count() === 0, "filtered out");
  await page.click('#bankChips label:has-text("Capital One")');
  assert.equal(await page.locator("#cmpTable tbody tr").count(), all);
  await page.context().close();
});

test("airlines: American shows Citi transfers and the AAdvantage card", async () => {
  const page = await wpPage();
  await page.click("#t-air");
  await page.selectOption("#airSelect", "american");
  const out = await page.locator("#airOut").innerText();
  assert.match(out, /Citi ThankYou/);
  assert.doesNotMatch(out, /Bilt Rewards/);
  assert.doesNotMatch(out, /Chase Ultimate Rewards/);
  assert.match(out, /AAdvantage Platinum Select/);
  await page.selectOption("#airSelect", "emirates");
  assert.match(await page.locator('#airOut .row[data-program="capone"]').innerText(), /750/);
  await page.context().close();
});

test("Waypoint fits a phone in dark mode", async () => {
  const page = await wpPage({ viewport: PHONE, colorScheme: "dark" });
  assert.equal(await hasSideScroll(page), false);
  await page.click("#t-compare");
  assert.equal(await hasSideScroll(page), false, "wide table scrolls inside its box, not the page");
  assert.deepEqual(page.problems, []);
  await page.context().close();
});
