# mhutch14.github.io

**Odds & Ends**, Mark Hutchinson's personal website: a set of **life tools** for day-to-day planning, like a baseball simulator (**Ballpark**), a habit tracker (**Streak**), a workout planner (**Forge**), a travel credit card picker (**Waypoint**), a work time sheet (**TimeSheet**), a monthly budget (**Ledger**) and a weekly meal plan with a grocery checklist (**Mise**), plus an online **resume**. Tool data can sync between phone and laptop.

**Live site: https://mhutch14.github.io**

| Page | Link |
|---|---|
| Home | https://mhutch14.github.io/ |
| Resume | https://mhutch14.github.io/resume/ |
| Tools | https://mhutch14.github.io/pages/ |
| Ballpark (baseball simulator) | https://mhutch14.github.io/pages/ballpark.html |
| Streak (habit tracker) | https://mhutch14.github.io/pages/streak.html |
| Forge (workout planner) | https://mhutch14.github.io/pages/forge.html |
| Waypoint (travel card picker) | https://mhutch14.github.io/pages/waypoint.html |
| TimeSheet (weekly hours & PTO) | https://mhutch14.github.io/pages/timesheet.html |
| Ledger (monthly budget) | https://mhutch14.github.io/pages/budget.html |
| Mise (weekly meal plan) | https://mhutch14.github.io/pages/meal-plan.html |

---

## How to use the site

### Everywhere
- **Menu:** Home, Tools and Resume are at the top of every page.
- **Light / dark:** the round button at the end of the menu cycles **Auto** (follows your device), **Light** and **Dark**. Each browser remembers your choice.
- **Syncing between devices:** Streak, Forge, TimeSheet, Ledger and Mise each have a **"Sign in to sync"** box. Enter your email, tap **Email me a link**, and open the link in that email *on the same device*. That browser stays signed in. Once signed in, tap **Set password**; then on a device where you can't open your email (like a work computer) tap **Have a password? Sign in with it** and use your email and password. Changes then save to your account and show up on your other signed-in devices when you open or switch back to the page. Signed out or offline, each page still works and saves to that device only.
- **Seeing an old version?** Browsers can keep a page for up to 10 minutes. Force a refresh with **Ctrl+Shift+R** (**Cmd+Shift+R** on a Mac), or open the page in a new tab on a phone.

### Resume
- Shows experience, education, skills and contact links (email, GitHub, LinkedIn).
- **Copy** next to the email puts the address on your clipboard.
- **Print or save as PDF** opens your browser's print dialog with a clean, print-friendly layout (menu, footer and buttons are hidden on paper).

### Ballpark (baseball simulator)
MLB projections and a game simulator, from [sports-sim](https://github.com/mhutch14/sports-sim). Nothing to sign in to; your last team and matchup are remembered in that browser.
- **Standings:** projected wins with a likely range (8 in 10 simulated seasons land inside it), and division, playoff and title odds, by division, league or all 30. **Play out one season** rolls the dice once, October included.
- **Teams:** pick a team for its win projection, how often each win total comes up, your own over/under number, strengths, likely lineup and pitching, and next games. Link straight to a team with `ballpark.html#team-nyy`.
- **Matchup:** pick two teams, starters, lineups, a ballpark and the weather. It plays 20,000 games in your browser and shows win odds, runs, an over/under and series odds. **Play one game** gives a box score and play by play.
- **Games:** every game of the schedule by day with win chances. **Simulate** sends one to Matchup.
- **Track record:** how past predictions did, and during the season how the saved daily odds are doing.
- **Keeping it current:** a free GitHub job (`.github/workflows/ballpark.yml`) does it. Every morning it refreshes rosters, results and projections. On game days, from Opening Day, it looks every 20 minutes for posted lineups and saves those games' odds in `ballpark-log/<season>.csv` before first pitch. GitHub emails you if a run fails, and the page says so if its numbers are more than three days old. To run it now: **Actions → Ballpark data → Run workflow**. To stop it: **Disable workflow** in the ⋯ menu there.

### Streak (habit tracker)
- **Two columns:** *Building* for habits you want more of (tick the day you do it) and *Quitting* for habits you want to stop (tick the day you stayed clear of it).
- **Schedules:** each habit runs **Every day**, **Times a week** (at least N times, weeks run Monday to Sunday) or on **Certain days** (pick weekdays). Set it when you add a habit, or later with **Edit**. Changing it recounts the streaks; ticked days stay.
- **Streaks:** daily and set-day habits count scheduled days in a row (rest days are skipped, and today doesn't break a streak until it's over). Weekly habits count weeks in a row that hit the goal, and show "This week: 1 of 2".
- **Fixing a day:** tap any square in a habit's last-14-days strip, or open **Calendar** for a 26-week grid where any past day can be ticked or cleared.
- **Consistency bars:** last 7 and 30 days (scheduled days only), or this week and the last 4 weeks for weekly goals.
- Starts with two example habits with made-up days. Adding your own habit, or **Clear the examples**, removes them.

### Forge (workout planner)
- **Plan setup:** pick a goal (build strength and muscle, general fitness, or lose weight), the weekdays you can train, your equipment (gym, dumbbells at home, or none) and minutes per session (30/45/60). Forge builds a repeating week from standard templates: full body A/B for 2–3 strength days, upper/lower for 4, push/pull/legs for 5–6; circuits plus cardio for weight loss; strength, cardio and mobility for general fitness. A new plan starts the day you set it up.
- **This week:** each day's workout with sets × reps (or minutes). Under each lift it shows your last session and a suggested weight: if you hit every target rep, it adds 5 lb (10 lb for squats, deadlifts and leg press); otherwise it repeats the weight. **Move to…** moves a workout to another day this week, **Edit exercises** swaps an exercise for one that uses the same movement and your equipment, and a missed workout can be moved to the next open day. Use the arrows to see past and future weeks.
- **Log workout:** **Log this** on a planned day pre-fills its exercises, sets and suggested weights; or log a workout from scratch. Strength: reps and weight per set. Cardio: minutes and distance.
- **History:** personal bests per exercise (heaviest set; longest run by distance and time) and past workouts. Delete asks for a second tap.
- Starts with a clearly labeled example plan. General templates only, not medical advice.

### Waypoint (travel card picker)
Built for comparing US travel credit cards: about 14 cards from Chase, Amex, Citi, Capital One and Bilt, plus Delta, United and American airline cards.
- **Card picker:** enter rough monthly spending, the airlines you fly, the highest annual fee you'd pay and how many cards you've opened in the last 24 months. It ranks cards by yearly value after the fee (using rough planning values per point, shown on the page). Cards that reach your airlines come first. Chase cards drop to the bottom with a warning at 5+ recent cards (Chase's "5/24" rule). Answers stay in that browser only.
- **Compare:** every card's fee, earn rate per category and typical sign-up bonus, filterable by bank.
- **Airlines:** pick an airline to see which bank programs transfer to it (miles per 1,000 points) and which airline cards earn its miles directly.
- **Keeping it accurate:** card data is a hand-maintained snapshot in `pages/waypoint-data.js` with a `checked` date. Card terms were last confirmed on the banks' own pages (Dec 2, 2026); anything an official page didn't show (for example Amex's and Citi's transfer partners, and Chase's ratios) is marked **Unconfirmed** on the page with a note. A program's `partnersStatus` / `partnersNote` cover all its partners at once. The page warns when the data is more than about 6 months old. To update: edit the data file, change the `checked` dates, and run `npm test` (it checks every reference, ratio and link).

### TimeSheet (weekly hours & PTO)
Ported from Mark's Excel time-sheet workbook. Hours are counted in tenths of an hour (6-minute units) with the workbook's rounding.
- **First visit:** enter your start (hire) date, lunch start and (optionally) PTO balance, or tap *Use defaults*.
- **Dashboard:** **Clock in** stamps today's In time and keeps Out at the current time until you tap **Stop**. Resuming after a gap offers to log it as a break. **WTL** (working through lunch) skips the 30-minute lunch deduction; the **WTL all week** switch on the week card turns it on for every day and makes new weeks start that way (also in Settings). Every day's In/Out, WTL and break hours can be edited.
- **Week:** total, remaining to 40, and ahead/behind an 8-hour-a-day pace that stops at 40 (on Saturday it expects 40, not 48, so it never plans overtime). Holidays fill in as 8 paid hours (tap *I worked this day* to count real hours instead).
- **Clock-out targets:** when you reach 8.0 hours today, the earliest you can leave and stay on pace, and the hours you'd have at a planned time. Logged breaks push these later by the time you were away.
- **PTO:** your bank, next accrual date and amount (by years of service), max bank and history. When an accrual date passes, a banner asks before adding it.
- **New week:** on Sunday the last week is archived; if it's under 40 hours you're asked whether to cover it with PTO. A floatable holiday in a week with 44+ paid hours is banked.
- **Archive, Planner, Holidays, Settings** tabs: daily history with charts and CSV import/export; a Mon–Fri schedule planner; editable holiday dates per year; backup/restore and reset.

### Ledger (monthly budget)
- **Month:** use the ← and → arrows to move between months. Each month keeps its own paid bills and spending.
- **Take-home pay:** tap the number to change it. That also becomes the default for new months.
- **Bills:** check a bill off when it's paid, and it moves into the **Paid** group (tap it to show or hide). Each bill shows *Due in N days*, *Due today* or *N days late*. Tap the **Bills** heading to collapse the whole list.
- **Spending:** type an amount, pick a category and tap **Add purchase**. The category is remembered for next time. Tap a category row to see what's left and to set the month's total if you need to correct it. A bar turns red when you go over plan.
- **Edit bills & categories:** rename, change amounts and due days, add or remove bills and categories.
- **Import or back up:**
  - *Import* loads a budget file (`.json`, see format below). It replaces bills, categories and pay, and keeps months that aren't in the file. If you already have your own data, it asks you to confirm.
  - *Copy my budget* copies everything as text so you can keep a backup.
- **Clear this month** resets paid bills and spending for the month you're viewing. It asks for a second tap first.
- The page starts with **example data** (marked in orange) until you edit or import your own.

Budget file format (also see [`pages/budget-core.js`](pages/budget-core.js)):

```json
{
  "income": 4000,
  "bills": [{ "id": "rent", "name": "Rent", "amount": 1500, "day": 1 }],
  "cats":  [{ "id": "groc", "name": "Groceries", "planned": 400 }],
  "months": { "2026-10": { "income": 4000, "paid": { "rent": true }, "spent": { "groc": 320.25 } } }
}
```

### Mise (weekly meal plan)
- A week of quick, healthy meals: grab-and-go breakfasts and lunches, and dinners of 30 minutes or less, plus a Sunday prep plan and recipes (tap a meal to open it). The plan itself is fixed; to change meals, edit `pages/meal-plan-core.js`.
- **Grocery list:** check items off as you shop, and the progress bar fills. **Hide pantry items** hides staples you probably already have. **Copy what's left** copies the unchecked items by aisle, ready to paste into a shopping app. **Uncheck all** starts over.

---

## Project design

### What it is
A **static website**: plain HTML, CSS and JavaScript files with no build step and no framework. GitHub Pages serves the `master` branch as-is. The only server-side piece is **Supabase** (a hosted Postgres database with sign-in), which stores each person's tool data so it can sync between devices.

```
Browser ──(HTML/CSS/JS)── GitHub Pages (this repo, public)
   │
   └──(sign-in + saved tool data)── Supabase (private per user, row-level security)
```

### Look and feel
The site is called **Odds & Ends**: the home page leads with the tools, and the resume is one section of the site. Each tool has a short name (Ballpark, Streak, Forge, Waypoint, TimeSheet, Ledger, Mise) with a plain description next to it.

Modeled on modern product sites like apple.com: light gray and white (true black in dark mode), near-black text, one blue used only for clickable things, the device's system font (San Francisco on Apple devices, with Inter as the fallback), pill-shaped buttons and borderless rounded cards. Every color is a CSS variable ("token") in `assets/site.css`, defined once for light and once for dark, so pages never hard-code colors.

### Data and privacy
- **The site is public.** Anyone with the link can read every page and every file in this repo, so personal figures never go in the code. Tools ship with *example* data only.
- **Your own data** lives in two places only: your browser's `localStorage` (works offline, per device), and your row in Supabase's `page_state` table when you're signed in. Row-level security means each signed-in user can read and write only their own rows.
- The Supabase **project URL and publishable key** in `pages/sync.js` are designed to be public. The secret `service_role` key and the database password must never be added to this repo.
- The resume leaves out phone number, street address and security clearance on purpose. The email address is assembled by script so it isn't in the HTML for scrapers.

### Sync design (`pages/sync.js`)
- One table, `public.page_state (user_id, page, data jsonb, updated_at)`, with one row per user per page (`"budget"`, `"meal-plan"`, `"timesheet"`, `"forge"`, `"streak"`). The setup SQL is in `supabase/setup.sql`.
- Sign-in uses the magic link in an email, or email + password (`signInWithPassword`; the password is set while signed in with `updateUser`). Supabase must allow `https://mhutch14.github.io/pages/**` as a redirect URL.
- On sign-in, the page loads the saved row. If none exists yet, it uploads what the device already has. After that, every change is saved (debounced, 0.6 seconds) and the page reloads the row whenever you switch back to the tab.
- If the sign-in library can't load, the page shows a short notice and keeps working locally.

---

## Files

```
index.html                  Home page: site name, tool cards, short About with resume link
resume/index.html           Resume, with print / save-as-PDF
pages/index.html            Tools hub: one card per tool
pages/budget.html           Ledger: monthly budget page (UI and events)
pages/budget-core.js        Budget logic with no DOM access: parsing, money format, due-date status,
                            totals, import checks, example data. Used by the page and the unit tests.
pages/meal-plan.html        Mise: weekly meal plan, recipes and grocery checklist (UI)
pages/meal-plan-core.js     Mise content (week, prep, recipes, grocery list) and grocery logic: progress, copy text
pages/ballpark.html         Ballpark: MLB projections and game simulator (UI)
pages/ballpark-core.js      The simulator with no DOM access: a copy of the Python engine in sports-sim, box scores,
                            odds, playing out a season. Used by the page and the unit tests.
pages/ballpark-data/        model.json (projections, parks, lineups), season.json (standings, schedule), log.json
                            (odds saved before games). Written every morning by the job below; don't edit by hand.
ballpark-log/               The odds as they were saved before each game, one file per season. Never change a line.
.github/workflows/ballpark.yml   The daily job that keeps both current.
pages/streak.html           Streak: habit tracker with schedules, streaks and a calendar (UI)
pages/streak-core.js        Streak logic with no DOM access: schedules, streaks, consistency, due today,
                            cleaning saved data, example habits. Used by the page and the unit tests.
pages/forge.html            Forge: weekly plan, log, history, plan setup (UI)
pages/forge-core.js         Forge logic with no DOM access: exercise library, plan builder, move/swap/missed days,
                            weight suggestions, personal bests, week stats
pages/waypoint.html         Waypoint: travel card picker, compare table, airline lookup (UI)
pages/waypoint-core.js      Waypoint logic with no DOM access: scoring, airline lookup, compare filter, data checks
pages/waypoint-data.js      Waypoint card, program and transfer-partner data (hand-maintained, with checked dates)
pages/timesheet.html        TimeSheet: clock in/out, week, targets, PTO, archive, planner, holidays (UI and flows)
pages/timesheet-core.js     TimeSheet logic with no DOM access: hour rounding, lunch/WTL, targets, PTO accrual,
                            holidays, floating, closing out a week, archive, planner, import, saved-state merge.
                            Used by the page and the unit tests.
pages/sync.js               Shared sign-in + save/load helper for any tool page (Supabase)
pages/vendor/supabase-2.119.0.js   Supabase browser library, served from this site (not a CDN)
                                   so ad blockers and CDN outages don't break sign-in
assets/site.css             Shared theme: color tokens (light + dark), type, nav, cards, buttons, footer
assets/theme.js             Auto / Light / Dark switch; adds itself to the nav, applies before paint
supabase/setup.sql          Creates the page_state table and its row-level security rules (run once)
tests/unit/                 Unit tests for every *-core.js file and the Waypoint data (Node's built-in test runner)
tests/browser/              Browser tests: site.test.js (every page, theme, resume), one file per tool, sync (Playwright + Chromium)
tests/browser/fixtures/     Sample budget file used by the tests (fake numbers)
tests/serve.js              Local preview server: npm run serve
_config.yml                 GitHub Pages settings: keeps tests, notes and setup files off the live site
.vscode/                    VS Code setup: recommended extension, test discovery, tasks, preview and debug
.github/workflows/tests.yml Runs the unit and browser tests on GitHub on every push
package-lock.json           Exact test-tool versions (Playwright)
package.json                Test and preview commands
CLAUDE.md                   Working notes for Claude Code sessions: conventions, privacy rules, how to add a page
```

---

## Working on the site

### Set up on your laptop (VS Code)
One-time installs (all free):
1. **Git**: https://git-scm.com/downloads (on a Mac, running `git --version` in Terminal offers to install it).
2. **Node.js 22 LTS**: https://nodejs.org (the "LTS" installer).
3. **VS Code**: https://code.visualstudio.com
4. **Google Chrome** or Microsoft Edge, for viewing the site from VS Code.

Get the project:
1. In VS Code: **Ctrl+Shift+P** (Cmd+Shift+P on a Mac) → **Git: Clone** → paste `https://github.com/mhutch14/mhutch14.github.io.git` → pick a folder (e.g. Documents) → **Open**.
2. Click **Yes, I trust the authors** when asked.
3. Accept the pop-up to install the recommended extension (**Node.js Test Runner**), which puts the tests in the Testing panel.
4. **Terminal → Run Task… → First-time setup**. This installs Playwright and its Chromium browser (a few minutes, about 200 MB).

Day to day:
| To... | Do this |
|---|---|
| See and run the tests | **Testing** panel (beaker icon on the left): run all, one file or one test; failures show inline in the code. Or **Terminal → Run Task… → Unit tests / Browser tests / All tests**. |
| Preview the site | **Run and Debug** (Ctrl+Shift+D) → **Open the site in Chrome** → ▶. It starts the local server and opens http://127.0.0.1:8080. (Edge: change `"chrome"` to `"msedge"` in `.vscode/launch.json`.) |
| Step through a test | Set a breakpoint (click left of a line number), then **Run and Debug → Debug the open test file** with that test file open. |
| Publish | **Source Control** panel: write a message, **Commit**, then **Sync Changes**. Pushing to `master` publishes the live site in a minute or two, and GitHub runs the tests (see the repo's Actions tab). Run **All tests** first. |
| Get changes made elsewhere (e.g. in a Claude session) | **Source Control → ⋯ → Pull** (or the sync arrows in the status bar). |

The first push asks you to sign in to GitHub in the browser; VS Code remembers it after that.

Project files for VS Code live in `.vscode/`: `extensions.json` (recommended extension), `settings.json` (test discovery), `tasks.json` (the tasks above) and `launch.json` (preview and debugging).

### Preview locally
```bash
npm run serve
```
Then open http://127.0.0.1:8080. Pages use root-relative links (`/assets/...`), so open them through this server rather than double-clicking the files.

### Run the tests
Unit tests need only Node 20 or newer:
```bash
npm test
```
Browser tests need Playwright and Chromium, installed once:
```bash
npm ci
```
```bash
npx playwright install chromium
```
```bash
npm run test:browser
```
Or run both:
```bash
npm run test:all
```

What's covered, by tool (all test data is made up):

| Area | Unit tests (120) | Browser tests (118) |
|---|---|---|
| Whole site | | Every page loads with no errors, has the shared nav and footer, and fits a phone in dark mode; every internal link works; the theme switch cycles and is remembered; the home page leads with "Odds & Ends" and the tools. |
| Resume | | Mark's name as the heading; email, GitHub and LinkedIn shown; no phone, street address or clearance; email not in the HTML source; Copy email; print button; menu, footer and buttons hidden when printing. |
| Ballpark | Chances, win odds and runs match the Python engine on 15 games (`tests/unit/fixtures/ballpark-check.json`), box scores that add up, series and over/under odds, playing out a season, scoring the log, complete data with no betting lines. | Standings and grouping, one season, team links and Back, over/under, matchup changes, lineup swaps, weather, box score, games by day, in-season view with made-up results, missing data, phone layout. |
| Streak | Dates across month and year ends, reading and writing schedules, daily, set-day and weekly streaks (today doesn't break one; a short week does), best streak, consistency since the start date, due today, cleaning saved data, example data. | Example habits, ticking today and reload, fixing a past day, adding a weekly habit, the Quitting column, edit to set weekdays, delete with Keep it, quick add, phone layout, sync upload and loading from another device. |
| Forge | Plan builder (splits by goal and days, reps by goal, exercises by session length, equipment limits, 7-day plans), plan start date, move, swap, missed days and rolling forward, weight suggestions, personal bests, week stats, log drafts, saved-state loading. | Example plan, plan setup and preview, missed-workout roll-forward, log from plan with history and bests, next week's weight suggestion, move and swap, cardio log, two-tap delete, empty-workout message, reload, phone layout, sync. |
| Waypoint | Scoring (fee limit, airline-first ranking, poor ratios, rent, Chase 5/24, reasons), airline lookup (including Unconfirmed status), compare filters, data-age warning, checks on every reference, ratio and link in the card data. | Data date and old-data warning, top 3 with reasons, airline-first ranking, fee limit and show all, 5/24 warning, remembered answers, compare by bank, airline lookup, phone layout. |
| TimeSheet | Hours (lunch, WTL and WTL all week, tenths, breaks, holidays), expected hours capped at 40, clock-out targets (8-hour, even, plan, with a logged break, on a Saturday), PTO accrual (dates, amounts, pending, cap), holiday dates and floating, closing out a week (short week and PTO, full week, floated holiday with and without a PTO cost), archive, planner, pasted import, older saved data. | First-visit setup, week totals and pace, Saturday aiming for 40, clock in and reload, editing days and WTL, WTL all week, new-week close-out with or without PTO and "Not yet", accrual banner, logging a break, clock-out targets, planner, pasted import, backup export/restore, tabs, phone layout, sync. |
| Ledger | Number parsing, money formatting, due-date status (late, today, soon, later, short months), totals, progress bars, purchases without rounding drift, import checks (valid and bad files, trimming, clamping). | Example data, import (bad files, confirmation), past months, add-purchase bar, set total and over-plan, paid-bill grouping, collapse remembered, edit mode, take-home pay, clear month, Copy my budget, phone layout. |
| Mise | Week and dinners of 30 minutes or less, a recipe for every dinner, Sunday prep, grocery ids and pantry flags, progress with pantry hidden, copy text by aisle. | Checklist, hide pantry, copy list, uncheck all. |
| Sync | | With a fake Supabase: sign-in link email, password sign-in (and a wrong one), setting a password, loading saved data, first upload, sign out, offline fallback. |

The browser tests never contact the real Supabase project.

### Publish
Commit and push to `master`. GitHub Pages rebuilds in about a minute. Check progress under the repo's **Actions** tab ("pages build and deployment").

### Add a new life tool
1. Copy the structure of an existing tool page into `pages/<name>.html`: the head links to `site.css` and `theme.js`, then the shared nav and footer. See "Every page" in `CLAUDE.md`.
2. Start it with clearly labeled example data.
3. To sync it, load `vendor/supabase-2.119.0.js` and `sync.js`, then call `PageSync.init({ page: "<name>", mount, initial, onData })` and `PageSync.save(state)` on every change.
4. Give it a short name, and add a card to `pages/index.html` and to the Tools grid on `index.html`.
5. Put its logic in a separate `pages/<name>-core.js` file (no DOM access) with unit tests in `tests/unit/`.
6. Add the page to `PAGES` in `tests/browser/helpers.js` and `SECTION` in `tests/browser/site.test.js` (load, nav, phone and link checks), and add `tests/browser/<name>.test.js` for its features.
7. Update this README: page table, how-to section, files list and test counts.

### Supabase setup (already done; for reference)
1. Run `supabase/setup.sql` in the Supabase SQL Editor.
2. Under **Authentication → URL Configuration**, set Site URL to `https://mhutch14.github.io/pages/` and add Redirect URL `https://mhutch14.github.io/pages/**`.
3. After signing in on your devices, turn off **Allow new users to sign up** under **Authentication → Sign In / Providers**.
4. Free-tier projects pause after about a week without use. Un-pause from the Supabase dashboard; no data is lost.
