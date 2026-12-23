# Repertoire: overall plan

Status: Phases 1–7 are done and live (v3.0.0, 2026-12-01). How things work today is in [`docs/`](../docs/); this file only tracks what's done and what's left.

## Done

| Phase | What | Live |
|---|---|---|
| 1 | Songs once in `songs.json`, band and user files | 2026-11-30 |
| 2 | Live restructure: audience states, visits per live, request summary, friends links | 2026-11-30 |
| 3 | Private data repo, Admin tab, Firebase rules by uid, accounts and roles | 2026-12-01 |
| 4 | Follow lead, missing songs sent by the lead's app | 2026-12-01 |
| 5 | Each person's own data, My songs, My setlists | 2026-12-01 |
| 6 | Proposals for songs and setlists, line-level chord merge | 2026-12-01 |
| 7 | Copy/move setlists between bands, personal data in its own repo | 2026-12-01 |
| – | Clean-up of old branches and files | 2026-12-01 |
| – | Tests and the GitHub Action (R#12), unreadable local data kept (R#13) | 2026-12-01 |
| – | CLAUDE.md trimmed and split into `docs/` (R#14, R#15) | 2026-12-23 |

The detailed plans of the finished phases were deleted on 2026-12-23; git history keeps them (`git show 61b441c:plans/bandmates-v2.md`, `git show 61b441c:plans/live-restructure.md`). R# numbers refer to the code review of 2026-11-29 ([doc](https://claude.ai/artifact/HHKfoybdbj5mnpryqJuYSZ)).

## Ideas not built

None is scheduled.

- **Admin tab**:
  - Band details (audience name, Instagram, TinyURL), hardcoded today; would replace ✎ Edit profiles.
  - People overview and remove a person everywhere.
  - Merge possible duplicate songs into one id.
  - Proposals of all bands in one list.
  - History and restore of a file or song.
  - Health check (token access, rules version, last backup).
- **Audience page**: the lyrics of the song open in the chord reader.
- **Code**: one `getSong(id)` instead of `db.songs.find` everywhere (R#11); split `index.html` into several scripts (R#10).
