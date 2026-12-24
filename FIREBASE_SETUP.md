# Firebase setup for audience requests

The **Live** tab lets your audience see one setlist on their phones (as tag bubbles, by scanning a QR code) and send you song requests, which pop up in the app in real time. GitHub Pages can only serve files, so the requests go through a small free Firebase database instead. You set it up once, which takes about 15 minutes. Your audience never needs an account or any setup.

What goes into Firebase: only the published setlist's **song titles, artists and tags**, the gig's place, time and image if you add them, which songs were played and how many times each was requested, plus the requests themselves. No chords, keys, capos, links or other setlists. Your GitHub token never leaves your iPad.

The free "Spark" plan is enough. You don't need a credit card. Its limits (100 people connected at the same time, 10 GB of downloads a month) are far above what this needs, because the audience page checks for updates every 15 seconds instead of staying connected.

## 1. Create the project

1. Go to <https://console.firebase.google.com> and sign in with your Google account.
2. Click **Create a project** (or **Add project**). Name it something like `repertoire-live`, then click Continue.
3. Turn **Google Analytics** off, since it isn't needed. Click **Create project**, wait, then click **Continue**.

## 2. Create the database

1. In the left menu, open **Build → Realtime Database**. Make sure it says *Realtime Database*, not *Firestore*. Click **Create Database**.
2. Location: pick **Belgium (europe-west1)**, then click Next.
3. Choose **Start in locked mode** and click **Enable**.
4. At the top of the **Data** tab you'll see the database URL, e.g. `https://repertoire-live-default-rtdb.europe-west1.firebasedatabase.app`. **Copy it** for step 5.

## 3. Paste the security rules

These rules say: anyone may *read* the published setlist and *send* a request while requests are open, but only the **admin** (you) and each **band's leads** can publish, read the requests, or change anything for that band. Since 2026-11-30 they go by account (`admins/<uid>`, `members/<band>/<uid>`), not by your email: your email appears only once, so your account can make itself the first admin (the app does that the first time you sign in with it; after that the email no longer matters). Bands' leads and mates are set in the app's **Admin** tab. A band's mates may also *read* its requests (the app shows them read-only) and its likes, past gigs' likes and kept totals (`likes`, `pastLikes`, `state`).

They also only accept requests, comments, likes and visits whose ids have the expected shape, so a crafted request can't carry anything harmful, and they add `state`, where the app keeps the like and request rounds and the all-time totals, `liveVisits`, the visits of the current live, and `friends`, the friends links; likes and song requests must also name a song that's on the published page (2026-11-30; a page published by an older version of the app, with its songs as a list, is not checked). Since 2026-12-06 they also have `gfollow`, the **📡 Global lead**: anyone may read the song the admin is leading, and each following app may write its own entry in the list the Admin tab shows (paste the rules again for it). **When the rules change, paste them all again.** With older rules, only the newer features fail, with a message that asks for the new rules.

1. Still in Realtime Database, open the **Rules** tab.
2. Delete everything in the box and paste the rules below.
3. Replace `YOUR_EMAIL` (it appears once, in `admins`) with the email address you'll sign in with in step 4, **all lowercase**, keeping the single quotes, e.g. `'me@example.com'`.
4. Click **Publish**.

```json
{
  "rules": {
    "gigs": {
      "$gig": {
        "info": {
          ".read": true,
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')"
        },
        "songs": {
          ".read": true,
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')"
        },
        "poster": {
          ".read": true,
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          ".validate": "newData.child('img').isString() && newData.child('img').val().beginsWith('data:image/jpeg;base64,') && newData.child('img').val().length <= 1000000"
        },
        "visits": {
          ".read": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          "$vid": {
            ".read": true,
            ".write": "newData.exists() && $vid.length >= 16 && $vid.length <= 40 && $vid.matches(/^[A-Za-z0-9_-]+$/)",
            ".validate": "newData.hasChildren(['first', 'last', 'n'])",
            "first": {
              ".validate": "newData.isNumber() && (data.exists() ? newData.val() === data.val() : newData.val() === now)"
            },
            "last": {
              ".validate": "newData.isNumber() && newData.val() === now"
            },
            "n": {
              ".validate": "newData.isNumber() && newData.val() === (data.exists() ? data.val() + 1 : 1)"
            },
            "$other": {
              ".validate": false
            }
          }
        },
        "liveVisits": {
          ".read": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          "$vid": {
            ".read": true,
            ".write": "newData.exists() && $vid.length >= 16 && $vid.length <= 40 && $vid.matches(/^[A-Za-z0-9_-]+$/)",
            ".validate": "newData.hasChildren(['first', 'last', 'n'])",
            "first": {
              ".validate": "newData.isNumber() && (data.exists() ? newData.val() === data.val() : newData.val() === now)"
            },
            "last": {
              ".validate": "newData.isNumber() && newData.val() === now"
            },
            "n": {
              ".validate": "newData.isNumber() && newData.val() === (data.exists() ? data.val() + 1 : 1)"
            },
            "$other": {
              ".validate": false
            }
          }
        },
        "friends": {
          ".read": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')"
        },
        "state": {
          ".read": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).exists())",
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')"
        },
        "likes": {
          ".read": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).exists())",
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          "$song": {
            "$vid": {
              ".write": "$song.length <= 64 && $song.matches(/^[A-Za-z0-9_-]+$/) && $vid.length >= 16 && $vid.length <= 40 && $vid.matches(/^[A-Za-z0-9_-]+$/) && root.child('gigs').child($gig).child('info').exists() && (root.child('gigs').child($gig).child('songs').child($song).exists() || root.child('gigs').child($gig).child('songs').child('0').exists())",
              ".validate": "newData.val() === true"
            }
          }
        },
        "past": {
          ".read": true,
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')"
        },
        "pastPoster": {
          ".read": true,
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          "$id": {
            ".validate": "newData.child('img').isString() && newData.child('img').val().beginsWith('data:image/jpeg;base64,') && newData.child('img').val().length <= 300000"
          }
        },
        "pastLikes": {
          ".read": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).exists())",
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          "$id": {
            "_night": {
              "$k": {
                ".validate": "newData.isNumber() && newData.val() >= 0"
              }
            },
            "_req": {
              "$k": {
                ".validate": "newData.isNumber() && newData.val() >= 0"
              }
            },
            "$song": {
              "$vid": {
                ".write": "$song.length <= 64 && $song.matches(/^[A-Za-z0-9_-]+$/) && $vid.length >= 16 && $vid.length <= 40 && $vid.matches(/^[A-Za-z0-9_-]+$/) && root.child('gigs').child($gig).child('past').child($id).exists()",
                ".validate": "newData.val() === true"
              }
            }
          }
        },
        "notes": {
          ".read": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          "$note": {
            ".write": "!data.exists() && newData.exists() && $note.length === 20 && $note.matches(/^[A-Za-z0-9_-]+$/)",
            ".validate": "newData.hasChildren(['text', 'at'])",
            "text": {
              ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 200"
            },
            "name": {
              ".validate": "newData.isString() && newData.val().length <= 40"
            },
            "at": {
              ".validate": "newData.isNumber() && newData.val() === now"
            },
            "$other": {
              ".validate": false
            }
          }
        },
        "pastNotes": {
          ".read": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          "$id": {
            "$note": {
              ".write": "!data.exists() && newData.exists() && $note.length === 20 && $note.matches(/^[A-Za-z0-9_-]+$/) && root.child('gigs').child($gig).child('past').child($id).exists()",
              ".validate": "newData.hasChildren(['text', 'at'])",
              "text": {
                ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 200"
              },
              "name": {
                ".validate": "newData.isString() && newData.val().length <= 40"
              },
              "at": {
                ".validate": "newData.isNumber() && (newData.val() === now || (auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')))"
              },
              "$other": {
                ".validate": false
              }
            }
          }
        },
        "requests": {
          ".read": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).exists())",
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')",
          "$req": {
            ".read": true,
            ".write": "!data.exists() && newData.exists() && $req.length === 20 && $req.matches(/^[A-Za-z0-9_-]+$/) && (root.child('gigs').child($gig).child('info').child('open').val() === true || (root.child('gigs').child($gig).child('info').exists() && !newData.hasChild('songId')))",
            ".validate": "newData.hasChild('at') && (newData.hasChild('songId') || newData.hasChild('text'))",
            "at": {
              ".validate": "newData.isNumber() && (data.exists() ? newData.val() === data.val() : (newData.val() === now || (auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead'))))"
            },
            "songId": {
              ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 64 && newData.val().matches(/^[A-Za-z0-9_-]+$/) && (root.child('gigs').child($gig).child('songs').child(newData.val()).exists() || root.child('gigs').child($gig).child('songs').child('0').exists() || (auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead')))"
            },
            "fk": {
              ".validate": "newData.isString() && newData.val().length >= 16 && newData.val().length <= 40 && newData.val().matches(/^[A-Za-z0-9_-]+$/) && root.child('gigs').child($gig).child('friends').child(newData.val()).exists()"
            },
            "text": {
              ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 200"
            },
            "name": {
              ".validate": "newData.isString() && newData.val().length <= 40"
            },
            "msg": {
              ".validate": "newData.isString() && newData.val().length <= 200"
            },
            "loc": {
              ".validate": "newData.hasChildren(['lat', 'lng'])",
              "lat": {
                ".validate": "newData.isNumber() && newData.val() >= -90 && newData.val() <= 90"
              },
              "lng": {
                ".validate": "newData.isNumber() && newData.val() >= -180 && newData.val() <= 180"
              },
              "acc": {
                ".validate": "newData.isNumber()"
              },
              "$o": {
                ".validate": false
              }
            },
            "status": {
              ".validate": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead') && (newData.val() === 'played' || newData.val() === 'dismissed')"
            },
            "locNote": {
              ".validate": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($gig).child(auth.uid).val() === 'lead') && newData.isString() && newData.val().length <= 80"
            },
            "$other": {
              ".validate": false
            }
          }
        }
      }
    },
    "admins": {
      ".read": "auth != null",
      "$uid": {
        ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || (!root.child('admins').exists() && $uid === auth.uid && auth.token.email === 'YOUR_EMAIL'))",
        ".validate": "newData.isBoolean()"
      }
    },
    "members": {
      ".read": "auth != null",
      "$band": {
        ".write": "auth != null && root.child('admins').child(auth.uid).val() === true",
        "$uid": {
          ".validate": "newData.val() === 'lead' || newData.val() === 'mate'"
        }
      }
    },
    "follow": {
      "$band": {
        ".read": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($band).child(auth.uid).exists())",
        "cur": {
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($band).child(auth.uid).val() === 'lead')"
        },
        "songs": {
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($band).child(auth.uid).val() === 'lead')"
        },
        "want": {
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($band).child(auth.uid).val() === 'lead')",
          "$uid": {
            ".write": "auth != null && auth.uid === $uid && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($band).child(auth.uid).exists())",
            ".validate": "newData.hasChildren(['id', 'at']) && newData.child('id').isString() && newData.child('id').val().length <= 64 && newData.child('at').val() === now"
          }
        }
      }
    },
    "gfollow": {
      "$ch": {
        ".validate": "$ch === 'live' || $ch === 'next'",
        "cur": {
          ".read": true,
          ".write": "auth != null && root.child('admins').child(auth.uid).val() === true"
        },
        "apps": {
          ".read": "auth != null && root.child('admins').child(auth.uid).val() === true",
          ".write": "auth != null && root.child('admins').child(auth.uid).val() === true",
          "$app": {
            ".write": "$app.length >= 16 && $app.length <= 40 && $app.matches(/^[A-Za-z0-9_-]+$/)",
            ".validate": "newData.hasChildren(['at'])",
            "at": {
              ".validate": "newData.val() === now"
            },
            "who": {
              ".validate": "newData.isString() && newData.val().length <= 60"
            },
            "dev": {
              ".validate": "newData.isString() && newData.val().length <= 60"
            },
            "band": {
              ".validate": "newData.isString() && newData.val().length <= 64"
            },
            "$other": {
              ".validate": false
            }
          }
        }
      }
    },
    "people": {
      ".read": "auth != null && root.child('admins').child(auth.uid).val() === true",
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid",
        ".validate": "newData.hasChildren(['email', 'at'])",
        "email": {
          ".validate": "newData.isString() && newData.val().length <= 120"
        },
        "login": {
          ".validate": "newData.isString() && newData.val().length <= 39"
        },
        "at": {
          ".validate": "newData.val() === now"
        },
        "$other": {
          ".validate": false
        }
      }
    }
  }
}
```

## 4. Create your sign-in

1. In the left menu, open **Build → Authentication** and click **Get started**.
2. On the **Sign-in method** tab, click **Email/Password**, switch on the first toggle (*Email/Password*, not *Email link*) and click **Save**.
3. Open the **Users** tab and click **Add user**. Enter the same email you put in the rules and a password of your choice, then click **Add user**.

## 5. Copy the Web API key

1. Click the **gear icon** next to *Project Overview* (top left), then **Project settings**.
2. On the **General** tab, copy the **Web API key** (it starts with `AIza`).
   - If it says there's no key yet, scroll down to *Your apps*, click the **`</>`** (Web) icon, give it any nickname, click **Register app**, then come back to this page, where the key is now shown.

This key isn't a secret. It only identifies the project, and the rules from step 3 are what protect it.

## 6. Connect the app

On the iPad, open Repertoire and tap the **Live** tab:

1. Paste the **Web API key** (step 5) and the **Database URL** (step 2), then tap **Save**.
2. Sign in with the email and password from step 4. You stay signed in on that device.
3. Choose the setlist in the **Live** tab, then tap **📣 Publish** in the **Gigs** tab.
4. Show the QR code (**⤢ Show big**) in the Gigs tab's 📱 Audience page box, or print it. Each band's link never changes, so a printed QR code keeps working for every gig.

The app remembers where the iPad was when you tap **● Start live** (or when you first publish) as the venue, and marks each request **📍 In the audience** or **⚠ Not in the audience** by comparing it with the phone's location, if the person allowed their phone to share it. Tap **Set here** in the Gigs tab to set the venue again. The venue location stays on the iPad and is never sent to Firebase.

**Past gigs**: while nothing is published, the audience page lists your past gigs, and people can heart songs and write comments. Create and edit them in the Gigs tab's **🗂 Past gigs** box.

Before each gig, tap **Clear requests** to start with an empty list, an empty "played" board. Likes stay; **Reset** in the ❤ Likes box clears them.

Visits, likes, Now playing and the rest are described in the [README](README.md#live-audience-requests).

## Troubleshooting

- **"Wrong email or password"**: check the user in Authentication → Users. You can reset the password there.
- **"Permission denied — check the Firebase rules"**: the rules must be published, and your account must be the admin or a lead of the band (Admin tab). On the very first sign-in, the email in the rules must match yours exactly, in lowercase.
- **"Email/Password sign-in is not enabled"**: redo step 4.2.
- **Something newer doesn't work**: your rules are probably older than the feature. Paste the rules from step 3 again (with your email) and click **Publish**. Typical signs:
  - every request says "📍 No location" (also normal for people who refuse the location prompt);
  - "Published, but the image failed";
  - "L'hai chiesta tu" stays on a phone after you deleted the request;
  - "Visits aren't counted yet" or "Likes aren't counted yet", or hearts on the audience page jump back empty;
  - "Scrivici qualcosa" says requests are closed;
  - ⬆ Upload of a past gig says "Permission denied".
- **The audience page says "Nessuna serata in corso"**: nothing is published for that band. Tap Publish in the Gigs tab.
