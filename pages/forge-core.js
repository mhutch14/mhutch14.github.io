/*
 * Forge logic with no DOM access: exercise library, rule-based weekly plan builder, plan edits
 * (move, swap, missed days), workout log, progression suggestions and personal bests.
 * Loaded by pages/forge.html (as window.ForgeCore) and required by tests/unit/forge-core.test.js.
 * Dates are "YYYY-MM-DD"; weekdays are 0 = Sunday ... 6 = Saturday; weights are pounds.
 */
const ForgeCore = (() => {
  /* ---------- dates ---------- */
  const pad = n => String(n).padStart(2, "0");
  const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  const weekday = s => parse(s).getDay();
  const sundayOf = s => addDays(s, -weekday(s));
  const weekDates = sunday => [0, 1, 2, 3, 4, 5, 6].map(i => addDays(sunday, i));

  /* ---------- exercise library ---------- */
  // needs: equipment required. Levels: none < dumbbells < gym (a gym has dumbbells too).
  const LEVEL = { none: 0, dumbbells: 1, gym: 2 };
  const EXERCISES = [
    // legs (squat)
    { id: "back-squat", name: "Barbell back squat", kind: "strength", pattern: "squat", needs: "gym", step: 10 },
    { id: "leg-press", name: "Leg press", kind: "strength", pattern: "squat", needs: "gym", step: 10 },
    { id: "goblet-squat", name: "Goblet squat", kind: "strength", pattern: "squat", needs: "dumbbells", step: 5 },
    { id: "bodyweight-squat", name: "Bodyweight squat", kind: "strength", pattern: "squat", needs: "none", step: 0 },
    // hinge
    { id: "romanian-deadlift", name: "Romanian deadlift", kind: "strength", pattern: "hinge", needs: "gym", step: 10 },
    { id: "db-romanian-deadlift", name: "Dumbbell Romanian deadlift", kind: "strength", pattern: "hinge", needs: "dumbbells", step: 5 },
    { id: "glute-bridge", name: "Glute bridge", kind: "strength", pattern: "hinge", needs: "none", step: 0 },
    // lunge
    { id: "walking-lunge", name: "Dumbbell walking lunge", kind: "strength", pattern: "lunge", needs: "dumbbells", step: 5 },
    { id: "reverse-lunge", name: "Reverse lunge", kind: "strength", pattern: "lunge", needs: "none", step: 0 },
    // horizontal push
    { id: "bench-press", name: "Barbell bench press", kind: "strength", pattern: "push", needs: "gym", step: 5 },
    { id: "db-bench-press", name: "Dumbbell bench press", kind: "strength", pattern: "push", needs: "dumbbells", step: 5 },
    { id: "push-up", name: "Push-up", kind: "strength", pattern: "push", needs: "none", step: 0 },
    // vertical push
    { id: "overhead-press", name: "Overhead press", kind: "strength", pattern: "press", needs: "gym", step: 5 },
    { id: "db-shoulder-press", name: "Dumbbell shoulder press", kind: "strength", pattern: "press", needs: "dumbbells", step: 5 },
    { id: "pike-push-up", name: "Pike push-up", kind: "strength", pattern: "press", needs: "none", step: 0 },
    // pull
    { id: "lat-pulldown", name: "Lat pulldown", kind: "strength", pattern: "pull", needs: "gym", step: 5 },
    { id: "barbell-row", name: "Barbell row", kind: "strength", pattern: "pull", needs: "gym", step: 5 },
    { id: "db-row", name: "One-arm dumbbell row", kind: "strength", pattern: "pull", needs: "dumbbells", step: 5 },
    { id: "superman", name: "Superman hold", kind: "strength", pattern: "pull", needs: "none", step: 0, timed: true },
    // core
    { id: "plank", name: "Plank", kind: "strength", pattern: "core", needs: "none", step: 0, timed: true },
    { id: "dead-bug", name: "Dead bug", kind: "strength", pattern: "core", needs: "none", step: 0 },
    // cardio
    { id: "run", name: "Run", kind: "cardio", needs: "none" },
    { id: "brisk-walk", name: "Brisk walk", kind: "cardio", needs: "none" },
    { id: "bike", name: "Stationary bike", kind: "cardio", needs: "gym" },
    { id: "rower", name: "Rowing machine", kind: "cardio", needs: "gym" },
    { id: "jump-rope", name: "Jump rope intervals", kind: "cardio", needs: "none" },
    // mobility
    { id: "mobility", name: "Stretching and mobility", kind: "mobility", needs: "none" }
  ];
  const byId = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
  const exercise = id => byId[id] || { id, name: id, kind: "strength", custom: true, step: 5 };
  const allowed = (ex, equipment) => LEVEL[ex.needs] <= LEVEL[equipment];
  /** Exercises of a pattern (or kind) you can do with your equipment, best equipment first. */
  function options(pattern, equipment) {
    return EXERCISES.filter(e => (e.pattern === pattern || (!e.pattern && e.kind === pattern)) && allowed(e, equipment))
      .sort((a, b) => LEVEL[b.needs] - LEVEL[a.needs]);
  }

  /* ---------- plan builder ---------- */
  const GOALS = {
    strength:   { name: "Build strength and muscle", reps: "6",  sets: 3 },
    fitness:    { name: "General fitness",           reps: "10", sets: 3 },
    weightloss: { name: "Lose weight",               reps: "12", sets: 3 }
  };
  // session types and the movement patterns they train, in order of priority
  const SESSIONS = {
    fullA:  { title: "Full body A", patterns: ["squat", "push", "pull", "hinge", "core", "press"] },
    fullB:  { title: "Full body B", patterns: ["hinge", "press", "pull", "lunge", "core", "push"], alt: 1 },
    upper:  { title: "Upper body",  patterns: ["push", "pull", "press", "pull", "core", "push"] },
    lower:  { title: "Lower body",  patterns: ["squat", "hinge", "lunge", "core", "squat"] },
    push:   { title: "Push",        patterns: ["push", "press", "push", "core"] },
    pull:   { title: "Pull",        patterns: ["pull", "pull", "hinge", "core"], alt: 1 },
    legs:   { title: "Legs",        patterns: ["squat", "hinge", "lunge", "core"] },
    circuit:{ title: "Full-body circuit", patterns: ["squat", "push", "pull", "lunge", "core", "press"] },
    cardio: { title: "Cardio", cardio: true },
    mobility: { title: "Mobility", mobility: true }
  };
  // which sessions to use for each goal, by number of training days
  function split(goal, days) {
    let list;
    if (goal === "strength") {
      if (days <= 3) list = ["fullA", "fullB", "fullA"];
      else if (days === 4) list = ["upper", "lower", "upper", "lower"];
      else list = ["push", "pull", "legs", "upper", "lower", "fullA"];
    } else if (goal === "weightloss") list = ["circuit", "cardio", "circuit", "cardio", "cardio", "circuit"];
    else list = ["fullA", "cardio", "fullB", "cardio", "mobility", "fullA"];   // fitness
    while (list.length < days) list.push("mobility");                          // a 7th day is active recovery
    return list.slice(0, days);
  }
  const exerciseCount = minutes => (minutes <= 30 ? 4 : minutes <= 45 ? 5 : 6);

  /** One workout: { title, items: [{ ex, sets, reps } | { ex, minutes }] } */
  function session(type, goal, equipment, minutes, nth = 0) {
    const s = SESSIONS[type], g = GOALS[goal];
    if (s.cardio) {
      const list = options("cardio", equipment), pick = list[nth % list.length];
      return { title: s.title, items: [{ ex: goal === "weightloss" && nth % 2 ? "jump-rope" : pick.id, minutes }] };
    }
    if (s.mobility) return { title: s.title, items: [{ ex: "mobility", minutes: Math.min(minutes, 30) }] };
    const used = new Set(), items = [];
    for (const pattern of s.patterns) {
      if (items.length >= exerciseCount(minutes)) break;
      const list = options(pattern, equipment).filter(e => !used.has(e.id));
      if (!list.length) continue;
      // "B" days use the second option for variety, but only if it needs the same equipment as the best one
      const alt = list[s.alt || 0], ex = alt && alt.needs === list[0].needs ? alt : list[0];
      used.add(ex.id);
      items.push({ ex: ex.id, sets: g.sets, reps: ex.timed ? "30 sec" : (pattern === "core" ? "12" : g.reps) });
    }
    return { title: s.title, items };
  }

  /**
   * The repeating weekly template.
   * settings: { goal, weekdays: [0-6...], equipment: "gym"|"dumbbells"|"none", minutes: 30|45|60 }
   * Returns { [weekday]: workout }; days without a key are rest days.
   */
  function buildTemplate(settings) {
    const days = [...new Set(settings.weekdays)].filter(d => d >= 0 && d <= 6).sort((a, b) => a - b);
    const types = split(settings.goal, days.length), out = {}, count = {};
    days.forEach((d, i) => {
      const t = types[i]; count[t] = (count[t] || 0) + 1;
      out[d] = session(t, settings.goal, settings.equipment, settings.minutes, count[t] - 1);
    });
    return out;
  }

  /* ---------- plan for a date: template + your edits ---------- */
  const clone = x => JSON.parse(JSON.stringify(x));
  /** Workout planned for a date (or null for rest). overrides[date] = workout, or null to clear. */
  function plannedOn(state, date) {
    if (state.overrides && Object.prototype.hasOwnProperty.call(state.overrides, date)) return state.overrides[date];
    if (state.startDate && date < state.startDate) return null;
    const w = state.template[weekday(date)];
    return w ? clone(w) : null;
  }
  const doneOn = (state, date) => state.log.filter(e => e.planDate === date || (!e.planDate && e.date === date));

  /** Move a planned workout to another date (swapping with whatever was there). */
  function move(state, from, to) {
    const a = plannedOn(state, from), b = plannedOn(state, to);
    state.overrides = Object.assign({}, state.overrides, { [to]: a, [from]: b });
    return state;
  }
  /** Replace one exercise in a day's workout, keeping its sets and reps. */
  function swap(state, date, index, exId) {
    const w = plannedOn(state, date); if (!w || !w.items[index]) return state;
    w.items[index] = Object.assign({}, w.items[index], { ex: exId });
    state.overrides = Object.assign({}, state.overrides, { [date]: w });
    return state;
  }
  /** Workouts planned before `today` in this week that weren't logged. */
  function missed(state, today) {
    return weekDates(sundayOf(today)).filter(d => d < today && plannedOn(state, d) && !doneOn(state, d).length);
  }
  /** The next date from `today` through Saturday with nothing planned, or null. */
  function nextOpenDay(state, today) {
    return weekDates(sundayOf(today)).find(d => d >= today && !plannedOn(state, d) && !doneOn(state, d).length) || null;
  }
  /** Move a missed workout to the next open day this week. Returns the new date or null. */
  function rollForward(state, date, today) {
    const to = nextOpenDay(state, today);
    if (!to) return null;
    move(state, date, to);
    return to;
  }

  /* ---------- log, progression, bests ---------- */
  const isStrengthItem = it => Array.isArray(it.sets);
  /** Most recent logged sets for an exercise (newest log entry first), or null. */
  function lastSets(log, exId, beforeDate) {
    const entries = log.filter(e => !beforeDate || e.date < beforeDate).sort((a, b) => b.date.localeCompare(a.date) || (b.id || 0) - (a.id || 0));
    for (const e of entries) {
      const it = e.items.find(i => i.ex === exId && isStrengthItem(i) && i.sets.length);
      if (it) return { date: e.date, sets: it.sets };
    }
    return null;
  }
  /**
   * Suggested weight for next time: if every set last time reached the target reps, add the
   * exercise's step (5 lb upper body, 10 lb big leg/hip lifts); otherwise repeat the weight.
   * Returns null when there's no weighted history.
   */
  function suggest(log, exId, targetReps, beforeDate) {
    const last = lastSets(log, exId, beforeDate);
    if (!last) return null;
    const weights = last.sets.map(s => Number(s.weight) || 0), top = Math.max(...weights);
    const target = parseInt(targetReps, 10);
    const summary = last.sets.length + "×" + (last.sets.every(s => s.reps === last.sets[0].reps) ? last.sets[0].reps : last.sets.map(s => s.reps).join("/")) + (top ? " @ " + top + " lb" : "");
    if (!top) return { last: summary, weight: null, up: false };
    const hit = !isNaN(target) && last.sets.every(s => Number(s.reps) >= target);
    const step = exercise(exId).step || 5;
    return { last: summary, weight: hit ? top + step : top, up: hit };
  }
  /** Personal bests: heaviest set per strength exercise; longest distance and time per cardio. */
  function bests(log) {
    const out = {};
    for (const e of log) for (const it of e.items) {
      const b = out[it.ex] || (out[it.ex] = { ex: it.ex });
      if (isStrengthItem(it)) for (const s of it.sets) {
        const w = Number(s.weight) || 0, r = Number(s.reps) || 0;
        if (w > (b.weight || 0) || (w === (b.weight || 0) && r > (b.reps || 0))) Object.assign(b, { weight: w, reps: r, date: e.date });
      } else {
        if ((Number(it.distance) || 0) > (b.distance || 0)) Object.assign(b, { distance: Number(it.distance), distanceDate: e.date });
        if ((Number(it.minutes) || 0) > (b.minutes || 0)) Object.assign(b, { minutes: Number(it.minutes), minutesDate: e.date });
      }
    }
    return out;
  }
  /** This week at a glance. */
  function weekStats(state, today) {
    const dates = weekDates(sundayOf(today));
    const planned = dates.filter(d => plannedOn(state, d)).length;
    const entries = state.log.filter(e => dates.includes(e.date));
    let sets = 0, cardio = 0;
    entries.forEach(e => e.items.forEach(it => { if (isStrengthItem(it)) sets += it.sets.length; else cardio += Number(it.minutes) || 0; }));
    return { planned, done: entries.length, sets, cardio };
  }
  /** Turn a planned workout into a log entry to fill in (weights pre-filled from suggestions). */
  function draftFromPlan(state, date) {
    const w = plannedOn(state, date); if (!w) return null;
    return { date, planDate: date, title: w.title, note: "", items: w.items.map(it => {
      if (it.minutes != null) return { ex: it.ex, minutes: it.minutes, distance: "" };
      const s = suggest(state.log, it.ex, it.reps, date), reps = parseInt(it.reps, 10);
      return { ex: it.ex, sets: Array.from({ length: it.sets }, () => ({ reps: isNaN(reps) ? "" : reps, weight: s && s.weight ? s.weight : "" })) };
    }) };
  }

  /* ---------- saved state ---------- */
  const DEFAULT_SETTINGS = { goal: "strength", weekdays: [1, 3, 5], equipment: "gym", minutes: 45 };
  function defaultState() {
    return { v: 1, example: true, settings: clone(DEFAULT_SETTINGS), template: buildTemplate(DEFAULT_SETTINGS), startDate: null, overrides: {}, log: [] };
  }
  /** Fill in anything missing from a saved state (older versions, partial sync). */
  function normalize(s) {
    const d = defaultState();
    if (!s || typeof s !== "object") return d;
    const out = Object.assign(d, s);
    out.settings = Object.assign(clone(DEFAULT_SETTINGS), s.settings || {});
    if (!s.template) out.template = buildTemplate(out.settings);
    out.overrides = s.overrides || {}; out.log = Array.isArray(s.log) ? s.log : [];
    return out;
  }

  return { pad, ymd, parse, addDays, weekday, sundayOf, weekDates, LEVEL, EXERCISES, exercise, allowed, options, GOALS, SESSIONS,
    split, exerciseCount, session, buildTemplate, plannedOn, doneOn, move, swap, missed, nextOpenDay, rollForward,
    lastSets, suggest, bests, weekStats, draftFromPlan, DEFAULT_SETTINGS, defaultState, normalize };
})();
if (typeof module !== "undefined") module.exports = ForgeCore;
else window.ForgeCore = ForgeCore;
