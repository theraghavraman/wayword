"""The English course, taught in English: easy definitions and pairs of English sentences that mean the same.
python3 -I build_en.py <source dir> <work dir> <existing words json> <out file> [units]"""
import bz2, collections, gzip, heapq, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from english import bases, bag, words as en_words, fine, STOP
from topics import TOPICS, CORE
SRC, WORK, EXISTING, OUT = sys.argv[1:5]
UNITS = int(sys.argv[5]) if len(sys.argv) > 5 else 240
PER_UNIT, LESSONS, WPL, SPL = 40, 5, 8, 16
SHARE = (('A1', 16), ('A2', 26), ('B1', 50), ('B2', 100))
log = lambda *a: print('en', *a, file=sys.stderr, flush=True)


def lines(name):
    with bz2.open(f'{SRC}/{name}.tsv.bz2', 'rt', encoding='utf8') as f:
        for l in f: yield l.rstrip('\n').split('\t')


# ---- words and definitions
FORMOF = re.compile(r'(?:plural(?: form)?|past tense(?: and past participle)?|past participle|present participle|third[- ]person singular(?: form)?|comparative(?: form)?|superlative(?: form)?|simple past)[^.;]*? of (?:the (?:verb|noun|adjective) )?["\']?([a-z\-]+)', re.I)
POS = {'noun', 'verb', 'adj', 'adv', 'prep', 'conj', 'pron', 'num', 'det', 'intj'}
defs = {}; form = {}


def tidy(word, pos, g):
    g = re.sub(r'\s+', ' ', re.sub(r'\([^()]*\)', '', g)).strip()
    if not g or FORMOF.search(g): return None
    w = re.escape(word)
    g = re.sub(rf'^(?:If (?:something|someone|a person|a thing|you) (?:is|are) {w}, (?:it|he|she|they|you) (?:is|are) )', '', g, flags=re.I)
    g = re.sub(rf'^(?:An?|The|To|Some)? ?{w}(?:s|es|ing)? (?:is|are|means|mean|is when|refers to)(?: that)? ', '', g, flags=re.I)
    g = re.split(r'(?<=[a-z])[.;] ?', g)[0].strip(' .:')
    if not (8 <= len(g) <= 74) or re.search(r'\)|sb/sth|\betc$|predicand|add to it|^,|\b(\w+) \1\b', g) or len(g.split()) < 2: return None
    if any(x.startswith(word[:max(4, len(word) - 2)].lower()) for x in re.findall('[a-z]+', g.lower())) and len(word) > 3: return None   # must not give the word away
    if word.lower() in re.findall('[a-z]+', g.lower()): return None
    if re.search(r'[<>{}\[\]|*=/]|\b(see|used to|plural|tense|participle|wiki\w*)\b', g, re.I) and len(g) < 20: return None
    if g.count(',') > 3: return None
    return g[0].lower() + g[1:] if not re.match(r"[A-Z][a-z]+(?:'s| [A-Z])|I\b|[A-Z]{2}", g) else g


for line in gzip.open(f'{SRC}/dict-simple.jsonl.gz', 'rt', encoding='utf8'):
    d = json.loads(line); w, pos = d.get('word'), d.get('pos')
    if not w or pos not in POS or not re.fullmatch(r"[a-z]+(?:-[a-z]+)?", w): continue
    base = [m.group(1) for s in d.get('senses', []) for g in s.get('glosses') or [] for m in [FORMOF.search(g)] if m]
    if base: form.setdefault(w, base[0]); continue
    for x in d.get('forms', []):
        f = (x.get('form') or '').lower()
        if f and f != w and re.fullmatch('[a-z]+', f): form.setdefault(f, w)
    good = []
    for s in d.get('senses', []):
        t = {x.lower() for x in s.get('tags', []) + s.get('raw_tags', [])}
        if t & {'slang', 'vulgar', 'offensive', 'archaic', 'obsolete', 'dated', 'informal', 'rude', 'historical'}: continue
        g = tidy(w, pos, (s.get('glosses') or [''])[0])
        if g and not BAD_WORDS.search(g): good.append(g)
    if good and not BAD_WORDS.search(w): defs.setdefault(w, []).append((pos, good))
votes = collections.Counter()
for l in LANGS:
    if os.path.exists(f'{WORK}/votes-{l}.json'):
        v = json.load(open(f'{WORK}/votes-{l}.json')); t = sum(v.values())
        for k, n in v.items(): votes[k] += n / t * 1e6
from easy import EASY, SKIP_EN
for w, ds in defs.items():   # the part of speech that translations use most comes first
    ds.sort(key=lambda d: -votes[f'{w}|{d[0]}'])
for w, (p, g) in EASY.items(): defs[w] = [(p, [g])]
for w in SKIP_EN: defs.pop(w, None)
for w in list(form):
    if w in defs and form[w] not in defs: form.pop(w)
log(len(defs), 'defined words')


def lemma(t):
    t = t.lower().replace('’', "'")
    if t in form and form[t] in defs and (t not in defs or t in ('left', 'felt', 'found') or form[t] != t): return form[t]
    if t in defs: return t
    c = [b for b in bases(t) if b in defs]
    return max(c, key=len) if c else None


def said(t):
    """The dictionary word behind a written word, with short forms such as "don't" taken apart."""
    return lemma(t) or lemma(re.sub("('s|n't|'m|'re|'ll|'ve|'d)$", '', t))


surf = collections.Counter(); tot = 0
for l in open(f'{SRC}/freq-en.txt', encoding='utf8'):
    w, _, c = l.rstrip('\n').rpartition(' ')
    if c.isdigit(): surf[w] += int(c); tot += int(c)

# ---- sentences and same-meaning pairs
en_ok = re.compile(r"^[A-Z][A-Za-z',\- ]*[.?!]$")
eng = {int(r[0]): r[2].replace('’', "'") for r in lines('sent-eng')}
eng = {k: v for k, v in eng.items() if en_ok.match(v) and 2 <= len(v.split()) <= 15 and ' - ' not in v and '--' not in v}
links = collections.Counter(); pair = collections.Counter()
for code in ('fra', 'deu', 'rus', 'spa', 'heb', 'cmn', 'lat', 'ell', 'hin'):
    group = collections.defaultdict(list)
    for a, b in lines(f'link-{code}'):
        b = int(b)
        if b in eng: links[b] += 1; group[a].append(b)
    for g in group.values():
        if 2 <= len(g) <= 12:
            g = sorted(set(g))
            for i in range(len(g)):
                for j in range(i + 1, len(g)): pair[g[i], g[j]] += 1
PRON = set('i you he she we they it me him her us them my your his our their not no never nobody nothing without this that these those here there today tomorrow yesterday now yes was were did'.split())
norm = lambda s: ' '.join(en_words(s))
same = collections.defaultdict(list)
for (a, b), n in pair.items():
    if n < 2: continue
    A, B = en_words(eng[a]), en_words(eng[b])
    if A == B or sorted(PRON & set(A)) != sorted(PRON & set(B)) or eng[a][-1] != eng[b][-1]: continue
    if set(re.findall('[A-Z][a-z]+', eng[a][1:])) != set(re.findall('[A-Z][a-z]+', eng[b][1:])): continue
    if bag(eng[a]) - {'not'} <= bag(eng[b]) or bag(eng[b]) - {'not'} <= bag(eng[a]): continue
    diff = len(set(A) ^ set(B))
    if diff < 2: continue
    same[a].append((n * min(diff, 6), b)); same[b].append((n * min(diff, 6), a))
log(len(eng), 'sentences;', len(same), 'with a partner that means the same')

count = collections.Counter(); S = []; seen = set()
for i in sorted(eng, key=lambda i: (-(i in same), -links[i])):
    s = eng[i]
    if links[i] < 2 or not fine(s): continue
    k = norm(s)
    if k in seen: continue
    seen.add(k)
    toks = [re.sub(r"^[\s'\"]+|[\s.,?!']+$", '', t) for t in s.split()]
    if not all(toks): continue
    ls = []; bad = 0
    for n, t in enumerate(toks):
        if t[0].isupper() and n and not re.match("I('|$)", t): ls.append(None); continue
        L = lemma(t) or lemma(re.sub("('s|n't|'m|'re|'ll|'ve|'d)$", '', t))
        if L is None:
            if n == 0 and t.lower() not in surf: bad += 1
            elif t.lower() not in ('a', 'an', 'the') and "'" not in t: bad += 1
        else: count[L] += 1
        ls.append(L)
    if bad: continue
    mate = sorted(same.get(i, []), reverse=True); mate = [eng[b] for _, b in mate if fine(eng[b])][:1]
    S.append(dict(t=s, en=mate, id=i, toks=toks, l=[x for x in ls if x], n=len(toks), links=links[i], tom=len(re.findall(r'\b(Tom|Mary|John|Sami|Layla|Ziri|Yanni)\b', s))))
    if len(S) >= 260000: break
log(len(S), 'usable sentences,', sum(1 for s in S if s['en']), 'with a partner')

TOPIC = {}
for name, ws in TOPICS.items():
    for w in ws.split(): TOPIC.setdefault(w, []).append(name)
sub = collections.Counter()
for w, c in surf.items():
    L = lemma(w)
    if L: sub[L] += c
total = sum(count.values())
have = set(json.load(open(EXISTING))['en'])
VIOLENT = set('kill gun weapon bomb rifle pistol bullet missile shoot hostage murder assassin torture'.split())
FUNCTION = set('the a an of to and is be am are was were that it i you he she we they me him her us them my your his its our their this these those'.split())
lex = []
for w, ds in defs.items():
    if w in have or w in VIOLENT or w in FUNCTION or len(w) < 2 or not fine(w): continue
    f = .5 * sub[w] / tot * 1e6 + .5 * count[w] / total * 1e6
    if f <= 0.02: continue
    f = f * 2.5 + 12 if w in CORE else f * 1.35 if w in TOPIC else f
    pos, gs = ds[0]
    lex.append([f, w, pos, gs])
lex.sort(key=lambda x: (-x[0], x[1]))
chosen = []; used_def = set()
for f, w, pos, gs in lex:
    g = next((g for g in gs if g not in used_def and fine(g)), None)
    if not g: continue
    used_def.add(g); chosen.append(dict(h=w, g=w, en=g, alt=[], pos=pos, f=f))
    if len(chosen) == UNITS * PER_UNIT: break
UNITS = len(chosen) // PER_UNIT
log(len(lex), 'candidates,', len(chosen), 'words chosen ->', UNITS, 'units')

from units import make_units
units = make_units(chosen, UNITS, TOPIC, PER_UNIT, SHARE)
pos = {}
for u, U in enumerate(units):
    for n, w in enumerate(U['words']): w['lesson'] = u * LESSONS + n // WPL; pos[w['h']] = w['lesson']
known = have | FUNCTION
by = collections.defaultdict(list)
for n, s in enumerate(S):
    s['ls'] = [pos[x] for x in s['l'] if x in pos]; s['unk'] = sum(1 for x in set(s['l']) if x not in pos and x not in known and sub[x] / tot * 1e6 < 60)
    for x in set(s['l']):
        if x in pos: by[x].append(n)
BEST = {'A1': (3, 6), 'A2': (4, 8), 'B1': (5, 11), 'B2': (7, 14)}


def cost(s, L, lv):
    lo, hi = BEST[lv]
    c = 3 * sum(1 for x in s['ls'] if x > L) + 3.5 * s['unk'] + 1.3 * max(0, lo - s['n']) + max(0, s['n'] - hi) + 2.2 * min(s['tom'], 2)
    return c - (2.5 if s['en'] else 0) - .3 * min(s['links'], 6) - .5 * min(3, sum(1 for x in s['ls'] if L - 25 <= x <= L))


used = set(); taken = set(); picked = []


def take(n, got):
    used.add(n); got.append(n); taken.update(norm(x) for x in [S[n]['t']] + S[n]['en'])


free = lambda n: n not in used and norm(S[n]['t']) not in taken and not any(norm(x) in taken for x in S[n]['en'])
for u, U in enumerate(units):
    for l in range(LESSONS):
        L = u * LESSONS + l; got = []
        for r in range(3):
            for w in U['words'][l * WPL:(l + 1) * WPL]:
                if len(got) >= SPL: break
                c = [n for n in by[w['h']][:1500] if free(n)][:400]
                if not c: continue
                b = min(c, key=lambda n: cost(S[n], L, U['level']))
                if cost(S[b], L, U['level']) > (8 if r == 0 else 5): continue
                take(b, got)
        picked.append(got)
buckets = collections.defaultdict(list); heap = []
for n, s in enumerate(S):
    if n not in used and s['unk'] == 0: buckets[max(s['ls'] or [0])].append(n)
for L, got in enumerate(picked):
    for n in buckets.get(L, ()): heapq.heappush(heap, (cost(S[n], L, units[L // LESSONS]['level']), n))
    while len(got) < SPL and heap:
        _, n = heapq.heappop(heap)
        if free(n): take(n, got)
place = {w['h']: n % WPL for U in units for n, w in enumerate(U['words'])}
for L, got in enumerate(picked):   # sentences that need the second four words of the lesson go into its second half
    got.sort(key=lambda n: (max([place[x] for x in S[n]['l'] if pos.get(x) == L] or [-1]), S[n]['n'])); got[:] = sorted(got[:8], key=lambda n: S[n]['n']) + sorted(got[8:], key=lambda n: S[n]['n'])
flat = [S[n] for g in picked for n in g]
log(len(flat), 'sentences placed;', sum(1 for s in flat if s['en']), 'with a partner; average', round(sum(s['n'] for s in flat) / len(flat), 1), 'words')
json.dump(dict(lang='en', defs={w: gs[0][1][0] for w, gs in defs.items()}, lemma={t: lemma(t) or lemma(re.sub("('s|n't|'m|'re|'ll|'ve|'d)$", '', t)) for s in flat for t in {x.lower() for x in s['toks']}},
          units=[dict(level=U['level'], topic=U['topic'], words=[[w['h'], None, w['en'], [], w['pos'], w['g'], round(w['f'], 1)] for w in U['words']],
          sentences=[[[S[n]['t'], S[n]['en'], S[n]['id'], S[n]['toks']] for n in picked[u * LESSONS + l]] for l in range(LESSONS)]) for u, U in enumerate(units)]), open(OUT, 'w', encoding='utf8'), ensure_ascii=False)
