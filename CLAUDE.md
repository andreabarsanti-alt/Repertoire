# CLAUDE.md

Repertoire is a single-page web app for managing a musical repertoire. It runs on an iPad via GitHub Pages, with no backend and no build step (except the generated old-Safari copies).

This file holds the current state and the rules. **How each part works is in `docs/`: read the matching file before changing that part, and update it afterwards.**

| Working on | Read |
|---|---|
| Page structure, old Safari, script-injection safety, header, language, choice boxes, update check, tests, profiles | [docs/architecture.md](docs/architecture.md) |
| Repo files, `db` format and field meanings, sync and the Local tab, backups, keys and spelling | [docs/data.md](docs/data.md) |
| Admin tab, accounts and roles, My songs, proposals, copy/move, Follow lead, Global lead, guest mode, Translation screen | [docs/bands.md](docs/bands.md) |
| Songs tab, song forms, import, chord sheet reviewer, chord reader and editor, pedal | [docs/songs.md](docs/songs.md) |
| Setlists, sections, pickers, print | [docs/setlists.md](docs/setlists.md) |
| Live and Gigs tabs, requests, likes, visits, past gigs, QR, `request.html` | [docs/live.md](docs/live.md) |
| Firebase console setup and the database rules | [FIREBASE_SETUP.md](FIREBASE_SETUP.md) |
| What's done and what's left | [plans/overall-plan.md](plans/overall-plan.md) |

## Current state (2026-12-31)

- **Version 3.4.0** (2026-12-31). `main` = the live app.
- **History restarted** (Andrea, 2027-01-02): this repo's history is a single commit from that day on; the older history is a private backup in the project files (`history-cleanup/`). The old tags and releases went with it. Never push or merge from a clone made before it: that would make the old history public again.
- **No `dev` any more** (Andrea, 2026-12-23): the `dev` branch and the `dev/` test page were removed. The app's test-copy code (`IS_DEV_COPY`, `DATA_NS`) is still there but only switches on at a `/dev/` address.
- **Repos**: the app is `andreabarsanti-alt/Repertoire` (public, Pages from `main`). The data is private: `repertoire-bands/Repertoire-data`, branch `data` (`songs.json`, `band_<band>.json`, live snapshots, Firebase backups). Each person's own files (`user_<band>_<login>.json`, `mine_<login>.json`, `proposals/<band>/…`) are in `repertoire-bands/Repertoire-personal`, branch `user/<login>`. People sign in with one email and password (Firebase); the app then uses one shared GitHub token kept in Firebase `secrets/github`. Lead or mate is applied by the app. People not switched yet use their own token.
- **Firebase** (project `two-of-us-live`, Realtime Database): `admins`, `members/<band>/<uid>`, `people/<uid>`, `users/<uid>`, `secrets/github`, `secrets/accounts`, `gigs/<band>`, `follow/<band>` (📡 any member leads, one at a time), `gfollow/<live|next>` (🌍 Global lead, anyone signed in). The rules are in `FIREBASE_SETUP.md`; Andrea pastes them in the console (a token can't publish them). Andrea is the admin.
- **Bands**: `two_of_us`, `loose_ends`, `loose_ends_acoustic`.

## Andrea's standing rules

**Working**
- Reply in English, briefly; don't propose extra work.
- Every change updates the matching `docs/` file and README (and `plans/` when a phase moves). This file changes only when the state, a rule or the file list does. Describe what the app does now; git keeps the history.
- Bump `APP_BUILD` in every commit that changes `index.html`.
- After changing `index.html` or `request.html`, run `node tools/build-legacy.mjs` and commit the regenerated `legacy.js`/`request-legacy.js` (and the loader's `?v=`) with it.
- Run the tests: `node --test tests/run-node.mjs`, or on a Mac without node `osascript -l JavaScript tests/run-jxa.js .`. They test `index.html`. Add a case when changing the data model.
- All work goes to `main`, with a temporary branch for anything big.
- After pushing, wait for the Pages deploy before calling it live (Andrea checks the build stamp at the bottom of the ⋯ menu).
- The shared GitHub token and the account key live only in Firebase `secrets`: never in the code, the repos, a chat or a log. The Web API key and database URL are not secrets and are built in.
- Never write the real data (`data` branch, real Firebase nodes) to test. Don't delete branches, files or data without Andrea approving a list first.
- **Without credentials** (e.g. a cloud session) you can edit the code and docs and run the tests, but you can't read the private data repos or Firebase. Say so rather than guess at data.

**App behaviour**
- Every clear, reset, remove or delete asks with `confirm()` first; toggles never clear anything. Reversible marks (✕ dismiss a request, which has ↺) don't need one.
- Never spell E#, Fb, Cb or B#.
- The band key never moves: half-step tuning only changes the capo. Editors show sheets in the original key; only the reader and preview transpose. A line starting with `!` is a chord line.
- Songs are unique (one id in `songs.json`); duplicating is always an explicit ⧉ Copy.
- Anything from data inside an inline handler goes through `jsq()`, links through `safeHref`, images through `safeImg`, text through `esc()`.
- On/off settings are choice boxes (`.cb`), never visible checkboxes. New UI text gets its Italian in `I18N_IT` (audience page: written in Italian, English in `RQ_EN`).
- Keep to Safari 12-safe APIs or guard them.
- Removed on purpose, don't bring back: Play mode, ❤/🙋 totals in the Songs tab, song links on songs, the Visualizer tab, the repo check at start.

## Files

| File | Description |
|------|-------------|
| `index.html` | The entire app: HTML, CSS, JavaScript |
| `request.html` | Public audience page (phone), opened from the QR code. Standalone, shares no code with `index.html` |
| `screen.html` | The 🌐 Translation screen: a device with no account shows the words of a global leader's open song, translated. Standalone, plain ES5 (no generated copy). Link only in the 📡 menu, never on the audience page |
| `r/index.html`, `r/<band>/index.html` | Short audience links redirecting to `request.html`, with a static title per band for link previews |
| `legacy.js`, `request-legacy.js` | Generated copies for iOS 12–13 (`tools/build-legacy.mjs`, `.github/workflows/legacy.yml`). Never edited by hand |
| `tests/`, `.github/workflows/tests.yml` | Tests of the data logic, of the database rules (`tests/rules/`) and of the sign-in and of 📡 Lead/Follow in a browser (`tests/browser/`) |
| `docs/` | How each part works (table above) |
| `plans/` | Roadmap: what's done and what's left; not read by the app |
