"""Builds the A1 to B2 word and sentence sets of one language.
python3 -I build.py <lang> <source dir> <work dir> <existing words json> <out file> [units]"""
import bz2, collections, json, math, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from english import bases, bag, words as en_words, fine, STOP
from topics import TOPICS, CORE
from fixes import HINT as HINT0
HINT0 = HINT0.get(sys.argv[1], {})

lang, SRC, WORK, EXISTING, OUT = sys.argv[1:6]
UNITS = int(sys.argv[6]) if len(sys.argv) > 6 else 240
PER_UNIT, LESSONS, WPL, SPL = 40, 5, 8, 16
SHARE = (('A1', 16), ('A2', 26), ('B1', 50), ('B2', 100))
kaikki, tat, freqname, massive = LANGS[lang]
log = lambda *a: print(lang, *a, file=sys.stderr, flush=True)
EDGE = re.compile(r'^[\s¿¡"“(—–]+|[\s.,?!।:;"”)،؛؟۔。，？！—–]+$')   # the same edges as strip() in js/course.js
ROMAN = lang in ('hi', 'ur', 'fa', 'ar', 'he', 'zh')

# ---------------------------------------------------------------- dictionary
d = json.load(open(f'{WORK}/{lang}-dict.json', encoding='utf8'))
E, RAWF, EX = d['entries'], d['forms'], d['examples']
LEARNED = set(d.get('learned', []))   # Urdu: formal words from Sanskrit, taught only when Urdu sentences use them
T2S = str.maketrans(d.get('t2s', {}))   # traditional to simplified characters   # entry: [word, pos, gender, roman, senses, country]
byword = collections.defaultdict(list)
if lang == 'zh':
    for e in E: e[0] = e[0].translate(T2S)
    for k in list(RAWF):
        if k.translate(T2S) != k: RAWF.setdefault(k.translate(T2S), []).extend(RAWF.pop(k))
for i, e in enumerate(E): byword[key(lang, e[0])].append(i)


# How often a word is written with a capital inside English sentences: tells Greek and Tom from glass and dog.
CAP, LOW = collections.Counter(), collections.Counter()


def proper(w): return CAP[w] > 3 * LOW[w.lower()] and CAP[w] > 0


# Hand-written additions, regular Hindi and Urdu word forms, and Urdu spellings found in the Hindi dictionary.
import extra


def add(word, pos, rom, glosses, weight=0):
    E.append([word, pos, '', rom, [[glosses, weight, '']], 0, None, 0]); i = len(E) - 1
    byword[key(lang, word)].append(i); RAWF.setdefault(key(lang, word), []).insert(0 if pos == 'form' else len(RAWF.get(key(lang, word), [])), [i, '', rom]); return i


LOAN = set()
if lang in ('hi', 'ur'):
    if lang == 'ur':
        seen_ = set(byword)
        for w, pos, g, rom, senses, country, *more in json.load(open(f'{WORK}/hi-dict.json', encoding='utf8'))['entries']:
            u = more[2] if len(more) > 2 else None
            if u and rom and pos not in ('name', 'character', 'suffix', 'prefix'):
                k = key('ur', u)
                if k not in seen_ and senses[0][0]: E.append([show('ur', u), pos, g, rom.replace('v', 'w'), senses, 0, None, 0]); LOAN.add(len(E) - 1); byword[k].append(len(E) - 1); RAWF.setdefault(k, []).append([len(E) - 1, '', rom.replace('v', 'w')])
    for i in range(len(E)):
        for f, r in extra.inflect(lang, E[i][0], E[i][1], E[i][3]):
            k = key(lang, f); have_ = RAWF.setdefault(k, [])
            if not any(x[0] == i for x in have_): have_.append([i, 'r', r])
    for row in extra.HIUR.strip().split('\n'):
        u, h, r, pos, m = row.split('|'); w = u if lang == 'ur' else h
        if w and (pos == 'form' or key(lang, w) not in byword): add(w, pos, r if lang == 'ur' else r.replace('waal', 'vaal'), m.split(', '))
for row in extra.FORMS.get(lang, '').split('\n'):
    if row: w, r, m = row.split('|'); add(w, 'form', r if lang != 'el' else None, m.split(', '))
SLIPS = extra.FIX.get(lang, {})


def mend(t):
    return ' '.join(re.sub(r'^(.*?)([.,?!؟۔،।;]*)$', lambda m: SLIPS.get(m.group(1), m.group(1)) + m.group(2), w) for w in t.split(' ')) if SLIPS else t


def resolve(k):
    out = {}
    for i, tag, rom in RAWF.get(k, ()):
        if isinstance(i, int): ids = [i]
        else:
            base, pos = i.split('\t')
            c = byword.get(base, [])
            ids = [x for x in c if E[x][1] == pos] or [x for x in c if pos in ('verb', 'adj') and E[x][1] in ('verb', 'adj')]
        for x in ids:
            if x not in out or (tag and not out[x][0]) or (rom and not out[x][1]):
                own = key(lang, E[x][0]) == k
                out[x] = ('' if own and x in out and not out[x][0] else tag if x not in out else out[x][0] or tag, (E[x][3] if own else None) or rom or (out[x][1] if x in out else None))
    return [(x, t, r) for x, (t, r) in out.items()]


# Pieces that some languages write together with the next or previous word: (text, meaning, roman)
PRE = {
 'he': [('ה', 'the', 'ha'), ('ו', 'and', 've'), ('ב', 'in', 'be'), ('ל', 'to', 'le'), ('מ', 'from', 'mi'), ('ש', 'that', 'she'), ('כ', 'as', 'ke'), ('וה', 'and the', 'veha'), ('שה', 'that the', 'sheha'), ('מה', 'from the', 'meha'), ('וב', 'and in', 'uve'), ('ול', 'and to', 'ule'), ('ומ', 'and from', 'umi'), ('וש', 'and that', 'veshe'), ('כש', 'when', 'kshe')],
 'ar': [('ال', 'the', 'al-'), ('و', 'and', 'wa-'), ('ف', 'so', 'fa-'), ('ب', 'with', 'bi-'), ('ل', 'for', 'li-'), ('ك', 'like', 'ka-'), ('وال', 'and the', 'wal-'), ('بال', 'with the', 'bil-'), ('لل', 'for the', 'lil-'), ('كال', 'like the', 'kal-'), ('فال', 'so the', 'fal-'), ('س', 'will', 'sa-'), ('وس', 'and will', 'wa-sa-'), ('وب', 'and with', 'wa-bi-'), ('ول', 'and for', 'wa-li-'), ('ولل', 'and for the', 'wa-lil-'), ('وبال', 'and with the', 'wa-bil-')],
 'fr': [(a + "'", b, '') for a, b in (('l', 'the'), ('d', 'of'), ('j', 'I'), ('qu', 'that'), ('n', 'not'), ('c', 'it'), ('s', 'oneself'), ('m', 'me'), ('t', 'you'), ('jusqu', 'until'), ('lorsqu', 'when'), ('puisqu', 'since'), ('quoiqu', 'although'), ("n'y", ''), ('presqu', 'almost'))],
 'fa': [], 'ur': [], 'hi': [],
}.get(lang, [])
SUF = {
 'ar': [('ي', 'my', 'ii'), ('ك', 'your', 'ak'), ('ه', 'his', 'uh'), ('ها', 'her', 'haa'), ('نا', 'our', 'naa'), ('كم', 'your', 'kum'), ('هم', 'their', 'hum'), ('ني', 'me', 'nii')],
 'fa': [('م', 'my', 'am'), ('ت', 'your', 'at'), ('ش', 'his/her', 'ash'), ('مان', 'our', 'emaan'), ('تان', 'your', 'etaan'), ('شان', 'their', 'eshaan'), ('ی', 'a', 'i'), ('ها', '(plural)', 'haa'), ('های', '(plural) of', 'haaye'), ('هایی', 'some', 'haayi'), ('هایم', 'my', 'haayam'), ('هایش', 'his/her', 'haayash'), ('یم', 'my', 'yam'), ('یش', 'his/her', 'yash'), ('ای', 'a', 'i'), ('اند', 'have', 'and'), ('ام', 'I have', 'am'), ('ای', 'you have', 'i'), ('است', 'is', 'ast')],
 'es': [(x, m, '') for x, m in (('me', 'me'), ('te', 'you'), ('lo', 'it'), ('la', 'her'), ('le', 'him/her'), ('les', 'them'), ('los', 'them'), ('las', 'them'), ('nos', 'us'), ('se', 'oneself'), ('melo', 'it to me'), ('selo', 'it to him'), ('telo', 'it to you'))],
 'la': [('que', 'and', ''), ('ne', '(question)', '')],
 'fr': [(x, m, '') for x, m in (('-vous', 'you'), ('-tu', 'you'), ('-il', 'he'), ('-elle', 'she'), ('-ils', 'they'), ('-elles', 'they'), ('-je', 'I'), ('-nous', 'we'), ('-moi', 'me'), ('-toi', 'you'), ('-le', 'it'), ('-la', 'it'), ('-les', 'them'), ('-ce', 'it'), ('-on', 'one'), ('-t-il', 'he'), ('-t-elle', 'she'), ('-t-on', 'one'), ('-ci', 'here'), ('-là', 'there'), ('-lui', 'him'), ('-leur', 'them'), ('-en', 'some'), ('-y', 'there'))],
}.get(lang, [])
UNACC = str.maketrans('áéíóú', 'aeiou')
memo = {}


def analyse(tok):
    """All readings of one written word: [(entry, tag, roman, before, after)]"""
    if tok in memo: return memo[tok]
    k = key(lang, tok)
    out = [(i, t, r, '', '') for i, t, r in resolve(k)]
    if not out or lang in ('he', 'ar'):
        had = bool(out)
        for p, m, r_ in PRE:
            pk = key(lang, p) if lang != 'fr' else p
            if k.startswith(pk) and len(k) - len(pk) >= (1 if lang == 'fr' else 2):
                rest = k[len(pk):]
                more = resolve(rest)
                if lang == 'fr' and not more and ("'" in rest or '-' in rest):
                    more = [(a, b, c) for a, b, c, x, y in analyse(rest)]
                if lang == 'ar' and p in ('لل', 'ولل'): more = more or resolve('ال' + rest)
                if lang == 'ar' and had: more = [x for x in more if m.endswith('the') or p in 'وفبلك']
                if lang == 'he' and out: more = [x for x in more if E[x[0]][1] in ('noun', 'adj', 'name', 'pron', 'verb')]
                nouns = [x for x in more if E[x[0]][1] != 'verb']
                if lang == 'ar' and p in 'بك': more = nouns
                elif lang in ('ar', 'he') and (m.endswith('the') or lang == 'he' and p in 'בכמ'): more = nouns or more   # "the" stands before nouns and adjectives
                for i, t, r2 in more:
                    rr = r2 or E[i][3]; r = r_
                    if lang == 'ar' and rr:
                        rr = rr[3:] if re.match(r'a[a-z]{1,2}-', rr) else rr
                        c = re.match(r'(sh|th|dh|[tdrznsl])', rr)
                        if m.endswith('the') and c: r = r[:-1].rstrip('l') + c.group(0) + '-' if not r.startswith('al') else 'a' + c.group(0) + '-'
                        elif m.endswith('the') and r.startswith('a') and not r.startswith('al'): r = 'al-'
                    out.append((i, t, (r + rr) if ROMAN and rr else None, m, ''))
    if not out:
        for s, m, r_ in sorted(SUF, key=lambda x: -len(x[0])):
            sk = key(lang, s) if lang != 'es' else s
            if k.endswith(sk) and len(k) - len(sk) >= 2:
                stem = k[:-len(sk)]
                more = resolve(stem) or (resolve(stem.translate(UNACC)) if lang == 'es' else [])
                if lang == 'es': more = [x for x in more if E[x[0]][1] == 'verb']
                if lang == 'ar' and not more: more = resolve(stem[:-1] + 'ة') if stem.endswith('ت') else []
                for i, t, r2 in more:
                    rr = r2 or E[i][3]; r = r_
                    if rr and lang == 'fa' and rr[-1] in 'aeiou' and r[0] in 'aei': r = 'y' + r if r != 'i' else 'yi'
                    if rr and lang == 'ar' and rr[-1] in 'aiu' and r[0] in 'aiu' : rr = rr[:-1]
                    out.append((i, t, (rr + r) if ROMAN and rr else None, '', m))
                if out: break
    if not out and lang == 'fa' and k[0] == 'ن' and len(k) > 2:
        for rest, r in ((k[1:], 'ne'), ('ب' + k[1:], 'na'), ('ا' + k[2:] if k[1] == 'ی' else '', 'na'), ('آ' + k[2:] if k[1] == 'ی' else '', 'nay')):
            for i, t, r2 in resolve(rest) if rest else []:
                if E[i][1] == 'verb': out.append((i, t, r + re.sub('^be', '', r2) if r2 else None, 'not', ''))
            if out: break
    if not out and lang == 'ar' and k[-1] == 'ا' and len(k) > 3:   # "ahmaran": the ending of an indefinite object
        for i, t, r2 in resolve(k[:-1]):
            if E[i][1] in ('noun', 'adj'): rr = r2 or E[i][3]; out.append((i, t, rr + 'an' if rr else None, '', ''))
    if not out and lang == 'ar' and k[0] == 'أ' and len(k) > 3:   # "I" forms the dictionary leaves out, from the "he" form
        for i, t, r2 in resolve('ي' + k[1:]):
            if E[i][1] == 'verb': out.append((i, t, re.sub('^y', '', r2) if r2 else None, 'I', ''))
    if not out and lang == 'ar':
        for p, m, r in PRE:
            if m.endswith('the') or not k.startswith(p) or len(k) - len(p) < 3: continue
            for s, m2, r2 in sorted(SUF, key=lambda x: -len(x[0])):
                if k.endswith(s) and len(k) - len(p) - len(s) >= 2:
                    stem = k[len(p):-len(s)]
                    for i, t, r3 in resolve(stem) or (resolve(stem[:-1] + 'ة') if stem.endswith('ت') else []):
                        rr = r3 or E[i][3]
                        out.append((i, t, r + rr.rstrip('aiu' if len(rr) > 3 and not rr.endswith(('aa', 'ii', 'uu')) else '') + r2 if rr else None, m, m2))
                    if out: break
            if out: break
    if not out and lang in ('fr', 'de', 'ru', 'el', 'es', 'he', 'hi', 'ur') and '-' in k:
        parts = [analyse(x) for x in k.split('-') if x]
        if parts and all(parts): out = [(i, t, r, '', '') for i, t, r, b, a in parts[-1]]
    memo[tok] = out[:8]
    return memo[tok]


# ---------------------------------------------------------------- sentences
def lines(name):
    with bz2.open(f'{SRC}/{name}.tsv.bz2', 'rt', encoding='utf8') as f:
        for l in f: yield l.rstrip('\n').split('\t')


DIALECT = re.compile('[佢啲㗎嘅咗喺嚟唔冇咁嗰哋搿睇冚攞乜嘢哂畀仲咩啱]|[\U00020000-\U0003ffff]|辩护士')   # Cantonese and Shanghainese sentences filed under Mandarin
BADCH = re.compile(r'["“”«»《》()\[\]{}/\\;…*_+=<>|~#@„‚‹›%&$€£°]|\.\.|--|- |[!?]{2}|https?:|\d{5}')
en_ok = re.compile(r"^[A-Z][A-Za-z0-9',\- ]*[.?!]$")
links = collections.defaultdict(list); wanted = set()
for a, b in lines(f'link-{tat}'): links[int(a)].append(int(b)); wanted.add(int(b))
english = {}; ALLEN = []
for n_, r in enumerate(lines('sent-eng')):
    if int(r[0]) in wanted: english[int(r[0])] = r[2].replace('’', "'")
    if n_ % 32 == 0: ALLEN.append(r[2].replace('’', "'"))
for t in ALLEN:
    for w in re.findall(r"[A-Za-z]+", t)[1:]: (CAP if w[0].isupper() else LOW)[w] += 1
for e in E:
    for s in e[4]:
        s[0] = list(dict.fromkeys(p if not p[0].isupper() or e[1] == 'name' and p != 'In' or proper(p.split()[0]) or p.startswith(('I ', "I'")) or p == 'I' else p[0].lower() + p[1:] for p in s[0]))
ENF = {}
for l in open(f'{SRC}/freq-en.txt', encoding='utf8'):
    w, _, c = l.rstrip('\n').rpartition(' ')
    if c.isdigit(): ENF[w] = ENF.get(w, 0) + int(c)
_t = sum(ENF.values()) / 1e6
RATE = {}; SAMPLE = [bag(t) for t in ALLEN[::3]]
HAS = collections.Counter(w for b in SAMPLE for w in b)
pairs = []   # (text, [english], source)
CJK = re.compile('[\u3400-\u9fff]')
MIN, MAX = 2, 14
SENT_END = {'hi': '।', 'ur': '۔', 'zh': '。'}.get(lang, '.')
for sid, _, text in lines(f'sent-{tat}'):
    sid = int(sid)
    if sid not in links or BADCH.search(text) or lang == 'zh' and DIALECT.search(text): continue
    if ROMAN and not re.search('[^\x00-\u024f\s]', re.sub(r'\W', '', text)): continue   # written in Latin letters
    n = len(CJK.findall(text)) if lang == 'zh' else len(text.split())
    if not (MIN <= n <= (22 if lang == 'zh' else MAX)): continue
    en = [english[x] for x in links[sid] if x in english]
    en = [x for x in dict.fromkeys(en) if en_ok.match(x) and len(x) < 90]
    if not en or not all(fine(x) for x in en): continue
    text = mend(NFC(text).strip().translate(T2S))
    pairs.append([text[0].upper() + text[1:] if lang not in ('hi', 'ur', 'fa', 'ar', 'he', 'zh') else text, en, sid])
log(len(pairs), 'pairs from Tatoeba')
if massive and not os.path.exists(f'{WORK}/massive/{massive}.jsonl'): log('!! phrase set missing: run massive.py first')
elif massive:
    Q = re.compile(r'^(what|who|where|when|why|how|is|are|do|does|did|can|could|will|would|should|have|has|was|were|which|whose|am|may|any)\b', re.I)
    ends = {'ur': ('؟', '۔'), 'fa': ('؟', '.'), 'ar': ('؟', '.'), 'hi': ('?', '।'), 'he': ('?', '.'), 'el': (';', '.')}[lang]
    if True:
        read = lambda loc: {r['id']: r for r in map(json.loads, open(f'{WORK}/massive/{loc}.jsonl', encoding='utf8'))}
        us = read('en-US'); loc = read(massive); k0 = len(pairs)
        for i, r in loc.items():
            if any(m.get('method') != 'translation' for m in r.get('slot_method', [])) : 
                if any(m.get('method') == 'localization' for m in r['slot_method']): continue
            j = r.get('judgments') or []
            if j and sum(int(x.get('intent_score', 1)) + int(x.get('grammar_score', 4) >= 3) + int(x.get('slots_score', 1)) for x in j) < 3 * len(j) - 1: continue
            en, tx = us[i]['utt'].strip(), r['utt'].strip()
            n = len(tx.split())
            if not (MIN <= n <= 11) or BADCH.search(tx) or not re.fullmatch(r"[a-z0-9' ,\-]+", en) or re.search(r'\b(alexa|olly|siri|google|twitter|tweet|facebook|spotify|pandora|p m|a m|pm|am|reddit|uber|podcast|playlist|dot|com)\b', en) or not fine(en): continue
            q = bool(Q.match(en)); en = re.sub(r'\bi\b', 'I', en); en = re.sub(r"\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|june|july|august|september|october|november|december)\b", lambda m: m.group(0).capitalize(), en)
            tx = mend(tx)
            pairs.append([NFC(tx).rstrip('.?؟۔। ') + ends[0 if q else 1], [en[0].upper() + en[1:] + ('?' if q else '.')], -1 - int(i)])
        log(len(pairs) - k0, 'phrases from MASSIVE')
for t, e in EX:
    e = e.strip().replace('’', "'"); t = show(lang, t).strip().translate(T2S)
    if BADCH.search(t) or not e or len(e) > 80 or '\n' in t or ROMAN and not re.search('[^\x00-\u024f]', re.sub(r'\W', '', t)): continue
    e = e[0].upper() + e[1:]
    if e[-1] not in '.?!': e += '.'
    if t[-1] not in '.?!؟۔।;。': t += SENT_END
    if re.match('To [a-z]', e) or not re.search(r"\b(I|you|he|she|it|we|they|is|are|was|were|the|this|that|my|your|his|her|our|their|do|does|did|don't|has|have|had|will|can)\b", e, re.I): continue
    if en_ok.match(e) and fine(e) and MIN <= (len(CJK.findall(t)) if lang == 'zh' else len(t.split())) <= (20 if lang == 'zh' else MAX): pairs.append([t, [e], 0])

if lang == 'zh':
    from chinese import Segmenter
    seg = Segmenter(E, byword, f'{SRC}/freq-zh_cn.txt'); seg.words.update({w: -9.0 for w, h in HINT0.items() if 'a name' in h[1]})
NAME = {}   # written name -> English name
FIX = {'ar': [('،', '، ')], 'fa': [], 'ur': []}


def split(text):
    if lang == 'zh': return seg.cut(text)
    return [t for t in (EDGE.sub('', x) for x in re.sub(r'\s+([?!;])', r'\1', text).split()) if t]


# n-gram headwords ("parce que", "کار کردن")
MULTI = {k for k in RAWF if ' ' in k and k.count(' ') <= 2}
FIRSTS = {k.split(' ')[0] for k in MULTI}
glosswords = {}


def phrase_words(p):
    if p not in glosswords:
        w = [x for x in en_words(p) if x not in STOP] or en_words(p)
        glosswords[p] = [min(bases(x), key=len) if False else x for x in w]
    return glosswords[p]


def matches(i, B):
    """Meanings of entry i that show up in the English sentence."""
    out = []
    for s in E[i][4]:
        for p in s[0]:
            w = phrase_words(p)
            if w and all(x in B or bases(x) & B for x in w): out.append(p)
    return out


def common(p):
    """Uses per million of the rarest word of an English meaning."""
    return min((max(ENF.get(b, 0) for b in (w, w + 's')) / _t for w in phrase_words(p)), default=0)


def rate(p):
    """How often a meaning turns up in English sentences just by chance."""
    if p not in RATE: RATE[p] = min((max(HAS[x], 1) / len(SAMPLE) for x in phrase_words(p)), default=.5)
    return RATE[p]


if freqname:
    tot = 0; surf = collections.Counter()
    for l in open(f'{SRC}/freq-{freqname}.txt', encoding='utf8'):
        w, _, c = l.rstrip('\n').rpartition(' ')
        if w and c.isdigit(): surf[key(lang, w)] += int(c); tot += int(c)
    for w in surf: surf[w] = surf[w] / tot * 1e6
else: surf = {}

# Look only at the most useful part of a very large collection: well translated and short first.
if len(pairs) > 170000:
    pairs.sort(key=lambda p: (-min(len(p[1]), 3), len(p[0]))); short = pairs[:120000]; rest = pairs[120000:]
    pairs = short + rest[::max(1, len(rest) // 50000)]
seen_n = collections.Counter(); occ = collections.Counter(); count = collections.Counter(); tokentry = collections.defaultdict(collections.Counter); sensehits = collections.defaultdict(collections.Counter)
late = []; parsed = []; unknown = collections.Counter()
CAPNAME = re.compile(r"(?<=[a-z,] )([A-Z][a-z]+)|^([A-Z][a-z]+)(?='s| (?:is|was|has|will|can|did|does|and|went|came|said|told|likes|loves|wants|needs|looks|looked|lives|works|gave|bought|asked|left)\b)")
WEEK = set('Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December English French German Spanish Italian Russian Chinese Japanese Latin Greek Hebrew Arabic Hindi Urdu Persian I He She It We You They The This That There My Your His Her Our Their What Who Where When Why How'.split())
for text, en, sid in pairs:
    toks = split(text)
    if len(toks) < 2: continue
    WT = .12 if sid < 0 else 1
    B = bag(en[0])
    for x in en[1:3]: B |= bag(x)
    units = []; n = 0; bad = 0
    names = [w for w in re.findall(r'[A-Z][a-z]+', en[0]) if w not in WEEK and proper(w)]
    low = [key(lang, t) for t in toks]
    while n < len(toks):
        hit = None
        if low[n] in FIRSTS:
            for m in (3, 2):
                g = ' '.join(low[n:n + m])
                if n + m <= len(toks) and g in MULTI:
                    c = [(i, t, r, '', '') for i, t, r in resolve(g)]
                    mm = [(x, matches(x[0], B)) for x in c]
                    mm = [x for x in mm if x[1]]
                    if mm: hit = (m, mm); break
        if hit:
            i = hit[1][0][0][0]; count[i] += WT; seen_n[i] += 1; occ[i] += 1
            for p in hit[1][0][1]: sensehits[i][p] += 1
            units.append((n, hit[0], i))
            for q in range(n, n + hit[0]):   # the parts still need hints of their own
                if not analyse(toks[q]): bad += 1
            n += hit[0]; continue
        t = toks[n]
        if t.isdigit(): units.append((n, 1, -1)); n += 1; continue
        c = analyse(t)
        if not c:
            if names and (lang in ('hi', 'ur', 'fa', 'ar', 'he', 'zh') or t[0].isupper()):
                NAME.setdefault(t, collections.Counter()).update(set(names)); units.append((n, 1, -2)); 
            else: bad += 1; unknown[t] += 1
            n += 1; continue
        if t[0].isupper() and n and t in en[0]: units.append((n, 1, -2)); NAME.setdefault(t, collections.Counter())[t] += 1; n += 1; continue
        got = [(x, matches(x[0], B)) for x in c]
        yes = [x for x in got if x[1]]
        for x in {x[0] for x in c}: occ[x] += 1
        if yes:
            ws = [max(-math.log(rate(p)) for p in ps) + .1 for _, ps in yes]; tw = sum(ws)
            for (x, ps), w in zip(yes, ws):
                w /= tw; count[x[0]] += w * WT; seen_n[x[0]] += w; tokentry[t][x] += w * (.3 + min(-math.log(rate(max(ps, key=lambda p: -rate(p)))), 6) / 6)
                for p in ps: sensehits[x[0]][p] += 1
            units.append((n, 1, yes[0][0][0]))
        else:
            late.append((t, len(units), units)); units.append((n, 1, c[0][0]))
        n += 1
    if bad == 0: parsed.append((text, en, sid, toks, units, len(names)))
# Words whose meaning the English does not show: take the reading that the clear cases support.
for t, at, us_ in late:
    x = max(analyse(t), key=lambda x: (tokentry[t][x] if t in tokentry else 0, count[x[0]]))
    n_, k_, _ = us_[at]; us_[at] = (n_, k_, x[0]); extra_ = .1 * min(count[x[0]], 1); count[x[0]] += extra_
log(len(parsed), 'sentences with every word known;', len(unknown), 'unknown words, e.g.', [w for w, _ in unknown.most_common(12)])

# ---------------------------------------------------------------- frequency of dictionary words
sub = collections.Counter()
if surf:
    for w, f in surf.items():
        c = memo.get(w)
        te = None
        for form in (w, w.capitalize()):
            if form in tokentry: te = tokentry[form]; break
        if te:
            s = sum(te.values())
            for (i, *_), v in te.items(): sub[i] += f * v / s
        else:
            c = analyse(w)
            if c and f > .3: sub[max(c, key=lambda x: count[x[0]])[0]] += f * .5
total = sum(count.values()) or 1
cross = collections.Counter()   # Urdu words that are common in Hindi sentences, by the Urdu spelling the Hindi dictionary gives
if lang == 'ur' and os.path.exists(f'{WORK}/count-hi.json'):
    for u, gl_, n in json.load(open(f'{WORK}/count-hi.json', encoding='utf8')):
        for i in byword.get(key('ur', u), []):
            if any(set(s[0]) & set(gl_) for s in E[i][4]): cross[i] = max(cross[i], n)
    s_ = sum(cross.values()) / total
    for i, n in cross.items(): count[i] += n / s_ * 1.5
    total = sum(count.values())
json.dump([[e[8], [p for s in e[4] for p in s[0]], count[i]] for i, e in enumerate(E) if len(e) > 8 and e[8] and count[i] >= 1], open(f'{WORK}/count-hi.json', 'w', encoding='utf8'), ensure_ascii=False) if lang == 'hi' else None
SERVICE = {'form', 'article', 'suffix', 'prefix', 'character', 'letter', 'symbol'}


def clean(p): return p[3:] if p.startswith('to ') else p


from fixes import WORDS, HINT
WORDS = WORDS.get(lang, {}); HINT = HINT.get(lang, {})


def fixed(i):
    e = E[i]; k = f'{e[0]}/{e[1]}'
    return (True, WORDS[k]) if k in WORDS else (True, WORDS[e[0]]) if e[0] in WORDS else (INF_ and i in INF_ and INF_[i] in WORDS, WORDS.get(INF_.get(i)))


INF_ = {}
if lang == 'he':
    for i, e in enumerate(E):
        if e[6] and e[6][2]: INF_[i] = max(e[6][:2], key=lambda w: (surf.get(w, 0), len(w)))


def rank_senses(i):
    e = E[i]; best = {}; bad_first = e[4][0][1] == 2
    f_, own_ = fixed(i)
    if f_ and own_: return [(p, 10 - n) for n, p in enumerate(own_)], False
    for n, s in enumerate(e[4]):
        if s[1] == 2: continue
        for m, p in enumerate(s[0]):
            sc = max(0, sensehits[i][p] - 2 * rate(p) * occ[i]) * (1 if len(phrase_words(p)) == len(clean(p).split()) else .8) + 2.2 / (1 + n) / (1 + .6 * m) * (.5 if s[1] else 1)
            if common(p) < 1: sc *= .4
            if p not in best or best[p] < sc: best[p] = sc
    r = sorted(best.items(), key=lambda x: -x[1])
    # near copies of the same meaning ("rapid", "rapidly") add nothing
    out = []
    for p, sc in r:
        if any(set(phrase_words(p)) & set(phrase_words(q)) for q, _ in out): continue
        out.append((p, sc))
    return out, bad_first


TOPIC = {}
for name, ws in TOPICS.items():
    for w in ws.split(): TOPIC.setdefault(w, []).append(name)
VIOLENT = set('kill gun weapon bomb rifle pistol bullet missile shoot hostage murder assassin gunpowder torture'.split())
lex = []
for i, e in enumerate(E):
    if e[1] in SERVICE or (e[1] == 'name' and not e[5]): continue
    f = count[i] / total * 1e6 * .5 + sub[i] * .5 if surf else count[i] / total * 1e6
    if len(e[0]) < 2 and lang != 'zh' and e[1] not in ('prep', 'conj', 'pron', 'noun', 'adv', 'postp'): continue
    if len(e[0]) > 24 or e[0].startswith('-') or e[0].endswith('-') or re.search(r'[\d.()/]', e[0]): continue
    if fixed(i) == (True, None): continue
    gl, bad = rank_senses(i)
    if not gl or bad and e[4][0][1] == 2 and seen_n[i] < 3: continue
    g = clean(gl[0][0])
    if g in VIOLENT or not fine(' '.join(p for p, _ in gl[:2])) or (ROMAN and not e[3]): continue
    if g in CORE: f = f * 2.5 + 12
    elif g in TOPIC: f *= 1.35
    elif e[1] in ('intj', 'particle'): f *= .5
    usual = common(gl[0][0])   # nothing seen of the word itself: how common its meaning is has to decide
    if i in LOAN and seen_n[i] < .9 or i in LEARNED and seen_n[i] < 2: continue
    proof = seen_n[i] >= .5 or cross[i] >= 1 or sub[i] >= .4
    if surf and not proof or lang == 'zh' and len(e[0]) == 1 and sub[i] == 0 and seen_n[i] < 1.5: continue   # film subtitles and the sentences never use it
    if not proof and (usual < (5 if lang in ('ur', 'hi', 'la') else 9) or e[4][0][1] or ' ' in e[0] or ' ' in clean(gl[0][0])) or usual < 1 and seen_n[i] < 1.5: continue
    if ' ' in e[0] and seen_n[i] < 1: continue
    f += 2e-3 * min(usual, 100)
    if e[7]: f *= .15
    if g[0].isupper() and e[1] != 'name' and not g.startswith('I'): f *= .6
    lex.append([f, i, gl])
lex.sort(key=lambda x: (-x[0], x[1]))
log(len(lex), 'usable dictionary words;', sum(1 for x in lex if seen_n[x[1]] >= .5), 'seen in sentences')

# ---------------------------------------------------------------- the word list
have = {key(lang, w) for w in json.load(open(EXISTING))[lang]}
ASPIRE = set('hache haie haine hall halte hamac hameau hamster hanche handball handicap hangar harcèlement hareng haricot harnais harpe hasard hausse haut hauteur hérisson héros hernie hêtre hibou hiérarchie hockey homard honte hors-d\'œuvre housse houx huit hurlement hutte haillon halle harem havre heurt hochet hoquet houle hublot huée hyène handicapé hollandais hongrois'.split())
ELAGUA = set('agua águila alma arma área hambre hacha aula ala ama ancla ansia habla haba arpa asa asma acta alga ave alba aspa'.split())


def headword(i):
    w, pos, g, rom, *_ = E[i]
    if pos == 'noun' or (pos == 'name' and lang == 'el'):
        plural = 'P' in g; g = g.replace('P', '')
        if lang == 'es' and g: w = ('los ' if g[0] == 'm' else 'las ') + w if plural else ('el ' if g[0] == 'm' or w in ELAGUA or g in ('fm',) else 'la ') + w
        if lang == 'fr' and g:
            if plural: w = 'les ' + w
            elif re.match('[aeiouyhâàéèêëîïôœùû]', w.lower()) and w not in ASPIRE and not re.match('(oui|ouistiti|yaourt|yacht|yoga|onz|ouate)', w): w = "l'" + w
            else: w = ('le ' if 'm' in g else 'la ') + w
        if lang == 'de' and g: w = 'die ' + w if plural else {'m': 'der ', 'f': 'die ', 'n': 'das '}['m' if g[0] == 'f' and 'm' in g else g[0]] + w
        if lang == 'el' and g: w = {'m': 'οι ', 'f': 'οι ', 'n': 'τα '}[g[0]] + w if plural else {'m': 'ο ', 'f': 'η ', 'n': 'το '}['m' if 'm' in g else g[0]] + w
    return w, rom


INF = {}
if lang == 'he':   # Hebrew dictionaries list "he wrote"; learners look for "to write"
    for i, e in enumerate(E):
        if e[6] and e[6][2]: INF[i] = (max(e[6][:2], key=lambda w: (surf.get(w, 0), len(w))), e[6][2])


def meaning(i, p):
    if p.startswith(('I ', 'it ')): return p
    if lang in ('el', 'la') and E[i][1] == 'verb' and p.startswith('to '): return 'I am' + p[5:] if p == 'to be' or p.startswith('to be ') else 'I ' + p[3:]
    return ('the ' + p if E[i][1] == 'noun' and lang in ('es', 'fr', 'de', 'el') and not p[0].isupper() else p)


need = UNITS * PER_UNIT
chosen, seen_word, seen_gloss, picked_ids = [], set(), collections.Counter(), set()
for f, i, gl in lex:
    e = E[i]; h, rom = headword(i)
    if lang == 'he' and e[1] == 'verb' and i not in INF: continue
    if i in INF: h, rom = INF[i]
    k = key(lang, h)
    if any(x != i and x in picked_ids and E[x][1] == e[1] for x, _, _ in resolve(key(lang, e[0]))): continue
    if k in have or key(lang, e[0]) in have or k in seen_word or key(lang, e[0]) in seen_word: continue
    g0 = gl[0][0]
    if g0 in ('to can', 'to must', 'to may', 'to should', 'to will'): gl = [(clean(g0), gl[0][1])] + gl[1:]
    if (seen_gloss[g0] >= (3 if seen_n[i] >= 2 else 1)) or (seen_n[i] < .5 and seen_gloss[g0]): continue
    # A feminine or adverb twin of a word that is already taught ("la amiga", "rapidement") adds little.
    picked_ids.add(i); seen_gloss[g0] += 1; seen_word.add(k); seen_word.add(key(lang, e[0]))
    strong = [p for p, sc in gl[:4] if sc >= .3 * gl[0][1]]
    shown = [meaning(i, p) for p in strong]
    shown = [re.sub(r'(?<=\w)( (and|or)|, but an?)$', '', x) for x in shown]
    label = shown[0]
    if len(shown) > 1 and len(shown[0]) + len(shown[1]) < 26 and gl[1][1] >= (.8 if e[1] in ('pron', 'prep', 'det') else .45) * gl[0][1]: label += ', ' + (shown[1][4:] if shown[1].startswith('the ') else shown[1][3:] if shown[1].startswith('to ') else shown[1])
    chosen.append(dict(i=i, f=f, h=h, rom=rom, en=label, alt=[x for x in dict.fromkeys(shown + [meaning(i, p) for p, _ in gl[:4]]) if x != label][:4], pos=e[1], g=clean(g0)))
    if len(chosen) >= need: break
UNITS = len(chosen) // PER_UNIT
log(len(chosen), 'words chosen ->', UNITS, 'units;', sum(1 for c in chosen if seen_n[c['i']] < .5), 'never seen in a sentence;', sum(1 for c in chosen if seen_n[c['i']] < .5 and sub[c['i']] < .4 and not cross[c['i']]), 'without direct evidence')

# ---------------------------------------------------------------- units by level and topic
from units import make_units
units = make_units(chosen, UNITS, TOPIC, PER_UNIT, SHARE)
pos = {}
for u, U in enumerate(units):
    for n, w in enumerate(U['words']): w['lesson'] = u * LESSONS + n // WPL; pos[w['i']] = w['lesson']
known = {i for k in have for i in byword.get(k, [])}
FREE = {'prep', 'conj', 'pron', 'det', 'article', 'particle', 'postp', 'num', 'contraction', 'intj', 'classifier'}

# ---------------------------------------------------------------- sentences for every lesson
sig = {}; S = []
for text, en, sid, toks, us, names in parsed:
    content = tuple(sorted({i for _, _, i in us if i >= 0 and E[i][1] not in FREE}))
    s = (content, tuple(t for t in toks if t.isdigit()), text[-1] in '?؟;？')
    if s in sig and content: continue
    flat = re.sub(r'\s', '', text.lower())   # writers put different kinds of space before "!"
    if flat in sig: continue
    sig[s] = sig[flat] = 1
    lessons = []; unk = 0
    for _, _, i in us:
        if i < 0 or i in known: continue
        if i in pos: lessons.append(pos[i])
        elif E[i][1] in FREE: continue
        else: unk += 1
    # how much of the meaning is mirrored word for word: a sign of a close translation
    S.append(dict(t=text, en=en, id=sid, toks=toks, us=us, ls=lessons, unk=unk, n=len(toks), names=names, tom=len(re.findall(r'\b(Tom|Mary|John|Sami|Layla|Ziri|Yanni)\b', en[0]))))
log(len(S), 'different sentences')
by = collections.defaultdict(list)
for n, s in enumerate(S):
    for l in set(i for _, _, i in s['us'] if i in pos): by[l].append(n)
BEST = {'A1': (3, 6), 'A2': (3, 8), 'B1': (4, 10), 'B2': (6, 13)}
used = set(); used_en = collections.Counter()
if lang == 'zh': BEST = {'A1': (3, 6), 'A2': (3, 8), 'B1': (4, 10), 'B2': (5, 14)}


def cost(s, L, lv):
    lo, hi = BEST[lv]
    ahead = sum(1 for x in s['ls'] if x > L)
    c = 3 * ahead + 3.5 * s['unk'] + 1.2 * max(0, lo - s['n']) + 1.0 * max(0, s['n'] - hi) + 2.2 * min(s['tom'], 2) + .7 * s['names']
    c += 9 * used_en[s['en'][0]] + (1.5 if lv in ('B1', 'B2') and s['n'] < lo - 1 else 0)
    c -= .5 * min(len(s['en']), 3) + (.8 if s['id'] > 0 else 0 if s['id'] == 0 else .2)
    c -= .5 * min(3, sum(1 for x in s['ls'] if L - 25 <= x <= L))
    return c


picked = []
waiting = sorted(range(len(S)), key=lambda n: (max([x for x in S[n]['ls']] or [0]) + 40 * S[n]['unk']))
ptr = 0; pool = []
for u, U in enumerate(units):
    lv = U['level']
    for l in range(LESSONS):
        L = u * LESSONS + l; ws = U['words'][l * WPL:(l + 1) * WPL]; got = []
        for rnd_ in range(3):
            for w in ws:
                if len(got) >= SPL: break
                c = [n for n in by[w['i']] if n not in used][:400]
                if not c: continue
                b = min(c, key=lambda n: cost(S[n], L, lv))
                if cost(S[b], L, lv) > (7 if rnd_ == 0 else 5): continue
                used.add(b); got.append(b); used_en[S[b]['en'][0]] += 1
        picked.append(got)
# Fill the gaps with unused sentences that only need words met so far.
import heapq
buckets = collections.defaultdict(list)
for n, s in enumerate(S):
    if n not in used and s['unk'] == 0: buckets[max(s['ls'] or [0])].append(n)
bag_ = []
last = 'A1'
for L, got in enumerate(picked):
    lv = units[L // LESSONS]['level']
    if lv != last: last = lv; bag_ = [(cost(S[n], L, lv), n) for _, n in bag_]; heapq.heapify(bag_)
    for n in buckets.get(L, ()): heapq.heappush(bag_, (cost(S[n], L, lv), n))
    while len(got) < SPL and bag_:
        c, n = heapq.heappop(bag_)
        if used_en[S[n]['en'][0]] and c < 90: heapq.heappush(bag_, (c + 100, n)); continue
        used.add(n); got.append(n); used_en[S[n]['en'][0]] += 1
short = sum(SPL - len(g) for g in picked)
if short:   # a few new words are fine when nothing simpler is left
    rest = sorted((n for n in range(len(S)) if n not in used), key=lambda n: (S[n]['unk'], max(S[n]['ls'] or [0]), S[n]['n']))
    it = iter(rest)
    for L, got in enumerate(picked):
        while len(got) < SPL:
            n = next(it, None)
            if n is None: break
            used.add(n); got.append(n)
# A lesson is played in two halves of four new words and eight sentences, so sentences that need the later words go second.
place = {w['i']: n % WPL for U in units for n, w in enumerate(U['words'])}
for L, got in enumerate(picked):
    late_ = lambda n: max([place[i] for _, _, i in S[n]['us'] if i in pos and pos[i] == L] or [-1])
    got.sort(key=lambda n: (late_(n), S[n]['n'])); got[:] = sorted(got[:8], key=lambda n: S[n]['n']) + sorted(got[8:], key=lambda n: S[n]['n'])
log(sum(map(len, picked)), 'sentences placed;', sum(SPL - len(g) for g in picked), 'missing;', 'average', round(sum(S[n]['n'] for g in picked for n in g) / max(1, sum(map(len, picked))), 1), 'words')
cov = sum(1 for U in units for w in U['words'] if any(w['i'] == i for n in picked[w['lesson']] for _, _, i in S[n]['us']))
log(cov, 'of', len(units) * PER_UNIT, 'new words appear in a sentence of their own lesson')

def hint(t):
    for x in (t, t.lower()):
        if x in HINT: return HINT[x]
    c = analyse(t)
    if t in NAME and not t[0].isupper() and t not in tokentry and max(NAME[t].values()) < max(2, .5 * unknown_n[t]): return None   # met once beside a name: not enough to call it one
    if t in NAME and (t not in tokentry or max(NAME[t].values()) > 2 * sum(tokentry[t].values())) and not (c and t[0].islower() and lang in ('es', 'fr', 'de', 'ru', 'el', 'la')):
        n = NAME[t].most_common(1)[0][0]; return [n if ROMAN else None, n + ' (a name)' if n != t else 'a name']
    if not c: return None
    x = max(c, key=lambda x: (tokentry[t][x] if t in tokentry else 0, count[x[0]])); i = x[0]; e = E[i]
    g, _ = rank_senses(i)
    if not g: g = [(e[4][0][2][:40], 1)] if e[4] and e[4][0][1] != 2 else []
    if not g: return None
    m = clean(g[0][0]) + (', ' + clean(g[1][0]) if len(g) > 1 and g[1][1] >= .45 * g[0][1] and len(g[0][0]) + len(g[1][0]) < 24 else '')
    if lang in ('el', 'la') and m == 'be': m = 'am, is, are'
    if lang in ('ar', 'he') and re.search(r'\b(the|with|in|from|like|as)$', x[3]) and e[1] == 'verb': m = re.sub(r'\bbe (?=\w)', 'being ', m)
    m = ' '.join(z for z in (x[3], m, x[4]) if z)
    base = INF[i][0] if i in INF else e[0]
    if e[1] != 'form' and base and key(lang, base) != key(lang, t) and lang != 'zh' and not x[3] and not x[4]: m += f' ({base})'
    return [(x[2] or e[3]) if ROMAN else None, m]


unknown_n = collections.Counter(t for text, _, _ in pairs for t in set(split(text)) if t in NAME)
hints = {}
extra_tokens = json.load(open(f'{WORK}/tokens.json', encoding='utf8')).get(lang, []) if os.path.exists(f'{WORK}/tokens.json') else []
missing_ = []
for first, t in [(n == 0, t) for g in picked for q in g for n, t in enumerate(S[q]['toks'])] + [(w[:1].isupper() and lang != 'de', w) for w in extra_tokens]:
    if t.isdigit(): continue
    k_ = t.lower() if first and (t.lower() in tokentry or analyse(t.lower())) and not (t in NAME and max(NAME[t].values()) > 3) else t
    if lang != 'de' and k_ not in NAME: k_ = k_.lower() if analyse(k_.lower()) else k_
    if k_ in hints: continue
    h = hint(k_)
    if h: hints[k_] = h
    else: missing_.append(t)
log(len(hints), 'hints;', len(set(missing_)), 'words without one, e.g.', list(dict.fromkeys(missing_))[:14])
votes = collections.Counter()
for i in range(len(E)):
    for p, n in sensehits[i].items(): votes[clean(p) + '|' + E[i][1]] += max(0, n - 2 * rate(p) * occ[i]) * count[i] / max(occ[i], 1)
json.dump({k: round(v) for k, v in votes.items() if v >= 1}, open(f'{WORK}/votes-{lang}.json', 'w'))
json.dump(dict(lang=lang, hints=hints, units=[dict(level=U['level'], topic=U['topic'], words=[[w['h'], w['rom'], w['en'], w['alt'], w['pos'], w['g'], round(w['f'], 1)] for w in U['words']],
          sentences=[[[S[n]['t'], S[n]['en'][:3], S[n]['id'], S[n]['toks']] for n in picked[u * LESSONS + l]] for l in range(LESSONS)]) for u, U in enumerate(units)]),
          open(OUT, 'w', encoding='utf8'), ensure_ascii=False)
