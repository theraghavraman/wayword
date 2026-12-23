"""Splits a word list, ordered by frequency, into levels and units that share a topic where possible."""
import collections


def make_units(chosen, UNITS, TOPIC, PER_UNIT, SHARE):
    if UNITS < 110: SHARE = tuple((lv, round(UNITS * p)) for (lv, _), p in zip(SHARE, (.18, .24, .29, .29)))   # a small language still gets all four levels
    levels = []; a = 0   # A1 to B1 have a fixed size, B2 takes what the language has left
    for n, (lv, s) in enumerate(SHARE):
        b = UNITS if n == 3 else min(UNITS, a + s)
        levels.append((lv, a, b)); a = b
    units = []
    for lv, a, b in levels:
        band = chosen[a * PER_UNIT:b * PER_UNIT]; step = {'A1': 8, 'A2': 13, 'B1': 10, 'B2': 20}[lv]   # words stay near their place in the frequency order
        n = b - a
        for s in range(0, n, step):
            part = band[s * PER_UNIT:min(n, s + step) * PER_UNIT]; k = len(part) // PER_UNIT
            pools = collections.defaultdict(list); left = []
            for w in part:
                t = TOPIC.get(w['g']) or TOPIC.get(w['g'].split()[-1]) or []
                w['topics'] = t
            # biggest topics first, each word goes to its best filled topic
            size = collections.Counter(t for w in part for t in w['topics'] if t != 'Little words')
            for w in part:
                t = max(w['topics'], key=lambda x: size[x], default=None)
                (pools[t] if t and size[t] >= 9 else left).append(w)
            for t in [t for t in pools if len(pools[t]) < 9]: left += pools.pop(t)
            order = sorted(pools, key=lambda t: -len(pools[t])); blocks = []
            for t in order:
                ws = pools[t]
                while len(ws) >= 9:
                    take = ws[:28]; ws = ws[28:]
                    if len(blocks) < k: blocks.append((t, take))
                    else: left += take
                left += ws
            left.sort(key=lambda w: -w['f'])
            while len(blocks) < k: blocks.append((None, []))
            fill = iter(left)
            out = []
            for t, ws in blocks: out.append([t, list(ws)])
            # share the other words evenly, most frequent first
            left = left[:sum(PER_UNIT - len(x[1]) for x in out)]
            room = [PER_UNIT - len(x[1]) for x in out]; j = 0
            for w in left:
                while room[j % k] == 0: j += 1
                out[j % k][1].append(w); room[j % k] -= 1; j += 1
            out.sort(key=lambda x: -sum(w['f'] ** .5 for w in x[1]))
            for t, ws in out:
                units.append(dict(level=lv, topic=t, words=ws))
    return units
