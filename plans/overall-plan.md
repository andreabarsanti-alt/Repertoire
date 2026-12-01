# Repertoire: overall plan

Status: Phases 1–7 and the clean-up are done and live (v3.0.0, 2026-12-01). Agreed with Andrea on 2026-11-29. This is the single roadmap. The details live in:
- [bandmates-v2.md](bandmates-v2.md): users, bands, leads, the data model, merges, setlist moves, Follow lead, how we develop and test.
- [live-restructure.md](live-restructure.md): audience states, Live tab, visits, request summary, friends links.
- The code review of 2026-11-29 ([doc](https://claude.ai/artifact/HHKfoybdbj5mnpryqJuYSZ)): items R#1–R#15, all placed below.

## Decisions in one place

**Bands and users**
- Users belong to bands, and a band has one or more leads.
- Only leads approve proposals and edit band songs. Users push their own setlists and settings.
- The same person in two bands is effectively two users sharing one login.
- **Admin tab** (Andrea only): create bands, assign leads and members, delete songs for good. A band's own delete only hides the song.

**Data**
- GitHub stays the store, in a **private** `Repertoire-data` repo owned by a free GitHub organization. Every member has a fine-grained token on it (read) and on `Repertoire-personal` (read/write, everyone's own data, one branch each). Since 2026-12-01 GitHub enforces the roles: team **leads** writes both repos, team **mates** only the personal one (the org's default permission is read).
- Each song exists once with a permanent id (`songs.json`, chords plus the key they're written in, plus the original key).
- Key, harp and half-step tuning are per band (`band_<band>.json`). A user can override the tuning locally.
- Capo, scroll speed, Keyboard Mode, My setlists and settings are per user in a band (`user_<band>_<login>.json`).
- Every user also has **My songs**, a personal space shown with each band; a song goes to a band by proposal.
- Everyone sees song changes. A band that needs its own version duplicates the song.

**Follow lead**
- Its own 📡 Lead / Follow switches, over Firebase.
- A missing song is requested by the mate's app and sent by the lead's app. The id prevents duplicates.

**Live** (lead-only, per band)
- The audience page follows the gig state: not published → past gigs; published → songs, likes on all songs, comments; ● Start → requests open; 🌙 Fine serata → requests closed.
- Now playing becomes **Start live**, at the top of the Live tab's left column.
- Visits are counted all-time and per live.
- The audience gets a request summary (già suonata / a breve within 5 / più tardi / richiesta).
- Shared friends links, controlled by the lead.
- A fixed Most relevant order (see live-restructure.md §9).

**Workflow**
- After the song migration, development moves to Claude Code on Andrea's Mac in agentic mode: `dev` and `data-next` branches (`data-next` deleted after v3.0.0; recreate it from `data` for the next test round), iPad testing on a `Repertoire-dev` Pages site, and multi-user test scenarios with test accounts.
- `main` and `data` are switched only when a phase is tested.
- Docs are updated with every step.
- The next live is after everything new is in place.

## Roadmap

**Step 0: Tap play / speed checkbox** (own thread, now)
- The pedal tap mapping becomes a global header checkbox next to Pedal auto-scroll. Straight to `main`.

**Phase 1: migrate songs** (own thread; Andrea only, nothing changes visibly)
1. **Original keys**: look up each song's original recording key on the web (176 songs), for `origKey`. Andrea reviews the list.
2. **Groundwork**: `getSong(id)` (R#11), a guarded `save()` (R#5), optionally the file split (R#10).
3. **Conditional writes** on ⬆ Push: last SHA per file, 409 → "changed elsewhere" (R#4).
4. **Offline migration**, with a backup branch first:
   - `songs.json` + `band_<band>.json` + Andrea's user files.
   - `crdKey` = today's playing key, so every sheet renders exactly as before (that's the check).
   - "I'm on fire" merged to one id.
   - Setlist item ids (`iid`).
5. **The app reads and writes the new files.** The profile dropdown becomes the band list.

**Phase 2: Live restructure** (on the Mac, branches) — ✅ tested and switched to `main` on 2026-11-30
6. ✅ *(on dev, 2026-11-30)* Script-injection fix in the app and the rules (R#1). This is also the gate before anyone else gets a token.
7. ✅ *(on dev, 2026-11-30)* Safe Reset/Clear (R#2). Totals and rounds move to `gigs/<band>/state` (R#3, R#9).
8. ✅ *(on dev, 2026-11-30)* Audience states with auto open/close, the open/close switch on the Live tab, Stop on the Requests tab, likes on all songs.
9. ✅ *(on dev, 2026-11-30)* Start live box at the top of the Live tab. Sections (including empty ones) in the Live setlist and in Play.
10. ✅ *(on dev, 2026-11-30)* Visits per live + all-time (all-time on the Past gigs tab).
11. ✅ *(on dev, 2026-11-30)* Request summary (`info/eta`).
12. ✅ *(on dev, 2026-11-30)* Friends links, the new Most relevant order, and songs published as a map for rule checks (R#8).

**Phase 3: before anyone else gets a token**
13. ✅ *(live 2026-11-30; public data branches deleted)* Private data repo in a free org: songs, users, proposals, snapshots and backups move there (this settles R#6). The anonymous read path goes away, and the public `data` branch is deleted (with a confirm).
14. ✅ *(live 2026-12-01)* Admin tab: bands, leads and members, deleting songs for good, and band delete = hide. Since 2026-12-01 its first section is the open band's proposals, with the open count as a badge on the tab button.
    - Later additions: band details (audience name, Instagram, TinyURL; replaces ✎ Edit profiles), a people overview and remove-a-person, catalogue clean-up and duplicate merge, all proposals, history and restore, and a health check.
15. ✅ *(live 2026-12-01; rules published, Andrea is admin)* Firebase rules by uid: `admins`, members, self sign-up off (R#7).
16. ✅ *(live 2026-12-01)* Users: sign-in by token, "your bands", `user/<login>` branches. Test accounts set up by Andrea.

**Phase 4: Follow lead**
17. ✅ *(live 2026-12-01, v3.0.0)* The `follow` node, the 📡 button (one tap: Off ↔ Lead for leads, Off ↔ Follow for mates, no popup — 2026-12-01), opening with the mate's own capo and scroll.
18. ✅ *(live 2026-12-01, v3.0.0)* Missing song request/response.

**Phase 5: bandmates' own data**
19. ✅ *(live 2026-12-01, v3.0.0)* Capo, tuning override, speed, Keyboard Mode, My setlists and settings, pushed to their own branch.
19b. ✅ *(live 2026-12-01, v3.0.0)* **My songs** (Andrea, 2026-12-01): a personal space for every user, shown with whichever band is open (👤, only to its owner), in `mine_<login>.json` on their own branch. See bandmates-v2.md "My songs".

**Phase 6: merges**
20. ✅ *(live 2026-12-01, v3.0.0)* Song proposals (add/edit) with field-level three-way merge and a review screen. Includes **Propose to band** for a 👤 song, and a mate's edits to band songs becoming proposals instead of staying on the device.
21. ✅ *(live 2026-12-01, v3.0.0)* Setlist proposals (`iid` ops).
22. ✅ *(live 2026-12-01, v3.0.0)* Line-level chord merge (diff3, "combine both" in the review).

**Phase 7: setlist moves**
23. ✅ *(live 2026-12-01, v3.0.0)* Duplicate/move band ↔ band ↔ My setlists (⧉ Copy / move…).
24. ✅ *(live 2026-12-01, v3.0.0)* Control: personal data in its own repo `Repertoire-personal` (mates can't write the band files, GitHub-enforced; a lead's accept checks the proposal's GitHub author). 👤+ copies a band song into My songs and remembers it (`from`): proposing it is an edit of the band's song, ➜ Band (lead) puts the version in; 🔄 Band changed shows when the band's moved on. Add Song searches the catalogue and reuses a song (same id).

**Final step: clean-up** ✅ *(done 2026-12-01 with v3.0.0: branches archived as `archive/<name>` tags then deleted, old data files removed, test Firebase band emptied; see CLAUDE.md)* (Andrea, 2026-11-30; once the major development is done)
- Review every branch and file in both repos and remove what's stale, each with a confirm:
  - **Branches** (as of 2026-11-30: `main`, `data`, `dev`, `data-next`, `data-backup-2026-11-29`): the old public `data` branch (if not already gone), backup branches, `dev`/`data-next` once merged, and merged `user/*` or `claude/*` branches.
    - Cloud threads can't delete branches (403), so Andrea deletes them on github.com from the approved list, or Claude does it from the Mac.
  - **Files**: the old `repertoire_*.json` still on `data`, anything the new model replaced, old scripts or patches, outdated `r/` folders.
  - **Project files**: superseded plans (v1 `bandmates-follow-lead.md`), old migration backups (`crd-play-key*/`) and screenshots no longer needed.
  - **Docs**: final pass on CLAUDE.md, README and FIREBASE_SETUP.md.
- Andrea gets a list first and approves it. Nothing is deleted without that.

**Any time**
- ✅ *(2026-12-01)* Tests with `node --test` + one GitHub Action (R#12): `tests/`, `.github/workflows/tests.yml`.
- ✅ *(2026-12-01)* No empty `catch {}` in data paths (R#13): the one that could lose data (unreadable local data at boot) now keeps a copy; the rest are localStorage preferences, audio and best-effort Firebase writes.
- Trim CLAUDE.md and fix its inaccuracies (R#14, R#15).

## Still open

Nothing blocking. Answered 2026-11-30: the data repo is private (in a free org), Andrea is the admin (Admin tab), deleting a song for good is admin-only, and a band's delete hides it.
