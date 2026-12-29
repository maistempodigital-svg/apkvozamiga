import json, re, unicodedata
W='/home/claude/biblia-app/www/'
L = json.load(open(W+'data/livros.json'))
AB = {l['abrev'].lower().replace(' ', ''): l['id'] for l in L}
def caps(b): return L[b-1]['caps']
def ref(s):
    s=s.strip()
    m = re.match(r'^(\d?\s?[A-Za-zÀ-ú]+)\s+(\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$', s)
    assert m, s
    b = AB[m.group(1).lower().replace(' ', '')]
    c1=int(m.group(2)); v1=m.group(3); x=m.group(4); y=m.group(5)
    if v1 is None:  # capítulos inteiros
        c2=int(x) if x else c1; v1=1; v2=caps(b)[c2-1]
    else:
        v1=int(v1)
        if y: c2=int(x); v2=int(y)
        elif x: c2=c1; v2=int(x)
        else: c2=c1; v2=v1
    assert 1<=c1<=c2<=len(caps(b)) and v1<=caps(b)[c1-1] and v2<=caps(b)[c2-1] and (c1<c2 or v1<=v2), s
    return [b,c1,v1,c2,v2]
P=[]
def pessoa(id, nome, grupo, antes, vida, depois, busca=None):
    ps=[]
    for fase,lst in ((0,antes),(1,vida),(2,depois)):
        for r in lst.split(';'):
            if r.strip(): ps.append(ref(r)+[fase])
    P.append({'id':id,'n':nome,'g':grupo,'p':ps,'b':busca or nome.split(' ')[0]})
G0,G1,G2,G3,G4,G5,G6,G7='Origens e dilúvio','Patriarcas','Êxodo e Juízes','Reis e reino','Profetas','Exílio e volta','Mulheres','Novo Testamento'
pessoa('adao','Adão e Eva',G0,'',"Gn 1:26-31; Gn 2:4-25; Gn 3; Gn 4:1-2; Gn 4:25-26; Gn 5:1-5","Rm 5:12-19; 1Co 15:21-22; 1Co 15:45-47; 1Tm 2:13-14",'Adão')
pessoa('caim-abel','Caim e Abel',G0,"Gn 4:1-2","Gn 4:3-16","Mt 23:35; Hb 11:4; Hb 12:24; 1Jo 3:12; Jd 1:11",'Abel')
pessoa('enoque','Enoque',G0,"Gn 5:18","Gn 5:19-24","Hb 11:5-6; Jd 1:14-15")
pessoa('noe','Noé',G0,"Gn 5:28-32","Gn 6; Gn 7; Gn 8; Gn 9","Is 54:9; Ez 14:14; Mt 24:37-39; Lc 17:26-27; Hb 11:7; 1Pe 3:20; 2Pe 2:5")
pessoa('jo','Jó',G1,"","Jó 1; Jó 2; Jó 38:1-7; Jó 42","Ez 14:14; Tg 5:11")
pessoa('abraao','Abraão',G1,"Gn 11:26-32","Gn 12; Gn 13; Gn 14; Gn 15; Gn 16; Gn 17; Gn 18; Gn 19:27-29; Gn 20; Gn 21; Gn 22; Gn 23; Gn 24:1-9; Gn 25:1-11","Is 41:8; Jo 8:56-58; At 7:2-8; Rm 4; Gl 3:6-9; Hb 11:8-19; Tg 2:21-23")
pessoa('sara','Sara',G6,"Gn 11:29-31","Gn 12:10-20; Gn 16:1-6; Gn 17:15-21; Gn 18:9-15; Gn 20; Gn 21:1-12; Gn 23","Is 51:2; Rm 4:19; Gl 4:22-31; Hb 11:11; 1Pe 3:6",'Sara')
pessoa('agar','Agar',G6,"","Gn 16; Gn 21:8-21","Gl 4:22-25")
pessoa('lo','Ló',G1,"Gn 11:27-31","Gn 12:4-5; Gn 13:1-13; Gn 14:12-16; Gn 19","Lc 17:28-32; 2Pe 2:6-8")
pessoa('isaque','Isaque',G1,"Gn 17:19-21; Gn 18:9-14","Gn 21:1-8; Gn 22:1-19; Gn 24:62-67; Gn 25:19-28; Gn 26; Gn 27:1-40; Gn 35:27-29","Rm 9:7-10; Hb 11:17-20")
pessoa('rebeca','Rebeca',G6,"","Gn 24; Gn 25:20-28; Gn 26:6-11; Gn 27","Rm 9:10-13")
pessoa('jaco','Jacó',G1,"Gn 25:19-26","Gn 25:27-34; Gn 27; Gn 28; Gn 29; Gn 30; Gn 31; Gn 32; Gn 33; Gn 35; Gn 37:1-4; Gn 37:31-35; Gn 42:1-4; Gn 42:29-38; Gn 45:25-28; Gn 46:1-7; Gn 46:28-30; Gn 47:7-12; Gn 47:27-31; Gn 48; Gn 49; Gn 50:1-14","Os 12:2-4; Ml 1:2-3; Rm 9:10-13; Hb 11:21")
pessoa('raquel','Raquel',G6,"","Gn 29:1-30; Gn 30:1-8; Gn 30:22-24; Gn 31:14-35; Gn 35:16-20","Jr 31:15; Mt 2:16-18")
pessoa('lia','Lia',G6,"","Gn 29:16-35; Gn 30:9-21; Gn 49:29-31","Rt 4:11")
pessoa('jose','José do Egito',G1,"Gn 30:22-24","Gn 37; Gn 39; Gn 40; Gn 41; Gn 42; Gn 43; Gn 44; Gn 45; Gn 46:28-34; Gn 47:1-26; Gn 48; Gn 50:15-26","Êx 13:19; Js 24:32; Sl 105:16-22; At 7:9-16; Hb 11:22",'José')
pessoa('moises','Moisés',G2,"Êx 1:8-22","Êx 2; Êx 3; Êx 4; Êx 5; Êx 6:1-13; Êx 7; Êx 8; Êx 9; Êx 10; Êx 11; Êx 12:1-42; Êx 13:17-22; Êx 14; Êx 15:1-21; Êx 16; Êx 17; Êx 18; Êx 19; Êx 20:1-21; Êx 24; Êx 32; Êx 33; Êx 34; Nm 12; Nm 13:1-3; Nm 13:17-33; Nm 14; Nm 16; Nm 20:1-13; Nm 21:4-9; Dt 31:1-8; Dt 34","Mt 17:1-8; Jd 1:9; At 7:20-44; Hb 3:1-6; Hb 11:23-29; Ap 15:3")
pessoa('arao','Arão',G2,"","Êx 4:14-16; Êx 4:27-31; Êx 7:1-13; Êx 17:8-13; Êx 28:1-4; Êx 32; Lv 8; Lv 10:1-7; Nm 12; Nm 17; Nm 20:22-29","Sl 106:16; Hb 5:4; Hb 7:11")
pessoa('miria','Miriã',G6,"Êx 2:1-10","Êx 15:20-21; Nm 12; Nm 20:1","Dt 24:9; Mq 6:4")
pessoa('josue','Josué',G2,"","Êx 17:8-14; Êx 24:13; Êx 33:11; Nm 13:16; Nm 14:6-10; Nm 27:15-23; Dt 31:7-8; Dt 31:23; Dt 34:9; Js 1; Js 3; Js 4; Js 5:13-15; Js 6; Js 7; Js 8; Js 10; Js 11:15-23; Js 23; Js 24","At 7:45; Hb 4:8; Hb 11:30")
pessoa('calebe','Calebe',G2,"","Nm 13:6; Nm 13:30-33; Nm 14:6-10; Nm 14:24; Nm 14:30; Js 14:6-15; Js 15:13-19","Jz 1:12-15")
pessoa('raabe','Raabe',G6,"","Js 2; Js 6:17; Js 6:22-25","Mt 1:5; Hb 11:31; Tg 2:25")
pessoa('debora','Débora',G2,"Jz 4:1-3","Jz 4:4-24; Jz 5","")
pessoa('gideao','Gideão',G2,"Jz 6:1-10","Jz 6:11-40; Jz 7; Jz 8","1Sm 12:11; Hb 11:32")
pessoa('jefte','Jefté',G2,"Jz 10:6-18","Jz 11; Jz 12:1-7","1Sm 12:11; Hb 11:32")
pessoa('sansao','Sansão',G2,"Jz 13:1","Jz 13:2-25; Jz 14; Jz 15; Jz 16","Hb 11:32")
pessoa('rute','Rute e Noemi',G6,"Jz 21:25","Rt 1; Rt 2; Rt 3; Rt 4","Mt 1:5",'Rute')
pessoa('ana','Ana, mãe de Samuel',G6,"","1Sm 1; 1Sm 2:1-11; 1Sm 2:18-21","",'Ana')
pessoa('samuel','Samuel',G3,"1Sm 1","1Sm 2:18-26; 1Sm 3; 1Sm 7; 1Sm 8; 1Sm 9:15-27; 1Sm 10:1-25; 1Sm 12; 1Sm 13:8-14; 1Sm 15; 1Sm 16:1-13; 1Sm 19:18-24; 1Sm 25:1","Sl 99:6; Jr 15:1; At 3:24; At 13:20; Hb 11:32")
pessoa('saul','Saul',G3,"1Sm 8","1Sm 9; 1Sm 10; 1Sm 11; 1Sm 13:1-14; 1Sm 15; 1Sm 16:14-23; 1Sm 18; 1Sm 19; 1Sm 24; 1Sm 26; 1Sm 28; 1Sm 31; 2Sm 1","1Cr 10:13-14; At 13:21-22")
pessoa('jonatas','Jônatas',G3,"","1Sm 14:1-46; 1Sm 18:1-4; 1Sm 19:1-7; 1Sm 20; 1Sm 23:15-18; 1Sm 31:1-2; 2Sm 1:17-27","2Sm 9")
pessoa('davi','Davi',G3,"1Sm 15:28; 1Sm 15:35","1Sm 16; 1Sm 17; 1Sm 18; 1Sm 19; 1Sm 20; 1Sm 21; 1Sm 22; 1Sm 23; 1Sm 24; 1Sm 25; 1Sm 26; 1Sm 27; 1Sm 29; 1Sm 30; 2Sm 1; 2Sm 2:1-7; 2Sm 5; 2Sm 6; 2Sm 7; 2Sm 8; 2Sm 9; 2Sm 11; 2Sm 12; 2Sm 15; 2Sm 16; 2Sm 17; 2Sm 18; 2Sm 19; 2Sm 22; 2Sm 23:1-7; 2Sm 24; 1Rs 1; 1Rs 2:1-12","Sl 51; Is 9:6-7; Jr 23:5; Mt 1:1; Mt 22:41-45; At 2:29-36; At 13:22-23; Hb 11:32; Ap 22:16")
pessoa('abigail','Abigail',G6,"","1Sm 25","")
pessoa('bate-seba','Bate-Seba',G6,"","2Sm 11; 2Sm 12:1-25; 1Rs 1:11-31; 1Rs 2:13-25","Mt 1:6",'Bate-Seba')
pessoa('salomao','Salomão',G3,"2Sm 12:24-25","1Rs 1:28-53; 1Rs 2:1-12; 1Rs 3; 1Rs 4:20-34; 1Rs 5; 1Rs 6; 1Rs 8; 1Rs 9:1-9; 1Rs 10; 1Rs 11","Ne 13:26; Mt 6:28-29; Mt 12:42")
pessoa('nata','Natã',G4,"","2Sm 7:1-17; 2Sm 12:1-25; 1Rs 1:8-45","")
pessoa('elias','Elias',G4,"1Rs 16:29-34","1Rs 17; 1Rs 18; 1Rs 19; 1Rs 21:17-29; 2Rs 1; 2Rs 2:1-18","Ml 4:5-6; Mt 11:13-14; Mt 17:1-13; Lc 1:13-17; Lc 4:25-26; Lc 9:28-36; Rm 11:2-4; Tg 5:17-18")
pessoa('jezabel','Jezabel',G6,"1Rs 16:29-31","1Rs 18:4; 1Rs 18:13; 1Rs 18:19; 1Rs 19:1-2; 1Rs 21:1-25; 2Rs 9:7-10; 2Rs 9:30-37","Ap 2:20")
pessoa('eliseu','Eliseu',G4,"1Rs 19:15-18","1Rs 19:19-21; 2Rs 2; 2Rs 3:9-20; 2Rs 4; 2Rs 5; 2Rs 6; 2Rs 7; 2Rs 8:1-15; 2Rs 9:1-3; 2Rs 13:14-21","Lc 4:27")
pessoa('jonas','Jonas',G4,"2Rs 14:25","Jn 1; Jn 2; Jn 3; Jn 4","Mt 12:39-41; Lc 11:29-32")
pessoa('oseias','Oseias',G4,"","Os 1; Os 3","Rm 9:25-26",'Oséias')
pessoa('amos','Amós',G4,"","Am 1:1; Am 7:10-17","")
pessoa('isaias','Isaías',G4,"","Is 1:1; Is 6; Is 7:1-14; Is 20; Is 36; Is 37; Is 38; Is 39","Mt 3:3; Mt 8:17; Lc 4:16-21; Jo 12:37-41; At 8:26-35")
pessoa('ezequias','Ezequias',G3,"2Rs 16:19-20","2Rs 18; 2Rs 19; 2Rs 20; 2Cr 29; 2Cr 30; 2Cr 32","Pv 25:1; Is 38:1-22")
pessoa('josias','Josias',G3,"2Rs 21:24-26","2Rs 22; 2Rs 23:1-30; 2Cr 34; 2Cr 35","Jr 22:15-16")
pessoa('hulda','Hulda',G6,"2Rs 22:8-13","2Rs 22:14-20","")
pessoa('jeremias','Jeremias',G4,"","Jr 1; Jr 20:1-18; Jr 26; Jr 36; Jr 37; Jr 38; Jr 39; Jr 40:1-6; Jr 42; Jr 43","2Cr 36:21-22; Dn 9:2; Mt 2:17-18; Mt 16:13-14")
pessoa('ezequiel','Ezequiel',G5,"2Rs 24:10-16","Ez 1; Ez 2; Ez 3; Ez 24:15-27; Ez 33:21-22; Ez 37:1-14","")
pessoa('daniel','Daniel',G5,"2Rs 24:1-2","Dn 1; Dn 2; Dn 3; Dn 4; Dn 5; Dn 6; Dn 7; Dn 8; Dn 9; Dn 10; Dn 11; Dn 12","Ez 14:14; Ez 28:3; Mt 24:15")
pessoa('ester','Ester',G6,"","Et 1; Et 2; Et 3; Et 4; Et 5; Et 6; Et 7; Et 8; Et 9; Et 10","")
pessoa('esdras','Esdras',G5,"Ed 1:1-4","Ed 7; Ed 8:15-36; Ed 9; Ed 10; Ne 8:1-12","")
pessoa('neemias','Neemias',G5,"","Ne 1; Ne 2; Ne 4; Ne 6:1-16; Ne 8:1-12; Ne 13","")
pessoa('ageu','Ageu',G5,"Ed 4:24","Ed 5:1-2; Ag 1; Ag 2; Ed 6:14","")
pessoa('joao-batista','João Batista',G7,"Is 40:3-5; Ml 3:1; Ml 4:5-6","Lc 1:5-25; Lc 1:57-80; Lc 3:1-20; Mt 3; Jo 1:19-37; Jo 3:22-30; Mt 11:2-19; Mt 14:1-12","At 19:1-5",'João')
pessoa('isabel','Isabel',G6,"","Lc 1:5-25; Lc 1:39-45; Lc 1:57-66","")
pessoa('maria','Maria, mãe de Jesus',G6,"Is 7:14","Lc 1:26-56; Mt 1:18-25; Lc 2; Mt 2:13-23; Jo 2:1-12; Mc 3:31-35; Jo 19:25-27","At 1:14",'Maria')
pessoa('jesus','Jesus',G7,"Gn 3:15; Is 7:14; Is 9:6-7; Is 53; Mq 5:2","Lc 1:26-38; Mt 1:18-25; Lc 2; Mt 2; Mt 3:13-17; Mt 4; Jo 2:1-11; Jo 3:1-21; Jo 4:1-42; Mt 5; Mt 6; Mt 7; Mc 4:35-41; Mc 5:21-43; Mt 14:13-33; Mt 16:13-28; Mt 17:1-13; Jo 11:1-46; Mt 21:1-17; Mt 24; Mt 26; Mt 27; Mt 28; Lc 24:13-53; At 1:1-11","Hb 4:14-16; Hb 8:1-2; Ap 1:12-18; Ap 22:12-16")
pessoa('marta-maria','Marta e Maria de Betânia',G6,"","Lc 10:38-42; Jo 11:1-45; Jo 12:1-8","",'Marta')
pessoa('lazaro','Lázaro',G7,"","Jo 11:1-46; Jo 12:1-11","")
pessoa('nicodemos','Nicodemos',G7,"","Jo 3:1-21; Jo 7:45-52; Jo 19:38-42","")
pessoa('zaqueu','Zaqueu',G7,"","Lc 19:1-10","")
pessoa('madalena','Maria Madalena',G6,"","Lc 8:1-3; Mc 15:40-47; Mc 16:1-11; Jo 19:25; Jo 20:1-18","",'Madalena')
pessoa('pedro','Pedro',G7,"","Mt 4:18-20; Lc 5:1-11; Mt 14:22-33; Mt 16:13-23; Mt 17:1-8; Jo 13:1-11; Mt 26:31-35; Lc 22:54-62; Jo 21:1-19; At 2; At 3; At 4:1-22; At 5:12-42; At 9:32-43; At 10; At 11:1-18; At 12:1-19; At 15:6-11","Gl 2:11-14; 1Pe 1:1-2; 2Pe 1:12-15")
pessoa('joao','João, o apóstolo',G7,"","Mt 4:21-22; Mc 3:17; Lc 9:51-56; Mc 10:35-45; Jo 13:21-26; Jo 19:25-27; Jo 20:1-10; Jo 21:20-24; At 3:1-11; At 4:13-20; At 8:14-17","Gl 2:9; Ap 1:1-11",'João')
pessoa('estevao','Estêvão',G7,"At 6:1-7","At 6:8-15; At 7; At 8:1-2","At 22:20")
pessoa('paulo','Paulo',G7,"At 7:57-60","At 8:1-3; At 9:1-31; At 11:25-30; At 13; At 14; At 15:36-41; At 16; At 17; At 18; At 19; At 20; At 21:17-40; At 22; At 23; At 24; At 25; At 26; At 27; At 28","2Co 11:22-33; Gl 1:11-24; Fp 3:4-14; 2Tm 4:6-8",'Paulo')
pessoa('barnabe','Barnabé',G7,"","At 4:36-37; At 9:26-27; At 11:22-30; At 13:1-3; At 14:12-14; At 15:1-2; At 15:36-41","1Co 9:6; Gl 2:1-13")
pessoa('dorcas','Dorcas (Tabita)',G6,"","At 9:36-42","",'Dorcas')
pessoa('lidia','Lídia',G6,"","At 16:11-15; At 16:40","")
pessoa('priscila','Priscila e Áquila',G6,"","At 18:1-3; At 18:18-26","Rm 16:3-5; 1Co 16:19; 2Tm 4:19",'Priscila')
pessoa('timoteo','Timóteo',G7,"","At 16:1-5; At 17:14-15; 1Co 4:17; Fp 2:19-22","1Tm 1:1-3; 2Tm 1:1-5; 2Tm 3:14-15; 2Tm 4:9-13")
json.dump({'grupos':[G0,G1,G2,G3,G4,G5,G6,G7],'pessoas':P}, open(W+'data/personagens.json','w'), ensure_ascii=False, separators=(',',':'))
print(len(P), sum(len(x['p']) for x in P))
# conferência: nos trechos da vida, o nome aparece no texto?
def norm(t): return unicodedata.normalize('NFD',t.lower()).encode('ascii','ignore').decode()
V={}
for x in P:
    for b,c1,v1,c2,v2,f in x['p']:
        if f!=1: continue
        vs=[]
        for v in (1,):
            pass
        if b not in V: V[b]=json.load(open(W+f'data/v/ALM1911/{b}.json'))
        txt=''
        for c in range(c1,c2+1):
            a=v1 if c==c1 else 1; z=v2 if c==c2 else len(V[b][c-1])
            txt+=' '.join(V[b][c-1][a-1:z])
        nomes=[norm(n) for n in re.split(r'[ ,()]+', x['n']) if len(n)>2 and n not in ('mãe','de','Jesus','Samuel','Betânia','apóstolo','Egito','Tabita')]
        if not any(n[:5] in norm(txt) for n in nomes) and 'jesus' not in x['id']:
            print('SEM NOME:', x['id'], L[b-1]['abrev'], c1, v1, '-', c2, v2, '|', txt[:90])
