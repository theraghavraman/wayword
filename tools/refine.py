"""Cleans and re-levels the packed courses in js/data/. Run it after pack.py. Safe to run again: it starts from what is there.
python3 -I tools/refine.py <project folder> <folder with WordNet's index.* and data.* files> [--report folder] [lang ...]
Needs: pip install wordfreq jieba; WordNet comes with the npm package wordnet-db.

What it does, in order:
 1. removes sentences that do not belong in a course: commands to a voice assistant, sexual or violent lines, insults,
    fragments, and pairs whose two sides do not say the same thing;
 2. removes extra meanings that neither the sentences nor WordNet support ("queso: the foot");
 3. swaps everyday words that sat in B1 and B2 with rare words that sat in A1 and A2 (the moves are written to the file,
    so that saved progress follows them);
 4. gives every sentence a difficulty (length, how rare its words are, clauses and tenses) and deals the sentences out again,
    so that they get harder from unit to unit while still showing the words of their own lesson."""
import collections, json, math, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from wordfreq import zipf_frequency
from refine_lists import CORE, HAND, IRREGULAR, LATER, REMOVE, REPLACE, UNSAFE, UNSAFE_OWN, ASSISTANT, MEANINGS, PLACES, RARE, STOP

LANGS = 'es fr de hi ur fa ar he zh ru el la en'.split()
LEVELS = ['A1', 'A2', 'B1', 'B2']
WORDS, LESSONS, PER = 40, 10, 8          # words in a unit, lessons in a unit, sentences a lesson plays
MOST = 12                                # a lesson may own more sentences than it plays; repeats then bring new ones
EDGE = re.compile(r'^[\s¿¡"“«(（—–…·]+|[\s.,?!।:;"”»)）،؛؟۔。，？！、：；…—–·]+$')   # strip() in js/course.js
ARTICLE = {'es': r'^(el|la|los|las)\s+', 'fr': r"^(le\s+|la\s+|les\s+|l['’])", 'de': r'^(der|die|das)\s+', 'el': r'^(ο|η|το|οι|τα)\s+'}
strip = lambda t: EDGE.sub('', t)
toks = lambda s: [t for t in (strip(x) for x in re.sub(r'\s+([?!])', r'\1', s).split()) if t]


# ---------------------------------------------------------------- WordNet: which English words can mean the same
class Net:
    def __init__(self, path):
        self.sets = collections.defaultdict(set); self.near = collections.defaultdict(set)
        for p in ('noun', 'verb', 'adj', 'adv'):
            for line in open(f'{path}/data.{p}', encoding='latin1'):
                if line[0] == ' ': continue
                f = line.split(' | ')[0].split(); n = int(f[3], 16); key = (p, f[0])
                for i in range(n): self.sets[re.sub(r'\(.*', '', f[4 + 2 * i]).lower().replace('_', ' ')].add(key)
                at = 4 + 2 * n; k = int(f[at]); at += 1
                for i in range(k):
                    if f[at] in ('@', '~', '&', '^', '$'): self.near[key].add(({'n': 'noun', 'v': 'verb', 'a': 'adj', 's': 'adj', 'r': 'adv'}[f[at + 2]], f[at + 1]))
                    at += 4
    def known(self, w): return w in self.sets
    def alike(self, a, b):
        A, B = self.sets.get(a, ()), self.sets.get(b, ())
        return any(x in B for x in A) or any(y in B for x in A for y in self.near[x])


def stem(w):
    w = IRREGULAR.get(w, w)
    for e, r in (("'s", ''), ('ies', 'y'), ('ied', 'y'), ('sses', 'ss'), ('ing', ''), ('ed', ''), ('es', ''), ('ly', ''), ('er', ''), ('est', ''), ('s', ''), ('e', '')):
        if w.endswith(e) and len(w) - len(e) >= 3 and not w.endswith('ss'): w = w[:-len(e)] + r; break
    return w[:-1] if len(w) > 3 and w[-1] == w[-2] else w.rstrip('e') if len(w) > 3 else w
content = lambda s: [w for w in re.findall(r"[a-z]+(?:'[a-z]+)?", s.lower().replace('’', "'")) if w not in STOP]
stems = lambda s: {stem(w) for w in content(s)}
gloss = lambda s: re.sub(r'^(to|the|an?|i am|i)\s+(?=.)', '', s.strip(), flags=re.I)


# ---------------------------------------------------------------- the file format
def read(proj, lang):
    raw = open(f'{proj}/js/data/{lang}.js', encoding='utf8').read(); at = raw.index('export default ')
    L = json.loads(raw[at + 15:].rstrip().rstrip(';')).split('\n'); ids = [int(x) for x in open(f'{proj}/credits/{lang}.txt').read().split()]
    d = dict(head=raw[:at], caps=L[1], capsen=L[2], units=[], moved='', hints=[]); p = 3; n = 0
    for _ in range(int(L[0])):
        h = L[p][1:].split('|'); p += 1; sizes = [int(x) for x in h[2].split(',')] if len(h) > 2 else [PER] * LESSONS
        words = [(x.split('|') + ['', '', ''])[:4] for x in L[p:p + WORDS]]; p += WORDS
        sents = []
        for l, k in enumerate(sizes):
            for x in L[p:p + k]: t, _, e = x.partition('|'); sents.append(dict(t=t, en=e.split('~') if e else [], id=ids[n], at=len(d['units']) * LESSONS + l)); n += 1
            p += k
        d['units'].append(dict(level=h[0], title=h[1], words=[dict(t=a, r=b, en=c, alt=e.split('~') if e else []) for a, b, c, e in words])); d.setdefault('sents', []).extend(sents)
    if p < len(L) and L[p].startswith('@'): d['moved'] = L[p][1:]; p += 1
    d['hints'] = L[p:]
    return d


def write(proj, lang, d, lessons):
    out = [str(len(d['units'])), d['caps'], d['capsen']]; ids = []
    for u, U in enumerate(d['units']):
        mine = lessons[u * LESSONS:(u + 1) * LESSONS]
        out.append(f"#{U['level']}|{U['title']}|{','.join(str(len(x)) for x in mine)}")
        out += ['|'.join([w['t'], w['r'], w['en'], '~'.join(w['alt'])]).rstrip('|') for w in U['words']]
        for g in mine:
            for s in g: out.append('|'.join([s['t'], '~'.join(s['en'])]).rstrip('|')); ids.append(s['id'])
    if d['moved']: out.append('@' + d['moved'])
    out += d['hints']
    head = d['head'].replace('made by tools/pack.py.', 'made by tools/pack.py and tools/refine.py.') if 'refine' not in d['head'] else d['head']
    open(f'{proj}/js/data/{lang}.js', 'w', encoding='utf8').write(head + 'export default ' + json.dumps('\n'.join(out), ensure_ascii=False) + ';\n')
    open(f'{proj}/credits/{lang}.txt', 'w').write(' '.join(map(str, ids)) + '\n')


# ---------------------------------------------------------------- 1. which sentences stay
FULL = re.compile(r"^(i|i'm|i've|i'll|i'd|you|you're|he|he's|she|she's|it|it's|its|we|we're|they|they're|this|that|that's|these|those|there|there's|my|your|his|her|our|their|the|a|an|today|tomorrow|yesterday|what|what's|where|where's|when|when's|who|who's|why|how|how's|which|whose|is|are|am|was|were|do|does|did|can|could|will|would|should|may|have|has|let's|shall)\b", re.I)


TALK = re.compile(r'\b(weather|rain\w*|sunn?y?|umbrella|temperature|wind\w*|snow\w*|hot|cold|warm|forecast|humid|cloud\w*|storm\w*|climate)\b|\b(songs?|music|radio)\b|\b(day (is|of)|date|time is it|current time)\b', re.I)


def judge(s, lang, massive, score):
    en = s['en'][0] if s['en'] else ''; both = ' '.join(s['en']) if lang != 'en' else s['t'] + ' ' + en
    if s['t'] in REMOVE.get(lang, ()) or any(e in REMOVE['any'] for e in s['en']): return 'by hand'
    if UNSAFE.search(both) or lang in UNSAFE_OWN and UNSAFE_OWN[lang].search(s['t'].replace(' ', '') if lang == 'zh' else s['t']): return 'unsafe'
    if massive:
        if not FULL.match(en) or len(en.split()) < 3: return 'command'
        if ASSISTANT.search(en): return 'command'
        ask = re.match(r'(is|are|was|were|do|does|did|can|could|will|would|should|shall|have|has|what|where|when|who|why|how|which|whose)\b', en, re.I)
        if PLACES.search(en) or re.match(r'Its |The .*[.?]$|How to ', en) and 'is' not in en.split() or bool(ask) != en.endswith('?'): return 'command'
        if re.search(r'\b(is|was) (\w+)\?$', en) and re.match(r'What is \w+\?$', en): return 'command'
        if score < (.34 if len(en.split()) < 7 else .5): return 'mismatch'      # those were adapted to each country, so the two sides often differ
    return None


class Course:
    def __init__(self, lang, d, net):
        self.lang, self.d, self.net = lang, d, net
        self.hint = {}
        for h in d['hints']:
            p = h.split('=')
            self.hint[p[0]] = p[-1]
        self.index()

    def bare(self, t): return re.sub(ARTICLE[self.lang], '', t, flags=re.I) if self.lang in ARTICLE else t

    def index(self):
        self.where = {}; self.multi = {}
        for u, U in enumerate(self.d['units']):
            for i, w in enumerate(U['words']):
                b = self.bare(w['t']).lower(); (self.multi if ' ' in b else self.where).setdefault(b, (u * LESSONS + i // 4, u, i))

    def look(self, t): return self.hint.get(t) or self.hint.get(t.lower())

    def uses(self, s):
        """(token, place of the taught word or None) for every token, and for taught expressions of several words"""
        out = []
        for t in toks(s['t']):
            k = t.lower(); at = self.where.get(k)
            if not at:
                m = re.search(r'\(([^()]+)\)$', self.look(t) or '')
                if m and m[1] != 'a name': at = self.where.get(m[1].lower())
            out.append((t, at))
        flat = f" {' '.join(toks(s['t'])).lower()} "
        if self.multi:
            w = flat.split()
            for n in (2, 3, 4):
                for i in range(len(w) - n + 1):
                    k = ' '.join(w[i:i + n])
                    if k in self.multi: out.append((k, self.multi[k]))
        return out

    def align(self, s, uses):
        """How much of the sentence can be found again in its translation, 0 to 1."""
        en = stems(' '.join(s['en'])); n = hit = 0; raw = ' ' + ' '.join(s['en']).lower() + ' '
        for t, at in uses:
            h = self.look(t) or ''
            if 'a name' in h or re.search(r'\d', t): continue
            m = re.sub(r'\([^()]*\)', '', h); W = [m]
            if at: w = self.d['units'][at[1]]['words'][at[2]]; W += [w['en'], *w['alt']]
            g = set().union(*map(stems, W))
            if not g: continue
            n += 1; hit += bool(g & en) or any(self.net.alike(a, b) for a in set(sum((content(x) for x in W), [])) for b in content(raw))
        return hit / n if n else 1


SYNTAX = re.compile(r"\b(because|although|though|unless|until|while|whether|which|whose|whom|who|if|when|since|before|after|would|could|should|might|had|been|were|having|being|than|however|therefore|despite|instead|rather|supposed|by the time|as soon as|used to|ought)\b", re.I)


def difficulty(c, s, uses):
    lang = c.lang; T = [t for t, _ in uses if ' ' not in t]; n = len(T)
    z = []
    for t in T:
        if 'a name' in (c.look(t) or '') or re.search(r'\d', t): continue
        if lang == 'la': p = c.where.get(t.lower()) or next((a for x, a in uses if x == t and a), None); z.append(5.5 - 3 * (p[0] / (len(c.d['units']) * LESSONS)) if p else 4.2)
        else: z.append(zipf_frequency(t, lang))
    z.sort(); rare = sum(max(0, 5.6 - x) for x in z[:2]) / max(1, min(2, len(z)))
    en = s['t'] if lang == 'en' else s['en'][0]
    return (0 if lang == 'en' or s['score'] >= .34 else 1.5) + 1.0 * min(n, 16) + 1.5 * rare + 1.6 * min(3, len(SYNTAX.findall(en))) + .8 * min(2, len(re.findall(r'[,;،，、]', s['t'])))


# ---------------------------------------------------------------- 2. meanings
def meanings(c, S, note):
    ev = collections.defaultdict(collections.Counter); n = collections.Counter()
    for s in S:
        en = stems(' '.join(s['en']))
        for at in {a[1:] for _, a in s['uses'] if a}: n[at] += 1; ev[at].update(en)
    fix = MEANINGS.get(c.lang, {}); cut = 0
    for u, U in enumerate(c.d['units']):
        for i, w in enumerate(U['words']):
            if w['t'] in REPLACE.get(c.lang, {}): note('meaning', f"{w['t']} -> {REPLACE[c.lang][w['t']]}"); w['t'], w['r'], w['en'] = REPLACE[c.lang][w['t']].split('|'); w['alt'] = []; continue
            if w['t'] in fix: note('meaning', f"{w['t']}: {w['en']} -> {fix[w['t']]}"); w['en'], *w['alt'] = fix[w['t']].split('~'); continue
            if c.lang == 'en': continue
            main = [gloss(x) for x in w['en'].split(', ')]; E = ev[(u, i)]; keep = []
            for a in w['alt']:
                g = gloss(a); words = content(g)
                seen = words and all(E[stem(x)] for x in words) and max(E[stem(x)] for x in words) >= max(1, .04 * n[(u, i)])
                if g in main or seen or any(c.net.alike(g, m) for m in main): keep.append(a)
                else: cut += 1; note('extra', f"{w['t']} = {w['en']} | {a}")
            w['alt'] = keep
            if n[(u, i)] >= 3 and content(w['en']) and not any(E[stem(x)] for m in main for x in content(m)):   # the shown meaning never fits: use one that does
                can = [(min(E[stem(x)] for x in content(a)), a) for a in w['alt'] if content(a)]
                if can and max(can)[0] >= max(2, .25 * n[(u, i)]):
                    a = max(can)[1]; pre = re.match(r'(to|the|I) (?=.)', w['en']); a = a if not pre or a.startswith(pre[0]) else pre[0] + a
                    note('better', f"{U['level']} {w['t']}: {w['en']} -> {a}"); w['alt'] = [x for x in w['alt'] if x != a]; w['en'] = a; main = [gloss(a)]
            if n[(u, i)] >= 3 and not any(E[stem(x)] for m in main for x in content(m)) and content(w['en']): note('doubt', f"{U['level']} {w['t']} = {w['en']} ; seen {n[(u, i)]}: {[x for x, _ in E.most_common(4)]}")
            if any(len(m.split()) > 2 or not (c.net.known(m) or all(c.net.known(x) or x in STOP for x in m.lower().split())) for m in main): note('odd', f"{U['level']} {w['t']} = {w['en']}")
    return cut


# ---------------------------------------------------------------- 3. everyday words come first
def swap(c, note):
    d = c.d; U = d['units']; best = {}; early = []; used = collections.Counter(a[1:] for x in c.sents for _, a in x['uses'] if a); go = set(LATER.get(c.lang, ()))
    main = lambda w: gloss(w['en'].split(', ')[0]) if c.lang != 'en' else w['t']
    have = {p for x in U if x['level'][0] == 'A' for w in x['words'] for p in ([w['t']] if c.lang == 'en' else map(gloss, w['en'].split(', ')))} | HAND
    for u, x in enumerate(U):
        title = stems(x['title'])
        for i, w in enumerate(x['words']):
            g = main(w); z = 5 - 3 * u / len(U) if c.lang == 'la' else zipf_frequency(c.bare(w['t']), c.lang)
            if x['level'][0] == 'B' and g in CORE and g not in have and w['t'] not in RARE and z >= 3.2 and best.get(g, (0,))[0] < z: best[g] = (z, u, i)
            if x['level'][0] == 'A' and w['t'] in go: early.append((-9, u, i))
            elif x['level'][0] == 'A' and g not in CORE and not w['en'].startswith('to ') and not (c.lang in ('el', 'la') and w['en'].startswith('I ')) and not (stems(w['en']) & title): early.append((z + .15 * min(used[(u, i)], 12), u, i))
    late = [(-z, u, i) for z, u, i in best.values()]; out = sum(1 for x in early if x[0] == -9)
    if len(late) < out:   # not enough everyday words to take their places: the most used words of B1 do
        more = sorted((-used[(u, i)], u, i) for u, x in enumerate(U) if x['level'] == 'B1' for i, w in enumerate(x['words']) if (u, i) not in {y[1:] for y in late})
        late += [(9 + k, u, i) for k, (_, u, i) in enumerate(more[:out - len(late)])]
    late.sort(); early.sort(); early = [x for x in early if x[0] < 4.6]; moves = dict(x.split('>') for x in d['moved'].split()) if d['moved'] else {}
    back = {v: k for k, v in moves.items()}
    n = 0
    for (z, u, i), (y, v, j) in zip(late, early):
        a, b = U[u]['words'][i], U[v]['words'][j]
        U[u]['words'][i], U[v]['words'][j] = b, a; n += 1; note('moved', f"{U[u]['level']}->{U[v]['level']} {a['t']} = {a['en']}   for {b['t']} = {b['en']}")
        A, B = f'w{u + 6}-{i}', f'w{v + 6}-{j}'; oa, ob = back.get(A, A), back.get(B, B)
        moves[oa], moves[ob] = B, A; back[B], back[A] = oa, ob
    d['moved'] = ' '.join(f'{k}>{v}' for k, v in moves.items() if k != v); c.index()
    return n


# ---------------------------------------------------------------- 4. deal the sentences out again
def deal(c, S):
    N = len(c.d['units']) * LESSONS; per = min(PER, max(2, math.floor(.98 * len(S) / N)))
    D = np.array([s['D'] for s in S]); q = np.sort(D)
    late = np.array([max([a[0] for _, a in s['uses'] if a] or [0]) for s in S])
    free = np.ones(len(S), bool); by = collections.defaultdict(list)
    for n, s in enumerate(S):
        for a in {a for _, a in s['uses'] if a}: by[a].append(n)
    level = [LEVELS.index(U['level']) for U in c.d['units']]; edge = [level.count(k) * LESSONS for k in range(4)]; start = [sum(edge[:k]) for k in range(4)]
    # the middle of the difficulty wanted at each point: it rises through a level and from one level to the next
    band = [(.04, .22), (.22, .42), (.42, .62), (.62, .9)]
    def want(L):
        k = level[L // LESSONS]; lo, hi = band[k]; return q[int((lo + (hi - lo) * (L - start[k]) / max(1, edge[k])) * (len(q) - 1))]
    out = []; seen_en = collections.Counter()
    pen = np.array([1.2 * min(2, len(re.findall(r'\b(Tom|Mary|John|Sami|Layla|Ziri|Yanni|Mennad)\b', (s['en'] or [''])[0]))) + (2.5 if s['score'] < .34 else 0) for s in S])
    for L in range(N):
        W = want(L); got = []; cost = np.abs(D - W) + pen + 2.0 * np.maximum(0, D - W - 3)
        for r in range(2):
            for w in range(4):
                if len(got) >= per: break
                can = [n for n in by[(L, L // LESSONS, (L % LESSONS) * 4 + w)] if free[n]]
                if not can: continue
                b = min(can, key=lambda n: cost[n] + 1.5 * (late[n] > L) + 4 * seen_en[(S[n]['en'] or [n])[0]])
                if cost[b] + 1.5 * (late[b] > L) > (9 if r == 0 else 5): continue
                free[b] = False; got.append(b); seen_en[(S[b]['en'] or [b])[0]] += 1
        out.append(got)
    for L, got in enumerate(out):
        W = want(L); x = np.where(free & (late <= L), np.abs(D - W) + pen + np.where(D < W, .6, 1.4) * np.abs(D - W), 1e9)
        for n in np.argsort(x)[:per * 3]:
            if len(got) >= per or x[n] >= 1e9: break
            e = (S[n]['en'] or [n])[0]
            if seen_en[e]: continue
            free[n] = False; got.append(int(n)); seen_en[e] += 1
    for L, got in enumerate(out):   # nothing simple enough is left: take the sentences with the earliest words
        if len(got) < 2:
            for n in np.argsort(np.where(free, late, 10 ** 9))[:2 - len(got)]:
                if free[n]: free[n] = False; got.append(int(n))
    for got in out: got.sort(key=lambda n: D[n])
    # what is left becomes spare sentences, which come after the others and are used for repeats and reviews
    for n in np.argsort(-late):
        if not free[n]: continue
        own = [a[0] for _, a in S[n]['uses'] if a and a[0] >= late[n]]
        spots = [L for L in range(int(late[n]), N) if len(out[L]) < MOST and abs(D[n] - want(L)) < 2.5][:1] or [L for L in own if len(out[L]) < MOST]
        if spots: out[spots[0]].append(int(n)); free[n] = False
    return [[S[n] for n in g] for g in out], int(free.sum()), per


def main():
    a = [x for x in sys.argv[1:] if x != '--dry']; rep = None
    if '--report' in a: k = a.index('--report'); rep = a[k + 1]; del a[k:k + 2]
    proj, net = a[0], Net(a[1]); total = collections.Counter()
    for lang in a[2:] or LANGS:
        d = read(proj, lang); c = Course(lang, d, net); R = collections.defaultdict(list); note = lambda k, x: R[k].append(x); keep = []; why = collections.Counter(); talk = collections.Counter()
        for s in d['sents']:
            s['uses'] = c.uses(s); s['score'] = 1 if lang == 'en' else c.align(s, s['uses'])
            w = judge(s, lang, s['id'] < 0, s['score'])
            if not w and s['id'] < 0 and lang != 'en':   # the phrase set asks about weather, songs and dates again and again
                k = TALK.search(s['en'][0]); k = k and ('weather' if k[1] else 'song' if k[2] else 'date')
                key = frozenset(stems(s['en'][0])); talk[k] += 1; talk[key] += 1
                if k and talk[k] > 45 or key and talk[key] > 1: w = 'repetitive'
            if w: why[w] += 1; note(w, f"{d['units'][s['at'] // LESSONS]['level']} {s['score']:.2f} {s['t']} | {'~'.join(s['en'])}")
            else:
                keep.append(s)
                if s['id'] < 0: note('kept', f"{s['score']:.2f} {s['t']} | {'~'.join(s['en'])}")
        c.sents = keep; cut = meanings(c, keep, note); moved = swap(c, note)
        for s in keep: s['uses'] = c.uses(s); s['D'] = difficulty(c, s, s['uses'])
        lessons, lost, per = deal(c, keep)
        lv = collections.defaultdict(list)
        for L, g in enumerate(lessons):
            for s in g[:per]: lv[d['units'][L // LESSONS]['level']].append((s['D'], len(toks(s['t']))))
        n = sum(map(len, lessons)); total.update(kept=n, was=len(d['sents'])); total.update(why)
        print(lang, f"{len(d['sents'])} -> {n} sentences, {per} a lesson, fewest {min(map(len, lessons))};", dict(why), f'left over {lost}; {cut} meanings cut, {moved} words moved;', 'difficulty', {k: round(sum(x[0] for x in v) / len(v), 1) for k, v in lv.items()}, 'words', {k: round(sum(x[1] for x in v) / len(v), 1) for k, v in lv.items()}, flush=True)
        if rep:
            os.makedirs(rep, exist_ok=True)
            for k, v in R.items(): open(f'{rep}/{lang}-{k.replace(" ", "")}.txt', 'w', encoding='utf8').write('\n'.join(v) + '\n')
        if '--dry' not in sys.argv: write(proj, lang, d, lessons)
    print(dict(total))


if __name__ == '__main__': main()
