# mhutch14.github.io

Mark's personal website, "Odds & Ends", served by GitHub Pages from the `master` branch at https://mhutch14.github.io. It's mainly day-to-day life tools, each with a short name (Ballpark = baseball simulator, Streak = habit tracker, Forge = workout planner, Waypoint = travel card picker, TimeSheet = work hours & PTO, Ledger = budget, Mise = meal plan), plus a resume section. Mark's name is the heading only on the resume page; the nav brand and home heading are "Odds & Ends".

## Site map

| URL | File | What it is |
|---|---|---|
| `/` | `index.html` | Home: site name, tool cards, short About with resume link |
| `/resume/` | `resume/index.html` | Full resume (has a print / save-as-PDF button) |
| `/pages/` | `pages/index.html` | "Tools" hub: list of tool pages |
| `/pages/<name>.html` | `pages/<name>.html` | One life tool per file: `ballpark`, `streak`, `forge`, `waypoint`, `timesheet`, `budget` (Ledger), `meal-plan` (Mise) |

README.md has the full file list, how-to-use guide and design notes. Keep it current when you add or change pages.

Logic worth testing goes in a DOM-free `pages/<name>-core.js` (every tool has one: `ballpark-core.js`, `streak-core.js`, `forge-core.js`, `waypoint-core.js` + `waypoint-data.js`, `timesheet-core.js`, `budget-core.js`, `meal-plan-core.js`), loaded by the page and required by unit tests.
Shared files: `assets/site.css` (theme tokens, nav, cards, buttons), `assets/theme.js` (light/dark switch), `pages/sync.js` + `pages/vendor/` (Supabase sync), `supabase/setup.sql`.
Keep the `/pages/` URL for life tools: Supabase sign-in redirects and bookmarks point there.

## Every page

1. Full `<!doctype html>` page with charset and viewport meta, the Google Fonts link (Inter only, as a fallback for the system font) `<link rel="stylesheet" href="/assets/site.css?v=N">`, and right after it `<script src="/assets/theme.js?v=N"></script>` (the Auto/Light/Dark switch; it adds itself to the nav and must load in `<head>` so there's no flash of the wrong theme). Put page-specific CSS in a `<style>` after it. Use the tokens from `site.css`, never hard-coded colors. The look is modeled on modern product sites like apple.com: light gray/white (black in dark mode), near-black text, one blue used only for clickable things, the system font (Inter fallback) in semibold, pill buttons, borderless rounded cards. Avoid display fonts, monospace text, uppercase letter-spaced labels, colored words in headings, and decorative rules.
2. Start the body with the shared nav, with `aria-current="page"` on the current section:
   ```html
   <nav class="site-nav" style="--maxw:1100px" aria-label="Site">
     <a class="brand" href="/">Odds &amp; Ends</a>
     <div class="links"><a href="/">Home</a><a href="/pages/" aria-current="page">Tools</a><a href="/resume/">Resume</a></div>
   </nav>
   ```
   If a new top-level section is added, add its link to the nav on every page.
3. End with `<footer class="site-foot">`.
4. Dark colors are defined twice in `site.css` (device setting and `[data-theme="dark"]`); keep both blocks identical.
5. When `site.css`, `theme.js` or `sync.js` changes, bump its `?v=N` on every page that loads it so browsers fetch the new copy.

## Adding a life tool

1. Create `pages/<short-name>.html` following "Every page".
2. Give it a short name (like Ledger or Mise) with a plain description beside it. Add a card at the top of the list in `pages/index.html` (name, date, one-line description, tags, arrow). Also add it to the Tools grid on the home page, `index.html`.
3. New tools start with clearly labeled example data, never invented personal figures.
4. Put its logic in `pages/<short-name>-core.js` with unit tests in `tests/unit/`, add the page to `PAGES` in `tests/browser/helpers.js` and to `SECTION` in `tests/browser/site.test.js`, and add a `tests/browser/<short-name>.test.js` for its features. Update README.md (page table, how-to section, files, test counts).

## Waypoint card data

`pages/waypoint-data.js` is a hand-maintained snapshot of card terms and airline transfer partners. Keep every fact's `checked` date honest, mark anything the sources disagree on `status: "unconfirmed"` with a note, link each card and program to the bank's official page, and never present it as financial advice. The banks' sites are blocked in the Default cloud environment; the "mhutch14.github.io" environment allows them, for checking terms against official pages.

## Ballpark data and engine

`pages/ballpark-core.js` is a copy of the Python engine in github.com/mhutch14/sports-sim. Change the model there first, then here, and refresh `tests/unit/fixtures/ballpark-check.json` with `python -m sportsim.mlb.website --check`; the unit tests compare the two. `pages/ballpark-data/*.json` is written by that command, never by hand: `.github/workflows/ballpark.yml` runs it every morning on `master` and saves odds in `ballpark-log/` on game days (never change those lines), so pull before you work here. That job uses sports-sim's `main`. Publish only the simulator's own output, names and the schedule: no betting lines, no bulk player stats, no team logos or player photos. Never present it as betting advice.

## Privacy

The site is public. Allowed: name, Groton CT (city/state only), email (assembled in JS on the resume page, not plain in HTML), GitHub and LinkedIn links.
Never publish: street address, phone number, security clearance status, or anything beyond the user's resume wording about classified/defense work. Ask before adding any other personal details.

## Saving data across devices (Supabase)

Pages can sync their state through Supabase with the shared helper `pages/sync.js`.

- The database has one table, `public.page_state` (user_id, page, data jsonb, updated_at). Row-level security limits each row to the signed-in user who owns it. Its setup is in `supabase/setup.sql`. If you change the table, put the new SQL there too and tell the user to run it in Supabase's SQL Editor.
- The project URL and the publishable key are at the top of `sync.js`. Both are meant to be public. Never put the `service_role` key or the database password in this repo.
- Users sign in with the magic link in an email, or with email + password (set from the signed-in sync box). The page URL has to be in Supabase under Authentication → URL Configuration → Redirect URLs (`https://mhutch14.github.io/pages/**` covers every life tool).
- To use it in a page, load `vendor/supabase-2.119.0.js`, then `sync.js?v=N`, then:
  ```js
  PageSync.init({ page: "<short-name>", mount: el, initial: () => state, onData: d => { /* apply d */ } });
  PageSync.save(state); // on every change
  ```
  Keep localStorage as the offline copy, so the page still works without sign-in or offline. `pages/meal-plan.html` and `pages/budget.html` are working examples.

## Tests

- `npm test`: unit tests in `tests/unit/` (Node's built-in runner, no install).
- `npm run test:browser`: Playwright tests in `tests/browser/` (every page's load, nav, phone fit and links; theme; resume; one file per tool; sync with a fake Supabase). Needs `npm ci` and `npx playwright install chromium`, or set `CHROMIUM_PATH`.
- GitHub runs both on every push (`.github/workflows/tests.yml`); check with `gh api repos/mhutch14/mhutch14.github.io/actions/runs?per_page=3`.
- Run both before pushing, and add tests for new behavior. Test data must be fake (`tests/browser/fixtures/`), never the user's real figures.
- `_config.yml` keeps tests, notes and setup files off the live site; add new non-site files to its `exclude` list.

## Publishing

Commit and push to `master`. GitHub Pages updates within a minute or two; browsers may cache pages for up to 10 minutes.
