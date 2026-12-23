/*
 * streak-core.js: the habit tracker's logic with no DOM access, so it can be unit-tested.
 *
 * Used by pages/streak.html (as window.StreakCore) and by tests/unit/streak-core.test.js
 * (as a CommonJS module). Every function is pure; "today" is always passed in.
 *
 * Data shape (what's saved to localStorage and Supabase as page "streak"):
 *   {
 *     example?: true,                          // still showing the starter habits
 *     habits: [{
 *       id, name,
 *       kind: "build" | "quit",                // build = do it; quit = stay clear of it
 *       sched: "daily" | "week:2" | "days:1,3,5",  // every day, at least N times a week (weeks start
 *                                              //   Monday), or set weekdays (0 = Sunday)
 *       created: "2026-12-23",                 // local date the habit was added
 *       order: 1798062823000,                  // sort order (creation time)
 *       days: { "2026-12-22": true }           // ticked days; false or missing = not ticked
 *     }]
 *   }
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.StreakCore = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const ORDER = [1, 2, 3, 4, 5, 6, 0];   // weekdays Monday first

  const pad = n => String(n).padStart(2, "0");
  /** Local date key, "2026-12-23" (never toISOString, which is UTC). */
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  /** Local midnight for a "2026-12-23" key. */
  const parse = k => { const [y, m, d] = String(k).split("-").map(Number); return new Date(y, m - 1, d); };
  /** Date n days later (calendar days, safe across daylight saving changes). */
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const day0 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  /** Monday of the week that holds d. */
  const monday = d => add(day0(d), -((d.getDay() + 6) % 7));
  const nice = d => `${MON[d.getMonth()]} ${d.getDate()}`;

  /** Escape text for safe use inside HTML. */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /** Read a schedule string: {t:"daily"} | {t:"week", n} | {t:"days", d:Set}. Anything odd falls back to daily. */
  function sched(s) {
    s = String(s || "daily");
    if (s.startsWith("week:")) return { t: "week", n: Math.min(6, Math.max(1, parseInt(s.slice(5), 10) || 3)) };
    if (s.startsWith("days:")) {
      const d = new Set(s.slice(5).split(",").filter(x => x.trim() !== "").map(Number).filter(x => Number.isInteger(x) && x >= 0 && x <= 6));
      if (d.size && d.size < 7) return { t: "days", d };
    }
    return { t: "daily" };
  }
  /** Turn a form's choice back into a schedule string. */
  function schedString(freq, n, days) {
    if (freq === "week") return "week:" + Math.min(6, Math.max(1, parseInt(n, 10) || 2));
    if (freq === "days") { const d = ORDER.filter(i => days.includes(i)); return d.length && d.length < 7 ? "days:" + d.join(",") : "daily"; }
    return "daily";
  }
  /** "Every day", "2× a week" or "Mon · Wed · Fri". */
  function schedText(s) {
    s = typeof s === "string" ? sched(s) : s;
    if (s.t === "week") return `${s.n}× a week`;
    if (s.t === "days") return ORDER.filter(i => s.d.has(i)).map(i => WD[i]).join(" · ");
    return "Every day";
  }
  const isSched = (s, d) => s.t !== "days" || s.d.has(d.getDay());

  const done = (h, k) => !!(h.days && h.days[k]);
  const doneKeys = h => Object.keys(h.days || {}).filter(k => h.days[k]).sort();
  /** First day the habit counts from: when it was added, or an earlier ticked day. */
  function startOf(h, today) {
    const ks = doneKeys(h);
    let s = h.created || key(today);
    if (ks[0] && ks[0] < s) s = ks[0];
    return s;
  }
  /** Ticked days in the Monday-to-Sunday week starting ws (future days don't count). */
  function weekCount(h, ws, today) {
    let c = 0;
    for (let i = 0; i < 7; i++) { const d = add(ws, i); if (d <= today && done(h, key(d))) c++; }
    return c;
  }

  /**
   * Current streak. Daily and set-day habits count scheduled days in a row (rest days are
   * skipped; today doesn't break it until it's over). Weekly habits count weeks in a row that
   * hit the goal (this week counts once met, and doesn't break the streak while in progress).
   */
  function streak(h, today) {
    today = day0(today);
    const s = sched(h.sched), st = startOf(h, today), tk = key(today);
    if (s.t === "week") {
      const first = monday(parse(st));
      let w = monday(today), n = 0;
      if (weekCount(h, w, today) >= s.n) n++;
      w = add(w, -7);
      while (w >= first && n < 5000) { if (weekCount(h, w, today) >= s.n) { n++; w = add(w, -7); } else break; }
      return n;
    }
    let d = today, n = 0, guard = 0;
    while (key(d) >= st && guard++ < 40000) {
      const k = key(d);
      if (isSched(s, d)) { if (done(h, k)) n++; else if (k !== tk) break; }
      d = add(d, -1);
    }
    return n;
  }

  /** Longest streak ever, in the same unit as streak(). */
  function best(h, today) {
    today = day0(today);
    const s = sched(h.sched), st = parse(startOf(h, today)), tk = key(today);
    let b = 0, run = 0;
    if (s.t === "week") {
      const cur = monday(today);
      for (let w = monday(st); w <= today; w = add(w, 7)) {
        if (weekCount(h, w, today) >= s.n) { run++; if (run > b) b = run; }
        else if (w < cur) run = 0;
      }
      return b;
    }
    for (let d = st; d <= today; d = add(d, 1)) {
      if (!isSched(s, d)) continue;
      if (done(h, key(d))) { run++; if (run > b) b = run; }
      else if (key(d) !== tk) run = 0;
    }
    return b;
  }

  /** Share of scheduled days ticked in the last n days. Today counts only once it's ticked. */
  function pct(h, n, today) {
    today = day0(today);
    const s = sched(h.sched), st = parse(startOf(h, today)), tk = key(today);
    let from = add(today, -(n - 1)); if (st > from) from = st;
    let c = 0, span = 0;
    for (let d = from; d <= today; d = add(d, 1)) {
      if (!isSched(s, d)) continue;
      const o = done(h, key(d));
      if (key(d) === tk && !o) continue;
      span++; if (o) c++;
    }
    return { c, span, p: span ? Math.round(100 * c / span) : 0 };
  }
  /** Weekly habits: ticks so far this week against the goal. */
  function thisWeek(h, today) {
    const s = sched(h.sched), c = weekCount(h, monday(today), day0(today));
    return { c, span: s.n, p: Math.min(100, Math.round(100 * c / s.n)) };
  }
  /** Weekly habits: of the last n finished weeks (since the habit started), how many hit the goal. */
  function lastWeeks(h, n, today) {
    today = day0(today);
    const s = sched(h.sched), first = monday(parse(startOf(h, today)));
    let c = 0, span = 0;
    for (let i = 1; i <= n; i++) {
      const w = add(monday(today), -7 * i);
      if (w < first) break;
      span++; if (weekCount(h, w, today) >= s.n) c++;
    }
    return { c, span, p: span ? Math.round(100 * c / span) : 0 };
  }
  /** One "how consistent lately" number per habit: last 4 weeks for weekly goals, else last 30 days. */
  function consistency(h, today) {
    if (sched(h.sched).t !== "week") return pct(h, 30, today);
    const lw = lastWeeks(h, 4, today);
    return lw.span ? lw : thisWeek(h, today);
  }
  /** Is the habit on the list for today? (Ticked, scheduled today, or weekly goal not met yet.) */
  function dueToday(h, today) {
    const s = sched(h.sched), tk = key(today);
    if (done(h, tk)) return true;
    if (s.t === "week") return weekCount(h, monday(today), day0(today)) < s.n;
    return isSched(s, today);
  }
  /** Label after a streak number, e.g. "weeks in a row". */
  function unit(h, n) {
    const s = sched(h.sched), one = n === 1;
    if (s.t === "week") return one ? "week in a row" : "weeks in a row";
    if (s.t === "days") return one ? "scheduled day in a row" : "scheduled days in a row";
    if (h.kind === "quit") return one ? "clean day in a row" : "clean days in a row";
    return one ? "day in a row" : "days in a row";
  }

  /** Make saved or synced data safe to use: drops bad habits, fills defaults. */
  function clean(data, today) {
    const out = { habits: [] };
    if (data && data.example) out.example = true;
    const list = data && Array.isArray(data.habits) ? data.habits : [];
    for (const h of list) {
      if (!h || typeof h !== "object" || !h.id) continue;
      const days = {};
      if (h.days && typeof h.days === "object") for (const k of Object.keys(h.days)) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && h.days[k]) days[k] = true;
      out.habits.push({
        id: String(h.id),
        name: String(h.name || "Habit").slice(0, 60),
        kind: h.kind === "quit" ? "quit" : "build",
        sched: typeof h.sched === "string" ? h.sched : "daily",
        created: /^\d{4}-\d{2}-\d{2}$/.test(h.created) ? h.created : key(today),
        order: Number(h.order) || 0,
        days
      });
    }
    return out;
  }

  /** Starter habits with a few weeks of made-up ticks, clearly marked as examples on the page. */
  function exampleData(today, newId) {
    today = day0(today);
    const start = add(today, -27), build = {}, quit = {};
    for (let i = 0; i < 28; i++) {
      const d = add(start, i), wd = d.getDay();
      if (d >= today) break;
      if (wd === 1 || wd === 4 || (wd === 6 && i % 2)) build[key(d)] = true;   // about 2–3 workouts a week
      if (i !== 9 && i !== 10) quit[key(d)] = true;                          // two slips, then a clean run
    }
    return { example: true, habits: [
      { id: newId(), name: "Work out", kind: "build", sched: "week:2", created: key(start), order: 1, days: build },
      { id: newId(), name: "No drinking", kind: "quit", sched: "daily", created: key(start), order: 2, days: quit }
    ] };
  }

  const newId = () => "h" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  return { WD, MON, ORDER, key, parse, add, monday, nice, esc, sched, schedString, schedText, isSched, done, doneKeys,
    startOf, weekCount, streak, best, pct, thisWeek, lastWeeks, consistency, dueToday, unit, clean, exampleData, newId };
});
