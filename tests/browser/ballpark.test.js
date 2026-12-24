// Browser tests for Ballpark, the baseball simulator (pages/ballpark.html). Run: npm run test:browser
// They use a copy of the data from before the 2027 season (fixtures/ballpark-data), because the live files change
// every day. The unit tests check the live files.
const test = require("node:test");
const path = require("node:path");
const assert = require("node:assert/strict");
const { startServer, launch, openPage, hasSideScroll, PHONE } = require("./helpers");

let server, browser;
test.before(async () => { server = await startServer(); browser = await launch(); });
test.after(async () => { await browser?.close(); await server?.close(); });

const pinned = name => path.join(__dirname, "fixtures/ballpark-data", name + ".json");
const pin = page => page.route("**/ballpark-data/*.json", route => route.fulfill({ path: pinned(route.request().url().match(/(\w+)\.json/)[1]) }));

async function ballpark(hash = "", opts) {
  const page = await openPage(browser, server.url, opts);
  await pin(page);
  await page.goto(server.url + "/pages/ballpark.html" + hash);
  await page.waitForSelector("#app:not([hidden])");
  return page;
}
const num = async (page, sel) => parseInt(await page.locator(sel).innerText(), 10);
const done = async page => { assert.deepEqual(page.problems, []); await page.context().close(); };

test("standings: 30 teams in six divisions, regrouped by league and all, remembered", async () => {
  const page = await ballpark();
  assert.match(await page.locator("#fresh").innerText(), /rosters as of|results through/);
  assert.equal(await page.locator("#tables table").count(), 6);
  assert.equal(await page.locator("#tables tbody tr").count(), 30);
  await page.click('#group [data-g="league"]');
  assert.equal(await page.locator("#tables table").count(), 2);
  assert.equal(await page.locator("#tables tr.cut").count(), 2);
  await page.click('#group [data-g="all"]');
  await page.reload(); await page.waitForSelector("#app:not([hidden])");
  assert.equal(await page.locator("#tables table").count(), 1);
  await done(page);
});

test("play out one season shows a champion, eleven series and every record", async () => {
  const page = await ballpark();
  await page.click("#playSeason");
  assert.match(await page.locator(".champ").innerText(), /win it all$/);
  assert.equal(await page.locator(".rounds div div").count(), 11);
  assert.equal(await page.locator(".mini p").count(), 30);
  assert.equal(await page.locator(".mini p b").count(), 12);
  await done(page);
});

test("team: opens from the standings, by link and by the picker; Back returns", async () => {
  const page = await ballpark();
  await page.locator('#tables [data-team="147"]').click();
  assert.match(page.url(), /#team-nyy$/);
  assert.equal(await page.locator("#teamOut h2").first().innerText(), "New York Yankees");
  await page.selectOption("#teamSel", "136");
  assert.equal(await page.locator("#teamOut h2").first().innerText(), "Seattle Mariners");
  await page.goBack();
  assert.equal(await page.locator("#teamOut h2").first().innerText(), "New York Yankees");
  await page.goBack();
  assert.equal(await page.locator("#p-standings").isVisible(), true);
  await done(page);
});

test("team: your number splits the simulated seasons into over, under and exactly", async () => {
  const page = await ballpark("#team-lad");
  await page.fill("#winLine", "60.5");
  assert.ok(await num(page, "#over") >= 97 || (await page.locator("#over").innerText()).startsWith(">"));
  assert.equal(await page.locator("#pushWrap").isVisible(), false);
  const wins = await num(page, "#teamWins");
  await page.fill("#winLine", String(wins));
  assert.equal(await page.locator("#pushWrap").isVisible(), true);
  const parts = [await num(page, "#over"), await num(page, "#under"), await num(page, "#push")];
  assert.ok(Math.abs(parts.reduce((a, b) => a + b) - 100) <= 1);
  await page.reload(); await page.waitForSelector("#app:not([hidden])");
  assert.equal(await page.inputValue("#winLine"), String(wins));
  await done(page);
});

test("matchup: teams, starters, park and home advantage change the odds; choices are remembered", async () => {
  const page = await ballpark("#matchup");
  await page.selectOption("#team0", "119"); await page.selectOption("#team1", "115");
  assert.equal(await page.inputValue("#venue"), "19", "the home team's park");
  await page.waitForFunction(() => document.querySelector(".versus").innerText.includes("Rockies"));
  const home = await num(page, "#pHome");
  assert.ok(home < 45 && home + await num(page, "#pAway") === 100);
  const runs = async () => (await page.locator("#matchOut .hint").nth(1).innerText()).match(/[\d.]+/g).slice(0, 2).map(Number).reduce((a, b) => a + b);
  const coors = await runs(), text = await page.locator("#matchOut .hint").nth(1).innerText();
  await page.selectOption("#venue", "680");
  await page.waitForFunction(t => !document.querySelectorAll("#matchOut .hint")[1].innerText.includes(t), text);
  assert.ok(await runs() < coors - 1, "fewer runs in Seattle than in Denver");
  await page.click("#swap");
  await page.waitForFunction(() => document.querySelector(".versus div:last-child").innerText.includes("Dodgers"));
  assert.ok(await num(page, "#pHome") > 55);
  await page.reload(); await page.waitForSelector(".versus");
  assert.equal(await page.inputValue("#team1"), "119");
  await done(page);
});

test("matchup: picking a player already in the lineup swaps the two", async () => {
  const page = await ballpark("#matchup");
  await page.locator("#side0 summary").click();
  const at = i => page.locator(`#side0 [data-spot="${i}"]`);
  const [first, third] = [await at(0).inputValue(), await at(2).inputValue()];
  await at(0).selectOption(third);
  assert.deepEqual([await at(0).inputValue(), await at(2).inputValue()], [third, first]);
  await done(page);
});

test("matchup: hot weather with the wind out means more runs; total runs line adds up", async () => {
  const page = await ballpark("#matchup");
  await page.fill("#totalLine", "8.5");
  const before = await num(page, "#tOver");
  await page.fill("#temp", "98"); await page.fill("#wind", "20"); await page.selectOption("#windTo", "Out To CF");
  await page.waitForTimeout(700);
  assert.equal(await page.inputValue("#totalLine"), "8.5");
  assert.ok(await num(page, "#tOver") > before + 3);
  assert.ok(Math.abs(await num(page, "#tOver") + await num(page, "#tUnder") - 100) <= 1);
  await done(page);
});

test("matchup: one game has a line score, both box scores and play by play", async () => {
  const page = await ballpark("#matchup");
  await page.click("#playGame");
  const score = (await page.locator(".score").innerText()).match(/\d+/g).map(Number);
  assert.notEqual(score[0], score[1]);
  assert.deepEqual(await page.locator(".line .t").allInnerTexts(), score.map(String));
  assert.equal(await page.locator("#oneGame .play table").count(), 4, "batting and pitching for both teams");
  await page.locator("#oneGame summary").click();
  assert.ok(await page.locator(".pbp li").count() > 50);
  await page.click("#again");
  assert.equal(await page.locator("#oneGame").isVisible(), true);
  await done(page);
});

test("games: starts on Opening Day or later, steps by day, and sends a game to the simulator", async () => {
  const page = await ballpark("#games");
  const first = await page.inputValue("#day");
  await page.click("#nextDay");
  assert.ok(await page.inputValue("#day") > first);
  assert.ok(await page.locator(".game").count() > 0);
  const names = await page.locator(".game").first().locator("p span:first-child").allInnerTexts();
  await page.locator(".game .btn").first().click();
  assert.match(page.url(), /#matchup$/);
  assert.equal(await page.locator("#team0 option:checked").innerText(), names[0]);
  assert.equal(await page.locator("#team1 option:checked").innerText(), names[1]);
  await done(page);
});

test("in season: records, final scores, saved odds and the live score show up", async () => {
  const page = await openPage(browser, server.url);
  await pin(page);
  await page.route("**/ballpark-data/season.json", async route => {
    const s = structuredClone(require(pinned("season"))), g = s.games[0]; g.push(5, 3); s.date = "2027-03-25"; s.updated = new Date().toISOString();
    s.teams.find(t => t.id === g[3]).w = 1; s.teams.find(t => t.id === g[4]).l = 1;
    await route.fulfill({ json: s });
  });
  await page.route("**/ballpark-data/log.json", route => route.fulfill({ json: { season: 2027, games: [["2027-03-24", 852583, "BOS", "SEA", "x", .61, .62, .55, .53, 7.4, 5, 3]] } }));
  await page.goto(server.url + "/pages/ballpark.html"); await page.waitForSelector("#app:not([hidden])");
  assert.match(await page.locator("#fresh").innerText(), /results through/);
  assert.match(await page.locator("#tables").innerText(), /1-0/);
  await page.click("#t-games"); await page.fill("#day", "2027-03-24");
  assert.match(await page.locator(".game").first().innerText(), /61%[\s\S]*Final, lineups in/);
  await page.click("#t-record");
  assert.match(await page.locator("#live").innerText(), /1 games? predicted[\s\S]*100\.0%/);
  await done(page);
});

test("warns when the numbers are old", async () => {
  for (const [days, warns] of [[1, false], [5, true]]) {
    const page = await openPage(browser, server.url);
    await pin(page);
    await page.route("**/ballpark-data/season.json", route => route.fulfill({ json: { ...require(pinned("season")), updated: new Date(Date.now() - days * 864e5).toISOString() } }));
    await page.goto(server.url + "/pages/ballpark.html"); await page.waitForSelector("#app:not([hidden])");
    assert.equal(/more than three days old/.test(await page.locator("#fresh").innerText()), warns);
    await done(page);
  }
});

test("says so when the data doesn't load", async () => {
  const page = await openPage(browser, server.url);
  await page.route("**/ballpark-data/**", route => route.abort());
  await page.goto(server.url + "/pages/ballpark.html");
  await page.waitForFunction(() => /didn't load/.test(document.getElementById("fresh").innerText));
  assert.equal(await page.locator("#app").isVisible(), false);
  await page.context().close();
});

test("every tab fits a phone", async () => {
  const page = await ballpark("", { viewport: PHONE });
  for (const t of ["standings", "team", "matchup", "games", "record"]) {
    await page.click("#t-" + t);
    if (t === "matchup") await page.click("#playGame");
    assert.equal(await hasSideScroll(page), false, t);
  }
  await done(page);
});
