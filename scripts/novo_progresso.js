function telaProgresso(m) {
  const total = capsLidos(), pct = Math.round(total / 1189 * 100);
  const contaFaixa = (de, ate) => { let n = 0, t = 0; for (let b = de; b <= ate; b++) { const l = livro(b); t += l.caps.length; n += capsLidosLivro(l); } return [n, t]; };
  const [at, atT] = contaFaixa(1, 39), [nt, ntT] = contaFaixa(40, 66);
  const hoje = Object.values(E.lidos).filter((t) => ehHoje(t)).length;
  const semana = Object.values(E.lidos).filter((t) => Date.now() - t < 7 * 864e5).length;
  const caixa = (ic, num, rot, cor) => el('div', { class: 'caixa-prog', style: cor ? `--cor:${cor}` : null }, el('span', { class: 'caixa-ic', texto: ic }), el('b', { class: 'conta', texto: num }), el('span', { texto: rot }));
  add(m,
    el('div', { class: 'prog-hero' },
      el('div', { class: 'anel grande', style: `--p:${pct};--cor:var(--ouro)` }, el('b', { texto: `${pct}%` }), el('small', { texto: 'da Bíblia' })),
      el('div', {}, el('h2', { texto: `${total} capítulos lidos` }), el('div', { class: 'suave', texto: `Faltam ${1189 - total} · ${livrosCompletos()} de 66 livros completos` }),
        el('div', { class: 'suave', texto: 'Vale ler em qualquer ordem: tudo conta.' }))),
    el('div', { class: 'grade-caixas' },
      caixa('📖', total, 'capítulos lidos'), caixa('⏳', 1189 - total, 'faltam'), caixa('🔥', sequencia(), 'dias seguidos'),
      caixa('☀️', hoje, 'lidos hoje'), caixa('📅', semana, 'nos últimos 7 dias'), caixa('📚', livrosCompletos(), 'livros completos')),
    el('div', { class: 'grade-test' },
      ...[['Antigo Testamento', at, atT, '#a8722a'], ['Novo Testamento', nt, ntT, '#2f5d7c']].map(([nome, n, t, cor]) => el('div', { class: 'caixa-test', style: `--cor:${cor}` },
        el('div', { class: 'entre' }, el('b', { texto: nome }), el('span', { class: 'suave', texto: `${n}/${t}` })),
        el('div', { class: 'barra' }, el('i', { style: `width:${Math.round(n / t * 100)}%;background:${cor}` })),
        el('div', { class: 'suave pequeno', texto: `${Math.round(n / t * 100)}% · faltam ${t - n}` })))),
    cartaoPlanos(),
    el('div', { class: 'secao-titulo', texto: 'Por gênero' }),
    el('div', { class: 'grade-generos' }, ...INFO.generos.map((g, gi) => {
      const [n, t] = contaFaixa(g.de, g.ate), p = Math.round(n / t * 100);
      return el('button', { class: 'caixa-genero', style: `--cor:${CORES[gi]}`, onclick: () => document.getElementById(`g${gi}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) },
        el('div', { class: 'anel mini', style: `--p:${p};--cor:${CORES[gi]}` }, el('b', { texto: `${p}%` })), el('span', { texto: g.nome }), el('small', { texto: `${n}/${t}` }));
    })),
    el('div', { class: 'cartao' }, el('div', { class: 'entre' }, el('div', {}, el('h3', { texto: '🔔 Lembrete diário' }),
      el('p', { class: 'suave', texto: E.config.lembrete.ativo ? `Ligado às ${E.config.lembrete.hora}` : 'Desligado' })),
      el('button', { class: 'btn pequeno fantasma', onclick: () => irAba('ajustes') }, 'Ajustar'))));
  INFO.generos.forEach((g, gi) => {
    const lista = el('div', { class: 'cartao', id: `g${gi}` }, el('div', { class: 'genero', style: `--cor:${CORES[gi]}` }, el('span', { class: 'ponto' }), g.nome));
    for (const l of LIVROS.slice(g.de - 1, g.ate)) {
      const n = capsLidosLivro(l), p = Math.round(n / l.caps.length * 100);
      lista.append(el('button', { class: 'livro-prog', style: 'width:100%;text-align:left', onclick: () => ir(() => { aba = 'inicio'; navLivro = l.id; navCap = null; }) },
        el('div', { class: 'entre' }, el('span', { texto: (p === 100 ? '✅ ' : '') + l.nome }), el('span', { class: 'suave', texto: `${n}/${l.caps.length}` })),
        el('div', { class: 'barra' }, el('i', { style: `width:${p}%;background:${CORES[gi]}` }))));
    }
    add(m, lista);
  });
}

// ---------- VERSO DO DIA ----------
let VERSOS_DIA = [];
function diaDoAno(d = new Date()) { return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); }
function versoDoDia(d) { const n = diaDoAno(d), t = VERSOS_DIA[n % VERSOS_DIA.length]; return { tema: t.t, k: t.r[Math.floor(n / VERSOS_DIA.length) % t.r.length] }; }
async function cartaoVerso(d, grande) {
  const { tema, k } = versoDoDia(d), x = lerSel(k);
  const t = (await textoSel(E.config.versao, x.b, x.c, x.vs)).map((y) => y.t).join(' ');
  const nome = nomeSel(x.b, x.c, x.vs);
  const quando = ehHoje(d.getTime()) ? 'Verso de hoje' : d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
  return el('div', { class: 'verso-dia' + (grande ? ' grande' : ''), style: `--cor:${CORES[generoDe(x.b)]}` },
    el('div', { class: 'entre' }, el('span', { class: 'tema-chip', texto: `✨ ${tema}` }), el('span', { class: 'suave pequeno', texto: quando })),
    el('blockquote', { class: 'verso-texto', texto: `“${t}”` }),
    el('div', { class: 'verso-ref', texto: nome }),
    el('div', { class: 'acoes-marca' },
      el('button', { class: 'btn pequeno', onclick: () => enviar(nome, `✨ *${tema}*\n\n“${t}”\n*${nome}*\n\n— ${VERSOES[E.config.versao].nome} · Bíblia Estudo`) }, '📤 Enviar'),
      el('button', { class: 'btn pequeno fantasma', onclick: async () => { pararVoz(); try { lendo = { b: x.b, c: x.c, v: x.vs[0] }; mostrarPlayer(); await falar(`${nome}. ${t}`); } catch { aviso('A voz do celular não está disponível'); } pararVoz(); } }, '🔊 Ouvir'),
      el('button', { class: 'btn pequeno fantasma', onclick: () => abrirPainel(() => desenharMarcar(k)) }, '🖍️ Marcar'),
      el('button', { class: 'btn pequeno fantasma', onclick: () => abrir(x.b, x.c, x.vs[0]) }, '📖 Ler capítulo')));
}
async function telaDia(m) {
  const hoje = new Date(), ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
  const [c1, c2] = await Promise.all([cartaoVerso(hoje, true), cartaoVerso(ontem)]);
  if (aba !== 'dia') return;
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '☀️' }), el('div', {}, el('h2', { texto: 'Verso do dia' }),
    el('div', { class: 'suave', texto: hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }) }))), c1,
  el('div', { class: 'secao-titulo', texto: 'Ontem' }), c2,
  el('div', { class: 'secao-titulo', texto: 'Temas que se revezam a cada dia' }),
  el('div', { class: 'opcoes' }, ...VERSOS_DIA.map((t) => el('span', { class: 'tema-chip leve', texto: t.t }))));
}

// ---------- LEMBRETE DENTRO DO APP ----------
function textoLembrete() {
  if (E.plano) {
    const r = contaPlano(E.plano.escopo, E.plano.porDia);
    if (!r.faltam) return null;
    const meta = Math.min(E.plano.porDia, r.faltam + r.hoje), resta = Math.max(0, meta - r.hoje);
    return resta ? `📖 Hoje faltam ${resta} capítulo(s) da sua meta · ${r.faltam} para completar o plano` : `✓ Meta de hoje feita! Faltam ${r.faltam} capítulos para completar o plano`;
  }
  if (!E.dias[hojeStr()]) return `📖 Que tal ler a Bíblia hoje? ${sequencia() ? `Sua sequência: 🔥 ${sequencia()} dia(s)` : 'Faltam ' + (1189 - capsLidos()) + ' capítulos para completar.'}`;
  return null;
}
function mostrarLembrete() {
  const t = textoLembrete(); if (!t) return;
  const e = $('#lembrete');
  e.replaceChildren(el('span', { texto: t }), el('button', { class: 'lixo', 'aria-label': 'Fechar', onclick: (ev) => { ev.stopPropagation(); e.classList.remove('aberto'); } }, '✕'));
  e.onclick = () => { e.classList.remove('aberto'); irAba('progresso'); };
  e.classList.add('aberto'); clearTimeout(mostrarLembrete.t); mostrarLembrete.t = setTimeout(() => e.classList.remove('aberto'), 7000);
}

