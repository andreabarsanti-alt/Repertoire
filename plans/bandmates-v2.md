# Users, bands, merges and Follow lead: plan v2

> The combined roadmap is in [overall-plan.md](overall-plan.md); this file holds the details.

Status: built and live (v3.0.0, 2026-12-01). Revised 2026-11-29 with Andrea's answers. Replaced the v1 plan (`bandmates-follow-lead.md`, removed in the clean-up). Where this plan and CLAUDE.md differ, CLAUDE.md describes what was built.

Scope: users, bands, leads, merge proposals, setlist moves and duplication, Follow lead, fetching a missing song by its permanent id. **Out of scope**: Live, Requests, Past gigs and the audience page. They stay lead-only, and their restructure is planned in [live-restructure.md](live-restructure.md). Its first step (the Tap play/speed checkbox) goes before everything here.

The code review of 2026-11-29 ([doc](https://claude.ai/artifact/HHKfoybdbj5mnpryqJuYSZ), items #1–#15) is folded into the build order. Review items are marked **R#n**.

## Decided (Andrea, 2026-11-29)

- **Users** belong to one or more **bands**, and a band has one or more **leads**. Short term, Andrea is the only user.
- **Only leads approve** merges and change band songs. Users propose: add songs (for at least one band), change band songs, change band setlists.
- Users push **their own setlists and settings**.
- Setlists **duplicate and move** band → user and band → band.
- **GitHub stays** the store. More tokens, branches and dedicated tokens are fine.
- **A song exists once, with one permanent id.** **Key is per band, capo is per user.** For example, a song originally in G can be in G for Loose Ends and in F for Two of Us, with a different capo for each player.
- **Follow lead** has its own switch, not tied to Live: the header's 📡 button, one tap toggles Off ↔ Lead (leads) or Off ↔ Follow (mates), no popup.
- Missing songs are **requested and received** by the bandmate's app. The id prevents a duplicate when the song is pulled later.
- **Everyone sees song changes.** A band that really needs its own version duplicates the song.
- **Harp is per band. Half-step tuning is per band, and a user can override it locally. Keyboard Mode is per user.**
- **The same person in two bands is effectively two users** who share one login and token.

## Data model: song once, key per band, capo per user

Three kinds of file on the `data` branch. The band file replaces `repertoire_<band>.json`.

**`songs.json`** (the shared catalogue, one entry per song id):
- `title`, `tags`, `origKey` (the original recording's key, for information). (`ugLink` was dropped on 2026-12-01.)
- `crd` + **`crdKey`**: the sheet, plus the key it's written in.
- Today every sheet is stored as played in its band's playing key (since 2026-11-26). The migration sets `crdKey` to that playing key and doesn't touch a single chord, so every sheet still shows exactly as written to the player whose key it was written in.
- Anyone else sees it transposed (see below).

**`band_<band>.json`** (per band):
- `tuneUp`: the band's half-step tuning.
- `songs: {id: {key, harp, tryOut}}`. This lists which catalogue songs the band plays, and the band's **key** for each (the sounding root, today's `s.key`).
- `setlists`, `tagMeta`, `members: {githubLogin: 'lead'|'mate'}` (informational; see Access), and `rev`.

**`user_<band>_<login>.json`** (one per user per band, since the same person in two bands is effectively two users sharing one login):
- `songs: {id: {capo, autoSpeed, lyricsOnly}}`.
- `tuneUp`: optional, overrides the band's tuning for this user only.
- `setlists` (**My setlists**).
- `settings`: Keyboard Mode, pedal mapping, Scroll %. These are device-local today. Andrea is on keyboard in Loose Ends and on guitar in Two of Us, so Keyboard Mode follows the band.

**One rule ties it together**, as today but with each value from its owner: playing key = band key − user capo + (tuneUp ? 1 : 0), where tuneUp is the user's override if set, else the band's. The reader shows `crd` transposed from `crdKey` to that playing key.
- When they match (the player who wrote it), nothing is transposed.
- Editing a sheet in the reader saves it in the editor's playing key and updates `crdKey`, so it stays as played for whoever last edited it.
- Keyboard Mode's "Transpose ±N" is just this user's capo, as today.

**What's per what**:

| Field | Owner |
|---|---|
| title, tags, chords, original key | song (shared) |
| key, harp, Not ready, half-step tuning | band |
| capo, tuning override, auto-scroll speed, lyrics only, Keyboard Mode, My setlists | user in that band |

**Existing data**:
- Two of Us has 131 songs, Loose Ends 45. Only **one song is in both** ("I'm on fire": E capo 1 vs E capo 4, two separate sheets with different ids).
- The migration asks Andrea which sheet to keep, keeps one id, and maps the other id onto it everywhere it's referenced.

## Access: tokens and branches

- **Short term (Andrea only)**: Andrea's token does everything, as now.
- **Other users** each get their own GitHub account, added as a collaborator, with a **fine-grained token limited to the data repo, Contents read/write**.
- **The data moves to its own private repo** in a GitHub organization (see "Data repo: private" below). A token for the app repo could push to `main`, which is the live app code. The app already takes owner/repo/branch per profile, so this is a config change plus a one-time copy.
- **Branches**:
  - `data`: songs and band files. Only leads write it.
  - `user/<login>`: that user's `user_<band>_<login>.json` files and their proposals. That user writes it, and leads write proposal status.
- **Enforcement**: on the free plan, "only leads write `data`" is enforced by the app only (see below).
- **Every write is conditional** (R#4): the app remembers the SHA it last read for each file and sends it with the PUT. If someone else changed the file, GitHub answers 409, and the app goes to the merge screen instead of overwriting.

## Data repo: private (Andrea, 2026-11-30)

Andrea: the songs repo can't be public. My call:
- **A private `Repertoire-data` repo, owned by a free GitHub organization** (for example `repertoire-bands`), with Andrea as the owner. The app stays public on GitHub Pages in today's repo, and only the data moves.
- **Why an organization**: a fine-grained token can only reach repos owned by its own account or by an organization. It can't reach a private repo on someone else's personal account. In an org, each member makes a fine-grained token limited to `Repertoire-data`, Contents read/write. The free plan includes private repos and unlimited members.
- **Roles are enforced by GitHub, with two repos** (2026-12-01). Rulesets need the paid plan, so instead each person's own files (user, My songs, proposals) moved to `Repertoire-personal` (one branch per person, as before). Team **mates** has write on that repo only; the org default (read) lets them read `Repertoire-data`; team **leads** writes both. Everyone can still write anyone's branch in the personal repo, so a lead's accept checks the proposal file's last commit author against its `by` and branch. Old `user/` branches in `Repertoire-data` are read as a fallback until the next push writes the file across.
- **Everything private goes there**: band and song files, users' files, proposals, `live_snapshots/` and `firebase_backup/`. That also settles R#6, so names and messages no longer sit in a public repo.
- **Consequences**:
  - Every user needs a token, including Andrea on a new device. The anonymous read of the public `data` branch goes away (`fetchRepoData` without a token, and the raw.githubusercontent fallback).
  - The audience page never read this data, so it's unaffected.
- **The public `data` branch** is deleted from the app repo once the move is checked (with a confirm). Its history stays in git until then, and anything already public can't be made unpublic.

## Admin tab (Andrea, 2026-11-30)

A tab shown only to admins (Andrea: `admins/<uid>` in Firebase, owner of the GitHub org).
- **Proposals** (first section, 2026-12-01): the open band's open proposals, with Review; the tab button shows how many are open, notification style. The Songs tab's 📥 Proposals button is for the other leads.
- **Mates** (2026-12-01): their own Proposals tab (status, answers, 🗑 Clear on answered ones with a confirm), with a badge counting answers not cleared yet.
- **Bands**: create a band (id, name). This writes `band_<band>.json` and the Firebase `members/<band>` list. Rename a band.
- **Leads and members**: add or remove a person as lead or mate of a band (GitHub login + Firebase account), in the band file's `members` and in Firebase. Inviting someone to the org and creating their Firebase account are still done on github.com and in the Firebase console; the tab links to both pages.
- **Delete a song for good**: removes it from `songs.json` and from every band file (with a confirm naming the bands that still have it, and the setlists that use it).
  - Users' setlists keep their item titles, so the song shows as "missing: *Title*".
  - The id is never reused.
- **A band's own delete only hides the song**: a lead's 🗑 sets `hidden: true` on the band entry. The band no longer sees it in Songs, pickers or the audience page, and the catalogue and other bands keep it.
  - The band can bring it back from a "Hidden songs" list.
  - Existing setlist items that point to a hidden song still show it, greyed.
- **More for the admin** (proposed, each small):
  - **Band details**: name, Instagram handle, TinyURL and band name for the audience page. These are hardcoded today (`BAND_NAMES`, `LIVE_INSTAGRAM`, `LIVE_TINY_LINKS`, copied in `index.html` and `request.html`), and would move to the band file plus Firebase `info`. The static `r/<band>/` folder for link previews still needs a commit, which the tab can make with Andrea's token. This replaces today's ✎ Edit profiles.
  - **People overview**: everyone, their bands and roles, and when they last pushed (from git). **Remove a person** takes them out of every band and Firebase member list (with a confirm), and links to the org page to remove them from GitHub.
  - **Catalogue clean-up**:
    - songs no band plays, or hidden everywhere: delete for good or restore;
    - **possible duplicates** (same title, different ids): merge into one id, rewriting every band file, setlist and user file that references the other.
  - **All proposals** across bands, including stale ones (base very old, or the proposer left), with close.
  - **History and restore**: a song's change history from git (who changed it and when). **Restore** a file (or one song) to an earlier version, with a confirm. This replaces branch-backups by hand.
  - **Health check**: the token's access, the Firebase rules version (detects rules that weren't re-pasted), open `user/*` branches, and the last backup.

## My songs (Andrea, 2026-12-01)

Every user has a personal space by default, like a solo band of their own, shown together with whichever band is open.
- **Where**: `mine_<login>.json` on the user's own branch (`user/<login>`), `{songs: {id: {title, tags, origKey, crd, crdKey, key, harp, capo, autoSpeed, lyricsOnly}}}` (since v3.0.0 in `Repertoire-personal`; a reference to a catalogue song holds only `{ref: true, key, harp, …}`). One file per user, shared across their bands. Ids come from the same generator as band songs, so an id never clashes.
- **Who writes it**: only the user, with a normal push (mates already push their own branch). No lead needed.
- **Shown with the band**: in the Songs list, the Add Songs/Alternate pickers and the chord reader, marked 👤 and visible only to their owner. They can go into the band's setlists only through a proposal; in My setlists directly.
- **Follow lead**: a lead can open a 👤 song for followers; it travels as a missing song does (the payload says it's the lead's own, so a follower stores it as a 👤 song of theirs, not a band song).
- **Propose to band**: a 👤 song's **Propose to band** makes an `addSong` proposal with the same id (see Merges). Once a lead accepts, the song is in `songs.json` and the band file; the 👤 copy is dropped on the next pull and the user's capo/speed move to their band user file.
- **A band song edited by a mate** becomes an `editSong`/`editBandSong` proposal instead of staying on the device (today's step 16 behaviour is the stopgap).

## Merges (proposals)

It works like git: a proposal records the version it was made from, and the lead merges three-way (base, proposed, current).

- **A proposal** is a file on the proposer's branch, `proposals/<band>/<id>.json` = `{by, at, note, baseSha, ops, status, reply}`.
  - `baseSha` is the `data` commit the user started from, so the lead's app can read the exact base.
- **Operations**:
  - `addSong {song, bandKey}`: a new catalogue entry with a new id, plus the band entry. Proposing it for two bands creates one proposal per band with the same id, and each band's lead decides on their own.
  - `editSong {id, set: {fields}}` for catalogue fields, and `editBandSong {id, set: {key, harp, tryOut}}`.
  - `addSetlist`, `editSetlist {id, ops}`, `deleteSetlist {id}`.
- **Setlist items get ids** (`iid`, a one-time migration), so edits survive reordering. Setlist ops are `insert {iid, after}`, `remove {iid}`, `move {iid, after}` and `setField`.
- **Making one**: the user edits a band song or setlist in a draft (shown with a banner), and **⬆ Propose** writes the diff against the base.
- **Review** (lead's app, a **Proposals** badge):
  - It lists `user/*` branches with open proposals.
  - For each op it shows proposed vs current. A field still at its base merges cleanly. A field both sides changed is a conflict, and the lead picks a side or edits the result.
  - Chord sheets show a line diff side by side. An automatic line-level merge (diff3) can come later.
  - Accept or reject per op, plus a reply. Applying is one conditional PUT of `songs.json` and the band file, then the status is written to the proposal.
- **Chord edits are shared**: a merged change to `crd` changes the sheet for every band that plays the song. That fits "the song exists once", but see the open questions.
- **Proposals are untrusted input**: they're shape- and size-checked and rendered escaped. This requires R#1.

## Setlist moves and duplication

- **Duplicate** (already exists) works across targets: the same band, another band, or **My setlists**.
- **Move** = duplicate + delete the original. The delete needs a lead of the source band and a confirm (standing rule).
- **Into a band**: a lead of that band writes it directly. Anyone else sends an `addSetlist` proposal.
- **Songs the target band doesn't play yet** (same id, already in the catalogue): only a band entry is needed (`{key}`, prefilled from the source band's key).
  - A target lead adds it directly. For anyone else it goes into the same proposal as `editBandSong` ops.
  - No song is ever copied.
- **My setlists**: songs resolve from the catalogue by id, with the key from whichever of the user's bands the setlist was taken from (`fromBand`). Items keep a title, so a song removed later shows as "missing: *Title*".

## Follow lead

GitHub can't do real time, so this part uses Firebase, as Live does today.

- **Follow node**: `follow/<band>` = `{id, title, at, by}`. Written by the lead's app in `openCrdReader` while its **📡 Lead** switch is on. Only opening is sent; closing, scrolling, auto-scroll and pedal stay local.
- **The mate's app**: a **Follow** switch opens an EventSource on `follow/<band>`. On each new `at` it opens song `id` with the mate's own capo, tuning, speed and Scroll %.
- **Missing song: request and response.**
  - If the mate's copy doesn't have `id`, or is older than the lead's (the lead's app also sends the song's `rev`), the mate's app writes `follow/<band>/want/<uid>` = `{id, at}`.
  - The lead's app (which is open and online, since it just opened the song) answers at `follow/<band>/songs/<id>` = the catalogue entry + the band entry.
  - The mate's app stores it under that id and opens it. The next ⬇ Pull overwrites it in place with the same id, so there's no duplicate.
  - The answer is deleted when the lead's app writes the next song, or after a short time.
  - This covers songs the lead added or edited and hasn't pushed.
- **Rules** (R#7): members only, by uid.
  - `admins/<uid>` replaces the hardcoded email everywhere (21×, `gigs/` included), and self sign-up is turned off.
  - A `firebase/members/<band>/<uid>: 'lead'|'mate'` list: leads write `follow`, mates write only their own `want` entry, and only members read.
  - These are Firebase accounts (email/password), separate from the GitHub accounts. A user has both.
- With two leads, whoever opened last wins (`by` is shown). Each follower holds one Firebase connection, against the free plan's limit of 100.

## How we develop it (Andrea, 2026-11-29)

From the song migration on, the work happens on branches instead of straight on `main`, with Claude Code on Andrea's Mac.
- **App code**: a `dev` branch (or one branch per phase) in the app repo. `main` stays the live app on the iPad until a phase is done and tested, then it's merged.
- **Data**: the migration writes the new files to a `data-next` branch, and the `dev` app reads `data-next`. `data` and the live app aren't touched until both are switched together.
  - Before switching: a backup branch of `data`, and one last migration run from the newest `data`, so nothing pushed meanwhile is lost.
- **Running it**:
  - On the Mac, `python3 -m http.server` serves the app at `http://localhost:8000`, and Claude Code drives it with Playwright or Chrome: screenshots, console, clicks.
  - The clipboard, the share sheet and the home-screen app need https, so iPad testing goes through a second Pages site: a `Repertoire-dev` repo that the `dev` branch is pushed to, served at `<owner>.github.io/Repertoire-dev/`.
- **Firebase while testing**: Follow lead uses a test band id (for example `test_two_of_us`) under its own node, so tests never touch the real `gigs/` or the real audience page.
- **Follow lead tests** need two devices: the Mac's browser as the lead, the iPad as the mate (or two browser windows on the Mac).
- **Multi-user tests** (Andrea asked): on the Mac, Claude plays several users at once, each in its own isolated browser context (separate localStorage, token and sign-in). For example:
  - a lead and a mate of `test_two_of_us`;
  - a second lead;
  - one person who leads `test_loose_ends` and is a mate in `test_two_of_us`.
  - Scripted scenarios:
    - a mate proposes a new song and the lead approves;
    - two leads edit the same song (a 409 goes to the merge screen);
    - a proposal against an old base (three-way merge);
    - a setlist moved between bands and into My setlists;
    - Follow lead with the mate missing the song (request/response);
    - a mate trying to write `data` (refused);
    - the same login in two bands keeping separate capo and Keyboard Mode.
  - **Andrea sets up once**: 2–3 Firebase test accounts in the console, and one extra GitHub account (a free account for testing) with a fine-grained token on the test data repo, so the permissions are real rather than simulated. Tests run against `data-next`/test bands only.
- **Tests** (R#12) run on the Mac with `node --test` before each merge, and in a GitHub Action on the branch.
- **Agentic mode** (Claude Code auto mode on the Mac): Claude works through a phase on its own: edit, serve, test in the browser, fix, commit and push to `dev`.
  - Andrea is needed only for steps that can't be undone or need their hands: merging into `main` and switching `data`, Firebase console changes (rules, accounts, sign-up off), creating GitHub tokens or accounts, and checks on the real iPad (pedal, home-screen app).
  - Each phase ends with a short report and the `Repertoire-dev` link to try.
- **Memory**: this replaces "commit straight to main" for this work. Small fixes outside it can still go straight to `main`.

## Build order

Starts with migrating songs (Andrea). **R#1 is a hard gate**: it must land before any second person gets a token, because their titles, chords and proposals will reach an app that holds a GitHub token.

**Phase 1: migrate songs** (Andrea only, nothing changes visibly; this can still be done from a cloud thread, and from Phase 2 on, work happens on the Mac on branches)
1. **Groundwork, no behavior change**:
   - R#11: one `getSong(id)` that merges catalogue + band entry + user entry, replacing the 33 `db.songs.find` call sites, plus save helpers per file.
   - R#5: guard `save()`.
   - R#10 (optional, cheaper now): split `index.html` into classic scripts with `?v=APP_BUILD`.
2. **R#4 conditional writes**: remember the last SHA per file, PUT with it, and on a 409 show "changed elsewhere". This is needed before there's more than one file to keep in step.
3. **Migration** (run offline like the 2026-11-26 conversion, with a backup branch first):
   - `repertoire_<band>.json` → `songs.json` + `band_<band>.json` + `user_<band>_<andrea>.json`.
   - `crdKey` = each sheet's current playing key. tuneUp goes to the band file, and capo goes to Andrea's user file for that band. Keyboard Mode and the other device-local settings go there too.
   - "I'm on fire" is merged to one id (Andrea picks which sheet).
   - The check: every song in every band renders the same chords before and after.
4. **App reads the new files** (Andrea, 2026-11-30: the chord reader does **not** show the original key: it keeps Key (band key), Playing key and Capo as today. The **original key** is shown and editable in Add Song, the inline edits, the UG import and the full editor. Changing it re-stores the sheet in the new original key, so what you see doesn't move): boot, 🔄 Refresh, ⬇ Pull and ⬆ Push work on the three files. The profile dropdown becomes the band list. Export/Import follow.
5. **Setlist item ids** (`iid`), in the same migration or right after it.

**Phase 2: before anyone else gets a token**
6. R#1 Script injection: ids in `data-` attributes plus one delegated listener, a `songId` pattern in the rules, and an audit of every render path for the same pattern.
7. The private data repo in a free org: move the files, snapshots and backups there (this settles R#6), and drop the anonymous read path. Then delete the public `data` branch (with a confirm).
8. **Admin tab**: create bands, assign leads and members, delete songs for good. A band's own delete becomes hide.
9. Users: GitHub sign-in by token, "your bands" from the band files' `members`, and `user/<login>` branches.

**Phase 3: Follow lead**
10. R#7 rules by uid (`admins`, `firebase/members`), and self sign-up off.
11. The `follow` node, the 📡 Lead switch, and Follow on the mate's side.
12. Missing song request/response.

**Phase 4: bandmates' own data**
13. The mate's capo, tuning override and speed, **My setlists** and settings, pushed to their own branch.

**Phase 5: merges**
14. Proposals for songs (`addSong`, `editSong`, `editBandSong`), with field-level three-way merge and the review screen.
15. Setlist proposals (`iid` ops).
16. Line-level chord merge (diff3), if the side-by-side view isn't enough.

**Phase 6: moves**
17. Duplicate/move across band ↔ band ↔ My setlists, adding band entries for songs the target doesn't play.

**Live fixes** (now part of the Live track in [live-restructure.md](live-restructure.md)):
- R#2: Reset/Clear abort on a failed read and null only what was read.
- R#3 + R#9: kept totals and rounds go to an owner-only `gigs/<band>/state` node.
- R#8: publish `songs` as a map so the rules can check song keys.

**Housekeeping, any time**:
- R#12: `node --test` for the pure modules (transpose and the key/capo rule above all), plus one Action.
- R#13: replace empty `catch {}` in data paths.
- R#14 + R#15: trim CLAUDE.md and fix its four inaccuracies.

Each step updates CLAUDE.md, README and FIREBASE_SETUP.md (standing rule).

## Open questions

1. **A lead's own proposals**: can a lead propose to another band they're only a mate in? (Yes, as planned.)

Answered 2026-11-30: the data repo is private (in a free org); Andrea is the admin and creates bands and leads in an Admin tab; deleting a song for good is admin-only, and a band's delete only hides it.
