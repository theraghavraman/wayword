# Wayword

A language learning app for thirteen languages: Spanish, French, German, Hindi, Urdu, Farsi, Arabic, Hebrew, Mandarin, Russian, Greek, Latin and English. The first twelve are taught in English. English is taught in English, with easy definitions instead of translations. Lessons are stops on a transit line, and your guide is Manto, a snail whose shell is a suitcase. It is plain HTML, CSS and JavaScript with no dependencies and no build step.

## How big the courses are

Every language runs from A1 to B2. The first six units are written by hand; the rest are built from open collections by the scripts in `tools/`. Together there are over 100,000 words and 188,000 sentences.

Each long unit has 40 words in ten lessons. A lesson plays eight sentences: its own first, then some from earlier lessons as review. Urdu, Farsi, Hindi and Greek have fewer sentences of their own, because lines that were commands to a voice assistant were taken out. On top of that every course has 40 grammar pages and 12 readings, spread over the levels, and the placement test covers all four levels.

Hindi, Urdu, Farsi, Arabic, Hebrew, Russian, Greek and Mandarin also have a line for their script: 7 to 14 short lessons to recognise, trace, read and spell the letters (for Mandarin: tones and 47 characters).

| Language | Units | Words | Sentences |
| --- | ---: | ---: | ---: |
| Mandarin | 298 | 11,752 | 23,231 |
| French | 298 | 11,752 | 23,193 |
| German | 298 | 11,752 | 23,176 |
| Spanish | 298 | 11,752 | 23,058 |
| Russian | 273 | 10,752 | 21,368 |
| English | 208 | 8,152 | 16,106 |
| Arabic | 149 | 5,792 | 11,462 |
| Hebrew | 145 | 5,632 | 11,178 |
| Greek | 178 | 6,952 | 10,627 |
| Latin | 133 | 5,152 | 10,212 |
| Hindi | 130 | 5,032 | 7,157 |
| Farsi | 121 | 4,672 | 5,527 |
| Urdu | 75 | 2,832 | 2,088 |
| **All** | | **101,976** | **188,383** |

Words are placed by how common they are. Sentences are placed by a difficulty score: length, rare words, and clauses and tenses. They are estimates, not an official certificate.

## Run it

```bash
npm start
```

Then open http://127.0.0.1:8797. After the first visit it also works offline, for every language you have opened, and an update keeps those languages. On a weak connection it starts from its own copy after three seconds.

To put it on a phone, host this folder on any HTTPS static host, open it there and choose "Add to Home Screen".

## New in 1.4.0

- **Words:** tap a word to see its forms, sentences that use it, and when it comes up next. Any word of the course can be added to the review. The search ignores accents, and the list can be ordered by latest, due first or weakest.
- **Moving in:** "I already have progress" on the first screen takes a progress code or file, so nobody has to set up the app first.
- **English answers:** "I'll" and "I will", "cannot" and "can't", "favourite" and "favorite", "3" and "three" count as the same, and so do two swapped letters. A typo that makes another English word ("horse" for "house") is now a mistake.
- **Saved lessons:** practice no longer takes the place of a lesson that waits on the line.
- **Two phones:** mistakes that were put right, deleted sentences and removed friends no longer come back from the shared file. Erasing everything also stops the syncing. A week in the league is judged once.
- **Smaller things:** a flight west does not end a streak; a session without answers is not a perfect run; pairs found by trying are not counted as known; the browser's Back button leaves the lesson and not the site; Enter in a Chinese or Hindi keyboard no longer sends the answer; the reminder stops counting days after a missed day.

## Your data

There is no server and no account. Progress stays on the device, and Wayword sends nothing anywhere. `privacy.html` is the privacy policy; Options shows it too.

- **Android:** the app has no internet permission, so Android itself stops it from sending anything. Progress is a file in the app's private folder. It is written in full before it replaces the old one, so a crash or an empty battery cannot leave half a file, and there is a second copy from the last start. It is kept out of Google's cloud backup. Moving straight from an old phone to a new one is allowed.
- **Browser:** progress is in the browser's own storage, also with a second copy. A rule in `index.html` blocks the page from loading anything from another address.
- **Speaking exercises** use recognition that runs on the phone itself (Android 12 and later, if the phone has it for that language). Online recognition is off unless the learner turns it on in Options, which says that it sends the recording to a company.
- **Voices** come from the phone's text-to-speech app, which is separate from Wayword. If a language only has an online voice there, that app fetches it, sending the sentence that is read out.
- **Reminder:** the phone makes the daily notification itself (`Reminder.java`). In a browser, Options offers a calendar file instead.
- **Two phones:** the learner picks one file, for example in Google Drive, and both phones read it, join it with their own progress and write it back (`SyncFile.java`, `js/care.js`). The Drive app moves the file, so Wayword still needs no internet permission. In a browser the file is saved and opened by hand.
- **Friends:** a travel card is a short text sent through any messenger. The league shows the learner, their own past weeks and the cards of friends. Nobody on it is made up.
- Uninstalling the app deletes the progress, unless "Keep app data" is ticked. The code under Options, "Copy progress code", brings it back or moves it to another device.

`android/check-saves.sh` tests the saving without a phone: it kills a saving program at random moments and checks that every save is whole.

## Android app

`android/` wraps the same files in a small Java shell. It adds what Android's web view lacks: text to speech, the microphone and a Back button that steps out of lessons. The files are copied in at build time, so there is only one copy to edit.

Build it with `npm run apk`, which runs the tests and writes `wayword-<version>.apk` here. It needs Java 17 and the Android SDK (`android/local.properties` says where the SDK is). For each release, raise `version` in `package.json`, `VERSION` in `sw.js` and `versionName` in `android/app/build.gradle` together (`npm test` checks that they match), and `versionCode` for each new APK.

The signing key is read from `~/Downloads/wayword-signing`. Back that folder up and never replace it: an APK signed with a different key will not install over an existing one.

For Google Play, `npm run bundle` writes `wayword-<version>.aab`. Play needs a bundle, not an APK. `docs/play-launch.md` has the rest: the closed test, the forms and the store text.

With an emulator running, `python3 android/walkthrough.py wayword-1.4.0.apk` installs the app, uses it like a new learner, opens every newer language and saves screenshots. Add `screens wayword-1.0.0.apk` to also check that updating from that version keeps progress. It only touches emulators, never a connected phone.

## Test it

```bash
npm test
```

The tests check that every hand-written word (and at least 97% of the words in the long units) has a tap hint, that generated exercises can be solved in all thirteen languages and at every level, that no lesson repeats a sentence, that sentences get longer from level to level, that no voice commands or abuse are left, that the script lessons teach every letter of the first words, that two phones can be joined without losing progress or bringing back what was removed, that every file is listed for offline use, that the courses have the promised size, that each script accepts the usual ways of typing it and still rejects real mistakes, and that grading, streaks, tickets, scheduling, league and kiosk rules hold.

## What is inside

| File | Job |
| --- | --- |
| `js/content.js` | The language list, the English side of every course, and Spanish, French, German and Hindi |
| `js/lang/*.js` | One file for each other language: words, sentences, stories, hints, travel notes |
| `js/data/*.js` | The long part of each course: words, sentences and hints. Made by `tools/pack.py` and `tools/refine.py`, not edited by hand |
| `js/more/*.js` | Grammar pages and readings for each language |
| `js/scripts.js` | The letters of eight scripts and the lessons that teach them |
| `js/trace.js` | Tracing a letter and judging the strokes |
| `js/care.js` | Reminder, friend cards and the shared progress file |
| `js/course.js` | Loads one course and turns it into units, stops and hints |
| `js/engine.js` | Builds exercises and grades answers |
| `js/progress.js` | Streak, tickets, spaced repetition, quests, league, friends, joining two devices, stickers, kiosk |
| `js/lesson.js` | Lesson player, stories, Rush hour, finish screen |
| `js/app.js` | Screens, navigation and events |
| `js/art.js` | All artwork, drawn as SVG |
| `js/audio.js` | Speech, speech recognition and sounds |
| `js/store.js` | Saving on the device, second copies, and progress codes for moving between devices |
| `android/.../Saves.java` | Writes the progress file on Android so that it is never half written |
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

4. `tools/refine.py` removes sentences that do not belong in a course, corrects meanings, and deals the sentences out by difficulty. It also works on its own, without the downloads, on the files that are already in `js/data/`: see the top of the file.

Corrections go into `tools/fixes.py` (before packing) or `tools/refine_lists.py` (after): better meanings, words and sentences that should not be taught, and hints. After a rebuild, raise `DATA` in `sw.js`. If words have changed places, raise `EDITION` in `js/course.js` too, so that saved progress follows them.

## Licence of the courses

The word and sentence lists in `js/data/` are built from open collections and may be shared under CC BY-SA 4.0. `credits/README.md` names every source. The code, the hand-written units, the grammar pages, the readings and the artwork are not covered by that licence.

## Good to know

- The course content has not been checked by fluent speakers. A program and hand corrections have removed the worst, but a fluent reader for each language is still needed. The long units were chosen by a program from sentences written by volunteers, so some odd meanings and translations remain. "Mine means the same" lets a learner overrule a wrong mark.
- Latin has no speaking exercises, because phones do not recognise it, and few devices have a Latin voice.
- Free sentences are compared with the known answers, and the learner gets a second try that shows which words fit. The app cannot judge the grammar of a sentence the learner made up, and says so: it shows examples to compare.
- Listening uses the voices installed on the device.
