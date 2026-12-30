// The letters of each script, taught on their own short line before (or beside) the first words.
// A group: "# title", an explanation, then one line per letter: letter | sound | tip. A letter may be shown on a carrier: "का:ा".
// Words to read and spell are picked from the course: only words whose letters have all been taught.
export const SCRIPTS = {
  hi: { kind: 'letters', text: `
# First vowels
Hindi is written from left to right, and the letters hang from a line. Each vowel has a short and a long partner.
अ | a | Short, like the a in about
आ | aa | Long, like the a in father
इ | i | Short, like the i in sit
ई | ee | Long, like the ee in see
उ | u | Short, like the u in put
ऊ | oo | Long, like the oo in moon
# More vowels
These four are always long. The dot above a letter makes a nasal sound, like the n in song.
ए | e | Like the ay in day, without the glide
ऐ | ai | Like the a in cat, held longer
ओ | o | Like the o in go, without the glide
औ | au | Like the aw in saw
अं:ं | n | A dot above: say the vowel through the nose
# क to घ
A consonant carries a short "a" by itself: क is "ka". The second of each pair is said with a puff of air.
क | ka | Like the k in skin, no puff of air
ख | kha | The same with a strong puff of air
ग | ga | Like the g in go
घ | gha | g with a puff of air
# Vowel signs, part one
After a consonant a vowel is written as a sign. The sign replaces the short "a". The sign for short i stands in front, but is said after.
का:ा | kaa | A line to the right: long aa
कि:ि | ki | Written before the letter, said after it
की:ी | kee | Written after: long ee
कु:ु | ku | A hook below: short u
कू:ू | koo | A hook the other way: long oo
# च to झ
च | cha | Like the ch in church, no puff of air
छ | chha | ch with a puff of air
ज | ja | Like the j in jam
झ | jha | j with a puff of air
# Vowel signs, part two
One stroke above is e, two strokes are ai. The same strokes on a line are o and au.
के:े | ke | One stroke above: e
कै:ै | kai | Two strokes above: ai
को:ो | ko | A line with one stroke: o
कौ:ौ | kau | A line with two strokes: au
हाँ:ँ | haan | Moon and dot: the vowel goes through the nose
# त to न
Say these with the tongue against the back of your upper teeth.
त | ta | Soft t, tongue on the teeth
थ | tha | Soft t with a puff of air, not the th in think
द | da | Soft d, tongue on the teeth
ध | dha | Soft d with a puff of air
न | na | Like the n in no
# ट to ण
The same row again, but the tip of the tongue curls back to the roof of the mouth.
ट | Ta | Hard t, tongue curled back
ठ | Tha | Hard t with a puff of air
ड | Da | Hard d, tongue curled back
ढ | Dha | Hard d with a puff of air
ण | Na | n with the tongue curled back
# प to म
प | pa | Like the p in spin
फ | pha | p with a puff of air
ब | ba | Like the b in boy
भ | bha | b with a puff of air
म | ma | Like the m in my
# य to व
य | ya | Like the y in yes
र | ra | A light tap of the tongue
ल | la | Like the l in love
व | va | Between v and w
# श to ह
श and ष sound the same today.
श | sha | Like the sh in ship
ष | sha | The same sound, in words from Sanskrit
स | sa | Like the s in sun
ह | ha | Like the h in house
# Dots below
A dot below makes a new sound. In print the dot is often left out of ज़ and फ़.
ड़:़ | Ra | A quick flap of the curled tongue
ढ़ | Rha | The same flap with a puff of air
ज़ | za | Like the z in zoo
फ़ | fa | Like the f in fun
# Rarer signs
Four more signs you will meet in common words.
ऋ | ri | A vowel in words from Sanskrit
कृ:ृ | kri | The sign of ऋ, a small hook below, as in कृपया
ऑ | o | An open o at the start of English words
कॉ:ॉ | ko | The sign of ऑ, as in कॉफ़ी, coffee
कः:ः | kah | Two dots: a light h after the vowel
# Joined letters
When no vowel comes between two consonants, they join. The first one usually loses its line.
क्या:् | kya | क without its vowel, then या
प्र | pra | A stroke at the foot is an r said after
र्म | rm | A hook on top is an r said before
क्ष | ksh | क and ष together
त्र | tra | त and र together
ज्ञ | gya | ज and ञ together, said gya` },
  ur: { kind: 'letters', rtl: true, text: `
# The first boat
Urdu runs from right to left and letters join up. ب پ ت share one shape, a boat, and only the dots differ.
ا | aa | A tall line. At the start it carries a short vowel
آ | aa | With a wave on top it is always a long aa
ب | b | One dot below
پ | p | Three dots below
ت | t | Two dots above. Soft t, tongue on the teeth
# More boats
ٹ | T | A small sign above. Hard t, tongue curled back
ث | s | Three dots above. Sounds like s
ن | n | A deeper bowl with one dot
ی | y, ee | At the end long ee, at the start y
ے | e, ai | Only at the end of a word: e or ai
# ج to خ
One shape again. Inside a word only its head is left.
ج | j | One dot inside
چ | ch | Three dots inside
ح | h | No dot
خ | kh | One dot above. Like ch in Scottish loch
# د to ژ
These never join the letter after them, so a small gap follows.
د | d | Soft d, tongue on the teeth
ڈ | D | Hard d, tongue curled back
ذ | z | One dot. Sounds like z
ر | r | Slides below the line
ڑ | R | A quick flap of the curled tongue
ز | z | One dot. The usual z
ژ | zh | Three dots, rare. Like the s in measure
# س to ض
س | s | Three small teeth
ش | sh | The same with three dots
ص | s | An oval with a tail. Sounds like s
ض | z | The same with a dot. Sounds like z
# ط to غ
ط | t | An oval with a tall line. Sounds like t
ظ | z | The same with a dot. Sounds like z
ع | ' | Often silent, or it stretches the vowel
غ | gh | A soft g, like the French r
# ف to گ
ف | f | One dot
ق | q | Two dots. A k from deep in the throat
ک | k | A line with an arm
گ | g | Two arms
# ل to ں
ل | l | Tall, with a hook below
م | m | A small round head
و | w, o, oo | w before a vowel, otherwise o or oo
ں | n | n without its dot: the vowel goes through the nose
# The two h
ہ is a plain h. ھ is only the puff of air after another letter: ب and ھ make bh.
ہ | h | A plain h. At the end of a word often just a
ھ | h | A puff of air: بھ bh, تھ th, کھ kh
ء | ' | A small break between two vowels
ئ | ' | The same break, sitting on a ی
# Short vowels
Short vowels are usually not written. In books for children they are small marks.
بَ:َ | ba | A stroke above: a
بِ:ِ | bi | A stroke below: i
بُ:ُ | bu | A small و above: u
بّ:ّ | bb | A small w above: the letter is said twice` },
  fa: { kind: 'letters', rtl: true, text: `
# The first boat
Persian runs from right to left and letters join up. ب پ ت ث share one shape, a boat, and only the dots differ.
ا | a, aa | At the start it carries a vowel, inside a word it is aa
آ | aa | With a wave on top: long aa, like the a in father
ب | b | One dot below
پ | p | Three dots below
ت | t | Two dots above
ث | s | Three dots above. Sounds like s
# ن to ی
ن | n | A deeper bowl with one dot
ی | y, i | At the end ee, at the start y
م | m | A small round head
ل | l | Tall, with a hook below
# ج to خ
One shape again. Inside a word only its head is left.
ج | j | One dot inside
چ | ch | Three dots inside
ح | h | No dot
خ | kh | One dot above. Like ch in Scottish loch
# د to ژ
These never join the letter after them, so a small gap follows.
د | d | A short bend
ذ | z | The same with a dot. Sounds like z
ر | r | Slides below the line. A light tap
ز | z | One dot. The usual z
ژ | zh | Three dots. Like the s in measure
# و and ه
و | v, oo, o | v before a vowel, otherwise oo or o
ه | h, e | h, but at the end of a word usually e
ک | k | A line with an arm
گ | g | Two arms
# س to ض
س | s | Three small teeth
ش | sh | The same with three dots
ص | s | An oval with a tail. Sounds like s
ض | z | The same with a dot. Sounds like z
# ط to ق
ط | t | Sounds like t
ظ | z | Sounds like z
ع | ' | A small break, often not heard
غ | gh | Deep in the throat, like the French r
ف | f | One dot
ق | gh | Two dots. In Tehran the same as غ
# Small marks
Three marks that sit on letters, mostly in words from Arabic.
ئ | ' | A small break, sitting on a ی without dots
ؤ | o' | The same break, sitting on a و
اً:ً | an | Two strokes at the end of a word: an, as in لطفاً, please
# Short vowels
Short vowels are usually not written. In books for children they are small marks.
بَ:َ | ba | A stroke above: a, as in cat
بِ:ِ | be | A stroke below: e
بُ:ُ | bo | A small و above: o
بّ:ّ | bb | A small w above: the letter is said twice` },
  ar: { kind: 'letters', rtl: true, text: `
# The first boat
Arabic runs from right to left and letters join up. ب ت ث share one shape, a boat, and only the dots differ.
ا | aa | A tall line: long aa, or a seat for a vowel
ب | b | One dot below
ت | t | Two dots above
ث | th | Three dots above. Like the th in think
ن | n | A deeper bowl with one dot
# Long vowels
Arabic has three long vowels. و and ي are also the consonants w and y.
و | w, oo | w before a vowel, otherwise oo
ي | y, ee | y before a vowel, otherwise ee
م | m | A small round head
ل | l | Tall, with a hook below
# Short vowels
Short vowels are usually not written. In books for learners they are small marks.
بَ:َ | ba | A stroke above: a
بِ:ِ | bi | A stroke below: i
بُ:ُ | bu | A small و above: u
بْ:ْ | b | A small circle: no vowel
بّ:ّ | bb | A small w above: the letter is said twice
بً:ً | ban | Two strokes above, at the end of a word: an
بٍ:ٍ | bin | Two strokes below, at the end of a word: in
# ج to خ
One shape again. Inside a word only its head is left.
ج | j | One dot inside
ح | h | No dot. A strong, breathy h from the throat
خ | kh | One dot above. Like ch in Scottish loch
ه | h | A plain h, with a new shape in every place
# د to ز
These never join the letter after them, so a small gap follows.
د | d | A short bend
ذ | dh | The same with a dot. Like the th in this
ر | r | Slides below the line. A light tap
ز | z | The same with a dot
# س to ض
س | s | Three small teeth
ش | sh | The same with three dots
ص | S | A heavy s, with the tongue low and wide
ض | D | A heavy d
# ط to غ
ط | T | A heavy t
ظ | Z | A heavy version of ذ
ع | ' | Tighten the throat, as if lifting something heavy
غ | gh | A soft gargle, like the French r
# ف to ك
ف | f | One dot
ق | q | Two dots. A k from deep in the throat
ك | k | With a small sign inside when it stands alone
ة | a, at | Only at the end of a word, often for feminine words
# Hamza
Hamza is a short stop, like the break in uh-oh. It often sits on another letter.
أ | a, u | A stop, then a or u
إ | i | A stop, then i
آ | aa | A stop, then long aa
ء | ' | The stop alone
ى | aa | Looks like ي without dots, said aa, only at the end` },
  he: { kind: 'letters', rtl: true, text: `
# א to ד
Hebrew runs from right to left. Letters do not join, and vowels are usually not written.
א | silent | No sound of its own, it carries a vowel
ב | b, v | b at the start of a word, often v later
ג | g | Like the g in go
ד | d | The corner is sharp
# ה to ח
ה | h | Like h. At the end of a word usually an a
ו | v, o, u | v, or the vowel o or u
ז | z | Like the z in zoo
ח | ch | Like ch in Scottish loch
# ט to ל
ט | t | Sounds like t
י | y, i | y, or the vowel i
כ | k, ch | k at the start, often ch later
ל | l | The only letter that rises above the line
# מ to ע
מ | m | Open at the bottom left
נ | n | A thin bend
ס | s | A closed circle
ע | silent | Today mostly silent, like א
# פ to ר
פ | p, f | p at the start, often f later
צ | ts | Like the ts in cats
ק | k | Its leg goes below the line
ר | r | The corner is round, unlike ד
# ש and ת
ש | sh, s | Usually sh, sometimes s
ת | t | Sounds like t
# Letters at the end
Five letters change their shape at the end of a word. Most of them get a long tail.
ך | ch | כ at the end of a word
ם | m | מ at the end of a word: a closed square
ן | n | נ at the end of a word
ף | f | פ at the end of a word
ץ | ts | צ at the end of a word
# Vowel points
Books for children and learners show vowels as points. Everyday Hebrew leaves them out.
בַ:ַ | ba | A line below: a
בֶ:ֶ | be | Three dots: e
בִ:ִ | bi | One dot: i
בֹ:ֹ | bo | One dot above: o
בֻ:ֻ | bu | Three dots in a slant: u` },
  ru: { kind: 'letters', text: `
# Old friends
These look and sound much like English letters, so you can already read a few words.
А а:а | a | Like the a in father
К к:к | k | Like the k in skin
М м:м | m | Like the m in my
О о:о | o | Like the o in more. Without stress it sounds like a
Т т:т | t | Like the t in stop
# False friends
These look like English letters but sound different. They cause most mistakes, so take your time.
В в:в | v | Looks like B, says v
Н н:н | n | Looks like H, says n
Р р:р | r | Looks like P, a rolled r
С с:с | s | Looks like C, says s
У у:у | u | Looks like y, says oo
Х х:х | kh | Looks like X. Like ch in Scottish loch
Е е:е | ye | Like the ye in yes
# Б to З
Б б:б | b | Like the b in boy
Г г:г | g | Like the g in go
Д д:д | d | Like the d in dog
З з:з | z | Like the z in zoo. Looks like a 3
# Л to Й
Л л:л | l | Like the l in ball
П п:п | p | Like the p in spin
И и:и | i | Looks like a turned N, says ee
Й й:й | y | Like the y in boy
Ф ф:ф | f | Like the f in fun
# Ы and Э
Ы ы:ы | y | Between i and u: say ee with the tongue pulled back
Э э:э | e | Like the e in met
Ё ё:ё | yo | Like the yo in yonder. The dots are often left out
Ю ю:ю | yu | Like the word you
Я я:я | ya | Like the ya in yard. Looks like a turned R
# Hissing letters
Ж ж:ж | zh | Like the s in measure
Ц ц:ц | ts | Like the ts in cats
Ч ч:ч | ch | Like the ch in church
Ш ш:ш | sh | Like the sh in ship
Щ щ:щ | shch | A longer, softer sh
# Two silent signs
These have no sound. They change the letter before them.
Ь ь:ь | soft sign | The letter before it is said softly, with a hint of y
Ъ ъ:ъ | hard sign | Rare. A tiny break before the next vowel` },
  el: { kind: 'letters', text: `
# Old friends
These look and sound much like English letters.
Α α:α | a | Like the a in father
Ε ε:ε | e | Like the e in met
Ι ι:ι | i | Like the ee in see
Κ κ:κ | k | Like the k in skin
Μ μ:μ | m | Like the m in my
Ο ο:ο | o | Like the o in more
Τ τ:τ | t | Like the t in stop
# False friends
These look like English letters but sound different.
Β β:β | v | Says v, not b
Η η:η | i | Looks like H or n, says ee
Ν ν:ν | n | The small one looks like v, says n
Ρ ρ:ρ | r | Looks like P, a tapped r
Υ υ:υ | y | Says ee
Χ χ:χ | ch | Like ch in Scottish loch
# Σ to Π
Σ has a different small form at the end of a word.
Σ σ:σ | s | Like the s in sun
ς | s | The same letter at the end of a word
Λ λ:λ | l | Like the l in love
Π π:π | p | Like the p in spin
Ζ ζ:ζ | z | Like the z in zoo
# Γ to Θ
Γ γ:γ | g | A soft g made in the throat. Before e and i it is y
Δ δ:δ | d | Like the th in this
Θ θ:θ | th | Like the th in think
Φ φ:φ | f | Like the f in fun
# Ω to Ψ
Ω ω:ω | o | Sounds the same as ο
Ξ ξ:ξ | x | Like the x in box
Ψ ψ:ψ | ps | Like the ps in lips
# The accent
Every word of two or more syllables has one accent. It shows which part is said more strongly.
ά | a | A strong a
έ | e | A strong e
ί | i | A strong i
ή | i | A strong i, written with η
ό | o | A strong o
ύ | y | A strong ee, written with υ
ώ | o | A strong o, written with ω
# Vowel pairs
Two letters, one sound. Four different spellings say ee.
ου | ou | Like the oo in moon
αι | ai | Like the e in met
ει | ei | Like the ee in see
οι | oi | Also like the ee in see
αυ | av, af | av or af
ευ | ev, ef | ev or ef
# Consonant pairs
Greek writes b, d and g with two letters.
μπ | b | Like the b in boy
ντ | d | Like the d in dog
γκ | g | Like the g in go
γγ | ng | Like the ng in finger
τσ | ts | Like the ts in cats
τζ | dz | Like the ds in beds` },
  zh: { kind: 'characters', text: `
# The four tones
Mandarin uses the melody of a syllable to tell words apart. The marks on the Roman letters draw that melody.
妈 | mā, mother | First tone: high and level
麻 | má, hemp | Second tone: rising, as in "What?"
马 | mǎ, horse | Third tone: low, then up a little
骂 | mà, to scold | Fourth tone: a sharp fall, as in "No!"
# One to ten
Write strokes from top to bottom and from left to right.
一 | yī, one | One line
二 | èr, two | Two lines
三 | sān, three | Three lines
四 | sì, four | A box with two legs inside
五 | wǔ, five | Four strokes
十 | shí, ten | A cross: first the flat line, then the tall one
# People
人 | rén, person | Two legs, walking
大 | dà, big | A person with arms stretched wide
小 | xiǎo, small | A line with a small dot on each side
女 | nǚ, woman | Once a drawing of a kneeling woman
子 | zǐ, child | A baby with open arms
好 | hǎo, good | A woman and a child together
# Sky and earth
日 | rì, sun, day | Once a circle with a dot
月 | yuè, moon, month | A crescent moon
山 | shān, mountain | Three peaks
水 | shuǐ, water | A stream with splashes
火 | huǒ, fire | A person with two sparks
木 | mù, wood, tree | A trunk with branches and roots
# Mouth, eye, hand
口 | kǒu, mouth | An open mouth
目 | mù, eye | An eye stood on its side
手 | shǒu, hand | Wrist and fingers
心 | xīn, heart | A heart with three drops
门 | mén, door | A door frame
车 | chē, car | Once a cart seen from above
# Building blocks
Most characters are made of parts. One part often hints at the meaning.
你:亻 | nǐ, you | On the left 亻, a person
河:氵 | hé, river | On the left 氵, drops of water
说:讠 | shuō, to say | On the left 讠, speech
吃 | chī, to eat | On the left 口, a mouth
林 | lín, woods | Two trees side by side
明 | míng, bright | Sun and moon together
# Pinyin that surprises
Some Roman letters do not sound as in English.
请 | qǐng, please | q is like ch, said with a smile
谢 | xiè, to thank | x is like sh, said with a smile
这 | zhè, this | zh is like j with the tongue curled back
是 | shì, to be | sh with the tongue curled back; the i is only a buzz
菜 | cài, dish, vegetable | c is like the ts in cats
在 | zài, at, in | z is like the ds in beds
# The small words
These turn up in almost every sentence.
我 | wǒ, I | 
不 | bù, not | 
的 | de, (belonging to) | Links a word to a noun
了 | le, (done) | Something has happened or changed
有 | yǒu, to have | 
中 | zhōng, middle | A line through the middle of a box
国 | guó, country | 中国 is China: the middle country` },
};

const split = (w) => [...new Intl.Segmenter('und', { granularity: 'grapheme' }).segment(w)].map((x) => x.segment);
const chars = (w) => [...w.toLowerCase().normalize('NFD')];

/** Groups with their letters, a stop for each group, and the words that can be read once a group is done. */
export function parseScript({ kind, rtl, text }, units, roman) {
  const groups = text.trim().split(/^# /m).filter(Boolean).map((b, i) => {
    const [title, ...rest] = b.trim().split('\n'), letters = [], note = [];
    for (const r of rest) {
      const c = r.split(' | '); if (c.length < 2) { note.push(r); continue; }
      const [show, plain] = c[0].trim().split(':');
      letters.push({ id: `${i}-${letters.length}`, show, key: plain || show, sound: c[1].trim(), tip: (c[2] || '').replace(/\|/g, '').trim() });
    }
    return { i, title, note: note.join(' '), letters };
  });
  const known = new Set(), words = units.filter((u) => u.level === 'A1').flatMap((u) => u.words).filter((w) => !/[\s\u200b]/.test(w.t[0]) || kind === 'characters');
  for (const g of groups) {
    for (const l of g.letters) for (const c of [...chars(l.show), ...chars(l.key)]) if (c !== ' ') known.add(c);
    if (kind === 'characters') g.words = [];
    else g.words = words.filter((w) => { const t = w.t[0].replace(/\s/g, ''), n = split(t).length; return n >= 2 && n <= 7 && chars(t).every((c) => known.has(c)); })
      .sort((a, b) => fits(b, g) - fits(a, g) || a.t[0].length - b.t[0].length).slice(0, 40).map((w) => ({ t: w.t[0], roman: roman(w.t[0]), en: w.en[0] }));
  }
  return { kind, rtl: !!rtl, groups, stops: groups.map((g) => ({ id: `A-${g.i}`, unit: -1, type: 'letters', group: g.i, title: g.title })) };
}
// Words that use the new letters first.
const fits = (w, g) => { const c = new Set(chars(w.t[0])); return g.letters.filter((l) => chars(l.key).every((x) => c.has(x))).length; };

/** One lesson on a group: meet the letters, tell them apart, trace two, then read and spell real words. */
export function letterLesson(course, group, rnd, shuffle) {
  const { abc, lang } = course, g = abc.groups[group], L = g.letters, before = abc.groups.slice(0, group).flatMap((x) => x.letters), all = [...before, ...L], zh = abc.kind === 'characters';
  const near = (l) => shuffle([...L.filter((x) => x !== l), ...shuffle(all.length > 3 ? all : abc.groups.flatMap((x) => x.letters), rnd).filter((x) => x !== l).slice(0, 8)], rnd);
  const others = (l, n) => { const out = []; for (const x of near(l)) if (out.length < n && ![l, ...out].some((y) => y.sound === x.sound || y.show === x.show)) out.push(x); return out; };
  const card = (part) => ({ type: 'letters', title: g.title, text: part === 0 ? g.note : '', letters: part === 0 && L.length > 4 ? L.slice(0, 3) : part ? L.slice(3) : L, lang });
  const sound = (l) => ({ type: 'choose', big: 'ask', title: zh ? 'What is this?' : 'Which sound is it?', prompt: l.show, plang: '', pl: lang, say: l.show.split(' ').at(-1), lang: '', solution: l.sound, options: shuffle([l, ...others(l, 3)], rnd).map((x) => ({ t: x.sound, ok: x === l })) });
  const glyph = (l) => ({ type: 'choose', big: 'answer', title: `Find: ${l.sound}`, lang, solution: l.show, options: shuffle([l, ...others(l, 3)], rnd).map((x) => ({ t: x.show, ok: x === l })) });
  const trace = (l) => ({ type: 'trace', title: 'Trace it with your finger', glyph: l.show.split(' ')[0], roman: l.sound, say: l.show.split(' ').at(-1), lang });
  const two = L.length > 4 ? [card(0), ...shuffle(L.slice(0, 3), rnd).map(sound), card(1), ...shuffle(L.slice(3), rnd).map(sound)] : [card(0), ...shuffle(L, rnd).map(sound)];
  const words = shuffle(g.words.slice(0, 12), rnd), spelt = words.filter((w) => !/\s/.test(w.t)).slice(0, 2), read = words.filter((w) => !spelt.includes(w)).slice(0, 2), pool = words.length >= 4 ? g.words : [];
  const pick3 = (w, k) => { const out = []; for (const x of shuffle(pool, rnd)) if (out.length < 3 && ![w, ...out].some((y) => y[k] === x[k] || y.t === x.t)) out.push(x); return out; };
  const reading = read.flatMap((w) => { const o = pick3(w, 'roman'); return o.length === 3 ? [{ type: 'choose', big: 'ask', title: 'Read the word', prompt: w.t, plang: '', pl: lang, say: w.t, lang: '', gloss: w.en, solution: w.roman, options: shuffle([w, ...o], rnd).map((x) => ({ t: x.roman, ok: x === w })) }] : []; });
  const extra = [...new Set(all.map((l) => l.show).filter((x) => !/\s/.test(x) && split(x).length === 1))];
  const spelling = spelt.map((w) => { const own = split(w.t); return { type: 'build', glue: true, title: `Spell it: ${w.roman}`, prompt: w.en, plang: 'en', lang, answers: [w.t], say: w.t, tiles: shuffle([...own, ...shuffle((extra.length ? extra : split(words.map((x) => x.t).join(''))).filter((x) => !own.includes(x)), rnd).slice(0, 3)], rnd) }; });
  return [...two, ...shuffle([...shuffle(L, rnd).slice(0, 3).map(glyph), ...shuffle(L, rnd).slice(0, 2).map(trace), ...shuffle(before, rnd).slice(0, 2).map(sound), ...reading], rnd), ...spelling].map((e, n) => ({ ...e, n }));
}
