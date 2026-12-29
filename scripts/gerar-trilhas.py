import json, re
L = json.load(open('/home/claude/biblia-app/www/data/livros.json'))
AB = {l['abrev'].lower().replace(' ', ''): l['id'] for l in L}
def ref(s):
    m = re.match(r'^(\d?\s?[A-Za-zÀ-ú]+)\s+(\d+):(\d+)(?:-(\d+))?$', s.strip())
    ab = m.group(1).lower().replace(' ', '')
    b = AB[ab]; c, v = int(m.group(2)), int(m.group(3)); v2 = int(m.group(4) or v)
    caps = L[b-1]['caps']; assert c <= len(caps) and v2 <= caps[c-1] and v <= v2, s
    return [b, c, v, v2]
T = []
TIT = {'cananeus': 'Os amorreus e as nações de Canaã', 'diluvio': 'O dilúvio', 'sodoma': 'Sodoma e Gomorra', 'egito': 'As pragas do Egito', 'amalequitas': 'Amaleque', 'exilio': 'O cativeiro da Babilônia', 'uza': 'Uzá e a arca', 'ananias': 'Ananias e Safira', 'saul': 'Saul rejeitado', 'sabado': 'O sábado', 'mortos': 'Os mortos e a ressurreição', 'santuario': 'O santuário e o juízo', 'profecias': 'As profecias de Daniel e Apocalipse', 'conflito': 'A batalha no céu: o dragão e a serpente', 'volta': 'A vinda do Senhor', 'fim-mal': 'O fim dos ímpios', 'saude': 'O corpo, templo do Espírito Santo', 'dizimo': 'Os dízimos e as ofertas', 'lei-graca': 'A lei e a graça', 'tres-anjos': 'Os três anjos de Apocalipse 14', 'batismo': 'O batismo', 'profecia-dom': 'Os profetas e a profecia'}
def trilha(id, tipo, titulo, pergunta, passos):
    # no app só entram a referência e o texto da Bíblia: sem frases minhas (as notas ficam aqui só como guia de quem monta)
    T.append({'id': id, 'tipo': tipo, 't': TIT[id], 's': [[*ref(r), ''] for r, n in passos]})

# ---------------- CONTEXTO (passagens difíceis) ----------------
trilha('cananeus', 'contexto', 'Por que Deus julgou os povos de Canaã?', 'Deus mandou destruir as nações de Canaã. Por quê?', [
 ('Gn 15:13-16', 'Deus espera 400 anos: a maldade dos amorreus ainda não estava completa'),
 ('Lv 18:21-25', 'O que aqueles povos faziam: filhos queimados a Moloque e outras abominações'),
 ('Lv 18:26-28', 'A terra "vomitou" os moradores por causa disso'),
 ('Dt 12:29-31', 'Queimavam até os filhos e as filhas aos seus deuses'),
 ('Dt 18:9-12', 'Feitiçaria, adivinhação e consulta aos mortos'),
 ('Dt 9:4-5', 'Não por justiça de Israel, mas pela maldade daquelas nações'),
 ('Dt 20:16-18', 'Para que não ensinassem as suas abominações'),
 ('Êx 23:28-30', 'O plano era expulsar, pouco a pouco'),
 ('Js 2:8-13', 'Raabe ouviu do Deus de Israel e creu'),
 ('Js 6:22-25', 'Raabe e sua família foram salvas'),
 ('Js 11:19-20', 'Só os gibeonitas fizeram paz'),
 ('Jz 2:1-3', 'Israel não obedeceu, e aqueles povos viraram laço'),
 ('Sl 106:34-38', 'Israel copiou: sacrificou os filhos aos ídolos de Canaã'),
 ('2Rs 21:9-11', 'Manassés fez pior que os amorreus'),
 ('Ez 18:23', 'Deus não tem prazer na morte do ímpio'),
 ('2Pe 3:9', 'Deus é paciente, não quer que ninguém se perca'),
])
trilha('diluvio', 'contexto', 'Por que o dilúvio?', 'Por que Deus mandou o dilúvio?', [
 ('Gn 6:5-7', 'A maldade do homem era grande na terra'),
 ('Gn 6:11-13', 'A terra estava cheia de violência'),
 ('Gn 6:3', 'Deus deu tempo: 120 anos'),
 ('Gn 6:8-9', 'Noé achou graça'),
 ('Hb 11:7', 'Noé creu e preparou a arca'),
 ('2Pe 2:5', 'Noé, pregador da justiça'),
 ('1Pe 3:20', 'A paciência de Deus esperava nos dias de Noé'),
 ('Gn 9:11-15', 'A promessa e o arco'),
 ('Mt 24:37-39', 'Assim será a vinda do Filho do Homem'),
])
trilha('sodoma', 'contexto', 'Por que Sodoma foi destruída?', 'Por que Deus destruiu Sodoma e Gomorra?', [
 ('Gn 18:20-21', 'O clamor contra Sodoma era grande'),
 ('Gn 18:23-32', 'Abraão intercede: se houver dez justos'),
 ('Gn 19:4-5', 'O que os homens da cidade queriam fazer'),
 ('Gn 19:12-16', 'Deus tira Ló e a família'),
 ('Ez 16:49-50', 'Soberba, fartura, descaso com o pobre e abominação'),
 ('2Pe 2:6-8', 'Exemplo para os que vivessem impiamente'),
 ('Jd 1:7', 'Prostituição e vícios contra a natureza'),
 ('Lc 17:28-32', 'Lembrai-vos da mulher de Ló'),
])
trilha('egito', 'contexto', 'Por que as pragas no Egito?', 'Por que Deus mandou as pragas no Egito?', [
 ('Êx 1:13-14', 'Israel escravizado com dureza'),
 ('Êx 1:22', 'Faraó manda matar os meninos'),
 ('Êx 3:7-9', 'Deus viu a aflição do seu povo'),
 ('Êx 5:1-2', 'Faraó: "Quem é o Senhor?"'),
 ('Êx 7:3-5', 'Para que os egípcios saibam que Ele é o Senhor'),
 ('Êx 8:15', 'Faraó endureceu o coração'),
 ('Êx 9:14-16', 'Para mostrar o seu poder e o seu nome'),
 ('Êx 12:12', 'Juízo sobre os deuses do Egito'),
 ('Êx 12:38', 'Um grande número de outros povos saiu junto'),
 ('Rm 9:17', 'Paulo lembra Faraó'),
])
trilha('amalequitas', 'contexto', 'Por que Deus julgou os amalequitas?', 'Por que Deus mandou destruir Amaleque?', [
 ('Êx 17:8-16', 'Amaleque ataca Israel no deserto'),
 ('Dt 25:17-19', 'Atacaram os fracos e cansados, sem temor de Deus'),
 ('Nm 24:20', 'A profecia sobre Amaleque'),
 ('1Sm 15:1-3', 'A ordem a Saul'),
 ('1Sm 15:6', 'Os queneus, que foram bondosos, foram avisados para sair'),
 ('1Sm 15:18-23', 'Saul desobedece: obedecer é melhor que sacrificar'),
])
trilha('exilio', 'contexto', 'Por que o povo foi levado para a Babilônia?', 'Por que Deus deixou Israel ir para o exílio?', [
 ('Lv 26:33-35', 'O aviso: a terra descansaria os seus sábados'),
 ('2Rs 17:13-18', 'Israel (norte) não ouviu os profetas'),
 ('Jr 7:23-26', 'Mandei profetas, e não ouviram'),
 ('Jr 25:8-11', 'Setenta anos na Babilônia'),
 ('2Cr 36:14-16', 'Zombaram dos mensageiros de Deus'),
 ('2Cr 36:20-21', 'A terra guardou os seus sábados'),
 ('Jr 29:10-11', 'Planos de paz e de esperança'),
 ('Dn 9:2-11', 'Daniel lê Jeremias e confessa os pecados do povo'),
 ('Ed 1:1-3', 'Ciro manda voltar'),
])
trilha('uza', 'contexto', 'Por que Uzá morreu ao tocar na arca?', 'Por que Uzá morreu?', [
 ('Nm 4:15', 'A regra: não tocar nas coisas santas'),
 ('Nm 7:9', 'A arca era levada nos ombros'),
 ('2Sm 6:3-7', 'Levaram a arca num carro novo, e Uzá a tocou'),
 ('1Cr 15:2', 'Davi entende: só os levitas carregam a arca'),
 ('1Cr 15:13-15', 'Não buscamos a Deus como Ele mandou'),
])
trilha('ananias', 'contexto', 'Por que Ananias e Safira morreram?', 'Por que Ananias e Safira morreram?', [
 ('At 4:32-35', 'A igreja repartia tudo'),
 ('At 4:36-37', 'Barnabé vende um campo'),
 ('At 5:1-4', 'Mentiram ao Espírito Santo'),
 ('At 5:5-11', 'O temor de Deus veio sobre a igreja'),
])
trilha('saul', 'contexto', 'Por que Deus rejeitou Saul?', 'Por que Saul perdeu o reino?', [
 ('1Sm 13:8-14', 'Saul oferece o sacrifício sem esperar Samuel'),
 ('1Sm 15:22-23', 'Obedecer é melhor do que sacrificar'),
 ('1Sm 16:7', 'Deus vê o coração'),
 ('1Sm 28:6-7', 'Saul procura uma médium'),
 ('1Cr 10:13-14', 'Morreu pela sua infidelidade'),
])

# ---------------- DOUTRINA (leitura adventista, só versos) ----------------
trilha('sabado', 'doutrina', 'O sábado', 'O que a Bíblia diz sobre o sábado?', [
 ('Gn 2:1-3', 'Deus descansa, abençoa e santifica o sétimo dia'),
 ('Êx 16:23-30', 'O maná: o sábado antes da lei no Sinai'),
 ('Êx 20:8-11', 'O quarto mandamento'),
 ('Dt 5:12-15', 'Lembrança da libertação'),
 ('Êx 31:13-17', 'Sinal perpétuo entre Deus e o seu povo'),
 ('Ez 20:12', 'Sinal entre Deus e o seu povo'),
 ('Ez 20:20', 'Santificai os meus sábados'),
 ('Is 56:6-7', 'Também para os estrangeiros'),
 ('Is 58:13-14', 'Chamar o sábado de deleitoso'),
 ('Mc 2:27-28', 'Feito por causa do homem; Jesus é Senhor do sábado'),
 ('Mt 12:10-12', 'É lícito fazer o bem no sábado'),
 ('Lc 4:16', 'Jesus ia à sinagoga no sábado, como de costume'),
 ('Lc 23:54-56', 'As mulheres descansam no sábado, conforme o mandamento'),
 ('At 13:42-44', 'Gentios ouvem a Palavra no sábado'),
 ('At 16:13', 'Paulo à beira do rio no sábado'),
 ('Hb 4:4-9', 'Resta um repouso sabático para o povo de Deus'),
 ('Is 66:22-23', 'De sábado em sábado, na nova terra'),
])
trilha('mortos', 'doutrina', 'O estado dos mortos', 'O que acontece quando a pessoa morre?', [
 ('Gn 2:7', 'Pó da terra + fôlego de vida = alma vivente'),
 ('Gn 3:19', 'Ao pó tornarás'),
 ('Ec 12:7', 'O pó volta à terra e o espírito (fôlego) volta a Deus'),
 ('Sl 146:3-4', 'No mesmo dia perecem os seus pensamentos'),
 ('Ec 9:5-6', 'Os mortos não sabem coisa nenhuma'),
 ('Ec 9:10', 'Na sepultura não há obra nem conhecimento'),
 ('Sl 115:17', 'Os mortos não louvam ao Senhor'),
 ('Jó 14:10-12', 'O homem deita-se e não se levanta, até o céu passar'),
 ('Jó 19:25-27', 'Jó espera ver a Deus na ressurreição'),
 ('Jo 11:11-14', 'Jesus chama a morte de sono'),
 ('Dn 12:2', 'Os que dormem no pó despertarão'),
 ('Dn 12:13', 'Descansarás, e te levantarás no fim dos dias'),
 ('Jo 5:28-29', 'Todos os que estão nos sepulcros ouvirão a sua voz'),
 ('1Ts 4:13-17', 'Os mortos em Cristo ressuscitarão primeiro'),
 ('1Co 15:51-55', 'A imortalidade é dada na ressurreição'),
 ('1Tm 6:15-16', 'Só Deus tem a imortalidade'),
])
trilha('santuario', 'doutrina', 'O santuário e o juízo', 'O que é o santuário e o juízo?', [
 ('Êx 25:8-9', 'Façam-me um santuário, conforme o modelo'),
 ('Êx 25:40', 'Conforme o modelo mostrado no monte'),
 ('Lv 16:15-16', 'O Dia da Expiação: a purificação do santuário'),
 ('Lv 16:29-30', 'Um dia de juízo para o povo'),
 ('Dn 8:13-14', 'Até 2.300 tardes e manhãs; o santuário será purificado'),
 ('Dn 9:24-27', 'As 70 semanas e o Messias'),
 ('Dn 7:9-10', 'O juízo assentou-se e os livros foram abertos'),
 ('Hb 8:1-5', 'O verdadeiro santuário está no céu; o terrestre era sombra'),
 ('Hb 9:11-12', 'Cristo entrou com o seu próprio sangue'),
 ('Hb 9:23-24', 'As coisas celestiais também são purificadas'),
 ('Hb 10:19-22', 'Entrada no santuário pelo sangue de Jesus'),
 ('Hb 4:14-16', 'Temos um grande Sumo Sacerdote'),
 ('Ap 11:19', 'O templo de Deus no céu foi aberto'),
 ('Ap 8:3-5', 'O incenso e as orações diante do altar no céu'),
 ('Ap 14:6-7', 'Chegou a hora do seu juízo'),
])
trilha('profecias', 'doutrina', 'As profecias de Daniel e Apocalipse', 'Como entender as profecias de tempo?', [
 ('Nm 14:34', 'Um dia por um ano'),
 ('Ez 4:6', 'Um dia por um ano'),
 ('Dn 2:31-35', 'A estátua: ouro, prata, bronze, ferro e barro'),
 ('Dn 2:36-45', 'Os reinos, e a pedra: o reino de Deus'),
 ('Dn 7:1-8', 'Os quatro animais e o chifre pequeno'),
 ('Dn 7:17-18', 'Os animais são reinos'),
 ('Dn 7:23-27', 'O chifre pequeno muda os tempos e a lei'),
 ('Dn 8:20-21', 'Média e Pérsia; Grécia'),
 ('Dn 9:25-26', 'Até o Ungido, o Príncipe'),
 ('Ap 12:6', 'A mulher no deserto: 1.260 dias'),
 ('Ap 12:14', 'Um tempo, tempos e metade de um tempo'),
 ('Ap 13:1-8', 'A besta do mar'),
 ('Ap 13:11-17', 'A besta da terra e a marca'),
])
trilha('conflito', 'doutrina', 'O grande conflito', 'De onde veio o mal?', [
 ('Is 14:12-14', 'Lúcifer quis ser como o Altíssimo'),
 ('Ez 28:12-17', 'Perfeito até que se achou nele iniquidade'),
 ('Ap 12:7-9', 'Houve batalha no céu'),
 ('Gn 3:1-5', 'A serpente engana Eva'),
 ('Gn 3:15', 'A primeira promessa do Salvador'),
 ('Jó 1:6-12', 'Satanás acusa Jó diante de Deus'),
 ('1Pe 5:8', 'O diabo anda em derredor'),
 ('Jo 12:31-32', 'O príncipe deste mundo será expulso'),
 ('Hb 2:14', 'Pela morte, destruiu o que tinha o império da morte'),
 ('Ap 12:17', 'O dragão contra os que guardam os mandamentos'),
 ('Rm 16:20', 'Em breve Deus esmagará Satanás'),
 ('Ap 20:10', 'O fim do diabo'),
])
trilha('volta', 'doutrina', 'A volta de Jesus', 'Como será a volta de Jesus?', [
 ('Jo 14:1-3', 'Virei outra vez'),
 ('At 1:9-11', 'Assim como o vistes subir'),
 ('Mt 24:23-27', 'Não acrediteis em falsos cristos; como o relâmpago'),
 ('Mt 24:30-31', 'Todos verão, com poder e grande glória'),
 ('Ap 1:7', 'Todo olho o verá'),
 ('1Ts 4:16-17', 'Os mortos ressuscitam, e os vivos são arrebatados'),
 ('1Co 15:51-52', 'Num abrir e fechar de olhos'),
 ('2Ts 1:7-10', 'Quando o Senhor Jesus se manifestar do céu'),
 ('Hb 9:28', 'Aparecerá segunda vez, para salvação'),
 ('Tt 2:13', 'A bendita esperança'),
 ('Ap 22:12', 'Eis que venho sem demora'),
])
trilha('fim-mal', 'doutrina', 'O fim do mal', 'O que acontece com os ímpios no fim?', [
 ('Rm 6:23', 'O salário do pecado é a morte'),
 ('Jo 3:16', 'Para que não pereça, mas tenha a vida eterna'),
 ('Sl 37:10', 'O ímpio não existirá mais'),
 ('Sl 37:20', 'Os ímpios perecerão, em fumaça se desfarão'),
 ('Ml 4:1-3', 'Não lhes deixará nem raiz nem ramo'),
 ('Jr 4:23-26', 'A terra assolada e vazia'),
 ('1Co 6:2-3', 'Os santos julgarão o mundo'),
 ('Ap 20:7-9', 'Desceu fogo do céu e os consumiu'),
 ('Ez 28:18-19', 'O querubim caído vira cinza'),
 ('Ap 20:14-15', 'A segunda morte'),
 ('Na 1:9', 'A angústia não se levantará duas vezes'),
 ('Ap 21:1-4', 'Não haverá mais morte, nem pranto, nem dor'),
])
trilha('saude', 'doutrina', 'O corpo e a saúde', 'O que a Bíblia diz sobre saúde e alimentação?', [
 ('Gn 1:29', 'O alimento dado no princípio'),
 ('Lv 11:2-3', 'Animais limpos da terra'),
 ('Lv 11:9-10', 'Peixes com barbatanas e escamas'),
 ('Gn 7:2', 'Limpos e imundos já antes da lei'),
 ('Dn 1:8', 'Daniel não quis contaminar-se'),
 ('Dn 1:12-15', 'Dez dias de legumes e água'),
 ('Pv 20:1', 'O vinho é escarnecedor'),
 ('1Co 6:19-20', 'O corpo é templo do Espírito Santo'),
 ('1Co 10:31', 'Comer e beber para a glória de Deus'),
 ('Rm 12:1-2', 'O corpo como sacrifício vivo'),
 ('3Jo 1:2', 'Que tenhas saúde, assim como a tua alma'),
])
trilha('dizimo', 'doutrina', 'O dízimo e as ofertas', 'O que a Bíblia diz sobre o dízimo?', [
 ('Gn 14:18-20', 'Abraão dá o dízimo'),
 ('Gn 28:20-22', 'Jacó promete o dízimo'),
 ('Lv 27:30', 'O dízimo é santo ao Senhor'),
 ('Ml 3:8-10', 'Trazei todos os dízimos'),
 ('Mt 23:23', 'Jesus: "sem omitir aquelas"'),
 ('1Co 9:13-14', 'Os que anunciam o evangelho vivem do evangelho'),
 ('2Co 9:6-7', 'Deus ama quem dá com alegria'),
])
trilha('lei-graca', 'doutrina', 'A lei e a graça', 'Se somos salvos pela graça, ainda guardamos a lei?', [
 ('Ef 2:8-10', 'Salvos pela graça, para as boas obras'),
 ('Rm 3:20', 'Pela lei vem o conhecimento do pecado'),
 ('Êx 20:1-17', 'Os Dez Mandamentos'),
 ('Sl 40:7-8', 'A tua lei está dentro do meu coração'),
 ('Rm 3:28', 'Justificados pela fé'),
 ('Rm 3:31', 'A fé não anula a lei; ela a confirma'),
 ('Rm 7:12', 'A lei é santa'),
 ('Mt 5:17-19', 'Não vim abolir a lei'),
 ('Jo 14:15', 'Se me amais, guardareis os meus mandamentos'),
 ('Tg 2:10-12', 'Quem tropeça num só ponto'),
 ('1Jo 5:3', 'Os seus mandamentos não são pesados'),
 ('Ap 14:12', 'Guardam os mandamentos de Deus e a fé de Jesus'),
])
trilha('tres-anjos', 'doutrina', 'As três mensagens angélicas', 'O que são as mensagens dos três anjos?', [
 ('Ap 14:6-7', '1º anjo: temei a Deus, adorai o Criador'),
 ('Êx 20:11', 'O Criador do céu, da terra e do mar'),
 ('Ap 14:8', '2º anjo: caiu Babilônia'),
 ('Ap 18:1-4', 'Saí dela, povo meu'),
 ('Ap 14:9-11', '3º anjo: o aviso sobre a besta e a sua marca'),
 ('Ap 14:12', 'Os que guardam os mandamentos e a fé de Jesus'),
 ('Ec 12:13-14', 'Teme a Deus e guarda os seus mandamentos'),
 ('Ap 14:14-16', 'A colheita: a volta de Jesus'),
])
trilha('batismo', 'doutrina', 'O batismo', 'Como é o batismo na Bíblia?', [
 ('Mt 3:13-17', 'Jesus é batizado no rio Jordão'),
 ('Jo 3:23', 'Ali havia muitas águas'),
 ('Mt 28:19-20', 'Ensinai e batizai'),
 ('Mc 16:16', 'Quem crer e for batizado'),
 ('At 2:38', 'Arrependei-vos e cada um seja batizado'),
 ('At 8:36-39', 'Desceram ambos à água'),
 ('At 22:16', 'Levanta-te e batiza-te'),
 ('Gl 3:27', 'Revestidos de Cristo pelo batismo'),
 ('Rm 6:3-5', 'Sepultados com Ele e ressuscitados'),
 ('Cl 2:12', 'Sepultados com Ele no batismo'),
])
trilha('profecia-dom', 'doutrina', 'O dom de profecia', 'Deus ainda fala por profetas?', [
 ('Am 3:7', 'Deus revela os seus segredos aos profetas'),
 ('Nm 12:6', 'Em visão e em sonho'),
 ('2Cr 20:20', 'Crede nos seus profetas e prosperareis'),
 ('Jl 2:28-29', 'Derramarei o meu Espírito; profetizarão'),
 ('1Co 12:28', 'Deus pôs profetas na igreja'),
 ('Ef 4:11-13', 'Até que todos cheguemos à unidade'),
 ('1Ts 5:20-21', 'Não desprezeis as profecias; examinai tudo'),
 ('Is 8:20', 'À lei e ao testemunho'),
 ('Ap 12:17', 'O testemunho de Jesus'),
 ('Ap 19:10', 'O testemunho de Jesus é o espírito de profecia'),
 ('Ap 22:8-9', 'O anjo: sou conservo dos profetas'),
 ('Mt 7:15-20', 'Pelos frutos os conhecereis'),
])
json.dump(T, open('/home/claude/biblia-app/www/data/trilhas.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(T), sum(len(t['s']) for t in T))
