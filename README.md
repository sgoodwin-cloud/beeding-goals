# Beeding Goals & Ratings

A phone web app with two jobs. **Goals:** Stuart logs Upper Beeding U12 goals during a match: the minute, Goal for or Goal against, scorer, assist, how it came about, and an optional note. It sends them to the **Events** tab of the *Upper Beeding Match Log 2026/2027* Google Sheet. **Ratings:** after each game, all three coaches rate every player who played from 1 to 10, and the ratings go to the **Ratings** tab.

Installed from GitHub Pages to the iPhone home screen, the same route as Swipe Snake and Flip 7. It works offline: everything is saved on the phone until you send it.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app (layout, styles and code in one file) |
| `sw.js` | Offline cache. **Bump `CACHE` whenever any app file changes**, or phones keep the old version |
| `manifest.webmanifest`, `icon-*.png` | Home-screen name and icon |
| `apps-script/Code.gs` | The link script that lives in the Google Sheet. It is **not** used by GitHub Pages; it's kept here for reference |

## One-off setup

### 1. Put the app on GitHub Pages
1. Create a public repo called `beeding-goals`.
2. Upload `index.html`, `sw.js`, `manifest.webmanifest` and the three `icon-*.png` files to the root of the repo. The `apps-script` folder can go in too, but it isn't needed there.
3. Go to Settings → Pages → Deploy from branch → `main` / root.
4. On the iPhone, open `https://<username>.github.io/beeding-goals/` in Safari, then Share → Add to Home Screen.

### 2. Connect the sheet
1. Open the *Upper Beeding Match Log 2026/2027* sheet and go to Extensions → Apps Script.
2. Replace the contents of `Code.gs` with `apps-script/Code.gs` and save.
3. Go to Deploy → New deployment → cog → Web app. Set *Execute as* to **Me** and *Who has access* to **Anyone**. Deploy, then approve the permissions prompt (Google warns because the script is unverified; it's yours, so go to Advanced → Go to project).
4. Copy the web app URL, which ends in `/exec`.
5. Open the app, pick **Stuart**, tap ⚙, paste the URL, then tap **Refresh squad, coaches & fixtures**.

### 3. Add the other coaches
1. In the sheet, put the coaches' names in **Lists!I** (Stuart first, as the goal logger). Do this before anyone sends ratings, because ratings are saved under these names.
2. In the app, go to ⚙ → **Share the setup link** and send it on WhatsApp.
3. Each coach opens the link in Safari, goes to Share → Add to Home Screen, opens the home-screen icon and picks their name. They only see Ratings. If the home-screen version asks for a setup link, they paste the same link and tap Link.

*Anyone* means anyone who has that long URL. Nobody else has it, and all the script can do is read the lists and add goal rows to Events.

**If you change `Code.gs` later:** go to Deploy → Manage deployments → edit → Version: New version. That keeps the same URL. A *new* deployment would give a new URL.

## Matchday

1. Before kick-off, open the app, tap ⚙ and check the fixture. Fixtures come from the Matches tab, so add the match there first and tap Refresh.
2. When a goal goes in, tap the big green or red button. Type the minute on the keypad (1–60, rounded up as on the Guide tab, so 29:30 is 30) and tap OK. Then pick the details, or tap **Finish later**; unfinished goals show in amber. To fix a minute, open the goal and tap the minute at the top.
3. At full time, finish any amber goals and tap **Send to sheet**. If the phone has no signal, everything stays saved; send it later, or use **Copy rows** and paste into column A of the first empty row on Events.
4. If you change a goal after sending, send again. The app replaces that match's rows rather than duplicating them.

## Ratings

- Pick the match (it defaults to the latest one), then tap 1–10 for each player. Nothing is pre-selected; each card reminds you that 6 is the normal score for a solid game. The description for that number appears as you tap. **What the numbers mean** shows the full scale and the rules of thumb.
- **Didn't play:** if the match is already on the Log tab, anyone without a spell there starts as Didn't play. Otherwise everyone starts as playing. Tap to change it either way.
- **Send ratings** writes one row per player to the Ratings tab (Date, Coach, Player, Rating, Comment, Sent at). Sending again replaces that coach's rows for that match. Players marked Didn't play aren't sent.
- Coaches can't see each other's ratings in the app. The app only shows who has already sent ratings for each match.
- **Player Ratings** (grey tab) shows each player's season average, last match, best and lowest. It also has a player × match grid and a "who has rated" table. Each match's figure is the average of whichever coaches rated it, and the season average weights every match equally.

### The scale
| | | |
|---|---|---|
| 10 | Exceptional | Ran the game, and you'll still be talking about it for a long time. |
| 9 | Outstanding | The clear standout, and decisive in the result. |
| 8 | Excellent | Among the best on the pitch, with a real impact on the game. |
| 7 | Very good | Consistently good on and off the ball, with several moments of real quality. |
| 6 | Good | Did their job well, was reliable and stuck to the plan. The normal score for a solid game. |
| 5 | Steady | Fine, but quiet, with good and bad mixed. |
| 4 | Below par | A tough day: struggled to get into the game or made a few costly errors. |
| 3 | Struggled | Off the pace for most of the game and found it hard going. |
| 2 | Very difficult | Barely in the game. |
| 1 | Didn't engage | Kept for real effort or attitude problems, not for a bad day. |

Six is where everyone starts. It's an absolute scale, so you judge the standard of play, not the player's usual level. Effort and attitude count as well as skill. Nobody is marked down for a goalkeeper error or defensive mistake.

The scale is written into `index.html` (`RATING_SCALE`) and into this README. If you change it, change both.

## How goals are written to the sheet

- It writes A–F (Date, Minute, Event, Scorer, Assist, How) and I (Notes) into the first empty rows of Events.
- It never touches G, H or J, which are formula columns, or the Checked box. The one exception: replacing a match resets Checked on those rows.
- The date is copied from the Matches row, so the Events dropdown, Log lookups and Check column all match.
- "No assist" is written as a blank Assist cell.
- "Own goal (theirs)" is written as `Own goal`. The Check column already ignores it. The Scorer dropdown will show a small warning triangle on that cell, which is harmless.

## Squad and goal types

The app uses Lists!A (players) and Lists!G (how it came about) from the sheet. Edit them there and tap Refresh in the app. Until the first refresh, it uses a built-in copy taken from the sheet on 12 Dec 2026.

## Milestones

- **M1:** goal capture with the minute typed on a keypad (no built-in clock — the match is timed separately), details now or later, edit and delete, send to the Events tab, copy-rows fallback, works offline.
- **M1.2 (this version):** coach ratings.
- **M2:** log subs and position changes, with minutes typed the same way, and send them to the **Log** tab. Then the scorer and assist pickers can show who's on the pitch first, so the Events Check column rarely fires.
- **M3 (maybe):** a half-time and full-time summary to share on WhatsApp.
