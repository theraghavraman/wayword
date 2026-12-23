"""Chinese: dictionary extraction (simplified characters, pinyin) and word segmentation.
python3 -I chinese.py <source dir> <work dir>"""
import collections, gzip, json, math, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
HAN = re.compile('^[\u3400-\u9fff]+$')


def pinyin(d):
    for s in d.get('sounds', []):
        t = set(s.get('tags', []))
        if s.get('zh_pron') and {'Mandarin', 'Pinyin'} <= t and not t & {'dialectal', 'Taiwan', 'Sichuanese', 'Chengdu', 'variant'}:
            p = re.sub(r'\s*\(.*', '', s['zh_pron']).split(',')[0].split('/')[0].strip()
            if re.fullmatch(r"[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüńňǹḿ' \-]+", p): return p.replace('  ', ' ')
    return None


def main(src, work):
    entries, forms, ex, t2s = [], collections.defaultdict(list), [], {}
    keep = {'noun', 'verb', 'adj', 'adv', 'pron', 'num', 'prep', 'conj', 'intj', 'det', 'particle', 'classifier', 'name', 'phrase', 'postp', 'character'}
    CN = collections.Counter()   # how often each character is written in modern simplified text
    for l in open(f'{src}/freq-zh_cn.txt', encoding='utf8'):
        w, _, n = l.rstrip('\n').rpartition(' ')
        for ch in w: CN[ch] += int(n)
    trad = lambda a, b: a != b and CN[a] < .7 * CN[b]
    for line in gzip.open(f'{src}/dict-Chinese.jsonl.gz', 'rt', encoding='utf8'):
        d = json.loads(line); w = d.get('word'); pos = d.get('pos')
        if not w or pos not in keep or not HAN.match(w) or len(w) > 6: continue
        simp = next((x['form'] for x in d.get('forms', []) if x.get('tags', []) == ['Simplified-Chinese'] and HAN.match(x.get('form', '')) and len(x['form']) == len(w)), w)
        if simp != w:
            simp = ''.join(b if trad(a, b) else a for a, b in zip(w, simp))
            for a, b in zip(w, simp):
                if a != b: t2s.setdefault(a, collections.Counter())[b] += 1
        p = pinyin(d)
        if not p: continue
        senses = []; country = 0
        for s in d.get('senses', []):
            gl = s.get('glosses') or []; tg = set(s.get('tags', []))
            if not gl or s.get('form_of') or tg & {'alt-of', 'no-gloss'}: continue
            bad = bool(tg & (BAD_TAGS | {'Cantonese', 'Min-Nan', 'Hokkien', 'Hakka', 'Wu', 'Teochew', 'Classical', 'Gan', 'Xiang', 'Jin', 'neologism', 'in-compounds', 'Min-Dong'})) or bool(BAD_WORDS.search(' '.join(gl))) or bool(re.search(r'\bsurname\b', gl[0]))
            if pos == 'name' and re.search(r'\((a|the) (country|continent|capital|city|largest)', gl[0]): country = 1
            ph = []
            for t in ([gl[0], gl[-1]] if len(gl) > 1 else gl):
                t = re.sub(r'\(Classifier[^)]*\)', '', t)
                for q in phrases(t, pos if pos != 'character' else 'verb' if t.startswith('to ') else 'noun'):
                    if q not in ph: ph.append(q)
            senses.append([ph[:6], 2 if bad else 1 if tg & WEAK_TAGS or s.get('topics') else 0, gl[0][:70]])
            for e in s.get('examples', []):
                en = e.get('english') or e.get('translation')
                if e.get('text') and en and not bad and len(e['text']) < 40: ex.append((e['text'], en))
        if not any(s[0] for s in senses): 
            if len(w) > 1 or not senses: continue
        real = 'verb' if pos == 'character' and senses and senses[0][0] and senses[0][0][0].startswith('to ') else 'noun' if pos == 'character' else pos
        entries.append([simp, real, '', p, senses[:9], country, None, 0]); forms[simp].append((len(entries) - 1, '', p))
    t2s = {a: c.most_common(1)[0][0] for a, c in t2s.items()}
    print(''.join(sorted(t2s, key=lambda a: -CN[a])[:60]), ''.join(t2s[a] for a in sorted(t2s, key=lambda a: -CN[a])[:60]))
    t2s.pop('乾', None)
    t2s.update({'著': '着', '後': '后', '裏': '里', '裡': '里', '麼': '么', '妳': '你', '牠': '它', '喫': '吃', '纔': '才'})
    json.dump({'entries': entries, 'forms': forms, 'examples': [e for e in ex], 't2s': t2s}, open(f'{work}/zh-dict.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('zh', len(entries), 'entries', len(ex), 'examples', len(t2s), 'traditional characters')


class Segmenter:
    """Splits running text into the most likely dictionary words."""
    def __init__(self, entries, byword, freq):
        self.f = {}; tot = 0
        for l in open(freq, encoding='utf8'):
            w, _, c = l.rstrip('\n').rpartition(' ')
            if HAN.match(w): self.f[w] = int(c); tot += int(c)
        self.words = {w: math.log((self.f.get(w, 0) + .3) / tot) for w in byword if len(w) == 1 or self.f.get(w, 0) >= 3 or len(w) <= 3}
        self.unk = math.log(.01 / tot)
        self.words.update({w: v for w, v in self.words.items()})

    def han(self, s):
        n = len(s); best = [0.0] + [-1e9] * n; back = [0] * (n + 1)
        for i in range(n):
            for j in range(i + 1, min(n, i + 6) + 1):
                w = s[i:j]; v = self.words.get(w)
                if v is None:
                    if j > i + 1: continue
                    v = self.unk
                if best[i] + v > best[j]: best[j] = best[i] + v; back[j] = i
        out = []; j = n
        while j: out.append(s[back[j]:j]); j = back[j]
        return out[::-1]

    def cut(self, s):
        out = []
        for run in re.findall('[\u3400-\u9fff]+|[0-9A-Za-z]+', s): out += self.han(run) if HAN.match(run) else [run]
        return out


if __name__ == '__main__': main(*sys.argv[1:3])
