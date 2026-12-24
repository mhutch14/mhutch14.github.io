/*
 * ballpark-core.js: the baseball simulator behind pages/ballpark.html, with no DOM access.
 *
 * A browser copy of the Python engine in github.com/mhutch14/sports-sim (sim/setup.py, sim/engine.py,
 * sim/boxscore.py, season.py). The Python code is the original: change it there first, then here.
 * tests/unit/ballpark-core.test.js checks this copy against games worked out by the Python one
 * (tests/unit/fixtures/ballpark-check.json, written by `python -m sportsim.mlb.website --check`).
 *
 * How a game works:
 *   prepare()   lineups, pitchers, park and weather -> chances of the eight outcomes for every
 *               batter against the starter, the best relievers and the rest of the bullpen
 *   simulate()  plays the game thousands of times, one plate appearance at a time
 *   playOne()   plays it once and keeps every play, for the box score
 *
 * model = ballpark-data/model.json, season = ballpark-data/season.json.
 * A game: { away: side, home: side, venue, temp?, wind?, windTo?, neutral? } and
 * a side: { team, lineup: [nine player ids], starter: id }. Sides are 0 = away, 1 = home.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.BallparkCore = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SO = 0, BB = 1, HBP = 2, B1 = 3, B2 = 4, B3 = 5, HR = 6, OUT = 7;     // outcomes, in the model's order
  const POS = ["C", "1B", "2B", "3B", "SS", "LF", "CF", "RF", "DH"];
  /** MLB team id -> [place, nickname]. */
  const NAMES = { 108: ["Los Angeles", "Angels"], 109: ["Arizona", "Diamondbacks"], 110: ["Baltimore", "Orioles"], 111: ["Boston", "Red Sox"],
    112: ["Chicago", "Cubs"], 113: ["Cincinnati", "Reds"], 114: ["Cleveland", "Guardians"], 115: ["Colorado", "Rockies"], 116: ["Detroit", "Tigers"],
    117: ["Houston", "Astros"], 118: ["Kansas City", "Royals"], 119: ["Los Angeles", "Dodgers"], 120: ["Washington", "Nationals"], 121: ["New York", "Mets"],
    133: ["", "Athletics"], 134: ["Pittsburgh", "Pirates"], 135: ["San Diego", "Padres"], 136: ["Seattle", "Mariners"], 137: ["San Francisco", "Giants"],
    138: ["St. Louis", "Cardinals"], 139: ["Tampa Bay", "Rays"], 140: ["Texas", "Rangers"], 141: ["Toronto", "Blue Jays"], 142: ["Minnesota", "Twins"],
    143: ["Philadelphia", "Phillies"], 144: ["Atlanta", "Braves"], 145: ["Chicago", "White Sox"], 146: ["Miami", "Marlins"], 147: ["New York", "Yankees"],
    158: ["Milwaukee", "Brewers"] };
  const SLOTS = 4096, MAX_PA = 400, MAX_RUNS = 40;
  const SWITCH_LEFT = 0.72;                       // how often switch hitters bat left, when the pitchers are unknown
  const WOBA = [0, .69, .72, .88, 1.25, 1.58, 2.03, 0];
  const sum = a => { let t = 0; for (const x of a) t += x; return t; };

  /* ---------- random numbers: same seed, same games ---------- */
  function random(seed) {
    let a = 0x9e3779b9 ^ seed, b = 0x243f6a88, c = 0xb7e15162, d = 1;
    const next = () => {
      const t = (a + b | 0) + d | 0; d = d + 1 | 0;
      a = b ^ b >>> 9; b = c + (c << 3) | 0; c = (c << 21 | c >>> 11) + t | 0;
      return (t >>> 0) / 4294967296;
    };
    for (let i = 0; i < 15; i++) next();
    return next;
  }
  const normal = rnd => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());

  /* ---------- how runners move: engine.transitions ---------- */
  function solve(A, y) {                           // Gaussian elimination
    const n = y.length; A = A.map((r, i) => [...r, y[i]]);
    for (let i = 0; i < n; i++) {
      let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]];
      for (let r = 0; r < n; r++) if (r !== i && A[r][i]) {
        const f = A[r][i] / A[i][i]; for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c];
      }
    }
    return A.map((r, i) => r[n] / r[i]);
  }

  const bits = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1);

  /** rows: [outcome, bases, outs, bases after, outs after, runs, times seen]. Returns packed results, worst to best for the batting team. */
  function transitionTable(rows) {
    const seen = new Array(32).fill(0), move = Array.from({ length: 32 }, () => new Array(32).fill(0)), runs = new Array(32).fill(0);
    for (const [, b, o, , , , n] of rows) seen[b * 4 + o] += n;
    for (const [, b, o, b2, o2, r, n] of rows) {
      const i = b * 4 + o; if (o2 < 3) move[i][b2 * 4 + o2] += n / seen[i];
      runs[i] += r * n / seen[i];
    }
    const value = solve(move.map((r, i) => r.map((x, j) => (i === j ? 1 : 0) - x)), runs);
    const groups = new Map();
    for (const [k, b, o, b2, o2, r, n] of rows) {
      const key = [k === HBP ? BB : k, b, o].join(), id = b2 * 100 + o2 * 10 + r;
      if (!groups.has(key)) groups.set(key, new Map());
      const g = groups.get(key); g.set(id, (g.get(id) || 0) + n);
    }
    const table = new Uint8Array(8 * 8 * 3 * SLOTS);        // bases + 8 * outs + 32 * runs
    for (let k = 0; k < 8; k++) for (let b = 0; b < 8; b++) for (let o = 0; o < 3; o++) {
      const at = ((k * 8 + b) * 3 + o) * SLOTS;
      const g = [...(groups.get([k === HBP ? BB : k, b, o].join()) || [])].sort((x, y) => x[0] - y[0])
        .map(([id, n]) => ({ b: Math.floor(id / 100), o: Math.floor(id / 10) % 10, r: id % 10, n }));
      const total = sum(g.map(x => x.n));
      if ((k === B3 || k === HR) && total < 10) {            // rare, but no mystery: everyone scores
        table.fill((k === B3 ? 4 : 0) + 8 * o + 32 * (bits(b) + (k === HR ? 1 : 0)), at, at + SLOTS); continue;
      }
      g.forEach(x => { x.v = x.r + (x.o === 3 ? 0 : value[x.b * 4 + x.o]); });
      g.sort((x, y) => x.v - y.v);
      let from = 0, n = 0;
      for (const x of g) {
        n += x.n; const to = Math.round(n / total * SLOTS);
        table.fill(x.b + 8 * x.o + 32 * x.r, at + from, at + to); from = to;
      }
    }
    return table;
  }

  /** Turn model.json into what the functions below need. Call once. */
  function load(raw) {
    const full = p => p && (p.length === 8 ? p : [...p, 1 - sum(p)]);
    const players = {};
    for (const [id, p] of Object.entries(raw.players)) players[id] = { ...p, id: Number(id), bat: full(p.bat), pit: full(p.pit) };
    return { ...raw, players, team: Object.fromEntries(raw.teams.map(t => [t.id, t])), table: transitionTable(raw.transitions) };
  }

  /* ---------- fielding: defense.py ---------- */
  /** Position (0 = catcher ... 7 = right field, 8 = DH) for each of nine hitters: the best overall fit. */
  function positions(model, lineup) {
    let best = new Map([[0, [0, []]]]);
    for (const id of lineup) {
      const fit = model.players[id].fit || new Array(9).fill(0), step = new Map();
      for (const [taken, [total, picks]] of best) for (let c = 0; c < 9; c++) if (!(taken >> c & 1)) {
        const key = taken | 1 << c, v = total + fit[c];
        if (!step.has(key) || v > step.get(key)[0]) step.set(key, [v, [...picks, c]]);
      }
      best = step;
    }
    return best.get(511)[1];
  }

  function lineupRuns(model, lineup) {
    const out = { glove: 0, framing: 0, catching: 0, running: 0 }, pos = positions(model, lineup);
    lineup.forEach((id, i) => {
      const p = model.players[id], c = pos[i];
      out.running += (p.ru || 0) * model.paPerGame / 9;
      if (c === 0) { out.framing += (p.fr || 0) * model.outsPerGame; out.catching += (p.ca || 0) * model.outsPerGame; }
      else if (c !== 8) out.glove += (p.gl || 0) * model.outsPerGame;
    });
    return out;
  }

  function shift(model, p, glove, framing) {
    const V = model.runValue, per = model.paPerGame, hits = p[B1] * V[B1] + p[B2] * V[B2] + p[B3] * V[B3];
    const f = glove / per / hits, walks = framing / per / V[BB];
    for (const k of [B1, B2, B3]) { p[OUT] += p[k] * f; p[k] -= p[k] * f; }
    p[BB] -= walks; p[SO] += walks;
  }

  /* ---------- who faces whom: setup.py ---------- */
  function combine(bat, pit, league, extra) {
    const p = bat.map((b, k) => b * pit[k] / league[k] * extra[k]), t = sum(p);
    return p.map(x => x / t);
  }

  /** Relievers, best first -> [weights in close late games, weights otherwise]. */
  function penWeights(n, best) {
    const top = Array.from({ length: n }, (_, i) => i < best ? 1 / Math.min(n, best) : 0);
    return [top, n > best ? top.map((_, i) => i < best ? 0 : 1 / (n - best)) : new Array(n).fill(1 / n)];
  }

  function weather(model, park, g) {
    if (g.temp == null || park.temp == null) return null;
    const out = (g.wind || 0) * (model.outward[g.windTo] || 0);
    return model.heat.map((h, k) => Math.exp(h * (g.temp - park.temp) / 10 + model.wind[k] * (out - park.out) / 10));
  }

  /** Everything the engine needs for one game. chances[side][role][spot] = eight chances; roles: starter, best relievers, the rest. */
  function prepare(model, g) {
    const sides = [g.away, g.home], runs = sides.map(s => lineupRuns(model, s.lineup)), park = model.parks[g.venue], air = weather(model, park, g);
    const chances = sides.map((us, s) => {
      const them = sides[1 - s], pen = model.team[them.team].pen.map(i => model.players[i]);
      const field = model.home.map(h => g.neutral ? 1 : s ? h : 1 / h);
      const roles = [[[model.players[them.starter]], [1]], ...penWeights(pen.length, model.best).map(w => [pen, w])];
      return roles.map(([arms, w]) => us.lineup.map(id => {
        const b = model.players[id], side = { L: 0, S: 2 }[b.b] ?? 1, p = new Array(8).fill(0);
        let left = b.b === "L" ? 1 : 0;
        if (!arms.length) {
          combine(b.bat, model.league, model.league, field).forEach((x, k) => { p[k] = x; });
          if (b.b === "S") left = SWITCH_LEFT;
        }
        arms.forEach((a, i) => {
          if (!w[i]) return;
          const hand = a.t === "L" ? 0 : 1, plat = model.platoon[side][hand];
          combine(b.bat, a.pit, model.league, field.map((f, k) => f * plat[k])).forEach((x, k) => { p[k] += w[i] * x; });
          if (b.b === "S") left += w[i] * hand;                       // switch hitters take the side opposite the pitcher
        });
        shift(model, p, runs[1 - s].glove, runs[1 - s].framing);
        for (let k = 0; k < OUT; k++) p[k] *= model.level[k] * (air ? air[k] : 1) * (left * park.left[k] + (1 - left) * park.right[k]);
        p[OUT] = 0; p[OUT] = 1 - sum(p);
        return p;
      }));
    });
    return { chances, bf: [1, 0].map(s => model.players[sides[s].starter].bf ?? 19.9), running: [0, 1].map(s => runs[s].running - runs[1 - s].catching) };
  }

  /* ---------- the engine: engine.py ---------- */
  function engine(model, x) {
    const cum = new Float64Array(2 * 3 * 9 * 8);
    x.chances.forEach((side, s) => side.forEach((role, r) => role.forEach((p, i) => {
      let t = 0; p.forEach((v, k) => { t += v; cum[((s * 3 + r) * 9 + i) * 8 + k] = k === 7 ? 2 : t; });
    })));
    const tilt = x.running.map(r => Math.max(-model.maxTilt, Math.min(model.maxTilt, r / model.runsPerTilt))), table = model.table;

    /** One game. Returns [away runs, home runs, innings]. note(...) is called after every plate appearance, if given. */
    return function game(rnd, note) {
      const score = [0, 0], spot = [0, 0], faced = [0, 0], limit = x.bf.map(b => Math.max(3, b + model.starterSd * normal(rnd)));
      let inning = 1, s = 0, bases = 0, outs = 0;
      for (let n = 0; n < MAX_PA; n++) {
        const lead = score[1 - s] - score[s], role = faced[s] < limit[s] ? 0 : inning >= 7 && lead >= -1 && lead <= 3 ? 1 : 2;
        const at = ((s * 3 + role) * 9 + spot[s]) * 8, u = rnd(); let v = rnd(), k = 0;
        while (u > cum[at + k]) k++;
        v += tilt[s] * v * (1 - v);
        const after = table[((k * 8 + bases) * 3 + outs) * SLOTS + (v * SLOTS | 0) % SLOTS], b2 = after & 7, o2 = after >> 3 & 3, r = after >> 5;
        if (note) note({ inning, side: s, spot: spot[s], role, outcome: k, bases, outs, basesAfter: b2, outsAfter: o2, runs: r });
        score[s] += r; faced[s]++; spot[s] = (spot[s] + 1) % 9; bases = b2; outs = o2;
        if (inning >= 9 && s === 1 && score[1] > score[0]) break;                            // walk-off
        if (outs === 3) {
          if (inning >= 9 && (s === 0 ? score[1] > score[0] : score[1] !== score[0])) break;
          inning += s; s = 1 - s; outs = 0; bases = inning > 9 ? 2 : 0;                      // extra innings start with a runner on second
        }
      }
      return [score[0], score[1], inning];
    };
  }

  /** Play a prepared game `sims` times. */
  function simulate(model, x, sims = 10000, seed = 1) {
    const game = engine(model, x), rnd = random(seed), W = MAX_RUNS + 1, scores = new Uint32Array(W * W);
    let wins = 0, away = 0, home = 0, extra = 0;
    for (let i = 0; i < sims; i++) {
      const [a, h, inn] = game(rnd);
      wins += h > a; away += a; home += h; extra += inn > 9;
      scores[Math.min(a, MAX_RUNS) * W + Math.min(h, MAX_RUNS)]++;
    }
    const runs = [new Array(W).fill(0), new Array(W).fill(0)], total = new Array(2 * W).fill(0), margin = new Array(2 * W).fill(0), list = [];
    scores.forEach((n, i) => {
      if (!n) return;
      const a = Math.floor(i / W), h = i % W;
      runs[0][a] += n / sims; runs[1][h] += n / sims; total[a + h] += n / sims; margin[h - a + W] += n / sims;
      list.push({ away: a, home: h, p: n / sims });
    });
    return { sims, pHome: (wins + .5) / (sims + 1), mean: [away / sims, home / sims], extra: extra / sims, runs, total, list: list.sort((a, b) => b.p - a.p),
      /** Chance that `side` wins by at least n. */
      by: (side, n) => sum(margin.filter((_, i) => (side ? i - W : W - i) >= n)) };
  }

  /* ---------- odds ---------- */
  const logit = p => Math.log(p / (1 - p)), logistic = z => 1 / (1 + Math.exp(-z));
  const eloChance = (model, home, away, neutral) => 1 / (1 + 10 ** (-(model.team[home].elo + (neutral ? 0 : model.eloHome) - model.team[away].elo) / 400));
  /** The number to trust: the sim and Elo averaged in log-odds, then stretched (backtest.blend). */
  const blend = (model, pSim, pElo) => logistic(model.stretch * (logit(pSim) + logit(pElo)) / 2);

  /** Chance of winning a best-of-n series given the win chance in each game, in order. */
  function seriesChance(chances) {
    const need = (chances.length + 1) / 2; let won = [1];
    for (const p of chances) { const next = new Array(won.length + 1).fill(0); won.forEach((q, i) => { next[i + 1] += q * p; next[i] += q * (1 - p); }); won = next; }
    return sum(won.slice(need));
  }

  /* ---------- one game in full: boxscore.py ---------- */
  const NATURAL = [0, 1, 1, 1, 2, 3, 4, 0], SCORED = 4;
  const moveCache = new Map();

  /** Where the batter and the runners from 1st, 2nd and 3rd end up: 1-3, 4 = scored, 0 = out or left on base. */
  function move(k, bases, outs, b2, o2, runs) {
    const key = [k, bases, outs, b2, o2, runs].join();
    if (moveCache.has(key)) return moveCache.get(key);
    const start = [0, ...[1, 2, 3].filter(b => bases >> b - 1 & 1)], made = o2 - outs;
    let best = null, least = Infinity;
    const ends = new Array(start.length).fill(0);
    const total = 5 ** start.length;
    for (let code = 0; code < total; code++) {
      for (let i = start.length - 1, c = code; i >= 0; i--, c = Math.floor(c / 5)) ends[i] = c % 5;
      const safe = ends.filter(e => e), on = safe.filter(e => e < 4), gone = ends.length - safe.length;
      if (ends.length - gone - on.length !== runs || new Set(on).size !== on.length || on.reduce((t, e) => t + (1 << e - 1), 0) !== b2) continue;
      if (safe.some((e, i) => i && e < safe[i - 1]) || ends.some((e, i) => e && e < start[i])) continue;      // passed a runner, or ran backwards
      if ((gone !== made && o2 < 3) || gone < made) continue;
      const bat = ends[0], natural = NATURAL[k];
      let cost = bat === natural ? 0 : bat ? 20 + Math.abs(bat - natural) : 40;
      for (let i = 1; i < ends.length; i++) {
        if (ends[i]) cost += (ends[i] - start[i]) / 10;
        else if (o2 < 3) cost += k !== SO && k !== OUT ? 3 - start[i] : start[i];
      }
      if (cost < least - 1e-9) { least = cost; best = [...ends]; }
    }
    if (!best) throw new Error(`No way from ${key}`);
    const where = [0, 0, 0, 0]; start.forEach((s, i) => { where[s] = best[i]; });
    moveCache.set(key, where);
    return where;
  }

  function battedIn(k, bases, outs, o2, runs) {
    if (k >= B1 && k <= HR) return runs;
    if (k === BB || k === HBP) return bases === 7 && runs > 0 ? 1 : 0;
    return k === OUT && o2 - outs === 1 && outs < 2 ? runs : 0;
  }

  /** Play a prepared game once. Returns score, line score, batting and pitching lines, and every play. */
  function playOne(model, x, seed) {
    const plays = [], line = [[], []], score = [0, 0];
    const bat = [0, 1].map(() => Array.from({ length: 9 }, () => ({ AB: 0, R: 0, H: 0, "2B": 0, "3B": 0, HR: 0, RBI: 0, BB: 0, SO: 0 })));
    const pit = [0, 1].map(() => [0, 1].map(() => ({ outs: 0, H: 0, R: 0, BB: 0, SO: 0, HR: 0, BF: 0 })));   // [side][starter, bullpen]
    let on = [null, null, null, null];                                                       // who is on each base
    const [away, home, innings] = engine(model, x)(random(seed), p => {
      const { side: s, spot, outcome: k, runs } = p, arm = p.role ? 1 : 0, b = bat[s][spot], staff = pit[1 - s], a = staff[arm];
      const top = p.bases === 0 && p.outs === 0, ghost = p.bases === 2 && !on[2];
      if (top || ghost) on = [null, null, null, null];
      if (ghost) on[2] = { spot: (spot + 8) % 9, arm };                                      // the last man to bat, put there by no one
      on[0] = { spot, arm };
      const where = move(k, p.bases, p.outs, p.basesAfter, p.outsAfter, runs), next = [null, null, null, null], scored = [];
      for (let i = 3; i >= 0; i--) if (on[i]) {
        if (where[i] === SCORED) { bat[s][on[i].spot].R++; staff[on[i].arm].R++; scored.push(on[i].spot); }
        else if (where[i]) next[where[i]] = on[i];
      }
      on = p.outsAfter === 3 ? [null, null, null, null] : next;
      const hit = k >= B1 && k <= HR;
      b.AB += k !== BB && k !== HBP; b.H += hit; b["2B"] += k === B2; b["3B"] += k === B3; b.HR += k === HR; b.BB += k === BB; b.SO += k === SO;
      b.RBI += battedIn(k, p.bases, p.outs, p.outsAfter, runs);
      a.BF++; a.H += hit; a.BB += k === BB; a.SO += k === SO; a.HR += k === HR; a.outs += p.outsAfter - p.outs;
      line[s][p.inning - 1] = (line[s][p.inning - 1] || 0) + runs; score[s] += runs;
      plays.push({ ...p, scored, made: p.outsAfter - p.outs, score: [...score] });
    });
    return { away, home, innings, line, bat, pit, plays };
  }

  /* ---------- the season: season.py ---------- */
  const strengthOf = season => season.byId || (season.byId = Object.fromEntries(season.teams.map((t, i) => [t.id, { ...t, i }])));
  /** Home win chance between two teams on an average day, whoever pitches. */
  const gameChance = (season, home, away) => logistic(season.home + strengthOf(season)[home].strength - strengthOf(season)[away].strength);
  /** Chance of finishing above, exactly on and below a number of wins. */
  function overUnder(team, wins) {
    const n = sum(team.count); let over = 0, push = 0;
    team.count.forEach((c, i) => { const w = team.from + i; if (w > wins) over += c; else if (w === wins) push += c; });
    return { over: over / n, push: push / n, under: 1 - (over + push) / n };
  }

  /** Play one whole season: what is left of the schedule, then October. */
  function playSeason(season, seed) {
    const rnd = random(seed), by = strengthOf(season), T = season.teams;
    const true_ = T.map(t => t.strength + season.sd * normal(rnd)), wins = T.map(() => 0), losses = T.map(() => 0);
    const p = (h, a, home) => logistic(home + true_[h] - true_[a]);
    for (const g of season.games) {
      const h = by[g[3]].i, a = by[g[4]].i, won = g.length > 5 ? g[5] > g[6] : rnd() < p(h, a, season.home);
      wins[won ? h : a]++; losses[won ? a : h]++;
    }
    const rank = wins.map(w => w + rnd() * .5);                      // ties broken at random
    const top = list => [...list].sort((x, y) => rank[y] - rank[x]), rounds = [];
    const series = (name, league, hi, lo, atHome) => {               // atHome: 1 where the better seed hosts
      const need = (atHome.length + 1) / 2; let w = 0, l = 0;
      for (const at of atHome) { rnd() < p(hi, lo, season.home * (at ? 1 : -1)) ? w++ : l++; if (w === need || l === need) break; }
      const s = { name, league, high: T[hi].id, low: T[lo].id, winner: T[w > l ? hi : lo].id, games: [Math.max(w, l), Math.min(w, l)] };
      rounds.push(s); return w > l ? hi : lo;
    };
    const divisionWinners = [], playoffs = [];
    const pennant = [0, 1].map(lg => {
      const L = lg ? "NL" : "AL", first = lg * 15, winners = top([0, 5, 10].map(d => top([0, 1, 2, 3, 4].map(i => first + d + i))[0]));
      const seeds = [...winners, ...top(Array.from({ length: 15 }, (_, i) => first + i).filter(i => !winners.includes(i))).slice(0, 3)];
      divisionWinners.push(...winners.map(i => T[i].id)); playoffs.push(...seeds.map(i => T[i].id));
      const low = series("Wild Card Series", L, seeds[2], seeds[5], [1, 1, 1]), mid = series("Wild Card Series", L, seeds[3], seeds[4], [1, 1, 1]);
      const pair = [series("Division Series", L, seeds[0], mid, [1, 1, 0, 0, 1]), series("Division Series", L, seeds[1], low, [1, 1, 0, 0, 1])];
      pair.sort((x, y) => seeds.indexOf(x) - seeds.indexOf(y));
      return series("Championship Series", L, pair[0], pair[1], [1, 1, 0, 0, 0, 1, 1]);
    });
    if (wins[pennant[1]] > wins[pennant[0]]) pennant.reverse();
    const champion = series("World Series", "", pennant[0], pennant[1], [1, 1, 0, 0, 0, 1, 1]);
    return { teams: T.map((t, i) => ({ id: t.id, w: wins[i], l: losses[i] })), divisionWinners, playoffs, rounds, champion: T[champion].id };
  }

  /* ---------- scoring the log ---------- */
  /** games: log.json rows. How the odds did against the results, next to Elo and the usual home win rate. */
  function scoreLog(games) {
    const done = games.filter(g => g.length > 10 && g[10] !== g[11]);
    if (!done.length) return { n: 0, waiting: games.length };
    const rate = c => ({ logLoss: -sum(done.map(g => Math.log(g[10] > g[11] ? g[c] : 1 - g[c]))) / done.length,
      right: sum(done.map(g => (g[c] > .5) === (g[10] > g[11]) ? 1 : 0)) / done.length });
    return { n: done.length, waiting: games.length - done.length, ours: rate(5), sim: rate(6), elo: rate(7), home: rate(8) };
  }

  const woba = p => sum(p.map((x, k) => x * WOBA[k]));

  /** Projected chances as the numbers on a baseball card, in an average park. */
  function slash(p) {
    const h = p[B1] + p[B2] + p[B3] + p[HR], ab = 1 - p[BB] - p[HBP];
    const obp = h + p[BB] + p[HBP], slg = (p[B1] + 2 * p[B2] + 3 * p[B3] + 4 * p[HR]) / ab;
    return { avg: h / ab, obp, slg, ops: obp + slg, k: p[SO], bb: p[BB], hr600: p[HR] * 600 };
  }

  /** {team id: {lineup, rotation, bullpen, defense}}, each { rank: 1 = best of 30 }. */
  function ranks(model) {
    const P = i => model.players[i], share = (list, f, w) => sum(list.map(i => f(P(i)) * w(P(i)))) / sum(list.map(i => w(P(i))));
    const value = {
      lineup: t => share([...t.lineup, ...t.bench], p => woba(p.bat), p => p.share),
      rotation: t => -share([...t.starters, ...t.arms], p => woba(p.pit), p => p.start),
      bullpen: t => { const w = penWeights(t.pen.length, model.best); return -sum(t.pen.map((i, n) => woba(P(i).pit) * (w[0][n] + w[1][n]) / 2)); },
      defense: t => { const r = lineupRuns(model, t.lineup); return r.glove + r.framing + r.catching; } };
    const out = Object.fromEntries(model.teams.map(t => [t.id, {}]));
    for (const [k, f] of Object.entries(value))
      model.teams.map(t => [t.id, f(t)]).sort((a, b) => b[1] - a[1]).forEach(([id], i) => { out[id][k] = { rank: i + 1 }; });
    return out;
  }

  return { NAMES, POS, slash, ranks, random, load, positions, lineupRuns, penWeights, prepare, simulate, playOne, move, eloChance, blend, seriesChance, gameChance, overUnder, playSeason, scoreLog, woba };
});
