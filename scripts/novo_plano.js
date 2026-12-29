// ---------- PLANO DE LEITURA INTELIGENTE ----------
// Conta tudo que foi lido (em qualquer ordem), acumula o que faltou de ontem, divide o dia em turnos e sugere capítulos rápidos.
const ESCOPOS = {
  biblia: { nome: 'Bíblia toda', de: 1, ate: 66 },
  at: { nome: 'Antigo Testamento', de: 1, ate: 39 },
  nt: { nome: 'Novo Testamento', de: 40, ate: 66 },
  evangelhos: { nome: 'Evangelhos', de: 40, ate: 43 },
  cartas: { nome: 'Cartas', de: 45, ate: 65 },
  sabedoria: { nome: 'Salmos e Sabedoria', de: 18, ate: 22 },
  profetas: { nome: 'Profetas', de: 23, ate: 39 },
};
let TAMANHOS = {};
const minutosCap = (b, c) => Math.max(1, Math.round(((TAMANHOS[b] || [])[c - 1] || 3000) / 1000));
const inicioDia = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
function capsDoEscopo(esc) { const p = ESCOPOS[esc], out = []; for (let b = p.de; b <= p.ate; b++) livro(b).caps.forEach((_, i) => out.push([b, i + 1])); return out; }
function contaPlano(esc, porDia) {
  const caps = capsDoEscopo(esc), lidos = caps.filter(([b, c]) => E.lidos[`${b}.${c}`]).length, faltam = caps.length - lidos;
  const dias = Math.max(1, Math.ceil(faltam / Math.max(1, porDia)));
  const fim = new Date(); fim.setDate(fim.getDate() + dias - 1);
  const hoje = caps.filter(([b, c]) => E.lidos[`${b}.${c}`] && ehHoje(E.lidos[`${b}.${c}`])).length;
  return { total: caps.length, lidos, faltam, dias, fim, hoje, caps };
}
function estadoPlano() {
  // quanto devia ter lido até ontem × quanto leu → atraso que soma na meta de hoje
  const p = E.plano; if (!p) return null;
  const [a, mm, d] = p.fixado.split('-').map(Number); const ini = new Date(a, mm - 1, d).getTime();
  const hojeIni = inicioDia(), dia = Math.max(0, Math.round((hojeIni - ini) / 864e5));
  const caps = capsDoEscopo(p.escopo);
  const tempos = caps.map(([b, c]) => E.lidos[`${b}.${c}`]).filter((t) => t && t >= ini);
  const ateOntem = tempos.filter((t) => t < hojeIni).length, hoje = tempos.filter((t) => t >= hojeIni).length;
  const faltamTotal = caps.filter(([b, c]) => !E.lidos[`${b}.${c}`]).length;
  const esperadoOntem = p.porDia * dia;
  const atraso = Math.max(0, esperadoOntem - ateOntem), adiantado = Math.max(0, ateOntem - esperadoOntem);
  const meta = Math.min(Math.max(0, p.porDia + atraso - adiantado), faltamTotal + hoje);
  const resta = Math.max(0, meta - hoje);
  // turnos: manhã (até 12h), tarde (12h–18h), noite
  const h = new Date().getHours(), turno = h < 12 ? 0 : h < 18 ? 1 : 2;
  const alvoTurno = (i) => Math.ceil(meta * (i + 1) / 3);
  const turnos = ['Manhã', 'Tarde', 'Noite'].map((nome, i) => ({ nome, alvo: alvoTurno(i) - (i ? alvoTurno(i - 1) : 0), feito: hoje >= alvoTurno(i), atual: i === turno }));
  // histórico: em dia ou atrasado ao fim de cada dia
  const hist = [];
  for (let i = Math.max(0, dia - 13); i <= dia; i++) {
    const fimDia = ini + (i + 1) * 864e5;
    const lidoAte = tempos.filter((t) => t < fimDia).length, noDia = tempos.filter((t) => t >= ini + i * 864e5 && t < fimDia).length;
    hist.push({ data: new Date(ini + i * 864e5), noDia, ok: lidoAte >= Math.min(p.porDia * (i + 1), caps.length), hoje: i === dia });
  }
  const cumpridas = hist.filter((x) => x.ok && !x.hoje).length + (resta === 0 && meta > 0 ? 1 : 0);
  return { dia, meta, hoje, resta, atraso, adiantado, faltamTotal, turnos, turno, hist, cumpridas, diasContados: hist.length };
}
function sugestoes(n = 3) {
  if (!E.plano) return { ordem: [], rapidos: [] };
  const naoLidos = capsDoEscopo(E.plano.escopo).filter(([b, c]) => !E.lidos[`${b}.${c}`]);
  const rapidos = [...naoLidos].sort((x, y) => (TAMANHOS[x[0]]?.[x[1] - 1] || 0) - (TAMANHOS[y[0]]?.[y[1] - 1] || 0)).slice(0, n);
  return { ordem: naoLidos.slice(0, n), rapidos };
}
const fmtData = (d) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
function intensidade(porDia) { return porDia <= 3 ? ['Leve', '#5c9b67'] : porDia <= 8 ? ['Moderado', '#c8913f'] : porDia <= 20 ? ['Intenso', '#d0703a'] : ['Maratona', '#c0503c']; }
const chipCap = ([b, c], rapido) => el('button', { class: 'chip-cap' + (rapido ? ' rapido' : ''), onclick: () => abrir(b, c) }, `${livro(b).abrev} ${c}`, el('small', { texto: `~${minutosCap(b, c)} min` }));
function cartaoPlanoHoje(compacto) {
  if (!E.plano) return null;
  const s = estadoPlano();
  if (!s.faltamTotal) return el('div', { class: 'cartao plano-hoje feito' }, el('b', { texto: `🏁 ${ESCOPOS[E.plano.escopo].nome}: tudo lido! Parabéns!` }));
  const pct = s.meta ? Math.min(100, Math.round(s.hoje / s.meta * 100)) : 100;
  const { ordem, rapidos } = sugestoes(compacto ? 3 : 4);
  const status = s.resta === 0 ? ['✓ Meta de hoje cumprida', 'ok'] : s.atraso ? [`⚠️ ${s.atraso} atrasado(s) de ontem somados hoje`, 'atraso'] : s.adiantado ? [`🚀 Você está ${s.adiantado} capítulo(s) adiantado`, 'ok'] : ['Em dia', 'ok'];
  return el('div', { class: 'cartao plano-hoje' + (s.resta === 0 ? ' feito' : s.atraso ? ' atrasado' : '') },
    el('div', { class: 'entre' }, el('b', { texto: `📅 Meta de hoje · ${ESCOPOS[E.plano.escopo].nome}` }), el('span', { class: 'selo', texto: `${s.hoje}/${s.meta}` })),
    el('div', { class: 'barra grossa' }, el('i', { style: `width:${pct}%` })),
    el('div', { class: `status-plano ${status[1]}`, texto: s.resta ? `${status[0]} · faltam ${s.resta} hoje` : status[0] }),
    el('div', { class: 'turnos' }, ...s.turnos.map((t) => el('div', { class: 'turno' + (t.feito ? ' feito' : '') + (t.atual ? ' atual' : '') },
      el('span', { texto: t.feito ? '✓' : t.nome === 'Manhã' ? '☀️' : t.nome === 'Tarde' ? '🌤️' : '🌙' }), el('b', { texto: t.nome }), el('small', { texto: `${t.alvo} cap.` })))),
    s.resta ? el('div', { class: 'sugestao' }, el('div', { class: 'suave pequeno', texto: '⚡ Mais rápidos para hoje (capítulos curtos):' }), el('div', { class: 'plano-caps' }, ...rapidos.map((x) => chipCap(x, true)))) : null,
    s.resta && !compacto ? el('div', { class: 'sugestao' }, el('div', { class: 'suave pequeno', texto: '📖 Ou continue na ordem:' }), el('div', { class: 'plano-caps' }, ...ordem.map((x) => chipCap(x)))) : null);
}
let rascunhoPlano = null; // ajuste antes de fixar
function cartaoPlanos() {
  const c = el('div', { class: 'cartao plano' });
  if (E.plano && !rascunhoPlano) {
    const p = E.plano, r = contaPlano(p.escopo, p.porDia), s = estadoPlano(), pct = Math.round(r.lidos / r.total * 100);
    const [nivel, cor] = intensidade(p.porDia);
    c.append(el('h3', { class: 'centro-txt', texto: '📅 Meu plano de leitura' }),
      el('div', { class: 'plano-resumo' },
        el('div', { class: 'anel grande', style: `--p:${pct};--cor:${cor}` }, el('b', { texto: `${pct}%` }), el('small', { texto: ESCOPOS[p.escopo].nome })),
        el('div', {}, el('b', { texto: `${p.porDia} capítulo(s) por dia` }), el('span', { class: 'nivel', style: `background:${cor}`, texto: nivel }),
          el('div', { class: 'suave', texto: `Desde ${p.fixado.split('-').reverse().join('/')} · dia ${s.dia + 1}` }))),
      el('div', { class: 'plano-nums' },
        el('div', {}, el('b', { class: 'conta', texto: r.lidos }), el('span', { texto: 'já lidos' })),
        el('div', {}, el('b', { class: 'conta', texto: r.faltam }), el('span', { texto: 'faltam' })),
        el('div', {}, el('b', { class: 'conta', texto: s.cumpridas }), el('span', { texto: `metas cumpridas de ${s.diasContados}` }))),
      el('p', { class: 'plano-fim', texto: r.faltam ? `🏁 Previsão para terminar: ${fmtData(r.fim)}` : '🏁 Plano concluído!' }),
      el('div', { class: 'suave pequeno centro-txt', texto: 'Últimos dias' }),
      el('div', { class: 'historico' }, ...s.hist.map((h) => el('div', { class: 'dia-hist' + (h.hoje ? ' hoje' : '') + (h.ok ? ' ok' : h.hoje ? '' : ' falhou') },
        el('b', { texto: h.hoje ? (s.resta ? '…' : '✓') : h.ok ? '✓' : '✗' }), el('small', { texto: h.data.toLocaleDateString('pt-BR', { weekday: 'narrow' }) }), el('span', { texto: h.noDia })))),
      el('p', { class: 'suave pequeno centro-txt', texto: 'Pode ler fora de ordem: tudo que você marca entra na conta. O que faltar num dia soma no dia seguinte.' }),
      el('div', { class: 'linha centro' }, el('button', { class: 'btn pequeno', onclick: () => { rascunhoPlano = { ...p }; render(); } }, '⚙️ Ajustar plano'),
        el('button', { class: 'btn pequeno fantasma', onclick: () => { E.plano = null; salvar(); render(); aviso('Plano encerrado'); agendarLembrete(true); } }, 'Encerrar')));
    return c;
  }
  const rp = rascunhoPlano || (rascunhoPlano = { escopo: 'biblia', porDia: 3 });
  const chips = el('div', { class: 'opcoes centro' });
  const slider = el('input', { type: 'range', min: 1, max: 60, step: 1, class: 'slider-plano', 'aria-label': 'Capítulos por dia' });
  const sliderDias = el('input', { type: 'range', min: 1, max: 730, step: 1, class: 'slider-plano dias', 'aria-label': 'Em quantos dias' });
  const numPorDia = el('b', { class: 'num-grande' }), numDias = el('b', { class: 'num-grande' });
  const barras = el('div', { class: 'medidor' }, ...Array.from({ length: 24 }, () => el('i')));
  const nivelEl = el('span', { class: 'nivel' }), resumoEl = el('div', { class: 'plano-previa' }), turnosEl = el('div', { class: 'suave pequeno centro-txt' });
  const atualizar = (de) => {
    const r = contaPlano(rp.escopo, 1);
    if (de === 'dias') rp.porDia = Math.max(1, Math.ceil(r.faltam / Math.max(1, +sliderDias.value)));
    rp.porDia = Math.min(60, Math.max(1, rp.porDia));
    const x = contaPlano(rp.escopo, rp.porDia);
    slider.value = rp.porDia; if (de !== 'dias') sliderDias.value = Math.min(730, x.dias);
    sliderDias.max = Math.max(1, Math.min(730, x.faltam || 1));
    numPorDia.textContent = rp.porDia; numDias.textContent = x.faltam ? x.dias : 0;
    const [nivel, cor] = intensidade(rp.porDia);
    nivelEl.textContent = nivel; nivelEl.style.background = cor;
    const acesas = Math.max(1, Math.round(Math.min(rp.porDia, 30) / 30 * 24));
    barras.querySelectorAll('i').forEach((b, i) => { b.classList.toggle('acesa', i < acesas); b.style.setProperty('--h', `${14 + i * 2.6}px`); b.style.setProperty('--d', `${i * 16}ms`); });
    barras.style.setProperty('--cor', cor);
    slider.style.setProperty('--pct', `${(rp.porDia - 1) / 59 * 100}%`);
    sliderDias.style.setProperty('--pct', `${(sliderDias.value - 1) / Math.max(1, sliderDias.max - 1) * 100}%`);
    const t = [Math.ceil(rp.porDia / 3), Math.ceil(rp.porDia * 2 / 3) - Math.ceil(rp.porDia / 3), rp.porDia - Math.ceil(rp.porDia * 2 / 3)];
    turnosEl.textContent = `Por turno: ☀️ ${t[0]} de manhã · 🌤️ ${t[1]} à tarde · 🌙 ${t[2]} à noite`;
    resumoEl.replaceChildren(
      el('div', {}, el('span', { texto: 'Já lidos' }), el('b', { texto: x.lidos })), el('div', {}, el('span', { texto: 'Faltam' }), el('b', { texto: x.faltam })),
      el('div', {}, el('span', { texto: 'Termina em' }), el('b', { texto: x.faltam ? fmtData(x.fim) : '—' })));
  };
  for (const [id, e] of Object.entries(ESCOPOS)) chips.append(el('button', { class: rp.escopo === id ? 'ativa' : '', onclick: (ev) => { rp.escopo = id; chips.querySelectorAll('button').forEach((b) => b.classList.remove('ativa')); ev.currentTarget.classList.add('ativa'); atualizar(); } }, e.nome));
  slider.addEventListener('input', () => { rp.porDia = +slider.value; atualizar('cap'); if (E.config.vibrar && navigator.vibrate) try { navigator.vibrate(3); } catch { /* */ } });
  sliderDias.addEventListener('input', () => atualizar('dias'));
  const mais = (d) => el('button', { class: 'passo-num', 'aria-label': d > 0 ? 'Mais' : 'Menos', onclick: () => { rp.porDia = Math.min(60, Math.max(1, rp.porDia + d)); atualizar('cap'); } }, d > 0 ? '+' : '−');
  c.append(el('h3', { class: 'centro-txt', texto: '📅 Montar meu plano' }),
    el('div', { class: 'suave centro-txt', texto: 'O que você quer ler?' }), chips,
    el('div', { class: 'plano-bloco' },
      el('div', { class: 'entre' }, el('span', { texto: 'Capítulos por dia' }), nivelEl),
      el('div', { class: 'linha centro' }, mais(-1), numPorDia, mais(1)),
      barras, slider, turnosEl),
    el('div', { class: 'plano-bloco' }, el('div', { class: 'entre' }, el('span', { texto: 'Ou em quantos dias' }), el('span', {}, numDias, ' dias')), sliderDias),
    resumoEl,
    el('div', { class: 'linha' },
      el('button', { class: 'btn fixar', onclick: () => { E.plano = { escopo: rp.escopo, porDia: rp.porDia, fixado: hojeStr() }; rascunhoPlano = null; salvar(); render(); aviso('📌 Plano fixado!'); confete(true); agendarLembrete(true); } }, '📌 Fixar plano'),
      E.plano ? el('button', { class: 'btn fantasma', onclick: () => { rascunhoPlano = null; render(); } }, 'Cancelar') : null));
  requestAnimationFrame(() => atualizar());
  return c;
}

