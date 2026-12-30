# Putting Wayword on Google Play

Rules as of December 2026. Each step says what only you can do.

## 1. Before the first upload

- [ ] **Decide the name.** Wayword, Inc. runs the language radio show "A Way with Words" and uses @wayword. Check trademarks now. The app id `com.theraghavraman.wayword` can never be changed after the first upload; the visible name can.
- [ ] **Put your contact address into `privacy.html`**, in place of `PUT-YOUR-EMAIL-HERE` (twice on one line). The bundle script refuses to build until you do.
- [ ] **Host `privacy.html`** on a public HTTPS address, for example GitHub Pages. Play asks for the link, and the app shows the same text in Options.
- [ ] **Back up the signing key** in `~/Downloads/wayword-signing`.

## 2. Build

In Android Studio's SDK Manager install "Android 16 (API 36)". Then:

```bash
npm run apk       # for your own phone: try everything in the list below first
npm run bundle    # for Play: writes wayword-1.4.0.aab
```

Try on a real phone, because these parts could not be tested without one:

- [ ] Update over the old version: progress is still there
- [ ] Back gesture: closes a dialog, leaves a lesson, then leaves the app
- [ ] Reminder: turn it on in Options, set the time two minutes ahead, close the app. It should appear within about 15 minutes, and not on a day with a finished lesson
- [ ] Restart the phone: the reminder still comes
- [ ] Two devices: create the file in Google Drive, open it on a second phone, do a lesson on each
- [ ] Send my card: the share sheet opens
- [ ] Tracing letters with a finger, in light and dark mode

## 3. Play Console forms

| Form | Answer |
| --- | --- |
| App or game, price | App, Education, free |
| App access | All functions are available without special access |
| Ads | No ads |
| Data safety: does the app collect or share user data? | No. It has no internet permission. Read Google's definitions once more before you confirm, above all for the optional online speech recognition, which the phone's own speech service carries out |
| Data safety: deletion | Options, "Erase everything" |
| Permissions | Microphone (speaking exercises), notifications (daily reminder), run at startup (sets the reminder again) |
| Target age | 13 and over is simplest. Choosing younger ages brings in Google's Families rules |
| Content rating | Answer the questionnaire honestly. The sentences come from volunteers, so do not claim that everything was reviewed |

## 4. Store text

**Name (30 characters at most):** `Wayword: language lessons`

**Short description (80 at most):** `Learn 13 languages offline, one stop at a time. No ads, no account.`

**Full description:**

> Learn a language one stop at a time, with a snail who is never in a hurry.
>
> Wayword teaches Spanish, French, German, Hindi, Urdu, Farsi, Arabic, Hebrew, Mandarin, Russian, Greek, Latin and English in short lessons of three to four minutes.
>
> - Works fully offline. No account, no ads, nothing to buy
> - Learn the script first: trace, read and spell letters in eight writing systems
> - Write whole sentences and your own, not only tap words
> - Grammar pages, stories and readings, sorted from A1 to B2
> - Smart review brings words back before you forget them
> - No limits on mistakes
> - Keep two phones together with a file in your own Drive, and compare weeks with friends
>
> The first units are written by hand. The longer course is built from open collections such as Tatoeba and Wiktionary, so an odd sentence can slip through. Levels are a guide, not a certificate.

You also need a 512 px icon (`icons/icon-512.png`), a 1024 × 500 feature graphic, and at least two phone screenshots. `android/walkthrough.py` saves screenshots from an emulator.

## 5. The closed test

Needed if your developer account is personal and was created after 13 November 2023: at least 12 testers, opted in for the last 14 days without a break. Someone who leaves and comes back starts again at day 1, so **invite about 20**.

- [ ] Play Console: Testing, Closed testing, create a track, upload the `.aab`, add testers by email or a Google Group
- [ ] After Google's review, send this to people you know who would like to learn a language:

> Hi! I have built a language app, Wayword, and Google wants 12 people to try it for 14 days before it can go into the Play Store. Would you help? You need an Android phone and about five minutes, a few times a week.
> 1. Open this link and tap "Become a tester": [LINK]
> 2. Install Wayword from the same page
> 3. Please stay in the test for the full 14 days. Leaving resets the count
> 4. Tell me anything that is wrong, odd or boring, above all wrong sentences. A screenshot is enough
> Thank you!

| Day | What to do |
| --- | --- |
| 1 | Check in Play Console that at least 12 have opted in. The count starts here |
| 3 | Ask everyone: did you finish a lesson? What was confusing? |
| 7 | Release a small update with fixes from their messages, and say in the release notes what changed |
| 10 | Ask fluent speakers among them to read 50 sentences in their language |
| 14 | Dashboard, "Apply for production" |

Keep a list as you go: who said what, on which day, and what you changed. The application asks how you found testers, how they used the app, what they said, what you changed and why it is ready. Answer from that list, with real examples only.
