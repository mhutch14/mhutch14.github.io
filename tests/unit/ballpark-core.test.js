// Unit tests for pages/ballpark-core.js, the browser copy of the Python baseball simulator.
// fixtures/ballpark-check.json holds games worked out by the Python engine, with the model it used.
// Run: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const B = require("../../pages/ballpark-core.js");
const check = require("./fixtures/ballpark-check.json");
const C = B.load(check.model);
const live = require("../../pages/ballpark-data/model.json"), season = require("../../pages/ballpark-data/season.json");
const M = B.load(live);

const ids = s => s.split(" ").map(Number);
const asGame = g => ({ away: { team: g.away_id, lineup: ids(g.away_lineup), starter: g.away_sp }, home: { team: g.home_id, lineup: ids(g.home_lineup), starter: g.home_sp },
  venue: g.venue_id, temp: g.temp, wind: g.wind, windTo: g.wind_to });
const G = asGame(check.games[0]), X = B.prepare(C, G);

test("prepare gives every batter the same chances as the Python engine, in any weather", () => {
  for (const g of check.games) {
    const x = B.prepare(C, asGame(g));
    x.chances.forEach((side, s) => side.forEach((role, r) => role.forEach((p, i) => {
      assert.ok(Math.abs(p.reduce((a, b) => a + b) - 1) < 1e-9);
      p.forEach((v, k) => assert.ok(Math.abs(v - g.chances[s][r][i][k]) < 2e-4, `outcome ${k}`));
    })));
    [0, 1].forEach(s => { assert.ok(Math.abs(x.bf[s] - g.bf[s]) < .01); assert.ok(Math.abs(x.running[s] - g.running[s]) < .001); });
  }
});

test("simulated games come out like the Python engine's: win odds, runs and spread", () => {
  const n = 100000;
  let z2 = 0;
  for (const g of check.games) {
    const r = B.simulate(C, B.prepare(C, asGame(g)), n, 5);
    z2 += (r.pHome - g.p) ** 2 / (.25 / n + .25 / check.sims);
    [0, 1].forEach(s => {
      assert.ok(Math.abs(r.mean[s] - g.runs[s]) < .07, "average runs");
      const sd = Math.sqrt(r.runs[s].reduce((t, p, k) => t + p * (k - r.mean[s]) ** 2, 0));
      assert.ok(Math.abs(sd - g.sd[s]) < .06, "spread of runs");
    });
  }
  assert.ok(z2 / check.games.length < 2.2, `win odds differ by more than luck: ${z2 / check.games.length}`);
});

test("the same seed gives the same games, and the summary adds up", () => {
  const a = B.simulate(C, X, 3000, 1), b = B.simulate(C, X, 3000, 1);
  assert.deepEqual(a.list, b.list);
  const total = l => l.reduce((x, y) => x + y, 0);
  assert.ok(Math.abs(total(a.list.map(x => x.p)) - 1) < 1e-9 && Math.abs(total(a.total) - 1) < 1e-9);
  assert.ok(a.list.every(x => x.home !== x.away), "no ties");
  assert.ok(Math.abs(a.by(1, 1) + a.by(0, 1) - 1) < 1e-9 && a.by(1, 2) < a.by(1, 1));
});

test("no home advantage: swapping the sides swaps the chances", () => {
  const g = { ...G, neutral: true }, a = B.prepare(C, g), b = B.prepare(C, { ...g, away: g.home, home: g.away });
  a.chances[0].flat(2).forEach((p, i) => assert.ok(Math.abs(p - b.chances[1].flat(2)[i]) < 1e-12));
});

test("one game: box score, line score and plays agree", () => {
  for (let seed = 0; seed < 300; seed++) {
    const g = B.playOne(C, X, seed), final = [g.away, g.home], sum = (l, k) => l.reduce((t, x) => t + x[k], 0);
    [0, 1].forEach(s => {
      assert.equal(sum(g.bat[s], "R"), final[s]);
      assert.equal(g.line[s].reduce((a, b) => a + b, 0), final[s]);
      assert.equal(sum(g.pit[1 - s], "R"), final[s]);
      assert.equal(sum(g.bat[s], "H"), sum(g.pit[1 - s], "H"));
      assert.ok(sum(g.bat[s], "RBI") <= final[s]);
    });
    assert.equal(sum(g.pit[1], "outs"), 3 * g.innings, "the away team always bats to the end");
    assert.deepEqual(g.plays.at(-1).score, final);
    assert.ok(g.innings >= 9 && g.home !== g.away);
  }
});

test("runners take the natural base", () => {
  assert.deepEqual(B.move(6, 7, 0, 0, 0, 4), [4, 4, 4, 4]);      // grand slam
  assert.deepEqual(B.move(3, 2, 0, 1, 0, 1), [1, 0, 4, 0]);      // single scores the runner from second
  assert.deepEqual(B.move(7, 1, 0, 0, 2, 0), [0, 0, 0, 0]);      // double play
  assert.deepEqual(B.move(1, 7, 1, 7, 1, 1), [1, 2, 3, 4]);      // bases-loaded walk
});

test("positions gives each hitter a different one", () => {
  for (const t of M.teams) assert.deepEqual([...B.positions(M, t.lineup)].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
});

test("bullpen: three best arms late, the others before that", () => {
  assert.deepEqual(B.penWeights(5, 3), [[1 / 3, 1 / 3, 1 / 3, 0, 0], [0, 0, 0, .5, .5]]);
  assert.deepEqual(B.penWeights(2, 3), [[.5, .5], [.5, .5]]);
});

test("odds: blend, series and over/under", () => {
  assert.equal(B.blend(M, .5, .5), .5);
  assert.ok(B.blend(M, .6, .6) > .6, "stretched away from even");
  assert.ok(Math.abs(B.seriesChance([.6, .6, .6]) - .648) < 1e-12);
  assert.ok(Math.abs(B.seriesChance([.5, .5, .5, .5, .5, .5, .5]) - .5) < 1e-12);
  const t = { from: 80, count: [1, 2, 1] };
  assert.deepEqual(B.overUnder(t, 81), { over: .25, push: .5, under: .25 });
  assert.deepEqual(B.overUnder(t, 80.5), { over: .75, push: 0, under: .25 });
});

test("slash line from chances", () => {
  const s = B.slash([.2, .1, 0, .15, .05, 0, .05, .45]);
  assert.ok(Math.abs(s.avg - .25 / .9) < 1e-12 && Math.abs(s.obp - .35) < 1e-12 && Math.abs(s.slg - .45 / .9) < 1e-12 && Math.abs(s.hr600 - 30) < 1e-9);
});

test("a played season has 162 games a team, a full bracket and one champion", () => {
  const per = {}; season.games.forEach(g => [g[3], g[4]].forEach(t => { per[t] = (per[t] || 0) + 1; }));
  const r = B.playSeason(season, 3);
  r.teams.forEach(t => assert.equal(t.w + t.l, per[t.id]));
  assert.equal(r.divisionWinners.length, 6); assert.equal(new Set(r.playoffs).size, 12); assert.equal(r.rounds.length, 11);
  assert.equal(r.rounds.at(-1).winner, r.champion);
  assert.deepEqual(B.playSeason(season, 3), r);
  const done = { ...season, byId: undefined, games: season.games.map(g => [...g.slice(0, 5), 5, 2]) }, home = {};
  done.games.forEach(g => { home[g[3]] = (home[g[3]] || 0) + 1; });
  B.playSeason(done, 1).teams.forEach(t => assert.equal(t.w, home[t.id], "finished games keep their result"));
});

test("many played seasons average out to the projected wins and title odds", () => {
  const n = 400, wins = {}, titles = {};
  for (let i = 0; i < n; i++) { const r = B.playSeason(season, i); r.teams.forEach(t => { wins[t.id] = (wins[t.id] || 0) + t.w / n; }); titles[r.champion] = (titles[r.champion] || 0) + 1 / n; }
  season.teams.forEach(t => { assert.ok(Math.abs(wins[t.id] - t.wins) < 2, `${t.id}: ${wins[t.id]} vs ${t.wins}`); assert.ok(Math.abs((titles[t.id] || 0) - t.title) < .08); });
});

test("scoreLog counts finished games only", () => {
  const row = (p, ...score) => ["2027-04-01", 1, "BOS", "SEA", "x", p, p, .5, .53, 8, ...score];
  assert.deepEqual(B.scoreLog([row(.6)]), { n: 0, waiting: 1 });
  const r = B.scoreLog([row(.6, 5, 2), row(.6, 1, 2), row(.6)]);
  assert.equal(r.n, 2); assert.equal(r.waiting, 1); assert.equal(r.ours.right, .5);
  assert.ok(Math.abs(r.ours.logLoss + (Math.log(.6) + Math.log(.4)) / 2) < 1e-12);
});

test("the published data is complete: 30 teams, full lineups, every game's teams known, odds that add up", () => {
  assert.equal(M.teams.length, 30); assert.equal(season.teams.length, 30);
  for (const t of M.teams) {
    assert.equal(new Set(t.lineup).size, 9); assert.ok(t.starters.length >= 5 && t.pen.length >= 3); assert.ok(M.parks[t.venue] && B.NAMES[t.id]);
    [...t.lineup, ...t.bench].forEach(i => assert.equal(M.players[i].bat.length, 8));
    [...t.starters, ...t.pen].forEach(i => assert.equal(M.players[i].pit.length, 8));
  }
  for (const g of season.games) assert.ok(M.team[g[3]] && M.team[g[4]]);
  const total = k => season.teams.reduce((s, t) => s + t[k], 0);
  assert.ok(Math.abs(total("title") - 1) < .01 && Math.abs(total("pennant") - 2) < .01 && Math.abs(total("playoffs") - 12) < .01 && Math.abs(total("division") - 6) < .01);
  const ranks = Object.values(B.ranks(M)).map(r => r.lineup.rank).sort((a, b) => a - b);
  assert.deepEqual(ranks, Array.from({ length: 30 }, (_, i) => i + 1));
});

test("the published data holds no betting lines and no real season stats", () => {
  const keys = new Set(Object.values(live.players).flatMap(p => Object.keys(p)));
  assert.deepEqual([...keys].filter(k => !["n", "b", "t", "bat", "fit", "share", "gl", "fr", "ca", "ru", "pit", "bf", "start"].includes(k)), []);
});
