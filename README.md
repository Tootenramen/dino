# DINO

[![DINO: learn it, hatch it, love it](docs/hero.png)](https://tootenramen.github.io/dino/play/)

**[▶ Play DINO Academy](https://tootenramen.github.io/dino/play/)** (lesson path, hatching dino, room, trips) · [the original voice-led game](https://tootenramen.github.io/dino/)

The design mockups (home, Duolingo-style lesson path with a hatching Tamagotchi dino, room) live in [`mockups/`](mockups/review.html).

Latest prototypes (Rexy playtime unlocks after the day's lessons): [clickable evolution 15](https://tootenramen.github.io/dino/mockups/evolution-15.html) · [evolutions 6-15](https://tootenramen.github.io/dino/mockups/evolutions-6-15.html) · [evolutions 1-5](https://tootenramen.github.io/dino/mockups/evolutions-1-5.html) · [first iterations](https://tootenramen.github.io/dino/mockups/iterations.html)

A voice-led dinosaur learning adventure for a young child getting ready for kindergarten.
DINO, a small green dinosaur, talks the child through short games about letters, numbers,
feelings, the world and busy hands. The child never has to read.

It is a plain web page. It works on an iPad, iPhone, Android phone or tablet, PC or Mac,
in any current browser. After the first visit it also works with no internet.

## For the grown-up handing over the tablet

1. Open the DINO web address. The first visit needs internet.
2. Tap the sleeping dinosaur.
3. The first time, a short card asks for the child's first name. Type it (or skip).
   The name is saved only on that device.
4. DINO shows the child how to tap, how to hear something again (the big blue speaker)
   and how to go home (the little house).
5. After that, the child taps the big green button. DINO picks five short games,
   about 8 to 12 minutes. Then DINO takes a nap until tomorrow.

Good to know:

- **Blue speaker** says DINO's words again. **Hand** gives help. **Little house** goes home.
- A picture card speaks its name on the first tap. A second tap picks it.
- Each finished game earns a story pebble. Each finished Dino Day hatches a baby dinosaur.
- New lands are **earned**: five finished games in the newest land wake up the next one.
  The footprints on the map fill in as he goes. Leaving a game early earns nothing, and DINO
  cheers him on to finish first. (A second tap on the house still lets him stop.)
- To put DINO on the home screen: in the browser menu choose "Add to Home Screen" (iPad or
  iPhone, from Safari's Share menu) or "Install app" (Chrome, Edge, Android).

### Parent Corner

Press and hold the small gear (top right) for 3 seconds, then answer a sum. This is a
child-resistant gate, not security. Inside you can:

- see what was practiced today, in plain words, and a skill map for all five lands
- get three real-life activities for the week and tick "We did it!"
- keep a readiness checklist (your own observations, no score)
- preview every safety lesson before your child sees it
- change the name, voice, volume, speed, session length and what happens after a Dino Day
- unlock a Bonus Adventure, save a backup file, restore one, or reset

## Privacy

- Everything DINO knows (name, progress, settings, drawings) stays in the browser on that
  device. There are no accounts and nothing is uploaded.
- While it runs, the app makes no network requests other than loading its own files.
  No analytics, ads, trackers, remote fonts or outside scripts.
- It never asks for the microphone, camera, location or notifications.
- The source code contains no child data. The placeholder name in code and tests is "Friend".
  **Never put a real name, birthday, phone number, photo or backup file into this repository.**
- Browsers can clear saved data (for example when site data is cleared). Use
  Parent Corner, Controls, Save backup now and then. Backup files can contain the optional
  full name and phone number from the safety practice, so keep them private.

### About hosting and "private"

GitHub Pages serves a site to anyone who has the address. A private repository hides the
*code*, not the site. On a free GitHub account, Pages only works from a public repository;
publishing from a private repository needs a paid plan (GitHub Pro or higher), and the
published site is still reachable by anyone with the link. That is fine for DINO because the
site holds no personal information: the child's name lives only on your device.

## Putting it online with GitHub Pages

1. Push this folder to a GitHub repository (branch `main`).
2. On GitHub open the repository, then **Settings**, then **Pages**.
3. Under "Build and deployment" choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and Save.
4. Wait a minute or two. The address appears at the top of that page
   (`https://YOUR-NAME.github.io/REPO-NAME/`).
5. Open the address on the child's device once while online. Play through the first screen.
   Then check Parent Corner, Controls, "Offline ready".

There is no build step. Every path in the app is relative, so it works from that subpath.

When you change any app file, bump `VERSION` in `sw.js` (for example `dino-cache-v2`).
The new version downloads in the background and takes over the next time DINO is opened
after all its tabs were closed. It never swaps files in the middle of a game.

## Running it on your own computer

```
python3 -m http.server 8000
```

Then open `http://localhost:8000/` in Chrome. Do not open the files directly (`file://`),
because browsers block modules and offline storage there.

## Tests

- Open `http://localhost:8000/tests.html`. Every line should say PASS.
- Optional, for developers: `node tools/run-tests.mjs` runs the logic tests without a browser.

The tests cover saving and loading (bad data, storage switched off, migration, backup and
restore), the mastery rules, the daily planner, every activity's content at every level
(answers present, no look-alike or double-correct choices, pictures exist), the game engines
(answer checking, hints, recovery), speech fallbacks, and that every file the offline cache
lists really exists.

## How it is built

No frameworks, no bundler, no dependencies. HTML, CSS, JavaScript modules, JSON and inline SVG.

```
index.html, styles.css, manifest.json, sw.js, tests.html
js/app.js            start-up and screens (splash, setup, valley, Dino Day)
js/runner.js         plays one activity: demo, attempts, gentle feedback, error safety net
js/adaptive.js       mastery rules, spaced review, the Dino Day planner, earned lands
js/curriculum.js     turns the JSON content into rounds
js/storage.js        one versioned localStorage key, validation, migration, backup format
js/state.js, speech.js, audio.js, accessibility.js, characters.js, art.js,
js/onboarding.js, rewards.js, parent.js, backup.js, utils.js
js/activities/       seven reusable engines: choice-tap, count-touch, trace-path,
                     sequence-sort, name-builder, guided-action, stamp-pad
data/                curriculum, activities, lines (dialogue), stories, rewards, readiness
assets/icons/        app icons (PNG made once by tools/make-icons.sh)
```

All teaching content is in `data/`. To add a question, edit `data/activities.json` and run
the tests: they reject unclear questions. Dialogue is in `data/lines.json` under `en`, so
another language can be added later as a second block.

### How DINO decides what is next

- A skill has three levels: Discover, Practice, Apply.
- It moves up after 3 answers that were right on the first try with no help, on at least
  2 different days, in at least 2 different kinds of game, with a strong recent success rate.
  Helped answers are counted separately and never move a level up.
- Two misses in a row make it easier (a level down, or fewer choices and a demonstration)
  and DINO switches to something else.
- Reviews come back after about 1, 3, 7 and 14 days.
- A Dino Day is: a warm-up he is good at, a skill in progress, something new, a review,
  and a fun closer (movement, drawing or a silly story).

DINO is a learning companion. It never says a child is "ready" or "not ready".
The curriculum is informed by the Head Start Early Learning Outcomes Framework and the
Arkansas Child Development and Early Learning Standards, as guidance only.

## Honest limits in version 1

- Voices come from the device. Quality differs between devices, and letter sounds ("mmm",
  "sss") are approximate. They can be adjusted in `data/lines.json`.
- Name tracing uses capital letters. Lowercase tracing is not included yet.
- On phones, buttons are as large as the screen allows but smaller than on a tablet.
- "Mazes" are simple winding trails. Dragging is never required; tapping always works.
- One child profile in the screens (the saved data already supports more).
- English only.

## License

MIT. All drawings, characters and sounds are original to this project.
