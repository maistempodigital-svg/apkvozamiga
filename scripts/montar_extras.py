import json, re
OUT = '/home/claude/biblia-app/www/data'
livros = json.load(open(f'{OUT}/livros.json')); cod = {l['code']: l for l in livros}
par, erros = [], []
for linha in open('/home/claude/biblia-app/scripts/paralelos.txt', encoding='utf8'):
    linha = linha.strip()
    if not linha or linha.startswith('#'): continue
    tit, refs = [x.strip() for x in linha.split('|')]
    lst = []
    for r in refs.split(';'):
        m = re.fullmatch(r'(\w+) (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?', r.strip())
        if not m: erros.append(r); continue
        b, c1, v1, c2, v2 = m.group(1), int(m.group(2)), int(m.group(3)), m.group(4), m.group(5)
        c2 = int(c2) if c2 else c1; v2 = int(v2) if v2 else v1
        l = cod[b]
        if c1 > len(l['caps']) or c2 > len(l['caps']) or v1 > l['caps'][c1-1] or v2 > l['caps'][c2-1]: erros.append(f'{tit}: {r}')
        lst.append([l['id'], c1, v1, c2, v2])
    par.append({'t': tit, 'p': lst})
json.dump(par, open(f'{OUT}/paralelos.json', 'w'), ensure_ascii=False, separators=(',', ':'))
glo = []
for linha in open('/home/claude/biblia-app/scripts/glossario.txt', encoding='utf8'):
    if not linha.strip() or linha.startswith('#'): continue
    t, d, f = [x.strip() for x in (linha.rstrip('\n') + '|').split('|')[:3]]
    glo.append({'t': t, 'd': d, 'f': [x.strip() for x in f.split(',') if x.strip()]})
json.dump(glo, open(f'{OUT}/glossario.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(par), 'paralelos;', len(glo), 'termos; erros:', erros)
# introduções dos livros e gêneros
GEN = [('Lei (Pentateuco)', 1, 5), ('Históricos', 6, 17), ('Poéticos e Sabedoria', 18, 22), ('Profetas Maiores', 23, 27), ('Profetas Menores', 28, 39),
       ('Evangelhos', 40, 43), ('História da Igreja', 44, 44), ('Cartas de Paulo', 45, 57), ('Cartas Gerais', 58, 65), ('Profecia', 66, 66)]
intro = {}
for linha in open('/home/claude/biblia-app/scripts/introducoes.txt', encoding='utf8'):
    if not linha.strip() or linha.startswith('#'): continue
    c, a, q, t, r, k = [x.strip() for x in linha.split('|')]
    intro[cod[c]['id']] = {'autor': a, 'quando': q, 'tema': t, 'resumo': r, 'chave': k}
assert len(intro) == 66, len(intro)
json.dump({'generos': [{'nome': n, 'de': a, 'ate': b} for n, a, b in GEN], 'intro': intro}, open(f'{OUT}/livros-info.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('introduções ok')
