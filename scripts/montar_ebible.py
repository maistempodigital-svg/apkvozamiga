# Versões vindas do eBible.org (via corpus BibleNLP/ebible): Bíblia Livre 2018 (oficial), Bíblia Livre Para Todos (NT), Tradução para Tradutores (NT)
import json, os
W = 'www/data'; livros = json.load(open(f'{W}/livros.json')); cod = {l['code']: l for l in livros}
vref = open('/home/claude/ebible/metadata/vref.txt').read().split('\n')
def ler(nome):
    L = open(f'/home/claude/ebible/corpus/por-{nome}.txt', encoding='utf8').read().split('\n'); d = {}
    for r, t in zip(vref, L):
        if not r or not t.strip(): continue
        b, cv = r.split(' '); c, v = map(int, cv.split(':'))
        if b in cod and c <= len(cod[b]['caps']) and v <= cod[b]['caps'][c-1]: d[(b, c, v)] = ' '.join(t.split())
    return d
def grava(ver, d, base=None):
    os.makedirs(f'{W}/v/{ver}', exist_ok=True); n = 0
    for l in livros:
        caps = [[d.get((l['code'], c+1, v+1)) or (base[l['id']-1][c][v] if base else '') for v in range(nv)] for c, nv in enumerate(l['caps'])]
        if any(t for c in caps for t in c):
            json.dump(caps, open(f'{W}/v/{ver}/{l["id"]}.json', 'w'), ensure_ascii=False, separators=(',', ':')); n += 1
    return n
# Bíblia Livre: texto oficial 2018; onde faltar, completa com a cópia anterior
antiga = [json.load(open(f'{W}/v/BLIVRE/{l["id"]}.json')) for l in livros]
blv = ler('porbr2018')
faltou = sum(1 for l in livros for c, nv in enumerate(l['caps']) for v in range(nv) if (l['code'], c+1, v+1) not in blv)
print('BLIVRE livros', grava('BLIVRE', blv, antiga), 'versículos completados pela outra fonte:', faltou)
print('BLPT livros', grava('BLPT', ler('porblt')))
print('TFT livros', grava('TFT', ler('portft')))
