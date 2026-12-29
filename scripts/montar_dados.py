# Gera os dados offline do app a partir dos textos de domínio público
import json, os, glob, sqlite3, re
BASE = '/home/claude'
OUT = f'{BASE}/biblia-app/www/data'
DAM = f'{BASE}/damarals/biblias/data/canonical'
SCR = f'{BASE}/scrollmapper/bible_databases/formats'
os.makedirs(OUT, exist_ok=True)

def limpa(t): return re.sub(r'\s+', ' ', t or '').strip()

# livros (a partir da TB)
livros = []
for f in glob.glob(f'{DAM}/TB/*.json'):
    if f.endswith('meta.json'): continue
    d = json.load(open(f))
    livros.append({'id': d['id'], 'code': d['code'], 'nome': d['name'], 'abrev': d['abbrev'],
                   'caps': [len(c['verses']) for c in d['chapters']]})
livros.sort(key=lambda x: x['id'])
assert len(livros) == 66
json.dump(livros, open(f'{OUT}/livros.json', 'w'), ensure_ascii=False, separators=(',', ':'))
cod2id = {l['code']: l['id'] for l in livros}

def grava(ver, bid, caps):
    os.makedirs(f'{OUT}/v/{ver}', exist_ok=True)
    json.dump(caps, open(f'{OUT}/v/{ver}/{bid}.json', 'w'), ensure_ascii=False, separators=(',', ':'))

for ver in ['TB', 'ALM1911', 'BLIVRE']:
    for f in glob.glob(f'{DAM}/{ver}/*.json'):
        if f.endswith('meta.json'): continue
        d = json.load(open(f)); caps = []
        for c in d['chapters']:
            n = max([v['number'] for v in c['verses']] or [0]); arr = [''] * n
            for v in c['verses']: arr[v['number'] - 1] = limpa(v['text'])
            caps.append(arr)
        grava(ver, cod2id[d['code']], caps)

for ver, arq, inicio in [('HEB', 'WLC.json', 1), ('GRC', 'Byz.json', 1)]:
    d = json.load(open(f'{SCR}/json/{arq}'))
    for i, b in enumerate(d['books']):
        bid = inicio + i
        caps = []
        for c in b['chapters']:
            n = max([v['verse'] for v in c['verses']] or [0]); arr = [''] * n
            for v in c['verses']: arr[v['verse'] - 1] = limpa(v['text'])
            caps.append(arr)
        if any(t for c in caps for t in c): grava(ver, bid, caps)

# referências cruzadas (OpenBible.info, CC-BY) — as 6 mais votadas por versículo
nomes = [b['name'] for b in json.load(open(f'{SCR}/json/Byz.json'))['books']]
alt = {'1 Chronicles': 'I Chronicles', '1 Corinthians': 'I Corinthians', '1 John': 'I John', '1 Kings': 'I Kings', '1 Peter': 'I Peter',
       '1 Samuel': 'I Samuel', '1 Thessalonians': 'I Thessalonians', '1 Timothy': 'I Timothy', '2 Chronicles': 'II Chronicles',
       '2 Corinthians': 'II Corinthians', '2 John': 'II John', '2 Kings': 'II Kings', '2 Peter': 'II Peter', '2 Samuel': 'II Samuel',
       '2 Thessalonians': 'II Thessalonians', '2 Timothy': 'II Timothy', '3 John': 'III John', 'Revelation': 'Revelation of John'}
nid = lambda n: nomes.index(alt.get(n, n)) + 1
refs = {}
for f in sorted(glob.glob(f'{SCR}/sqlite/extras/cross_references_*.db')):
    for fb, fc, fv, tb, tc, ts, te, vo in sqlite3.connect(f).execute(
            'select from_book,from_chapter,from_verse,to_book,to_chapter,to_verse_start,to_verse_end,votes from cross_references where votes>=8'):
        refs.setdefault(nid(fb), {}).setdefault(f'{fc}.{fv}', []).append((vo, nid(tb), tc, ts, te or ts))
os.makedirs(f'{OUT}/xref', exist_ok=True)
total = 0
for bid, m in refs.items():
    out = {}
    for k, lst in m.items():
        lst.sort(reverse=True); out[k] = [list(x[1:]) for x in lst[:6]]; total += len(out[k])
    json.dump(out, open(f'{OUT}/xref/{bid}.json', 'w'), separators=(',', ':'))
print('livros ok, referências:', total)
