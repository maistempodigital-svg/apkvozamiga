
// ---------- TOUR (ensina cada função, com texto e voz) ----------
// Cada passo destaca UMA parte da tela. Passo sem "alvo" aparece no centro.
// Se a parte não existir naquele momento (ex.: ainda não tem plano), o passo é pulado.
let tourAtivo = null; // { passos, i, origem, contexto }
const porTexto = (sel, txt) => () => [...document.querySelectorAll(sel)].find((e) => e.textContent.includes(txt)) || null;
const cartaoDe = (txt) => () => [...document.querySelectorAll('#conteudo .cartao h3')].find((h) => h.textContent.includes(txt))?.closest('.cartao') || null;
async function esperarEl(sel, ms = 2500) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const e = typeof sel === 'function' ? sel() : document.querySelector(sel); if (e) return e; await new Promise((r) => setTimeout(r, 80)); }
  return null;
}
const TV = { // levar até cada tela
  inicio: async () => { if ($('#painel').hidden === false) fecharPainel(); limparSelecao(); if (aba !== 'inicio' || navLivro) { navLivro = null; navCap = null; irAba('inicio', { semPilha: true }); } await esperarEl('.bloco'); },
  livro: async () => { if (!$('#painel').hidden) fecharPainel(); const b = navLivro || E.pos.b || 1; if (!(aba === 'inicio' && navLivro === b && !navCap)) { navLivro = b; navCap = null; irAba('inicio', { semPilha: true }); } await esperarEl('.grade-caps button'); },
  ler: async () => { if (!$('#painel').hidden) fecharPainel(); if (aba !== 'ler') irAba('ler', { semPilha: true }); await esperarEl('.vers'); },
  aba: (a, sel) => async () => { if (!$('#painel').hidden) fecharPainel(); limparSelecao(); if (aba !== a) irAba(a, { semPilha: true }); await esperarEl(sel || '#conteudo > *'); },
  selecionar: async () => {
    if (!$('#painel').hidden) fecharPainel();
    if (aba !== 'ler') irAba('ler', { semPilha: true });
    const v1 = await esperarEl('.vers'); if (!v1) return;
    if (!selec) { const vis = [...document.querySelectorAll('.vers')].find((x) => { const r = x.getBoundingClientRect(); return r.top > 120 && r.bottom < innerHeight - 200; }) || v1; tocarVersiculo(E.pos.b, E.pos.c, +vis.dataset.v); }
    await esperarEl('#barraSel.aberta');
  },
  painel: (tab) => async () => { await TV.selecionar(); if (!selec) return; tabPainel = tab; if ($('#painel').hidden) abrirPainel(desenharPainel); else await desenharPainel(); await esperarEl('#painel .tabs'); },
  mais: async () => { if (!$('#painel .grade-mais')) { if (!$('#painel').hidden) fecharPainel(); abrirPainel(desenharMais); } await esperarEl('#painel .grade-mais'); },
  papel: (b, c) => async () => { papelNav = { b, c }; if ($('#painel').hidden) abrirPainel(desenharPapel); else desenharPapel(); await esperarEl('#painel .bolinha'); },
  genero: async () => { await TV.aba('progresso', '.caixa-genero')(); if (!document.querySelector('.gaveta')) document.querySelector('.caixa-genero')?.click(); await esperarEl('.gaveta'); },
  fecharGenero: async () => { document.querySelector('.gaveta .fechar-x')?.click(); },
};
const PASSOS = {
  menu: [
    { alvo: '[data-aba="dia"]', t: '☀️ Verso do dia', x: 'Um versículo novo por dia, com temas que se revezam. Dá para ler o capítulo, guardar ou enviar.' },
    { alvo: '[data-aba="marcas"]', t: '🖍️ Marcar', x: 'O seu marca-texto: crie marcações, como o sermão de domingo, com título, descrição e cor, e guarde versículos nelas.' },
    { alvo: '[data-aba="inicio"]', t: '📖 Bíblia', x: 'O botão do meio leva a todos os livros da Bíblia. Toque nele a qualquer momento para voltar aos livros.' },
    { alvo: '[data-aba="progresso"]', t: '📈 Progresso', x: 'O seu progresso: plano de leitura, Bíblia de papel, livros por gênero e os relatórios de tempo.' },
    { alvo: '[data-aba="mais"]', t: '☰ Mais', x: 'As outras telas: tempo e apps, Bíblia de papel, versos ligados, busca, ajustes e este tour.' },
  ],
  topo: [
    { alvo: '#btnLivro', t: 'Ir para um livro', x: 'Toque no título para ir direto a qualquer livro e capítulo.' },
    { alvo: '#btnTema', t: 'Claro ou escuro', x: 'Troca entre o modo claro e o modo escuro.' },
    { alvo: '#btnVersao', t: 'Versão da Bíblia', x: 'Mostra a versão que você está lendo. Toque para trocar. A Bíblia Livre é a oficial do app.' },
    { alvo: '#btnBusca', t: 'Buscar', x: 'Procure uma palavra, como graça ou pastor, ou uma referência, como João 3:16.' },
    { alvo: '#btnAjustes', t: 'Ajustes', x: 'Tamanho da letra, jeito de ler, voz, lembretes, tempo, backup e mais.' },
  ],
  inicio: [
    { prep: TV.inicio, alvo: '.ultimos', t: '🕘 Últimos lidos', x: 'Toque para voltar exatamente onde você estava.' },
    { prep: TV.inicio, alvo: '.cartao-terminar', t: 'Termine o capítulo', x: 'Quando você lê só uma parte, o app mostra quanto falta para terminar e ir para o próximo.' },
    { prep: TV.inicio, alvo: '.plano-hoje', t: '📅 Meta de hoje', x: 'A meta do seu plano: quanto já leu, atrasados de ontem e capítulos rápidos para hoje.' },
    { prep: TV.inicio, alvo: '.botao-papel', t: '✍️ Li na minha Bíblia', x: 'Leu na Bíblia de papel? Marque aqui os versículos. Conta no progresso e no tempo.' },
    { prep: TV.inicio, alvo: '.continuar', t: 'Continuar', x: 'Continue de onde parou. Mostra quantos versículos faltam no capítulo.' },
    { prep: TV.inicio, alvo: '.genero', t: 'Livros por gênero', x: 'Os livros estão separados por gênero, cada um com a sua cor: Lei, Históricos, Poesia, Profetas, Evangelhos e outros.' },
    { prep: TV.inicio, alvo: '.bloco', t: 'Um livro', x: 'Toque num livro para ver os capítulos.' },
    { prep: TV.inicio, alvo: '.bloco', t: 'Segure para opções', x: 'Segure o dedo num livro para marcar o livro todo como lido, continuar ou ouvir.' },
  ],
  livro: [
    { prep: TV.livro, alvo: '.voltar', t: 'Voltar', x: 'Volta para todos os livros.' },
    { prep: TV.livro, alvo: '.cartao.intro', t: 'Sobre o livro', x: 'O tema, quem escreveu, quando e um versículo-chave do livro.' },
    { prep: TV.livro, alvo: '.grade-caps button[data-c="1"]', t: 'Abrir um capítulo', x: 'Toque num número para abrir o capítulo. Os dourados você já leu.' },
    { prep: TV.livro, alvo: '.grade-caps button[data-c="2"]', t: 'Marcar vários', x: 'Segure o dedo num número para marcar vários capítulos: depois toque nos outros e use Marcar como lidos.' },
  ],
  ler: [
    { prep: TV.ler, alvo: '.cap-titulo', t: 'O capítulo', x: 'Livro, capítulo e versão. Deslize o dedo para o lado para mudar de capítulo.' },
    { prep: TV.ler, alvo: '.pilula-plano', t: 'Seu plano', x: 'Quanto você já leu hoje e quanto falta. Toque para ver o plano.' },
    { prep: TV.ler, alvo: '#cronometro', t: '⏱ Cronômetro', x: 'Conta o tempo que você passa lendo hoje. Toque para ver os relatórios.' },
    { prep: TV.ler, alvo: '.topo-cap [aria-label="Capítulo anterior"]', t: 'Anterior', x: 'Vai para o capítulo anterior.' },
    { prep: TV.ler, alvo: '.topo-cap .btn:not(.fantasma)', t: 'Marcar como lido', x: 'Marque o capítulo como lido. Conta no progresso, no plano e na sequência de dias.' },
    { prep: TV.ler, alvo: '.topo-cap [aria-label="Ouvir capítulo"]', t: '🔊 Ouvir', x: 'O app lê o capítulo em voz alta. Dá para pausar e mudar a velocidade da voz nos ajustes.' },
    { prep: TV.ler, alvo: '.topo-cap [aria-label="Próximo capítulo"]', t: 'Próximo', x: 'Vai para o próximo capítulo.' },
    { prep: TV.ler, alvo: 'details.intro', t: 'Sobre o livro', x: 'No capítulo 1 aparece um resumo do livro. Toque para abrir.' },
    { prep: TV.ler, alvo: '.indice-cap', t: 'Neste capítulo', x: 'Os assuntos do capítulo. Toque num deles para ir direto.' },
    { prep: TV.ler, alvo: '.secao', t: 'Caixinhas', x: 'Cada caixinha é um assunto do capítulo, com título, para ler aos poucos.' },
    { prep: TV.ler, alvo: '.btn-caixinha', t: 'Li esta parte', x: 'Leu só esta caixinha? Toque aqui. O app guarda, conta no relatório e lembra você de terminar depois.' },
    { prep: TV.ler, alvo: '.palavra', t: 'Palavras explicadas', x: 'Palavras sublinhadas têm explicação. Toque para ver o significado.' },
    { prep: TV.ler, alvo: '.vers .par', t: '∥ Passagem parecida', x: 'Este sinal mostra que o mesmo fato aparece em outro lugar, como nos outros Evangelhos.' },
    { prep: TV.ler, alvo: '.vers', t: 'Tocar no versículo', x: 'Toque num versículo para selecionar. Pode tocar em vários de uma vez.' },
  ],
  selecao: [
    { prep: TV.selecionar, alvo: '#barraSel .barra-topo', t: 'Selecionados', x: 'Quantos versículos você escolheu. O X limpa a seleção.' },
    { prep: TV.selecionar, alvo: porTexto('#barraSel .barra-acoes button', 'Estudar'), t: '📖 Estudar', x: 'Abre o estudo: outras versões, palavras, versos ligados e a sua nota.' },
    { prep: TV.selecionar, alvo: porTexto('#barraSel .barra-acoes button', 'Parecidos'), t: '✨ Parecidos', x: 'Passagens parecidas e referências cruzadas sobre o mesmo assunto.' },
    { prep: TV.selecionar, alvo: porTexto('#barraSel .barra-acoes button', 'Marcar'), t: '🖍️ Marcar', x: 'Guarda no marca-texto. Com uma marcação ativa, com raio, marca direto num toque.' },
    { prep: TV.selecionar, alvo: porTexto('#barraSel .barra-acoes button', 'Ligar'), t: '🔗 Ligar', x: 'Liga estes versículos a outros: toque no livro, no capítulo e nos versículos. Fica salvo em Versos ligados.' },
    { prep: TV.selecionar, alvo: porTexto('#barraSel .barra-acoes button', 'Enviar'), t: '📤 Enviar', x: 'Envia o texto pelo WhatsApp ou outro app.' },
    { prep: TV.painel('versoes'), alvo: porTexto('#painel .tabs button', 'Versões'), t: 'Versões', x: 'O mesmo versículo em outras traduções, no hebraico e no grego.' },
    { prep: TV.painel('parecidos'), alvo: porTexto('#painel .tabs button', 'Parecidos'), t: 'Parecidos', x: 'Histórias paralelas, com as diferenças destacadas, e referências cruzadas.' },
    { prep: TV.painel('ligacoes'), alvo: porTexto('#painel .tabs button', 'Ligados'), t: 'Ligados', x: 'Os versículos que você ligou a estes.' },
    { prep: TV.painel('palavras'), alvo: porTexto('#painel .tabs button', 'Palavras'), t: 'Palavras', x: 'Explicação de palavras difíceis que aparecem no texto.' },
    { prep: TV.painel('nota'), alvo: porTexto('#painel .tabs button', 'Nota'), t: 'Nota', x: 'Escreva uma anotação sua sobre estes versículos.' },
  ],
  marcas: [
    { prep: TV.aba('marcas'), alvo: '.cabeca-tela', t: '🖍️ Marca-texto', x: 'Aqui ficam as suas marcações, por data.' },
    { prep: TV.aba('marcas'), alvo: porTexto('#conteudo .btn.largo', ''), t: 'Nova marcação', x: 'Crie uma marcação com título, descrição e cor. Ela fica ativa para você ir marcando os versículos.' },
    { prep: TV.aba('marcas'), alvo: '.banner-ativa', t: '⚡ Marcação ativa', x: 'Tudo que você marcar vai para ela. Toque em Desligar para parar.' },
    { prep: TV.aba('marcas'), alvo: '.marca-card', t: 'Uma marcação', x: 'Mostra os versículos, a data e a hora. Toque para abrir, editar ou enviar.' },
  ],
  dia: [
    { prep: TV.aba('dia', '.verso-dia'), alvo: '.verso-dia', t: '☀️ Verso de hoje', x: 'O versículo do dia, escolhido pelo tema do dia.' },
    { prep: TV.aba('dia', '.verso-dia'), alvo: '.verso-dia .acoes-marca', t: 'Ler, guardar, enviar', x: 'Abra o capítulo, guarde no marca-texto ou envie para alguém.' },
    { prep: TV.aba('dia', '.verso-dia'), alvo: '.tema-chip.leve', t: 'Temas', x: 'Os temas que se revezam a cada dia.' },
  ],
  progresso: [
    { prep: TV.aba('progresso'), alvo: '.cartao.plano', t: '📅 Plano de leitura', x: 'Monte o seu plano: o que ler e quantos capítulos por dia.' },
    { prep: TV.aba('progresso'), alvo: '.cartao.plano .opcoes.centro', t: 'O que ler', x: 'Bíblia toda, Antigo ou Novo Testamento, Evangelhos e outros.' },
    { prep: TV.aba('progresso'), alvo: '.slider-plano:not(.dias)', t: 'Capítulos por dia', x: 'Arraste para escolher. As barrinhas mostram se o plano é leve ou intenso.' },
    { prep: TV.aba('progresso'), alvo: '.slider-plano.dias', t: 'Ou em quantos dias', x: 'Escolha em quantos dias quer terminar, e ele calcula os capítulos por dia.' },
    { prep: TV.aba('progresso'), alvo: '.btn.fixar', t: '📌 Fixar plano', x: 'Fixa o plano. Dá para ajustar depois; o que atrasar passa para o dia seguinte.' },
    { prep: TV.aba('progresso'), alvo: '.plano-hoje', t: 'Meta de hoje', x: 'Quanto falta hoje, atrasados e capítulos rápidos sugeridos.' },
    { prep: TV.aba('progresso'), alvo: '.prog-hero', t: 'Quanto já leu', x: 'A porcentagem da Bíblia que você já leu.' },
    { prep: TV.aba('progresso'), alvo: '.cartao-papel', t: '📖 Bíblia de papel', x: 'Versículos e capítulos que você marcou lendo fora do app.' },
    { prep: TV.aba('progresso'), alvo: '.cartao-tempo', t: '⏱ Tempo com a Bíblia', x: 'Relatório de hoje, da semana, do mês e do ano: no app e no papel.' },
    { prep: TV.aba('progresso'), alvo: '.grade-caixas', t: 'Números', x: 'Capítulos lidos, quantos faltam, dias seguidos e mais.' },
    { prep: TV.aba('progresso'), alvo: '.grade-test', t: 'Antigo e Novo Testamento', x: 'Quanto você leu de cada Testamento.' },
    { prep: TV.aba('progresso'), alvo: '.caixa-genero', t: 'Gêneros', x: 'Toque num gênero para ver os livros dele com a porcentagem.' },
    { prep: TV.genero, alvo: '.gaveta .grade-bolinhas', t: 'Livros do gênero', x: 'Cada bolinha é um livro com a porcentagem lida. Toque para abrir o livro.' },
    { prep: TV.genero, alvo: '.gaveta .fechar-x', t: 'Fechar', x: 'Toque no X, ou no gênero de novo, para fechar.' },
  ],
  papel: [
    { prep: TV.papel(null, null), alvo: '#painel .papel-cab', t: '✍️ Bíblia de papel', x: 'Leu na sua Bíblia de papel? Marque aqui. O tempo é estimado pela sua velocidade de leitura.' },
    { prep: TV.papel(null, null), alvo: '#painel .grade-bolinhas.livros .bolinha', t: 'Escolha o livro', x: 'Toque no livro que você leu. O anel mostra quanto já leu.' },
    { prep: TV.papel(19, null), alvo: '#painel .grade-bolinhas .bolinha', t: 'Escolha o capítulo', x: 'Bolinha cheia é capítulo lido; anel é capítulo lido em parte.' },
    { prep: TV.papel(19, 23), alvo: '#painel .versos .bolinha', t: 'Os versículos', x: 'Toque nos versículos que leu. Segure um para marcar do 1 até ele.' },
    { prep: TV.papel(19, 23), alvo: '#painel .papel-acoes .btn:not(.fantasma)', t: 'Capítulo inteiro', x: 'Marca o capítulo todo de uma vez.' },
    { prep: TV.papel(19, 23), alvo: porTexto('#painel .papel-acoes button', 'Limpar'), t: 'Limpar', x: 'Desmarca os versículos deste capítulo.' },
    { prep: TV.papel(19, 23), alvo: '#painel [aria-label="Próximo capítulo"]', t: 'Próximo', x: 'Vai para o próximo capítulo.' },
  ],
  tempo: [
    { prep: TV.aba('tempo', '.cartao-meta'), alvo: '.cartao-meta .anel', t: '🎯 Meta de tempo', x: 'Quantos minutos você já leu hoje da sua meta.' },
    { prep: TV.aba('tempo', '.cartao-meta'), alvo: '.cartao-meta .plano-caps', t: 'Sugestões', x: 'Capítulos para completar a meta, alternando curtos e da sequência. Se tiver um começado, ele vem primeiro.' },
    { prep: TV.aba('tempo', '.cartao-meta'), alvo: '.meta-opcoes', t: 'Sua meta', x: 'Escolha quantos minutos por dia quer ler.' },
    { prep: TV.aba('tempo', '.cartao-meta'), alvo: '.cartao-comparar', t: '⚖️ Palavra x outros apps', x: 'Compara o tempo na Palavra com Instagram, YouTube, TikTok e outros, e dá dicas.' },
    { prep: TV.aba('tempo', '.cartao-meta'), alvo: '.cartao-comparar .filtros-tempo', t: 'Filtros', x: 'Veja hoje, a semana, o mês ou o ano.' },
    { prep: TV.aba('tempo', '.cartao-meta'), alvo: '.cartao-comparar .tempo-caixas', t: 'Versículos e caixinhas', x: 'Quantos versículos e quantas caixinhas você leu no período.' },
    { prep: TV.aba('tempo', '.cartao-meta'), alvo: '.cartao-tempo .grafico-tempo', t: 'Gráfico', x: 'Dia a dia: dourado é leitura no app, azul é a Bíblia de papel.' },
    { prep: TV.aba('tempo', '.cartao-meta'), alvo: '.vel-opcoes', t: 'Velocidade de leitura', x: 'Usada para estimar o tempo na Bíblia de papel: iniciante, média ou rápida.' },
    { prep: TV.aba('tempo', '.cartao-meta'), alvo: '.app-linha', t: 'Apps de hoje', x: 'Toque num app para contar, ou não, como vídeos e redes.' },
  ],
  mais: [
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Tour'), t: '🎓 Tour e ajuda', x: 'Veja de novo qualquer tour, quando quiser.' },
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Tempo e apps'), t: '⏱ Tempo e apps', x: 'Sua meta de tempo, a Palavra comparada com outros apps e os relatórios.' },
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Li na minha'), t: '✍️ Li na minha Bíblia', x: 'Marque o que leu na Bíblia de papel.' },
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Versos ligados'), t: '🔗 Versos ligados', x: 'Todos os versículos que você ligou, e estudos a partir de um texto colado.' },
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Relatórios'), t: '📈 Relatórios', x: 'Progresso e tempo de leitura.' },
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Buscar'), t: '🔍 Buscar', x: 'Procure palavras e versículos.' },
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Ajustes'), t: '⚙️ Ajustes', x: 'Todas as configurações do app.' },
  ],
  estudos: [
    { prep: TV.aba('estudos', '.seg'), alvo: porTexto('#conteudo .seg button', 'Versos ligados'), t: '🔗 Versos ligados', x: 'A lista dos versículos que você ligou. Toque numa referência para ir até ela.' },
    { prep: TV.aba('estudos', '.seg'), alvo: porTexto('#conteudo .seg button', 'Colar texto'), t: '📋 Colar texto', x: 'Cole um texto, como um estudo ou sermão, e o app encontra as referências bíblicas.' },
    { prep: TV.aba('estudos', '.seg'), alvo: '.cartao.ligacao', t: 'Uma ligação', x: 'Os dois trechos ligados, lado a lado.' },
  ],
  busca: [
    { prep: TV.aba('busca', '#conteudo input'), alvo: '#conteudo input', t: '🔍 Buscar', x: 'Digite uma palavra, como graça, ou uma referência, como Jo 3:16.' },
  ],
  ajustes: [
    { prep: TV.aba('ajustes', '#conteudo .cartao'), alvo: cartaoDe('Como você quer ler'), t: 'Como você quer ler', x: 'Estilo do texto (caixinhas, parágrafos ou linhas), tamanho e tipo da letra, espaço e números.' },
    { prep: TV.aba('ajustes', '#conteudo .cartao'), alvo: cartaoDe('📖 Bíblia'), t: '📖 Bíblia', x: 'Velocidade de leitura, versão principal e as versões que aparecem para comparar.' },
    { prep: TV.aba('ajustes', '#conteudo .cartao'), alvo: cartaoDe('🔊 Voz'), t: '🔊 Voz', x: 'Velocidade da voz e se ela lê os números dos versículos.' },
    { prep: TV.aba('ajustes', '#conteudo .cartao'), alvo: cartaoDe('✨ Aparência'), t: '✨ Aparência', x: 'Tema claro ou escuro, animações completas ou reduzidas e vibração.' },
    { prep: TV.aba('ajustes', '#conteudo .cartao'), alvo: cartaoDe('📱 Tempo'), t: '📱 Tempo e outros apps', x: 'Acesso ao uso, alertas quando os vídeos passam do limite, resumo da noite e meta de tempo.' },
    { prep: TV.aba('ajustes', '#conteudo .cartao'), alvo: cartaoDe('🔔 Lembretes'), t: '🔔 Lembretes', x: 'Notificações de leitura no piloto automático ou nos horários que você escolher.' },
    { prep: TV.aba('ajustes', '#conteudo .cartao'), alvo: cartaoDe('🎓 Tour'), t: '🎓 Tour', x: 'Ver os tours de novo, ligar ou desligar a voz do tour.' },
    { prep: TV.aba('ajustes', '#conteudo .cartao'), alvo: cartaoDe('Backup'), t: 'Backup', x: 'Copie o backup e guarde, por exemplo no seu WhatsApp, para não perder nada ao trocar de celular.' },
    { prep: TV.aba('ajustes', '#conteudo .cartao'), alvo: cartaoDe('Recomeçar'), t: '🧹 Recomeçar', x: 'Zerar a leitura ou apagar tudo do app.' },
  ],
};
const TOURS = [
  { id: 'menu', ic: '🧭', nome: 'Menu de baixo', tela: null },
  { id: 'topo', ic: '🔝', nome: 'Barra de cima', tela: null },
  { id: 'inicio', ic: '📖', nome: 'Início e livros', tela: 'inicio' },
  { id: 'livro', ic: '📚', nome: 'Capítulos de um livro', tela: 'livro' },
  { id: 'ler', ic: '👓', nome: 'Lendo um capítulo', tela: 'ler' },
  { id: 'selecao', ic: '👆', nome: 'Versículos selecionados e estudo', tela: null },
  { id: 'marcas', ic: '🖍️', nome: 'Marca-texto', tela: 'marcas' },
  { id: 'dia', ic: '☀️', nome: 'Verso do dia', tela: 'dia' },
  { id: 'progresso', ic: '📈', nome: 'Progresso e plano', tela: 'progresso' },
  { id: 'papel', ic: '✍️', nome: 'Bíblia de papel', tela: null },
  { id: 'tempo', ic: '⏱', nome: 'Tempo e outros apps', tela: 'tempo' },
  { id: 'mais', ic: '☰', nome: 'Menu Mais', tela: null },
  { id: 'estudos', ic: '🔗', nome: 'Versos ligados', tela: 'estudos' },
  { id: 'busca', ic: '🔍', nome: 'Buscar', tela: 'busca' },
  { id: 'ajustes', ic: '⚙️', nome: 'Ajustes', tela: 'ajustes' },
];
const PASSOS_GERAL = () => [
  { t: '👋 Bem-vindo à Bíblia Estudo!', x: 'Vou te mostrar rapidinho como tudo funciona, parte por parte. Use Próximo e Anterior, ou Pular. Dá para ver de novo quando quiser em Mais, Tour e ajuda.', inicio: true },
  ...PASSOS.menu,
  { prep: TV.inicio, alvo: '.continuar', t: 'Continuar', x: 'Continue de onde parou.' },
  { prep: TV.inicio, alvo: '.bloco', t: 'Os livros', x: 'Toque num livro para ver os capítulos. Segure o dedo para mais opções.' },
  { prep: TV.inicio, alvo: '.botao-papel', t: '✍️ Bíblia de papel', x: 'Leu na sua Bíblia de papel? Marque aqui. Tudo conta.' },
  { alvo: '#btnVersao', t: 'Versão', x: 'Troque a versão da Bíblia. A oficial é a Bíblia Livre.' },
  { alvo: '#btnTema', t: 'Claro ou escuro', x: 'Troca o modo claro e escuro.' },
  { prep: TV.ler, alvo: '.vers', t: 'Tocar no versículo', x: 'Na leitura, toque num versículo para estudar, comparar versões, marcar, ligar ou enviar.' },
  { prep: TV.ler, alvo: '.btn-caixinha', t: 'Caixinhas', x: 'Leu só uma parte? Toque em Li esta parte, e continue depois.' },
  { prep: TV.ler, alvo: '#cronometro', t: '⏱ Cronômetro', x: 'O app conta o seu tempo de leitura e mostra nos relatórios.' },
  { prep: TV.aba('progresso'), alvo: '.prog-hero', t: '📈 Progresso', x: 'Acompanhe quanto já leu, o plano e os relatórios.' },
  { t: '🎉 Pronto!', x: 'Na primeira vez que você abrir cada tela, eu mostro como ela funciona. E em Mais, Tour e ajuda, você revê qualquer parte quando quiser.' },
];

// ---------- motor do tour ----------
function falarTour(txt) {
  pararFalaTour();
  if (!E.config.tour.voz) return;
  try {
    if (nativo) Voz.speak({ text: txt, lang: 'pt-BR', rate: E.config.vozVel, pitch: 1.0, category: 'playback' }).catch(() => {});
    else if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = E.config.vozVel; speechSynthesis.speak(u); }
  } catch { /* sem voz */ }
}
function pararFalaTour() { try { if (nativo) Voz.stop().catch(() => {}); else if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch { /* */ } }
function iniciarTour(passos, opc = {}) {
  if (tourAtivo) fecharTour(true);
  pararVoz();
  $('#lembrete')?.classList.remove('aberto');
  tourAtivo = { passos, i: -1, opc, origem: { aba, navLivro, navCap, y: window.scrollY, pos: { ...E.pos } } };
  const foco = el('div', { class: 'tour-foco', id: 'tourFoco' });
  const balao = el('div', { class: 'tour-balao', id: 'tourBalao', role: 'dialog', 'aria-live': 'polite' });
  const camada = el('div', { class: 'tour', id: 'tour' }, foco, balao);
  camada.addEventListener('click', (ev) => { if (ev.target === camada) ev.stopPropagation(); });
  document.body.append(camada);
  document.body.classList.add('em-tour');
  irPasso(1);
}
async function irPasso(dir) {
  const T = tourAtivo; if (!T) return;
  pararFalaTour();
  let i = T.i + dir;
  while (i >= 0 && i < T.passos.length) {
    const p = T.passos[i];
    if (p.prep) { try { await p.prep(); } catch { /* segue */ } }
    if (tourAtivo !== T) return;
    const alvo = p.alvo ? (typeof p.alvo === 'function' ? p.alvo() : document.querySelector(p.alvo)) : null;
    if (p.alvo && (!alvo || !alvo.getClientRects().length)) { i += dir; continue; } // parte que não existe agora: pula
    T.i = i; mostrarPasso(p, alvo); return;
  }
  if (i < 0) { T.i = -1; irPasso(1); return; }
  fecharTour(false, true);
}
function mostrarPasso(p, alvo) {
  const T = tourAtivo, balao = $('#tourBalao'), foco = $('#tourFoco');
  const visiveis = T.passos.length, n = T.i + 1;
  const ultimo = T.i === T.passos.length - 1;
  balao.replaceChildren(
    el('div', { class: 'tour-topo' }, el('span', { class: 'tour-conta', texto: `${n} de ${visiveis}` }),
      el('button', { class: 'tour-voz', 'aria-label': E.config.tour.voz ? 'Desligar voz' : 'Ligar voz', onclick: () => { E.config.tour.voz = !E.config.tour.voz; salvar(); if (E.config.tour.voz) falarTour(`${p.t}. ${p.x}`); else pararFalaTour(); mostrarPasso(p, alvo); } }, E.config.tour.voz ? '🔊' : '🔇')),
    el('div', { class: 'tour-barra' }, el('i', { style: `width:${Math.round(n / visiveis * 100)}%` })),
    el('h3', { texto: p.t }), el('p', { texto: p.x }),
    el('div', { class: 'tour-botoes' },
      el('button', { class: 'tour-pular', onclick: () => fecharTour(false) }, p.inicio ? 'Depois' : 'Pular'),
      T.i > 0 ? el('button', { class: 'btn fantasma pequeno', onclick: () => irPasso(-1) }, '‹ Anterior') : null,
      el('button', { class: 'btn pequeno', onclick: () => irPasso(1) }, p.inicio ? 'Começar ›' : ultimo ? 'Concluir ✓' : 'Próximo ›')));
  balao.classList.remove('pop'); void balao.offsetWidth; if (!semMovimento.matches) balao.classList.add('pop');
  if (alvo) alvo.scrollIntoView({ block: 'center', behavior: semMovimento.matches ? 'auto' : 'smooth' });
  foco.classList.toggle('sem', !alvo); balao.classList.toggle('centro', !alvo);
  const posicionar = () => {
    if (!tourAtivo || $('#tourBalao') !== balao) return;
    if (!alvo) { foco.style.cssText = ''; balao.style.cssText = ''; balao.dataset.lado = ''; return; }
    const r = alvo.getBoundingClientRect(), pad = 6;
    const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
    const w = Math.min(innerWidth - 8 - x, r.width + pad * 2), h = Math.min(innerHeight - 8 - y, r.height + pad * 2);
    foco.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    const bw = Math.min(360, innerWidth - 24), bh = balao.offsetHeight || 180;
    const baixo = innerHeight - (y + h), cima = y;
    let topo, lado;
    if (baixo >= bh + 22) { topo = y + h + 14; lado = 'baixo'; } else if (cima >= bh + 22) { topo = y - bh - 14; lado = 'cima'; } else { topo = Math.max(10, innerHeight - bh - 16); lado = 'dentro'; }
    const esq = Math.min(Math.max(12, x + w / 2 - bw / 2), innerWidth - bw - 12);
    const seta = Math.min(Math.max(22, x + w / 2 - esq), bw - 22);
    balao.style.cssText = `left:${esq}px;top:${topo}px;width:${bw}px;--seta:${seta}px`;
    balao.dataset.lado = lado;
  };
  posicionar(); setTimeout(posicionar, 180); setTimeout(posicionar, 450);
  tourAtivo.posicionar = posicionar;
  falarTour(`${p.t}. ${p.x}`);
}
function fecharTour(silencioso, concluiu) {
  const T = tourAtivo; if (!T) return;
  tourAtivo = null;
  pararFalaTour();
  $('#tour')?.remove(); document.body.classList.remove('em-tour');
  if (!$('#painel').hidden) fecharPainel();
  limparSelecao();
  E.pos = { ...E.pos, ...T.origem.pos };
  if (T.opc.geral) { E.config.tour.inicial = true; salvar(); }
  if (T.opc.id && !E.config.tour.vistos.includes(T.opc.id)) { E.config.tour.vistos.push(T.opc.id); salvar(); }
  if (silencioso) return;
  // volta para onde estava
  const o = T.origem;
  aba = o.aba; navLivro = o.navLivro; navCap = o.navCap;
  irAba(o.aba, { semPilha: true, y: o.y });
  if (!concluiu && T.opc.geral) aviso('Tudo bem! Veja o tour quando quiser em ☰ Mais › Tour e ajuda');
  else if (concluiu) aviso(T.opc.geral ? '🎉 Tour concluído! Os detalhes aparecem na primeira vez de cada tela.' : '✓ Tour concluído');
}
function tourDe(id) { return PASSOS[id] || []; }
function comecarTour(id) { iniciarTour(tourDe(id), { id }); }
function comecarTourGeral() { iniciarTour(PASSOS_GERAL(), { geral: true }); }
function chaveTela() { return aba === 'inicio' ? (navLivro ? (navCap ? 'versiculos' : 'livro') : 'inicio') : aba; }
function verificarTourPrimeiraVez() {
  if (tourAtivo || !E.config.tour.auto || !$('#painel').hidden) return;
  if (!E.config.tour.inicial) return; // o tour inicial é oferecido no começo
  const t = TOURS.find((x) => x.tela === chaveTela());
  if (!t || E.config.tour.vistos.includes(t.id)) return;
  clearTimeout(verificarTourPrimeiraVez.t);
  verificarTourPrimeiraVez.t = setTimeout(() => {
    if (tourAtivo || chaveTela() !== t.tela || !$('#painel').hidden) return;
    E.config.tour.vistos.push(t.id); salvar();
    iniciarTour([{ t: `${t.ic} Primeira vez aqui?`, x: `Vou te mostrar como funciona ${t.nome.toLowerCase()}, parte por parte. Se preferir, toque em Pular — dá para ver depois em Mais, Tour e ajuda.` }, ...tourDe(t.id)], { id: t.id });
  }, 900);
}
// tela do tour (Mais › Tour e ajuda)
function telaTour(m) {
  const cfg = E.config.tour;
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '🎓' }), el('div', {}, el('h2', { texto: 'Tour e ajuda' }),
      el('div', { class: 'suave', texto: 'Toque numa parte: eu te levo até lá e mostro como funciona, com texto e voz.' }))),
    el('button', { class: 'tour-geral', onclick: comecarTourGeral }, el('span', { class: 'tour-geral-ic', texto: '🧭' }),
      el('span', {}, el('b', { texto: 'Tour inicial' }), el('small', { texto: `Visão geral do app · ${PASSOS_GERAL().length} passos` })), el('span', { class: 'seta', texto: '▶' })),
    el('div', { class: 'secao-titulo', texto: 'Cada função, passo a passo' }),
    el('div', { class: 'lista-tours' }, ...TOURS.map((t) => el('button', { class: 'item-tour' + (cfg.vistos.includes(t.id) ? ' visto' : ''), onclick: () => comecarTour(t.id) },
      el('span', { class: 'item-tour-ic', texto: t.ic }), el('span', {}, el('b', { texto: t.nome }), el('small', { texto: `${tourDe(t.id).length} partes${cfg.vistos.includes(t.id) ? ' · ✓ visto' : ''}` })), el('span', { class: 'seta', texto: '▶' })))),
    cartaoAjustesTour());
}
function cartaoAjustesTour() {
  const cfg = E.config.tour;
  const troca = (on, fn) => el('button', { class: 'troca' + (on ? ' on' : ''), role: 'switch', 'aria-checked': on ? 'true' : 'false', onclick: () => { fn(); salvar(); render(window.scrollY); } });
  return el('div', { class: 'cartao' }, el('h3', { texto: '🎓 Tour' }),
    el('div', { class: 'ajuste' }, el('span', { texto: 'Falar o tour em voz alta' }), troca(cfg.voz, () => { cfg.voz = !cfg.voz; if (!cfg.voz) pararFalaTour(); })),
    el('div', { class: 'ajuste' }, el('span', { texto: 'Mostrar o tour na primeira vez de cada tela' }), troca(cfg.auto, () => { cfg.auto = !cfg.auto; })),
    el('div', { class: 'linha' },
      el('button', { class: 'btn pequeno', onclick: () => irAba('tour') }, 'Abrir Tour e ajuda'),
      el('button', { class: 'btn pequeno fantasma', onclick: () => { cfg.vistos = []; cfg.inicial = true; salvar(); aviso('Pronto: cada tela vai mostrar o tour de novo na primeira vez'); } }, 'Rever tours das telas')));
}
