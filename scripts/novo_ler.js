// ---------- LER ----------
function abrir(b, c, v, dir) {
  const l = livro(b); c = Math.min(Math.max(1, c), l.caps.length);
  E.pos = { b, c }; salvar(); selec = null; mostrarBarraSel(); navLivro = null; navCap = null; alvoVers = v || null;
  direcaoLer = dir || 0;
  irAba('ler');
}
let alvoVers = null, direcaoLer = 0;
const MAPA_PAR = new Map(); // "b.c.v" → índices de paralelos
function montarMapaParalelos() {
  PARALELOS.forEach((p, i) => p.p.forEach(([b, c1, v1, c2, v2]) => {
    for (let c = c1; c <= c2; c++) {
      const ini = c === c1 ? v1 : 1, fim = c === c2 ? v2 : livro(b).caps[c - 1];
      for (let v = ini; v <= fim; v++) { const k = `${b}.${c}.${v}`; if (!MAPA_PAR.has(k)) MAPA_PAR.set(k, []); MAPA_PAR.get(k).push(i); }
    }
  }));
}
function textoComGlossario(t) {
  // quebra o versículo em palavras e marca as difíceis (sem usar HTML)
  if (!E.config.palavras) return document.createTextNode(t);
  const frag = document.createDocumentFragment();
  const partes = t.split(/([A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)*)/);
  for (let i = 0; i < partes.length; i++) {
    const p = partes[i]; if (!p) continue;
    if (i % 2 === 1) {
      const duas = partes[i + 2] && partes[i + 1] === ' ' ? normal(`${p} ${partes[i + 2]}`) : null;
      const g2 = duas && GLO_MAPA.get(duas), g = g2 || GLO_MAPA.get(normal(p));
      if (g) {
        const texto = g2 ? `${p} ${partes[i + 2]}` : p; if (g2) i += 2;
        frag.append(el('span', { class: 'palavra', onclick: (ev) => { ev.stopPropagation(); mostrarDica(g); } }, texto));
        continue;
      }
    }
    frag.append(p);
  }
  return frag;
}
function mostrarDica(g) {
  const d = $('#dica');
  d.replaceChildren(el('div', { class: 'entre' }, el('b', { texto: g.t }), el('button', { class: 'lixo', 'aria-label': 'Fechar', onclick: () => (d.hidden = true) }, '✕')), el('p', { texto: g.d, style: 'margin:6px 0 0' }));
  d.hidden = false; clearTimeout(mostrarDica.t); mostrarDica.t = setTimeout(() => (d.hidden = true), 9000);
}
const ehFavorito = (b, c, v) => E.favoritos.some((f) => contem(f.r, b, c, v));
async function telaLer(m) {
  const { b, c } = E.pos, ver = E.config.versao, l = livro(b), cfg = E.config;
  const [cap, est] = await Promise.all([capitulo(ver, b, c), json(`data/estrutura/${b}.json`)]);
  const intro = c === 1 ? await cartaoIntro(b, true) : null;
  if (aba !== 'ler' || E.pos.b !== b || E.pos.c !== c) return;
  const lido = !!E.lidos[`${b}.${c}`];
  const paras = new Set(est?.p || []), titulos = est?.t || {};
  const secoesCap = Object.entries(titulos).filter(([k]) => +k.split('.')[0] === c).map(([k, ts]) => ({ v: +k.split('.')[1], t: ts.filter((x) => !x[1]).map((x) => x[0])[0] || ts[0][0] }));
  const texto = el('div', { class: `texto estilo-${cfg.estilo} esp-${cfg.espaco} fonte-${cfg.fonte}${cfg.numeros ? '' : ' sem-numeros'}` });
  let caixa = texto, bloco = null, nSec = 0;
  const novaSecao = (titulo, sub) => {
    if (cfg.estilo === 'secoes') {
      if (!sub || caixa === texto) {
        nSec++;
        caixa = el('section', { class: 'secao', id: `s${nSec}` }, el('div', { class: 'secao-topo' }, el('span', { class: 'secao-num', texto: String(nSec).padStart(2, '0') }), el('h3', { class: 'secao-titulo', texto: titulo })));
        texto.append(caixa);
      } else caixa.append(el('h4', { class: 'titulo-secao' }, titulo));
    } else texto.append(el(sub ? 'h4' : 'h3', { class: 'titulo-secao' }, titulo));
    bloco = null;
  };
  const novoBloco = () => { bloco = el('p', { class: 'par-texto' }); caixa.append(bloco); };
  (cap || []).forEach((t, i) => {
    const v = i + 1, k = `${b}.${c}.${v}`; if (!t) return;
    const tit = cfg.titulos ? titulos[`${c}.${v}`] : null;
    if (tit) for (const [nome, sub] of tit) novaSecao(nome, sub);
    else if (v === 1 && cfg.estilo === 'secoes') novaSecao(`${l.nome} ${c}`);
    if (cfg.estilo === 'linhas' || !bloco || ((cfg.estilo === 'paragrafos' || cfg.estilo === 'secoes') && paras.has(`${c}.${v}`) && v > 1)) novoBloco();
    const marcado = selec && selec.b === b && selec.c === c && selec.vs.includes(v);
    const s = el('span', { class: 'vers' + (ehFavorito(b, c, v) ? ' salvo' : '') + (marcado ? ' sel' : ''), id: `v${v}`, 'data-v': v,
      onclick: () => tocarVersiculo(b, c, v) }, el('sup', { texto: v }), textoComGlossario(t));
    if (MAPA_PAR.has(k)) s.append(el('span', { class: 'par', title: 'Tem passagem parecida' }, '∥'));
    if (E.ligacoes.some((x) => contem(x.a, b, c, v) || contem(x.b, b, c, v))) s.append(el('span', { class: 'marca' }, '🔗'));
    if (Object.keys(E.notas).some((nk) => contem(nk, b, c, v))) s.append(el('span', { class: 'marca' }, '📝'));
    bloco.append(s, ' ');
  });
  const indice = secoesCap.length > 1 ? el('div', { class: 'indice-cap' }, el('div', { class: 'indice-rotulo', texto: 'Neste capítulo' }),
    el('div', { class: 'indice-lista' }, ...secoesCap.map((s) => el('button', { onclick: () => document.getElementById(`v${s.v}`)?.closest('section, p')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) },
      el('span', { class: 'indice-v', texto: `v.${s.v}` }), s.t)))) : null;
  add(m,
    el('div', { class: 'cap-titulo' + (direcaoLer ? (direcaoLer > 0 ? ' vem-direita' : ' vem-esquerda') : '') }, el('div', { class: 'cap-livro', texto: l.nome }), el('div', { class: 'cap-num', texto: c }), el('div', { class: 'suave', texto: VERSOES[ver].nome })),
    intro, indice, texto,
    el('div', { class: 'nav-cap' },
      el('button', { class: 'btn fantasma', 'aria-label': 'Capítulo anterior', onclick: () => passo(-1) }, '‹'),
      el('button', { class: 'btn' + (lido ? ' lido-ok' : ''), onclick: () => marcarLido(b, c) }, lido ? '✓ Capítulo lido' : 'Marcar como lido'),
      el('button', { class: 'btn fantasma', 'aria-label': 'Próximo capítulo', onclick: () => passo(1) }, '›')),
    el('p', { class: 'suave', style: 'text-align:center;margin-top:14px', texto: 'Toque nos versículos para selecionar um ou vários. Deslize para o lado para mudar de capítulo.' }),
  );
  direcaoLer = 0;
  if (alvoVers) { const v = alvoVers; alvoVers = null; setTimeout(() => { const e = document.getElementById(`v${v}`); e?.scrollIntoView({ block: 'center' }); e?.classList.add('brilha'); }, 120); }
  observarRevelacao(texto);
}
// as seções aparecem suavemente quando entram na tela
let observador = null;
function observarRevelacao(raiz) {
  if (semMovimento.matches || !('IntersectionObserver' in window)) return;
  observador?.disconnect();
  observador = new IntersectionObserver((itens) => { for (const it of itens) if (it.isIntersecting) { it.target.classList.add('visivel'); observador.unobserve(it.target); } }, { rootMargin: '0px 0px -8% 0px' });
  for (const s of raiz.querySelectorAll('.secao, .titulo-secao')) { s.classList.add('revela'); observador.observe(s); }
}
function passo(d) {
  let { b, c } = E.pos; c += d;
  if (c < 1) { b = b === 1 ? 66 : b - 1; c = livro(b).caps.length; }
  if (c > livro(b).caps.length) { b = b === 66 ? 1 : b + 1; c = 1; }
  abrir(b, c, null, d);
}
function marcarLido(b, c) {
  const k = `${b}.${c}`;
  if (E.lidos[k]) { delete E.lidos[k]; aviso('Desmarcado'); }
  else {
    E.lidos[k] = Date.now(); E.dias[hojeStr()] = 1;
    const l = livro(b);
    if (capsLidosLivro(l) === l.caps.length) { aviso(`🎉 Você completou ${l.nome}! (${livrosCompletos()}/66 livros)`); confete(true); }
    else { aviso('✓ Capítulo marcado como lido'); confete(false); }
  }
  salvar(); render();
}

// ---------- SELEÇÃO DE VÁRIOS VERSÍCULOS ----------
let selec = null; // { b, c, vs: [] }
function tocarVersiculo(b, c, v) {
  if (!selec || selec.b !== b || selec.c !== c) selec = { b, c, vs: [] };
  const i = selec.vs.indexOf(v);
  if (i >= 0) selec.vs.splice(i, 1); else selec.vs.push(v);
  selec.vs.sort((x, y) => x - y);
  document.getElementById(`v${v}`)?.classList.toggle('sel', i < 0);
  if (navigator.vibrate) try { navigator.vibrate(8); } catch { /* sem vibração */ }
  if (!selec.vs.length) selec = null;
  mostrarBarraSel();
}
function limparSelecao() {
  document.querySelectorAll('.vers.sel').forEach((x) => x.classList.remove('sel'));
  selec = null; mostrarBarraSel();
}
function mostrarBarraSel() {
  const bar = $('#barraSel');
  if (!selec || aba !== 'ler') { bar.classList.remove('aberta'); return; }
  const { b, c, vs } = selec, k = chaveSel(b, c, vs);
  const fav = E.favoritos.some((f) => f.r === k);
  const botao = (ic, nome, fn, on) => el('button', { class: on ? 'on' : '', onclick: fn }, el('span', { texto: ic }), nome);
  bar.replaceChildren(
    el('div', { class: 'barra-topo' }, el('b', { texto: `${vs.length} selecionado${vs.length > 1 ? 's' : ''}` }), el('span', { class: 'suave', texto: nomeSel(b, c, vs, true) }),
      el('button', { class: 'lixo', 'aria-label': 'Limpar seleção', onclick: limparSelecao }, '✕')),
    el('div', { class: 'barra-acoes' },
      botao('📖', 'Estudar', () => { tabPainel = 'versoes'; abrirPainel(desenharPainel); }),
      botao('✨', 'Parecidos', () => { tabPainel = 'parecidos'; abrirPainel(desenharPainel); }),
      botao(fav ? '⭐' : '☆', fav ? 'Favorito' : 'Favoritar', () => alternarFavorito(k), fav),
      botao('🔗', 'Ligar', () => { escolha = { origem: k, b: null, c: null, vs: [] }; abrirPainel(desenharEscolha); }),
      botao('📋', 'Copiar', async () => { const t = await textoSel(E.config.versao, b, c, vs); copiar(`${nomeSel(b, c, vs)} — ${t.map((x) => x.t).join(' ')}`); })));
  bar.classList.add('aberta');
}
function alternarFavorito(k) {
  const i = E.favoritos.findIndex((f) => f.r === k);
  if (i >= 0) { E.favoritos.splice(i, 1); aviso('Removido dos favoritos'); }
  else { E.favoritos.push({ r: k, d: Date.now() }); aviso(`⭐ ${nomeK(k, true)} salvo em Favoritos`); confete(false); }
  salvar();
  const { b, c, vs } = lerSel(k);
  for (const v of vs) document.getElementById(`v${v}`)?.classList.toggle('salvo', ehFavorito(b, c, v));
  mostrarBarraSel();
}

// ---------- PAINEL INFERIOR ----------
function abrirPainel(desenho) {
  $('#fundo').hidden = false; $('#painel').hidden = false; $('#painel').scrollTop = 0;
  if (!history.state?.painel) history.pushState({ painel: true }, '');
  desenho();
}
function fecharPainel(semHistorico) {
  $('#fundo').hidden = true; $('#painel').hidden = true;
  if (!semHistorico && history.state?.painel) history.back();
}
async function parecidosDe(b, c, vs) {
  // referências cruzadas + histórias paralelas de todos os versos escolhidos, sem repetir
  const xref = (await json(`data/xref/${b}.json`)) || {};
  const vistos = new Set(), refs = [];
  for (const v of vs) for (const [rb, rc, rv, rv2] of xref[`${c}.${v}`] || []) {
    const k = `${rb}.${rc}.${rv}`; if (vistos.has(k) || (rb === b && rc === c && vs.includes(rv))) continue;
    vistos.add(k); refs.push([rb, rc, rv, rv2]);
  }
  const pars = [...new Set(vs.flatMap((v) => MAPA_PAR.get(`${b}.${c}.${v}`) || []))].map((i) => PARALELOS[i]);
  return { refs, pars };
}
async function desenharPainel() {
  if (!selec) return fecharPainel();
  const { b, c } = selec, vs = [...selec.vs], k = chaveSel(b, c, vs), p = $('#painel');
  const { refs, pars } = await parecidosDe(b, c, vs);
  const atual = await textoSel(E.config.versao, b, c, vs);
  const palavras = [];
  for (const w of atual.map((x) => x.t).join(' ').split(/[^A-Za-zÀ-ÿ-]+/)) { const g = GLO_MAPA.get(normal(w)); if (g && !palavras.includes(g)) palavras.push(g); }
  const minhas = E.ligacoes.filter((x) => sobrepoe(x.a, b, c, vs) || sobrepoe(x.b, b, c, vs));
  const notaK = Object.keys(E.notas).find((nk) => nk === k);
  const corpo = el('div', { class: 'painel-corpo' });
  const tab = (id, nome, n) => el('button', { class: tabPainel === id ? 'ativa' : '', onclick: () => { tabPainel = id; desenharPainel(); } }, nome, n ? el('span', { class: 'cont', texto: n }) : null);
  p.replaceChildren(
    el('div', { class: 'alca' }),
    el('div', { class: 'entre' }, el('h2', { texto: nomeSel(b, c, vs) }), el('button', { class: 'lixo', 'aria-label': 'Fechar', onclick: () => fecharPainel() }, '✕')),
    el('div', { class: 'tabs' }, tab('versoes', 'Versões'), tab('parecidos', 'Parecidos', refs.length + pars.length), tab('ligacoes', 'Ligados', minhas.length), tab('palavras', 'Palavras', palavras.length), tab('nota', notaK ? 'Nota ✓' : 'Nota')),
    corpo,
  );
  const comNumeros = (lista, classe, dir) => {
    const d = el('div', { class: 't' + (classe ? ' ' + classe : ''), dir });
    for (const x of lista) { if (vs.length > 1) d.append(el('sup', { texto: x.v })); d.append(x.t, ' '); }
    return d;
  };
  if (tabPainel === 'versoes') {
    for (const ver of Object.keys(VERSOES)) {
      const t = await textoSel(ver, b, c, vs); if (!t.length) continue;
      const orig = VERSOES[ver].original;
      corpo.append(el('div', { class: 'item-versao' + (ver === E.config.versao ? ' atual' : '') + (orig ? ' original' : '') },
        el('div', { class: 'rotulo' }, VERSOES[ver].nome,
          !orig && !VERSOES[ver].nt && ver !== E.config.versao ? el('button', { onclick: () => { E.config.versao = ver; salvar(); fecharPainel(); render(); aviso(`Lendo agora em ${VERSOES[ver].nome}`); } }, 'Ler nesta') : null),
        comNumeros(t, ver === 'HEB' ? 'rtl' : ver === 'GRC' ? 'grc' : '', ver === 'HEB' ? 'rtl' : null)));
    }
    corpo.append(el('p', { class: 'suave', texto: 'No hebraico, a numeração de alguns versículos pode ser diferente.' }));
  } else if (tabPainel === 'parecidos') {
    if (!refs.length && !pars.length) corpo.append(el('div', { class: 'vazio', texto: 'Nenhum versículo parecido catalogado para esta seleção.' }));
    if (pars.length) corpo.append(el('div', { class: 'secao-titulo-painel', texto: '∥ A mesma história em outros livros' }));
    for (const par of pars) corpo.append(await blocoParalelo(par));
    if (refs.length) corpo.append(el('div', { class: 'secao-titulo-painel', texto: '✨ Versículos que falam do mesmo assunto' }));
    for (const [rb, rc, rv, rv2] of refs.slice(0, 40)) {
      const pedacos = await trecho(E.config.versao, rb, rc, rv, rc, Math.min(rv2, rv + 2));
      corpo.append(el('div', { class: 'ref-item' },
        el('div', { class: 'entre' }, el('button', { class: 'link', onclick: () => { fecharPainel(); abrir(rb, rc, rv); } }, nomeRef(rb, rc, rv, rv2)),
          el('button', { class: 'btn pequeno fantasma', onclick: () => ligarDireto(k, `${rb}.${rc}.${rv}${rv2 > rv ? '-' + rv2 : ''}`) }, '🔗 Ligar')),
        el('div', { class: 't', texto: pedacos.map((x) => x.t).join(' ') + (rv2 > rv + 2 ? ' …' : '') })));
    }
    if (refs.length) corpo.append(el('p', { class: 'suave', texto: 'Referências cruzadas: OpenBible.info (CC-BY).' }));
  } else if (tabPainel === 'palavras') {
    if (!palavras.length) corpo.append(el('div', { class: 'vazio', texto: 'Nenhuma palavra difícil do glossário nesta seleção.' }));
    for (const g of palavras) corpo.append(el('div', { class: 'glo-item' }, el('b', { texto: g.t }), el('div', { texto: g.d })));
  } else if (tabPainel === 'ligacoes') {
    if (!minhas.length) corpo.append(el('div', { class: 'vazio', texto: 'Nada ligado ainda. Use o botão 🔗 Ligar da barra de baixo.' }));
    for (const x of minhas) corpo.append(await itemLigacao(x, b, c, vs));
  } else if (tabPainel === 'nota') {
    const ta = el('textarea', { maxlength: 2000, placeholder: 'Escreva o que você aprendeu com estes versículos…' }); ta.value = E.notas[k] || '';
    corpo.append(ta, el('div', { class: 'linha', style: 'margin-top:8px' },
      el('button', { class: 'btn', onclick: () => { const t = ta.value.trim(); if (t) E.notas[k] = t.slice(0, 2000); else delete E.notas[k]; salvar(); aviso('Nota salva'); tabPainel = 'versoes'; desenharPainel(); render(); } }, 'Salvar nota')));
  }
}
async function blocoParalelo(par) {
  // o mesmo acontecimento em cada autor; destaca o que só aquele autor conta
  const textos = await Promise.all(par.p.map(([b, c1, v1, c2, v2]) => trecho(E.config.versao, b, c1, v1, c2, v2)));
  const conj = textos.map((t) => new Set(t.flatMap((x) => normal(x.t).match(/[a-z]+/g) || [])));
  const bloco = el('div', { class: 'par-bloco' }, el('h3', { texto: par.t }));
  par.p.forEach(([b, c1, v1, c2, v2], i) => {
    const outras = conj.filter((_, j) => j !== i);
    const t = el('div', { class: 't' });
    for (const x of textos[i]) {
      t.append(el('sup', { texto: c1 !== c2 ? `${x.c}:${x.v}` : x.v }));
      for (const parte of x.t.split(/([A-Za-zÀ-ÿ]+)/)) {
        const n = normal(parte);
        if (/^[a-z]{5,}$/.test(n) && outras.length && outras.every((o) => !o.has(n))) t.append(el('span', { class: 'dif', texto: parte }));
        else t.append(parte);
      }
      t.append(' ');
    }
    const ref = c1 === c2 ? nomeRef(b, c1, v1, v2) : `${livro(b).nome} ${c1}:${v1}–${c2}:${v2}`;
    bloco.append(el('div', { class: 'par-pass' }, el('div', { class: 'ref' }, ref, el('button', { class: 'link', onclick: () => { fecharPainel(); abrir(b, c1, v1); } }, 'abrir')), t));
  });
  bloco.append(el('p', { class: 'suave', texto: 'Em amarelo: palavras que só este autor usa nesta história.' }));
  return bloco;
}
async function itemLigacao(x, b, c, vs) {
  const outro = sobrepoe(x.a, b, c, vs) ? x.b : x.a;
  const o = lerSel(outro);
  const t = await textoSel(E.config.versao, o.b, o.c, o.vs);
  return el('div', { class: 'ref-item' },
    el('div', { class: 'entre' }, el('button', { class: 'link', onclick: () => { fecharPainel(); abrir(o.b, o.c, o.vs[0]); } }, nomeSel(o.b, o.c, o.vs)),
      el('button', { class: 'lixo', 'aria-label': 'Apagar ligação', onclick: () => { E.ligacoes = E.ligacoes.filter((y) => y !== x); salvar(); desenharPainel(); render(); } }, '🗑')),
    el('div', { class: 't', texto: t.map((y) => y.t).join(' ') }), x.nota ? el('div', { class: 'suave', texto: `📝 ${x.nota}` }) : null);
}
function copiar(t) { (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => aviso('Copiado'), () => aviso('Não foi possível copiar')); }

// ---------- LIGAR SÓ COM TOQUES: livro → capítulo → versículos (um ou vários) → confirmar ----------
let escolha = null;
async function desenharEscolha() {
  const p = $('#painel'), { origem } = escolha;
  const o = lerSel(origem);
  const topo = [el('div', { class: 'alca' }),
    el('div', { class: 'entre' }, el('h2', { texto: '🔗 Ligar versículos' }), el('button', { class: 'lixo', 'aria-label': 'Fechar', onclick: () => fecharPainel() }, '✕')),
    el('div', { class: 'passos' }, el('span', { class: 'passo on', texto: nomeSel(o.b, o.c, o.vs, true) }), el('span', { class: 'seta-lig', texto: '⟷' }),
      el('button', { class: 'passo' + (escolha.b ? ' on' : ' atual'), onclick: () => { escolha.b = null; escolha.c = null; escolha.vs = []; desenharEscolha(); } }, escolha.b ? livro(escolha.b).abrev : '1. Livro'),
      el('button', { class: 'passo' + (escolha.c ? ' on' : escolha.b ? ' atual' : ''), onclick: () => { if (escolha.b) { escolha.c = null; escolha.vs = []; desenharEscolha(); } } }, escolha.c ? `cap. ${escolha.c}` : '2. Capítulo'),
      el('span', { class: 'passo' + (escolha.c ? ' atual' : ''), texto: '3. Versículos' }))];
  if (!escolha.b) {
    p.replaceChildren(...topo,
      el('button', { class: 'btn pequeno fantasma', style: 'margin:4px 0 6px', onclick: () => { escolha.b = o.b; desenharEscolha(); } }, `Mesmo livro (${livro(o.b).nome})`),
      gradeGeneros((id) => { escolha.b = id; p.scrollTop = 0; desenharEscolha(); }, true));
  } else if (!escolha.c) {
    const l = livro(escolha.b);
    p.replaceChildren(...topo, el('p', { class: 'suave', texto: `Toque no capítulo de ${l.nome}:` }),
      el('div', { class: 'grade-caps' }, ...l.caps.map((_, i) => el('button', { onclick: () => { escolha.c = i + 1; escolha.vs = []; p.scrollTop = 0; desenharEscolha(); } }, i + 1))));
  } else {
    const cap = (await capitulo(E.config.versao, escolha.b, escolha.c)) || [];
    const confirmar = el('button', { class: 'btn largo flutua', disabled: escolha.vs.length ? null : true,
      onclick: () => confirmarLigacao(origem, chaveSel(escolha.b, escolha.c, escolha.vs)) }, escolha.vs.length ? `Ligar ${nomeSel(escolha.b, escolha.c, escolha.vs, true)}` : 'Toque em um ou mais versículos');
    p.replaceChildren(...topo, el('p', { class: 'suave', texto: `Toque em um ou vários versículos de ${livro(escolha.b).nome} ${escolha.c}:` }),
      ...cap.map((t, i) => {
        const v = i + 1, mesmo = escolha.b === o.b && escolha.c === o.c && o.vs.includes(v);
        return el('button', { class: 'escolha-vers' + (escolha.vs.includes(v) ? ' marcado' : ''), disabled: mesmo ? true : null,
          onclick: (ev) => { const j = escolha.vs.indexOf(v); if (j >= 0) escolha.vs.splice(j, 1); else escolha.vs.push(v); ev.currentTarget.classList.toggle('marcado', j < 0);
            confirmar.disabled = !escolha.vs.length; confirmar.textContent = escolha.vs.length ? `Ligar ${nomeSel(escolha.b, escolha.c, escolha.vs, true)}` : 'Toque em um ou mais versículos'; } },
          el('b', { texto: v }), ' ', t);
      }), confirmar);
  }
}
async function confirmarLigacao(a, bKey) {
  const p = $('#painel'); p.scrollTop = 0;
  const x = lerSel(a), y = lerSel(bKey);
  const [t1, t2] = await Promise.all([textoSel(E.config.versao, x.b, x.c, x.vs), textoSel(E.config.versao, y.b, y.c, y.vs)]);
  const nota = el('input', { placeholder: 'Por que eles se ligam? (opcional)', maxlength: 500 });
  p.replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: 'Confirmar ligação' }),
    el('div', { class: 'cartao' }, el('b', { class: 'link', texto: nomeSel(x.b, x.c, x.vs) }), el('p', { texto: t1.map((z) => z.t).join(' ') })),
    el('div', { class: 'elo', texto: '⟷' }),
    el('div', { class: 'cartao' }, el('b', { class: 'link', texto: nomeSel(y.b, y.c, y.vs) }), el('p', { texto: t2.map((z) => z.t).join(' ') })),
    nota,
    el('div', { class: 'linha', style: 'margin-top:12px' },
      el('button', { class: 'btn', style: 'flex:1', onclick: () => { salvarLigacao(a, bKey, nota.value); fecharPainel(); limparSelecao(); } }, 'Ligar e salvar'),
      el('button', { class: 'btn fantasma', onclick: () => desenharEscolha() }, 'Voltar')));
}
function salvarLigacao(a, bKey, nota = '') {
  if (E.ligacoes.some((x) => (x.a === a && x.b === bKey) || (x.a === bKey && x.b === a))) { aviso('Esses versículos já estão ligados'); return false; }
  E.ligacoes.push({ a, b: bKey, nota: String(nota).trim().slice(0, 500), d: Date.now() }); salvar();
  aviso(`🔗 ${nomeK(a, true)} ⟷ ${nomeK(bKey, true)} salvo em Ligados`); confete(false); render(); return true;
}
function ligarDireto(a, bKey) { if (salvarLigacao(a, bKey)) desenharPainel(); }

