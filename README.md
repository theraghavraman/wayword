# Wayword

A language learning app for thirteen languages: Spanish, French, German, Hindi, Urdu, Farsi, Arabic, Hebrew, Mandarin, Russian, Greek, Latin and English. The first twelve are taught in English. English is taught in English, with easy definitions instead of translations. Lessons are stops on a transit line, and your guide is Manto, a snail whose shell is a suitcase. It is plain HTML, CSS and JavaScript with no dependencies and no build step.

## How big the courses are

Every language runs from A1 to B2. The first six units are written by hand; the rest are built from open collections by the scripts in `tools/`. Together there are over 100,000 words and 200,000 sentences.

Each long unit has 40 words and 80 sentences in ten lessons. On top of that every course has 40 grammar pages and 12 readings, spread over the levels, and the placement test covers all four levels.

| Language | Units | Words | Sentences |
| --- | ---: | ---: | ---: |
| Spanish | 298 | 11,752 | 23,432 |
| French | 298 | 11,752 | 23,432 |
| German | 298 | 11,752 | 23,432 |
| Mandarin | 298 | 11,752 | 23,432 |
| Russian | 273 | 10,752 | 21,432 |
| English | 208 | 8,152 | 16,232 |
| Greek | 178 | 6,952 | 13,832 |
| Arabic | 149 | 5,792 | 11,512 |
| Hebrew | 145 | 5,632 | 11,192 |
| Latin | 133 | 5,152 | 10,232 |
| Hindi | 130 | 5,032 | 9,992 |
| Farsi | 121 | 4,672 | 9,272 |
| Urdu | 75 | 2,832 | 5,592 |
| **All** | | **101,976** | **203,016** |

The levels are estimates based on how common a word is. They are not an official certificate.

## Run it

```bash
npm start
```

Then open http://127.0.0.1:8797. After the first visit it also works offline, for every language you have opened.

To put it on a phone, host this folder on any HTTPS static host, open it there and choose "Add to Home Screen".

## Android app

`android/` wraps the same files in a small Java shell. It adds what Android's web view lacks: text to speech, the microphone and a Back button that steps out of lessons. The files are copied in at build time, so there is only one copy to edit.

Build it with `npm run apk`, which runs the tests and writes `wayword-<version>.apk` here. It needs Java 17 and the Android SDK (`android/local.properties` says where the SDK is). Raise `versionCode` and `versionName` in `android/app/build.gradle` for each new APK.

The signing key is read from `~/Downloads/wayword-signing`. Back that folder up and never replace it: an APK signed with a different key will not install over an existing one.

With an emulator running, `python3 android/walkthrough.py wayword-1.2.1.apk` installs the app, uses it like a new learner, opens every newer language and saves screenshots. Add `screens wayword-1.0.0.apk` to also check that updating from that version keeps progress. It only touches emulators, never a connected phone.

## Test it

```bash
npm test
```

The tests check that every hand-written word (and at least 97% of the words in the long units) has a tap hint, that generated exercises can be solved in all thirteen languages and at every level, that no lesson repeats a sentence, that the courses have the promised size, that each script accepts the usual ways of typing it and still rejects real mistakes, and that grading, streaks, tickets, scheduling, league and kiosk rules hold.

## What is inside

| File | Job |
| --- | --- |
| `js/content.js` | The language list, the English side of every course, and Spanish, French, German and Hindi |
| `js/lang/*.js` | One file for each other language: words, sentences, stories, hints, travel notes |
| `js/data/*.js` | The long part of each course: words, sentences and hints. Made by `tools/pack.py`, not edited by hand |
| `js/more/*.js` | Grammar pages and readings for each language |
| `js/course.js` | Loads one course and turns it into units, stops and hints |
| `js/engine.js` | Builds exercises and grades answers |
| `js/progress.js` | Streak, tickets, spaced repetition, quests, league, stickers, kiosk |
| `js/lesson.js` | Lesson player, stories, Rush hour, finish screen |
| `js/app.js` | Screens, navigation and events |
| `js/art.js` | All artwork, drawn as SVG |
| `js/audio.js` | Speech, speech recognition and sounds |
| `js/store.js` | Saving, and progress codes for moving between devices |
| `tools/` | Builds `js/data/` from the downloaded collections |
| `credits/` | Where the words and sentences come from, and their licences |

## Add content

Each row in `UNITS` has five columns: English, Spanish, French, German, Hindi. The files in `js/lang/` hold one row for each of those rows, in the same order, so a new row has to be added to every file. Use `~` between accepted answers; the first one is what learners see.

To add a language, copy the closest file in `js/lang/`, translate it and add an entry to `LANGS` in `js/content.js`. The comment above `LANGS` explains the settings for right-to-left text, Roman letters, free word order and so on. Then add the file to the list in `sw.js`. Run `npm test` afterwards: it names any word that still needs a hint.

## Rebuild the long courses

This is only needed to change the selection. It needs Python 3 and about 900 MB of downloads, listed in `credits/README.md`.

1. `tools/extract.py` reads the dictionaries and `tools/massive.py` the phrase set.
2. `tools/build.py` (`tools/build_en.py` for English) picks words and sentences for one language. Build Hindi before Urdu, and English last.
3. `tools/pack.py` writes `js/data/` and the sentence numbers in `credits/`.

Corrections go into `tools/fixes.py`: better meanings, words that should not be taught, and hints. After a rebuild, raise the cache number in `sw.js`.

## Licence of the courses

The word and sentence lists in `js/data/` are built from open collections and may be shared under CC BY-SA 4.0. `credits/README.md` names every source. The code, the hand-written units, the grammar pages, the readings and the artwork are not covered by that licence.

## Good to know

- The course content has not been checked by fluent speakers. The long units are chosen by a program from sentences written by volunteers, so some odd meanings and translations remain. "Mine means the same" lets a learner overrule a wrong mark.
- Latin has no speaking exercises, because phones do not recognise it, and few devices have a Latin voice.
- Progress is saved in the browser. There are no accounts or servers.
- The other travellers in the league are simulated, and the app says so.
- Listening uses the voices installed on the device. Speaking uses the browser's speech recognition, which may send audio to the browser maker.
