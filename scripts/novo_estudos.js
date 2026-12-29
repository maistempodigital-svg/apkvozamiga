// ---------- FAVORITOS ----------
let filtroFav = 'todos';
async function telaFavoritos(m) {
  const favs = [...E.favoritos].sort((a, b) => b.d - a.d);
  const total = favs.reduce((n, f) => n + lerSel(f.r).vs.length, 0);
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '⭐' }), el('div', {}, el('h2', { texto: 'Versos preferidos' }),
    el('div', { class: 'suave', texto: favs.length ? `${favs.length} seleção(ões) · ${total} versículo(s)` : 'Seus versículos favoritos ficam aqui' }))));
  if (!favs.length) {
    add(m, el('div', { class: 'vazio grande' }, el('div', { class: 'vazio-icone', texto: '☆' }),
      el('p', { texto: 'Na leitura, toque em um ou vários versículos e depois em ☆ Favoritar.' })));
    return;
  }
  const livrosFav = [...new Set(favs.map((f) => lerSel(f.r).b))].sort((a, b) => a - b);
  add(m, el('div', { class: 'filtros' }, el('button', { class: filtroFav === 'todos' ? 'ativa' : '', onclick: () => { filtroFav = 'todos'; render(); } }, 'Todos'),
    ...livrosFav.map((b) => el('button', { class: filtroFav === b ? 'ativa' : '', style: `--cor:${CORES[generoDe(b)]}`, onclick: () => { filtroFav = b; render(); } }, livro(b).nome))));
  for (const f of favs) {
    const x = lerSel(f.r); if (filtroFav !== 'todos' && x.b !== filtroFav) continue;
    const t = await textoSel(E.config.versao, x.b, x.c, x.vs);
    const corpo = el('p', { class: 'fav-texto' });
    for (const y of t) { if (x.vs.length > 1) corpo.append(el('sup', { texto: y.v })); corpo.append(y.t, ' '); }
    add(m, el('div', { class: 'cartao fav', style: `--cor:${CORES[generoDe(x.b)]}` },
      el('div', { class: 'entre' }, el('button', { class: 'fav-ref', onclick: () => abrir(x.b, x.c, x.vs[0]) }, nomeSel(x.b, x.c, x.vs)),
        el('div', { class: 'linha' },
          el('button', { class: 'lixo', 'aria-label': 'Copiar', onclick: () => copiar(`${nomeSel(x.b, x.c, x.vs)} — ${t.map((y) => y.t).join(' ')}`) }, '📋'),
          el('button', { class: 'lixo', 'aria-label': 'Remover', onclick: () => { E.favoritos = E.favoritos.filter((y) => y !== f); salvar(); render(); } }, '🗑'))),
      corpo, E.notas[f.r] ? el('p', { class: 'suave', texto: `📝 ${E.notas[f.r]}` }) : null));
  }
}

// ---------- LIGADOS ----------
let segEstudo = 'ligacoes';
async function telaEstudos(m) {
  const seg = (id, nome) => el('button', { class: segEstudo === id ? 'ativa' : '', onclick: () => { segEstudo = id; render(); } }, nome);
  add(m, el('div', { class: 'seg' }, seg('ligacoes', '🔗 Versos ligados'), seg('textos', '📋 Colar texto')));
  if (segEstudo === 'ligacoes') {
    if (!E.ligacoes.length) { add(m, el('div', { class: 'vazio grande' }, el('div', { class: 'vazio-icone', texto: '🔗' }), el('p', { texto: 'Nenhum versículo ligado ainda.' }), el('p', { class: 'suave', texto: 'Na leitura: toque em um ou vários versículos → 🔗 Ligar → toque no livro, no capítulo e nos versículos.' }))); return; }
    for (const x of [...E.ligacoes].reverse()) {
      const a = lerSel(x.a), b = lerSel(x.b);
      const [t1, t2] = await Promise.all([textoSel(E.config.versao, a.b, a.c, a.vs), textoSel(E.config.versao, b.b, b.c, b.vs)]);
      add(m, el('div', { class: 'cartao ligacao' },
        el('div', { class: 'entre' }, el('div', { class: 'lig' },
          el('button', { class: 'link', onclick: () => abrir(a.b, a.c, a.vs[0]) }, nomeSel(a.b, a.c, a.vs, true)), el('span', { class: 'seta-lig', texto: '⟷' }),
          el('button', { class: 'link', onclick: () => abrir(b.b, b.c, b.vs[0]) }, nomeSel(b.b, b.c, b.vs, true))),
        el('button', { class: 'lixo', 'aria-label': 'Apagar', onclick: () => { E.ligacoes = E.ligacoes.filter((y) => y !== x); salvar(); render(); } }, '🗑')),
        el('p', { class: 'lig-t', texto: t1.map((z) => z.t).join(' ') }), el('p', { class: 'lig-t', texto: t2.map((z) => z.t).join(' ') }),
        x.nota ? el('p', { class: 'suave', texto: `📝 ${x.nota}` }) : null));
    }
  } else {
    const titulo = el('input', { placeholder: 'Título do estudo', maxlength: 120 });
    const ta = el('textarea', { maxlength: 20000, placeholder: 'Cole aqui um texto, sermão ou anotação. O app encontra as referências (ex.: Dn 8:14, Ap 14:6-12) sozinho.' });
    const previa = el('div');
    const analisar = () => {
      const refs = acharRefs(ta.value); previa.replaceChildren();
      if (ta.value.trim()) previa.append(el('p', { class: 'suave', texto: `${refs.length} referência(s) encontrada(s)` }), ...refs.map((r) => el('span', { class: 'tag-ref', texto: nomeRef(r.b, r.c, r.v, r.v2) })));
      return refs;
    };
    ta.addEventListener('input', analisar);
    add(m, el('div', { class: 'cartao' }, el('h3', { texto: 'Novo estudo a partir de um texto' }), titulo, el('div', { style: 'height:8px' }), ta, previa,
      el('button', { class: 'btn largo', style: 'margin-top:10px', onclick: () => {
        if (!ta.value.trim()) return aviso('Cole um texto primeiro');
        const refs = analisar().filter((r) => r.v);
        E.estudos.push({ id: String(Date.now()), titulo: titulo.value.trim().slice(0, 120) || `Estudo de ${new Date().toLocaleDateString('pt-BR')}`, texto: ta.value.slice(0, 20000),
          refs: refs.map((r) => `${r.b}.${r.c}.${r.v}${r.v2 !== r.v ? '-' + r.v2 : ''}`), d: Date.now() });
        salvar(); aviso(`Estudo salvo com ${refs.length} referência(s)`); render();
      } }, 'Salvar estudo')));
    for (const s of [...E.estudos].reverse()) {
      const cart = el('div', { class: 'cartao' }, el('div', { class: 'entre' }, el('h3', { texto: s.titulo }),
        el('button', { class: 'lixo', 'aria-label': 'Apagar estudo', onclick: () => { E.estudos = E.estudos.filter((y) => y !== s); salvar(); render(); } }, '🗑')),
      el('p', { class: 'suave', texto: s.texto.length > 220 ? s.texto.slice(0, 220) + '…' : s.texto }));
      for (const r of s.refs) {
        const [b, c, vv] = r.split('.'); const [v, v2] = vv.split('-').map(Number);
        cart.append(el('button', { class: 'tag-ref', onclick: () => abrir(+b, +c, v) }, nomeRef(+b, +c, v, v2)));
      }
      add(m, cart);
    }
  }
}

