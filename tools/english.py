"""Small English helpers: base forms, sentence checks."""
import re
from common import BAD_WORDS
IRR = {}
for row in '''be am is are was were been being|have has had having|do does did done doing|go goes went gone|say said|get got gotten|make made|know knew known|think thought|take took taken|see saw seen|come came|find found|give gave given|tell told
|feel felt|become became|leave left|put|mean meant|keep kept|let|begin began begun|show shown|hear heard|run ran|hold held|bring brought|write wrote written|sit sat|stand stood|lose lost|pay paid|meet met|speak spoke spoken|read|spend spent
|grow grew grown|win won|teach taught|buy bought|send sent|build built|fall fell fallen|cut|sell sold|drive drove driven|break broke broken|eat ate eaten|drink drank drunk|sleep slept|wear wore worn|choose chose chosen|forget forgot forgotten
|catch caught|draw drew drawn|fly flew flown|sing sang sung|swim swam swum|throw threw thrown|wake woke woken|ride rode ridden|rise rose risen|steal stole stolen|hide hid hidden|bite bit bitten|blow blew blown|freeze froze frozen|shake shook shaken
|lie lay lain lying|lay laid|light lit|hurt|cost|shut|hit|hang hung|dig dug|feed fed|fight fought|lead led|lend lent|seek sought|shine shone|shoot shot|stick stuck|strike struck|sweep swept|swear swore sworn|tear tore torn|weep wept|bend bent|bear bore born borne
|child children|man men|woman women|foot feet|tooth teeth|mouse mice|person people|good better best well|bad worse worst|far further farther|little less least|many more most much|life lives|wife wives|knife knives|leaf leaves|wolf wolves|half halves|shelf shelves|thief thieves
|i me my mine myself|he him his himself|she her hers herself|we us our ours ourselves|they them their theirs themselves|you your yours yourself|it its itself|can could|will would|shall should|may might|not n't|bind bound|deal dealt|dream dreamt|forgive forgave forgiven|understand understood|learn learnt|burn burnt|smell smelt|beat beaten|bleed bled|breed bred|creep crept|dive dove|flee fled|kneel knelt|leap leapt|ring rang rung|sink sank sunk|slide slid|spin spun|spit spat|split|spread|spring sprang|sting stung|swell swollen|wind wound|withdraw withdrew withdrawn|overcome overcame|ox oxen|goose geese|this these|that those|a an'''.replace('\n', '').split('|'):
    w = row.split()
    for x in w: IRR.setdefault(x, set()).update({w[0]})
STOP = set('to the a an of in on at be is it one one\'s oneself someone something and or for with by from as up out off away down over about into'.split())


def bases(w):
    """Possible base forms of an English word."""
    out = {w} | IRR.get(w, set())
    for suf, reps in (('ies', ['y', 'ie']), ('ied', ['y', 'ie']), ('es', ['', 'e']), ('s', ['']), ('ing', ['', 'e']), ('ed', ['', 'e']), ('er', ['', 'e']), ('est', ['', 'e']), ('ier', ['y']), ('iest', ['y']), ('ly', ['']), ('ily', ['y'])):
        if w.endswith(suf) and len(w) - len(suf) >= 2 and not (suf == 's' and w.endswith('ss')):
            for r in reps:
                b = w[:len(w) - len(suf)] + r; out.add(b)
                if suf in ('ing', 'ed', 'er', 'est') and len(b) > 3 and b[-1] == b[-2]: out.add(b[:-1])
    return out


def words(s):
    s = s.lower().replace('’', "'")
    s = s.replace("won't", 'will not').replace("can't", 'can not').replace("n't", ' not').replace("'m", ' am').replace("'re", ' are').replace("'ll", ' will').replace("'ve", ' have').replace("'d", ' would').replace("let's", 'let us')
    return re.findall(r"[a-z]+(?:-[a-z]+)*", re.sub(r"'s\b", ' is', s))


def bag(s):
    b = set()
    for w in words(s):
        b |= bases(w)
        if '-' in w:
            for x in w.split('-'): b |= bases(x)
    return b


TOUCHY = re.compile(r"""\b(israel\w*|palestin\w*|jews?|jewish|muslims?|islam\w*|christians?|christianity|catholic\w*|allah|jesus|christ|quran|koran|bible|satan|trump|biden|putin|obama|clinton|bush|netanyahu|stalin|lenin|mao|zion\w*|kabyl\w*|berber\w*|amazigh\w*|tamazight|algeria\w*|ukrain\w*|crimea\w*|
communis\w*|fascis\w*|racis\w*|racial|blacks|whites|negro\w*|gay|gays|homosexual\w*|transgender|trans|bisexual|abort\w*|immigrants?|kill\w*|guns?|rifle|pistol|bomb\w*|shot|shoot\w*|hanged|bloody|drugs?|drunk\w*|sexy|virgin|lover|mistress|breastfeed\w*|bra|panties|underwear|
hamas|isis|taliban|kurd\w*|armenian genocide|tibet\w*|taiwan\w*|kashmir\w*|donald|hillary|esperant\w*|tatoeba|execut\w*|die in|dead body|idiots?|moron\w*|stupid|dumb|fat|shut up|fool|poison\w*|overdose|addict\w*|cigarette\w*|smok\w*|vodka|whisk\w*|gambl\w*|divorc\w*|cheat(ed|ing)? on|slaves?|beat (me|him|her|his|my)|hate (you|him|her|women|men))\b""".replace('\n', ''), re.I)


def fine(s): return not BAD_WORDS.search(s) and not TOUCHY.search(s)
