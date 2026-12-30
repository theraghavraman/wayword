# Sources of the long courses

The files in `js/data/` were made from these collections. The makers have not checked or endorsed Wayword.

| What | Source | Licence |
| --- | --- | --- |
| Sentences and their translations | [Tatoeba](https://tatoeba.org), written by its volunteers | [CC BY 2.0 France](https://creativecommons.org/licenses/by/2.0/fr/) |
| Words, meanings, pronunciation and some example sentences | [Wiktionary](https://en.wiktionary.org) and [Simple English Wiktionary](https://simple.wiktionary.org), as prepared by Tatu Ylonen at [Kaikki.org](https://kaikki.org) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Everyday phrases in Hindi, Urdu, Farsi and Greek | [MASSIVE 1.1](https://github.com/alexa/massive), Amazon.com | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| How common each word is | [FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave, counted from OpenSubtitles | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

## What was changed

Words and sentences were chosen by a program, sorted into levels, units and lessons, and matched with each other. Meanings were shortened, some were corrected by hand, punctuation was tidied, and Chinese text was split into words and written in simplified characters. The definitions in the English course are shortened from Simple English Wiktionary or were written for Wayword.

In a second pass (`tools/refine.py`) unsuitable and mismatched sentences were removed, meanings that no source supports were cut, and the sentences were put in a new order by difficulty.

## Licence of the result

The lists in `js/data/` may be used and shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), with credit to the sources above.

## Finding a sentence

`<language>.txt` lists where each sentence comes from, in the order of the course (the sizes of the lessons stand in the unit lines of `js/data/`). A number above 0 is a Tatoeba sentence: number 1234 is at https://tatoeba.org/sentences/show/1234, with its author and history. A negative number is a MASSIVE phrase. 0 is an example from Wiktionary.
