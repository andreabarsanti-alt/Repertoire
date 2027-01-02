# Firebase setup: sign-in and audience requests

Firebase does two jobs: everyone signs in with one **email and password** (steps 4, 6 and 7), and the audience page sends its song requests.

The **Live** tab lets your audience see one setlist on their phones (as tag bubbles, by scanning a QR code) and send you song requests, which pop up in the app in real time. GitHub Pages can only serve files, so the requests go through a small free Firebase database instead. You set it up once, which takes about 15 minutes. Your audience never needs an account or any setup.

What goes into Firebase: only the published setlist's **song titles, artists and tags**, the gig's place, time and image if you add them, which songs were played and how many times each was requested, plus the requests themselves. No chords, keys, capos, links or other setlists. The audience can never read the sign-in part: the shared GitHub token (`secrets/github`) can be read only by the people you add, and the account key (`secrets/accounts`) only by admins.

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

They also only accept requests, comments, likes and visits whose ids have the expected shape, so a crafted request can't carry anything harmful, and they add `state`, where the app keeps the like and request rounds and the all-time totals, `liveVisits`, the visits of the current live, and `friends`, the friends links; likes and song requests must also name a song that's on the published page (2026-11-30; a page published by an older version of the app, with its songs as a list, is not checked). `follow` is the band's 📡 Lead: any member may lead, one at a time (`lead` says who; only that person can send songs until they stop or someone takes over). `gfollow` is the **🌍 Global lead**: anyone signed in with an account the admin made may lead, anyone at all may read who is leading (the name) and the song they have open, and each following app may write its own entry in the list the Admin tab shows (changed 2026-12-31: paste the rules again for it). The single sign-in adds `users` (each person's short name and name, written by the admin; the person reads their own) and `secrets`. **When the rules change, paste them all again.** With older rules, only the newer features fail, with a message that asks for the new rules.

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
        "lead": {
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($band).child(auth.uid).exists()) && (newData.exists() ? newData.child('uid').val() === auth.uid : (root.child('admins').child(auth.uid).val() === true || data.child('uid').val() === auth.uid))",
          ".validate": "newData.hasChildren(['uid', 'app', 'name', 'at'])",
          "uid": {
            ".validate": "newData.val() === auth.uid"
          },
          "app": {
            ".validate": "newData.isString() && newData.val().length <= 40"
          },
          "name": {
            ".validate": "newData.isString() && newData.val().length <= 60"
          },
          "at": {
            ".validate": "newData.val() === now"
          },
          "$other": {
            ".validate": false
          }
        },
        "cur": {
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($band).child(auth.uid).exists()) && (!newData.parent().child('lead').exists() || newData.parent().child('lead').child('uid').val() === auth.uid)"
        },
        "songs": {
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($band).child(auth.uid).exists()) && (!newData.parent().child('lead').exists() || newData.parent().child('lead').child('uid').val() === auth.uid)"
        },
        "want": {
          ".write": "auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('members').child($band).child(auth.uid).exists()) && (!newData.parent().child('lead').exists() || newData.parent().child('lead').child('uid').val() === auth.uid)",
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
        "leads": {
          ".read": true,
          "$uid": {
            ".write": "auth != null && ((auth.uid === $uid && (!newData.exists() || (root.child('users').child(auth.uid).child('blocked').val() !== true && (root.child('admins').child(auth.uid).val() === true || root.child('users').child(auth.uid).exists() || root.child('members').child(newData.child('band').val()).child(auth.uid).exists())))) || (!newData.exists() && root.child('admins').child(auth.uid).val() === true))",
            ".validate": "newData.hasChildren(['name', 'band', 'at'])",
            "name": {
              ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 60"
            },
            "band": {
              ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 64"
            },
            "title": {
              ".validate": "newData.isString() && newData.val().length <= 120"
            },
            "at": {
              ".validate": "newData.val() === now"
            },
            "$other": {
              ".validate": false
            }
          }
        },
        "songs": {
          "$uid": {
            ".read": true,
            ".write": "auth != null && ((auth.uid === $uid && (!newData.exists() || (root.child('users').child(auth.uid).child('blocked').val() !== true && newData.parent().parent().child('leads').child($uid).exists()))) || (!newData.exists() && root.child('admins').child(auth.uid).val() === true))",
            ".validate": "newData.hasChildren(['id', 'at'])",
            "id": {
              ".validate": "newData.isString() && newData.val().length <= 64"
            },
            "title": {
              ".validate": "newData.isString() && newData.val().length <= 120"
            },
            "by": {
              ".validate": "newData.isString() && newData.val().length <= 60"
            },
            "at": {
              ".validate": "newData.val() === now"
            },
            "song": {
              "crd": {
                ".validate": "newData.isString() && newData.val().length <= 100000"
              }
            },
            "pos": {
              ".validate": "newData.hasChildren(['id', 'f'])"
            },
            "$other": {
              ".validate": false
            }
          }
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
        ".write": "auth != null && (auth.uid === $uid || (!newData.exists() && root.child('admins').child(auth.uid).val() === true))",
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
    },
    "users": {
      ".read": "auth != null && root.child('admins').child(auth.uid).val() === true",
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && root.child('admins').child(auth.uid).val() === true",
        ".validate": "newData.hasChildren(['login', 'name'])",
        "login": {
          ".validate": "newData.isString() && newData.val().matches(/^[A-Za-z0-9][A-Za-z0-9-]*$/) && newData.val().length <= 39"
        },
        "name": {
          ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 60"
        },
        "blocked": {
          ".validate": "newData.isBoolean()"
        },
        "$other": {
          ".validate": false
        }
      }
    },
    "secrets": {
      "github": {
        ".read": "auth != null && (root.child('admins').child(auth.uid).val() === true || (root.child('users').child(auth.uid).exists() && root.child('users').child(auth.uid).child('blocked').val() !== true))",
        ".write": "auth != null && root.child('admins').child(auth.uid).val() === true",
        ".validate": "newData.hasChildren(['token', 'at'])",
        "token": {
          ".validate": "newData.isString() && newData.val().length >= 20 && newData.val().length <= 300"
        },
        "expires": {
          ".validate": "newData.isString() && newData.val().matches(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/)"
        },
        "at": {
          ".validate": "newData.val() === now"
        },
        "$other": {
          ".validate": false
        }
      },
      "accounts": {
        ".read": "auth != null && root.child('admins').child(auth.uid).val() === true",
        ".write": "auth != null && root.child('admins').child(auth.uid).val() === true",
        ".validate": "newData.hasChildren(['email', 'key', 'project', 'at'])"
      }
    }
  }
}
```

## 4. Create your sign-in

1. In the left menu, open **Build → Authentication** and click **Get started**.
2. On the **Sign-in method** tab, click **Email/Password**, switch on the first toggle (*Email/Password*, not *Email link*) and click **Save**.
3. Open the **Users** tab and click **Add user**. Enter the same email you put in the rules and a password of your choice, then click **Add user**. Everyone else is added from the app (step 8).
4. On the **Settings** tab, under **User actions**, untick **Enable create (sign-up)** and **Enable delete (account deletion)**, then **Save**, so that only you can make or delete accounts. An account that isn't in the app's People list can't read any song anyway.

## 5. Copy the Web API key

1. Click the **gear icon** next to *Project Overview* (top left), then **Project settings**.
2. On the **General** tab, copy the **Web API key** (it starts with `AIza`).
   - If it says there's no key yet, scroll down to *Your apps*, click the **`</>`** (Web) icon, give it any nickname, click **Register app**, then come back to this page, where the key is now shown.

This key isn't a secret. It only identifies the project, and the rules from step 3 are what protect it.

The key and the database URL are built into the app (`FB_API_KEY` and `FB_DB_URL` in `index.html`), so nobody pastes them on a device.

## 6. The shared GitHub token

One token opens the songs for everyone. It's kept in Firebase, never in the code, and the app holds it in memory only.

1. On GitHub, signed in as the owner of the data repos, open <https://github.com/settings/personal-access-tokens/new> (a **fine-grained** token).
2. **Resource owner**: `repertoire-bands`. **Expiration**: up to a year. **Repository access**: *Only select repositories* → `Repertoire-data` and `Repertoire-personal`. **Permissions** → Repository → **Contents: Read and write**. Nothing else.
3. Click **Generate token** and copy it.
4. In the app, sign in (⋯ → **👤 Account**), open **Admin → 🔐 Keys**, paste the token, choose its expiry date and tap **Test and save**. It's saved only if it can read and write both repos.

**Renewing**: the app reminds the admin in the last 30 days. Make a new token the same way and paste it over the old one: every device picks it up by itself. Then delete the old one on GitHub. Do the same when someone leaves who could have copied it: everyone who's signed in can technically read it, and lead or mate is applied by the app, not by GitHub.

## 7. The account key

This lets the Admin tab add and delete people and change their passwords and emails. Without it, the rest works and you do those in the Firebase console.

1. Open <https://console.cloud.google.com/iam-admin/serviceaccounts> with the same Google account and choose the Firebase project.
2. **Create service account**, named e.g. `repertoire-accounts`. Give it one role only: **Firebase Authentication Admin**. Click **Done**. Don't use the ready-made `firebase-adminsdk` account: it can do everything.
3. Open it → **Keys** → **Add key** → **Create new key** → **JSON**. A file is downloaded.
4. In the app, **Admin → 🔐 Keys → Account key**: choose the file (or paste its text) and tap **Test and save**. Then delete the file.

If the key may have leaked, delete it on the same Google page and make a new one.

## 8. People

In **Admin → 👥 People**:

- **+ Add a person**: name, email, a first password, the band and Lead or Mate. Send them the app's address, their email and that password. They can change it in **👤 Account**.
- **Switch** for someone who used the app before with their own GitHub token. Keep the short name the app suggests (their GitHub login): it names their files. Until you switch them, their old token keeps working.

## 9. Your first gig

On the iPad, signed in with your email and password:

1. Choose the setlist in the **Live** tab, then tap **📣 Publish** in the **Gigs** tab.
2. Show the QR code (**⤢ Show big**) in the Gigs tab's 📱 Audience page box, or print it. Each band's link never changes, so a printed QR code keeps working for every gig.

The app remembers where the iPad was when you tap **● Start live** (or when you first publish) as the venue, and marks each request **📍 In the audience** or **⚠ Not in the audience** by comparing it with the phone's location, if the person allowed their phone to share it. Tap **Set here** in the Gigs tab to set the venue again. The venue location stays on the iPad and is never sent to Firebase.

**Past gigs**: while nothing is published, the audience page lists your past gigs, and people can heart songs and write comments. Create and edit them in the Gigs tab's **🗂 Past gigs** box.

Before each gig, tap **Clear requests** to start with an empty list, an empty "played" board. Likes stay; **Reset** in the ❤ Likes box clears them.

Visits, likes, Now playing and the rest are described in the [README](README.md#live-audience-requests).

## Troubleshooting

- **"Wrong email or password"**: use **Forgotten password?**, or the admin sets a new one in **Admin → 👥 People → 🔑 Password** (or in Authentication → Users).
- **"the shared GitHub token isn't set yet"** or **"has expired"**: step 6.
- **"Google refused the account key"**: the key was deleted, or its service account lacks the role: step 7.
- **"Paste the new database rules in Firebase first"**: step 3.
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
