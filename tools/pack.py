"""Packs the generated courses into the files the app loads: js/data/<lang>.js, and credits/<lang>.txt with the sentence numbers.
python3 -I pack.py <folder with <lang>.json> <project folder> [lang ...]"""
import collections, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import LANGS, NFC
from topics import TOPICS
TOPICS = {k: set(v.split()) for k, v in TOPICS.items()}
SRC, PROJ = sys.argv[1:3]
NAMES = dict(es='Spanish', fr='French', de='German', hi='Hindi', ur='Urdu', fa='Farsi', ar='Arabic', he='Hebrew', zh='Mandarin', ru='Russian', el='Greek', la='Latin', en='English')
ROMAN = {'hi', 'ur', 'fa', 'ar', 'he', 'zh'}
EDGE = re.compile(r'^[\s¿¡"“(—–]+|[\s.,?!।:;"”)،؛؟۔。，？！—–]+$')   # the same edges as strip() in js/course.js
COURSES = {l: json.load(open(f'{SRC}/{l}.json', encoding='utf8')) for l in LANGS}
rows = lambda d: (s for u in d['units'] for l in u['sentences'] for s in l)

# English words that are normally written with a capital: names, days, languages.
low, cap = collections.Counter(), collections.Counter()
for d in COURSES.values():
    for text, en, *_ in rows(d):
        for x in en + ([text] if d['lang'] == 'en' else []):
            for n, t in enumerate(x.split()):
                t = EDGE.sub('', t)
                if t and n: (cap if t[0].isupper() else low)[t.lower()] += 1
proper = lambda t: t[0].isupper() and (cap[t.lower()] > low[t.lower()] or t == 'I' or t.startswith("I'"))


def same(s):   # what norm() in js/engine.js treats as the same English answer
    s = re.sub(r"[.,?!;:\"-]", ' ', s.lower().replace('’', "'"))
    for a, b in ((r"\bcan't\b", 'can not'), (r"n't\b", ' not'), (r"\bi'm\b", 'i am'), (r"\b(\w+)'re\b", r'\1 are'), (r"\b(\w+)'d\b", r'\1 would'), (r"\b(it|that|he|she|what|where|here|how|there|name)'s\b", r'\1 is'), (r"\b(\w+)'ve\b", r'\1 have')): s = re.sub(a, b, s)
    return ' '.join(s.split())


def joined(text, toks):   # Chinese: a space marks where one word ends
    out, p = '', 0
    for t in toks:
        q = text.index(t, p); gap = text[p:q].replace(' ', '')
        out += gap + (' ' if out and not gap else '') if not (gap and out) else gap + ' '
        out += t; p = q + len(t)
    return out + text[p:].strip()


def titles(units):
    """A unit is called after its topic; a repeated topic, or none, adds sample words."""
    seen = set(); used = set(); out = []
    for u in units:
        t = u['topic']; good = [w[5] for w in u['words'] if w[4] in ('noun', 'verb', 'adj') and (w[4] == 'noun' or t) and re.fullmatch("[a-z]{3,12}", w[5]) and w[5] not in used and (not t or w[5] in TOPICS[t])]
        good = list(dict.fromkeys(good + [w[5] for w in u['words'] if w[4] == 'noun' and w[5] not in used] + [w[5] for w in u['words']]))
        pick = lambda n: [used.add(w) or w for w in good[:n]]
        name = t if t and t not in seen else f"{t}: {', '.join(pick(2))}" if t else ', '.join(pick(3)).capitalize()
        seen.add(t); out.append(name)
    assert len(set(out)) == len(out), [k for k, n in collections.Counter(out).items() if n > 1]
    return out


PLAIN = dict(r.split('=') for r in '''can't=cannot|won't=will not|don't=do not|tom=a name|tom's=belonging to Tom|mary=a name|john=a name|o'clock=used after a number to tell the hour|tv=television|french=from France; the language of France|france=a country in Europe|german=from Germany; the language of Germany|germany=a country in Europe|japanese=from Japan; the language of Japan|japan=a country in Asia|china=a large country in Asia|chinese=from China; the language of China|english=from England; the language of England|england=a part of Great Britain|london=the capital of England|boston=a city in the United States|paris=the capital of France|tokyo=the capital of Japan|spanish=from Spain; the language of Spain|italian=from Italy; the language of Italy|italy=a country in Europe|russian=from Russia; the language of Russia|russia=the largest country in the world|america=the United States, or the continent|american=from America|australia=a country and continent|europe=the continent west of Asia|africa=the continent south of Europe|asia=the largest continent|india=a large country in Asia|canada=the country north of the United States|christmas=a holiday on 25 December|easter=a Christian holiday in spring|god=the maker of the world in many religions|ok=all right|internet=the network that joins computers|mr=used before a man's name|mrs=used before a married woman's name|ms=used before a woman's name|dr=doctor'''.split('|'))


def english_hints(d):
    out = dict(PLAIN)
    for text, en, sid, toks in rows(d):
        for t in toks:
            t = t.lower(); base = d['lemma'].get(t)
            if t not in PLAIN and base and base in d['defs']: out[t] = d['defs'][base] + (f' ({base})' if base != t else '')
    return out


total = collections.Counter()
for lang in sys.argv[3:] or LANGS:
    d = COURSES[lang]; units = d['units']; hints = d.get('hints') or {}; out = []; first_t, first_e, ids = set(), set(), []
    bad = lambda s: re.search(r'[|~\n#=]|  ', s)
    for u, name in zip(units, titles(units)):
        out.append(f"#{u['level']}|{name}")
        assert len(u['words']) == 40 and sum(map(len, u['sentences'])) == 80, (lang, name)
        for h, rom, en, alt, *_ in u['words']:
            assert not bad(h + en + ''.join(alt)), (lang, h, en, alt)
            out.append('|'.join([h, (rom or '') if lang in ROMAN else '', en, '~'.join(a for a in alt if a not in en.split(', '))]).rstrip('|'))
        for l in u['sentences']:
            for text, en, sid, toks in l:
                keep = []
                for x in en:
                    if same(x) not in map(same, keep): keep.append(x)
                t = joined(text, toks) if lang == 'zh' else NFC(re.sub(r'\s+([?!])', r'\1', text)) if lang != 'fr' else NFC(text).replace('\u202f', ' ').replace('\u00a0', ' ')
                assert not bad(t.replace('  ', ' ')) and not any(map(bad, keep)), (lang, text, en)
                out.append('|'.join([t, '~'.join(keep)]).rstrip('|')); ids.append(sid)
                if toks and toks[0][:1].isupper(): first_t.add(toks[0])
                for x in keep + ([text] if lang == 'en' else []):
                    w = EDGE.sub('', x.split()[0]); w and proper(w) and first_e.add(w)
    if lang == 'en': first_t, first_e = first_e, first_e
    elif lang == 'de':   # nouns and names keep their capital
        lows = {t for x in rows(d) for t in x[3][1:] if t[:1].islower()} | {k for k in hints if k[:1].islower()}
        caps = {t for x in rows(d) for t in x[3][1:] if t[:1].isupper()}
        first_t = {t for t in first_t if t in hints and (t in caps or t.lower() not in lows) and not (t.lower() in lows and t in ('Sie', 'Ihr', 'Ihre', 'Ihnen'))}
    else: first_t = {t for t in first_t if t in hints and (hints[t][1] or '').endswith('a name)') or t in hints and hints[t][1] == 'a name' or t in hints and t.lower() not in hints}
    if lang == 'en': hints = {k: [None, v] for k, v in english_hints(d).items()}
    H = []
    for k, (rom, m) in hints.items():
        k, m = NFC(k), re.sub(r'\s+', ' ', m or '').replace('=', '')
        if not m or bad(k): continue
        H.append(f'{k}={rom or ""}={m}' if lang in ROMAN else f'{k}={m}')
    text = '\n'.join([f'{len(units)}', ' '.join(sorted(first_t)), ' '.join(sorted(first_e)), *out, *H])
    os.makedirs(f'{PROJ}/js/data', exist_ok=True); os.makedirs(f'{PROJ}/credits', exist_ok=True)
    with open(f'{PROJ}/js/data/{lang}.js', 'w', encoding='utf8') as f:
        f.write(f'// {NAMES[lang]} words, sentences and hints, made by tools/pack.py. Free to share under CC BY-SA 4.0; sources and authors: credits/README.md\nexport default {json.dumps(text, ensure_ascii=False)};\n')
    with open(f'{PROJ}/credits/{lang}.txt', 'w') as f: f.write(' '.join(map(str, ids)) + '\n')
    total['units'] += len(units); total['words'] += 40 * len(units); total['sentences'] += len(ids)
    print(lang, len(units), 'units', 40 * len(units), 'words', len(ids), 'sentences', len(H), 'hints', round(os.path.getsize(f'{PROJ}/js/data/{lang}.js') / 1e6, 2), 'MB', collections.Counter(u['level'] for u in units))
print(dict(total))
