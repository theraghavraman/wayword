"""Kaikki (Wiktionary) dump -> compact dictionary for one language.  python3 -I extract.py <lang> <source dir> <work dir>"""
import gzip, json, sys, os, re, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

lang, src, out = sys.argv[1:4]
POS = {'noun', 'verb', 'adj', 'adv', 'pron', 'num', 'prep', 'postp', 'conj', 'intj', 'det', 'particle', 'article', 'contraction', 'name', 'phrase', 'prep_phrase', 'classifier', 'suffix', 'prefix', 'character'}
DROP = {'table-tags', 'inflection-template', 'class', 'romanization', 'canonical', 'error-unrecognized-form', 'error-unknown-tag', 'multiword-construction', 'Cyrillic', 'Tajik', 'Hindi', 'Urdu', 'diminutive', 'augmentative',
        'alternative', 'adjective', 'relational', 'noun-from-verb', 'counterpart', 'passive-counterpart', 'abstract-noun', 'hypocorism', 'pejorative', 'Jawi', 'obsolete', 'archaic', 'Classical-Persian', 'Dari', 'triptote-only', 'error-misspelling', 'auxiliary'}
ART = {'masculine': 'm', 'feminine': 'f', 'neuter': 'n'}


def person(tags):
    t = set(tags); n = 'p' if 'plural' in t else 's'
    p = next((str(i) for i, x in enumerate(('first-person', 'second-person', 'third-person'), 1) if x in t), '')
    tense = 'c' if 'imperative' in t else 'q' if 'participle' in t or 'gerund' in t else 'u' if 'future' in t else 'd' if 'conditional' in t else 'a' if t & {'past', 'preterite', 'imperfect', 'aorist', 'perfect', 'historic'} else ''
    return p + (n if p or n == 'p' else '') + tense


entries, forms, ex, learned = [], collections.defaultdict(list), [], []
with gzip.open(f'{src}/dict-{LANGS[lang][0]}.jsonl.gz', 'rt', encoding='utf8') as f:
    for line in f:
        d = json.loads(line); pos = d.get('pos')
        if pos not in POS or not d.get('word'): continue
        w = d['word']; canon = w; rom = None; g = set(); plural_only = False; head = ' '.join(h.get('expansion', '') for h in d.get('head_templates', []))
        fl = []
        for x in d.get('forms', []):
            t = x.get('tags', []); fo = x.get('form') or ''
            if 'canonical' in t:
                canon = fo; g |= {ART[a] for a in t if a in ART}
            elif 'romanization' in t:
                if rom is None or lang == 'fa': rom = fo   # Persian gives the classical reading first, the Iranian one second
            elif 'auxiliary' in t: pass
            elif x.get('source') == 'conjugation' or not (set(t) & DROP) or 'error-unrecognized-form' in t and lang == 'he':
                fl.append((fo, x.get('roman'), t))
        m = re.search(r'•?\s*(?:\([^)]*\)\s*)?\b(m|f|n|c)\b(?: or (m|f|n))?( pl)?', head.split('(plural')[0][len(w):]) if pos in ('noun', 'name', 'num') else None
        if pos in ('noun', 'name') and m and not g:
            g = {x for x in m.groups()[:2] if x}; plural_only = bool(m.group(3))
        if re.search(r'\bpl\b|plural only', head.split('(plural')[0]): plural_only = True
        senses, of, country = [], [], False
        for k, s in enumerate(d.get('senses', [])):
            tg = set(s.get('tags', [])); g |= {ART[a] for a in tg if a in ART} if pos in ('noun', 'name') and not g else set()
            gl = s.get('glosses') or []
            links = s.get('form_of') or []
            if links and 'noun-from-verb' not in tg:
                for l in links: of.append((l['word'], person(tg)))
                continue
            if not gl: continue
            if s.get('alt_of') and not tg & BAD_TAGS - {'alt-of'}:
                for l in s['alt_of']: of.append((l['word'], ''))
                continue
            bad = bool(tg & BAD_TAGS) or bool(BAD_WORDS.search(' '.join(gl)))
            if pos == 'name' and re.search(r'\((a|the) (country|continent|capital|city|largest city|official language|month)|^(January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b', gl[0]): country = True
            ph = []
            for t in ([gl[0], gl[-1]] if len(gl) > 1 else gl):
                for p in phrases(t, pos):
                    if p not in ph: ph.append(p)
            senses.append([ph[:6], 2 if bad else 1 if tg & WEAK_TAGS or s.get('topics') else 0, re.sub(r'\s+', ' ', gl[0])[:70]])
            for e in s.get('examples', []):
                en = e.get('english') or e.get('translation')
                if e.get('text') and en and not bad and len(e['text']) < 110: ex.append((e['text'], en))
        inf = None
        if lang == 'he' and pos == 'verb':
            c = [fo for fo, ro, t in fl if NIKUD.sub('', fo).startswith('ל') and set(t) & {'infinitive', 'error-unrecognized-form'} and NIKUD.sub('', fo) != w and len(NIKUD.sub('', fo)) > 2]
            if c: inf = [NIKUD.sub('', c[0]), plene(c[0]), r_hebrew(c[0])]; inf[2] = inf[2] or next((r_hebrew(y) for y in c if r_hebrew(y)), None)
        grammar = any({'grammar', 'linguistics', 'phonetics', 'phonology'} & set(s.get('topics') or []) for s in d.get('senses', [])[:1])
        i = len(entries)
        if senses: entries.append([show(lang, w), pos, ''.join(sorted(g)) + ('P' if plural_only else ''), romanise(lang, rom) or (r_hebrew(canon) if lang == 'he' else None), senses[:9], int(country), inf, int(grammar), next((x['form'] for x in d.get('forms', []) if 'Urdu' in x.get('tags', [])), None) if lang == 'hi' else None])
        else: i = None
        if i is not None and lang == 'ur' and re.search(r'^(From|Borrowed from|Learned borrowing from) Sanskrit|Learned borrowing from Sanskrit', d.get('etymology_text') or ''): learned.append(i)   # mostly formal Hindi, not everyday Urdu
        me = i if i is not None else None
        if i is not None: forms[key(lang, w)].append((i, '', None))
        for base, tag in of: forms[key(lang, w)].append((key(lang, base.split('#')[0]) + '\t' + pos, tag, romanise(lang, rom)))
        alt = [key(lang, l['word'].split('#')[0]) + '\t' + pos for s in d.get('senses', []) for l in s.get('alt_of', [])][:1] if i is None else None
        if i is not None or alt:
            for fo, ro, t in fl:
                fo = re.sub(r'\s*\(.*', '', fo)
                for one in re.split(r'[،,]\s*', fo):
                    k = key(lang, one)
                    if not k or k == '-' or len(k) > 40 or (' ' in k and lang not in ('fa', 'hi', 'ur')): continue
                    r = romanise(lang, ro, t) if ro else (r_hebrew(one) if lang == 'he' else None)
                    if ' ' not in k:
                        for kk in {k, plene(one) if lang == 'he' and r else k}: forms[kk].append((i if i is not None else alt[0], person(t), r))
json.dump({'entries': entries, 'forms': forms, 'examples': ex, 'learned': learned}, open(f'{out}/{lang}-dict.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(lang, len(learned), 'learned words', len(entries), 'entries', len(forms), 'forms', len(ex), 'examples')
