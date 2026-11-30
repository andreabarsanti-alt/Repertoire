# Bandmates and Follow lead: plan

> **Superseded by [bandmates-v2.md](bandmates-v2.md)** (2026-11-29: users, bands, leads, merges, Firebase as source of truth).

Status: plan only, to build later (agreed with Andrea, 2026-11-29).

## Usage model

- **A band has one lead** (Andrea) **and several bandmates.** The band is an existing profile, for example `two_of_us`.
- **Bandmates load the band profile** on their own device, in bandmate mode. They see only **Songs** and **Setlists**, read from the lead's band JSON. There's no Live, Requests, Past gigs or GitHub push.
- **Customizations are the bandmate's own**: their capo/transpose, playing key, their own chord sheet edits and scroll speed. They live in the bandmate's local storage, layered over the lead's songs, and never change the lead's data.
- **⬆ Push on a bandmate's device** backs those customizations up to **their own Firebase drop box**, a private slot behind their own sign-in.
- **When the lead pushes**, every bandmate's drop box is also backed up to the data branch, next to the band file.
- **Follow lead** is a switch on the bandmate's app. While it's on, each song the lead opens in the chord reader opens the same song on the bandmate's app, with the bandmate's own capo and key. **Only opening is passed.** Closing, scrolling, auto-scroll and pedal stay local.
- **Songs the bandmate doesn't have** are sent in full through Firebase. That covers a song the lead added or edited since the last push, and any id unknown on the bandmate's side.

## How it works

### Song ids
- Follow sends the song **id**. Ids are permanent and never reused: new songs get a random UUID (`uid()`), and the 40 old Two of Us ids (`s01`…) are never handed out again. The two profiles share no ids (checked 2026-11-29).
- If a song is deleted and added again, it gets a new id. Any customization on the old id is orphaned (kept, but harmless).

### Bandmate mode
- Turned on per device when a bandmate signs in to a band (for example, Andrea invites `email` as a bandmate of `two_of_us`).
- It hides Live, Requests and Past gigs, the GitHub settings, and song/setlist editing of the lead's data.
- 🔄 Refresh loads the lead's band JSON from the data branch (public read, no token needed, as today), then applies the overlay.
- **Overlay**: `localStorage['rep_mate_<band>']` = `{songId: {capo, key, crd, autoSpeed, lyricsOnly}}`. Only the fields the bandmate changed are stored. The reader, forms and badges read song + overlay. The chords-as-played rule (`root = playing key + capo − tuning`) applies to the merged song.
- Open question: may bandmates also make **their own setlists**? If yes, they go in the overlay too.

### Firebase
- **Bandmate accounts**: one Firebase email/password account per bandmate, created by Andrea in the console (as for the owner).
- **Drop box**: `bands/<band>/mates/<uid>` = `{name, overlay, savedAt}`.
  - Rules: the bandmate (`auth.uid == $uid`) can read and write their own slot. The lead (owner email) can read all slots.
- **Follow channel**: `bands/<band>/follow` = `{id, title, at, song?}`.
  - Written by the lead's app in `openCrdReader`, only while a live is running (same switch as Now playing).
  - `song` (the full song: title, key, capo, crd, tags, UG link) is included only when needed (see below).
  - Rules: the lead writes; **only signed-in bandmates can read**. Unlike `gigs/<band>/info` (public), this keeps full songs and chords off the public read path.
- **Bandmate app**: listens with an EventSource on `follow.json?auth=…` while Follow lead is on. Each new `at` opens the reader on `id`, or on `song` when the id isn't in their copy (with their overlay applied if they have one for that id).

### Knowing which songs the bandmate doesn't have
- The lead's app compares the song being opened with its copy of the **last pushed band JSON**, the same fingerprint the repo-sync banner already uses (`dbFingerprint`/`canonVal` per song).
  - If the song is new or changed since the last push, `song` is sent in full.
  - Otherwise only `id` + `title` are sent.
- **Safety net on the bandmate side**: an id they don't have and no `song` in the message means they refetch the band JSON once. If it's still missing, they show "Andrea is playing *Title*, not in your songs".
- A bandmate whose copy is older than the lead's last push simply refetches. A Refresh before the gig avoids that.

### Backups on the lead's Push
- After `doPush` (next to `fbBackupPush`), when signed in, the lead's app reads `bands/<band>/mates` and writes each slot to the data branch as `bandmates/<band>/<name>.json`. It's overwritten each time, so git history keeps the versions.
- Note that the repo is public. This exposes the bandmates' capos and chord edits, which is about the same as the band file itself. Leave out emails and uids, using names only.

## Catches

- **Restore on a new device**: a bandmate signs in and gets their overlay back from their drop box (a "⬇ Restore" button, or automatically when local storage is empty). Anything not pushed is lost with the old device.
- **Push before the gig**: the lead should push so the bandmates' copies are current. The full-song fallback covers anything missed, but only for the song being opened. A bandmate's Play view or setlist won't show songs added after the push until they Refresh.
- **Publicness**: songs in the follow channel are only readable by signed-in bandmates. The band JSON and the bandmate backups on the data branch are public, as today.
- **Firebase free plan**: each following bandmate holds one open connection, which is negligible next to the 100-connection cap. The audience page still polls.
- **Lead edits during the gig**: a song edited mid-gig and opened again is re-sent in full. The bandmate's overlay is still applied on top, so a lead's chord edit is hidden for a bandmate who has their own `crd` for that song.
- **Orphaned overlays** (the lead deleted a song) are kept and ignored. A later "clean up" could list them.

## Build order

1. **Follow lead, minimal**: the `bands/<band>/follow` node and rules, the lead writing `{id, title, at}` on open while live, and the bandmate's Follow switch opening by id. Test with Andrea's own two devices.
2. **Bandmate mode + overlay** (local storage only): hidden tabs, read-only lead data, the bandmate's capo/key/chords applied over the lead's songs.
3. **Drop box**: bandmate accounts, the `mates/<uid>` rules, ⬆ Push to their slot, ⬇ Restore.
4. **Full song for missing songs**: the lead's last-push comparison and the bandmate's refetch safety net.
5. **Lead's Push backs up the drop boxes** to `bandmates/<band>/` on the data branch.
6. Docs: CLAUDE.md, README and FIREBASE_SETUP.md (new rules and creating bandmate accounts).
