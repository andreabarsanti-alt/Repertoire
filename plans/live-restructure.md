# Live and Requests restructure: plan

> The combined roadmap is in [overall-plan.md](overall-plan.md); this file holds the details.

Status: built and live since 2026-11-30 (Phase 2). Planned with Andrea on 2026-11-29. It sits beside [bandmates-v2.md](bandmates-v2.md): Live, Requests and the audience page stay lead-only, and everything here is per band (today's profile).

My reading of each point is marked *(reading)* where Andrea's note could mean more than one thing.

## 1. Audience page states

The audience page follows the gig's state, which is set from the app. There's no separate open/closed decision to remember.

| State | How it starts | Audience sees |
|---|---|---|
| **No gig planned** | not published | The past gigs page (as today): past gigs with likes and comments, general comments |
| **Gig planned** | 📣 Publish, live not started | Gig card, all songs, **likes on every song**, comments. **No requests.** |
| **Live** | Now playing **● Start** | Requests **open automatically**, plus Now playing, likes and comments |
| **Fine serata** | 🌙 Fine serata | Requests **closed automatically**; the end-of-night page as today |

- The **Requests open/closed switch moves to the Live tab**, as a manual override (for example, to close requests during a break). ● Start opens requests and 🌙 Fine serata closes them.
- **Requests tab**: it gets the Now playing control too, so requests can be closed together with Now playing (■ Stop) from there. *(reading: "closed with now playing from request tab" = the Stop button on the Requests tab, which also closes requests)*
- **Likes on all songs while a gig is planned or live**: today only played songs have a heart. The rules already allow any song key, so this is an audience-page change only.

## 2. Live tab layout

- In the app's Live tab, the 🎶 Now playing box moves to the **top of its column**, above 🎤 Gig & venue, and is renamed **Start live** (it holds ● Start / ■ Stop and the songs).
- The audience page stays as it is (Andrea).

## 3. Visits and phones

- **Two counts**:
  - **All-time** for the band, never reset. Shown in the app's **Past gigs** tab.
  - **This live**, shown on the Live tab. It starts from zero at ● Start.
- **How**: `request.html` already keeps one id per phone. It writes the all-time count as today (`visits/<id>`). While a live runs, it also writes `liveVisits/<id>`, which ● Start empties (a new live round, like the like round).
  - This replaces the manual **Reset visits** and the kept-visits bookkeeping (`songTally.phones`).
  - The ↺ Backup restore stays as it is (Andrea: it restored a wrong recent clear; keep it).
- Rules: `liveVisits` gets the same rule shape as `visits`.

## 4. Likes and requests totals

- **Per band**, as today: likes and requests are counted per band. The Songs tab's ❤/🙋 columns are the cumulative totals.
- Review **R#3 + R#9** go here: the kept totals (`songTally`) and the like/request rounds move from the GitHub JSON and the iPad into an owner-only `gigs/<band>/state` node in Firebase. Unpublish never touches it, and Refresh/Pull can't wipe it. Each Reset/Clear writes the retired round into `state` in the same multi-path write that deletes it (atomic).
- **R#2**: Reset/Clear abort if the fresh read fails, and remove only what was read.

## 5. Setlist with sections

- The Live tab's setlist column shows **section headers, including empty sections**, as on the Setlists tab.
- **▶ Play** shows them too: a section is its own row in the drum-roll (same fixed height, not playable). Arrow keys and the pedal step over it, and it keeps the section's name visible even when it has no songs. This replaces the `[Name]` tag on each song.

## 6. Tap play / speed as a global checkbox (first thing)

- Today the pedal tap mapping is a select in the Live tab's Play bar (`#crd-pedal-map`, `rep_pedal_tap_speed`).
- It becomes a checkbox in the header's toggles next to **Pedal auto-scroll**, for example **"Pedal tap = speed"** (unchecked = tap play/pause, double press speed; checked = swapped).
- Same localStorage key, so the current choice is kept. It shows only while Pedal auto-scroll is on, or always next to it *(small choice; default: always shown, greyed out while pedal is off)*.
- The select in the Play bar is removed.
- **No dependency on anything else**, so it goes first in the overall order.

## 7. Request summary for the audience

Once a phone has requested at least one song, the page shows a summary of its requests:
- **"Già suonata"**: the song is marked played.
- **"Suoneremo a breve"**: the song is in tonight's setlist, within the next 5 unplayed songs counting from the song now playing.
- **"Suoneremo più tardi"**: the song is in the setlist, more than 5 songs ahead.
- **"Richiesta"**: the song isn't in the setlist (or a free-text request).

**How** (the setlist order stays private):
- The app computes each **requested** song's state from the Live setlist and the position of the song now playing (the last opened song that's in the setlist). It writes only those states to `info/eta` = `{song key: 'played'|'soon'|'later'}`, updated on every new request and every song opened.
- The page reads it with the existing `info` poll and shows it for the phone's own requests (`rq_mine_<gig>`).
- Like `info/requested`, it's only kept current while the app is connected.
- Free-text requests always show "Richiesta".

## 8. Friends links

It works like an affiliate link: anyone who opens the page through one of the band's **friends links** counts as a friend, and their requests are marked 👫. They still type their own (optional) name, as today.

- **Shared links, controlled by the lead.** On the Live tab, **👫 Friends links** lists the band's links (`…/r/?…#f=<key>`), each with an optional label (for example "WhatsApp group", "December"), Copy and QR.
  - **+ New link** adds one. **✕** removes an old one (with a confirm), and that link stops marking people as friends.
  - The keys are random and stored owner-only at `gigs/<band>/friends/<key>` = `{label, at}`.
- **On the phone**: the page saves the key (`localStorage`) and strips it from the address bar, so the page's own URL doesn't spread it. Every request then includes `fk: <key>`.
  - A phone holding a removed key just stops being a friend, until it opens a current link.
- **Rules**: a request may carry `fk` only if `gigs/<band>/friends/<fk>` exists, so the mark can't be forged without the real link.
- **In the app**: requests with a valid `fk` show 👫 next to the name.

## 9. Most relevant order (Andrea, 2026-11-29)

The Requests tab's **Most relevant** sort ranks requesters in this order:
1. friend, named, in the audience
2. named, in the audience
3. friend, named, not in the audience (or no location)
4. friend, unnamed, in the audience
5. named, no location
6. unnamed, in the audience
7. friend, unnamed, not in the audience (or no location)
8. everyone else (unnamed, not in the audience or no location)

Groups 5, 6 and 8 are today's remaining tiers, kept in their current order. Within each group the order is as today: songs in the Live setlist, then other songs, then free text, then oldest first.

## Rules changes (FIREBASE_SETUP.md + project file live/firebase-rules.json)

- `liveVisits` (as `visits`).
- `state` (owner-only).
- `friends` (owner-only), plus `fk` on requests, validated against it.
- Request creation allowed only while `info.open` is true, as today; ● Start and Fine serata set it.
- **R#1** belongs in the same pass, since audience input is exactly what these features add: ids in `data-` attributes plus one delegated listener in the app, and a `songId`/key pattern in the rules.
- **R#7** (owner by uid, not email) is done once for everything, in the bandmates plan's Phase 1. **R#8** (songs as a map, so likes and requests must name a real song) fits here too.

## Build order (Live track)

1. **Tap play / speed checkbox** (§6). First thing, standalone.
2. **R#1** script-injection fix (app + rules).
3. **R#2, R#3 + R#9**: safe Reset/Clear, and totals and rounds in `gigs/<band>/state`.
4. **States** (§1): auto open/close on ● Start and Fine serata, the switch on the Live tab, Stop on the Requests tab, likes on all songs.
5. **Layout** (§2) and **sections** in the Live setlist and Play (§5).
6. **Visits per live + all-time** (§3), shown on the Past gigs tab.
7. **Request summary** (§7).
8. **Friends link** (§8), with R#8 in the same rules pass.

Where it fits overall: step 1 goes before everything. Steps 2–8 come after Phase 1 of the bandmates plan (the song migration), on the Mac on branches. The next live is after everything new is in place (Andrea), so there's no deadline pulling it earlier.

## Open questions

None for now. Answered 2026-11-29: the Live tab layout (not the audience page), "within 5 songs" counted from the song now playing and skipping played songs, shared friends links controlled by the lead (add and remove), and the Most relevant order above.
