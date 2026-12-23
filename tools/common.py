"""Shared helpers for the course builder: languages, spelling keys, gloss cleaning and Roman spelling."""
import re, unicodedata

# lang: (Kaikki file, Tatoeba code, frequency list, MASSIVE locale)
LANGS = {
    'es': ('Spanish', 'spa', 'es', None), 'fr': ('French', 'fra', 'fr', None), 'de': ('German', 'deu', 'de', None),
    'hi': ('Hindi', 'hin', None, 'hi-IN'), 'ur': ('Urdu', 'urd', None, 'ur-PK'), 'fa': ('Persian', 'pes', 'fa', 'fa-IR'),
    'ar': ('Arabic', 'ara', 'ar', None), 'he': ('Hebrew', 'heb', 'he', None), 'zh': ('Chinese', 'cmn', 'zh_cn', None),
    'ru': ('Russian', 'rus', 'ru', None), 'el': ('Greek', 'ell', 'el', 'el-GR'), 'la': ('Latin', 'lat', None, None),
    'en': (None, 'eng', 'en', None),
}
NFC = lambda s: unicodedata.normalize('NFC', s)
NFD = lambda s: unicodedata.normalize('NFD', s)
no_marks = lambda s: NFC(''.join(c for c in NFD(s) if not unicodedata.combining(c)))

HARAKAT = re.compile('[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u200e\u200f\u0656]')
NIKUD = re.compile('[\u0591-\u05c7]')
AR2FA = str.maketrans({'ي': 'ی', 'ى': 'ی', 'ك': 'ک', 'ە': 'ه', 'ۀ': 'ه'})
UR = str.maketrans({'ي': 'ی', 'ى': 'ی', 'ك': 'ک', 'ه': 'ہ', 'ة': 'ہ', 'ۃ': 'ہ', 'ۂ': 'ہ'})


def show(lang, s):
    """The spelling learners see: everyday spelling, without the vowel marks that only dictionaries print."""
    s = NFC(s).strip()
    if lang in ('ar', 'fa', 'ur'):
        s = HARAKAT.sub('', NFD(s).replace('\u0653', '\ue000').replace('\u0654', '\ue001').replace('\u0655', '\ue002'))
        s = NFC(s.replace('\ue000', '\u0653').replace('\ue001', '\u0654').replace('\ue002', '\u0655'))
        s = s.replace('ٱ', 'ا')
        if lang != 'ar': s = s.translate(AR2FA if lang == 'fa' else UR)
    elif lang == 'he': s = NIKUD.sub('', s.replace('\u05be', '-')).replace('־', '-')
    elif lang == 'ru': s = NFC(NFD(s).replace('\u0301', '').replace('\u0300', ''))
    elif lang == 'la': s = NFC(re.sub('[\u0304\u0306\u0308]', '', NFD(s)))
    return s


def key(lang, s):
    """The spelling used for look-ups: also evens out what writers vary."""
    s = show(lang, s).lower().replace('’', "'").replace('‘', "'")
    if lang == 'ar': s = s.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ى', 'ي') if False else s
    if lang == 'fa': s = s.replace('\u200c', '').replace('ٔ', '')
    if lang == 'ur': s = s.replace('\u200c', '').replace('ئے', 'ۓ').replace('ۓ', 'ئے')
    if lang == 'hi': s = NFC(NFD(s).replace('\u093c', '')).replace('ँ', 'ं')
    if lang == 'ru': s = s.replace('ё', 'е')
    if lang == 'la': s = s.replace('v', 'u').replace('j', 'i').replace('æ', 'ae').replace('œ', 'oe')
    if lang == 'el':
        s = s.replace('ς', 'σ').replace('ΐ', 'ΐ')
        if len(re.findall('[άέήίόύώ]', s)) > 1:   # "το όνομά μου": the second accent belongs to the next word
            j = max(s.rfind(c) for c in 'άέήίόύώ'); s = s[:j] + 'αεηιουω'['άέήίόύώ'.index(s[j])] + s[j + 1:]
    return s


BAD_TAGS = {'obsolete', 'archaic', 'vulgar', 'offensive', 'derogatory', 'slur', 'ethnic', 'slang', 'misspelling', 'alt-of', 'abbreviation', 'initialism', 'acronym',
            'rare', 'historical', 'nonstandard', 'proscribed', 'dialectal', 'letter', 'Internet', 'Classical-Persian', 'poetic', 'Judeo-Italian', 'Early', 'Biblical-Hebrew'}
WEAK_TAGS = {'dated', 'colloquial', 'figuratively', 'literary', 'regional', 'broadly', 'euphemistic', 'informal', 'uncommon', 'Medieval-Latin', 'New-Latin', 'Late-Latin',
             'Latin-America', 'Mexico', 'Argentina', 'Chile', 'Colombia', 'Peru', 'Venezuela', 'Caribbean', 'Cuba', 'Switzerland', 'Austria', 'Quebec', 'Canada', 'Louisiana', 'Belgium', 'Dari', 'Tajik', 'Brazil', 'also'}
BAD_WORDS = re.compile(r"""\b(\w*shit\w*|goddamn\w*|sex(ual|ually|y)?|rap(e|ed|ist|ing)|porn\w*|penis|vagina\w*|vulva|testic\w*|erect(ion|ile)|orgasm\w*|masturbat\w*|copulat\w*|intercourse|coitus|brothel\w*|prostitut\w*|whore\w*|slut\w*|bitch\w*|
bastard\w*|fuck\w*|shit\w*|piss\w*|crap|arse\w*|ass|asshole|cunt|dick|cock|boob\w*|tits?|breasts?|nipple\w*|buttocks|anus|anal|semen|sperm|ejaculat\w*|condom\w*|horny|naked|nude|incest\w*|pedophil\w*|paedophil\w*|
nigg\w*|faggot|fag|dyke|retard\w*|nazi\w*|hitler\w*|holocaust|genocid\w*|terroris\w*|jihad\w*|suicid\w*|behead\w*|tortur\w*|corpse\w*|murder\w*|stab(bed|bing)?|slaughter\w*|massacre\w*|castrat\w*|circumcis\w*|menstruat\w*|
urinat\w*|defecat\w*|feces|faeces|excrement|urine|pee|poop\w*|fart\w*|vomit\w*|cocaine|heroin|marijuana|cannabis|opium|hashish|lynch\w*|strangl\w*|erotic\w*|thong|seduc\w*|lust\w*|fornicat\w*|adulter\w*|harlot|dildo\w*|vibrator|playboy|bong|enem\w*|strip(per|tease)|escort|hooker|aphrodisiac|hymen|foreskin|phall\w*|obscen\w*|snot|genital\w*|vagin\w*|eunuch\w*|concubine\w*|pimp\w*|enema|lesbian\w*|sodom\w*|damn\w*|goddamn|hell|bloody)\b""".replace('\n', ''), re.I)
SKIP = re.compile(r'^(inflection|plural|singular|feminine|masculine|diminutive|alternative|misspelling|synonym|abbreviation|initialism|acronym|contraction|superlative|comparative|genitive|accusative|dative|vocative|obsolete|archaic|dated|used |indicates|expresses|denotes|forms? |forming|a surname|surname|a (male|female|unisex) given name|given name|romani[sz]ation|the name of|name of the|letter|ellipsis|clipping|gerund|present|past|verbal noun|passive|active|causative|reflexive|agent noun|an? .*(surname|given name)|only used|see |supine|infinitive|participle|first-person|second-person|third-person|definite|indefinite|construct|eye dialect|pronunciation|apocopic|elative|female equivalent|perfective of|imperfective of|nominali[sz]ation|endearing|augmentative|pejorative|spelling|traditional|simplified|short for|short form|soft mutation|combined form|compound of|combination of|short )', re.I)
VERBS = ('verb',)


def phrases(gloss, pos):
    """Short English equivalents hidden in one dictionary sense, best first."""
    if not gloss or SKIP.match(gloss): return []
    g = re.sub(r'\([^()]*\)', '', re.sub(r'\([^()]*\)', '', gloss))
    g = re.sub(r'\[[^\]]*\]', '', g).split(':')[0].replace('“', '').replace('”', '').replace('"', '')
    out, verb = [], pos == 'verb'
    for part in re.split(r'[;/]', g):
        bits = [b.strip(' .!') for b in part.split(',')]
        to = bits and bits[0].startswith('to ')
        for i, b in enumerate(bits):
            b = re.sub(r'\s+', ' ', b).strip()
            b = re.sub(r'^(and|or|also|e\.g\.|i\.e\.|especially|usually|often|specifically|esp\.|literally|sometimes|figuratively|generally) ', '', b)
            b = re.sub(r"^(a|an|the|one's) (?=\w)", '', b, flags=re.I)
            if verb and b and not b.startswith('to '):
                if not to: continue
                b = 'to ' + b
            n = len(b.split()) - (1 if b.startswith('to ') else 0)
            if not b or len(b) < 2 and b != 'I' or n > 3 or len(b) > 26 or not re.fullmatch(r"[A-Za-z][A-Za-z' \-]*", b) or SKIP.match(b): continue
            if re.search(r"\b(etc|something|someone|somebody|sth|sb|used|kind of|type of|such as|which|that is|who|oneself|one's|form of|variety|species|genus|not specified|various|certain|to to)\b", b): 
                b2 = re.sub(r"\s+(something|someone|somebody|oneself|one's \w+)$", '', b)
                if b2 == b or re.search(r"\b(something|someone|somebody|which|who|of|with|to|etc|oneself|one's)$", b2) and not verb: continue
                b = b2
                if len(b.split()) < 2 and verb: continue
            if b not in out: out.append(b)
    return out


# ---------- Roman spelling in the app's plain style ----------
def r_hindi(s, urdu=False):
    s = NFD(s.lower())
    s = s.replace('\u0360', '\u0303').replace('\u035f', '')
    out = []; words = re.split(r'([\s\-]+)', s)
    for w in words:
        if not w.strip(' -'): out.append(w); continue
        nas = '\u0303'
        w = w.replace('r\u0325', 'ri').replace('r\u0323h', 'rh' if urdu else 'dh').replace('r\u0323', 'r' if urdu else 'd').replace('l\u0323', 'l')
        w = re.sub('s[\u0301\u0323\u030c]', 'sh', w).replace('z\u030c', 'zh')
        w = re.sub('c(?!h)', 'C', w).replace('ch', 'chh').replace('C\u030c', 'ch').replace('C', 'ch')
        w = re.sub('x\u0331?', 'kh', w); w = re.sub('g\u0307|g\u0304|g\u0306', 'gh', w)
        w = re.sub('[\u0323\u0307\u0331\u0301](?!\u0304)', '', w) if False else w.replace('\u0323', '').replace('\u0331', '').replace('\u0307', '')
        w = w.replace('a' + nas + 'i', 'ai' + nas).replace('a' + nas + 'u', 'au' + nas).replace('ʾ', '').replace('ʿ', "'").replace('ʻ', "'").replace('’', "'")
        end = lambda m, a, b: a if m.end() < len(w) else b
        w = re.sub('a\u0304' + nas, 'aan', w)
        w = re.sub('i\u0304' + nas, 'in', w); w = re.sub('u\u0304' + nas, 'oon', w)
        multi = len(re.findall('[aeiou]', w)) > 1
        w = re.sub('a\u0304', lambda m: 'aa' if m.end() < len(w) else 'a', w)
        w = re.sub('i\u0304', lambda m: 'ee' if m.end() < len(w) else 'i', w)
        w = re.sub('u\u0304', lambda m: 'oo' if m.end() < len(w) else 'u', w)
        w = re.sub('([aeiou]+)' + nas, r'\1n', w)
        if urdu: w = re.sub('v', 'w', w)
        out.append(NFC(''.join(c for c in w if not unicodedata.combining(c))))
    return ''.join(out)


def r_persian(s):
    s = NFD(s.lower()).replace('\u0301', '').replace('\u0300', '')
    for a, b in (('a\u0302', 'aa'), ('x', 'kh'), ('s\u030c', 'sh'), ('c\u030c', 'ch'), ('z\u030c', 'zh'), ('g\u030c', 'gh'), ('g\u0307', 'gh'), ('g\u0304', 'gh'), ('q', 'gh'), ("'", "'"), ('ʾ', "'"), ('ʿ', "'"), ('’', "'")): s = s.replace(a, b)
    return NFC(''.join(c for c in s if not unicodedata.combining(c)))


def r_arabic(s, tags=()):
    s = NFD(s.lower())
    for a, b in (('k\u0331', 'kh'), ('g\u0307', 'gh'), ('g\u0304', 'gh'), ('g\u0306', 'gh'), ('s\u030c', 'sh'), ('t\u0331', 'th'), ('d\u0331', 'dh'), ('a\u0304', 'aa'), ('i\u0304', 'ii'), ('u\u0304', 'uu'), ('o\u0304', 'oo'), ('e\u0304', 'ee')): s = s.replace(a, b)
    s = NFC(''.join(c for c in s if not unicodedata.combining(c)))
    s = re.sub(r'(^|[\s\-])[ʔʕʾʿ]', r'\1', s); s = re.sub('[ʔʕʾʿ]', "'", s)
    if 'non-past' in tags or 'present' in tags or 'indicative' in tags: s = re.sub('una$', 'un', re.sub('(?<=[a-z]{2})u$', '', s))
    return s


HE_C = {'א': '', 'ב': 'v', 'ג': 'g', 'ד': 'd', 'ה': 'h', 'ו': 'v', 'ז': 'z', 'ח': 'kh', 'ט': 't', 'י': 'y', 'כ': 'kh', 'ך': 'kh', 'ל': 'l', 'מ': 'm', 'ם': 'm', 'נ': 'n', 'ן': 'n', 'ס': 's', 'ע': '',
        'פ': 'f', 'ף': 'f', 'צ': 'ts', 'ץ': 'ts', 'ק': 'k', 'ר': 'r', 'ש': 'sh', 'ת': 't'}
HE_V = {'\u05b0': '', '\u05b1': 'e', '\u05b2': 'a', '\u05b3': 'o', '\u05b4': 'i', '\u05b5': 'e', '\u05b6': 'e', '\u05b7': 'a', '\u05b8': 'a', '\u05b9': 'o', '\u05ba': 'o', '\u05bb': 'u'}


def r_hebrew(s):
    """Reads a vowelled Hebrew form aloud in modern pronunciation; None if it has no vowel marks."""
    s = unicodedata.normalize('NFD', s)
    if not re.search('[\u05b0-\u05bb]', s): return None
    let = re.findall('([א-ת])([\u0591-\u05c7]*)', s); out = ''
    for i, (c, m) in enumerate(let):
        last, dag = i == len(let) - 1, '\u05bc' in m
        v = next((HE_V[x] for x in m if x in HE_V), None)
        if c == 'ו' and dag and v is None and i: out += 'u'; continue
        if c == 'ו' and ('\u05b9' in m) and i: out += 'o'; continue
        if c == 'י' and v is None and not dag and out and out[-1] in 'ie': continue
        if c == 'ה' and last and v is None and not dag: continue
        if c == 'א' and v is None: continue
        k = {'ב': 'b', 'כ': 'k', 'ך': 'k', 'פ': 'p'}.get(c) if dag else None
        k = k or ('s' if c == 'ש' and '\u05c2' in m else HE_C[c])
        if last and c == 'ח' and v == 'a': out += 'akh'; continue
        if c in 'אע' and i and v and out: k = "'"
        if '\u05b0' in m and i == 0 and c in 'למנירות': v = 'e'
        if last and '\u05b8' in m and c in 'ךת': v = 'a'
        out += k + (v or '')
    return out


def plene(s):
    """Everyday Hebrew spelling (with the extra vav and yod) of a vowelled form."""
    let = re.findall('([א-ת])([\u0591-\u05c7]*)', unicodedata.normalize('NFD', s)); out = ''
    for i, (c, m) in enumerate(let):
        nxt = let[i + 1] if i + 1 < len(let) else ('', ''); prev = let[i - 1] if i else ('', '')
        vow = any(x in HE_V for x in m if x not in '\u05b9\u05ba'); mid = 0 < i < len(let) - 1
        if c == 'ו' and mid and vow and nxt[0] != 'ו' and prev[0] != 'ו' and not (nxt[0] == 'י' and not nxt[1]): out += 'וו'
        elif c == 'י' and mid and '\u05bc' in m and vow and prev[0] != 'י' and nxt[0] not in 'וי': out += 'יי'
        else: out += c
        if c != 'ו' and ('\u05b9' in m or '\u05bb' in m) and nxt[0] != 'ו' and not (c in 'אה' and i == len(let) - 1): out += 'ו' if nxt[0] != 'א' or i + 2 < len(let) else ''
        if '\u05b4' in m and nxt[0] and nxt[0] not in 'יו' and '\u05bc' in nxt[1] and i and not (i == 1 and prev[0] in 'לבכ' and False): out += 'י'
        elif '\u05b4' in m and nxt[0] and nxt[0] not in 'יו' and '\u05bc' in nxt[1] and i == 0 and c not in 'מ': out += 'י'
    return out


def r_hebrew_given(s):
    s = NFC(''.join(c for c in NFD(s.lower()) if not unicodedata.combining(c)))
    s = re.sub(r"^([lmnyrv])['’ʼ](?=[a-z])", lambda m: m.group(1) + ("e" if s[2] not in 'aeiou' else "e'"), s)
    return re.sub(r"(?<=[bcdfgklmnprstvz])['’ʼ](?=[bcdfgklmnprstvz])", '', s).replace('ch', 'kh').replace("’", "'").replace('tz', 'ts')


def romanise(lang, s, tags=()):
    if not s: return None
    s = s.split(' / ')[-1].split(' or ')[0].split(',')[0].strip()
    if lang == 'hi': return r_hindi(s)
    if lang == 'ur': return r_hindi(s, True)
    if lang == 'fa': return r_persian(s)
    if lang == 'ar': return r_arabic(s, tags)
    if lang == 'he': return r_hebrew_given(s)
    return None
