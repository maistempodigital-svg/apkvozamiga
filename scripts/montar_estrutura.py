# Títulos de seção (traduzidos do BSB, domínio público) e início de parágrafos
import json, os
uniq = json.load(open('scripts/titulos/uniq.json')); pt = {}
for i in range(5):
    for l in open(f'scripts/titulos/pt_{i}.txt', encoding='utf8'):
        l = l.rstrip('\n')
        if l: n, t = l.split('|', 1); pt[uniq[int(n)]] = t.strip()
d = json.load(open('/tmp/bsb.json'))
OUT = 'www/data'; livros = json.load(open(f'{OUT}/livros.json')); cod = {l['code']: l for l in livros}
est = {}
for b, c, v, st, t in d['heads']:
    if t.startswith('('): continue
    l = cod[b]
    if c > len(l['caps']) or v > l['caps'][c-1]: continue
    est.setdefault(l['id'], {'t': {}, 'p': []})['t'].setdefault(f'{c}.{v}', []).append([pt[t], 1 if st == 's2' else 0])
for b, lst in d['paras'].items():
    l = cod[b]; e = est.setdefault(l['id'], {'t': {}, 'p': []})
    e['p'] = sorted({f'{c}.{v}' for c, v in lst if c <= len(l['caps']) and v <= l['caps'][c-1]}, key=lambda k: tuple(map(int, k.split('.'))))
os.makedirs(f'{OUT}/estrutura', exist_ok=True)
for bid, e in est.items():
    json.dump(e, open(f'{OUT}/estrutura/{bid}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(est), 'livros;', sum(len(e['t']) for e in est.values()), 'títulos;', sum(len(e['p']) for e in est.values()), 'parágrafos')
