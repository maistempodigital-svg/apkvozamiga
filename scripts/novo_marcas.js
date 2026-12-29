// ---------- MARCA-TEXTO (marcações com título, descrição, data e cor) ----------
const dataHora = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const ehHoje = (t) => hojeStr(new Date(t)) === hojeStr();
function marcarEm(mc, k) {
  if (mc.itens.some((i) => i.r === k)) { aviso(`Já está em "${mc.titulo}"`); return; }
  mc.itens.push({ r: k, d: Date.now() }); salvar();
  aviso(`🖍️ ${nomeK(k, true)} → ${mc.titulo}`); confete(false);
  const { b, c, vs } = lerSel(k);
  for (const v of vs) { const e = document.getElementById(`v${v}`); if (e) { e.classList.add('salvo', 'pinta'); e.style.setProperty('--mc', mc.cor); } }
  limparSelecao();
}
function desmarcarDe(mc, k) { mc.itens = mc.itens.filter((i) => i.r !== k); salvar(); }
function formMarcacao(existente, aoSalvar) {
  const tit = el('input', { placeholder: 'Título (ex.: Sermão — A fé de Abraão)', maxlength: 120 }); tit.value = existente?.titulo || '';
  const desc = el('textarea', { placeholder: 'Descrição: o que o pastor falou, ideias principais…', maxlength: 3000 }); desc.value = existente?.desc || '';
  let cor = existente?.cor || CORES_MARCA[E.marcacoes.length % CORES_MARCA.length];
  const cores = el('div', { class: 'cores' }, ...CORES_MARCA.map((x) => el('button', { class: 'cor' + (x === cor ? ' on' : ''), style: `--c:${x}`, 'aria-label': 'Cor',
    onclick: (ev) => { cor = x; cores.querySelectorAll('.cor').forEach((z) => z.classList.remove('on')); ev.currentTarget.classList.add('on'); } })));
  return el('div', { class: 'cartao form-marca' }, el('h3', { texto: existente ? 'Editar marcação' : '✨ Nova marcação' }),
    el('div', { class: 'suave', texto: existente ? `Criada em ${dataHora(existente.criado)}` : `Data: ${dataHora(Date.now())}` }),
    tit, desc, el('div', { class: 'suave', texto: 'Cor do marca-texto' }), cores,
    el('button', { class: 'btn largo', onclick: () => {
      const t = tit.value.trim(); if (!t) { tit.focus(); return aviso('Dê um título'); }
      if (existente) { existente.titulo = t.slice(0, 120); existente.desc = desc.value.trim().slice(0, 3000); existente.cor = cor; salvar(); aoSalvar(existente); return; }
      const mc = { id: `m${Date.now().toString(36)}`, titulo: t.slice(0, 120), desc: desc.value.trim().slice(0, 3000), cor, criado: Date.now(), itens: [] };
      E.marcacoes.push(mc); salvar(); aoSalvar(mc);
    } }, existente ? 'Salvar' : 'Criar marcação'));
}
function desenharMarcar(k, criando) {
  const p = $('#painel');
  const lista = [...E.marcacoes].sort((a, b) => Math.max(b.criado, ...b.itens.map((i) => i.d)) - Math.max(a.criado, ...a.itens.map((i) => i.d)));
  const hoje = lista.filter((x) => ehHoje(x.criado) || x.itens.some((i) => ehHoje(i.d)));
  const outras = lista.filter((x) => !hoje.includes(x));
  const cartao = (mc) => {
    const tem = mc.itens.some((i) => i.r === k);
    return el('div', { class: 'marca-opcao' + (tem ? ' tem' : ''), style: `--mc:${mc.cor}` },
      el('button', { class: 'marca-corpo', onclick: () => { if (tem) { desmarcarDe(mc, k); aviso('Removido da marcação'); render(); desenharMarcar(k); } else { fecharPainel(); marcarEm(mc, k); } } },
        el('i', { class: 'marca-cor' }), el('span', {}, el('b', { texto: mc.titulo }), el('small', { texto: `${mc.itens.length} texto(s) · ${dataHora(mc.criado)}` })), el('span', { class: 'marca-check', texto: tem ? '✓' : '+' })),
      el('button', { class: 'marca-ativa' + (E.ativa === mc.id ? ' on' : ''), title: 'Marcação ativa', 'aria-label': 'Usar como marcação ativa',
        onclick: () => { E.ativa = E.ativa === mc.id ? null : mc.id; salvar(); aviso(E.ativa ? `⚡ "${mc.titulo}" ativa: cada Marcar cai direto nela` : 'Marcação ativa desligada'); desenharMarcar(k); mostrarBarraSel(); } }, '⚡'));
  };
  p.replaceChildren(el('div', { class: 'alca' }),
    el('div', { class: 'entre' }, el('h2', { texto: `🖍️ Marcar ${nomeK(k, true)}` }), el('button', { class: 'lixo', 'aria-label': 'Fechar', onclick: () => fecharPainel() }, '✕')),
    criando || !E.marcacoes.length ? formMarcacao(null, (mc) => { fecharPainel(); marcarEm(mc, k); })
      : el('button', { class: 'btn largo fantasma', onclick: () => desenharMarcar(k, true) }, '＋ Nova marcação (título, descrição, data)'),
    hoje.length ? el('div', { class: 'secao-titulo-painel', texto: '📅 De hoje' }) : null, ...hoje.map(cartao),
    outras.length ? el('div', { class: 'secao-titulo-painel', texto: 'Anteriores' }) : null, ...outras.map(cartao),
    E.marcacoes.length ? el('p', { class: 'suave', texto: '⚡ = marcação ativa: com ela ligada, o botão Marcar já guarda direto nela (bom durante o culto).' }) : null);
}
function textoParaEnviar(mc, textos) {
  let t = `📖 *${mc.titulo}*\n_${dataHora(mc.criado)}_\n`;
  if (mc.desc) t += `\n${mc.desc}\n`;
  for (const { nome, texto } of textos) t += `\n*${nome}*\n${texto}\n`;
  return `${t}\n— ${VERSOES[E.config.versao].nome} · Bíblia Estudo`;
}
async function enviar(titulo, texto) {
  try { if (nativo) { await Compartilhar.share({ title: titulo, text: texto, dialogTitle: 'Enviar' }); return; } } catch (e) { if (/cancel/i.test(String(e?.message || e))) return; }
  if (navigator.share) { try { await navigator.share({ title: titulo, text: texto }); return; } catch { return; } }
  copiar(texto);
}
async function telaMarcas(m) {
  if (navMarca) return telaMarcaAberta(m);
  const lista = [...E.marcacoes].sort((a, b) => b.criado - a.criado);
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '🖍️' }), el('div', {}, el('h2', { texto: 'Marca-texto' }),
    el('div', { class: 'suave', texto: lista.length ? `${lista.length} marcação(ões)` : 'Sermões, estudos e textos do dia' }))));
  const ativa = E.marcacoes.find((x) => x.id === E.ativa);
  if (ativa) add(m, el('div', { class: 'banner-ativa', style: `--mc:${ativa.cor}` }, el('span', { texto: '⚡' }), el('div', {}, el('b', { texto: `Ativa: ${ativa.titulo}` }), el('small', { texto: 'Cada "Marcar" na leitura entra direto aqui' })),
    el('button', { class: 'btn pequeno fantasma', onclick: () => { E.ativa = null; salvar(); render(); } }, 'Desligar')));
  const novo = el('div', { class: 'novo-wrap' });
  add(m, el('button', { class: 'btn largo', onclick: () => { novo.replaceChildren(formMarcacao(null, (mc) => { E.ativa = mc.id; salvar(); aviso(`⚡ "${mc.titulo}" criada e ativa. Agora toque nos textos e em Marcar.`); ir(() => { navMarca = mc.id; }); })); } }, '＋ Nova marcação'), novo);
  if (!lista.length) { add(m, el('div', { class: 'vazio grande' }, el('div', { class: 'vazio-icone', texto: '🖍️' }), el('p', { texto: 'Crie uma marcação (ex.: o sermão de hoje) e vá marcando os textos na leitura.' }))); return; }
  let mesAnt = '';
  for (const mc of lista) {
    const mes = new Date(mc.criado).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    if (mes !== mesAnt) { add(m, el('div', { class: 'mes', texto: mes })); mesAnt = mes; }
    const primeiro = mc.itens[0] ? await textoSel(E.config.versao, ...(({ b, c, vs }) => [b, c, vs])(lerSel(mc.itens[0].r))) : [];
    add(m, el('button', { class: 'cartao marca-card', style: `--mc:${mc.cor}`, onclick: () => ir(() => { navMarca = mc.id; }) },
      el('div', { class: 'marca-data' }, el('b', { texto: new Date(mc.criado).getDate() }), el('span', { texto: new Date(mc.criado).toLocaleDateString('pt-BR', { weekday: 'short' }) })),
      el('div', { class: 'marca-info' }, el('div', { class: 'entre' }, el('h3', { texto: mc.titulo }), E.ativa === mc.id ? el('span', { class: 'selo', texto: '⚡ ativa' }) : null),
        mc.desc ? el('p', { class: 'suave marca-desc', texto: mc.desc }) : null,
        primeiro.length ? el('p', { class: 'marca-trecho', texto: `“${primeiro.map((x) => x.t).join(' ').slice(0, 120)}…”` }) : null,
        el('div', { class: 'marca-rodape' }, el('span', { texto: `🖍️ ${mc.itens.length} texto(s)` }), el('span', { texto: dataHora(mc.criado).split(' ')[1] || '' })))));
  }
}
async function telaMarcaAberta(m) {
  const mc = E.marcacoes.find((x) => x.id === navMarca);
  if (!mc) { navMarca = null; return telaMarcas(m); }
  const textos = [];
  for (const it of mc.itens) { const { b, c, vs } = lerSel(it.r); textos.push({ it, b, c, vs, nome: nomeSel(b, c, vs), t: await textoSel(E.config.versao, b, c, vs) }); }
  if (aba !== 'marcas' || navMarca !== mc.id) return;
  const edicao = el('div');
  add(m, el('div', { class: 'marca-cabeca', style: `--mc:${mc.cor}` },
      el('div', { class: 'suave', texto: `📅 ${dataHora(mc.criado)}` }), el('h1', { texto: mc.titulo }), mc.desc ? el('p', { class: 'marca-desc-grande', texto: mc.desc }) : null,
      el('div', { class: 'acoes-marca' },
        el('button', { class: 'btn pequeno', onclick: () => enviar(mc.titulo, textoParaEnviar(mc, textos.map((x) => ({ nome: x.nome, texto: x.t.map((y) => y.t).join(' ') })))) }, '📤 Enviar'),
        el('button', { class: 'btn pequeno fantasma' + (E.ativa === mc.id ? ' on' : ''), onclick: () => { E.ativa = E.ativa === mc.id ? null : mc.id; salvar(); aviso(E.ativa ? '⚡ Ativa: marque textos na leitura que eles entram aqui' : 'Marcação ativa desligada'); render(); } }, E.ativa === mc.id ? '⚡ Ativa' : '⚡ Ativar'),
        el('button', { class: 'btn pequeno fantasma', onclick: () => edicao.replaceChildren(formMarcacao(mc, () => render())) }, '✏️ Editar'),
        el('button', { class: 'btn pequeno fantasma perigo', onclick: () => abrirPainel(() => $('#painel').replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: 'Apagar marcação?' }),
          el('p', { texto: `"${mc.titulo}" e os ${mc.itens.length} texto(s) marcados nela serão apagados do app. Não dá para desfazer.` }),
          el('div', { class: 'linha' }, el('button', { class: 'btn', onclick: () => { E.marcacoes = E.marcacoes.filter((x) => x !== mc); if (E.ativa === mc.id) E.ativa = null; salvar(); fecharPainel(); voltar(); aviso('Marcação apagada'); } }, 'Apagar'),
            el('button', { class: 'btn fantasma', onclick: () => fecharPainel() }, 'Cancelar')))) }, '🗑'))),
    edicao);
  if (!textos.length) add(m, el('div', { class: 'vazio' }, el('p', { texto: 'Nenhum texto ainda.' }), el('p', { class: 'suave', texto: 'Deixe esta marcação ⚡ ativa, vá na leitura, toque nos versículos e em Marcar.' })));
  textos.forEach((x, i) => {
    const corpo = el('p', { class: 'fav-texto' });
    for (const y of x.t) { if (x.vs.length > 1) corpo.append(el('sup', { texto: y.v })); corpo.append(y.t, ' '); }
    add(m, el('div', { class: 'cartao texto-marcado', style: `--mc:${mc.cor}` },
      el('div', { class: 'entre' }, el('span', { class: 'ordem', texto: i + 1 }), el('button', { class: 'fav-ref', onclick: () => abrir(x.b, x.c, x.vs[0]) }, x.nome),
        el('span', { class: 'suave pequeno', texto: dataHora(x.it.d) }), el('button', { class: 'lixo', 'aria-label': 'Tirar desta marcação', onclick: () => { desmarcarDe(mc, x.it.r); render(); } }, '✕')),
      corpo));
  });
}

// ---------- PLANOS DE LEITURA ----------
const PLANOS = {
  ano: { nome: 'Bíblia em 1 ano', dias: 365, de: 1, ate: 66 },
  nt90: { nome: 'Novo Testamento em 90 dias', dias: 90, de: 40, ate: 66 },
  evang30: { nome: 'Evangelhos em 30 dias', dias: 30, de: 40, ate: 43 },
  sl60: { nome: 'Salmos e Provérbios em 60 dias', dias: 60, de: 19, ate: 20 },
};
function capsDoPlano(id) { const p = PLANOS[id], out = []; for (let b = p.de; b <= p.ate; b++) livro(b).caps.forEach((_, i) => out.push([b, i + 1])); return out; }
function diaDoPlano() { const [a, mm, d] = E.plano.inicio.split('-').map(Number); return Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(a, mm - 1, d).getTime()) / 864e5); }
function leituraDoDia(dia) {
  const p = PLANOS[E.plano.id], caps = capsDoPlano(E.plano.id), n = caps.length;
  const d = Math.min(Math.max(dia, 0), p.dias - 1);
  return caps.slice(Math.floor(d * n / p.dias), Math.floor((d + 1) * n / p.dias));
}
function cartaoPlanoHoje() {
  if (!E.plano) return null;
  const p = PLANOS[E.plano.id], dia = diaDoPlano();
  if (dia >= p.dias) return el('div', { class: 'cartao plano-hoje' }, el('b', { texto: `🏁 ${p.nome}: período terminado` }), el('div', { class: 'suave', texto: 'Veja em Progresso se faltou algum capítulo.' }));
  const hoje = leituraDoDia(dia), feitos = hoje.filter(([b, c]) => E.lidos[`${b}.${c}`]).length;
  return el('div', { class: 'cartao plano-hoje' + (feitos === hoje.length ? ' feito' : '') },
    el('div', { class: 'entre' }, el('b', { texto: `📅 ${p.nome} · dia ${dia + 1} de ${p.dias}` }), el('span', { class: 'selo', texto: feitos === hoje.length ? '✓ feito' : `${feitos}/${hoje.length}` })),
    el('div', { class: 'plano-caps' }, ...hoje.map(([b, c]) => el('button', { class: E.lidos[`${b}.${c}`] ? 'lido' : '', onclick: () => abrir(b, c) }, `${livro(b).abrev} ${c}`))));
}
function cartaoPlanos() {
  const atual = E.plano && PLANOS[E.plano.id];
  const c = el('div', { class: 'cartao' }, el('h3', { texto: '📅 Planos de leitura' }));
  if (atual) {
    const caps = capsDoPlano(E.plano.id), lidos = caps.filter(([b, cc]) => E.lidos[`${b}.${cc}`]).length, dia = diaDoPlano();
    const esperado = Math.min(caps.length, Math.floor(Math.min(dia + 1, atual.dias) * caps.length / atual.dias));
    c.append(el('p', {}, el('b', { texto: atual.nome }), ` · começou em ${E.plano.inicio.split('-').reverse().join('/')}`),
      el('div', { class: 'barra' }, el('i', { style: `width:${Math.round(lidos / caps.length * 100)}%` })),
      el('p', { class: 'suave', texto: `${lidos} de ${caps.length} capítulos · ${lidos >= esperado ? '✓ em dia' : `${esperado - lidos} capítulo(s) atrasado(s)`}` }),
      cartaoPlanoHoje() || '', el('button', { class: 'btn pequeno fantasma', onclick: () => { E.plano = null; salvar(); render(); } }, 'Parar plano'));
  } else {
    c.append(el('p', { class: 'suave', texto: 'Escolha um plano. A leitura do dia aparece na tela inicial.' }),
      ...Object.entries(PLANOS).map(([id, p]) => el('button', { class: 'opcao-livro', onclick: () => { E.plano = { id, inicio: hojeStr() }; salvar(); render(); aviso(`📅 ${p.nome} começou hoje!`); confete(false); } },
        el('span', { class: 'opcao-ic', texto: '📖' }), el('span', {}, el('b', { texto: p.nome }), el('small', { texto: `${Math.ceil(capsDoPlano(id).length / p.dias * 10) / 10} capítulos por dia` })))));
  }
  return c;
}

