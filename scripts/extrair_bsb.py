# Extrai do BSB (domínio público) onde começam os parágrafos e os títulos de seção
import re, json
s = open('/home/claude/open-bibles/eng-bsb.usfx.xml', encoding='utf8').read()
tok = re.finditer(r'<book id="(\w+)"|<c id="(\d+)"|<v id="(\d+)[^"]*"|<s(?: level="\d")? style="(s\d|ms\d?|mr|d)">(.*?)</s>|<p\b|<q\b|<b\b', s, re.S)
book = c = None; heads = []; paras = {}; pend_h = []; pend_p = False
for m in tok:
    if m.group(1): book = m.group(1); c = None
    elif m.group(2): c = int(m.group(2)); pend_p = True
    elif m.group(3):
        v = int(m.group(3))
        for st, t in pend_h: heads.append([book, c, v, st, t])
        if pend_p or pend_h: paras.setdefault(book, []).append([c, v])
        pend_h = []; pend_p = False
    elif m.group(4): pend_h.append((m.group(4), re.sub(r'\s+', ' ', re.sub('<[^>]+>', '', m.group(5))).strip()))
    else:
        txt = m.group(0)
        if txt.startswith('<p') or txt.startswith('<q') or txt.startswith('<b'): pend_p = True
json.dump({'heads': heads, 'paras': paras}, open('/tmp/bsb.json', 'w'))
from collections import Counter
print(len(heads), Counter(h[3] for h in heads), len({h[4] for h in heads}), sum(len(x) for x in paras.values()))
print(heads[:6]); print([h for h in heads if h[0]=='MAT'][:6])
