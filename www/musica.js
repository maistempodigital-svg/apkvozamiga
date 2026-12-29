// Hinos instrumentais tocados no próprio aparelho (sem internet, sem vozes).
// As melodias são de domínio público (partituras do Open Hymnal Project); o som é gerado aqui.

// sons gravados de instrumentos de verdade (amostras CC-BY 3.0, "tonejs-instruments" de Nicholaus Brosowsky, fontes VSCO-2 e Freesound)
const INSTR = {
  piano: { nome: 'Piano', bancos: ['piano'], segura: false },
  orgao: { nome: 'Órgão', bancos: ['orgao'], segura: true },
  harpa: { nome: 'Harpa', bancos: ['harpa'], segura: false },
  cordas: { nome: 'Violino e violoncelo', bancos: ['violino', 'violoncelo'], segura: true },
};
export const INSTRUMENTOS = Object.entries(INSTR).map(([id, x]) => [id, x.nome]);

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const PAUSA_ESTROFE = 1.2, PAUSA_HINO = 3;

export function criarMusica() {
  let ctx = null, saida = null, reverb = null, grupo = null, volume = 0.6, abaixado = false;
  let hinos = [], fila = [], pos = 0, rep = 0, inicioRep = 0, idxNota = 0, timer = null;
  let tocando = false, pausado = false, instr = 'piano', repetir = true, aleatorio = false;
  let mapa = null; const bancos = {}; // banco -> [[midi, AudioBuffer]]
  const ouvintes = new Set();
  const avisar = () => ouvintes.forEach((f) => { try { f(estado()); } catch { /* */ } });

  async function carregar() {
    if (hinos.length) return hinos;
    const r = await fetch('data/hinos.json');
    if (!r.ok) throw new Error('hinos');
    const lista = await r.json();
    hinos = Array.isArray(lista) ? lista.filter((h) => h && typeof h.id === 'string' && Array.isArray(h.notas)) : [];
    return hinos;
  }

  function impulso(seg, decai) {
    const n = Math.floor(ctx.sampleRate * seg), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** decai; }
    return b;
  }
  function preparar() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: 'playback' });
    saida = ctx.createGain(); saida.gain.value = volume;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    reverb = ctx.createConvolver(); reverb.buffer = impulso(2.6, 3);
    const molhado = ctx.createGain(); molhado.gain.value = 0.22;
    reverb.connect(molhado).connect(comp); saida.connect(comp); comp.connect(ctx.destination);
  }
  async function carregarBanco(nome) {
    if (bancos[nome]) return bancos[nome];
    if (!mapa) { const r = await fetch('data/sons/mapa.json'); if (!r.ok) throw new Error('sons'); mapa = await r.json(); }
    const lista = await Promise.all((mapa[nome] || []).map(async ([m, arq]) => {
      const r = await fetch(`data/sons/${arq}`); if (!r.ok) throw new Error('som');
      return [m, await ctx.decodeAudioData(await r.arrayBuffer())];
    }));
    if (!lista.length) throw new Error('banco vazio');
    bancos[nome] = lista; return lista;
  }
  // carrega os sons do instrumento escolhido; se algo falhar, usa o som sintetizado
  async function prepararInstrumento() {
    try { await Promise.all(INSTR[instr].bancos.map(carregarBanco)); return true; } catch { return false; }
  }
  const temBanco = () => INSTR[instr].bancos.every((b) => bancos[b]);
  function amostra(midi, voz) {
    let banco = INSTR[instr].bancos[0];
    if (instr === 'cordas') banco = (voz >= 2 ? midi <= 62 : midi < 55) ? 'violoncelo' : 'violino';
    let melhor = bancos[banco][0];
    for (const x of bancos[banco]) if (Math.abs(x[0] - midi) < Math.abs(melhor[0] - midi)) melhor = x;
    return melhor;
  }
  function notaGravada(t, dur, midi, voz) {
    const [m, buf] = amostra(midi, voz), segura = INSTR[instr].segura;
    const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = 2 ** ((midi - m) / 12);
    const forca = voz === 0 ? 0.55 : voz === 3 ? 0.42 : 0.3;
    const g = ctx.createGain(); src.connect(g); g.connect(grupo.seco); g.connect(grupo.envio);
    const tamanho = buf.duration / src.playbackRate.value;
    if (segura && dur > tamanho - 0.6) { src.loop = true; src.loopStart = Math.min(1.2, buf.duration * 0.3); src.loopEnd = buf.duration - 0.5; }
    let fim;
    if (segura) {
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(forca, t + (instr === 'cordas' ? 0.09 : 0.03));
      g.gain.setValueAtTime(forca, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.3); fim = t + dur + 0.35;
    } else {
      const solta = instr === 'harpa' ? Math.max(dur, 2.2) : dur;
      g.gain.setValueAtTime(forca, t); g.gain.setValueAtTime(forca, t + solta); g.gain.linearRampToValueAtTime(0, t + solta + 0.45);
      fim = Math.min(t + tamanho, t + solta + 0.5);
    }
    src.start(t); src.stop(fim);
    src.onended = () => { try { g.disconnect(); } catch { /* */ } };
  }
  function novoGrupo() {
    if (grupo) { try { grupo.seco.disconnect(); grupo.envio.disconnect(); } catch { /* */ } }
    const seco = ctx.createGain(), envio = ctx.createGain();
    seco.connect(saida); envio.gain.value = 1; envio.connect(reverb);
    grupo = { seco, envio };
  }

  // uma nota: voz 0 = melodia (mais forte), vozes de baixo mais suaves
  function nota(t, dur, midi, voz) {
    if (temBanco()) return notaGravada(t, dur, midi, voz);
    const f = hz(midi), forca = voz === 0 ? 0.2 : voz === 3 ? 0.13 : 0.085;
    const g = ctx.createGain(), sons = [];
    const osc = (tipo, mult, det = 0) => { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f * mult; o.detune.value = det; sons.push(o); return o; };
    let fim;
    if (instr === 'orgao') {
      const parc = [[1, 1], [2, 0.45], [3, 0.2], [4, 0.12]];
      for (const [m, a] of parc) { const ga = ctx.createGain(); ga.gain.value = a; osc('sine', m).connect(ga).connect(g); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(forca * 0.8, t + 0.05);
      g.gain.setValueAtTime(forca * 0.8, t + Math.max(0.06, dur - 0.06)); g.gain.linearRampToValueAtTime(0, t + dur + 0.12); fim = t + dur + 0.15;
    } else if (instr === 'cordas') {
      const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = Math.min(4000, f * 5); filtro.Q.value = 0.6;
      osc('sawtooth', 1, -6).connect(filtro); osc('sawtooth', 1, 6).connect(filtro); filtro.connect(g);
      const at = Math.min(0.18, dur * 0.4);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(forca * 0.45, t + at);
      g.gain.setValueAtTime(forca * 0.45, t + Math.max(at, dur - 0.05)); g.gain.linearRampToValueAtTime(0, t + dur + 0.35); fim = t + dur + 0.4;
    } else if (instr === 'harpa') {
      osc('triangle', 1).connect(g); const ga = ctx.createGain(); ga.gain.value = 0.25; osc('sine', 2).connect(ga).connect(g);
      const solta = Math.max(1.2, dur * 1.5);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(forca * 1.1, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + solta); fim = t + solta + 0.05;
    } else {
      osc('triangle', 1).connect(g); const ga = ctx.createGain(); ga.gain.value = 0.18; osc('sine', 2, 3).connect(ga).connect(g);
      const solta = Math.max(0.5, dur + 0.25);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(forca, t + 0.01);
      g.gain.exponentialRampToValueAtTime(forca * 0.35, t + Math.min(0.6, dur)); g.gain.exponentialRampToValueAtTime(0.0005, t + solta); fim = t + solta + 0.05;
    }
    g.connect(grupo.seco); g.connect(grupo.envio);
    for (const o of sons) { o.start(t); o.stop(fim); }
    sons[0].onended = () => { try { g.disconnect(); } catch { /* */ } };
  }

  const atual = () => hinos.find((h) => h.id === fila[pos]);
  // agenda as notas que caem até "ate" segundos à frente; com a tela apagada o navegador acorda pouco, então agenda mais longe
  function agendar() {
    if (!tocando || pausado) return;
    const adiante = document.hidden ? 75 : 2.5, limite = ctx.currentTime + adiante;
    let guarda = 0;
    while (guarda++ < 4000) {
      const h = atual(); if (!h) { parar(); return; }
      const n = h.notas[idxNota];
      if (n) {
        const t = inicioRep + n[0]; if (t > limite) break;
        if (t >= ctx.currentTime - 0.05) nota(t, n[1], n[2], n[3]);
        idxNota++; continue;
      }
      // fim de uma estrofe
      rep++; idxNota = 0;
      if (rep < (h.vezes || 3)) { inicioRep += h.dur + PAUSA_ESTROFE; continue; }
      const proximo = inicioRep + h.dur + PAUSA_HINO;
      if (!avancar(1, true)) { tocando = false; clearInterval(timer); setTimeout(() => { if (!tocando && !pausado) parar(); }, Math.max(0, (proximo - PAUSA_HINO - ctx.currentTime) * 1000 + 1500)); return; }
      inicioRep = proximo; agendarAviso(proximo);
    }
  }
  function agendarAviso(t) { setTimeout(avisar, Math.max(0, (t - ctx.currentTime) * 1000)); }
  function avancar(passo, auto) {
    let p = pos + passo;
    if (p >= fila.length) { if (!repetir && auto) return false; p = 0; if (aleatorio) embaralhar(); }
    if (p < 0) p = fila.length - 1;
    pos = p; rep = 0; idxNota = 0; return true;
  }
  function embaralhar() { for (let i = fila.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fila[i], fila[j]] = [fila[j], fila[i]]; } }
  function iniciarTimer() { clearInterval(timer); timer = setInterval(agendar, 400); }
  function recomecarAgora() {
    novoGrupo(); inicioRep = ctx.currentTime + 0.25; rep = 0; idxNota = 0; tocando = true; pausado = false;
    agendar(); iniciarTimer(); avisar();
  }

  async function tocar(ids, opc = {}) {
    await carregar();
    const validos = ids.filter((id) => hinos.some((h) => h.id === id));
    if (!validos.length) return;
    preparar(); if (ctx.state !== 'running') await ctx.resume();
    await prepararInstrumento();
    fila = [...validos]; if (aleatorio && !opc.manterOrdem) embaralhar();
    pos = Math.max(0, opc.comecar ? fila.indexOf(opc.comecar) : 0);
    recomecarAgora();
  }
  function parar() {
    tocando = false; pausado = false; clearInterval(timer); timer = null;
    if (grupo && ctx) { const g = grupo; g.seco.gain.setTargetAtTime(0, ctx.currentTime, 0.08); g.envio.gain.setTargetAtTime(0, ctx.currentTime, 0.08); setTimeout(() => { try { g.seco.disconnect(); g.envio.disconnect(); } catch { /* */ } }, 400); grupo = null; }
    fila = []; avisar();
  }
  function pausar() {
    if (!tocando || pausado) return;
    // guarda em que ponto do hino parou, para continuar dali
    const h = atual(), dentro = Math.max(0, ctx.currentTime - inicioRep);
    pausado = { dentro: h ? Math.min(dentro, h.dur) : 0 };
    clearInterval(timer);
    const g = grupo; grupo = null; if (g) { g.seco.gain.setTargetAtTime(0, ctx.currentTime, 0.06); g.envio.gain.setTargetAtTime(0, ctx.currentTime, 0.06); setTimeout(() => { try { g.seco.disconnect(); g.envio.disconnect(); } catch { /* */ } }, 300); }
    avisar();
  }
  async function continuar() {
    if (!pausado) return;
    if (ctx.state !== 'running') await ctx.resume();
    const h = atual(), dentro = pausado.dentro || 0;
    novoGrupo(); pausado = false;
    inicioRep = ctx.currentTime + 0.2 - dentro; idxNota = 0;
    if (h) while (h.notas[idxNota] && h.notas[idxNota][0] < dentro - 0.01) idxNota++;
    agendar(); iniciarTimer(); avisar();
  }
  function pular(passo) { if (!fila.length) return; avancar(passo, false); if (pausado) { pausado = { dentro: 0 }; avisar(); return; } recomecarAgora(); }
  function aplicarVolume() { if (saida) saida.gain.setTargetAtTime(abaixado ? volume * 0.25 : volume, ctx.currentTime, 0.15); }

  function estado() {
    const h = atual();
    return { tocando, pausado: !!pausado, carregando: false, hino: h ? { id: h.id, nome: h.nome, melodia: h.melodia } : null, pos, total: fila.length, rep: rep + 1, vezes: h?.vezes || 0, fila: [...fila] };
  }

  return {
    carregar, tocar, parar, pausar, continuar, pular, estado,
    alternar: () => (pausado ? continuar() : pausar()),
    ouvir: (f) => { ouvintes.add(f); return () => ouvintes.delete(f); },
    lista: () => hinos,
    definir(o) {
      if (o.instr && INSTR[o.instr] && o.instr !== instr) { instr = o.instr; if (ctx) prepararInstrumento(); }
      if (typeof o.repetir === 'boolean') repetir = o.repetir;
      if (typeof o.aleatorio === 'boolean') aleatorio = o.aleatorio;
      if (Number.isFinite(o.volume)) { volume = Math.min(1, Math.max(0, o.volume)); aplicarVolume(); }
      if (typeof o.abaixar === 'boolean') { abaixado = o.abaixar; aplicarVolume(); }
    },
  };
}
