// Bíblia Estudo — protótipo 100% offline
// Segurança: nenhum texto do usuário entra como HTML (só textContent); nada sai do aparelho.
import { Capacitor, registerPlugin } from './vendor/capacitor-core.js';
import { criarMusica, INSTRUMENTOS } from './musica.js';
import { criarMeusAudios } from './meus-audios.js';

const Notificacoes = registerPlugin('LocalNotifications');
const Voz = registerPlugin('TextToSpeech');
const Compartilhar = registerPlugin('Share');
const Uso = registerPlugin('Uso'); // tempo em outros apps (parte nativa do app)
const AppNativo = registerPlugin('App'); // botão voltar do Android e volta do app
const MEU_PACOTE = 'com.agkvendas.biblia';
const NOMES_PADRAO = { 'com.instagram.android': 'Instagram', 'com.google.android.youtube': 'YouTube', 'com.facebook.katana': 'Facebook', 'com.zhiliaoapp.musically': 'TikTok',
  'com.ss.android.ugc.trill': 'TikTok', 'com.kwai.video': 'Kwai', 'com.netflix.mediaclient': 'Netflix', 'com.twitter.android': 'X (Twitter)', 'com.facebook.lite': 'Facebook Lite', 'com.instagram.lite': 'Instagram Lite' };
const APPS_VIDEO_PADRAO = Object.keys(NOMES_PADRAO);
const nativo = Capacitor.isNativePlatform();

const VERSOES = {
  ALM1911: { nome: 'Almeida (1911)', curta: 'ALM' },
  BLIVRE: { nome: 'Bíblia Livre (2018)', curta: 'BLIVRE' },
  HEB: { nome: 'Hebraico (Códice de Leningrado)', curta: 'HEB', original: true },
  GRC: { nome: 'Grego (Texto Bizantino)', curta: 'GRC', original: true },
};
const PT = ['BLIVRE', 'ALM1911'];
const CORES_MARCA = ['#ffe066', '#f2c14e', '#ffb347', '#f4a259', '#ff8c69', '#ef6f6c', '#ff6b9a', '#f28cb1', '#e0a3d6', '#c39bff', '#b49ce8', '#8e9dff',
  '#6fb3e8', '#5ac8fa', '#64d2c8', '#5fd0c4', '#7ee0a1', '#7cc47f', '#a8d66b', '#cddc39', '#d4b483', '#c9a27e', '#b0bec5', '#9e9e9e',
  '#e53935', '#d81b60', '#8e24aa', '#5e35b1', '#3949ab', '#1e88e5', '#039be5', '#00897b', '#43a047', '#7cb342', '#fdd835', '#fb8c00', '#6d4c41', '#546e7a'];
const CORES_RAPIDAS = ['#ffe066', '#7ee0a1', '#5ac8fa', '#ff6b9a', '#c39bff', '#ffb347', '#ef6f6c', '#1e88e5'];
const CORES = ['#a8722a', '#7a5c3e', '#5a7d4f', '#2f5d7c', '#6b5b95', '#b0553a', '#3f7a74', '#8a6d1f', '#5e6f8a', '#8b3a52'];

// ---------- utilidades ----------
const $ = (s) => document.querySelector(s);
function el(tag, props = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k === 'texto') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) if (f != null && f !== false) e.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return e;
}
// nunca deixa aparecer "null" na tela quando um item é opcional
for (const P of [Element.prototype, DocumentFragment.prototype]) for (const nome of ['append', 'replaceChildren']) {
  const orig = P[nome]; P[nome] = function (...xs) { return orig.apply(this, xs.filter((x) => x != null && x !== false)); };
}
const add = (m, ...xs) => m.append(...xs.filter((x) => x != null && x !== false));
const normal = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const hojeStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function aviso(msg) {
  const a = $('#aviso'); a.textContent = msg; a.hidden = false;
  clearTimeout(aviso.t); aviso.t = setTimeout(() => (a.hidden = true), 2600);
}

// ---------- estado salvo no aparelho ----------
const CHAVE = 'biblia-estudo:v1';
const padrao = () => ({
  lidos: {}, dias: {}, versos: {}, versosDia: {}, papel: {}, tempo: {}, apps: {}, nomesApps: {}, rapidas: [], recentes: [], marcacoes: [], ativa: null, plano: null, notas: {}, notasInfo: {}, ligadosHoje: { dia: '', ks: [] }, ligacoes: [], estudos: [], sermoes: [], historias: [],
  config: { versao: 'BLIVRE', tema: 'claro', letra: 19, estilo: 'secoes', espaco: 'amplo', fonte: 'classica', numeros: true, palavras: true, titulos: true,
    alinhar: 'esquerda', turnos: false, paralelos: true, icones: true, indice: true, intro: true, comparar: ['BLIVRE', 'ALM1911', 'HEB', 'GRC'], versaoRevisada: true,
    vozVel: 1, vozNumero: false, velocidade: 'media', metaMin: 15, barraSubir: 0, tour: { inicial: false, auto: true, voz: true, vistos: [] },
    tempoApps: { ativo: true, limiteMin: 30, resumoHora: 21, pacotes: [...APPS_VIDEO_PADRAO], pedido: false, aviso: true }, animacoes: 'completas', vibrar: true,
    notifPedida: false, musica: { sel: [], selMinhas: [], inst: 'piano', vol: 0.7, repetir: true, aleatorio: false },
    ensinadas: [],
    lembrete: { ativo: true, auto: true, horas: ['08:00', '12:30', '20:00'] },
    decorar: { por: 2, vezes: 3, revisaoDias: 15 },
    recursos: { musica: true, sermoes: true, lembreteSermao: true, horaSermao: '19:00', leiaJunto: true, menuSegurar: true, trilhas: true, doutrina: true } },
  decorar: { itens: {}, cursor: null, dia: null },
  pos: { b: 43, c: 1, v: 1 },
});
let E = padrao();
function carregar() {
  try { const bruto = localStorage.getItem(CHAVE); if (bruto) E = validarEstado(JSON.parse(bruto)) || padrao(); } catch (e) { console.error("estado", e); E = padrao(); }
}
let tSalvar = null;
function gravarAgora() { clearTimeout(tSalvar); tSalvar = null; try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch { aviso('Não foi possível salvar no aparelho.'); } }
function salvar() { if (!tSalvar) tSalvar = setTimeout(gravarAgora, 60); } // várias mudanças seguidas = uma gravação só
window.addEventListener('pagehide', () => { if (tSalvar) gravarAgora(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && tSalvar) gravarAgora(); });
// referência de seleção: "livro.capítulo.versos" — versos = "16" | "16-18" | "16,18,20"
const RE_SEL = /^\d{1,2}\.\d{1,3}\.\d{1,3}(?:[-,]\d{1,3}){0,60}$/;
const RE_NOTA = /^n\d{8,15}$/; // anotação geral (sermão, versos ligados): não fica presa a um verso só
function validarEstado(o) {
  // Confere o formato antes de aceitar (usado também ao restaurar backup)
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const p = padrao();
  const obj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const chaveCap = /^\d{1,2}\.\d{1,3}$/;
  const r = { ...p };
  if (obj(o.lidos)) for (const [k, v] of Object.entries(o.lidos)) if (chaveCap.test(k) && typeof v === 'number') r.lidos[k] = v;
  if (Array.isArray(o.recentes)) r.recentes = o.recentes.filter((x) => obj(x) && Number(x.b) >= 1 && Number(x.b) <= 66).slice(0, 12).map((x) => ({ b: +x.b, c: Math.max(1, +x.c || 1), v: Math.max(1, +x.v || 1), t: Number(x.t) || Date.now() }));
  if (obj(o.decorar) && obj(o.decorar.itens)) r.decorar = { itens: o.decorar.itens, cursor: obj(o.decorar.cursor) ? o.decorar.cursor : null, dia: obj(o.decorar.dia) ? o.decorar.dia : null };
  if (obj(o.versos)) for (const [k, v] of Object.entries(o.versos)) if (chaveCap.test(k) && Array.isArray(v)) { const vs = [...new Set(v.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 176))].sort((a, b) => a - b); if (vs.length) r.versos[k] = vs; }
  if (obj(o.tempo)) for (const [k, v] of Object.entries(o.tempo).slice(-800)) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && obj(v)) {
    const n = (x) => Math.min(86400, Math.max(0, Math.round(Number(x) || 0)));
    r.tempo[k] = { app: n(v.app), leitura: n(v.leitura), papel: n(v.papel), versos: Math.min(40000, n(v.versos)), caixas: Math.min(5000, n(v.caixas)) };
  }
  const pacoteOk = (x) => /^[A-Za-z0-9_.]{1,120}$/.test(x);
  if (obj(o.apps)) for (const [k, v] of Object.entries(o.apps).slice(-800)) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && obj(v)) {
    const d = {}; for (const [pk, sg] of Object.entries(v).slice(0, 60)) if (pacoteOk(pk) && Number(sg) >= 0) d[pk] = Math.min(86400, Math.round(Number(sg))); r.apps[k] = d;
  }
  if (obj(o.nomesApps)) for (const [pk, nm] of Object.entries(o.nomesApps).slice(0, 200)) if (pacoteOk(pk) && typeof nm === 'string') r.nomesApps[pk] = nm.slice(0, 40);
  if (obj(o.versosDia)) for (const [d, v] of Object.entries(o.versosDia).slice(-3)) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && obj(v)) {
    r.versosDia[d] = {}; for (const [k, n] of Object.entries(v).slice(0, 400)) if (chaveCap.test(k) && Number(n) > 0) r.versosDia[d][k] = Math.min(176, Math.round(Number(n)));
  }
  if (obj(o.papel)) for (const [k, v] of Object.entries(o.papel)) if (chaveCap.test(k) && typeof v === 'number') r.papel[k] = v;
  if (obj(o.dias)) for (const [k, v] of Object.entries(o.dias)) if (/^\d{4}-\d{2}-\d{2}$/.test(k)) r.dias[k] = Number(v) || 1;
  if (Array.isArray(o.marcacoes)) r.marcacoes = o.marcacoes.filter(obj).slice(0, 500).map((x) => ({
    id: String(x.id || Date.now()).replace(/[^\w-]/g, '').slice(0, 24) || String(Date.now()), titulo: String(x.titulo || 'Marcação').slice(0, 120), desc: String(x.desc || '').slice(0, 3000),
    cor: CORES_MARCA.includes(x.cor) ? x.cor : CORES_MARCA[0], criado: Number(x.criado) || Date.now(),
    itens: Array.isArray(x.itens) ? x.itens.filter((i) => obj(i) && RE_SEL.test(String(i.r))).slice(0, 2000).map((i) => ({ r: i.r, d: Number(i.d) || Date.now() })) : [] }));
  // versões antigas: favoritos viram uma marcação
  const antigos = [...(Array.isArray(o.favoritos) ? o.favoritos.map((f) => f && f.r) : []), ...(obj(o.salvos) ? Object.keys(o.salvos) : [])].filter((k) => typeof k === 'string' && RE_SEL.test(k));
  if (antigos.length) r.marcacoes.push({ id: 'favoritos', titulo: 'Favoritos', desc: 'Versículos salvos antes do marca-texto.', cor: CORES_MARCA[0], criado: Date.now(), itens: antigos.map((k) => ({ r: k, d: Date.now() })) });
  if (typeof o.ativa === 'string' && r.marcacoes.some((x) => x.id === o.ativa)) r.ativa = o.ativa;
  if (Array.isArray(o.rapidas)) r.rapidas = o.rapidas.filter((x) => obj(x) && RE_SEL.test(String(x.r)) && CORES_MARCA.includes(x.cor)).slice(-3000).map((x) => ({
    id: String(x.id || '').replace(/[^\w-]/g, '').slice(0, 24) || `r${Math.random().toString(36).slice(2, 10)}`, r: String(x.r), cor: x.cor, d: Number(x.d) || Date.now(),
    titulo: String(x.titulo || '').slice(0, 120), desc: String(x.desc || '').slice(0, 3000) }));
  if (obj(o.plano) && typeof o.plano.escopo === 'string' && o.plano.escopo.length < 300 && (ESCOPOS[o.plano.escopo] || (/^livros:[\d.-]+$/.test(o.plano.escopo) && livrosDeCodigo(o.plano.escopo).length)) && Number(o.plano.porDia) >= 1 && /^\d{4}-\d{2}-\d{2}$/.test(o.plano.fixado)) { const q = o.plano, d = /^\d{4}-\d{2}-\d{2}$/; r.plano = { escopo: q.escopo, porDia: Math.min(60, Math.round(Number(q.porDia))), fixado: q.fixado,
    inicio: d.test(q.inicio) ? q.inicio : q.fixado, fimPrevisto: d.test(q.fimPrevisto) ? q.fimPrevisto : null, recalc: Math.max(0, Math.min(999, Math.round(Number(q.recalc) || 0))),
    hist: Array.isArray(q.hist) ? q.hist.filter((x) => obj(x) && d.test(x.data)).slice(-60).map((x) => ({ data: x.data, atraso: Math.max(0, Math.round(Number(x.atraso) || 0)), porDia: Math.max(1, Math.round(Number(x.porDia) || 1)) })) : [],
    fim: d.test(q.fim) ? q.fim : null }; }
  if (obj(o.notas)) for (const [k, v] of Object.entries(o.notas)) if ((RE_SEL.test(k) || RE_NOTA.test(k)) && typeof v === 'string') r.notas[k] = v.slice(0, 20000);
  if (obj(o.notasInfo)) for (const [k, v] of Object.entries(o.notasInfo)) if (r.notas[k] && obj(v)) r.notasInfo[k] = { t: typeof v.t === 'string' ? v.t.slice(0, 80) : '', s: typeof v.s === 'string' ? v.s.slice(0, 160) : '', solta: v.solta === true || RE_NOTA.test(k), refs: Array.isArray(v.refs) ? v.refs.filter((x) => typeof x === 'string' && RE_SEL.test(x)).slice(0, 200) : [], d: Number.isFinite(v.d) ? v.d : Date.now(), m: Number.isFinite(v.m) ? v.m : Date.now() };
  if (obj(o.ligadosHoje) && typeof o.ligadosHoje.dia === 'string' && Array.isArray(o.ligadosHoje.ks)) r.ligadosHoje = { dia: o.ligadosHoje.dia.slice(0, 16), ks: o.ligadosHoje.ks.filter((k) => typeof k === 'string' && RE_SEL.test(k)).slice(0, 200) };
  if (Array.isArray(o.ligacoes)) r.ligacoes = o.ligacoes.filter((l) => obj(l) && RE_SEL.test(String(l.a)) && RE_SEL.test(String(l.b))).slice(0, 5000)
    .map((l) => ({ a: l.a, b: l.b, nota: String(l.nota || '').slice(0, 500), d: Number(l.d) || Date.now() }));
  if (Array.isArray(o.estudos)) r.estudos = o.estudos.filter(obj).slice(0, 500).map((s) => ({
    id: String(s.id || Date.now()).slice(0, 20), titulo: String(s.titulo || 'Estudo').slice(0, 120), texto: String(s.texto || '').slice(0, 20000),
    refs: Array.isArray(s.refs) ? s.refs.filter((x) => typeof x === 'string' && /^\d{1,2}\.\d{1,3}\.\d{1,3}(-\d{1,3})?$/.test(x)).slice(0, 300) : [], d: Number(s.d) || Date.now(),
  }));
  if (Array.isArray(o.historias)) r.historias = o.historias.filter((t) => typeof t === 'string').map((t) => t.trim().slice(0, 40)).filter(Boolean).slice(0, 40);
  if (Array.isArray(o.sermoes)) r.sermoes = o.sermoes.filter(obj).slice(0, 2000).map((x) => ({
    id: String(x.id || '').replace(/[^\w-]/g, '').slice(0, 24) || `s${Math.random().toString(36).slice(2, 10)}`, titulo: String(x.titulo || '').slice(0, 160),
    data: /^\d{4}-\d{2}-\d{2}$/.test(x.data) ? x.data : new Date(Number(x.criado) || Date.now()).toISOString().slice(0, 10), hora: /^\d{2}:\d{2}$/.test(x.hora) ? x.hora : '',
    quem: String(x.quem || '').slice(0, 80), lugar: String(x.lugar || '').slice(0, 80), tipo: x.tipo === 'meu' ? 'meu' : 'ouvido', texto: String(x.texto || '').slice(0, 50000),
    refs: Array.isArray(x.refs) ? [...new Set(x.refs.filter((k) => typeof k === 'string' && RE_SEL.test(k)))].slice(0, 400) : [],
    marcas: Array.isArray(x.marcas) ? x.marcas.filter((k) => typeof k === 'string').map((k) => k.replace(/[^\w-]/g, '').slice(0, 24)).slice(0, 100) : [],
    criado: Number(x.criado) || Date.now(), mudado: Number(x.mudado) || Date.now() }));
  if (obj(o.config)) {
    const c = o.config, rc = r.config;
    if (VERSOES[c.versao] && !VERSOES[c.versao].original && !VERSOES[c.versao].nt) rc.versao = c.versao;
    if (['escuro', 'claro', 'auto'].includes(c.tema)) rc.tema = c.tema;
    if (Number(c.letra) >= 15 && Number(c.letra) <= 28) rc.letra = Number(c.letra);
    if (['secoes', 'paragrafos', 'linhas', 'corrido'].includes(c.estilo)) rc.estilo = c.estilo;
    if (['normal', 'amplo'].includes(c.espaco)) rc.espaco = c.espaco;
    if (['classica', 'moderna'].includes(c.fonte)) rc.fonte = c.fonte;
    if (typeof c.notifPedida === 'boolean') rc.notifPedida = c.notifPedida;
    for (const k of ['numeros', 'palavras', 'titulos', 'turnos', 'paralelos', 'icones', 'indice', 'intro', 'vozNumero', 'vibrar', 'dicaLer', 'restritasOk']) if (typeof c[k] === 'boolean') rc[k] = c[k];
    if (['esquerda', 'justificado'].includes(c.alinhar)) rc.alinhar = c.alinhar;
    if (['completas', 'reduzidas'].includes(c.animacoes)) rc.animacoes = c.animacoes;
    { const ens = Array.isArray(c.ensinadas) ? c.ensinadas : obj(c.ia) && Array.isArray(c.ia.ensinadas) ? c.ia.ensinadas : []; // palavras ensinadas ao ouvido (antes ficavam junto da IA)
      rc.ensinadas = ens.filter((x) => Array.isArray(x) && x.length === 2 && x.every((y) => typeof y === 'string' && y.length > 0 && y.length <= 60)).slice(0, 200); }
    if (typeof c.vozNome === 'string' && c.vozNome.length < 200) rc.vozNome = c.vozNome;
    if (Array.isArray(c.buscasRecentes)) rc.buscasRecentes = c.buscasRecentes.filter((x) => typeof x === 'string' && x.length <= 80).slice(0, 10);
    if (obj(c.musica)) {
      const m = c.musica, rm = rc.musica;
      for (const k of ['sel', 'selMinhas']) if (Array.isArray(m[k])) rm[k] = m[k].filter((x) => typeof x === 'string' && /^[a-z0-9-]{1,30}$/.test(x)).slice(0, 300);
      if (INSTRUMENTOS.some(([id]) => id === m.inst)) rm.inst = m.inst;
      if (Number(m.vol) >= 0 && Number(m.vol) <= 1) rm.vol = Number(m.vol);
      for (const k of ['repetir', 'aleatorio']) if (typeof m[k] === 'boolean') rm[k] = m[k];
    }
    if (Number(c.vozVel) >= 0.6 && Number(c.vozVel) <= 1.6) rc.vozVel = Number(c.vozVel);
    if (['subiniciante', 'iniciante', 'media', 'rapida'].includes(c.velocidade)) rc.velocidade = c.velocidade;
    if ([5, 10, 15, 20, 30, 45, 60, 90].includes(Number(c.metaMin))) rc.metaMin = Number(c.metaMin);
    if (Array.isArray(c.coresRapidas)) rc.coresRapidas = c.coresRapidas.filter((x) => CORES_MARCA.includes(x)).slice(0, 8);
    if (['papel', 'app'].includes(c.ultimaFonte)) rc.ultimaFonte = c.ultimaFonte;
    if (Number.isFinite(Number(c.barraSubir))) rc.barraSubir = Math.max(0, Math.min(1200, Math.round(Number(c.barraSubir))));
    if (obj(c.tour)) {
      for (const k of ['inicial', 'auto', 'voz']) if (typeof c.tour[k] === 'boolean') rc.tour[k] = c.tour[k];
      if (Array.isArray(c.tour.vistos)) rc.tour.vistos = c.tour.vistos.filter((x) => typeof x === 'string' && /^[a-z]{2,20}$/.test(x)).slice(0, 40);
    }
    if (obj(c.tempoApps)) {
      const t = c.tempoApps, rt = rc.tempoApps;
      if (typeof t.ativo === 'boolean') rt.ativo = t.ativo;
      if (typeof t.pedido === 'boolean') rt.pedido = t.pedido;
      if (typeof t.aviso === 'boolean') rt.aviso = t.aviso;
      if ([15, 30, 45, 60, 90, 120].includes(Number(t.limiteMin))) rt.limiteMin = Number(t.limiteMin);
      if (Number.isInteger(t.resumoHora) && t.resumoHora >= -1 && t.resumoHora <= 23) rt.resumoHora = t.resumoHora;
      if (Array.isArray(t.pacotes)) rt.pacotes = t.pacotes.filter((x) => typeof x === 'string' && /^[A-Za-z0-9_.]{3,120}$/.test(x)).slice(0, 40);
    }
    if (Array.isArray(c.comparar)) rc.comparar = c.comparar.filter((v) => VERSOES[v]);
    if (obj(c.recursos)) { const a = c.recursos, ra = rc.recursos; for (const k of Object.keys(ra)) if (typeof ra[k] === 'boolean' && typeof a[k] === 'boolean') ra[k] = a[k]; if (/^\d{2}:\d{2}$/.test(a.horaSermao)) ra.horaSermao = a.horaSermao; }
    if (obj(c.lembrete)) { const hs = (Array.isArray(c.lembrete.horas) ? c.lembrete.horas : [c.lembrete.hora]).filter((x) => /^\d{2}:\d{2}$/.test(x)).slice(0, 3); rc.lembrete = { ativo: !!c.lembrete.ativo, auto: c.lembrete.auto !== false, horas: hs.length ? hs : ['08:00', '12:30', '20:00'] }; }
  }
  if (obj(o.pos) && Number(o.pos.b) >= 1 && Number(o.pos.b) <= 66) r.pos = { b: Number(o.pos.b), c: Math.max(1, Number(o.pos.c) || 1), v: Math.max(1, Number(o.pos.v) || 1) };
  return r;
}
// ----- seleções de versículos -----
function chaveSel(b, c, vs) {
  const s = [...new Set(vs)].sort((x, y) => x - y);
  const contiguo = s.every((v, i) => i === 0 || v === s[i - 1] + 1);
  return `${b}.${c}.${s.length > 1 && contiguo ? `${s[0]}-${s[s.length - 1]}` : s.join(',')}`;
}
function lerSel(k) {
  const [b, c, resto] = k.split('.'); let vs = [];
  for (const parte of resto.split(',')) {
    const [i, f] = parte.split('-').map(Number);
    for (let v = i; v <= (f || i) && vs.length < 200; v++) vs.push(v);
  }
  return { b: +b, c: +c, vs };
}
function nomeSel(b, c, vs, curto) {
  const s = [...vs].sort((x, y) => x - y); const partes = []; let i = 0;
  while (i < s.length) { let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++; partes.push(i === j ? `${s[i]}` : `${s[i]}-${s[j]}`); i = j + 1; }
  return `${curto ? livro(b).abrev : livro(b).nome} ${c}:${partes.join(', ')}`;
}
const nomeK = (k, curto) => { const x = lerSel(k); return nomeSel(x.b, x.c, x.vs, curto); };
const nomeNota = (k, curto) => (RE_NOTA.test(k) ? (E.notasInfo[k]?.t || `Anotação com ${E.notasInfo[k]?.refs?.length || 0} verso(s)`) : nomeK(k, curto));
const refsNota = (k) => (RE_NOTA.test(k) ? E.notasInfo[k]?.refs || [] : [k]);
function contem(k, b, c, v) { const x = lerSel(k); return x.b === b && x.c === c && x.vs.includes(v); }
function sobrepoe(k, b, c, vs) { const x = lerSel(k); return x.b === b && x.c === c && x.vs.some((v) => vs.includes(v)); }
async function textoSel(ver, b, c, vs) { const cap = await capitulo(ver, b, c); return cap ? vs.map((v) => ({ v, t: cap[v - 1] || '' })).filter((x) => x.t) : []; }

// ---------- dados da Bíblia (tudo local) ----------
let LIVROS = [], PARALELOS = [], GLOSSARIO = [], INFO = { generos: [], intro: {} };
const GLO_MAPA = new Map(), cache = new Map();
async function json(caminho) {
  if (cache.has(caminho)) return cache.get(caminho);
  const p = fetch(caminho).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  cache.set(caminho, p); return p;
}
const livro = (b) => LIVROS[b - 1];
const nomeRef = (b, c, v, v2) => `${livro(b).nome} ${c}${v ? ':' + v : ''}${v2 && v2 !== v ? '-' + v2 : ''}`;
const abrevRef = (b, c, v) => `${livro(b).abrev} ${c}${v ? ':' + v : ''}`;
const generoDe = (b) => INFO.generos.findIndex((g) => b >= g.de && b <= g.ate);
async function capitulo(ver, b, c) {
  if (ver === 'HEB' && b > 39) return null;
  if ((ver === 'GRC' || VERSOES[ver]?.nt) && b < 40) return null;
  const d = await json(`data/v/${ver}/${b}.json`);
  return d ? d[c - 1] || null : null;
}
async function trecho(ver, b, c1, v1, c2, v2) {
  const out = [];
  for (let c = c1; c <= c2; c++) {
    const cap = await capitulo(ver, b, c); if (!cap) continue;
    const ini = c === c1 ? v1 : 1, fim = c === c2 ? v2 : cap.length;
    for (let v = ini; v <= fim; v++) out.push({ c, v, t: cap[v - 1] || '' });
  }
  return out;
}

// referências coladas em texto ("Jo 3:16", "1 Coríntios 13.4-7")
const ROTULOS = new Map();
function montarRotulos() {
  const extra = { sl: 19, salmo: 19, ct: 22, cantares: 22, ap: 66, apocalipse: 66, at: 44, atos: 44, mt: 40, mc: 41, lc: 42, jo: 43, rm: 45 };
  for (const l of LIVROS) for (const n of [l.nome, l.abrev, l.code]) ROTULOS.set(normal(n).replace(/\s+/g, ''), l.id);
  for (const [k, v] of Object.entries(extra)) ROTULOS.set(k, v);
}
const RE_REF = /\b((?:[1-3]\s?)?[A-Za-zÀ-ÿ]{1,20})\.?\s?(\d{1,3})(?:\s?[:.,]\s?(\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?)?/g;
function acharRefs(txt) {
  const achadas = []; RE_REF.lastIndex = 0; let m;
  while ((m = RE_REF.exec(txt)) && achadas.length < 300) {
    const b = ROTULOS.get(normal(m[1]).replace(/\s+/g, '')); if (!b) continue;
    const c = +m[2], l = livro(b); if (c < 1 || c > l.caps.length) continue;
    const v = m[3] ? +m[3] : 0; let v2 = m[4] ? +m[4] : v;
    if (v && v > l.caps[c - 1]) continue;
    if (v2 < v || v2 > l.caps[c - 1]) v2 = v;
    achadas.push({ b, c, v, v2 });
  }
  return achadas;
}
function montarGlossario() { for (const g of GLOSSARIO) for (const f of [g.t, ...g.f]) GLO_MAPA.set(normal(f), g); }

// ---------- navegação ----------
let aba = 'inicio', tabPainel = 'versoes';
let navLivro = null, navCap = null, navMarca = null; // telas internas
// histórico de navegação: o botão ‹ e o "voltar" do celular retornam ao passo anterior
const pilha = []; let ignorarPop = 0;
function fotoNav() { return { aba, navLivro, navCap, navMarca, navSermao, navTrilha, navHist, histLeitura, pos: { ...E.pos }, y: window.scrollY }; }
function empilhar() { pilha.push(fotoNav()); if (pilha.length > 60) pilha.shift(); history.pushState({ nav: pilha.length }, ''); atualizarVoltar(); }
function atualizarVoltar() { $('#btnVoltar').hidden = !pilha.length; }
function voltar() { if (pilha.length) history.back(); }
function restaurarNav() {
  const f = pilha.pop(); atualizarVoltar(); if (!f) return;
  navLivro = f.navLivro; navCap = f.navCap; navMarca = f.navMarca; navSermao = f.navSermao || null; navTrilha = f.navTrilha || null; navHist = f.navHist || null; histLeitura = !!f.histLeitura;
  if (f.aba === 'ler') { E.pos = { ...f.pos }; salvar(); }
  irAba(f.aba, { semPilha: true, y: f.y });
}
function ir(muda) { empilhar(); selCaps = null; muda(); render(); window.scrollTo(0, 0); }
function irAba(nova, opc = {}) {
  if (!opc.semPilha) empilhar();
  pararVoz(); selCaps = null; if (modoLidos) sairModoLidos();
  aba = nova; $('#dica').hidden = true; if (aba !== 'sermoes' || !navSermao) soltarOrientacao();
  document.querySelectorAll('#abas button').forEach((b) => b.classList.toggle('ativa', b.dataset.aba === (aba === 'busca' || aba === 'ler' ? 'inicio' : ['estudos', 'tempo', 'ajustes', 'tour', 'rapidas', 'marcas', 'sermoes', 'notas', 'ajuda', 'linha', 'ativar'].includes(aba) ? 'mais' : aba)));
  $('#btnAjustes').classList.toggle('ativo', aba === 'ajustes');
  render(opc.y); if (opc.y == null) window.scrollTo(0, 0); mostrarBarraSel();
}
function render(y) {
  $('#btnVersao').textContent = VERSOES[E.config.versao].curta;
  $('#tituloRef').textContent = aba === 'ler' ? `${livro(E.pos.b).nome} ${E.pos.c}` : aba === 'inicio' && navLivro ? livro(navLivro).nome : aba === 'notas' || aba === 'marcas' || aba === 'rapidas' || aba === 'sermoes' ? 'Anotações' : aba === 'historias' ? 'Histórias' : aba === 'ativar' ? 'Ativar tudo' : aba === 'trilhas' || aba === 'linha' || aba === 'estudos' ? 'Estudar' : aba === 'marcas' || aba === 'rapidas' ? 'Marcações' : aba === 'ajuda' ? 'Ajuda' : aba === 'tempo' ? 'Tempo com a Bíblia' : aba === 'tour' ? 'Tour' : aba === 'rapidas' ? 'Marcações rápidas' : aba === 'estudos' ? 'Versos ligados' : 'Bíblia Estudo';
  if (!selCaps) $('#barraCaps')?.remove(); selVers = null;
  if (aba !== 'rapidas') $('#barraRapidas')?.remove();
  const m = $('#conteudo'); m.replaceChildren();
  const r = ({ inicio: telaBiblia, ler: telaLer, dia: telaDia, marcas: telaMarcas, estudos: telaEstudos, progresso: telaProgresso, ajustes: telaAjustes, busca: telaBusca, tempo: telaTempo, tour: telaTour, rapidas: telaRapidas, sermoes: telaSermoes, notas: telaNotas, ajuda: telaAjuda, trilhas: telaTrilhas, linha: telaLinha, historias: telaHistorias, ativar: telaAtivar }[aba] || telaBiblia)(m);
  atualizarBarraLigados();
  Promise.resolve(r).then(() => { animarEntrada(m); if (aba === 'ler') posicionarAlcaSel(); if (y != null) requestAnimationFrame(() => window.scrollTo(0, y)); if (!tourAtivo) verificarTourPrimeiraVez(); });
}
// ---------- motion ----------
const _semMov = matchMedia('(prefers-reduced-motion: reduce)');
const semMovimento = { get matches() { return _semMov.matches || E.config.animacoes === 'reduzidas'; } };
function animarEntrada(m) {
  if (semMovimento.matches) return;
  let i = 0;
  const itens = m.querySelectorAll(':scope > *:not(.texto), .bloco, .grade-caps > button, .texto > *, .sumario > button, .livro-prog');
  for (const e of itens) {
    if (i > 24) break;
    e.classList.add('surge'); e.style.animationDelay = `${Math.min(i++ * 28, 700)}ms`;
    // a entrada roda UMA vez: depois tira a classe, senão a animação recomeça quando o botão muda de estado (o número sumia e voltava)
    e.addEventListener('animationend', function fim(ev) { if (ev.animationName !== 'surgeCima') return; e.classList.remove('surge'); e.style.animationDelay = ''; e.removeEventListener('animationend', fim); });
  }
  setTimeout(() => m.querySelectorAll('.surge').forEach((e) => { e.classList.remove('surge'); e.style.animationDelay = ''; }), 1600);
  for (const n of m.querySelectorAll('.num b')) contarAte(n);
  for (const b of m.querySelectorAll('.barra i, .bloco-barra')) { const w = b.style.width; b.style.width = '0%'; requestAnimationFrame(() => requestAnimationFrame(() => (b.style.width = w))); }
}
function contarAte(n) {
  const alvo = +n.textContent; if (!alvo) return;
  const t0 = performance.now(), dur = 900;
  const passo = (t) => { const p = Math.min(1, (t - t0) / dur); n.textContent = Math.round(alvo * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(passo); };
  n.textContent = '0'; requestAnimationFrame(passo);
}
function confete(grande) {
  if (semMovimento.matches) return;
  const cores = ['#d6a45a', '#2f5d7c', '#5a7d4f', '#b0553a', '#6b5b95', '#f3e4c8'];
  const caixa = el('div', { class: 'confete' });
  for (let i = 0; i < (grande ? 90 : 36); i++) {
    caixa.append(el('i', { style: `left:${Math.random() * 100}%;background:${cores[i % cores.length]};animation-delay:${Math.random() * 300}ms;animation-duration:${1200 + Math.random() * 1200}ms;--gira:${Math.random() * 720 - 360}deg;--vai:${Math.random() * 120 - 60}px` }));
  }
  document.body.append(caixa); setTimeout(() => caixa.remove(), 2800);
}

// ---------- BÍBLIA: gêneros → livro → capítulo → versículo ----------
function sequencia() {
  let n = 0; const d = new Date();
  if (!E.dias[hojeStr(d)]) d.setDate(d.getDate() - 1);
  while (E.dias[hojeStr(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const capsLidosLivro = (l) => l.caps.filter((_, i) => E.lidos[`${l.id}.${i + 1}`]).length;
function livrosCompletos() { return LIVROS.filter((l) => capsLidosLivro(l) === l.caps.length).length; }
function capsLidos() { return Object.keys(E.lidos).length; }
function segurar(e, aoSegurar) {
  // toque rápido = ação na hora (no levantar do dedo); segurar meio segundo = opções.
  // O toque é decidido pelo botão onde o dedo ENCOSTOU, então não "escapa" se o dedo sair pela borda.
  let t = null, segurou = false, ativo = false, x0 = 0, y0 = 0, t0 = 0, movido = false;
  const limpa = () => { clearTimeout(t); ativo = false; e.classList.remove('segurando'); };
  const disparar = () => { if (segurou) return; segurou = true; clearTimeout(t); e.classList.remove('segurando'); if (E.config.vibrar && navigator.vibrate) try { navigator.vibrate(25); } catch { /* */ } aoSegurar(); };
  e.addEventListener('pointerdown', (ev) => {
    if (ev.button > 0) return;
    ativo = true; segurou = false; movido = false; t0 = Date.now(); x0 = ev.clientX; y0 = ev.clientY; e.classList.add('segurando');
    try { e.setPointerCapture(ev.pointerId); } catch { /* */ }
    clearTimeout(t);
    t = setTimeout(() => { if (ativo) disparar(); }, 450);
  });
  e.addEventListener('pointermove', (ev) => { if (ativo && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 12) { movido = true; limpa(); } });
  e.addEventListener('pointerup', () => { const valeu = ativo && !segurou; limpa(); if (valeu) e.click(); });
  e.addEventListener('pointercancel', limpa);
  // no Android, segurar em cima de texto vira 'contextmenu' (e cancela o toque): usamos esse sinal como toque longo
  e.addEventListener('contextmenu', (ev) => { ev.preventDefault(); if (!movido && Date.now() - t0 < 1500) disparar(); });
  // cliques vindos do dedo/mouse já foram tratados no pointerup; só passam os nossos e os do teclado
  e.addEventListener('click', (ev) => { if (ev.detail > 0) { ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
  return e;
}
function blocoLivro(l, aoTocar, mini) {
  const g = generoDe(l.id), n = capsLidosLivro(l), pct = Math.round(n / l.caps.length * 100);
  const bt = el('button', { class: 'bloco' + (mini ? ' mini' : '') + (pct === 100 ? ' completo' : ''), style: `--cor:${CORES[g]}`, onclick: aoTocar },
    el('span', { class: 'bloco-abrev', texto: l.abrev }), el('span', { class: 'bloco-nome', texto: l.nome }),
    mini ? null : el('span', { class: 'bloco-caps', texto: pct === 100 ? '✓ lido' : `${l.caps.length} cap.` }),
    mini ? null : el('i', { class: 'bloco-barra', style: `width:${pct}%` }));
  return mini ? bt : segurar(bt, () => abrirPainel(() => desenharOpcoesLivro(l.id)));
}
function desenharOpcoesLivro(b) {
  const l = livro(b), n = capsLidosLivro(l), completo = n === l.caps.length;
  let ultimo = 0; for (let i = 1; i <= l.caps.length; i++) if (E.lidos[`${b}.${i}`]) ultimo = i;
  const prox = Math.min(ultimo + 1, l.caps.length);
  const op = (ic, nome, sub, fn, perigo) => el('button', { class: 'opcao-livro' + (perigo ? ' perigo' : ''), onclick: fn }, el('span', { class: 'opcao-ic', texto: ic }), el('span', {}, el('b', { texto: nome }), sub ? el('small', { texto: sub }) : null));
  $('#painel').replaceChildren(el('div', { class: 'alca' }),
    el('div', { class: 'opcoes-cab', style: `--cor:${CORES[generoDe(b)]}` }, el('span', { class: 'bloco-abrev', texto: l.abrev }), el('div', {}, el('h2', { texto: l.nome }), el('div', { class: 'suave', texto: `${n} de ${l.caps.length} capítulos lidos` }))),
    el('div', { class: 'barra', style: 'margin:4px 0 14px' }, el('i', { style: `width:${Math.round(n / l.caps.length * 100)}%` })),
    !completo ? op('✅', 'Marcar o livro todo como lido', `${l.caps.length - n} capítulo(s) a marcar`, () => { fecharPainel(); setTimeout(() => perguntarFonte(l.caps.length - n, (f) => {
      let est = 0;
      l.caps.forEach((_, i) => { const k = `${b}.${i + 1}`; if (E.lidos[k]) return; est += segundosCap(b, i + 1); somarTempo('versos', versosNoCap(b, i + 1) - (E.versos[k] || []).length); delete E.versos[k]; E.lidos[k] = Date.now(); if (f === 'papel') E.papel[k] = Date.now(); });
      if (est) somarTempo(f === 'papel' ? 'papel' : 'leitura', est);
      E.dias[hojeStr()] = 1; salvar(); render(); aviso(`🎉 ${l.nome} lido ${f === 'papel' ? 'na Bíblia de papel 📖' : 'no celular 📱'}!`); confete(true); if (E.config.lembrete.ativo) agendarLembrete(true);
    }), 120); }) : null,
    n ? op('↩️', 'Desmarcar o livro todo', 'Volta a contar como não lido', () => { l.caps.forEach((_, i) => { delete E.lidos[`${b}.${i + 1}`]; delete E.papel[`${b}.${i + 1}`]; }); salvar(); fecharPainel(); render(); aviso(`${l.nome} desmarcado`); }, true) : null,
    op('📖', ultimo ? `Continuar no capítulo ${prox}` : 'Começar a ler', ultimo ? `Último lido: capítulo ${ultimo}` : 'Capítulo 1', () => { fecharPainel(); abrir(b, ultimo ? prox : 1); }),
    op('🔊', 'Ouvir o capítulo', ultimo ? `Capítulo ${prox}` : 'Capítulo 1', () => { fecharPainel(); abrir(b, ultimo ? prox : 1); setTimeout(() => ouvirCapitulo(1), 600); }),
    op('ℹ️', 'Ver resumo e capítulos', null, () => { fecharPainel(); ir(() => { aba = 'inicio'; navLivro = b; navCap = null; }); }));
}
function gradeGeneros(aoTocarLivro, mini) {
  const frag = document.createDocumentFragment();
  INFO.generos.forEach((g, i) => {
    if (i === 0) frag.append(el('div', { class: 'testamento', texto: 'Antigo Testamento' }));
    if (i === 5) frag.append(el('div', { class: 'testamento', texto: 'Novo Testamento' }));
    frag.append(el('div', { class: 'genero', style: `--cor:${CORES[i]}` }, el('span', { class: 'ponto' }), g.nome, el('span', { class: 'suave', texto: ` · ${g.ate - g.de + 1}` })),
      el('div', { class: 'grade-blocos' + (mini ? ' mini' : '') }, ...LIVROS.slice(g.de - 1, g.ate).map((l) => blocoLivro(l, () => aoTocarLivro(l.id), mini))));
  });
  return frag;
}
function ultimosLidos() {
  if (!E.recentes.length) return null;
  const quando = (t) => { const min = Math.round((Date.now() - t) / 6e4); return min < 60 ? `há ${Math.max(1, min)} min` : ehHoje(t) ? `hoje ${new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };
  return el('div', { class: 'ultimos' }, el('div', { class: 'ultimos-rot', texto: '🕘 Últimos lidos' }),
    el('div', { class: 'ultimos-lista' }, ...E.recentes.slice(0, 8).map((x) => el('button', { class: 'ultimo', style: `--cor:${CORES[generoDe(x.b)]}`, onclick: () => abrir(x.b, x.c, x.v > 1 ? x.v : null) },
      el('b', { texto: `${livro(x.b).abrev} ${x.c}${x.v > 1 ? ':' + x.v : ''}` }), el('small', { texto: quando(x.t) })))));
}
function telaBiblia(m) {
  if (navLivro && navCap) return telaVersiculos(m);
  if (navLivro) return telaLivro(m);
  const seq = sequencia(), hojeLido = !!E.dias[hojeStr()];
  add(m, cartaoPedirUso(), ultimosLidos(), cartaoTerminar(), cartaoPlanoHoje(true), botaoPapel(), el('div', { class: 'dica-segurar', texto: '💡 Segure o dedo num livro para ver opções' }), el('button', { class: 'continuar', onclick: () => abrir(E.pos.b, E.pos.c, E.pos.v > 1 ? E.pos.v : null) },
    el('div', {}, el('div', { class: 'suave', texto: hojeLido ? `✓ Você já leu hoje · 🔥 ${seq} dia(s)` : (seq ? `🔥 ${seq} dia(s) seguidos — continue hoje!` : 'Continue de onde parou') + faltaNoCap() }),
      el('div', { class: 'continuar-ref', texto: `${livro(E.pos.b).nome} ${E.pos.c}${E.pos.v > 1 ? ':' + E.pos.v : ''}` })), el('span', { class: 'continuar-seta', texto: '›' })));
  add(m, gradeGeneros((id) => ir(() => { navLivro = id; navCap = null; })));
}
async function cartaoIntro(b, compacto) {
  const i = INFO.intro[b]; if (!i) return null;
  const [c, vv] = i.chave.split(':'); const [v1, v2] = vv.split('-').map(Number);
  const t = (await trecho(E.config.versao, b, +c, v1, +c, v2 || v1)).map((x) => x.t).join(' ');
  const corpo = el('div', {},
    el('p', { class: 'intro-resumo', texto: i.resumo }),
    el('div', { class: 'intro-dados' }, el('span', {}, el('b', { texto: 'Escrito por: ' }), i.autor), el('span', {}, el('b', { texto: 'Quando: ' }), i.quando)),
    el('blockquote', { class: 'intro-chave' }, `“${t}”`, el('cite', { texto: nomeRef(b, +c, v1, v2) })));
  if (!compacto) return el('div', { class: 'cartao intro', style: `--cor:${CORES[generoDe(b)]}` }, el('div', { class: 'intro-tema', texto: i.tema }), corpo);
  return el('details', { class: 'cartao intro', style: `--cor:${CORES[generoDe(b)]}` }, el('summary', {}, el('span', { class: 'intro-tema', texto: `Sobre ${livro(b).nome}: ${i.tema}` })), corpo);
}
async function telaLivro(m) {
  const l = livro(navLivro), b = l.id;
  const intro = await cartaoIntro(b);
  if (aba !== 'inicio' || navLivro !== b || navCap) return;
  selCaps = null;
  const barraWrap = el('div');
  const grade = el('div', { class: 'grade-caps' }, ...l.caps.map((_, i) => {
    const cap = i + 1;
    const parte = !E.lidos[`${b}.${cap}`] && E.versos[`${b}.${cap}`]?.length;
    const bt = el('button', { class: E.lidos[`${b}.${cap}`] ? 'lido' : parte ? 'parcial' : '', style: parte ? `--pp:${Math.round(parte / l.caps[i] * 100)}` : null, title: parte ? `${parte} de ${l.caps[i]} versículos lidos` : null, 'data-c': cap, onclick: () => {
      if (selCaps) { const on = !selCaps.has(cap); on ? selCaps.add(cap) : selCaps.delete(cap); bt.classList.toggle('marcado', on); barraCaps(l, grade, barraWrap); }
      else ir(() => { navCap = cap; });
    } }, cap);
    return segurar(bt, () => { selCaps = selCaps || new Set(); selCaps.add(cap); bt.classList.add('marcado'); barraCaps(l, grade, barraWrap); });
  }));
  add(m, el('button', { class: 'voltar', onclick: () => ir(() => { navLivro = null; }) }, '‹ Todos os livros'),
    el('h1', { class: 'livro-titulo', texto: l.nome }), el('div', { class: 'suave', texto: `${INFO.generos[generoDe(b)].nome} · ${l.caps.length} capítulos · ${capsLidosLivro(l)} lidos` }), intro,
    el('div', { class: 'entre' }, el('div', { class: 'secao-titulo', texto: 'Escolha o capítulo' }), el('span', { class: 'suave pequeno', texto: '💡 segure para marcar vários' })),
    grade, barraWrap);
}
let selCaps = null; // capítulos selecionados segurando o dedo
function barraCaps(l, grade, wrap) {
  // atualiza só a barrinha e as cores dos botões, sem redesenhar a tela
  const b = l.id;
  const sair = () => { selCaps = null; grade.classList.remove('selecionando'); grade.querySelectorAll('.marcado').forEach((x) => x.classList.remove('marcado')); $('#barraCaps')?.remove(); };
  if (!selCaps || !selCaps.size) { sair(); return; }
  grade.classList.add('selecionando');
  const n = selCaps.size;
  const aplicar = (lido, fonte) => {
    // antes de marcar como lidos, pergunta onde leu: Bíblia de papel ou no celular (app)
    if (lido && !fonte) { perguntarFonte(n, (f) => aplicar(true, f)); return; }
    let est = 0;
    for (const c of selCaps) {
      const k = `${b}.${c}`;
      if (lido) {
        if (!E.lidos[k]) { est += segundosCap(b, c); somarTempo('versos', versosNoCap(b, c) - (E.versos[k] || []).length); delete E.versos[k]; }
        E.lidos[k] = E.lidos[k] || Date.now();
        if (fonte === 'papel') E.papel[k] = Date.now(); else delete E.papel[k];
      } else { delete E.lidos[k]; delete E.papel[k]; }
    }
    if (est) somarTempo(fonte === 'papel' ? 'papel' : 'leitura', est); // tempo estimado vai para o lugar onde leu
    if (lido) E.dias[hojeStr()] = 1;
    salvar();
    grade.querySelectorAll('button').forEach((x) => x.classList.toggle('lido', !!E.lidos[`${b}.${x.dataset.c}`]));
    aviso(lido ? `✓ ${n} capítulo(s) de ${l.nome} lidos ${fonte === 'papel' ? 'na Bíblia de papel 📖' : 'no celular 📱'}` : `${n} capítulo(s) desmarcados`); if (lido) confete(capsLidosLivro(l) === l.caps.length);
    sair(); if (E.config.lembrete.ativo) agendarLembrete(true);
  };
  // a barra fica direto na tela (fora do conteúdo animado), sempre embaixo, e dá para arrastar
  const jaAberta = $('#barraCaps');
  const conteudo = [el('div', { class: 'entre' }, el('b', { texto: `${n} ${n > 1 ? 'capítulos selecionados' : 'capítulo selecionado'}` }),
      el('button', { class: 'link', onclick: () => { l.caps.forEach((_, i) => selCaps.add(i + 1)); grade.querySelectorAll('button').forEach((x) => x.classList.add('marcado')); barraCaps(l, grade, wrap); } }, 'Todos')),
    el('div', { class: 'linha' },
      el('button', { class: 'btn', style: 'flex:1', onclick: () => aplicar(true) }, '✓ Marcar lidos'),
      el('button', { class: 'btn fantasma', onclick: () => aplicar(false) }, 'Desmarcar'),
      el('button', { class: 'btn fantasma', 'aria-label': 'Cancelar', onclick: sair }, '✕'))];
  if (jaAberta) jaAberta.replaceChildren(alcaArrastar(), ...conteudo); else document.body.append(el('div', { class: 'barra-caps', id: 'barraCaps' }, alcaArrastar(), ...conteudo));
}
async function telaVersiculos(m) {
  const b = navLivro, c = navCap, l = livro(b);
  const [cap, est] = await Promise.all([capitulo(E.config.versao, b, c), json(`data/estrutura/${b}.json`)]);
  if (aba !== 'inicio' || navLivro !== b || navCap !== c) return;
  const titulos = Object.entries(est?.t || {}).filter(([k]) => +k.split('.')[0] === c);
  add(m, el('button', { class: 'voltar', onclick: () => ir(() => { navCap = null; }) }, `‹ ${l.nome}`),
    el('h1', { class: 'livro-titulo', texto: `${l.nome} ${c}` }),
    titulos.length ? el('div', { class: 'sumario' }, ...titulos.map(([k, ts]) => el('button', { onclick: () => abrir(b, c, +k.split('.')[1]) }, el('span', { class: 'sumario-v', texto: `v. ${k.split('.')[1]}` }), ts.map((x) => x[0]).join(' · ')))) : null,
    el('button', { class: 'btn largo', onclick: () => abrir(b, c) }, 'Ler o capítulo inteiro'),
    el('div', { class: 'entre' }, el('div', { class: 'secao-titulo', texto: 'Ou toque no versículo' }), el('span', { class: 'dica-segurar', texto: '💡 segure para marcar' })),
    gradeVersiculos(b, c, (cap || []).length));
}
// grade de versículos: tocar abre; segurar seleciona vários para marcar como lidos (pergunta papel ou celular)
let selVers = null;
function gradeVersiculos(b, c, total) {
  selVers = null; $('#barraCaps')?.remove();
  const lidos = conjuntoLido(b, c);
  const grade = el('div', { class: 'grade-caps grade-vers' });
  const pintar = () => { const s = conjuntoLido(b, c); grade.querySelectorAll('button').forEach((x) => x.classList.toggle('lido', s.has(+x.dataset.v))); };
  const sair = () => { selVers = null; grade.classList.remove('selecionando'); grade.querySelectorAll('.marcado').forEach((x) => x.classList.remove('marcado')); $('#barraCaps')?.remove(); };
  const barra = () => {
    if (!selVers || !selVers.size) { sair(); return; }
    grade.classList.add('selecionando');
    const n = selVers.size;
    const aplicar = (lido, fonte) => {
      if (lido && !fonte) { perguntarFonte(n, (f) => aplicar(true, f), 'versiculos'); return; }
      const s = conjuntoLido(b, c); selVers.forEach((v) => (lido ? s.add(v) : s.delete(v)));
      const antes = definirVersos(b, c, s, lido ? fonte : null);
      pintar();
      if (lido && s.size >= total && antes < total) { aviso(`🎉 ${livro(b).nome} ${c} completo ${fonte === 'papel' ? 'na Bíblia de papel 📖' : 'no celular 📱'}!`); confete(false); }
      else aviso(lido ? `✓ ${n} versículo(s) lidos ${fonte === 'papel' ? 'na Bíblia de papel 📖' : 'no celular 📱'} · faltam ${total - s.size} no capítulo` : `${n} versículo(s) desmarcados`);
      sair(); if (E.config.lembrete.ativo) agendarLembrete(true);
    };
    const conteudo = [alcaArrastar(),
      el('div', { class: 'entre' }, el('b', { texto: `${n} ${n > 1 ? 'versículos selecionados' : 'versículo selecionado'}` }),
        el('button', { class: 'link', onclick: () => { for (let v = 1; v <= total; v++) selVers.add(v); grade.querySelectorAll('button').forEach((x) => x.classList.add('marcado')); barra(); } }, 'Todos')),
      el('div', { class: 'linha' },
        el('button', { class: 'btn', style: 'flex:1', onclick: () => aplicar(true) }, '✓ Marcar lidos'),
        el('button', { class: 'btn fantasma', onclick: () => aplicar(false) }, 'Desmarcar'),
        el('button', { class: 'btn fantasma', 'aria-label': 'Cancelar', onclick: sair }, '✕'))];
    const ja = $('#barraCaps'); if (ja) ja.replaceChildren(...conteudo); else document.body.append(el('div', { class: 'barra-caps', id: 'barraCaps' }, ...conteudo));
  };
  for (let v = 1; v <= total; v++) {
    const bt = el('button', { 'data-v': v, class: lidos.has(v) ? 'lido' : '', onclick: () => {
      if (selVers) { const on = !selVers.has(v); on ? selVers.add(v) : selVers.delete(v); bt.classList.toggle('marcado', on); barra(); }
      else abrir(b, c, v);
    } }, v);
    grade.append(segurar(bt, () => { selVers = selVers || new Set(); selVers.add(v); bt.classList.add('marcado'); barra(); }));
  }
  return grade;
}

// ---------- LER ----------
function abrir(b, c, v, dir) {
  const l = livro(b); c = Math.min(Math.max(1, c), l.caps.length);
  empilhar();
  E.pos = { b, c, v: v || 1 };
  E.recentes = [{ b, c, v: v || 1, t: Date.now() }, ...E.recentes.filter((x) => !(x.b === b && x.c === c))].slice(0, 12); salvar();
  abrir.n = (abrir.n || 0) + 1; if (abrir.n % 3 === 0) setTimeout(mostrarLembrete, 1500); selec = null; mostrarBarraSel(); navLivro = null; navCap = null; alvoVers = v || null;
  direcaoLer = dir || 0;
  irAba('ler', { semPilha: true });
}
let alvoVers = null, direcaoLer = 0, manterLugar = null;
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
const marcaDe = (b, c, v) => { for (let i = E.rapidas.length - 1; i >= 0; i--) if (contem(E.rapidas[i].r, b, c, v)) return E.rapidas[i]; return E.marcacoes.find((mc) => mc.itens.some((i) => contem(i.r, b, c, v))); };
// ---------- LEIA JUNTO: a própria Bíblia completando o capítulo (sem comentários de fora) ----------
// cidades e pessoas que têm um livro com o nome delas (ex.: Atos fala de Éfeso → ler Efésios)
const LIVRO_POR_NOME = [[/\béfeso\b|\befésios\b/i, 49], [/\bcorinto\b|\bcoríntios\b/i, 46], [/\bfilipos\b|\bfilipenses\b/i, 50], [/\btessalônica\b|\btessalonicenses\b/i, 52], [/\bcolossos\b|\bcolossenses\b/i, 51],
  [/\bgalácia\b|\bgálatas\b/i, 48], [/\broma\b|\bromanos\b/i, 45], [/\btimóteo\b/i, 54], [/\btito\b/i, 56], [/\bfilemom\b/i, 57], [/\bhebreus\b/i, 58], [/\bnínive\b/i, 32], [/\bjonas\b/i, 32]];
// aviso fixo: conferir sempre na Bíblia de papel
function avisoPapel() { return el('div', { class: 'aviso-papel' }, el('span', { texto: '📖' }), el('span', { texto: 'Confira sempre na sua Bíblia de papel. O app ajuda a ler e estudar, mas a sua Bíblia é a referência.' })); }
async function leiaJunto(b, c, cap) {
  const itens = [], visto = new Set([`${b}.${c}`]);
  const add = (grupo, r, titulo) => { const k = `${r.b}.${r.c}`; if (visto.has(k) || !livro(r.b)) return; visto.add(k); itens.push({ grupo, ...r, titulo }); };
  // 0) trilhas (por quê? e estudos por assunto) que passam por este capítulo
  const trs = E.config.recursos.trilhas ? await trilhasDoCapitulo(b, c).catch(() => []) : [];
  // 1) a mesma história contada em outro livro (Evangelhos, Reis e Crônicas)
  for (const p of PARALELOS || []) {
    const aqui = p.p.find(([pb, c1, , c2]) => pb === b && c >= c1 && c <= c2);
    if (!aqui) continue;
    for (const [pb, c1, v1, c2, v2] of p.p) if (pb !== b) add('📖 A mesma história em', { b: pb, c: c1, v: v1, c2, v2 }, p.t);
  }
  // 2) livros ligados pelo nome (Atos fala de Éfeso → Efésios)
  const txt = (cap || []).join(' ');
  let nLig = 0;
  for (const [re, lb] of LIVRO_POR_NOME) {
    if (lb === b || !re.test(txt) || nLig >= 2) continue; nLig++;
    const hs = (await carregarHistorias().catch(() => [])).filter((h) => h.b === lb).slice(0, 2);
    if (hs.length) hs.forEach((h) => add(`✉️ ${livro(lb).nome}, ligado a este capítulo`, { b: h.b, c: h.c, v: h.v, c2: h.c2, v2: h.v2 }, h.n));
    else add(`✉️ ${livro(lb).nome}, ligado a este capítulo`, { b: lb, c: 1, v: 1 }, `${livro(lb).nome} 1`);
  }
  // 3) versículos que se completam (referências cruzadas mais citadas deste capítulo, em outros livros)
  const xref = (await json(`data/xref/${b}.json`)) || {}, conta = new Map();
  for (const [kv, lista] of Object.entries(xref)) {
    if (!kv.startsWith(`${c}.`)) continue;
    for (const [xb, xc, xv, xv2] of lista) { if (xb === b) continue; const k = `${xb}.${xc}`; const o = conta.get(k) || { b: xb, c: xc, v: xv, v2: xv2, n: 0, de: +kv.split('.')[1] }; o.n++; conta.set(k, o); }
  }
  [...conta.values()].sort((x, y) => y.n - x.n).slice(0, 4).forEach((o) => add('🔗 Versículos que completam', { b: o.b, c: o.c, v: o.v, v2: o.v2 }, `ligado ao versículo ${o.de}`));
  if (!itens.length && !trs.length) return null;
  const caixa = el('div', { class: 'leia-junto' }, el('h3', { texto: '📎 Leia junto' }), el('p', { class: 'suave pequeno', texto: 'A própria Bíblia completando este capítulo. Toque para ler; o voltar traz você de novo aqui.' }));
  if (trs.length) { caixa.append(el('div', { class: 'lj-grupo', texto: '📜 Temas que passam por aqui' })); for (const t of trs) caixa.append(el('button', { class: 'lj-item', onclick: () => abrirTrilha({ id: t.id }) }, el('b', { texto: t.t }), el('small', { class: 'suave', texto: `${t.s.length} passos, verso a verso` }))); }
  let grupo = '';
  for (const it of itens.slice(0, 10)) {
    if (it.grupo !== grupo) { grupo = it.grupo; caixa.append(el('div', { class: 'lj-grupo', texto: grupo })); }
    const t = await trecho(E.config.versao, it.b, it.c, it.v || 1, it.c, it.v2 && it.c2 == null ? it.v2 : it.v || 1);
    caixa.append(el('button', { class: 'lj-item', onclick: () => abrir(it.b, it.c, it.v || undefined) },
      el('b', { texto: `${nomeRef(it.b, it.c, it.v || 0, it.c2 && it.c2 !== it.c ? 0 : it.v2 || 0)}${it.c2 && it.c2 !== it.c ? ` a ${it.c2}${it.v2 ? `:${it.v2}` : ''}` : ''}` }),
      el('small', { class: 'suave', texto: it.titulo }),
      el('span', { class: 't', texto: (t[0] ? `${t[0].v} ${t[0].t}` : '').slice(0, 140) + (t[0]?.t.length > 120 ? '…' : '') })));
  }
  return caixa;
}
async function telaLer(m) {
  const { b, c } = E.pos, ver = E.config.versao, l = livro(b), cfg = E.config;
  const [cap, est] = await Promise.all([capitulo(ver, b, c), json(`data/estrutura/${b}.json`)]);
  const intro = c === 1 && cfg.intro ? await cartaoIntro(b, true) : null;
  if (aba !== 'ler' || E.pos.b !== b || E.pos.c !== c) return;
  const lido = !!E.lidos[`${b}.${c}`];
  const lidosParte = lido ? new Set() : new Set(E.versos[`${b}.${c}`] || []); // versículos já lidos (capítulo em parte)
  if (modoLidos && (modoLidos.b !== b || modoLidos.c !== c)) sairModoLidos();
  // leveza: separa uma vez só o que é deste capítulo (antes cada versículo procurava em tudo)
  const pre = `${b}.${c}.`;
  const rapCap = E.rapidas.filter((x) => x.r.startsWith(pre)), mcCap = E.marcacoes.filter((mc) => mc.itens.some((i) => i.r.startsWith(pre)));
  const ligCap = E.ligacoes.filter((x) => x.a.startsWith(pre) || x.b.startsWith(pre)), notasCap = Object.keys(E.notas).filter((nk) => nk.startsWith(pre) && !E.notasInfo[nk]?.solta);
  const marcaLocal = (v) => { for (let i = rapCap.length - 1; i >= 0; i--) if (contem(rapCap[i].r, b, c, v)) return rapCap[i]; return mcCap.find((mc) => mc.itens.some((i) => contem(i.r, b, c, v))); };
  const paras = new Set(est?.p || []), titulos = est?.t || {};
  const secoesCap = Object.entries(titulos).filter(([k]) => +k.split('.')[0] === c).map(([k, ts]) => ({ v: +k.split('.')[1], t: ts.filter((x) => !x[1]).map((x) => x[0])[0] || ts[0][0] }));
  const texto = el('div', { class: `texto estilo-${cfg.estilo} esp-${cfg.espaco} fonte-${cfg.fonte} alinhar-${cfg.alinhar}${cfg.numeros ? '' : ' sem-numeros'}` });
  let caixa = texto, bloco = null, nSec = 0;
  const novaSecao = (titulo, sub) => {
    if (cfg.estilo === 'secoes') {
      if (!sub || caixa === texto) {
        nSec++;
        const topo = el('button', { class: 'secao-topo', 'aria-label': `Selecionar a história: ${titulo}`, onclick: () => selecionarSecao(topo.parentElement) }, el('span', { class: 'secao-num', texto: String(nSec).padStart(2, '0') }), el('h3', { class: 'secao-nome', texto: titulo }));
        segurar(topo, () => { palavraSegurada = null; selecionarSecao(topo.parentElement, true); });
        caixa = el('section', { class: 'secao', id: `s${nSec}` }, topo);
        texto.append(caixa);
      } else caixa.append(tituloSel('h4', titulo));
    } else texto.append(tituloSel(sub ? 'h4' : 'h3', titulo));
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
    const mc = marcaLocal(v);
    const s = segurar(el('span', { class: 'vers' + (mc ? ' salvo' : '') + (marcado ? ' sel' : '') + (lidosParte.has(v) ? ' lido-v' : ''), style: mc ? `--mc:${mc.cor}` : null, id: `v${v}`, 'data-v': v,
      onclick: () => (modoLidos ? alternarLido(b, c, v) : ligadosDoDia().length ? ligarPorToque(b, c, v) : tocarVersiculo(b, c, v)) }, el('sup', { texto: v }), textoComGlossario(t)),
      () => (modoLidos ? alternarLido(b, c, v) : E.config.recursos.menuSegurar ? segurarVerso(b, c, v) : entrarModoLidos(b, c, v)));
    if (cfg.paralelos && MAPA_PAR.has(k)) s.append(el('span', { class: 'par', title: 'Tem passagem parecida' }, '∥'));
    if (cfg.icones && ligCap.some((x) => contem(x.a, b, c, v) || contem(x.b, b, c, v))) s.append(el('span', { class: 'marca' }, '🔗'));
    if (ligadosDoDia().some((x) => contem(x, b, c, v))) { s.classList.add('ligado'); s.append(el('span', { class: 'marca lig-dia', title: 'Verso ligado', texto: '🔗' })); }
    const nk = notasCap.find((x) => contem(x, b, c, v));
    if (nk) s.append(lapisNota(nk));
    bloco.append(s, ' ');
  });
  const indice = cfg.indice && secoesCap.length > 1 ? el('div', { class: 'indice-cap' }, el('div', { class: 'indice-rotulo', texto: 'Neste capítulo' }),
    el('div', { class: 'indice-lista' }, ...secoesCap.map((s) => el('button', { onclick: () => document.getElementById(`v${s.v}`)?.closest('section, p')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) },
      el('span', { class: 'indice-v', texto: `v.${s.v}` }), s.t)))) : null;
  const navCapBtns = (topo) => el('div', { class: 'nav-cap' + (topo ? ' topo-cap' : '') },
      el('button', { class: 'btn fantasma', 'aria-label': 'Capítulo anterior', onclick: () => passo(-1) }, '‹'),
      el('button', { class: 'btn' + (lido ? ' lido-ok' : ''), onclick: () => marcarLido(b, c) }, lido ? '✓ Lido' : 'Marcar lido'),
      el('button', { class: 'btn fantasma', 'aria-label': 'Ouvir capítulo', onclick: () => ouvirCapitulo(selec?.vs?.[0] || 1) }, '🔊'),
      el('button', { class: 'btn fantasma btn-musica', 'aria-label': 'Ouvir hinos', onclick: () => abrirMusica() }, '🎵'),
      el('button', { class: 'btn fantasma', 'aria-label': 'Próximo capítulo', onclick: () => passo(1) }, '›'));
  if (cfg.estilo === 'secoes') texto.querySelectorAll('section.secao').forEach((sec) => {
    const vs = [...sec.querySelectorAll('.vers')].map((x) => +x.dataset.v); if (!vs.length) return;
    sec.append(botaoCaixinha(b, c, vs));
  });
  add(m,
    el('div', { class: 'cap-titulo' + (direcaoLer ? (direcaoLer > 0 ? ' vem-direita' : ' vem-esquerda') : '') }, el('div', { class: 'cap-livro', texto: l.nome }), el('div', { class: 'cap-num', texto: c }), el('div', { class: 'suave', texto: VERSOES[ver].nome })),
    pilulaPlano(), cronometroLeitura(), navCapBtns(true), E.config.dicaLer !== false ? (() => { const d = el('p', { class: 'dica-local dica-ler' }, '💡 Toque no versículo para selecionar · Segure para abrir as opções (marcar, anotar, ligar, estudar…) · Com o 🔗 Ligar ativo, cada toque liga ou desliga o verso · Toque no título (01, 02…) para selecionar o trecho todo ', el('button', { class: 'link', 'aria-label': 'Esconder a dica', onclick: () => { E.config.dicaLer = false; salvar(); d.remove(); } }, '✕')); return d; })() : null, intro, indice, texto, avisoPapel(), navCapBtns(false), !E.config.recursos.leiaJunto ? null : (() => { const lj = el('div'); leiaJunto(b, c, cap).then((x) => { if (x) lj.replaceWith(x); }).catch(() => {}); return lj; })(),
    el('p', { class: 'suave', style: 'text-align:center;margin-top:14px', texto: 'Toque nos versículos para selecionar um ou vários. Deslize para o lado para mudar de capítulo.' }),
  );
  direcaoLer = 0;
  if (manterLugar) { const { v, dy } = manterLugar; manterLugar = null; const e = document.getElementById(`v${v}`); if (e) window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - dy); }
  else if (alvoVers) { const v = alvoVers; alvoVers = null; setTimeout(() => { const e = document.getElementById(`v${v}`); e?.scrollIntoView({ block: 'center' }); e?.classList.add('brilha'); }, 120); }
  observarRevelacao(texto);
}
// guarda o versículo que está no topo da tela (para voltar exatamente nele)
const fmtN = (x) => String(x).replace('.', ',');
function pilulaPlano() {
  // resumo discreto do plano dentro da leitura
  if (!E.plano) return null;
  const st = estadoPlano(); if (!st.faltamTotal) return null;
  const pct = st.meta ? Math.min(100, Math.round(st.hojeFrac / st.meta * 100)) : 100;
  return el('button', { class: 'pilula-plano' + (st.resta ? '' : ' ok'), onclick: () => irAba('progresso') },
    el('span', { class: 'mini-anel', style: `--p:${pct}` }),
    el('span', { texto: st.resta ? `Hoje ${fmtN(st.hojeFrac)}/${st.meta} cap.${st.versosParciais ? ` (+${st.versosParciais} vers.)` : ''} · faltam ${st.resta}${st.atraso ? ` (${st.atraso} de ontem)` : ''}` : `✓ Meta de hoje cumprida · faltam ${st.faltamTotal} no plano` }));
}
function versoNoTopo() {
  const limite = 70 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--seguro-topo')) || 0);
  for (const e of document.querySelectorAll('#conteudo .vers')) { const r = e.getBoundingClientRect(); if (r.bottom > limite + 8) return { v: +e.dataset.v, dy: r.top }; }
  return null;
}
let tRolagem = null;
window.addEventListener('scroll', () => {
  if (aba !== 'ler') return;
  clearTimeout(tRolagem); tRolagem = setTimeout(() => { const t = versoNoTopo(); if (t && t.v !== E.pos.v) { E.pos.v = t.v; const r = E.recentes[0]; if (r && r.b === E.pos.b && r.c === E.pos.c) r.v = t.v; salvar(); } }, 400);
}, { passive: true });
function trocarVersaoMantendo(nova) {
  // troca a versão sem sair do lugar
  if (aba === 'ler') manterLugar = versoNoTopo();
  E.config.versao = nova; salvar();
  if (aba === 'ler') { const sv = selec; render(); selec = sv; mostrarBarraSel(); } else render();
  aviso(VERSOES[nova].nome);
}

// ---------- OUVIR (voz do próprio celular, sem internet) ----------
let lendo = null; // { b, c, v }
async function falar(texto) {
  await listarVozes();
  if (nativo) return Voz.speak(opcoesFala(texto));
  if (!('speechSynthesis' in window)) throw new Error('sem voz');
  return new Promise((ok, erro) => { const u = enunciado(texto); u.onend = ok; u.onerror = erro; speechSynthesis.speak(u); });
}
function pararVoz() {
  if (!lendo) return; lendo = null; abaixarMusica(false);
  try { if (nativo) Voz.stop(); else speechSynthesis.cancel(); } catch { /* */ }
  document.querySelectorAll('.vers.lendo').forEach((e) => e.classList.remove('lendo'));
  $('#player').classList.remove('aberto');
}
async function ouvirCapitulo(inicio = 1) {
  pararVoz(); limparSelecao();
  const { b, c } = E.pos; const cap = await capitulo(E.config.versao, b, c); if (!cap) return;
  const meu = lendo = { b, c, v: inicio };
  abaixarMusica(true);
  mostrarPlayer();
  for (let v = inicio; v <= cap.length; v++) {
    if (lendo !== meu || aba !== 'ler' || E.pos.b !== b || E.pos.c !== c) return;
    meu.v = v; mostrarPlayer();
    document.querySelectorAll('.vers.lendo').forEach((e) => e.classList.remove('lendo'));
    const e = document.getElementById(`v${v}`); e?.classList.add('lendo'); e?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    try { if (cap[v - 1]) await falar(E.config.vozNumero ? `Versículo ${v}. ${cap[v - 1]}` : cap[v - 1]); } catch { aviso('A voz do celular não está disponível'); pararVoz(); return; }
  }
  if (lendo === meu) { pararVoz(); aviso('Fim do capítulo'); }
}
function mostrarPlayer() {
  const p = $('#player');
  if (!lendo) { p.classList.remove('aberto'); return; }
  p.replaceChildren(el('div', { class: 'onda' }, el('i'), el('i'), el('i'), el('i')),
    el('div', { class: 'player-txt' }, el('b', { texto: 'Ouvindo' }), el('span', { texto: `${livro(lendo.b).nome} ${lendo.c}:${lendo.v}` })),
    el('button', { class: 'btn pequeno fantasma', onclick: () => ouvirCapitulo(Math.min((lendo?.v || 1) + 1, 999)) }, '⏭'),
    el('button', { class: 'btn pequeno', onclick: pararVoz }, '⏹ Parar'));
  p.classList.add('aberto');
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
    somarTempo('versos', versosNoCap(b, c) - (E.versos[k] || []).length); delete E.versos[k];
    E.lidos[k] = Date.now(); E.dias[hojeStr()] = 1;
    const l = livro(b);
    if (capsLidosLivro(l) === l.caps.length) { aviso(`🎉 Você completou ${l.nome}! (${livrosCompletos()}/66 livros)`); confete(true); }
    else { aviso('✓ Capítulo marcado como lido'); confete(false); }
    setTimeout(mostrarLembrete, 2800);
  }
  salvar(); render(); if (E.config.lembrete.ativo) agendarLembrete(true);
}

// ---------- SELEÇÃO DE VÁRIOS VERSÍCULOS ----------
let selec = null; // { b, c, vs: [] }
function tocarVersiculo(b, c, v) {
  if (!selec || selec.b !== b || selec.c !== c) selec = { b, c, vs: [] };
  const i = selec.vs.indexOf(v);
  if (i >= 0) selec.vs.splice(i, 1); else selec.vs.push(v);
  selec.vs.sort((x, y) => x - y);
  document.getElementById(`v${v}`)?.classList.toggle('sel', i < 0);
  if (E.config.vibrar && navigator.vibrate) try { navigator.vibrate(8); } catch { /* sem vibração */ }
  if (!selec.vs.length) selec = null;
  mostrarBarraSel();
}
function limparSelecao() {
  document.querySelectorAll('.vers.sel').forEach((x) => x.classList.remove('sel'));
  selec = null; palavraSegurada = null; mostrarBarraSel();
}
// marca os versos selecionados como lidos na Bíblia de papel
function marcarSelPapel(b, c, vs) {
  const s = conjuntoLido(b, c); vs.forEach((v) => s.add(v));
  definirVersos(b, c, s, 'papel'); salvar(); limparSelecao(); render(window.scrollY);
  aviso('📖 Marcado na sua Bíblia de papel');
}
function mostrarBarraSel() {
  const bar = $('#barraSel');
  posicionarAlcaSel();
  if (!selec || aba !== 'ler') { bar.classList.remove('aberta'); atualizarBarraLigados(); return; }
  const { b, c, vs } = selec, k = chaveSel(b, c, vs);
  const ativa = E.marcacoes.find((x) => x.id === E.ativa);
  const botao = (ic, nome, fn, on) => el('button', { class: on ? 'on' : '', onclick: fn }, el('span', { texto: ic }), nome);
  bar.replaceChildren(alcaArrastar(),
    el('div', { class: 'barra-topo' }, el('b', { texto: `${vs.length} selecionado${vs.length > 1 ? 's' : ''}` }), el('span', { class: 'suave', texto: nomeSel(b, c, vs, true) }),
      el('button', { class: 'lixo', 'aria-label': 'Limpar seleção', onclick: limparSelecao }, '✕')),
    el('div', { class: 'rapida-titulo' }, el('b', { texto: '🎨 Marcar rápido' }), el('small', { class: 'suave', texto: 'toque na cor: o app guarda o dia e a hora' })),
    linhaRapida(k),
    el('div', { class: 'barra-acoes grade-acoes quatro' },
      botao('✍️', E.notas[k] ? 'Anotação' : 'Anotar', () => abrirAnotar(b, c, vs), !!E.notas[k]),
      botao('🔗', ligadosDoDia().includes(k) ? 'Ligado' : 'Ligar', () => ligarDoDia(k), ligadosDoDia().includes(k)),
      botao('📖', 'Estudar', () => { tabPainel = palavraSegurada ? 'significado' : 'versoes'; abrirPainel(desenharPainel); }),
      botao('📤', 'Enviar', async () => { const t = await textoSel(E.config.versao, b, c, vs); enviar(nomeSel(b, c, vs), `*${nomeSel(b, c, vs)}*\n${t.map((x) => x.t).join(' ')}\n\n— ${VERSOES[E.config.versao].nome}`); })),
    el('button', { class: 'btn largo', onclick: () => marcarSelPapel(b, c, vs) }, '✅ Marcar como li na minha Bíblia'),
    el('div', { class: 'sel-links' },
      el('button', { class: 'link sel-cap', onclick: selecionarCapitulo }, '☑️ Capítulo todo'),
      ativa ? el('button', { class: 'link', onclick: () => marcarEm(ativa, k) }, el('i', { class: 'bolinha', style: `background:${ativa.cor}` }), ` ⚡ Pôr em "${ativa.titulo}"`)
        : el('button', { class: 'link', onclick: () => abrirPainel(() => desenharMarcar(k)) }, '🖍️ Marcação com título')),
    ativa ? el('button', { class: 'barra-ativa', onclick: () => abrirPainel(() => desenharMarcar(k)) }, el('i', { style: `background:${ativa.cor}` }), `⚡ Marcação ativa: "${ativa.titulo}" · trocar`) : '');
  bar.classList.add('aberta'); atualizarBarraLigados();
}
// ---------- PAINEL INFERIOR ----------
let aoFecharPainel = null; // chamado uma vez quando o painel fecha
function abrirPainel(desenho) {
  $('#chipPalavra')?.remove();
  $('#painel').classList.remove('painel-cheio');
  $('#fundo').hidden = false; $('#painel').hidden = false; $('#painel').scrollTop = 0;
  if (!history.state?.painel) history.pushState({ painel: true }, '');
  desenho(); atualizarBarraLigados();
}
function fecharPainel(semHistorico) {
  if ($('#painel').hidden) return;
  $('#fundo').hidden = true; $('#painel').hidden = true; $('#painel').classList.remove('painel-cheio'); setTimeout(atualizarBarraLigados, 0);
  if (aoFecharPainel) { const f = aoFecharPainel; aoFecharPainel = null; setTimeout(f, 30); }
  if (!semHistorico && history.state?.painel) { ignorarPop++; history.back(); }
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
  if (tabPainel === 'palavras') tabPainel = 'significado';
  const gSeg = palavraSegurada ? GLO_MAPA.get(normal(palavraSegurada)) : null;
  const corpo = el('div', { class: 'painel-corpo' });
  const tab = (id, nome, n) => el('button', { class: tabPainel === id ? 'ativa' : '', onclick: () => { tabPainel = id; desenharPainel(); } }, nome, n ? el('span', { class: 'cont', texto: n }) : null);
  p.replaceChildren(
    el('div', { class: 'alca' }),
    el('div', { class: 'entre' }, el('h2', { texto: nomeSel(b, c, vs) }), el('button', { class: 'lixo', 'aria-label': 'Fechar', onclick: () => fecharPainel() }, '✕')),
    el('div', { class: 'tabs' }, tab('significado', '📘 Significado', palavras.length + (gSeg && !palavras.includes(gSeg) ? 1 : 0)), tab('versoes', 'Versões'), tab('parecidos', 'Parecidos', refs.length + pars.length), minhas.length ? tab('ligacoes', 'Conectados', minhas.length) : null),
    corpo,
  );
  const comNumeros = (lista, classe, dir) => {
    const d = el('div', { class: 't' + (classe ? ' ' + classe : ''), dir });
    for (const x of lista) { if (vs.length > 1) d.append(el('sup', { texto: x.v })); d.append(x.t, ' '); }
    return d;
  };
  if (tabPainel === 'versoes') {
    for (const ver of Object.keys(VERSOES)) {
      if (ver !== E.config.versao && !E.config.comparar.includes(ver)) continue;
      const t = await textoSel(ver, b, c, vs); if (!t.length) continue;
      const orig = VERSOES[ver].original;
      corpo.append(el('div', { class: 'item-versao' + (ver === E.config.versao ? ' atual' : '') + (orig ? ' original' : '') },
        el('div', { class: 'rotulo' }, VERSOES[ver].nome,
          !orig && !VERSOES[ver].nt && ver !== E.config.versao ? el('button', { onclick: () => { fecharPainel(); trocarVersaoMantendo(ver); } }, 'Ler nesta') : null),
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
          el('button', { class: 'btn pequeno fantasma', onclick: () => ligarDireto(k, `${rb}.${rc}.${rv}${rv2 > rv ? '-' + rv2 : ''}`) }, '🧩 Conectar')),
        el('div', { class: 't', texto: pedacos.map((x) => x.t).join(' ') + (rv2 > rv + 2 ? ' …' : '') })));
    }
    if (refs.length) corpo.append(el('p', { class: 'suave', texto: 'Referências cruzadas: OpenBible.info (CC-BY).' }));
  } else if (tabPainel === 'significado') {
    if (palavraSegurada) corpo.append(el('div', { class: 'glo-item seg-palavra' }, el('b', { texto: `“${palavraSegurada}”` }), el('div', { texto: gSeg ? gSeg.d : 'Esta palavra não está no dicionário do app.' }),
      el('button', { class: 'btn pequeno fantasma', style: 'margin-top:6px', onclick: () => { fecharPainel(); setTimeout(() => procurarTexto(palavraSegurada), 100); } }, '🔍 Onde mais aparece')));
    if (!palavras.length && !palavraSegurada) corpo.append(el('div', { class: 'vazio', texto: 'Nenhuma palavra difícil nesta seleção. Dica: segure o dedo em cima de uma palavra para ver o significado dela.' }));
    if (palavras.filter((g) => g !== gSeg).length) corpo.append(el('div', { class: 'secao-titulo-painel', texto: 'Outras palavras deste texto' }));
    for (const g of palavras.filter((x) => x !== gSeg)) corpo.append(el('div', { class: 'glo-item' }, el('b', { texto: g.t }), el('div', { texto: g.d })));
  } else if (tabPainel === 'palavras_antigo') {
    for (const g of palavras) corpo.append(el('div', { class: 'glo-item' }, el('b', { texto: g.t }), el('div', { texto: g.d })));
  } else if (tabPainel === 'ligacoes') {
    if (!minhas.length) corpo.append(el('div', { class: 'vazio', texto: 'Nada conectado ainda.' }));
    for (const x of minhas) corpo.append(await itemLigacao(x, b, c, vs));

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
      el('button', { class: 'lixo', 'aria-label': 'Apagar ligação', onclick: () => confirmarApagar({ titulo: 'Apagar esta ligação?', texto: `${nomeK(x.a)} ↔ ${nomeK(x.b)}`, acao: () => { E.ligacoes = E.ligacoes.filter((y) => y !== x); salvar(); }, depois: () => render(window.scrollY) }) }, '🗑')),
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
  if (E.ligacoes.some((x) => (x.a === a && x.b === bKey) || (x.a === bKey && x.b === a))) { aviso('Esses versículos já estão conectados'); return false; }
  E.ligacoes.push({ a, b: bKey, nota: String(nota).trim().slice(0, 500), d: Date.now() }); salvar();
  aviso(`🔗 ${nomeK(a, true)} ⟷ ${nomeK(bKey, true)} conectados`); confete(false); render(); return true;
}
function ligarDireto(a, bKey) { if (salvarLigacao(a, bKey)) desenharPainel(); }

// ---------- BUSCA ----------
let ultimaBusca = '';
// ---------- PROCURAR NA BÍBLIA (offline: referência, histórias, palavras, tudo sem internet) ----------
let HISTORIAS = null;
let buscaOpc = { onde: 'atual', parte: 'tudo', livro: 0, verTodos: false, tipo: 'tudo', leitura: 'todos', abertos: false };
const PARTES_BUSCA = { tudo: ['Bíblia toda', 1, 66], at: ['Antigo Testamento', 1, 39], nt: ['Novo Testamento', 40, 66], lei: ['Lei (Gênesis a Deuteronômio)', 1, 5], hist: ['Históricos (Josué a Ester)', 6, 17],
  poe: ['Poéticos (Jó a Cânticos)', 18, 22], pma: ['Profetas maiores (Isaías a Daniel)', 23, 27], pme: ['Profetas menores (Oséias a Malaquias)', 28, 39], ev: ['Evangelhos', 40, 43], atos: ['Atos', 44, 44],
  paulo: ['Cartas de Paulo (Romanos a Hebreus)', 45, 58], gerais: ['Cartas gerais (Tiago a Judas)', 59, 65], apo: ['Apocalipse', 66, 66] };
function livroNaBusca(b) { if (buscaOpc.livro) return b === buscaOpc.livro; const [, de, ate] = PARTES_BUSCA[buscaOpc.parte] || PARTES_BUSCA.tudo; return b >= de && b <= ate; }
function leituraNaBusca(b, c) { if (buscaOpc.leitura === 'todos') return true; const lido = !!E.lidos[`${b}.${c}`]; return buscaOpc.leitura === 'lidos' ? lido : !lido; }
const PALAVRAS_VAZIAS = new Set('a o as os um uma uns umas de do da dos das no na nos nas em ao aos à às e é ou que quem qual quais quando como onde aonde porque por pra para pro com sem se sobre ate até me mim eu meu minha voce você tem ter tinha está esta esse essa isso aquele aquela aquilo fala falam falando falou diz dizer disse conta contam aparece aparecem mostra mostre procura procurar procuro achar acho encontrar encontra quero queria saber sei lembro biblia bíblia versiculo versículo versiculos versículos verso versos texto textos historia história historias histórias passagem passagens livro capitulo capítulo parte trecho escrito escrita onde-fala lá la ai aí ele ela eles elas seu sua'.split(' ').map((w) => normal(w)));
const SINONIMOS = [['alianca', 'pacto'], ['bem-aventurado', 'bendito'], ['bem-aventurados', 'benditos'], ['calice', 'copo'], ['coxo', 'aleijado'], ['feiticeira', 'necromante'], ['matar', 'homicidio'], ['mataras', 'homicidio'],
  ['sabado', 'dia do repouso'], ['verbo', 'palavra'], ['diabo', 'satanas'], ['satanas', 'diabo'], ['jumento', 'asno'], ['bodas', 'casamento'], ['dracma', 'moeda'], ['ceia', 'jantar'], ['mandamentos', 'mandamento'], ['igreja', 'congregacao'], ['senhor', 'jeova'], ['espirito santo', 'espirito'], ['inferno', 'hades'], ['carreira', 'corrida']];
function tokensBusca(q) {
  const frases = [...q.matchAll(/"([^"]{2,80})"/g)].map((m) => normal(m[1]).trim()).filter(Boolean);
  const resto = q.replace(/"[^"]*"/g, ' ');
  const pal = normal(resto).split(/[^a-z0-9-]+/).filter((w) => w.length >= 2 && !PALAVRAS_VAZIAS.has(w));
  return { frases, pal: [...new Set(pal)] };
}
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// singular e plural: leão/leões, animal/animais, pastor/pastores (palavra inteira, sem pegar "côvado" ao procurar "cova")
function formasPalavra(w) {
  const f = new Set([w]);
  const troca = (de, para) => { if (w.endsWith(de) && w.length > de.length + 1) f.add(w.slice(0, -de.length) + para); };
  troca('oes', 'ao'); troca('aes', 'ao'); troca('aos', 'ao'); troca('ais', 'al'); troca('eis', 'el'); troca('ois', 'ol'); troca('uis', 'ul'); troca('ns', 'm');
  troca('ao', 'oes'); troca('ao', 'aes'); troca('ao', 'aos'); troca('al', 'ais'); troca('el', 'eis'); troca('ol', 'ois'); troca('m', 'ns');
  if (/[rsz]es$/.test(w)) f.add(w.slice(0, -2)); else if (w.endsWith('s') && w.length > 3) f.add(w.slice(0, -1));
  if (/[rz]$/.test(w)) f.add(w + 'es'); else if (/[aeiou]$/.test(w)) f.add(w + 's');
  return [...f];
}
const reFormas = (formas) => `(${formas.map(escRe).join('|')})(?![a-z0-9])`;
// cada palavra vira um teste: começa a palavra (pastor → pastores), e aceita palavras parecidas da Bíblia Livre
function testesPalavras(pal, comSinonimos) {
  const extras = [];
  const todas = [];
  const testes = pal.map((w) => {
    const alts = formasPalavra(w);
    if (comSinonimos) for (const [a, b] of SINONIMOS) if (alts.includes(a)) { for (const x of formasPalavra(b)) alts.push(x); extras.push(b); }
    todas.push(...alts);
    return new RegExp(`(^|[^a-z0-9])${reFormas(alts)}`);
  });
  return { testes, extras: [...new Set(extras)], todas };
}
async function carregarHistorias() { if (!HISTORIAS) HISTORIAS = ((await json('data/historias.json')) || []).map((h) => ({ ...h, chave: normal([h.n, ...h.a].join(' | ')), pessoas: normal((h.p || []).join(' | ')) })); return HISTORIAS; }
function acharHistorias(q, pal) {
  const nq = normal(q).trim();
  const out = [];
  for (const h of HISTORIAS) {
    let pts = 0;
    const nomes = [normal(h.n), ...h.a.map(normal)];
    if (nomes.some((n) => n === nq)) pts = 100;
    else if (nq.length >= 4 && nomes.some((n) => n.includes(nq))) pts = 60;
    else if (nq.length >= 6 && nomes.some((n) => n.length >= 5 && nq.includes(n))) pts = 50;
    else if (pal.length) {
      const re = (w) => new RegExp(`(^|[^a-z0-9])${reFormas(formasPalavra(w))}`);
      const ok = pal.filter((w) => re(w).test(h.chave)).length;
      if (ok === pal.length) pts = 30 + ok; else if (pal.length >= 3 && ok >= pal.length - 1) pts = 10 + ok;
      else if (pal.length <= 2 && pal.every((w) => w.length >= 4 && re(w).test(h.pessoas))) pts = 30; // o nome aparece no trecho (ex.: Eliseu em Naamã)
    }
    if (pts) out.push({ ...h, pts });
  }
  const melhor = Math.max(0, ...out.map((x) => x.pts));
  return out.filter((x) => x.pts >= Math.min(30, melhor)).sort((a, b) => a.b - b.b || a.c - b.c || a.v - b.v).slice(0, 24);
}
function refDaBusca(q) {
  const t = q.trim().replace(/\b(livro de|livro do|livro da|o livro|cap[íi]tulo|cap\.?|vers[íi]culos?|versos?|vers\.?|do|da|de)\b\s*/gi, (m, w, off) => (off === 0 && /^(livro|o livro)/i.test(w) ? '' : ' ')).replace(/\s+/g, ' ').replace(/^(\d)\s*([a-zà-ÿ])/i, '$1 $2').replace(/(\d+)\s+(\d+)(?:\s*[-–a]\s*(\d+))?\s*$/, (m, c, v, v2) => `${c}:${v}${v2 ? `-${v2}` : ''}`);
  if (!/\d/.test(t) || t.split(/\s+/).length > 4) return null;
  const r = acharRefs(t)[0]; return r || null;
}
function telaBusca(m) {
  const inp = el('input', { type: 'search', placeholder: 'Palavra, história, referência ou pergunta…', maxlength: 120, autocomplete: 'off', enterkeyhint: 'search', 'aria-label': 'O que procurar na Bíblia' });
  inp.value = ultimaBusca;
  const res = el('div', { class: 'res-procura' }), opcoes = el('div', { class: 'procura-opcoes' });
  const portugues = Object.keys(VERSOES).filter((v) => !['GRC', 'HEB'].includes(v));
  const desenharOpcoes = () => {
    const chip = (ativo, txt, fn) => el('button', { class: 'chip-mus' + (ativo ? ' ativa' : ''), 'aria-pressed': String(ativo), onclick: () => { fn(); desenharOpcoes(); if (inp.value.trim()) ir(); } }, txt);
    const sel = (rotulo, valor, itens, fn) => { const x = el('select', { 'aria-label': rotulo }, ...itens.map(([v, t]) => el('option', { value: String(v), selected: String(valor) === String(v) }, t))); x.addEventListener('change', () => { fn(x.value); desenharOpcoes(); if (inp.value.trim()) ir(); }); return x; };
    const ativos = [buscaOpc.parte !== 'tudo' || buscaOpc.livro, buscaOpc.onde !== 'atual', buscaOpc.tipo !== 'tudo', buscaOpc.leitura !== 'todos'].filter(Boolean).length;
    const resumo = [buscaOpc.livro ? livro(buscaOpc.livro).nome : PARTES_BUSCA[buscaOpc.parte][0], buscaOpc.onde === 'atual' ? VERSOES[E.config.versao].nome : buscaOpc.onde === 'todas' ? 'todas as versões' : VERSOES[buscaOpc.onde].nome].join(' · ');
    opcoes.replaceChildren(
      el('button', { class: 'filtros-bt' + (ativos ? ' com' : ''), 'aria-expanded': String(buscaOpc.abertos), onclick: () => { buscaOpc.abertos = !buscaOpc.abertos; desenharOpcoes(); } },
        el('span', { texto: `⚙️ Filtros${ativos ? ` (${ativos})` : ''}` }), el('small', { texto: resumo }), el('span', { texto: buscaOpc.abertos ? '▴' : '▾' })),
      buscaOpc.abertos ? el('div', { class: 'filtros-corpo' },
        el('span', { class: 'filtro-rot', texto: 'Onde na Bíblia' }),
        el('div', { class: 'chips-mus' }, ...['tudo', 'at', 'nt'].map((k) => chip(buscaOpc.parte === k && !buscaOpc.livro, PARTES_BUSCA[k][0], () => { buscaOpc.parte = k; buscaOpc.livro = 0; }))),
        el('div', { class: 'linha' }, sel('Parte da Bíblia', buscaOpc.livro ? 'tudo' : buscaOpc.parte, Object.entries(PARTES_BUSCA).map(([k, v]) => [k, v[0]]), (v) => { buscaOpc.parte = v; buscaOpc.livro = 0; }),
          sel('Só um livro', buscaOpc.livro, [[0, 'Todos os livros'], ...LIVROS.map((l) => [l.id, l.nome])], (v) => { buscaOpc.livro = +v; })),
        el('span', { class: 'filtro-rot', texto: 'Qual Bíblia' }),
        el('div', { class: 'chips-mus' }, chip(buscaOpc.onde === 'atual', `Só a aberta (${VERSOES[E.config.versao].nome})`, () => (buscaOpc.onde = 'atual')), chip(buscaOpc.onde === 'todas', 'Todas as versões', () => (buscaOpc.onde = 'todas')),
          sel('Outra versão', ['atual', 'todas'].includes(buscaOpc.onde) ? '' : buscaOpc.onde, [['', 'Outra versão…'], ...portugues.map((v) => [v, VERSOES[v].nome])], (v) => { if (v) buscaOpc.onde = v; })),
        el('span', { class: 'filtro-rot', texto: 'Mostrar' }),
        el('div', { class: 'chips-mus' }, chip(buscaOpc.tipo === 'tudo', 'Tudo', () => (buscaOpc.tipo = 'tudo')), chip(buscaOpc.tipo === 'historias', 'Só histórias', () => (buscaOpc.tipo = 'historias')), chip(buscaOpc.tipo === 'versos', 'Só versículos', () => (buscaOpc.tipo = 'versos'))),
        el('span', { class: 'filtro-rot', texto: 'Minha leitura' }),
        el('div', { class: 'chips-mus' }, chip(buscaOpc.leitura === 'todos', 'Todos', () => (buscaOpc.leitura = 'todos')), chip(buscaOpc.leitura === 'lidos', 'Capítulos que já li', () => (buscaOpc.leitura = 'lidos')), chip(buscaOpc.leitura === 'naolidos', 'Ainda não li', () => (buscaOpc.leitura = 'naolidos'))),
        ativos ? el('button', { class: 'btn fantasma pequeno', onclick: () => { Object.assign(buscaOpc, { onde: 'atual', parte: 'tudo', livro: 0, tipo: 'tudo', leitura: 'todos' }); desenharOpcoes(); if (inp.value.trim()) ir(); } }, 'Limpar filtros') : null) : null);
  };
  let geracao = 0;
  const ir = async () => {
    const q = inp.value.trim(); ultimaBusca = q; const g = ++geracao;
    if (q.length < 2) { mostrarInicio(); return; }
    guardarBuscaRecente(q);
    res.replaceChildren(el('p', { class: 'suave', texto: 'Procurando…' }));
    await carregarHistorias(); if (g !== geracao) return;
    const blocos = [];
    // 1) referência direta (ex.: jo 3 16, sl 23)
    const r = refDaBusca(q);
    if (r) {
      const v = r.v || 1, v2 = r.v ? r.v2 : Math.min(3, livro(r.b).caps[r.c - 1]);
      const t = await trecho(E.config.versao, r.b, r.c, v, r.c, v2);
      blocos.push(el('h3', { class: 'proc-tit', texto: '📍 Ir direto' }), el('button', { class: 'res-busca destaque', onclick: () => abrir(r.b, r.c, r.v || undefined) },
        el('b', { texto: nomeRef(r.b, r.c, r.v || 0, r.v ? r.v2 : 0) }), el('div', { class: 't', texto: t.map((x) => `${x.v} ${x.t}`).join(' ').slice(0, 220) + (r.v ? '' : '…') })));
    }
    // 2) histórias
    const { frases, pal } = tokensBusca(q);
    const hs = buscaOpc.tipo === 'versos' ? [] : acharHistorias(q, pal).filter((h) => livroNaBusca(h.b) && leituraNaBusca(h.b, h.c));
    if (hs.length) {
      blocos.push(el('h3', { class: 'proc-tit', texto: `📚 Histórias e passagens (${hs.length})` }));
      for (const h of hs) blocos.push(el('button', { class: 'res-historia', onclick: () => abrir(h.b, h.c, h.v || undefined) },
        el('span', { class: 'hist-nome', texto: h.n }), el('span', { class: 'hist-ref', texto: `${nomeRef(h.b, h.c, h.v, h.c === h.c2 ? h.v2 : 0)}${h.c2 !== h.c ? ` a ${h.c2}${h.v2 ? `:${h.v2}` : ''}` : ''} · ${h.g}` })));
    }
    // 3) versículos com as palavras, na ordem da Bíblia
    if ((pal.length || frases.length) && buscaOpc.tipo !== 'historias') {
      let { testes, extras, todas } = testesPalavras(pal, true);
      let frasesUsadas = frases, avisoFrase = false;
      const versoes = buscaOpc.onde === 'todas' ? [E.config.versao, ...portugues.filter((v) => v !== E.config.versao)] : [buscaOpc.onde === 'atual' ? E.config.versao : buscaOpc.onde];
      const procurar = async () => {
      achados = new Map(); // "b.c.v" -> { b, c, v, t, ver }
      for (const l of LIVROS) {
        if (!livroNaBusca(l.id)) continue;
        for (const ver of versoes) {
          const d = await json(`data/v/${ver}/${l.id}.json`); if (!d || g !== geracao) { if (g !== geracao) return false; continue; }
          d.forEach((cap, ci) => cap.forEach((t, vi) => {
            const k = `${l.id}.${ci + 1}.${vi + 1}`; if (achados.has(k) || !leituraNaBusca(l.id, ci + 1)) return;
            const n = normal(t);
            if (frasesUsadas.every((f) => n.includes(f)) && testes.every((re) => re.test(n))) achados.set(k, { b: l.id, c: ci + 1, v: vi + 1, t, ver });
          }));
        }
      }
        return true;
      };
      let achados;
      if (!(await procurar())) return;
      if (!achados.size && frases.length) { // a frase exata não existe nesta versão: procura as palavras dela, em qualquer ordem
        const p2 = [...new Set([...pal, ...frases.flatMap((f) => f.split(/[^a-z0-9-]+/)).filter((w) => w.length >= 2 && !PALAVRAS_VAZIAS.has(w))])];
        ({ testes, extras, todas } = testesPalavras(p2, true)); frasesUsadas = []; avisoFrase = true;
        if (!(await procurar())) return;
      }
      const lista = [...achados.values()].sort((a, b) => a.b - b.b || a.c - b.c || a.v - b.v);
      const porLivro = new Map(); for (const a of lista) porLivro.set(a.b, (porLivro.get(a.b) || 0) + 1);
      const destaque = new RegExp(`(?<![a-z0-9])(${[...frasesUsadas, ...todas].sort((x, y) => y.length - x.length).map(escRe).join('|')})(?![a-z0-9])`, 'g');
      blocos.push(el('h3', { class: 'proc-tit', texto: `📜 Versículos (${lista.length})${lista.length ? ` · da primeira vez em ${nomeRef(lista[0].b, lista[0].c, lista[0].v)} até o fim` : ''}` }));
      if (avisoFrase && lista.length) blocos.push(el('p', { class: 'suave pequeno', texto: 'A frase exata não aparece nesta versão; mostrando os versículos com todas essas palavras.' }));
      if (extras.length && lista.length) blocos.push(el('p', { class: 'suave pequeno', texto: `Também procurei: ${extras.join(', ')} (palavras usadas em algumas versões).` }));
      if (porLivro.size > 1) blocos.push(el('div', { class: 'proc-livros' }, ...[...porLivro].map(([b, n]) => el('button', { onclick: () => { document.getElementById(`pl-${b}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, `${livro(b).nome} ${n}`))));
      if (!lista.length) blocos.push(el('p', { class: 'suave', texto: 'Nenhum versículo com essas palavras. Tente menos palavras ou outra forma da palavra.' }));
      const lim = buscaOpc.verTodos ? lista.length : 80;
      let livroAtual = 0;
      for (const a of lista.slice(0, lim)) {
        if (a.b !== livroAtual) { livroAtual = a.b; blocos.push(el('div', { class: 'proc-livro', id: `pl-${a.b}`, texto: `${livro(a.b).nome} · ${porLivro.get(a.b)}` })); }
        const t = el('div', { class: 't' }), n = normal(a.t);
        // marca as palavras achadas (posições do texto normalizado batem com o original)
        let i = 0; destaque.lastIndex = 0; let mm;
        while ((mm = destaque.exec(n))) { t.append(a.t.slice(i, mm.index), el('mark', { texto: a.t.slice(mm.index, mm.index + mm[0].length) })); i = mm.index + mm[0].length; if (!mm[0].length) destaque.lastIndex++; }
        t.append(a.t.slice(i));
        blocos.push(el('button', { class: 'res-busca', onclick: () => abrir(a.b, a.c, a.v) }, el('b', { texto: `${nomeRef(a.b, a.c, a.v)}${a.ver !== E.config.versao ? ` · ${VERSOES[a.ver].nome}` : ''}` }), t));
      }
      if (lista.length > lim) blocos.push(el('button', { class: 'btn fantasma largo', onclick: () => { buscaOpc.verTodos = true; ir(); } }, `Mostrar todos os ${lista.length}`));
    }
    // 3b) é o nome de alguém? abrir a história dele em ordem
    if (ehNomeBiblico(q)) blocos.unshift(el('button', { class: 'lj-item', onclick: () => { const t = q.trim(); carregarPersonagens().then(({ pessoas }) => { const p = pessoas.find((x) => normal(x.n).split(/[ ,]+/).includes(normal(t)) || normal(x.b) === normal(t)); abrirHistoria(p ? { id: p.id } : { termo: t }); }); } }, el('b', { texto: `📜 Ver a história de "${q.trim()}" em ordem` }), el('small', { class: 'suave', texto: 'Todos os textos sobre este nome, na ordem dos acontecimentos' })));
    if (g === geracao) { res.replaceChildren(...blocos); buscaOpc.verTodos = false; }
  };
  const mostrarInicio = () => {
    const rec = E.config.buscasRecentes || [];
    const exemplos = ['Eliseu', 'sábado', 'Davi e Golias', 'filho pródigo', 'jo 3 16', 'o homem que subiu na árvore', '"o Senhor é o meu pastor"', 'Daniel 2'];
    res.replaceChildren(
      rec.length ? el('h3', { class: 'proc-tit', texto: '🕘 Últimas buscas' }) : null,
      rec.length ? el('div', { class: 'chips-mus' }, ...rec.map((x) => el('button', { class: 'chip-mus', onclick: () => { inp.value = x; ir(); } }, x)),
        el('button', { class: 'chip-mus', onclick: () => confirmarApagar({ titulo: 'Limpar as buscas recentes?', botao: 'Limpar', acao: () => { E.config.buscasRecentes = []; salvar(); }, depois: () => mostrarInicio() }) }, '✕ Limpar')) : null,
      el('h3', { class: 'proc-tit', texto: '💡 Experimente' }),
      el('div', { class: 'chips-mus' }, ...exemplos.map((x) => el('button', { class: 'chip-mus', onclick: () => { inp.value = x; ir(); } }, x))),
      el('p', { class: 'suave pequeno', texto: 'Funciona sem internet: entende referências (jo 3 16), nomes de histórias, palavras em qualquer ordem e frases entre aspas. Os resultados vêm na ordem da Bíblia, de Gênesis a Apocalipse.' }));
  };
  let atraso = null;
  inp.addEventListener('input', () => { clearTimeout(atraso); if (!inp.value.trim()) atraso = setTimeout(mostrarInicio, 300); });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(atraso); inp.blur(); ir(); } });
  const mic = el('button', { class: 'btn fantasma mic-busca', 'aria-label': 'Falar o que procurar', onclick: () => ouvirPergunta(inp, mic) }, '🎤');
  desenharOpcoes();
  add(m, el('div', { class: 'procura-topo' }, el('h2', { texto: '🔍 Procurar na Bíblia' }),
    el('div', { class: 'linha procura-caixa' }, inp, mic, el('button', { class: 'btn', onclick: () => { clearTimeout(atraso); ir(); } }, 'Procurar')), opcoes), res);
  setTimeout(() => inp.focus(), 50);
  if (ultimaBusca) ir(); else mostrarInicio();
}
function guardarBuscaRecente(q) {
  clearTimeout(guardarBuscaRecente.t);
  guardarBuscaRecente.t = setTimeout(() => { const r = (E.config.buscasRecentes || []).filter((x) => normal(x) !== normal(q)); E.config.buscasRecentes = [q.slice(0, 80), ...r].slice(0, 10); salvar(); }, 1500);
}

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
    E.marcacoes.length ? el('p', { class: 'suave', texto: '⚡ = marcação ativa: com ela ligada, ao segurar um verso aparece "⚡ Pôr em…" para guardar direto nela (bom durante o culto).' }) : null);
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
  add(m, abasDoGrupo('anotacoes'), el('span'));
  const lista = [...E.marcacoes].sort((a, b) => b.criado - a.criado);
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '🖍️' }), el('div', {}, el('h2', { texto: 'Marcações com título' }),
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
        E.config.recursos.sermoes ? el('button', { class: 'btn pequeno fantasma', onclick: () => usarMarcacaoNoSermao(mc) }, '📝 Usar no sermão') : null,
        el('button', { class: 'btn pequeno fantasma perigo', 'aria-label': 'Apagar marcação', onclick: () => confirmarApagar({ titulo: 'Apagar marcação?', texto: `"${mc.titulo}" e os ${mc.itens.length} texto(s) marcados nela serão apagados do app. Os sermões que usaram esta marcação continuam salvos. Não dá para desfazer.`, nome: mc.titulo,
          acao: () => { E.marcacoes = E.marcacoes.filter((x) => x !== mc); if (E.ativa === mc.id) E.ativa = null; salvar(); aviso('Marcação apagada'); }, depois: () => voltar() }) }, '🗑'))),
    edicao);
  if (!textos.length) add(m, el('div', { class: 'vazio' }, el('p', { texto: 'Nenhum texto ainda.' }), el('p', { class: 'suave', texto: 'Deixe esta marcação ⚡ ativa, vá na leitura, toque nos versículos e em Marcar.' })));
  textos.forEach((x, i) => {
    const corpo = el('p', { class: 'fav-texto' });
    for (const y of x.t) { if (x.vs.length > 1) corpo.append(el('sup', { texto: y.v })); corpo.append(y.t, ' '); }
    add(m, el('div', { class: 'cartao texto-marcado', style: `--mc:${mc.cor}` },
      el('div', { class: 'entre' }, el('span', { class: 'ordem', texto: i + 1 }), el('button', { class: 'fav-ref', onclick: () => abrir(x.b, x.c, x.vs[0]) }, x.nome),
        el('span', { class: 'suave pequeno', texto: dataHora(x.it.d) }), el('button', { class: 'lixo', 'aria-label': 'Tirar desta marcação', onclick: () => confirmarApagar({ titulo: `Tirar ${x.nome} desta marcação?`, botao: 'Tirar', acao: () => desmarcarDe(mc, x.it.r), depois: () => render(window.scrollY) }) }, '✕')),
      corpo));
  });
}

// ---------- CONFIRMAR ANTES DE APAGAR (digitando o nome) ----------
// Tudo que apaga algo no app passa por aqui: só apaga depois de digitar o nome (ou a palavra APAGAR).
function palavraConfirmacao(nome) {
  const n = String(nome || '').replace(/\s+/g, ' ').trim();
  if (!n) return 'APAGAR';
  return n.length <= 30 ? n : n.split(' ').slice(0, 3).join(' ').slice(0, 30);
}
function confirmarApagar({ titulo, texto, nome, botao = 'Apagar', acao, depois }) {
  const alvo = palavraConfirmacao(nome);
  const igual = (a) => normal(a).replace(/\s+/g, ' ').trim() === normal(alvo).replace(/\s+/g, ' ').trim();
  const inp = el('input', { class: 'confirma-inp', placeholder: `Digite aqui: ${alvo}`, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: 60 });
  const btn = el('button', { class: 'btn perigo-cheio', disabled: true, onclick: () => { if (!igual(inp.value)) return; fecharPainel(); acao(); if (depois) setTimeout(depois, 80); } }, botao);
  inp.addEventListener('input', () => { btn.disabled = !igual(inp.value); });
  abrirPainel(() => $('#painel').replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: titulo }),
    texto ? el('p', { texto }) : null,
    el('p', { class: 'suave', texto: nome ? 'Para não apagar por engano, digite o nome abaixo:' : 'Para não apagar por engano, digite a palavra abaixo:' }),
    el('div', { class: 'palavra-apagar', texto: alvo }), inp,
    el('div', { class: 'linha', style: 'margin-top:12px' }, btn, el('button', { class: 'btn fantasma', onclick: () => fecharPainel() }, 'Cancelar'))));
}

// ---------- MEUS SERMÕES (notas de sermão: os que ouvi e os que preparo) ----------
let navSermao = null, sermaoDeitado = false;
const Orientacao = registerPlugin('ScreenOrientation');
const Arquivos = registerPlugin('Filesystem');
const RE_DATA = /^\d{4}-\d{2}-\d{2}$/, RE_HORA = /^\d{2}:\d{2}$/;
const hojeISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const agoraHora = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const dataDoSermao = (s) => new Date(`${s.data}T${s.hora || '00:00'}:00`);
const nomeData = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
const sermoesOrdem = () => [...E.sermoes].sort((a, b) => dataDoSermao(b) - dataDoSermao(a) || b.criado - a.criado);
function novoSermao(extra = {}) {
  const agora = new Date();
  const s = { id: `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, titulo: '', data: hojeISO(agora), hora: agoraHora(agora), quem: '', lugar: '', tipo: 'ouvido', texto: '', refs: [], marcas: [], criado: Date.now(), mudado: Date.now(), ...extra };
  E.sermoes.push(s); salvar(); return s;
}
function addRefSermao(s, k) { if (!RE_SEL.test(k) || s.refs.includes(k)) return false; s.refs.push(k); s.refs = s.refs.slice(0, 400); s.mudado = Date.now(); return true; }
function refParaChave(r) { const v2 = r.v2 || r.v; return r.v ? chaveSel(r.b, r.c, Array.from({ length: Math.min(60, v2 - r.v + 1) }, (_, i) => r.v + i)) : chaveSel(r.b, r.c, [1]); }
function puxarMarcacao(s, mc) {
  let n = 0; for (const it of mc.itens) if (addRefSermao(s, it.r)) n++;
  if (!s.marcas.includes(mc.id)) s.marcas.push(mc.id);
  if (mc.desc && !s.texto.includes(mc.desc)) s.texto = `${s.texto}${s.texto.trim() ? '\n\n' : ''}— Da marcação "${mc.titulo}": ${mc.desc}`.slice(0, 50000);
  s.mudado = Date.now(); return n;
}
function irSermao(id) { if (aba === 'sermoes' && navSermao === id) return; empilhar(); navSermao = id; aba = 'sermoes'; irAba('sermoes', { semPilha: true }); }
function abrirSermoes() { navSermao = null; irAba('sermoes'); }
function sermoesLigados(s) {
  const caps = new Set(s.refs.map((k) => { const x = lerSel(k); return `${x.b}.${x.c}`; }));
  return E.sermoes.filter((o) => o !== s && o.refs.some((k) => { const x = lerSel(k); return caps.has(`${x.b}.${x.c}`); }))
    .map((o) => ({ o, n: o.refs.filter((k) => { const x = lerSel(k); return caps.has(`${x.b}.${x.c}`); }).length })).sort((a, b) => b.n - a.n).slice(0, 6);
}
function quandoFoi(iso) {
  const d = Math.round((new Date(`${hojeISO()}T12:00:00`) - new Date(`${iso}T12:00:00`)) / 864e5);
  if (d === 0) return 'hoje'; if (d === 1) return 'ontem'; if (d === 2) return 'anteontem';
  const dia = new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long' });
  if (d < 7) return `${/sábado|domingo/.test(dia) ? 'no' : 'na'} ${dia}`;
  if (d < 14) return `${/sábado|domingo/.test(dia) ? 'no' : 'na'} ${dia} passad${/sábado|domingo/.test(dia) ? 'o' : 'a'}`;
  return `há ${Math.round(d / 7)} semanas`;
}
async function telaSermoes(m) {
  if (navSermao) return telaSermaoAberto(m);
  soltarOrientacao();
  add(m, abasDoGrupo('anotacoes'));
  const busca = el('input', { type: 'search', placeholder: '🔎 Procurar nos meus sermões', maxlength: 80 });
  let filtro = 'todos';
  const lista = el('div');
  const desenhar = () => {
    const q = normal(busca.value.trim());
    const itens = sermoesOrdem().filter((s) => (filtro === 'todos' || s.tipo === filtro) && (!q || normal(`${s.titulo} ${s.quem} ${s.lugar} ${s.texto}`).includes(q)));
    lista.replaceChildren();
    if (!itens.length) { lista.append(el('div', { class: 'vazio grande' }, el('div', { class: 'vazio-icone', texto: '📝' }), el('p', { texto: E.sermoes.length ? 'Nada encontrado.' : 'Escreva aqui os sermões que você ouve na igreja e os que você prepara. Tudo fica salvo no celular.' }))); return; }
    let mesAnt = '';
    for (const s of itens) {
      const d = dataDoSermao(s), mes = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
      if (mes !== mesAnt) { lista.append(el('div', { class: 'mes', texto: mes })); mesAnt = mes; }
      lista.append(el('button', { class: 'cartao marca-card sermao-card', onclick: () => irSermao(s.id) },
        el('div', { class: 'marca-data' }, el('b', { texto: d.getDate() }), el('span', { texto: d.toLocaleDateString('pt-BR', { weekday: 'short' }) })),
        el('div', { class: 'marca-info' },
          el('div', { class: 'entre' }, el('h3', { texto: s.titulo || 'Sem título' }), el('span', { class: 'selo', texto: s.tipo === 'meu' ? '✍️ preparo' : '⛪ ouvi' })),
          s.quem || s.lugar ? el('p', { class: 'suave marca-desc', texto: [s.quem, s.lugar].filter(Boolean).join(' · ') }) : null,
          s.texto ? el('p', { class: 'marca-trecho', texto: s.texto.slice(0, 120) + (s.texto.length > 120 ? '…' : '') }) : null,
          el('div', { class: 'marca-rodape' }, el('span', { texto: `📖 ${s.refs.length} verso(s)` }), el('span', { texto: `🕐 ${s.hora || '--:--'} · ${quandoFoi(s.data)}` })))));
    }
  };
  busca.addEventListener('input', desenhar);
  const filtros = el('div', { class: 'seg' }, ...[['todos', 'Todos'], ['ouvido', '⛪ Que ouvi'], ['meu', '✍️ Que preparo']].map(([k, nome]) => el('button', { class: filtro === k ? 'ativa' : '', onclick: (ev) => { filtro = k; filtros.querySelectorAll('button').forEach((b) => b.classList.toggle('ativa', b === ev.currentTarget)); desenhar(); } }, nome)));
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '📝' }), el('div', {}, el('h2', { texto: 'Sermões (antigos)' }),
      el('div', { class: 'suave', texto: E.sermoes.length ? `${E.sermoes.length} sermão(ões) salvos · do mais novo para o mais antigo` : 'Os que você ouviu e os que você prepara' }))),
    Object.keys(E.notas).length || E.marcacoes.length ? el('div', { class: 'linha', style: 'margin-top:8px' },
      Object.keys(E.notas).length ? el('button', { class: 'btn fantasma', style: 'flex:1', onclick: () => escolherNotas(null) }, '✍️ Das anotações') : null,
      E.marcacoes.length ? el('button', { class: 'btn fantasma', style: 'flex:1', onclick: () => escolherMarcacoes(null) }, '🖍️ Das marcações') : null) : null,
    el('div', { style: 'height:10px' }), busca, filtros, lista);
  desenhar();
}
function escolherMarcacoes(s, aoFim) {
  // várias marcações (de vários sermões e igrejas) entram num sermão
  const marcadas = new Set();
  abrirPainel(() => $('#painel').replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: '🖍️ Puxar das marcações' }),
    el('p', { class: 'suave', texto: 'Escolha uma ou várias. Os versículos e a descrição de cada uma entram no sermão.' }),
    ...[...E.marcacoes].sort((a, b) => b.criado - a.criado).map((mc) => {
      const cx = el('input', { type: 'checkbox', onchange: () => (cx.checked ? marcadas.add(mc.id) : marcadas.delete(mc.id)) });
      if (s?.marcas.includes(mc.id)) cx.title = 'Já puxada antes';
      return el('label', { class: 'marca-opcao escolha', style: `--mc:${mc.cor}` }, cx, el('i', { class: 'marca-cor' }),
        el('span', {}, el('b', { texto: mc.titulo }), el('small', { texto: `${mc.itens.length} texto(s) · ${dataHora(mc.criado)}${s?.marcas.includes(mc.id) ? ' · já está neste sermão' : ''}` })));
    }),
    el('div', { class: 'linha', style: 'margin-top:12px' },
      el('button', { class: 'btn', onclick: () => {
        if (!marcadas.size) return aviso('Escolha pelo menos uma marcação');
        const mcs = E.marcacoes.filter((x) => marcadas.has(x.id));
        let alvo = s;
        if (!alvo) { const p = mcs[0]; const d = new Date(p.criado); alvo = novoSermao({ titulo: mcs.length === 1 ? p.titulo : '', data: hojeISO(d), hora: agoraHora(d) }); }
        let n = 0; for (const mc of mcs) n += puxarMarcacao(alvo, mc);
        salvar(); fecharPainel(); aviso(`✓ ${n} versículo(s) entraram no sermão`);
        if (aoFim) aoFim(); else irSermao(alvo.id);
      } }, 'Puxar'),
      el('button', { class: 'btn fantasma', onclick: () => fecharPainel() }, 'Cancelar'))));
}
// ---------- ANOTAÇÕES: o que eu entendi de cada verso (ou de vários), que pode virar sermão ----------
const ordemK = (k) => { const r = refsNota(k)[0]; if (!r) return 0; const x = lerSel(r); return x.b * 1e6 + x.c * 1e3 + (x.vs[0] || 0); };
function salvarNota(k, t, titulo, sub, noVerso, refs) {
  t = String(t || '').trim();
  if (t) { E.notas[k] = t.slice(0, 20000); const i = E.notasInfo[k] || { d: Date.now() }; E.notasInfo[k] = { t: String(titulo ?? i.t ?? '').trim().slice(0, 80), s: String(sub ?? i.s ?? '').trim().slice(0, 160), solta: RE_NOTA.test(k) || (noVerso === undefined ? i.solta === true : !noVerso), refs: refs || i.refs || [], d: i.d || Date.now(), m: Date.now() }; }
  else { delete E.notas[k]; delete E.notasInfo[k]; }
  salvar();
}
const refsDaNota = (t) => acharRefs(String(t || '')).filter((r) => r.v).map((r) => chaveSel(r.b, r.c, Array.from({ length: Math.min(60, r.v2 - r.v + 1) }, (_, i) => r.v + i)));
const comoDocumento = (k) => { const i = E.notasInfo[k] || {}, d = new Date(i.m || Date.now()); return { titulo: i.t || `Anotação - ${nomeNota(k)}`, data: hojeISO(d), hora: agoraHora(d), quem: '', lugar: '', texto: `${i.s ? `${i.s}\n\n` : ''}${E.notas[k] || ''}`, refs: RE_NOTA.test(k) ? [] : [k] }; };
function exportarNota(k) { abrirCompartilhar(comoDocumento(k)); }
const quandoNota = (t) => { const d = new Date(t); return `${d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })} às ${agoraHora(d)}`; };
// o 📝 no versículo: tocar abre a anotação logo embaixo do verso (tocar de novo fecha)
function lapisNota(k) {
  const e = el('span', { class: 'marca lapis-nota', role: 'button', 'aria-label': 'Ver a minha anotação', texto: '📝' });
  let ok = false;
  const alternar = () => {
    const vers = e.closest('.vers'), prox = vers?.nextElementSibling;
    if (prox?.classList.contains('nota-inline')) { prox.remove(); return; }
    const info = E.notasInfo[k] || {};
    const caixa = el('span', { class: 'nota-inline' },
      info.t ? el('b', { class: 'nota-tit', texto: info.t }) : null,
      info.s ? el('i', { class: 'nota-sub', texto: info.s }) : null,
      el('span', { class: 'nota-texto', texto: E.notas[k] || '' }),
      el('span', { class: 'nota-rodape' }, el('small', { class: 'suave', texto: info.m ? `📅 ${quandoNota(info.m)}` : '' }),
        el('button', { class: 'btn pequeno fantasma', onclick: (ev) => { ev.stopPropagation(); const x = lerSel(k); abrirAnotar(x.b, x.c, x.vs); } }, '✏️ Editar')));
    vers.after(caixa);
  };
  e.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); ok = true; });
  e.addEventListener('pointerup', (ev) => { ev.stopPropagation(); if (ok) { ok = false; alternar(); } });
  e.addEventListener('click', (ev) => { ev.stopPropagation(); ev.preventDefault(); if (ev.detail === 0) alternar(); });
  return e;
}
// ✍️ o bloco grande (quase a tela toda): título e subtítulo opcionais, o texto, e # para achar versos por palavra-chave.
// Só salva no 💾 Salvar (com dia e hora). O ✕ sai sem salvar.
const rascunhos = new Map();
function abrirAnotar(b, c, vs, depois, pronto) {
  const k = pronto?.chave || chaveSel(b, c, vs), geral = RE_NOTA.test(k), info = E.notasInfo[k] || {}, rasc = pronto?.texto ? null : rascunhos.get(k);
  const refsG = pronto?.refs || info.refs || [];
  if (geral) { const r0 = refsG[0] ? lerSel(refsG[0]) : { b: 1, c: 1, vs: [1] }; b = r0.b; c = r0.c; vs = r0.vs; }
  const tit = el('input', { type: 'text', class: 'nota-titulo-in', maxlength: 80, placeholder: 'Título (opcional)' }); tit.value = info.t || '';
  const sub = el('input', { type: 'text', class: 'nota-sub-in', maxlength: 160, placeholder: 'Subtítulo ou descrição (opcional)' }); sub.value = info.s || '';
  const noVerso = el('input', { type: 'checkbox' }); noVerso.checked = pronto ? pronto.noVerso !== false : !info.solta;
  const opNoVerso = el('label', { class: 'nota-noverso' }, noVerso, el('span', {}, el('b', { texto: `📌 Nota do versículo ${nomeSel(b, c, vs)}` }), el('small', { class: 'suave', texto: 'Fica ligada ao verso: aparece um 📝 nele, e tocando você vê o que entendeu. Desmarque para um sermão ou anotação geral.' })));
  const ta = el('textarea', { class: 'nota-bloco', maxlength: 20000, placeholder: 'Escreva aqui…\n\nPara pôr versículos, escreva # e a palavra-chave (ex.: #fé, #graça, #perdão).' }); ta.value = E.notas[k] || '';
  const original = pronto?.texto ? '' : `${tit.value}\u0001${sub.value}\u0001${ta.value}\u0001${noVerso.checked}`;
  if (rasc) { tit.value = rasc.t; sub.value = rasc.s; ta.value = rasc.x; }
  if (pronto?.texto) { tit.value = pronto.titulo || tit.value; ta.value = pronto.texto; }
  const mudou = () => `${tit.value}\u0001${sub.value}\u0001${ta.value}\u0001${noVerso.checked}` !== original;
  const estado = el('small', { class: 'suave nota-estado', texto: rasc ? '✏️ Rascunho não salvo recuperado' : info.m ? `Salva ${quandoNota(info.m)}` : 'Ainda não salva' });
  const guardarRasc = () => { if (mudou()) rascunhos.set(k, { t: tit.value, s: sub.value, x: ta.value }); else rascunhos.delete(k); };
  const caixaBusca = el('div', { class: 'arroba', hidden: '' });
  let tBusca = 0, xToque = 0, mostrando = 10, ultimoTema = '', achadosTema = [];
  const marcados = new Map();
  const tokenTema = () => { const pos = ta.selectionStart ?? ta.value.length, antes = ta.value.slice(0, pos), m = antes.match(/#([^#\n]{0,40})$/); return m ? { q: m[1], ini: pos - m[0].length, fim: pos } : null; };
  const esconder = () => { caixaBusca.hidden = true; caixaBusca.replaceChildren(); marcados.clear(); };
  const topo = (txt) => el('div', { class: 'arroba-topo' }, el('small', { texto: txt }), el('button', { class: 'arroba-x', 'aria-label': 'Fechar a busca', onclick: esconder }, '✕'));
  // coloca os versos escolhidos DENTRO do texto, no lugar do #palavra
  const colocar = (tk) => {
    const linhas = [...marcados.entries()].map(([ref, t]) => `📖 ${ref} — ${t}`).join('\n');
    const v = ta.value, antes = v.slice(0, tk.ini).replace(/[ \t]+$/, ''), depoisTxt = v.slice(tk.fim);
    ta.value = `${antes}${antes && !antes.endsWith('\n') ? '\n' : ''}${linhas}\n${depoisTxt.replace(/^[ \t]+/, '')}`;
    const pos = (antes ? antes.length + (antes.endsWith('\n') ? 0 : 1) : 0) + linhas.length + 1;
    ta.focus(); try { ta.setSelectionRange(pos, pos); } catch { /* */ }
    aviso(`📖 ${marcados.size} verso(s) na anotação`); esconder();
  };
  const desenharTema = async (tk, tema) => {
    const lista = achadosTema.slice(0, mostrando);
    const ok = el('button', { class: 'btn largo arroba-ok', disabled: marcados.size ? null : '' }, marcados.size ? `✓ Colocar ${marcados.size} verso(s) no texto` : 'Toque nos versos que quer');
    const atual = () => { ok.disabled = !marcados.size; ok.textContent = marcados.size ? `✓ Colocar ${marcados.size} verso(s) no texto` : 'Toque nos versos que quer'; };
    const itens = await Promise.all(lista.map(async (x) => {
      const t = (await textoSel(E.config.versao, x.b, x.c, [x.v])).map((y) => y.t).join(' '), ref = nomeRef(x.b, x.c, x.v);
      const it = el('button', { class: `tema-item${marcados.has(ref) ? ' marcado' : ''}` }, el('span', { class: 'tema-check', texto: marcados.has(ref) ? '✓' : '' }), el('span', {}, el('b', { texto: ref }), el('span', { texto: ` ${t}` })));
      it.onclick = () => { if (marcados.has(ref)) marcados.delete(ref); else marcados.set(ref, t); it.classList.toggle('marcado', marcados.has(ref)); it.firstChild.textContent = marcados.has(ref) ? '✓' : ''; atual(); };
      return it;
    }));
    ok.onclick = () => { const tk2 = tokenTema(); if (tk2) colocar(tk2); };
    const mais = achadosTema.length > mostrando ? el('button', { class: 'btn fantasma largo', style: 'margin-top:6px', onclick: () => { mostrando += 10; desenharTema(tk, tema); } }, `Mostrar mais 10 (de ${achadosTema.length})`) : null;
    caixaBusca.replaceChildren(topo(`🔎 “${tema}”: ${achadosTema.length > 10 ? `${Math.min(mostrando, achadosTema.length)} de ${achadosTema.length} · escreva mais para afinar` : 'toque nos versos e confirme'}`), el('div', { class: 'tema-lista' }, ...itens), mais, ok);
  };
  const buscarTema = () => {
    const tk = tokenTema(); if (!tk) return esconder();
    caixaBusca.hidden = false;
    const tema = tk.q.trim();
    if (tema.length < 2) { caixaBusca.replaceChildren(topo('🔎 Escreva a palavra-chave depois do # (ex.: #fé)')); return; }
    clearTimeout(tBusca);
    tBusca = setTimeout(async () => {
      if (tema !== ultimoTema) { caixaBusca.replaceChildren(topo(`🔎 Procurando “${tema}”…`)); achadosTema = await sugerirPorTema(tema, 300); ultimoTema = tema; mostrando = 10; marcados.clear(); }
      const tk2 = tokenTema(); if (!tk2 || tk2.q.trim() !== tema || caixaBusca.hidden) return;
      if (!achadosTema.length) { caixaBusca.replaceChildren(topo(`Nada encontrado para “${tema}”. Tente outra palavra.`)); return; }
      desenharTema(tk2, tema);
    }, 450);
  };
  ta.addEventListener('input', () => { buscarTema(); guardarRasc(); });
  tit.addEventListener('input', guardarRasc); sub.addEventListener('input', guardarRasc);
  ta.addEventListener('click', () => { if (tokenTema()) buscarTema(); else esconder(); });
  const salvarAgora = () => {
    if (!ta.value.trim()) { ta.focus(); return aviso('Escreva alguma coisa para salvar'); }
    salvarNota(k, ta.value, tit.value, sub.value, !geral && noVerso.checked, geral ? refsG : undefined); rascunhos.delete(k);
    aviso(`💾 Salvo ${quandoNota(E.notasInfo[k].m)}${!geral && noVerso.checked ? ` · 📝 no ${nomeSel(b, c, vs)}` : ''}`);
    fecharPainel(); limparSelecao(); render(window.scrollY); depois?.(); pronto?.aoSalvar?.(k);
  };
  const sair = () => {
    if (mudou() && Date.now() - xToque > 3000) { xToque = Date.now(); return aviso('Não salvou. Toque no ✕ de novo para sair sem salvar.'); }
    rascunhos.delete(k); fecharPainel(); limparSelecao();
  };
  abrirPainel(() => {
    const pn = $('#painel'); pn.classList.add('painel-cheio');
    pn.replaceChildren(
      el('div', { class: 'nota-cab' },
        el('button', { class: 'lixo', 'aria-label': 'Sair sem salvar', onclick: sair }, '✕'),
        el('div', { class: 'nota-cab-meio' }, el('b', { texto: geral ? `📝 ${refsG.length} versículo(s)` : `✍️ ${nomeSel(b, c, vs)}` }), estado),
        el('button', { class: 'btn pequeno', onclick: salvarAgora }, '💾 Salvar')),
      geral ? null : opNoVerso,
      el('div', { class: 'nota-folha cheia' }, tit, sub, ta, caixaBusca),
      el('div', { class: 'linha nota-pe' },
        el('button', { class: 'btn fantasma', style: 'flex:1', onclick: () => { if (!ta.value.trim()) return aviso('Escreva alguma coisa primeiro'); salvarNota(k, ta.value, tit.value, sub.value, !geral && noVerso.checked, geral ? refsG : undefined); estado.textContent = `Salva ${quandoNota(E.notasInfo[k].m)}`; abrirCompartilhar(comoDocumento(k)); } }, '📤 Compartilhar'),
        E.notas[k] ? el('button', { class: 'btn fantasma perigo', onclick: () => confirmarApagar({ titulo: 'Apagar esta anotação?', texto: geral ? 'Os versículos continuam, só a sua anotação sai.' : `${nomeSel(b, c, vs)}: o versículo continua, só a sua anotação sai.`, acao: () => { salvarNota(k, ''); aviso('Anotação apagada'); fecharPainel(); render(window.scrollY); depois?.(); } }) }, '🗑') : null));
  });
  setTimeout(() => { ta.focus(); const pos = pronto?.texto ? ta.value.indexOf('\n') + 2 : ta.value.length; try { ta.setSelectionRange(pos, pos); ta.scrollTop = 0; } catch { /* */ } }, 250);
}
// ---------- LIGAR VERSOS: vá ligando (num sermão, no estudo da semana…); a barrinha fica até tocar em 💾 Salvar, mesmo fechando o app ----------
function ligadosDoDia() { return E.ligadosHoje.ks; }
function ligarDoDia(k) {
  const ks = ligadosDoDia(), i = ks.indexOf(k);
  if (i >= 0) { ks.splice(i, 1); aviso(`🔗 ${nomeK(k, true)} desligado`); }
  else { if (!ks.length) { E.ligadosHoje.dia = String(Date.now()); aviso('🔗 Ligar ativado: agora é só tocar nos versos, em qualquer livro'); } else aviso(`🔗 ${nomeK(k, true)} ligado`); ks.push(k); }
  salvar(); limparSelecao(); render(window.scrollY);
}
// com a função Ligar ativa, um toque no verso liga ou desliga (sem abrir menu)
function ligarPorToque(b, c, v) {
  const ks = ligadosDoDia(), k = chaveSel(b, c, [v]), dentro = ks.filter((x) => contem(x, b, c, v));
  const ve = document.getElementById(`v${v}`);
  if (dentro.length) { for (const x of dentro) ks.splice(ks.indexOf(x), 1); ve?.classList.remove('ligado'); ve?.querySelector('.lig-dia')?.remove(); }
  else { ks.push(k); if (ve) { ve.classList.add('ligado'); ve.append(el('span', { class: 'marca lig-dia', texto: '🔗' })); } }
  if (E.config.vibrar && navigator.vibrate) try { navigator.vibrate(10); } catch { /* */ }
  salvar(); atualizarBarraLigados();
  if (!ks.length) { aviso('🔗 Ligar desativado'); render(window.scrollY); }
}
let cancelarToque = 0;
function cancelarLigados() {
  if (Date.now() - cancelarToque > 3000) { cancelarToque = Date.now(); return aviso('Toque no ✕ de novo para cancelar e desligar todos os versos'); }
  E.ligadosHoje.ks = []; salvar(); aviso('🔗 Ligar cancelado'); render(window.scrollY);
}
// barrinha discreta em cima do menu de baixo, em todas as telas
function atualizarBarraLigados() {
  let bar = $('#barraLigados');
  if (!bar) { bar = el('div', { id: 'barraLigados', class: 'barra-ligados', role: 'status' }); document.body.append(bar); }
  const ks = ligadosDoDia(), selAberta = $('#barraSel')?.classList.contains('aberta');
  bar.hidden = !ks.length || selAberta || !$('#painel').hidden;
  if (bar.hidden) return;
  bar.replaceChildren(
    el('button', { class: 'arroba-x lig-cancelar', 'aria-label': 'Cancelar', onclick: cancelarLigados }, '✕'),
    el('button', { class: 'lig-info', onclick: verLigadosDoDia }, el('span', { class: 'lig-n', texto: ks.length }), el('span', {}, el('b', { texto: '🔗 Ligando: toque nos versos' }), el('small', { texto: ks.slice(-3).map((k) => nomeK(k, true)).join(' · ') }))),
    el('button', { class: 'btn pequeno lig-salvar', onclick: montarSermaoDoDia }, '💾 Salvar'));
}
function verLigadosDoDia() {
  const ks = ligadosDoDia();
  abrirPainel(() => $('#painel').replaceChildren(el('div', { class: 'alca' }),
    el('div', { class: 'entre' }, el('h2', { texto: `🔗 Versos ligados (${ks.length})` }), el('button', { class: 'lixo', 'aria-label': 'Fechar', onclick: () => fecharPainel() }, '✕')),
    el('p', { class: 'suave', texto: 'Continue ligando em qualquer livro. Eles ficam guardados até você tocar em 💾 Salvar.' }),
    ...ks.map((k, i) => { const x = lerSel(k); return el('div', { class: 'cartao-tema anima-cartao', style: `--i:${i}` }, el('span', { class: 'tema-ic', texto: String(i + 1) }),
      el('button', { class: 'tema-txt link-sem', onclick: () => { fecharPainel(); setTimeout(() => abrir(x.b, x.c, x.vs[0]), 60); } }, el('b', { texto: nomeK(k) })),
      el('button', { class: 'lixo', 'aria-label': 'Desligar', onclick: () => { ks.splice(ks.indexOf(k), 1); salvar(); fecharPainel(); render(window.scrollY); } }, '✕')); }),
    el('button', { class: 'btn largo', style: 'margin-top:10px', onclick: () => { fecharPainel(); setTimeout(montarSermaoDoDia, 80); } }, '💾 Salvar numa anotação'),
    el('button', { class: 'btn fantasma perigo largo', style: 'margin-top:6px', onclick: () => confirmarApagar({ titulo: 'Desligar todos os versos?', texto: 'Só tira da lista. Os versículos e as anotações continuam.', acao: () => { E.ligadosHoje.ks = []; salvar(); fecharPainel(); render(window.scrollY); } }) }, 'Desligar todos')));
}
// cria uma anotação geral (não presa a um verso) com os versos dentro do texto
const notasDoVerso = (k) => { const x = lerSel(k); return Object.keys(E.notas).filter((nk) => RE_SEL.test(nk) && !E.notasInfo[nk]?.solta && (() => { const y = lerSel(nk); return y.b === x.b && y.c === x.c && y.vs.some((v) => x.vs.includes(v)); })()); };
async function novaAnotacaoComVersos(refs, titulo, cabeca, aoSalvar, comNotas) {
  const linhas = [], usadas = new Set();
  for (const k of refs) {
    const x = lerSel(k); const t = await textoSel(E.config.versao, x.b, x.c, x.vs); linhas.push(`📖 ${nomeK(k)} — ${t.map((y) => (x.vs.length > 1 ? `${y.v} ${y.t}` : y.t)).join(' ')}`);
    if (comNotas) for (const nk of notasDoVerso(k)) if (!usadas.has(nk)) { usadas.add(nk); linhas.push(`   ✍️ O que eu entendi: ${E.notas[nk]}`); }
    if (comNotas) for (const rp of E.rapidas) if (!usadas.has(rp.id) && (() => { const y = lerSel(rp.r); return y.b === x.b && y.c === x.c && y.vs.some((v) => x.vs.includes(v)); })()) { usadas.add(rp.id); linhas.push('   🎨 Marcado'); }
    if (comNotas) for (const mc of E.marcacoes) for (const it of mc.itens) if (!usadas.has(`${mc.id}${it.r}`) && (() => { const y = lerSel(it.r); return y.b === x.b && y.c === x.c && y.vs.some((v) => x.vs.includes(v)); })()) { usadas.add(`${mc.id}${it.r}`); linhas.push(`   🖍️ ${mc.titulo}${it.desc ? `: ${it.desc}` : ''}`); }
  }
  abrirAnotar(0, 0, [], null, { chave: `n${Date.now()}`, refs, titulo, texto: `${cabeca}\n\n\n${linhas.join('\n\n')}`, aoSalvar });
}
// depois de salvar os versos ligados: marcar todos com uma cor ou compartilhar
function depoisDeSalvar(kn, refs) {
  abrirPainel(() => $('#painel').replaceChildren(el('div', { class: 'alca' }),
    el('div', { class: 'entre' }, el('h2', { texto: '✓ Salvo em Anotações' }), el('button', { class: 'lixo', 'aria-label': 'Fechar', onclick: () => fecharPainel() }, '✕')),
    el('p', { class: 'suave', texto: `${E.notasInfo[kn]?.t || 'Anotação'} · ${refs.length} verso(s) · ${quandoNota(E.notasInfo[kn]?.m || Date.now())}` }),
    el('div', { class: 'secao-titulo-painel', texto: '🎨 Marcar todos esses versos com uma cor:' }),
    el('div', { class: 'rapida-cores' }, ...CORES_RAPIDAS.map((cor) => el('button', { class: 'cor-rapida', style: `background:${cor}`, 'aria-label': 'Marcar com esta cor', onclick: () => { for (const r of refs) marcarRapida(r, cor, true); aviso(`🎨 ${refs.length} verso(s) marcados`); fecharPainel(); render(window.scrollY); } }))),
    el('div', { class: 'linha', style: 'margin-top:12px' },
      el('button', { class: 'btn fantasma', style: 'flex:1', onclick: () => abrirCompartilhar(comoDocumento(kn)) }, '📤 Compartilhar'),
      el('button', { class: 'btn', style: 'flex:1', onclick: () => fecharPainel() }, 'Pronto'))));
}
function montarSermaoDoDia() {
  const ks = [...ligadosDoDia()]; if (!ks.length) return aviso('Ligue pelo menos um verso');
  novaAnotacaoComVersos(ks, '', 'O que eu entendi:', (kn) => { E.ligadosHoje.ks = []; salvar(); render(window.scrollY); setTimeout(() => depoisDeSalvar(kn, ks), 150); }, true);
}
// a partir de uma ou várias anotações: escrever um sermão com aqueles versos
function escreverSermao(ks) {
  const refs = [...new Set(ks.flatMap((k) => [...refsNota(k), ...refsDaNota(E.notas[k])]))];
  if (!refs.length) return aviso('Essas anotações não têm versículos');
  const base = ks.length === 1 ? E.notasInfo[ks[0]]?.t : '';
  novaAnotacaoComVersos(refs, base ? `Sermão: ${base}` : 'Sermão', 'Meu sermão:', () => { selNotas.clear(); if (aba === 'notas') render(); }, true);
}
// leva versos (e as anotações deles) para um sermão novo ou que já existe
function levarAoSermao(ks, ficar) {
  const ir = (alvo) => {
    let n = 0;
    for (const x of ks) if (RE_NOTA.test(x) && E.notas[x] && !alvo.texto.includes(E.notas[x])) alvo.texto = `${alvo.texto}${alvo.texto.trim() ? '\n\n' : ''}${E.notas[x]}`.slice(0, 50000);
    for (const k of [...new Set(ks.flatMap((x) => [...refsNota(x), ...refsDaNota(E.notas[x])]))]) { if (addRefSermao(alvo, k)) n++; const nt = E.notas[k]; if (nt && !alvo.texto.includes(nt)) alvo.texto = `${alvo.texto}${alvo.texto.trim() ? '\n\n' : ''}— ${nomeK(k)}: ${nt}`.slice(0, 50000); }
    if (!alvo.titulo && ks.length === 1 && E.notasInfo[ks[0]]?.t) alvo.titulo = E.notasInfo[ks[0]].t;
    alvo.mudado = Date.now(); salvar(); fecharPainel(); limparSelecao(); aviso(`🎤 ${n} versículo(s) no sermão "${alvo.titulo || 'Sem título'}"`);
    if (!ficar) setTimeout(() => irSermao(alvo.id), 80);
  };
  const recentes = sermoesOrdem().slice(0, 8);
  abrirPainel(() => $('#painel').replaceChildren(el('div', { class: 'alca' }),
    el('div', { class: 'entre' }, el('h2', { texto: '🎤 Levar para um sermão' }), el('button', { class: 'lixo', 'aria-label': 'Fechar', onclick: () => fecharPainel() }, '✕')),
    el('p', { class: 'suave', texto: `${ks.map((k) => nomeNota(k, true)).join(', ')}${ks.some((k) => E.notas[k]) ? ' · com a sua anotação' : ''}` }),
    el('div', { class: 'linha' },
      el('button', { class: 'btn', style: 'flex:1', onclick: () => ir(novoSermao({ tipo: 'meu' })) }, '✍️ Montar sermão novo'),
      el('button', { class: 'btn fantasma', style: 'flex:1', onclick: () => ir(novoSermao({ tipo: 'ouvido' })) }, '⛪ Sermão que ouvi')),
    recentes.length ? el('div', { class: 'secao-titulo-painel', texto: 'Ou juntar num sermão que já existe:' }) : null,
    ...recentes.map((x, i) => el('button', { class: 'cartao-tema anima-cartao', style: `--i:${i}`, onclick: () => ir(x) },
      el('span', { class: 'tema-ic', texto: x.tipo === 'meu' ? '✍️' : '⛪' }),
      el('span', { class: 'tema-txt' }, el('b', { texto: x.titulo || 'Sem título' }), el('small', { class: 'suave', texto: `${quandoFoi(x.data)} · ${x.refs.length} verso(s)` })),
      el('span', { class: 'tema-seta', texto: '›' })))));
}
function escolherNotas(s, aoFim) {
  const marcadas = new Set(), ks = Object.keys(E.notas).sort((a, b) => ordemK(a) - ordemK(b));
  abrirPainel(() => $('#painel').replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: '✍️ Puxar das anotações' }),
    el('p', { class: 'suave', texto: 'Escolha uma ou várias. O versículo e o que você entendeu entram no sermão.' }),
    ...ks.map((k) => { const cx = el('input', { type: 'checkbox', onchange: () => (cx.checked ? marcadas.add(k) : marcadas.delete(k)) });
      return el('label', { class: 'marca-opcao escolha' }, cx, el('span', {}, el('b', { texto: nomeNota(k) }), el('small', { texto: E.notas[k].slice(0, 110) + (E.notas[k].length > 110 ? '…' : '') }))); }),
    el('div', { class: 'linha', style: 'margin-top:12px' },
      el('button', { class: 'btn', onclick: () => {
        if (!marcadas.size) return aviso('Escolha pelo menos uma anotação');
        const alvo = s || novoSermao({ tipo: 'meu' }); let n = 0;
        for (const k of ks.filter((x) => marcadas.has(x))) { for (const r of refsNota(k)) if (addRefSermao(alvo, r)) n++; const nt = E.notas[k]; if (!alvo.texto.includes(nt)) alvo.texto = `${alvo.texto}${alvo.texto.trim() ? '\n\n' : ''}— ${nomeNota(k)}: ${nt}`.slice(0, 50000); }
        alvo.mudado = Date.now(); salvar(); fecharPainel(); aviso(`✓ ${n} versículo(s) entraram no sermão`);
        if (aoFim) aoFim(); else irSermao(alvo.id);
      } }, 'Puxar'),
      el('button', { class: 'btn fantasma', onclick: () => fecharPainel() }, 'Cancelar'))));
}
let selNotas = new Set();
function telaNotas(m) {
  add(m, abasDoGrupo('anotacoes'));
  const quando = (k) => E.notasInfo[k]?.m || 0;
  const ks = Object.keys(E.notas).sort((a, b) => quando(b) - quando(a) || ordemK(a) - ordemK(b));
  selNotas = new Set([...selNotas].filter((k) => E.notas[k]));
  const busca = el('input', { type: 'search', placeholder: '🔎 Procurar nas anotações', maxlength: 80 });
  const lista = el('div', { class: 'hist-corpo' });
  const barra = el('div', { class: 'linha notas-acao' });
  const desenharBarra = () => barra.replaceChildren(el('span'));
  const desenhar = () => {
    const q = normal(busca.value.trim()); lista.replaceChildren();
    const itens = ks.filter((k) => !q || normal(`${nomeNota(k)} ${refsNota(k).map((r) => nomeK(r)).join(' ')} ${E.notasInfo[k]?.t || ''} ${E.notasInfo[k]?.s || ''} ${E.notas[k]}`).includes(q));
    if (!ks.length) { lista.append(el('div', { class: 'vazio grande' }, el('div', { class: 'vazio-icone', texto: '✍️' }), el('p', { texto: 'Ainda sem anotações. Na leitura, segure um versículo e toque em ✍️ Anotar para escrever o que você entendeu.' }))); return; }
    if (!itens.length) { lista.append(el('p', { class: 'suave', texto: 'Nada encontrado.' })); return; }
    let diaAnt = '';
    itens.forEach((k, i) => {
      const geral = RE_NOTA.test(k), inf = E.notasInfo[k] || {}, dia = inf.m ? diaRotulo(inf.m) : 'Antes', refs = refsNota(k);
      if (dia !== diaAnt) { diaAnt = dia; lista.append(el('div', { class: 'hist-epoca', texto: dia })); }
      const x = refs[0] ? lerSel(refs[0]) : null;
      const t = geral || !x ? null : el('p', { class: 'nota-verso', texto: '…' });
      if (t) textoSel(E.config.versao, x.b, x.c, x.vs).then((r) => { const tt = r.map((y) => y.t).join(' '); t.textContent = tt.length > 240 ? tt.slice(0, 240) + '…' : tt; });
      const cx = el('input', { type: 'checkbox', 'aria-label': 'Escolher para o sermão', onchange: () => { if (cx.checked) selNotas.add(k); else selNotas.delete(k); desenharBarra(); } }); cx.checked = selNotas.has(k);
      const editar = () => (geral ? abrirAnotar(0, 0, [], () => render(window.scrollY), { chave: k }) : abrirAnotar(x.b, x.c, x.vs, () => render(window.scrollY)));
      const textoCurto = (E.notas[k] || '').length > 420 ? E.notas[k].slice(0, 420) + '…' : E.notas[k];
      lista.append(el('div', { class: `cartao nota-card anima-cartao${geral ? ' nota-geral' : ''}`, style: `--i:${Math.min(i, 12)}` },
        el('div', { class: 'entre' }, el('label', { class: 'nota-esc' }, E.config.recursos.sermoes ? cx : null,
          geral ? el('span', { class: 'selo', texto: `🔗 ${refs.length} versos` }) : el('button', { class: 'fav-ref', onclick: () => abrir(x.b, x.c, x.vs[0]) }, `📖 ${nomeSel(x.b, x.c, x.vs)}`))),
        inf.t ? el('b', { class: 'nota-tit', texto: inf.t }) : null, inf.s ? el('i', { class: 'nota-sub', texto: inf.s }) : null,
        geral && refs.length ? el('div', { class: 'refs-chips' }, ...refs.slice(0, 12).map((r) => { const y = lerSel(r); return el('button', { class: 'chip', onclick: () => abrir(y.b, y.c, y.vs[0]) }, nomeK(r, true)); })) : null,
        t, el('div', { class: 'nota-texto', texto: textoCurto, onclick: editar }),
        inf.m ? el('small', { class: 'suave', texto: `📅 ${quandoNota(inf.m)}` }) : null,
        el('div', { class: 'linha-mini' },
          el('button', { class: 'btn pequeno fantasma', onclick: editar }, '✏️ Editar'),
          el('button', { class: 'btn pequeno fantasma', 'aria-label': 'Ligar estes versos', onclick: () => { const ks2 = ligadosDoDia(); let n = 0; for (const r of refs) if (!ks2.includes(r)) { ks2.push(r); n++; } salvar(); aviso(n ? `🔗 ${n} verso(s) ligado(s)` : 'Já estavam ligados'); atualizarBarraLigados(); } }, '🔗'),
          el('button', { class: 'btn pequeno fantasma', 'aria-label': 'Compartilhar', onclick: () => exportarNota(k) }, '📤'),
          el('button', { class: 'btn pequeno fantasma perigo', 'aria-label': 'Apagar', onclick: () => confirmarApagar({ titulo: 'Apagar esta anotação?', texto: `${geral ? (inf.t || 'Esta anotação') : nomeSel(x.b, x.c, x.vs)}: só a sua anotação sai, os versículos continuam.`, acao: () => { salvarNota(k, ''); selNotas.delete(k); render(window.scrollY); } }) }, '🗑'))));
    });
  };
  busca.addEventListener('input', desenhar);
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '✍️' }), el('div', {}, el('h2', { texto: 'O que eu entendi' }),
      el('div', { class: 'suave', texto: ks.length ? `${ks.length} anotação(ões), as mais novas primeiro` : 'Suas anotações de cada versículo' }))),
    dicaLocal('Segure um versículo → ✍️ Anotar, ou 🔗 Ligar vários e toque em 💾 Salvar na barrinha. Aqui fica tudo com dia e hora.'),
    busca, barra, lista);
  desenharBarra(); desenhar();
}
function cartaoRefSermao(s, k, i, redesenhar) {
  const x = lerSel(k), corpo = el('p', { class: 'fav-texto', texto: '…' });
  textoSel(E.config.versao, x.b, x.c, x.vs).then((t) => { corpo.textContent = t.map((y) => (x.vs.length > 1 ? `${y.v} ${y.t}` : y.t)).join(' ') || '(texto não encontrado nesta versão)'; });
  return el('div', { class: 'cartao texto-marcado sermao-ref' },
    el('div', { class: 'entre' }, el('span', { class: 'ordem', texto: i + 1 }),
      el('button', { class: 'fav-ref', onclick: () => abrir(x.b, x.c, x.vs[0]) }, `📖 ${nomeSel(x.b, x.c, x.vs)}`),
      el('span', { class: 'linha-mini' },
        i > 0 ? el('button', { class: 'lixo', 'aria-label': 'Subir', onclick: () => { [s.refs[i - 1], s.refs[i]] = [s.refs[i], s.refs[i - 1]]; s.mudado = Date.now(); salvar(); redesenhar(); } }, '↑') : null,
        el('button', { class: 'lixo', 'aria-label': 'Tirar do sermão', onclick: () => confirmarApagar({ titulo: `Tirar ${nomeSel(x.b, x.c, x.vs)} do sermão?`, texto: 'Só o versículo sai deste sermão; a Bíblia não muda.', botao: 'Tirar', acao: () => { s.refs = s.refs.filter((y) => y !== k); s.mudado = Date.now(); salvar(); }, depois: () => render(window.scrollY) }) }, '✕'))),
    corpo);
}
async function sugerirVersos(s, caixa, aoAdd) {
  caixa.replaceChildren(el('p', { class: 'suave', texto: '✨ Procurando versos na Bíblia…' }));
  const mostrar = (lista, deIA) => {
    caixa.replaceChildren(el('div', { class: 'lj-grupo', texto: deIA ? '✨ Versos sugeridos (só da Bíblia)' : '🔗 Versos que completam (referências da própria Bíblia)' }));
    if (!lista.length) { caixa.append(el('p', { class: 'suave', texto: 'Não achei sugestões. Escreva um pouco mais do sermão ou adicione um versículo.' })); return; }
    for (const { k, porque } of lista) {
      const x = lerSel(k), t = el('span', { class: 't', texto: '…' });
      textoSel(E.config.versao, x.b, x.c, x.vs).then((r) => { t.textContent = r.map((y) => y.t).join(' ').slice(0, 220); });
      const add = el('button', { class: 'btn pequeno', onclick: () => { if (addRefSermao(s, k)) { salvar(); aviso('＋ Adicionado ao sermão'); add.disabled = true; add.textContent = '✓'; aoAdd?.(); } } }, '＋ Adicionar');
      if (s.refs.includes(k)) { add.disabled = true; add.textContent = '✓ já está'; }
      caixa.append(el('div', { class: 'lj-item sug' }, el('div', { class: 'entre' }, el('button', { class: 'fav-ref', onclick: () => abrir(x.b, x.c, x.vs[0]) }, nomeSel(x.b, x.c, x.vs)), add),
        porque ? el('small', { class: 'suave', texto: porque }) : null, t));
    }
  };
  const offline = async () => {
    const conta = new Map();
    const refsTexto = acharRefs(s.texto).map(refParaChave);
    for (const k of [...s.refs, ...refsTexto].slice(0, 40)) {
      const x = lerSel(k), xref = (await json(`data/xref/${x.b}.json`)) || {};
      for (const v of x.vs) for (const [xb, xc, xv, xv2] of xref[`${x.c}.${v}`] || []) {
        const kk = refParaChave({ b: xb, c: xc, v: xv, v2: xv2 || xv }); if (s.refs.includes(kk)) continue;
        conta.set(kk, (conta.get(kk) || 0) + 1);
      }
    }
    return [...conta.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => ({ k, porque: n > 1 ? `Ligado a ${n} versos do sermão` : '' }));
  };
  mostrar(await offline(), false);
}
function travarOrientacao(deitado) {
  sermaoDeitado = deitado; document.documentElement.classList.toggle('sermao-deitado', deitado);
  if (nativo) Orientacao.lock({ orientation: deitado ? 'landscape' : 'portrait' }).catch(() => {});
}
function soltarOrientacao() { if (!sermaoDeitado && !document.documentElement.classList.contains('sermao-deitado')) return; sermaoDeitado = false; document.documentElement.classList.remove('sermao-deitado'); if (nativo) Orientacao.unlock().catch(() => {}); }
function textoSermaoWhats(s, textos) {
  let t = `📝 *${s.titulo || 'Sermão'}*\n_${nomeData(s.data)}${s.hora ? ` · ${s.hora}` : ''}_\n`;
  if (s.quem || s.lugar) t += `${[s.quem, s.lugar].filter(Boolean).join(' · ')}\n`;
  if (s.texto.trim()) t += `\n${s.texto.trim()}\n`;
  if (textos.length) { t += '\n*Versículos*\n'; for (const { nome, texto } of textos) t += `\n*${nome}*\n${texto}\n`; }
  return `${t}\n— ${VERSOES[E.config.versao].nome} · Bíblia Estudo`;
}
async function textosDoSermao(s) {
  const out = [];
  for (const k of s.refs) { const x = lerSel(k); out.push({ nome: nomeSel(x.b, x.c, x.vs), texto: (await textoSel(E.config.versao, x.b, x.c, x.vs)).map((y) => (x.vs.length > 1 ? `${y.v} ${y.t}` : y.t)).join(' ') }); }
  return out;
}
let _jspdf = null;
function carregarJsPdf() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  if (_jspdf) return _jspdf;
  _jspdf = new Promise((ok, erro) => { const sc = document.createElement('script'); sc.src = 'vendor/jspdf.umd.min.js'; sc.onload = () => ok(window.jspdf); sc.onerror = () => { _jspdf = null; erro(new Error('PDF')); }; document.head.append(sc); });
  return _jspdf;
}
const latin = (t) => String(t || '').normalize('NFC').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[—–]/g, '-').replace(/…/g, '...').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
async function pdfDoSermao(s) {
  const { jsPDF } = await carregarJsPdf();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const L = 18, W = 174, ALT = 297, FIM = ALT - 18; let y = 22;
  const quebra = (h) => { if (y + h > FIM) { doc.addPage(); y = 20; } };
  const bloco = (txt, tam, estilo = 'normal', cor = [30, 30, 30], esp = 1.45) => {
    doc.setFont('times', estilo); doc.setFontSize(tam); doc.setTextColor(...cor);
    for (const par of latin(txt).split('\n')) {
      const linhas = par.trim() ? doc.splitTextToSize(par, W) : [''];
      for (const ln of linhas) { const h = tam * 0.3528 * esp; quebra(h); doc.text(ln, L, y); y += h; }
    }
  };
  doc.setFillColor(122, 74, 32); doc.rect(0, 0, 210, 8, 'F');
  bloco(s.titulo || 'Sermão', 20, 'bold', [60, 35, 10]); y += 1;
  bloco(`${nomeData(s.data)}${s.hora ? ` - ${s.hora}` : ''}`, 11, 'italic', [110, 90, 70]);
  if (s.quem || s.lugar) bloco([s.quem, s.lugar].filter(Boolean).join(' - '), 11, 'normal', [110, 90, 70]);
  y += 3; doc.setDrawColor(200, 170, 120); doc.line(L, y, L + W, y); y += 7;
  if (s.texto.trim()) { bloco(s.texto.trim(), 12); y += 4; }
  const textos = await textosDoSermao(s);
  if (textos.length) {
    quebra(14); bloco('Versículos', 14, 'bold', [60, 35, 10]); y += 1;
    for (const t of textos) { quebra(12); bloco(t.nome, 12, 'bold', [40, 70, 120]); bloco(t.texto, 11.5, 'normal', [40, 40, 40]); y += 2.5; }
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('times', 'italic'); doc.setFontSize(9); doc.setTextColor(150, 150, 150); doc.text(latin(`${VERSOES[E.config.versao].nome} - Bíblia Estudo - página ${i} de ${n}`), L, ALT - 9); }
  return doc;
}
const nomeArquivo = (s) => `Sermao-${(normal(s.titulo || 'sem-titulo').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sermao').slice(0, 40)}-${s.data}.pdf`;
async function exportarPdf(s) {
  aviso('📄 Gerando o PDF…');
  try {
    const doc = await pdfDoSermao(s), nome = nomeArquivo(s);
    if (nativo) {
      const b64 = doc.output('datauristring').split(',')[1];
      const r = await Arquivos.writeFile({ path: nome, data: b64, directory: 'CACHE' });
      await Compartilhar.share({ title: s.titulo || 'Sermão', files: [r.uri], dialogTitle: 'Enviar o PDF' }).catch((e) => { if (!/cancel/i.test(String(e?.message || e))) throw e; });
    } else doc.save(nome);
    return true;
  } catch (e) { aviso('Não consegui gerar o PDF'); return false; }
}
// compartilhar um sermão ou anotação: WhatsApp (texto), PDF para alguém, ou PDF guardado no próprio celular
function abrirCompartilhar(doc) {
  const opcao = (ic, tit, sub, fn, i) => el('button', { class: 'cartao-tema anima-cartao', style: `--i:${i}`, onclick: () => { fecharPainel(); setTimeout(fn, 80); } },
    el('span', { class: 'tema-ic', texto: ic }), el('span', { class: 'tema-txt' }, el('b', { texto: tit }), el('small', { class: 'suave', texto: sub })), el('span', { class: 'tema-seta', texto: '›' }));
  abrirPainel(() => $('#painel').replaceChildren(el('div', { class: 'alca' }),
    el('div', { class: 'entre' }, el('h2', { texto: '📤 Compartilhar' }), el('button', { class: 'lixo', 'aria-label': 'Fechar', onclick: () => fecharPainel() }, '✕')),
    el('p', { class: 'suave', texto: doc.titulo || 'Sermão' }),
    opcao('💬', 'WhatsApp (texto)', 'Manda o texto com os versículos. Para guardar para você, escolha "Você" no WhatsApp', async () => enviar(doc.titulo || 'Sermão', textoSermaoWhats(doc, await textosDoSermao(doc))), 0),
    opcao('📄', 'PDF para enviar', 'WhatsApp, e-mail, Google Drive…', () => exportarPdf(doc), 1),
    opcao('💾', 'Guardar o PDF no meu celular', 'Fica na pasta Documentos › Bíblia Estudo', () => guardarPdfNoCelular(doc), 2)));
}
async function guardarPdfNoCelular(doc) {
  aviso('📄 Gerando o PDF…');
  try {
    const pdf = await pdfDoSermao(doc), nome = nomeArquivo(doc);
    if (!nativo) { pdf.save(nome); return; }
    const b64 = pdf.output('datauristring').split(',')[1];
    await Arquivos.writeFile({ path: `Biblia Estudo/${nome}`, data: b64, directory: 'DOCUMENTS', recursive: true });
    aviso(`💾 Guardado em Documentos › Bíblia Estudo › ${nome}`);
  } catch (e) { aviso('Não deu para guardar direto. Escolha onde salvar…'); exportarPdf(doc); }
}
async function telaSermaoAberto(m) {
  const s = E.sermoes.find((x) => x.id === navSermao);
  if (!s) { navSermao = null; return telaSermoes(m); }
  const salvo = el('span', { class: 'salvo-ind', texto: '✓ Salvo' });
  let tSalvar = 0;
  const mudou = () => { s.mudado = Date.now(); salvo.textContent = '… salvando'; clearTimeout(tSalvar); tSalvar = setTimeout(() => { salvar(); salvo.textContent = '✓ Salvo'; }, 500); };
  const campo = (prop, attrs) => { const i = el(attrs.tag || 'input', { ...attrs, tag: undefined }); i.value = s[prop] || ''; i.addEventListener('input', () => { s[prop] = i.value.slice(0, attrs.maxlength || 200); if (prop === 'texto') achar(); mudou(); }); return i; };
  const titulo = campo('titulo', { class: 'sermao-titulo', placeholder: 'Título do sermão', maxlength: 160 });
  const data = el('input', { type: 'date', value: s.data }); data.addEventListener('change', () => { if (RE_DATA.test(data.value)) { s.data = data.value; mudou(); } });
  const hora = el('input', { type: 'time', value: s.hora || '' }); hora.addEventListener('change', () => { if (RE_HORA.test(hora.value)) { s.hora = hora.value; mudou(); } });
  const quem = campo('quem', { placeholder: 'Quem pregou', maxlength: 80 });
  const lugar = campo('lugar', { placeholder: 'Igreja / lugar', maxlength: 80 });
  const texto = campo('texto', { tag: 'textarea', class: 'sermao-texto', placeholder: 'Escreva aqui o sermão: pontos, ideias, o que tocou você… Referências como Jo 3:16 viram botões.', maxlength: 50000 });
  const achadas = el('div', { class: 'achadas' });
  const achar = () => {
    const ks = [...new Set(acharRefs(texto.value).filter((r) => r.v).map(refParaChave))].filter((k) => !s.refs.includes(k)).slice(0, 20);
    achadas.replaceChildren(...(ks.length ? [el('small', { class: 'suave', texto: 'Referências no seu texto (toque para pôr no sermão):' }), ...ks.map((k) => el('button', { class: 'tag-ref', onclick: () => { if (addRefSermao(s, k)) { salvar(); render(window.scrollY); } } }, `＋ ${nomeK(k)}`))] : []));
  };
  const tipo = el('div', { class: 'seg' }, ...[['ouvido', '⛪ Ouvi na igreja'], ['meu', '✍️ Estou preparando']].map(([k, nome]) => el('button', { class: s.tipo === k ? 'ativa' : '', onclick: () => { s.tipo = k; mudou(); render(window.scrollY); } }, nome)));
  const novaRef = el('input', { placeholder: 'Ex.: Jo 3:16 ou Salmos 23', maxlength: 40 });
  const addRef = () => { const rs = acharRefs(novaRef.value); if (!rs.length) return aviso('Não entendi a referência'); let n = 0; for (const r of rs) if (addRefSermao(s, refParaChave(r))) n++; salvar(); aviso(n ? `＋ ${n} adicionado(s)` : 'Já está no sermão'); render(window.scrollY); };
  novaRef.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') addRef(); });
  const refsBox = el('div');
  const desenharRefs = () => { refsBox.replaceChildren(...(s.refs.length ? s.refs.map((k, i) => cartaoRefSermao(s, k, i, () => render(window.scrollY))) : [el('p', { class: 'suave', texto: 'Nenhum versículo ainda. Digite uma referência, puxe das marcações ou peça sugestões.' })])); };
  const sugestoes = el('div'), contaRefs = el('h3', { texto: `📖 Versículos do sermão (${s.refs.length})` });
  const ligados = sermoesLigados(s);
  add(m, el('div', { class: 'sermao' },
    el('div', { class: 'sermao-barra' },
      salvo,
      el('button', { class: 'btn pequeno fantasma', onclick: (ev) => { travarOrientacao(!sermaoDeitado); ev.currentTarget.textContent = sermaoDeitado ? '📱 Em pé' : '🔄 Deitar a tela'; } }, sermaoDeitado ? '📱 Em pé' : '🔄 Deitar a tela'),
      el('button', { class: 'btn pequeno', onclick: () => abrirCompartilhar(s) }, '📤 Compartilhar'),
      el('button', { class: 'btn pequeno fantasma perigo', 'aria-label': 'Apagar sermão', onclick: () => confirmarApagar({ titulo: 'Apagar este sermão?', texto: `"${s.titulo || 'Sem título'}" de ${nomeData(s.data)} será apagado do app, com as anotações. Não dá para desfazer (só com um backup).`, nome: s.titulo || 'APAGAR', acao: () => { E.sermoes = E.sermoes.filter((x) => x !== s); salvar(); aviso('Sermão apagado'); }, depois: () => { soltarOrientacao(); voltar(); } }) }, '🗑')),
    el('div', { class: 'sermao-colunas' },
      el('div', { class: 'sermao-col' },
        titulo, tipo,
        el('div', { class: 'linha sermao-meta' }, el('label', {}, el('small', { texto: '📅 Data' }), data), el('label', {}, el('small', { texto: '🕐 Horário' }), hora)),
        el('div', { class: 'linha sermao-meta' }, quem, lugar),
        texto, achadas),
      el('div', { class: 'sermao-col' },
        contaRefs,
        el('div', { class: 'linha' }, novaRef, el('button', { class: 'btn pequeno', onclick: addRef }, '＋')),
        el('div', { class: 'linha sermao-puxar' },
          Object.keys(E.notas).length ? el('button', { class: 'btn pequeno fantasma', onclick: () => escolherNotas(s, () => render(window.scrollY)) }, '✍️ Das anotações') : null,
          E.marcacoes.length ? el('button', { class: 'btn pequeno fantasma', onclick: () => escolherMarcacoes(s, () => render(window.scrollY)) }, '🖍️ Das marcações') : null,
          el('button', { class: 'btn pequeno', onclick: () => sugerirVersos(s, sugestoes, () => { desenharRefs(); achar(); contaRefs.textContent = `📖 Versículos do sermão (${s.refs.length})`; }) }, '✨ Sugerir versos')),
        sugestoes, refsBox,
        ligados.length ? el('div', { class: 'leia-junto' }, el('h3', { texto: '🔗 Sermões ligados' }), el('p', { class: 'suave pequeno', texto: 'Outros sermões seus que usam os mesmos capítulos.' }),
          ...ligados.map(({ o, n }) => el('button', { class: 'lj-item', onclick: () => irSermao(o.id) }, el('b', { texto: o.titulo || 'Sem título' }), el('small', { class: 'suave', texto: `${nomeData(o.data)} · ${n} verso(s) em comum` })))) : null,
        s.marcas.length ? el('p', { class: 'suave pequeno', texto: `Marcações usadas: ${s.marcas.map((id) => E.marcacoes.find((x) => x.id === id)?.titulo).filter(Boolean).join(', ') || '—'}` }) : null))));
  desenharRefs(); achar();
  if (!s.titulo && !s.texto) setTimeout(() => titulo.focus(), 150);
}
// lembrete de incentivo: "sábado passado você ouviu este sermão, quer repassar?"
function lembretesSermao() {
  const R = E.config.recursos; if (!R.sermoes || !R.lembreteSermao || !E.sermoes.length) return [];
  const [h, mi] = (RE_HORA.test(R.horaSermao) ? R.horaSermao : '19:00').split(':').map(Number);
  const out = []; let id = 300;
  for (let k = 0; k < 7; k++) {
    const dia = new Date(); dia.setDate(dia.getDate() + k); dia.setHours(h, mi, 0, 0);
    if (dia.getTime() <= Date.now() + 60000) continue;
    const alvoDias = [1, 2, 7, 14, 30];
    const cand = E.sermoes.filter((s) => { const d = Math.round((new Date(`${hojeISO(dia)}T12:00:00`) - new Date(`${s.data}T12:00:00`)) / 864e5); return alvoDias.includes(d); });
    if (!cand.length) continue;
    const s = cand[(k + dia.getDate()) % cand.length];
    const d = Math.round((new Date(`${hojeISO(dia)}T12:00:00`) - new Date(`${s.data}T12:00:00`)) / 864e5);
    const quando = d === 1 ? 'Ontem' : d === 2 ? 'Anteontem' : d === 7 ? `${new Date(`${s.data}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long' }).replace(/^./, (c) => c.toUpperCase())} passado` : d === 14 ? 'Há duas semanas' : 'Há um mês';
    out.push({ id: id++, title: '📝 Que tal repassar o sermão?', body: `${quando} você ${s.tipo === 'meu' ? 'escreveu' : 'ouviu'} "${s.titulo || 'um sermão'}"${s.refs.length ? ` (${s.refs.length} versículos)` : ''}. Quer dar uma repassada?`, schedule: { at: dia, allowWhileIdle: true }, extra: { ir: 'sermao', id: s.id } });
  }
  return out;
}

function usarMarcacaoNoSermao(mc) {
  const recentes = sermoesOrdem().slice(0, 12);
  abrirPainel(() => $('#painel').replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: '📝 Usar no sermão' }),
    el('p', { class: 'suave', texto: `Os ${mc.itens.length} texto(s) de "${mc.titulo}" e a descrição dela entram no sermão. A marcação continua aqui.` }),
    el('button', { class: 'btn largo', onclick: () => { const d = new Date(mc.criado); const s = novoSermao({ titulo: mc.titulo, data: hojeISO(d), hora: agoraHora(d) }); puxarMarcacao(s, mc); salvar(); fecharPainel(); setTimeout(() => irSermao(s.id), 60); } }, '＋ Criar sermão novo com ela'),
    recentes.length ? el('div', { class: 'secao-titulo-painel', texto: 'Ou juntar num sermão que já existe' }) : null,
    ...recentes.map((s) => el('button', { class: 'lj-item', onclick: () => { const n = puxarMarcacao(s, mc); salvar(); fecharPainel(); aviso(`✓ ${n} versículo(s) foram para "${s.titulo || 'Sem título'}"`); setTimeout(() => irSermao(s.id), 60); } },
      el('b', { texto: s.titulo || 'Sem título' }), el('small', { class: 'suave', texto: `${nomeData(s.data)} · ${s.refs.length} verso(s)` })))));
}

// ---------- FUNÇÕES DO APP (ligar e desligar, separadas por assunto) ----------
function cartaoDecorarAjustes() {
  const c = decCfg();
  const refazer = () => { salvar(); sincronizarDecorar(); render(window.scrollY); };
  const troca = (on, fn) => el('button', { class: 'troca' + (on ? ' on' : ''), role: 'switch', 'aria-checked': on ? 'true' : 'false', onclick: () => { fn(); refazer(); } });
  const opcoes = (atual, lista, fn) => el('div', { class: 'opcoes' }, ...lista.map(([v, nome]) => el('button', { class: atual === v ? 'ativa' : '', onclick: () => { fn(v); refazer(); } }, nome)));
  const numero = (valor, min, max, fn) => {
    const i = el('input', { type: 'number', min: String(min), max: String(max), value: String(valor), class: 'campo-num', 'aria-label': 'Número' });
    i.addEventListener('change', () => { let v = Math.round(+i.value); if (!(v >= min)) v = min; if (v > max) v = max; fn(v); refazer(); });
    return i;
  };
  const padraoH = HORAS_DECORAR[c.vezes] || HORAS_DECORAR[3];
  const horaDe = (j) => (c.horas && c.horas[j]) || padraoH[j] || '09:00';
  const horas = Array.from({ length: c.vezes }, (_, j) => {
    const i = el('input', { type: 'time', value: horaDe(j), class: 'campo-hora', 'aria-label': `Horário ${j + 1}` });
    i.addEventListener('change', () => { const arr = Array.from({ length: c.vezes }, (__, q) => horaDe(q)); arr[j] = i.value; c.horas = arr; refazer(); });
    return i;
  });
  const dias = diasDoCfg(c);
  const diasBotoes = el('div', { class: 'opcoes' }, ...DIAS_NOMES.map((nome, i) => el('button', { class: dias.includes(i) ? 'ativa' : '', onclick: () => { const atual = diasDoCfg(c); c.dias = atual.includes(i) ? atual.filter((x) => x !== i) : [...atual, i].sort(); refazer(); } }, nome)));
  const livros = Array.from({ length: 66 }, (_, i) => livro(i + 1));
  const escolherLivros = c.escopo === 'livros' ? el('div', { class: 'opcoes' }, ...livros.map((L, i) => el('button', { class: (c.livros || []).includes(i + 1) ? 'ativa' : '', onclick: () => { const arr = c.livros || []; c.livros = arr.includes(i + 1) ? arr.filter((x) => x !== i + 1) : [...arr, i + 1]; refazer(); } }, L.abrev))) : null;
  const capSel = el('select', { class: 'campo-sel', 'aria-label': 'Livro' }, ...livros.map((L, i) => el('option', { value: String(i + 1) }, L.nome)));
  capSel.value = String(c.capB || 1);
  const secaoSel = el('select', { class: 'campo-sel', 'aria-label': 'Seção' }, el('option', { value: '0' }, 'Carregando títulos…'));
  const capNum = numero(c.capC || 1, 1, (livro(c.capB || 1) || { caps: [1] }).caps.length, (v) => { c.capC = v; c.secaoIdx = 0; });
  capSel.addEventListener('change', () => { c.capB = +capSel.value; c.capC = 1; c.secaoIdx = 0; refazer(); });
  if (c.escopo === 'secao' || c.escopo === 'capitulo') {
    secoesDoCapitulo(c.capB || 1, c.capC || 1).then((heads) => {
      secaoSel.replaceChildren(...(heads.length ? heads.map((h, i) => el('option', { value: String(i) }, `${h.v}. ${h.nome}`)) : [el('option', { value: '0' }, 'Este capítulo não tem títulos: vale o capítulo inteiro')]));
      secaoSel.value = String(Math.min(c.secaoIdx || 0, Math.max(0, heads.length - 1)));
    });
    secaoSel.addEventListener('change', () => { c.secaoIdx = +secaoSel.value; refazer(); });
  }
  const umCapitulo = (c.escopo === 'capitulo' || c.escopo === 'secao') ? el('div', { class: 'ajuste col' }, el('span', { texto: 'Qual livro e capítulo' }), el('div', { class: 'linha-campos' }, capSel, capNum)) : null;
  const umaSecao = c.escopo === 'secao' ? el('div', { class: 'ajuste col' }, el('span', { texto: 'Qual título ou subtítulo' }), secaoSel) : null;
  const auto = c.revisaoDias === 'auto';
  return el('div', { class: 'cartao', id: 'ajDecorar' }, el('h3', { texto: '🧠 Decorar versos: ajustes' }),
    el('p', { class: 'suave', texto: 'Já vem configurado do jeito padrão. Mude o que quiser: dias, quantidade, horários e de onde vêm os versos.' }),
    el('div', { class: 'ajuste col' }, el('span', { texto: 'Dias da semana para decorar' }), diasBotoes),
    el('div', { class: 'ajuste col' }, el('span', { texto: 'Quantos versos por vez' }), numero(c.por, 1, 50, (v) => (c.por = v))),
    el('div', { class: 'ajuste col' }, el('span', { texto: 'Quantas vezes por dia' }), numero(c.vezes, 1, 12, (v) => (c.vezes = v))),
    el('div', { class: 'ajuste col' }, el('span', { texto: 'Horários (um para cada vez)' }), el('div', { class: 'linha-campos' }, ...horas)),
    el('div', { class: 'ajuste col' }, el('span', { texto: 'Repetir a cada quantos dias (1 = todo dia)' }), numero(c.diasEntre || 1, 1, 60, (v) => (c.diasEntre = v))),
    el('div', { class: 'ajuste col' }, el('span', { texto: 'Esconder mais palavras a cada quantos dias' }), numero(c.passoDias || 1, 1, 30, (v) => (c.passoDias = v))),
    el('div', { class: 'ajuste col' }, el('span', { texto: 'Ordem dos versos' }), opcoes(c.ordem || 'ordem', [['ordem', 'Em ordem'], ['aleatorio', 'Aleatório']], (v) => (c.ordem = v))),
    el('div', { class: 'ajuste col' }, el('span', { texto: 'De onde vêm os versos' }), opcoes(c.escopo || 'biblia', [['biblia', 'Toda a Bíblia'], ['livros', 'Livros escolhidos'], ['capitulo', 'Um capítulo'], ['secao', 'Um título ou subtítulo']], (v) => { c.escopo = v; c.secaoIdx = 0; })),
    escolherLivros,
    umCapitulo,
    umaSecao,
    el('div', { class: 'ajuste' }, el('span', { texto: 'Tudo de uma vez (sem limite por dia)' }), troca(!!c.tudo, () => (c.tudo = !c.tudo))),
    el('div', { class: 'ajuste col' }, el('span', { texto: 'Revisão depois de decorado' }), el('div', { class: 'linha-campos' },
      opcoes(auto ? 'auto' : 'dias', [['dias', 'Em dias'], ['auto', 'Automático (7 em 7)']], (v) => (c.revisaoDias = v === 'auto' ? 'auto' : 15)),
      auto ? null : numero(Number(c.revisaoDias) || 15, 1, 365, (v) => (c.revisaoDias = v)))),
    el('p', { class: 'aviso-passo suave pequeno', texto: 'Se aparecer "Acesso negado ao app" ao ligar a permissão (Android 13 ou mais novo): vá em Configurações → Apps → Bíblia Estudo → ⋮ (três pontinhos) → Permitir configurações restritas. Depois volte aqui e ligue o aviso de novo.' }),
    el('div', { class: 'ajuste' }, el('span', { texto: 'Aviso por cima de outros apps' }), troca(!!c.sobre, () => { c.sobre = !c.sobre; if (c.sobre) pedirSobreDecorar(); })));
}
function cartaoFuncoes() {
  const R = E.config.recursos, cfg = E.config;
  const linha = (titulo, desc, on, fn) => el('div', { class: 'ajuste funcao' }, el('span', {}, el('b', { texto: titulo }), el('small', { class: 'suave bloco-txt', texto: desc })),
    el('button', { class: 'troca' + (on ? ' on' : ''), role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': titulo, onclick: async () => { await fn(); salvar(); aplicarRecursos(); render(window.scrollY); } }));
  const grupo = (ic, nome, ...linhas) => el('div', { class: 'grupo-funcoes' }, el('div', { class: 'grupo-titulo', texto: `${ic} ${nome}` }), ...linhas);
  const horaS = el('input', { type: 'time', value: R.horaSermao });
  horaS.addEventListener('change', () => { if (RE_HORA.test(horaS.value)) { R.horaSermao = horaS.value; salvar(); agendarLembrete(true); } });
  return el('div', { class: 'cartao', id: 'ajFuncoes' }, el('h3', { texto: '🧩 Funções do app' }),
    el('p', { class: 'suave', texto: 'Ligue só o que você usa. Desligar não apaga nada: é só ligar de novo que volta.' }),
    grupo('📖', 'Leitura',
      linha('Leia junto', 'No fim do capítulo, mostra a mesma história nos outros livros e os versos que completam (só a Bíblia, sem comentários).', R.leiaJunto, () => { R.leiaJunto = !R.leiaJunto; }),
      linha('Temas no fim do capítulo e na linha do tempo', 'Mostra os temas (por quê? e estudos) que passam pelo capítulo. Só versículos, sem comentários.', R.trilhas, () => { R.trilhas = !R.trilhas; }),
      linha('Estudos bíblicos por assunto', 'Em Histórias → Estudos: sábado, estado dos mortos, santuário, profecias, volta de Jesus e outros, só com versículos. Seguem a leitura adventista do sétimo dia.', R.doutrina, () => { R.doutrina = !R.doutrina; }),
      linha('Opções ao segurar um versículo', 'Segurar seleciona o verso e abre: marcar rápido, anotar, ligar, estudar e enviar. Desligado, segurar já marca como lido.', R.menuSegurar, () => { R.menuSegurar = !R.menuSegurar; })),
    grupo('🎵', 'Música',
      linha('Música para ler', 'Hinos instrumentais e músicas do seu celular enquanto você lê.', R.musica, () => { R.musica = !R.musica; if (!R.musica) { try { musica.parar(); meus.parar(); } catch { /* */ } } })),
    grupo('🔔', 'Lembretes e tempo',
      linha('Lembretes de leitura', 'Notificações nos horários de leitura, com a meta do dia.', cfg.lembrete.ativo, async () => { cfg.lembrete.ativo = !cfg.lembrete.ativo; salvar(); await agendarLembrete(); }),
      linha('Tempo com a Bíblia x outros apps', 'Compara o tempo na Bíblia com YouTube, Instagram… e pergunta se o tempo em vídeos (YouTube, Instagram, TikTok, Facebook…) foi com proveito.', cfg.tempoApps.ativo, () => { cfg.tempoApps.ativo = !cfg.tempoApps.ativo; configurarAlertas(); })),
    grupo('🎓', 'Ajuda',
      linha('Tour automático', 'Mostra o tour na primeira vez que você abre cada tela.', cfg.tour.auto, () => { cfg.tour.auto = !cfg.tour.auto; })));
}
function aplicarRecursos() {
  const R = E.config.recursos;
  if (!R.musica) $('#miniMusica') && ($('#miniMusica').hidden = true);
}

// ---------- AJUDA (tudo explicado, com "me leve até lá") ----------
const AJUDA = [
  { ic: '📖', t: 'Ler a Bíblia', x: 'Toque no botão da Bíblia (no meio, embaixo), escolha o livro e o capítulo. Deslize para o lado para mudar de capítulo. No fim do capítulo, toque em "Marcar como lido".', ir: () => irAba('inicio'), tour: 'ler' },
  { ic: '👆', t: 'Selecionar versículos e histórias', x: 'Toque num versículo para selecionar; toque em outros para juntar. Toque no TÍTULO numerado de uma história (01, 02…) para selecionar a história inteira, ou num subtítulo para selecionar só aquele trecho. Embaixo abre a folha com todas as opções.', ir: () => abrir(E.pos.b, E.pos.c), tour: 'selecao' },
  { ic: '✋', t: 'Segurar para abrir as opções', x: 'Segure um versículo (ou o título de uma história): ele fica selecionado e abre: 🎨 Marcar rápido (o app guarda o dia e a hora), ✍️ Anotar (o bloco grande), 🔗 Ligar, 📖 Estudar e 📤 Enviar. Para ler uma anotação, toque no 📝 do versículo.', ir: () => abrir(E.pos.b, E.pos.c), tour: 'ler' },
  { ic: '📎', t: 'Leia junto', x: 'No fim de cada capítulo: os temas que passam por ali, a mesma história em outros livros (Evangelhos; Reis e Crônicas), livros ligados (ex.: Atos fala de Éfeso → Efésios) e versos que se completam. Só a Bíblia, sem comentários.', ir: () => abrir(E.pos.b, E.pos.c) },
  { ic: '🕰️', t: 'Linha do tempo', x: 'Mais → Estudar → Linha do tempo. As histórias da Bíblia em ordem, época por época (Origens, Patriarcas, Êxodo… Igreja). Abre já na época do capítulo que você está lendo (📍). Toque numa história para ver onde a Bíblia fala dela: o relato, a mesma história em outros livros e os livros que a lembram. ✅ mostra o que você já leu.', ir: () => irAba('linha') },
  { ic: '❓', t: 'Por quê? e Estudos', x: 'Toque em Histórias (embaixo) → Por quê? ou Estudos. São as passagens difíceis (ex.: Os amorreus e as nações de Canaã) e os estudos por assunto (sábado, os mortos, o santuário…), só com versículos, na ordem da história. ', ir: () => { navHist = null; histSecao = 'porque'; irAba('historias'); } },
  { ic: '🧩', t: 'Versos conectados', x: 'Mais → Estudar → Versos conectados: versículos que você conectou um ao outro para sempre (diferente do 🔗 Ligar, que junta versos para salvar numa anotação). Para conectar: segure um verso → 📖 Estudar → Parecidos → 🧩 Conectar.', ir: () => irAba('estudos') },
  { ic: '📜', t: 'Histórias', x: 'Botão "Histórias" embaixo. Toque num nome (Noé, Abraão, Moisés, Elias, Ester, Paulo…) e os textos da Bíblia aparecem na ordem dos acontecimentos: um pouco antes, a história e onde a Bíblia volta a falar dele. "Modo leitura" mostra tudo seguido, como na Bíblia; troque a versão no seletor. Em cada trecho: ⇆ compara as versões, 🔗 mostra onde a Bíblia volta a falar disto e 📝 leva para um sermão. Se o nome não estiver na lista, digite: o app acha todos os versículos que citam o nome, em ordem cronológica. Só versículos, nada escrito de fora.', ir: () => { navHist = null; irAba('historias'); } },
  { ic: '🔗', t: 'Ligar as passagens de um sermão', x: 'Ouvindo um sermão ou estudando a semana? Segure o primeiro versículo → 🔗 Ligar. Pronto: a função Ligar fica ativa e aparece a barrinha embaixo. A partir daí é só TOCAR nos versos, em qualquer livro: cada toque liga (o verso fica dourado com 🔗) ou desliga. A barrinha fica guardada mesmo se você fechar o app. ✕ cancela tudo; 💾 Salvar abre o bloco com todos os versos, já com o que você tinha anotado ou marcado neles. Ponha título e descrição (se quiser) e salve: fica em Anotações com dia e hora. Depois dá para marcar todos com uma cor ou compartilhar.', ir: () => irAba('ler') },
  { ic: '✍️', t: 'Anotações: o que eu entendi', x: 'Segure um versículo → ✍️ Anotar. Abre um bloco grande: ponha um título e um subtítulo se quiser (ex.: Sermão que ouvi, Pr. Fulano) e escreva. Para pôr versículos, escreva # e a palavra-chave (ex.: #fé): aparecem 10 versos por vez, toque nos que quer e confirme. Toque em 💾 Salvar (guarda o dia e a hora); o ✕ sai sem salvar. Tocando no 📝 do verso você lê a anotação.', ir: () => irAba('notas') },
  { ic: '🎨', t: 'Marcações', x: 'Mais → Anotações e marcações → Marcações. Segure um versículo e toque numa cor: ele fica marcado com o dia e a hora. Quando você liga versos e salva, as cores entram na anotação também.', ir: () => irAba('rapidas'), tour: 'rapidas' },
  { ic: '🔍', t: 'Procurar na Bíblia', x: 'A lupa lá em cima procura nomes, palavras, histórias e referências, sem internet. Use os filtros (Bíblia toda, Antigo, Novo, livro, lidos e não lidos).', ir: () => irAba('busca'), tour: 'busca' },
  { ic: '📈', t: 'Plano, metas e relatórios', x: 'Em Progresso (embaixo) você cria o plano de leitura (a Bíblia toda, um testamento ou os livros que escolher, ex.: de Atos até Apocalipse), vê a meta do dia, a sequência e os relatórios. Se atrasar, o app redistribui sozinho o que falta pelos dias que sobram e avisa quando estiver muito atrasado. "🔄 Recomeçar de hoje" (no Progresso ou em Ajustes) recalcula a data sem perder o que já leu. No fim, mostra com quantos dias de atraso você terminou e quantas vezes reorganizou.', ir: () => irAba('progresso'), tour: 'progresso' },
  { ic: '✍️', t: 'Bíblia de papel', x: 'Leu na Bíblia de papel? Mais → Li na minha Bíblia, e marque os capítulos.', ir: () => abrirPapel(), tour: 'papel' },
  { ic: '⏱', t: 'Tempo e outros apps', x: 'Mais → Tempo e apps. Compara o tempo com a Bíblia e com YouTube, Instagram… Nos apps de vídeo (YouTube, Instagram, TikTok, Facebook, Kwai…), pergunta se foi com proveito ou sem proveito; dá para dividir com a barrinha.', ir: () => irAba('tempo'), tour: 'tempo' },
  { ic: '🎵', t: 'Música para ler', x: 'Mais → Música para ler. Hinos (piano, órgão, harpa, violino…) ou músicas do seu celular, em sequência ou repetindo.', ir: () => abrirMusica() },
  { ic: '🔔', t: 'Lembretes fortes e widget', x: 'Ajustes → Deixar os lembretes mais fortes → Ativar tudo. Libere as 5 permissões na ordem, até a barra ficar cheia. O lembrete aparece no alto da tela com a imagem do progresso e os botões: 📖 Ler agora (abre no capítulo da vez), 📜 Verso do dia (abre no verso), ⏰ Daqui 30 min e ✅ Já li. A bolinha vermelha no ícone mostra quantos capítulos faltam hoje e sobe se você não ler. Se você só apagar a notificação, ela volta mais tarde. Widget: segure a tela inicial → Widgets → Bíblia Estudo.', ir: () => irAba('ativar') },
  { ic: '🗑', t: 'Apagar com segurança', x: 'Tudo que apaga algo pede para você digitar o nome (ou a palavra mostrada). "Apagar tudo" não apaga os seus sermões.', ir: () => irAba('ajustes') },
  { ic: '💾', t: 'Backup', x: 'Ajustes → Backup → Copiar backup e mande para você mesmo. Ao trocar de celular, use Restaurar backup. Os sermões vão junto.', ir: () => irAba('ajustes') },
  { ic: '🧩', t: 'Ligar e desligar funções', x: 'Ajustes → Funções do app: ligue ou desligue Leia junto, Histórias no versículo, Estudos por assunto, sermões, lembretes, música, tempo e tour. Desligar não apaga nada.', ir: () => { irAba('ajustes'); setTimeout(() => $('#ajFuncoes')?.scrollIntoView({ block: 'start' }), 300); } },
];
function telaAjuda(m) {
  add(m, abasDoGrupo('ajuda'));
  const busca = el('input', { type: 'search', placeholder: '🔎 Procurar uma dúvida', maxlength: 60 });
  const lista = el('div', { class: 'lista-ajuda' });
  const desenhar = () => {
    const q = normal(busca.value.trim());
    lista.replaceChildren(...AJUDA.filter((a) => !q || normal(`${a.t} ${a.x}`).includes(q)).map((a) => el('details', { class: 'cartao ajuda-item' },
      el('summary', {}, el('span', { class: 'item-tour-ic', texto: a.ic }), el('b', { texto: a.t })),
      el('p', { texto: a.x }),
      el('div', { class: 'linha' },
        el('button', { class: 'btn pequeno', onclick: () => a.ir() }, '➜ Me leve até lá'),
        a.tour ? el('button', { class: 'btn pequeno fantasma', onclick: () => comecarTour(a.tour) }, '🎓 Ver o tour') : null,
        null))));
  };
  busca.addEventListener('input', desenhar);
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '❓' }), el('div', {}, el('h2', { texto: 'Ajuda' }),
      el('div', { class: 'suave', texto: 'Toque numa dúvida. "Me leve até lá" abre a tela certa.' }))),
    busca, lista,
    el('button', { class: 'tour-geral', onclick: () => irAba('tour') }, el('span', { class: 'tour-geral-ic', texto: '🎓' }),
      el('span', {}, el('b', { texto: 'Tour na tela' }), el('small', { texto: 'Eu mostro cada parte, com texto e voz' })), el('span', { class: 'seta', texto: '▶' })));
  desenhar();
}

// ---------- TRILHAS: a Bíblia explicando a Bíblia, em ordem da história ----------
// épocas da história bíblica, e a ordem aproximada dos livros/capítulos dentro delas
const EPOCAS = ['Origens', 'Patriarcas', 'Êxodo e deserto', 'Conquista de Canaã', 'Juízes', 'Reino de Davi e Salomão', 'Reino dividido', 'Últimos reis de Judá', 'Exílio na Babilônia', 'Volta do exílio', 'Vida de Jesus', 'Igreja primitiva', 'Profecia do fim'];
// [livro, cap. inicial, cap. final, época, aproximada?] na ordem da história
const CRONO = [[1, 1, 11, 0], [1, 12, 50, 1], [18, 1, 42, 1, 1], [2, 1, 40, 2], [3, 1, 27, 2], [4, 1, 36, 2], [5, 1, 34, 2], [6, 1, 24, 3], [7, 1, 21, 4], [8, 1, 4, 4],
  [13, 1, 9, 5, 1], [9, 1, 31, 5], [10, 1, 24, 5], [13, 10, 29, 5], [19, 1, 150, 5, 1], [11, 1, 11, 5], [14, 1, 9, 5], [20, 1, 31, 5, 1], [22, 1, 8, 5, 1], [21, 1, 12, 5, 1],
  [11, 12, 22, 6], [14, 10, 28, 6], [12, 1, 17, 6], [32, 1, 4, 6], [30, 1, 9, 6], [28, 1, 14, 6], [29, 1, 3, 6, 1], [23, 1, 66, 6], [33, 1, 7, 6],
  [12, 18, 25, 7], [14, 29, 36, 7], [34, 1, 3, 7], [36, 1, 3, 7], [35, 1, 3, 7], [31, 1, 1, 7, 1], [24, 1, 52, 7], [25, 1, 5, 7],
  [27, 1, 12, 8], [26, 1, 48, 8], [15, 1, 6, 9], [37, 1, 2, 9], [38, 1, 14, 9], [17, 1, 10, 9], [15, 7, 10, 9], [16, 1, 13, 9], [39, 1, 4, 9],
  [40, 1, 28, 10], [41, 1, 16, 10], [42, 1, 24, 10], [43, 1, 21, 10], [44, 1, 28, 11], [59, 1, 5, 11], [48, 1, 6, 11], [52, 1, 5, 11], [53, 1, 3, 11], [46, 1, 16, 11], [47, 1, 13, 11], [45, 1, 16, 11],
  [49, 1, 6, 11], [51, 1, 4, 11], [57, 1, 1, 11], [50, 1, 4, 11], [54, 1, 6, 11], [56, 1, 3, 11], [60, 1, 5, 11], [55, 1, 4, 11], [61, 1, 3, 11], [58, 1, 13, 11], [65, 1, 1, 11], [62, 1, 5, 11], [63, 1, 1, 11], [64, 1, 1, 11], [66, 1, 22, 12]];
function cronoDe(b, c) {
  for (let i = 0; i < CRONO.length; i++) { const [lb, c1, c2, ep, ap] = CRONO[i]; if (lb === b && c >= c1 && c <= c2) return { ordem: i * 1000 + c, ep, ap: !!ap }; }
  return { ordem: 99e6, ep: 12, ap: true };
}
let TRILHAS = null, navTrilha = null;
async function carregarTrilhas() { if (!TRILHAS) TRILHAS = (await json('data/trilhas.json')) || []; return TRILHAS; }
// povos e grupos que viram trilha mesmo escritos em minúscula
const POVOS = ['amorreus', 'cananeus', 'heteus', 'jebuseus', 'ferezeus', 'heveus', 'girgaseus', 'filisteus', 'moabitas', 'amonitas', 'edomitas', 'amalequitas', 'midianitas', 'assírios', 'babilônios', 'caldeus', 'egípcios', 'persas', 'medos', 'samaritanos', 'fariseus', 'saduceus', 'levitas', 'gentios', 'gibeonitas', 'queneus', 'sírios', 'etíopes', 'romanos', 'gregos', 'nazireu', 'publicanos', 'escribas', 'herodianos'];
let NOMES_SET = null;
async function trilhasDoCapitulo(b, c) {
  const ts = await carregarTrilhas();
  return ts.filter((t) => (t.tipo !== 'doutrina' || E.config.recursos.doutrina) && t.s.some(([sb, sc]) => sb === b && sc === c));
}
// procura um nome/povo na Bíblia inteira (só conta se o texto realmente cita a palavra)
// sugestões por tema: os versos que falam da palavra, os mais diretos primeiro (palavra exata, Novo Testamento, Salmos/Provérbios, versos curtos)
async function sugerirPorTema(termo, max = 12) {
  const n = normal(termo), formas = new Set(formasPalavra(n));
  const reExata = new RegExp(`(^|[^a-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`), re = new RegExp(`(^|[^a-z0-9])${reFormas([...formas])}`);
  const out = [];
  for (let b = 1; b <= 66; b++) {
    const d = await json(`data/v/${E.config.versao}/${b}.json`); if (!d) continue;
    d.forEach((cap, ci) => cap.forEach((t, vi) => {
      const nt = normal(t); if (!re.test(nt)) return;
      const nota = (reExata.test(nt) ? 3 : 0) + (b >= 40 ? 1.5 : 0) + ([19, 20, 23].includes(b) ? 0.8 : 0) + Math.max(0, 1.2 - t.length / 200) + (nt.split(n).length - 2) * 0.6;
      out.push({ b, c: ci + 1, v: vi + 1, nota });
    }));
  }
  return out.sort((a, z) => z.nota - a.nota || a.b - z.b).slice(0, max);
}
async function versosComTermo(termo) {
  const formas = new Set(formasPalavra(normal(termo)));
  const n = normal(termo); if (n.endsWith('eus')) formas.add(n.slice(0, -3) + 'eos'); if (n.endsWith('eos')) formas.add(n.slice(0, -3) + 'eus');
  const re = new RegExp(`(^|[^a-z0-9])${reFormas([...formas])}`);
  const out = [];
  for (let b = 1; b <= 66; b++) {
    const d = await json(`data/v/${E.config.versao}/${b}.json`); if (!d) continue;
    d.forEach((cap, ci) => cap.forEach((t, vi) => { if (re.test(normal(t))) out.push([b, ci + 1, vi + 1, vi + 1, '']); }));
  }
  return out;
}
function abrirTrilha(alvo) { abrirHistoria(alvo.id ? { trilha: alvo.id } : { termo: alvo.termo }); }
async function telaTrilhas(m) { aba = 'historias'; navHist = navTrilha?.id ? { trilha: navTrilha.id } : navTrilha?.termo ? { termo: navTrilha.termo } : null; navTrilha = null; document.querySelectorAll('#abas button').forEach((b) => b.classList.toggle('ativa', b.dataset.aba === 'historias')); return telaHistorias(m); }
async function telaTrilhaAberta(m) {
  const nt = navHist.trilha, t = (await carregarTrilhas()).find((x) => x.id === nt);
  if (!t) { navHist = null; return telaHistorias(m); }
  const cronologica = navHist.ordem !== 'estudo';
  const lista = t.s.map((p, i) => ({ p, i, cr: cronoDe(p[0], p[1]) }));
  if (cronologica) lista.sort((a, b) => a.cr.ordem - b.cr.ordem || a.p[2] - b.p[2] || a.i - b.i);
  const ver = histVersao && VERSOES[histVersao] ? histVersao : E.config.versao;
  const corpo = el('div', { class: 'hist-trilha' });
  let ep = -1, n = 0;
  for (const { p, cr } of lista) {
    if (cronologica && cr.ep !== ep) { ep = cr.ep; corpo.append(el('div', { class: 'hist-epoca', texto: EPOCAS[ep] })); }
    const [b, c, v1, v2] = p; n++;
    const caixa = el('div', { class: 'hist-passo anima-cartao', style: `--i:${Math.min(n, 12)}` },
      el('div', { class: 'entre' }, el('button', { class: 'fav-ref', onclick: () => abrir(b, c, v1) }, `📖 ${nomeRef(b, c, v1, v2)}`), cr.ap && cronologica ? el('small', { class: 'suave', texto: 'época aprox.' }) : null),
      el('div', { class: 'hist-txt', texto: '…' }));
    trechoFormatado(ver, b, c, v1, c, v2).then((tx) => caixa.lastChild.replaceWith(tx)).catch(() => { caixa.lastChild.textContent = '(não está nesta versão)'; });
    corpo.append(caixa);
  }
  add(m, el('div', { class: 'hist-barra' },
      el('button', { class: 'btn pequeno fantasma', onclick: () => { if (pilha.length && pilha[pilha.length - 1]?.aba === 'historias' && !pilha[pilha.length - 1]?.navHist) voltar(); else { navHist = null; render(); window.scrollTo(0, 0); } } }, '‹ Todas as histórias'),
      el('button', { class: 'btn pequeno fantasma', onclick: () => { navHist = { ...navHist, ordem: cronologica ? 'estudo' : 'crono' }; render(); } }, cronologica ? '📚 Ordem do estudo' : '🕰️ Ordem da história')),
    el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: t.tipo === 'doutrina' ? '📜' : '❓' }), el('div', {}, el('h2', { texto: t.t }), el('div', { class: 'suave', texto: `${lista.length} passagens · só versículos` }))),
    corpo, avisoPapel());
}
// ---------- ESTUDAR: Linha do tempo · Trilhas · Versos conectados (um lugar só) ----------
const GRUPOS_ABA = {
  estudar: [['linha', '🕰️ Linha do tempo'], ['estudos', '🧩 Versos conectados']],
  anotacoes: [['notas', '✍️ Anotações'], ['rapidas', '🎨 Marcações']],
  ajuda: [['ajuda', '❓ Ajuda'], ['tour', '🎓 Tour']],
};
function abasDoGrupo(nome) {
  const on = (id) => aba === id;
  return el('div', { class: 'abas-grupo seg', role: 'tablist' }, ...GRUPOS_ABA[nome].map(([id, rot]) => el('button', { class: on(id) ? 'ativa' : '', role: 'tab', 'aria-selected': on(id) ? 'true' : 'false',
    onclick: () => { if (on(id)) return; navTrilha = null; navMarca = null; navSermao = null; irAba(id, { semPilha: true }); } }, rot)));
}
function dicaLocal(texto) { return el('p', { class: 'dica-local', texto: `💡 ${texto}` }); }
async function telaLinha(m) {
  const hs = [...(await carregarHistorias().catch(() => []))];
  const aqui = cronoDe(E.pos.b, E.pos.c).ep;
  const lista = hs.map((h) => ({ h, cr: cronoDe(h.b, h.c) })).sort((a, b) => a.cr.ordem - b.cr.ordem || a.h.v - b.h.v);
  const lido = (h) => { for (let c = h.c; c <= (h.c2 || h.c); c++) if (!E.lidos[`${h.b}.${c}`]) return false; return true; };
  const corpo = el('div', { class: 'trilha linha-tempo' });
  for (let ep = 0; ep < EPOCAS.length; ep++) {
    const doEp = lista.filter((x) => x.cr.ep === ep); if (!doEp.length) continue;
    const feitos = doEp.filter((x) => lido(x.h)).length;
    const grupo = el('div', { class: 'trilha-epoca' });
    corpo.append(el('details', { class: 'trilha-grupo' + (ep === aqui ? ' aqui' : ''), id: `ep${ep}`, open: ep === aqui ? '' : null },
      el('summary', {}, el('b', { texto: EPOCAS[ep] }), el('span', { class: 'suave', texto: ` · ${doEp.length} histórias${feitos ? ` · ✅ ${feitos}` : ''}` }), ep === aqui ? el('span', { class: 'selo aqui', texto: '📍 você está aqui' }) : null), grupo));
    for (const { h, cr } of doEp) {
      const det = el('div', { class: 'lt-onde' });
      const item = el('details', { class: 'lt-hist' }, el('summary', {}, el('span', { texto: lido(h) ? '✅' : '•' }), el('b', { texto: h.n }), el('small', { class: 'suave', texto: ` ${nomeRef(h.b, h.c, h.v)}${cr.ap ? ' · época aprox.' : ''}` })), det);
      item.addEventListener('toggle', () => { if (item.open && !det.childElementCount) ondeFala(h, det); });
      grupo.append(item);
    }
  }
  add(m, abasDoGrupo('estudar'),
    el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '🕰️' }), el('div', {}, el('h2', { texto: 'Linha do tempo da Bíblia' }),
      el('div', { class: 'suave', texto: 'As histórias em ordem, época por época, e onde a Bíblia fala de cada uma' }))),
    dicaLocal('Toque numa época para abrir. Toque numa história para ver onde a Bíblia fala dela; toque na referência para ler, e o voltar traz você aqui. ✅ = você já leu.'),
    corpo);
  setTimeout(() => $(`#ep${aqui}`)?.scrollIntoView({ block: 'start' }), 120);
}
async function ondeFala(h, caixa) {
  const fim = { c: h.c2 || h.c, v: h.v2 || h.v };
  const chip = (b, c, v, v2, rot) => el('button', { class: 'tag-ref', onclick: () => abrir(b, c, v) }, rot || nomeRef(b, c, v, v2));
  const linhas = [el('div', { class: 'lt-linha' }, el('small', { class: 'suave', texto: '📖 O relato:' }), chip(h.b, h.c, h.v, h.c === fim.c ? fim.v : 0, `${nomeRef(h.b, h.c, h.v)}${fim.c !== h.c || fim.v !== h.v ? ` a ${fim.c !== h.c ? `${fim.c}:` : ''}${fim.v}` : ''}`))];
  const par = [];
  for (const p of PARALELOS || []) {
    if (!p.p.some(([pb, c1, , c2]) => pb === h.b && c1 <= fim.c && c2 >= h.c)) continue;
    for (const [pb, c1, v1] of p.p) if (pb !== h.b && !par.some((x) => x[0] === pb && x[1] === c1)) par.push([pb, c1, v1]);
  }
  if (par.length) linhas.push(el('div', { class: 'lt-linha' }, el('small', { class: 'suave', texto: '📚 A mesma história em:' }), ...par.slice(0, 6).map(([b, c, v]) => chip(b, c, v))));
  // outros livros que lembram esta história (referências cruzadas da própria Bíblia)
  const xref = (await json(`data/xref/${h.b}.json`)) || {}, conta = new Map();
  for (const [kv, l] of Object.entries(xref)) {
    const [c, v] = kv.split('.').map(Number);
    if (c < h.c || c > fim.c || (c === h.c && v < h.v) || (c === fim.c && v > fim.v)) continue;
    for (const [xb, xc, xv, xv2] of l) { if (xb === h.b || par.some((p) => p[0] === xb && p[1] === xc)) continue; const k = `${xb}.${xc}.${xv}`; const o = conta.get(k) || { b: xb, c: xc, v: xv, v2: xv2 || xv, n: 0 }; o.n++; conta.set(k, o); }
  }
  const lembra = [...conta.values()].sort((a, b) => b.n - a.n || cronoDe(a.b, a.c).ordem - cronoDe(b.b, b.c).ordem).slice(0, 6);
  if (lembra.length) linhas.push(el('div', { class: 'lt-linha' }, el('small', { class: 'suave', texto: '🔗 Outros livros que lembram:' }), ...lembra.map((o) => chip(o.b, o.c, o.v, o.v2))));
  if (E.config.recursos.trilhas) {
    const ts = (await carregarTrilhas()).filter((t) => (t.tipo !== 'doutrina' || E.config.recursos.doutrina) && t.s.some(([sb, sc]) => sb === h.b && sc >= h.c && sc <= fim.c));
    if (ts.length) linhas.push(el('div', { class: 'lt-linha' }, el('small', { class: 'suave', texto: '📜 Temas:' }), ...ts.map((t) => el('button', { class: 'tag-ref', onclick: () => abrirTrilha({ id: t.id }) }, t.t))));
  }
  caixa.replaceChildren(...linhas);
}
// subtítulo (ex.: "O primeiro dia"): toque seleciona só aquele trecho; segurar abre as opções
function tituloSel(tag, titulo) {
  const h = el(tag, { class: 'titulo-secao toca', role: 'button', tabindex: '0', 'aria-label': `Selecionar o trecho: ${titulo}`, onclick: () => selecionarSecao(h) }, titulo);
  segurar(h, () => { palavraSegurada = null; selecionarSecao(h, true); });
  return h;
}
function versosDoTitulo(t) {
  if (t.tagName === 'SECTION') return [...t.querySelectorAll('.vers[data-v]')].map((x) => +x.dataset.v);
  const raiz = t.closest('section') || t.parentElement;
  const tudo = [...raiz.querySelectorAll('.titulo-secao, .vers[data-v]')];
  const out = [];
  for (let i = tudo.indexOf(t) + 1; i < tudo.length; i++) { const x = tudo[i]; if (x.classList.contains('titulo-secao')) break; out.push(+x.dataset.v); }
  return [...new Set(out)];
}
// selecionar a história inteira pelo título da caixinha
function selecionarSecao(sec, forcar) {
  const vs = versosDoTitulo(sec).filter(Boolean);
  if (!vs.length) return;
  const { b, c } = E.pos;
  const todos = selec && selec.b === b && selec.c === c && vs.every((v) => selec.vs.includes(v));
  if (todos && !forcar) { selec.vs = selec.vs.filter((v) => !vs.includes(v)); vs.forEach((v) => document.getElementById(`v${v}`)?.classList.remove('sel')); if (!selec.vs.length) selec = null; }
  else {
    if (!selec || selec.b !== b || selec.c !== c) { document.querySelectorAll('.vers.sel').forEach((x) => x.classList.remove('sel')); selec = { b, c, vs: [] }; }
    for (const v of vs) if (!selec.vs.includes(v)) selec.vs.push(v);
    selec.vs.sort((x, y) => x - y); vs.forEach((v) => document.getElementById(`v${v}`)?.classList.add('sel'));
  }
  if (E.config.vibrar && navigator.vibrate) try { navigator.vibrate(10); } catch { /* */ }
  mostrarBarraSel();
}
function selecionarCapitulo() {
  const vs = [...document.querySelectorAll('#conteudo .vers[data-v]')].map((x) => +x.dataset.v).filter(Boolean);
  if (!vs.length) return;
  selec = { b: E.pos.b, c: E.pos.c, vs: [...new Set(vs)].sort((x, y) => x - y) };
  vs.forEach((v) => document.getElementById(`v${v}`)?.classList.add('sel'));
  mostrarBarraSel();
}

// ---------- HISTÓRIAS: a vida de cada personagem, só com versículos, em ordem dos acontecimentos ----------
let PERSONAGENS = null, navHist = null, histVersao = null, histLeitura = false;
async function carregarPersonagens() { if (!PERSONAGENS) PERSONAGENS = (await json('data/personagens.json')) || { grupos: [], pessoas: [] }; return PERSONAGENS; }
const FASES = ['Antes', 'A história', 'Depois: onde a Bíblia volta a falar'];
function ehNomeBiblico(q) {
  const t = normal(String(q).trim()); if (!t || t.split(/\s+/).length > 2) return false;
  return !!(PERSONAGENS?.pessoas.some((x) => normal(x.n).split(/[ ,]+/).includes(t) || normal(x.b) === t) || NOMES_SET?.has(t));
}
async function prepararNomes() { await carregarPersonagens().catch(() => {}); if (!NOMES_SET) NOMES_SET = new Set(((await json('data/nomes.json')) || []).map((n) => normal(n))); }
function abrirHistoria(alvo) { empilhar(); navHist = alvo; histLeitura = false; aba = 'historias'; irAba('historias', { semPilha: true }); }
let histSecao = 'pessoas';
const INICIAIS_COR = ['#a8722a', '#5a7d4f', '#2f5d7c', '#6b5b95', '#b0553a', '#3f7a74', '#8a6d1f', '#8b3a52'];
function cartaoPessoa(p, i, onclick) {
  const ini = (p.n || '?').trim()[0].toUpperCase(), cor = INICIAIS_COR[[...p.n].reduce((s, ch) => s + ch.charCodeAt(0), 0) % INICIAIS_COR.length];
  return el('button', { class: 'cartao-hist anima-cartao', style: `--i:${Math.min(i, 14)}`, onclick },
    el('span', { class: 'hist-ini', style: `background:${cor}`, texto: ini }),
    el('span', { class: 'hist-nome', texto: p.n }),
    p.p ? el('small', { class: 'suave', texto: `${p.p.length} passagens` }) : el('small', { class: 'suave', texto: 'procurar na Bíblia' }));
}
function cartaoTema(t, i, onclick) {
  return el('button', { class: 'cartao-tema anima-cartao', style: `--i:${Math.min(i, 14)}`, onclick },
    el('span', { class: 'tema-ic', texto: t.tipo === 'doutrina' ? '📜' : '❓' }),
    el('span', { class: 'tema-txt' }, el('b', { texto: t.t }), el('small', { class: 'suave', texto: `${t.s.length} passagens, só versículos` })),
    el('span', { class: 'tema-seta', texto: '›' }));
}
async function telaHistorias(m) {
  if (navHist?.trilha) return telaTrilhaAberta(m);
  if (navHist) return telaHistoriaAberta(m);
  const [{ grupos, pessoas }, ts] = await Promise.all([carregarPersonagens(), carregarTrilhas().catch(() => [])]);
  const busca = el('input', { type: 'search', placeholder: 'Procurar um nome (ex.: Elias, Ana, Gideão)', maxlength: 40 });
  const ir = () => {
    const q = busca.value.trim(); if (q.length < 2) return aviso('Digite um nome');
    const p = pessoas.find((x) => normal(x.n).split(/[ ,]+/).includes(normal(q)) || normal(x.b) === normal(q));
    const t = ts.find((x) => normal(x.t).includes(normal(q)));
    abrirHistoria(p ? { id: p.id } : t ? { trilha: t.id } : { termo: q });
  };
  busca.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') ir(); });
  const minhas = (E.historias || []).filter((t) => !pessoas.some((p) => normal(p.b) === normal(t)));
  const porque = ts.filter((t) => t.tipo === 'contexto'), estudos = E.config.recursos.doutrina ? ts.filter((t) => t.tipo === 'doutrina') : [];
  const secoes = [['pessoas', '👤 Pessoas'], ['porque', '❓ Por quê?'], ...(estudos.length ? [['estudos', '📜 Estudos']] : [])];
  if (!secoes.some(([id]) => id === histSecao)) histSecao = 'pessoas';
  const corpo = el('div', { class: 'hist-corpo' });
  if (histSecao === 'pessoas') {
    if (minhas.length) corpo.append(el('details', { class: 'hist-caixa anima-cartao', open: '' }, el('summary', {}, el('b', { texto: '🔎 Que você procurou' }), el('span', { class: 'selo', texto: minhas.length })),
      el('div', { class: 'grade-hist' }, ...minhas.map((t, i) => cartaoPessoa({ n: t }, i, () => abrirHistoria({ termo: t }))))));
    grupos.forEach((g, gi) => {
      const ps = pessoas.filter((p) => p.g === g); if (!ps.length) return;
      corpo.append(el('details', { class: 'hist-caixa anima-cartao', style: `--i:${Math.min(gi, 10)}`, open: gi < 2 ? '' : null },
        el('summary', {}, el('b', { texto: g }), el('span', { class: 'selo', texto: ps.length })),
        el('div', { class: 'grade-hist' }, ...ps.map((p, i) => cartaoPessoa(p, i, () => abrirHistoria({ id: p.id }))))));
    });
  } else {
    const lista = histSecao === 'porque' ? porque : estudos;
    corpo.append(dicaLocal(histSecao === 'porque' ? 'Passagens difíceis: a própria Bíblia mostra o porquê, só com versículos, na ordem da história.' : 'Assuntos estudados verso a verso, só com a Bíblia.'),
      ...lista.map((t, i) => cartaoTema(t, i, () => abrirHistoria({ trilha: t.id }))));
  }
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '📜' }), el('div', {}, el('h2', { texto: 'Histórias da Bíblia' }),
      el('div', { class: 'suave', texto: 'Pessoas, porquês e estudos: só versículos, na ordem dos acontecimentos' }))),
    el('div', { class: 'linha' }, busca, el('button', { class: 'btn pequeno', onclick: ir }, 'Abrir')),
    el('div', { class: 'abas-grupo seg' }, ...secoes.map(([id, rot]) => el('button', { class: histSecao === id ? 'ativa' : '', onclick: () => { if (histSecao !== id) { histSecao = id; render(); } } }, rot))),
    corpo);
}
async function passagensDaHistoria() {
  if (navHist.id) {
    const p = (await carregarPersonagens()).pessoas.find((x) => x.id === navHist.id);
    return p ? { titulo: p.n, ps: p.p.map(([b, c1, v1, c2, v2, f]) => ({ b, c1, v1, c2, v2, f })) } : null;
  }
  // nome que não está na lista: o app acha todos os versículos que citam o nome e põe em ordem cronológica
  const vs = (await versosComTermo(navHist.termo)).map(([b, c, v]) => ({ b, c, v, o: cronoDe(b, c).ordem }));
  vs.sort((x, y) => x.o - y.o || x.v - y.v);
  const ps = [];
  for (const x of vs) { const u = ps[ps.length - 1]; if (u && u.b === x.b && u.c2 === x.c && x.v <= u.v2 + 2) u.v2 = x.v; else ps.push({ b: x.b, c1: x.c, v1: x.v, c2: x.c, v2: x.v, f: 1 }); }
  if (ps.length) { const t = navHist.termo.trim(); E.historias = [t, ...(E.historias || []).filter((x) => normal(x) !== normal(t))].slice(0, 40); salvar(); }
  return { titulo: navHist.termo, ps, auto: true };
}
const refPassagem = (p) => (p.c1 === p.c2 ? (p.v1 === 1 && p.v2 === (livro(p.b).caps[p.c1 - 1]) ? `${livro(p.b).nome} ${p.c1}` : nomeRef(p.b, p.c1, p.v1, p.v2)) : `${nomeRef(p.b, p.c1, p.v1)} a ${p.c2}:${p.v2}`);
// texto de um trecho com o mesmo visual da leitura: caixinhas numeradas, subtítulos, parágrafos e números dos versículos
async function trechoFormatado(ver, b, c1, v1, c2, v2) {
  const cfg = E.config, est = await json(`data/estrutura/${b}.json`), titulos = cfg.titulos ? est?.t || {} : {}, paras = new Set(est?.p || []);
  const texto = el('div', { class: `texto estilo-${cfg.estilo} esp-${cfg.espaco} fonte-${cfg.fonte} alinhar-${cfg.alinhar}${cfg.numeros ? '' : ' sem-numeros'} texto-hist` });
  let caixa = texto, bloco = null, nSec = 0;
  const novaSecao = (titulo, sub) => {
    if (cfg.estilo === 'secoes' && (!sub || caixa === texto)) {
      nSec++; caixa = el('section', { class: 'secao' }, el('div', { class: 'secao-topo' }, el('span', { class: 'secao-num', texto: String(nSec).padStart(2, '0') }), el('h3', { class: 'secao-nome', texto: titulo })));
      texto.append(caixa);
    } else caixa.append(el(sub ? 'h4' : 'h3', { class: 'titulo-secao' }, titulo));
    bloco = null;
  };
  for (let c = c1; c <= c2; c++) {
    const cap = await capitulo(ver, b, c); if (!cap) continue;
    const ini = c === c1 ? v1 : 1, fim = c === c2 ? Math.min(v2, cap.length) : cap.length;
    if (c2 > c1) { texto.append(el('div', { class: 'hist-cap', texto: `${livro(b).nome} ${c}` })); caixa = texto; bloco = null; }
    for (let v = ini; v <= fim; v++) {
      const t = cap[v - 1]; if (!t) continue;
      const tit = titulos[`${c}.${v}`];
      if (tit) for (const [nome, sub] of tit) novaSecao(nome, sub);
      else if (v === ini && cfg.estilo === 'secoes' && caixa === texto) {
        // começo no meio de uma história: usa o título da seção anterior
        const ant = Object.entries(titulos).filter(([k]) => { const [kc, kv] = k.split('.').map(Number); return kc === c && kv < v; }).sort((a, z) => +z[0].split('.')[1] - +a[0].split('.')[1])[0];
        novaSecao(ant ? (ant[1].filter((x) => !x[1])[0] || ant[1][0])[0] : `${livro(b).nome} ${c}`);
      }
      if (cfg.estilo === 'linhas' || !bloco || ((cfg.estilo === 'paragrafos' || cfg.estilo === 'secoes') && paras.has(`${c}.${v}`) && v > ini)) { bloco = el('p', { class: 'par-texto' }); caixa.append(bloco); }
      bloco.append(el('span', { class: 'vers', 'data-v': v, onclick: () => abrir(b, c, v) }, el('sup', { texto: v }), t), ' ');
    }
  }
  return texto;
}
async function telaHistoriaAberta(m) {
  const ver = histVersao && VERSOES[histVersao] ? histVersao : E.config.versao;
  add(m, el('p', { class: 'suave', texto: '📜 Juntando os textos…' }));
  const h = await passagensDaHistoria(); m.replaceChildren();
  if (!h) { navHist = null; return telaHistorias(m); }
  const selVer = el('select', { 'aria-label': 'Versão' }, ...Object.entries(VERSOES).map(([k, v]) => el('option', { value: k, selected: k === ver ? '' : null }, v.curta || k)));
  selVer.addEventListener('change', () => { histVersao = selVer.value; render(window.scrollY); });
  const corpo = el('div', { class: histLeitura ? 'hist-leitura' : 'hist-lista' });
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '📜' }), el('div', {}, el('h2', { texto: h.titulo }),
      el('div', { class: 'suave', texto: `${h.ps.length} trechos da Bíblia${h.auto ? ', em ordem cronológica (todos os versos que citam o nome)' : ', na ordem dos acontecimentos'}` }))),
    el('div', { class: 'linha hist-barra' },
      el('button', { class: 'btn pequeno fantasma', onclick: () => { if (pilha.length && pilha[pilha.length - 1]?.aba === 'historias' && !pilha[pilha.length - 1]?.navHist) voltar(); else { navHist = null; histLeitura = false; render(); window.scrollTo(0, 0); } } }, '‹ Todas as histórias'),
      el('button', { class: 'btn pequeno' + (histLeitura ? '' : ' fantasma'), onclick: () => { histLeitura = !histLeitura; render(); } }, histLeitura ? '📋 Ver lista' : '📖 Modo leitura'),
      el('label', { class: 'linha-mini' }, el('small', { texto: 'Versão ' }), selVer)),
    h.ps.length ? corpo : el('p', { texto: 'Nenhum versículo cita este nome nesta versão. Tente outra grafia ou outra versão.' }));
  let fase = -1;
  for (const p of h.ps) {
    if (!h.auto && p.f !== fase) { fase = p.f; corpo.append(el('div', { class: 'hist-fase', texto: FASES[fase] })); }
    const texto = el('div', { class: 'hist-texto' });
    const extra = el('div');
    const cartao = el('div', { class: 'hist-trecho' },
      el('div', { class: 'entre' }, el('button', { class: 'fav-ref', onclick: () => abrir(p.b, p.c1, p.v1) }, `📖 ${refPassagem(p)}`),
        el('span', { class: 'linha-mini' },
          el('button', { class: 'link', 'aria-label': 'Comparar versões', onclick: () => compararTrecho(p, extra) }, '⇆'),
          el('button', { class: 'link', 'aria-label': 'Onde a Bíblia volta a falar disto', onclick: () => voltaAFalar(p, extra) }, '🔗'),
          E.config.recursos.sermoes ? el('button', { class: 'link', 'aria-label': 'Levar para um sermão', onclick: () => levarPassagemAoSermao(p) }, '🎤') : null)),
      texto, extra);
    corpo.append(cartao);
    const nVs = p.c1 === p.c2 ? p.v2 - p.v1 + 1 : 99;
    if (histLeitura || nVs <= 3) texto.append(await trechoFormatado(ver, p.b, p.c1, p.v1, p.c2, p.v2));
    else {
      const vs = await trecho(ver, p.b, p.c1, p.v1, p.c1, p.v1);
      texto.append(el('span', { class: 'hist-v' }, el('sup', { texto: vs[0]?.v ?? '' }), ` ${vs[0]?.t || '(não está nesta versão)'} `),
        el('button', { class: 'link', onclick: async (ev) => { ev.currentTarget.remove(); texto.replaceChildren(await trechoFormatado(ver, p.b, p.c1, p.v1, p.c2, p.v2)); } }, '… ler o trecho todo'));
    }
    if (!document.body.contains(corpo)) return; // a pessoa saiu da tela
  }
  corpo.append(avisoPapel());
}
async function compararTrecho(p, caixa) {
  if (caixa.dataset.modo === 'cmp') { caixa.replaceChildren(); caixa.dataset.modo = ''; return; }
  caixa.dataset.modo = 'cmp';
  const LIM = 12, v2 = p.c1 === p.c2 ? Math.min(p.v2, p.v1 + LIM - 1) : null;
  caixa.replaceChildren(el('div', { class: 'lj-grupo', texto: `⇆ Nas versões do app${(p.c1 !== p.c2 || p.v2 > v2) ? ` (os ${LIM} primeiros versículos)` : ''}` }));
  for (const [k, v] of Object.entries(VERSOES)) {
    const vs = (await trecho(k, p.b, p.c1, p.v1, p.c1, v2 || Math.min(livro(p.b).caps[p.c1 - 1], p.v1 + LIM - 1))).filter((x) => x.t);
    if (!vs.length) continue;
    caixa.append(el('div', { class: 'cmp-ver' }, el('b', { texto: v.curta || k }), el('p', { class: v.original ? 'original' : '', texto: vs.map((x) => `${x.v} ${x.t}`).join(' ') })));
  }
}
async function voltaAFalar(p, caixa) {
  if (caixa.dataset.modo === 'volta') { caixa.replaceChildren(); caixa.dataset.modo = ''; return; }
  caixa.dataset.modo = 'volta';
  const xref = (await json(`data/xref/${p.b}.json`)) || {}, conta = new Map();
  for (const [kv, l] of Object.entries(xref)) {
    const [c, v] = kv.split('.').map(Number);
    if (c < p.c1 || c > p.c2 || (c === p.c1 && v < p.v1) || (c === p.c2 && v > p.v2)) continue;
    for (const [xb, xc, xv, xv2] of l) { if (xb === p.b) continue; const k = `${xb}.${xc}.${xv}`; const o = conta.get(k) || { b: xb, c: xc, v: xv, v2: xv2 || xv, n: 0 }; o.n++; conta.set(k, o); }
  }
  const lista = [...conta.values()].sort((a, b) => b.n - a.n).slice(0, 8).sort((a, b) => cronoDe(a.b, a.c).ordem - cronoDe(b.b, b.c).ordem);
  caixa.replaceChildren(el('div', { class: 'lj-grupo', texto: '🔗 Onde a Bíblia volta a falar disto' }));
  if (!lista.length) { caixa.append(el('p', { class: 'suave pequeno', texto: 'Nenhuma ligação gravada para este trecho.' })); return; }
  for (const o of lista) {
    const t = await trecho(E.config.versao, o.b, o.c, o.v, o.c, o.v2);
    caixa.append(el('div', { class: 'volta-item' }, el('button', { class: 'fav-ref', onclick: () => abrir(o.b, o.c, o.v) }, nomeRef(o.b, o.c, o.v, o.v2)), el('p', { texto: t.map((x) => x.t).join(' ') })));
  }
}
function levarPassagemAoSermao(p) {
  const ks = [];
  for (let c = p.c1; c <= p.c2; c++) { const a = c === p.c1 ? p.v1 : 1, z = c === p.c2 ? p.v2 : livro(p.b).caps[c - 1]; ks.push(chaveSel(p.b, c, Array.from({ length: Math.min(60, z - a + 1) }, (_, i) => a + i))); }
  levarAoSermao(ks, true);
}

// ---------- LEMBRETES FORTES (notificação grande, botões, número na bolinha, widget) ----------
const Lembrete = registerPlugin('Lembrete');
const Decorar = nativo ? registerPlugin('Decorar') : null; // aviso por cima de outros apps
const Papel = nativo ? registerPlugin('Papel') : null; // papel de parede com o verso
async function enviarEstadoLembrete() {
  if (!nativo) return;
  try {
    const st = estadoPlano(), r = E.plano ? contaPlano(E.plano.escopo, E.plano.porDia) : null;
    const prox = E.plano ? sugestoes(3).ordem : [];
    const ksD = await listaDoDia(), xv = lerSel(ksD[0] || `${E.pos.b}.${E.pos.c}.${E.pos.v}`);
    const vt = (await textoSel(E.config.versao, xv.b, xv.c, xv.vs)).map((y) => y.t).join(' ');
    const estado = {
      plano: !!(E.plano && st && st.faltamTotal), resta: st ? st.resta : 0, porDia: E.plano?.porDia || 1, meta: st ? st.meta : 0, faltamTotal: st ? st.faltamTotal : 0,
      pct: r ? Math.round(r.lidos / Math.max(1, r.total) * 100) : 0, seq: sequencia(), hoje: st ? st.hoje : 0, data: hojeStr(),
      sugestao: prox.map(([b, c]) => `${livro(b).abrev} ${c}`).join(', '), capB: prox[0] ? String(prox[0][0]) : '', capC: prox[0] ? String(prox[0][1]) : '',
      lerDestino: prox[0] ? `ler:${prox[0][0]}.${prox[0][1]}` : `ler:${E.pos.b}.${E.pos.c}`,
      verso: vt ? `${vt.slice(0, 120)} (${nomeSel(xv.b, xv.c, xv.vs)})` : '', versoDestino: `ler:${xv.b}.${xv.c}.${xv.vs[0]}`,
      continuar: `${livro(E.pos.b).nome} ${E.pos.c}`, plano_nome: E.plano ? infoEscopo(E.plano.escopo)?.nome || 'plano' : '',
    };
    await Lembrete.salvar({ ativo: !!E.config.lembrete.ativo, horas: horasLembrete(), estado });
  } catch { /* sem o plugin nativo */ }
}
async function aplicarFilaLembrete() {
  if (!nativo) return;
  try {
    const { fila } = await Lembrete.pegarFila();
    let n = 0;
    for (const x of fila || []) {
      const m = String(x?.lido || '').match(/^(\d{1,2})\.(\d{1,3})$/); if (!m) continue;
      const b = +m[1], c = +m[2]; if (!livro(b) || c > livro(b).caps.length || E.lidos[`${b}.${c}`]) continue;
      E.lidos[`${b}.${c}`] = Math.min(Date.now(), +x.em || Date.now()); E.dias[hojeStr(new Date(+x.em || Date.now()))] = 1; n++;
    }
    if (n) { salvar(); render(); aviso(`✅ ${n} capítulo(s) marcado(s) pela notificação`); }
  } catch { /* */ }
}
// ---------- ATIVAR TUDO: permissões para os lembretes funcionarem sempre ----------
let statusPerm = null;
async function lerStatusPerm() { if (!nativo) return null; try { statusPerm = await Lembrete.status(); } catch { statusPerm = null; } return statusPerm; }
function itensAtivar(s) {
  const L = [];
  L.push({ id: 'notificacoes', ic: '🔔', t: 'Permitir notificações', x: 'Para os lembretes de leitura aparecerem.', ok: s.notificacoes });
  L.push({ id: 'salta', ic: '📲', t: 'Notificação que aparece no alto da tela', x: 'Ligue "Pop-up na tela" / "Mostrar como pop-up" e deixe a importância em "Urgente" ou "Alta". Assim o lembrete salta mesmo com você em outro app, e mostra a bolinha com o número no ícone.', ok: s.salta });
  L.push({ id: 'exatos', ic: '⏰', t: 'Alarmes no horário certo', x: 'Para o lembrete chegar na hora marcada, e não atrasado.', ok: s.exatos });
  L.push({ id: 'bateria', ic: '🔋', t: 'Bateria sem restrição', x: 'Na lista, procure "Bíblia Estudo" e escolha "Não otimizar" ou "Sem restrições". Sem isso, alguns celulares seguram os lembretes.', ok: s.bateria });
  if (s.foraDeUso !== undefined) L.push({ id: 'foraDeUso', ic: '📌', t: 'Não pausar o app quando ficar sem abrir', x: 'Desligue "Gerenciar o app fora de uso" (ou "Pausar atividade se não for usado"). Senão o Android tira as permissões e para os lembretes.', ok: s.foraDeUso });
  return L;
}
async function telaAtivar(m) {
  const s = await lerStatusPerm();
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '🔔' }), el('div', {}, el('h2', { texto: 'Ativar tudo' }),
    el('div', { class: 'suave', texto: 'Para os lembretes nunca falharem e te incentivarem a ler todo dia' }))));
  if (!s) { add(m, el('p', { class: 'suave', texto: 'No celular, aqui aparecem as permissões para liberar.' })); return; }
  const itens = itensAtivar(s), feitos = itens.filter((x) => x.ok).length;
  add(m, el('div', { class: 'cartao ativar-progresso' },
      el('div', { class: 'entre' }, el('b', { texto: feitos === itens.length ? '✅ Tudo ativado!' : `${feitos} de ${itens.length} ativados` }), el('span', { class: 'selo', texto: `${Math.round(feitos / itens.length * 100)}%` })),
      el('div', { class: 'barra grossa' }, el('i', { style: `width:${Math.round(feitos / itens.length * 100)}%` })),
      el('p', { class: 'suave pequeno', texto: 'Faça na ordem, de cima para baixo. Depois de liberar cada uma, volte para o app: o ✅ aparece sozinho.' })),
    ...itens.map((x, i) => el('div', { class: 'cartao item-ativar' + (x.ok ? ' ok' : '') },
      el('div', { class: 'entre' }, el('b', { texto: `${i + 1}. ${x.ic} ${x.t}` }), el('span', { class: 'selo', texto: x.ok ? '✅' : '⏳' })),
      el('p', { class: 'suave pequeno', texto: x.x }),
      x.ok ? null : el('div', { class: 'linha' },
        el('button', { class: 'btn pequeno', onclick: () => abrirPermissao(x.id) }, x.id === 'foraDeUso' ? 'Abrir' : 'Ativar')))),
    el('div', { class: 'cartao' }, el('b', { texto: '🧪 Ver como fica' }),
      el('p', { class: 'suave pequeno', texto: 'Mostra agora um lembrete de exemplo, com a imagem do progresso, os botões e o número na bolinha.' }),
      el('button', { class: 'btn pequeno', onclick: async () => { await enviarEstadoLembrete(); try { await Lembrete.testar(); aviso('🔔 Lembrete de exemplo enviado: puxe a barra de cima'); } catch { aviso('Não deu para mostrar'); } } }, '🔔 Testar agora')),
    el('div', { class: 'cartao' }, el('b', { texto: '🧩 Widget na tela inicial' }),
      el('p', { class: 'suave pequeno', texto: 'Segure o dedo num espaço vazio da tela inicial do celular → Widgets → Bíblia Estudo → arraste para a tela. Ele mostra a meta de hoje, o progresso, a sequência, o verso do dia e o botão "Ler agora".' })),
    el('button', { class: 'btn fantasma largo', onclick: () => { E.config.ativarAdiado = hojeStr(); salvar(); voltar(); } }, feitos === itens.length ? 'Voltar' : 'Fazer depois'));
}
async function abrirPermissao(id) {
  if (id === 'notificacoes') {
    try { const p = await Notificacoes.requestPermissions(); if (p.display === 'granted') { render(); return; } } catch { /* */ }
  }
  try { await Lembrete.abrir({ qual: id }); } catch { aviso('Abra as configurações do celular → Apps → Bíblia Estudo'); }
}
async function verificarAtivarAoAbrir() {
  if (!nativo || E.config.ativarAdiado === hojeStr()) return;
  const s = await lerStatusPerm(); if (!s) return;
  const falta = itensAtivar(s).filter((x) => !x.ok).length;
  if (falta && aba !== 'ativar') { empilhar(); irAba('ativar', { semPilha: true }); }
}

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
// plano com livros escolhidos: escopo = 'livros:44-66.19' (faixas e livros soltos, separados por ponto)
function livrosDeCodigo(cod) {
  const out = new Set();
  for (const parte of String(cod).replace(/^livros:/, '').split('.')) {
    const m = parte.match(/^(\d{1,2})(?:-(\d{1,2}))?$/); if (!m) continue;
    const a = +m[1], z = +(m[2] || m[1]);
    for (let b = Math.max(1, Math.min(a, z)); b <= Math.min(66, Math.max(a, z)); b++) out.add(b);
  }
  return [...out].sort((x, y) => x - y);
}
function codigoDeLivros(lista) {
  const ls = [...new Set(lista)].filter((b) => b >= 1 && b <= 66).sort((x, y) => x - y), partes = [];
  for (let i = 0; i < ls.length; i++) { let j = i; while (j + 1 < ls.length && ls[j + 1] === ls[j] + 1) j++; partes.push(j > i ? `${ls[i]}-${ls[j]}` : `${ls[i]}`); i = j; }
  return `livros:${partes.join('.')}`;
}
function infoEscopo(esc) {
  if (ESCOPOS[esc]) { const p = ESCOPOS[esc]; return { nome: p.nome, livros: Array.from({ length: p.ate - p.de + 1 }, (_, i) => p.de + i) }; }
  if (/^livros:/.test(esc || '')) {
    const ls = livrosDeCodigo(esc); if (!ls.length) return null;
    const faixas = codigoDeLivros(ls).slice(7).split('.').map((f) => { const [a, z] = f.split('-').map(Number); return z ? `${livro(a).nome} a ${livro(z).nome}` : livro(a).nome; });
    return { nome: faixas.length <= 2 ? faixas.join(' + ') : `${faixas.slice(0, 2).join(' + ')} e mais ${faixas.length - 2}`, livros: ls };
  }
  return null;
}
let TAMANHOS = {};
const VELOCIDADES = { subiniciante: ['Subiniciante (bem devagar)', 80], iniciante: ['Iniciante', 120], media: ['Média', 180], rapida: ['Rápida', 250] }; // palavras por minuto
const segundosCap = (b, c) => (((TAMANHOS[b] || [])[c - 1] || 3000) / 5.7) / (VELOCIDADES[E.config.velocidade] || VELOCIDADES.media)[1] * 60;
// quanto tempo cada livro leva lendo devagar (modo iniciante): base do "o que esse tempo valeria na Bíblia"
function minutosLivroIniciante(b) { const ppm = E.config.velocidade === 'subiniciante' ? VELOCIDADES.subiniciante[1] : VELOCIDADES.iniciante[1]; return (TAMANHOS[b] || []).reduce((s, ch) => s + ch, 0) / 5.7 / ppm; }
function equivalenciaBiblia(seg) {
  const min = seg / 60, livros = LIVROS.map((l, i) => ({ nome: l.nome, caps: l.caps.length, min: minutosLivroIniciante(i + 1) })).filter((x) => x.min > 0);
  const total = livros.reduce((s, x) => s + x.min, 0), capsTotal = livros.reduce((s, x) => s + x.caps, 0);
  if (!total || min < 1) return null;
  const caps = Math.floor(min / (total / capsTotal));
  const cabe = livros.filter((x) => x.min <= min).sort((a, b) => b.min - a.min)[0];
  const pct = min / total * 100;
  return { caps, livro: cabe ? cabe.nome : null, livroCaps: cabe?.caps || 0, pct, frase: `${cabe ? `o livro de ${cabe.nome} inteiro (${cabe.caps} capítulo${cabe.caps > 1 ? 's' : ''})` : `${Math.max(1, caps)} capítulo${caps > 1 ? 's' : ''}`}${cabe && caps > cabe.caps ? `, ou ${caps} capítulos` : ''}${pct >= 1 ? ` · ${pct.toFixed(pct < 10 ? 1 : 0)}% da Bíblia toda` : ''}` };
}
const minutosCap = (b, c) => Math.max(1, Math.round(segundosCap(b, c) / 60));
const inicioDia = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
function capsDoEscopo(esc) { const p = infoEscopo(esc) || infoEscopo('biblia'), out = []; for (const b of p.livros) livro(b).caps.forEach((_, i) => out.push([b, i + 1])); return out; }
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
  // quando atrasa, o app redistribui sozinho o que falta pelos dias que sobram até a data do plano
  const totalPlano = caps.length - caps.filter(([b, c]) => { const t = E.lidos[`${b}.${c}`]; return t && t < ini; }).length;
  const diasPlano = Math.max(1, Math.ceil(totalPlano / p.porDia)), diasRestantes = diasPlano - dia;
  const fimPlano = new Date(ini + (diasPlano - 1) * 864e5);
  const redistribuida = atraso && diasRestantes > 0 ? Math.ceil((faltamTotal + hoje) / diasRestantes) : p.porDia + atraso;
  // a meta renova todo dia: ler a mais num dia NÃO zera a meta do dia seguinte (vira incentivo de 'adiantado')
  const meta = Math.min(Math.max(p.porDia, redistribuida), faltamTotal + hoje);
  const atrasoDias = Math.ceil(atraso / p.porDia), muitoAtrasado = atraso > 0 && (diasRestantes <= 0 || meta >= p.porDia * 2 || atrasoDias >= 7);
  // capítulos começados hoje (versículos marcados) contam como parte da meta
  const diaV = E.versosDia[hojeStr()] || {}; let parcial = 0, versosParciais = 0, faltamVersos = 0;
  const noEscopo = new Set(caps.map(([b, c]) => `${b}.${c}`));
  for (const [k, n] of Object.entries(diaV)) { if (!noEscopo.has(k) || E.lidos[k]) continue; const [b, c] = k.split('.').map(Number), tot = versosNoCap(b, c); if (!tot) continue;
    parcial += Math.min(n, tot - 1) / tot; versosParciais += n; faltamVersos += tot - (E.versos[k]?.length || n); }
  const hojeFrac = Math.round((hoje + parcial) * 10) / 10;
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
  return { dia, meta, hoje, hojeFrac, versosParciais, faltamVersos, resta, atraso, adiantado, faltamTotal, turnos, turno, hist, cumpridas, diasContados: hist.length, atrasoDias, muitoAtrasado, diasRestantes, fimPlano, redistribuiu: atraso > 0 && diasRestantes > 0 };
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

// ----- plano inteligente: recomeçar a partir de hoje e resumo no fim -----
const isoDe = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dataDeIso = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); };
const diasEntre = (a, b) => Math.round((inicioDia(dataDeIso(b)) - inicioDia(dataDeIso(a))) / 864e5);
function novoPlano(escopo, porDia) {
  const hoje = hojeStr(), r = contaPlano(escopo, porDia), fim = new Date(); fim.setDate(fim.getDate() + r.dias - 1);
  return { escopo, porDia, fixado: hoje, inicio: hoje, fimPrevisto: isoDe(fim), recalc: 0, hist: [], fim: null };
}
function fimPrevistoDe(p) { if (p.fimPrevisto) return p.fimPrevisto; const r = contaPlano(p.escopo, p.porDia); const d = dataDeIso(p.inicio || p.fixado); d.setDate(d.getDate() + Math.ceil(r.total / p.porDia) - 1); return isoDe(d); }
function recomecarPlano() {
  const p = E.plano; if (!p) return;
  const s = estadoPlano(), r = contaPlano(p.escopo, p.porDia), orig = fimPrevistoDe(p);
  const fimNovo = new Date(); fimNovo.setDate(fimNovo.getDate() + r.dias - 1);
  const diasAteOrig = diasEntre(hojeStr(), orig) + 1, porDiaOrig = diasAteOrig > 0 ? Math.ceil(r.faltam / diasAteOrig) : 0;
  const aplicar = (porDia) => { p.hist = [...(p.hist || []), { data: hojeStr(), atraso: s.atraso, porDia: p.porDia }].slice(-60); p.recalc = (p.recalc || 0) + 1; if (!p.inicio) p.inicio = p.fixado; if (!p.fimPrevisto) p.fimPrevisto = orig; p.porDia = porDia; p.fixado = hojeStr(); salvar(); fecharPainel(); render(); aviso('🔄 Plano reorganizado a partir de hoje'); agendarLembrete(true); };
  abrirPainel(() => $('#painel').replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: '🔄 Recomeçar a partir de hoje' }),
    el('p', { texto: `Tudo que você já leu continua marcado (${r.lidos} capítulos). Faltam ${r.faltam}. O plano passa a contar a partir de hoje, sem o atraso${s.atraso ? ` de ${s.atraso} capítulo(s)` : ''}.` }),
    el('button', { class: 'btn largo', onclick: () => aplicar(p.porDia) }, `Manter ${p.porDia} por dia · termina em ${fmtData(fimNovo)}`),
    porDiaOrig > p.porDia && porDiaOrig <= 60 ? el('button', { class: 'btn largo fantasma', style: 'margin-top:8px', onclick: () => aplicar(porDiaOrig) }, `Terminar na data original (${fmtData(dataDeIso(orig))}) · ${porDiaOrig} por dia`) : null,
    el('p', { class: 'suave pequeno', texto: `Vezes que o plano já foi reorganizado: ${p.recalc || 0}. Isso aparece no resumo quando você terminar.` }),
    el('button', { class: 'btn fantasma largo', style: 'margin-top:8px', onclick: () => fecharPainel() }, 'Cancelar')));
}
function resumoFimPlano(p) {
  if (!p.fim) { p.fim = hojeStr(); salvar(); }
  const ini = p.inicio || p.fixado, prev = fimPrevistoDe(p), atraso = diasEntre(prev, p.fim), total = diasEntre(ini, p.fim) + 1, plano = diasEntre(ini, prev) + 1;
  const maior = (p.hist || []).reduce((m, x) => Math.max(m, x.atraso), 0);
  return el('div', { class: 'cartao plano-hoje feito resumo-fim' },
    el('b', { texto: `🏁 ${infoEscopo(p.escopo)?.nome}: tudo lido! Parabéns!` }),
    el('div', { class: 'plano-nums' },
      el('div', {}, el('b', { class: 'conta', texto: total }), el('span', { texto: 'dias que levou' })),
      el('div', {}, el('b', { class: 'conta', texto: atraso > 0 ? atraso : 0 }), el('span', { texto: atraso > 0 ? 'dias de atraso' : 'sem atraso' })),
      el('div', {}, el('b', { class: 'conta', texto: p.recalc || 0 }), el('span', { texto: 'vezes recalculado' }))),
    el('p', { class: 'suave', texto: `Começou em ${fmtData(dataDeIso(ini))} e terminou em ${fmtData(dataDeIso(p.fim))}. ${atraso > 0 ? `Seguindo o plano, teria terminado em ${fmtData(dataDeIso(prev))} (${plano} dias).` : atraso < 0 ? `Terminou ${-atraso} dia(s) antes do previsto (${fmtData(dataDeIso(prev))})!` : 'Terminou no dia previsto!'}${maior ? ` O maior atraso foi de ${maior} capítulo(s).` : ''}` }));
}
function cartaoPlanoHoje(compacto) {
  if (!E.plano) return null;
  const s = estadoPlano();
  if (!s.faltamTotal) return resumoFimPlano(E.plano);
  if (E.plano.fim) { E.plano.fim = null; salvar(); }
  const pct = s.meta ? Math.min(100, Math.round(s.hojeFrac / s.meta * 100)) : 100;
  const { ordem, rapidos } = sugestoes(compacto ? 3 : 4);
  const alem = Math.max(0, s.hoje - s.meta), adiant = s.adiantado + alem;
  const status = s.resta === 0 ? [`✓ Meta de hoje cumprida${adiant ? ` · 🚀 ${adiant} capítulo(s) adiantado — continue assim!` : ''}`, 'ok'] : s.atraso ? [s.muitoAtrasado ? `🔴 Muito atrasado: ${s.atraso} capítulo(s), cerca de ${s.atrasoDias} dia(s)${s.redistribuiu ? `. Para terminar em ${fmtData(s.fimPlano)}, agora são ${s.meta} por dia` : ''}` : `⚠️ ${s.atraso} capítulo(s) atrasado(s)${s.redistribuiu ? `: redistribuí até ${fmtData(s.fimPlano)}, agora são ${s.meta} por dia` : ' somados hoje'}`, 'atraso'] : s.adiantado ? [`🚀 Você está ${s.adiantado} capítulo(s) adiantado — continue assim!`, 'ok'] : ['Em dia', 'ok'];
  return el('div', { class: 'cartao plano-hoje' + (s.resta === 0 ? ' feito' : s.atraso ? ' atrasado' : '') },
    el('div', { class: 'entre' }, el('b', { texto: `📅 Meta de hoje · ${infoEscopo(E.plano.escopo)?.nome}` }), el('span', { class: 'selo', texto: `${fmtN(s.hojeFrac)}/${s.meta}` })),
    el('div', { class: 'barra grossa' }, el('i', { style: `width:${pct}%` })),
    el('div', { class: `status-plano ${status[1]}`, texto: s.resta ? `${status[0]} · faltam ${s.resta} hoje` : status[0] }),
    s.resta && s.versosParciais ? el('div', { class: 'parcial-plano', texto: `📖 Hoje você já leu ${s.versosParciais} versículo(s) de capítulos começados · faltam ${s.faltamVersos} para completá-los` }) : null,
    !E.config.turnos ? null : el('div', { class: 'turnos' }, ...s.turnos.map((t) => el('div', { class: 'turno' + (t.feito ? ' feito' : '') + (t.atual ? ' atual' : '') },
      el('span', { texto: t.feito ? '✓' : t.nome === 'Manhã' ? '☀️' : t.nome === 'Tarde' ? '🌤️' : '🌙' }), el('b', { texto: t.nome }), el('small', { texto: `${t.alvo} cap.` })))),
    s.resta ? el('div', { class: 'sugestao' }, el('div', { class: 'suave pequeno', texto: '⚡ Mais rápidos para hoje (capítulos curtos):' }), el('div', { class: 'plano-caps' }, ...rapidos.map((x) => chipCap(x, true)))) : null,
    s.resta && !compacto ? el('div', { class: 'sugestao' }, el('div', { class: 'suave pequeno', texto: '📖 Ou continue na ordem:' }), el('div', { class: 'plano-caps' }, ...ordem.map((x) => chipCap(x)))) : null,
    s.muitoAtrasado ? el('div', { class: 'sugestao-recomecar' }, el('div', { class: 'suave pequeno', texto: '💡 Sugestão: recomeçar o plano a partir de hoje, sem perder o que você já leu.' }), el('button', { class: 'btn pequeno', onclick: recomecarPlano }, '🔄 Recomeçar a partir de hoje')) : null,
    s.resta ? el('div', { class: 'suave pequeno papel-dica', texto: '✍️ Vale ler na sua Bíblia de papel também: depois é só marcar no Progresso.' }) : null);
}
let rascunhoPlano = null; // ajuste antes de fixar
function cartaoPlanos() {
  const c = el('div', { class: 'cartao plano' });
  if (E.plano && !rascunhoPlano) {
    const p = E.plano, r = contaPlano(p.escopo, p.porDia), s = estadoPlano(), pct = Math.round(r.lidos / r.total * 100);
    const [nivel, cor] = intensidade(p.porDia);
    c.append(el('h3', { class: 'centro-txt', texto: '📅 Meu plano de leitura' }),
      el('div', { class: 'plano-resumo' },
        el('div', { class: 'anel grande', style: `--p:${pct};--cor:${cor}` }, el('b', { texto: `${pct}%` }), el('small', { texto: infoEscopo(p.escopo)?.nome })),
        el('div', {}, el('b', { texto: `${p.porDia} capítulo(s) por dia` }), el('span', { class: 'nivel', style: `background:${cor}`, texto: nivel }),
          el('div', { class: 'suave', texto: `Desde ${(p.inicio || p.fixado).split('-').reverse().join('/')}${p.recalc ? ` · reorganizado ${p.recalc}x (último: ${p.fixado.split('-').reverse().join('/')})` : ''}` }),
          el('div', { class: 'suave', texto: `Previsto para terminar: ${fmtData(dataDeIso(fimPrevistoDe(p)))}` }))),
      el('div', { class: 'plano-nums' },
        el('div', {}, el('b', { class: 'conta', texto: r.lidos }), el('span', { texto: 'já lidos' })),
        el('div', {}, el('b', { class: 'conta', texto: r.faltam }), el('span', { texto: 'faltam' })),
        el('div', {}, el('b', { class: 'conta', texto: s.cumpridas }), el('span', { texto: `metas cumpridas de ${s.diasContados}` }))),
      el('p', { class: 'plano-fim', texto: r.faltam ? `🏁 Previsão para terminar: ${fmtData(r.fim)}` : '🏁 Plano concluído!' }),
      el('div', { class: 'suave pequeno centro-txt', texto: 'Últimos dias' }),
      el('div', { class: 'historico' }, ...s.hist.map((h) => el('div', { class: 'dia-hist' + (h.hoje ? ' hoje' : '') + (h.ok ? ' ok' : h.hoje ? '' : ' falhou') },
        el('b', { texto: h.hoje ? (s.resta ? '…' : '✓') : h.ok ? '✓' : '✗' }), el('small', { texto: h.data.toLocaleDateString('pt-BR', { weekday: 'narrow' }) }), el('span', { texto: h.noDia })))),
      el('p', { class: 'suave pequeno centro-txt', texto: 'Pode ler fora de ordem: tudo que você marca entra na conta. O que faltar num dia soma no dia seguinte.' }),
      el('div', { class: 'linha centro', style: 'flex-wrap:wrap' }, el('button', { class: 'btn pequeno', onclick: () => { rascunhoPlano = { ...p }; render(); } }, '⚙️ Ajustar plano'),
        el('button', { class: 'btn pequeno fantasma', onclick: recomecarPlano }, '🔄 Recomeçar de hoje'),
        el('button', { class: 'btn pequeno fantasma', onclick: () => confirmarApagar({ titulo: 'Encerrar o plano de leitura?', texto: 'O plano sai, mas tudo que você já leu continua marcado.', botao: 'Encerrar', acao: () => { E.plano = null; salvar(); aviso('Plano encerrado'); agendarLembrete(true); }, depois: () => render(window.scrollY) }) }, 'Encerrar')));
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
  // escolher livros: "de Atos até Apocalipse" ou livro por livro
  const escolhidos = new Set(/^livros:/.test(rp.escopo) ? livrosDeCodigo(rp.escopo) : []);
  const caixaLivros = el('div', { class: 'escolha-livros', hidden: !/^livros:/.test(rp.escopo) });
  const opcoesLivro = (sel) => LIVROS.map((l, i) => el('option', { value: i + 1, selected: sel === i + 1 ? '' : null }, l.nome));
  const de = el('select', { 'aria-label': 'Do livro' }, ...opcoesLivro(escolhidos.size ? Math.min(...escolhidos) : 44));
  const ate = el('select', { 'aria-label': 'Até o livro' }, ...opcoesLivro(escolhidos.size ? Math.max(...escolhidos) : 66));
  const grade = el('div', { class: 'grade-livros-plano' });
  const contaLiv = el('small', { class: 'suave' });
  const aplicarEscolha = () => {
    rp.escopo = escolhidos.size ? codigoDeLivros([...escolhidos]) : 'livros:';
    grade.querySelectorAll('button').forEach((b) => b.classList.toggle('ativa', escolhidos.has(+b.dataset.b)));
    let caps = 0; escolhidos.forEach((b) => { caps += livro(b).caps.length; });
    contaLiv.textContent = escolhidos.size ? `${escolhidos.size} livro(s) · ${caps} capítulos` : 'Escolha pelo menos um livro';
    if (escolhidos.size) atualizar();
  };
  const usarFaixa = () => { escolhidos.clear(); const a = +de.value, z = +ate.value; for (let b = Math.min(a, z); b <= Math.max(a, z); b++) escolhidos.add(b); aplicarEscolha(); };
  de.addEventListener('change', usarFaixa); ate.addEventListener('change', usarFaixa);
  LIVROS.forEach((l, i) => { if (i === 0 || i === 39) grade.append(el('div', { class: 'grade-sep', texto: i === 0 ? 'Antigo Testamento' : 'Novo Testamento' }));
    grade.append(el('button', { 'data-b': i + 1, class: escolhidos.has(i + 1) ? 'ativa' : '', onclick: () => { escolhidos.has(i + 1) ? escolhidos.delete(i + 1) : escolhidos.add(i + 1); aplicarEscolha(); } }, l.abrev)); });
  caixaLivros.append(el('div', { class: 'linha faixa-livros' }, el('label', {}, el('small', { texto: 'Do livro' }), de), el('label', {}, el('small', { texto: 'até o livro' }), ate)),
    el('p', { class: 'suave pequeno', texto: 'Ou toque nos livros para escolher um por um:' }), grade, contaLiv);
  for (const [id, e] of Object.entries(ESCOPOS)) chips.append(el('button', { class: rp.escopo === id ? 'ativa' : '', onclick: (ev) => { rp.escopo = id; caixaLivros.hidden = true; chips.querySelectorAll('button').forEach((b) => b.classList.remove('ativa')); ev.currentTarget.classList.add('ativa'); atualizar(); } }, e.nome));
  chips.append(el('button', { class: /^livros:/.test(rp.escopo) ? 'ativa' : '', onclick: (ev) => { chips.querySelectorAll('button').forEach((b) => b.classList.remove('ativa')); ev.currentTarget.classList.add('ativa'); caixaLivros.hidden = false; if (!escolhidos.size) usarFaixa(); else aplicarEscolha(); } }, '📚 Escolher livros'));
  slider.addEventListener('input', () => { rp.porDia = +slider.value; atualizar('cap'); if (E.config.vibrar && navigator.vibrate) try { navigator.vibrate(3); } catch { /* */ } });
  sliderDias.addEventListener('input', () => atualizar('dias'));
  const mais = (d) => el('button', { class: 'passo-num', 'aria-label': d > 0 ? 'Mais' : 'Menos', onclick: () => { rp.porDia = Math.min(60, Math.max(1, rp.porDia + d)); atualizar('cap'); } }, d > 0 ? '+' : '−');
  c.append(el('h3', { class: 'centro-txt', texto: '📅 Montar meu plano' }),
    el('div', { class: 'suave centro-txt', texto: 'O que você quer ler?' }), chips, caixaLivros,
    el('div', { class: 'plano-bloco' },
      el('div', { class: 'entre' }, el('span', { texto: 'Capítulos por dia' }), nivelEl),
      el('div', { class: 'linha centro' }, mais(-1), numPorDia, mais(1)),
      barras, slider, turnosEl),
    el('div', { class: 'plano-bloco' }, el('div', { class: 'entre' }, el('span', { texto: 'Ou em quantos dias' }), el('span', {}, numDias, ' dias')), sliderDias),
    resumoEl,
    el('div', { class: 'linha' },
      el('button', { class: 'btn fixar', onclick: () => { if (!infoEscopo(rp.escopo)) return aviso('Escolha pelo menos um livro'); E.plano = E.plano && E.plano.escopo === rp.escopo ? { ...E.plano, porDia: rp.porDia } : novoPlano(rp.escopo, rp.porDia); rascunhoPlano = null; salvar(); render(); aviso('📌 Plano fixado!'); confete(true); agendarLembrete(true); } }, '📌 Fixar plano'),
      E.plano ? el('button', { class: 'btn fantasma', onclick: () => { rascunhoPlano = null; render(); } }, 'Cancelar') : null));
  requestAnimationFrame(() => atualizar());
  return c;
}

// ---------- LIGADOS ----------
let segEstudo = 'ligacoes';
async function telaEstudos(m) {
  add(m, abasDoGrupo('estudar'), dicaLocal('Para conectar versículos: segure um verso → 📖 Estudar → Parecidos → 🧩 Conectar.'));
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
        el('button', { class: 'lixo', 'aria-label': 'Apagar', onclick: () => confirmarApagar({ titulo: 'Apagar esta ligação?', texto: `${nomeK(x.a)} ↔ ${nomeK(x.b)}`, acao: () => { E.ligacoes = E.ligacoes.filter((y) => y !== x); salvar(); }, depois: () => render(window.scrollY) }) }, '🗑')),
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
        el('button', { class: 'lixo', 'aria-label': 'Apagar estudo', onclick: () => confirmarApagar({ titulo: 'Apagar este estudo?', texto: `"${s.titulo}" sai do app.`, nome: s.titulo, acao: () => { E.estudos = E.estudos.filter((y) => y !== s); salvar(); }, depois: () => render(window.scrollY) }) }, '🗑')),
      el('p', { class: 'suave', texto: s.texto.length > 220 ? s.texto.slice(0, 220) + '…' : s.texto }));
      for (const r of s.refs) {
        const [b, c, vv] = r.split('.'); const [v, v2] = vv.split('-').map(Number);
        cart.append(el('button', { class: 'tag-ref', onclick: () => abrir(+b, +c, v) }, nomeRef(+b, +c, v, v2)));
      }
      add(m, cart);
    }
  }
}

// ---------- PROGRESSO ----------
let progSecao = 'leitura';
function telaProgresso(m) {
  const total = capsLidos(), pct = Math.round(total / 1189 * 100);
  const contaFaixa = (de, ate) => { let n = 0, t = 0; for (let b = de; b <= ate; b++) { const l = livro(b); t += l.caps.length; n += capsLidosLivro(l); } return [n, t]; };
  const [at, atT] = contaFaixa(1, 39), [nt, ntT] = contaFaixa(40, 66);
  const hoje = Object.values(E.lidos).filter((t) => ehHoje(t)).length;
  const semana = Object.values(E.lidos).filter((t) => Date.now() - t < 7 * 864e5).length;
  const caixa = (ic, num, rot, cor) => el('div', { class: 'caixa-prog', style: cor ? `--cor:${cor}` : null }, el('span', { class: 'caixa-ic', texto: ic }), el('b', { class: 'conta', texto: num }), el('span', { texto: rot }));
  add(m, el('div', { class: 'segmentos' }, ...[['leitura', '📖 Leitura'], ['tempo', '⏱️ Tempo']].map(([id, nome]) =>
    el('button', { class: progSecao === id ? 'ativa' : '', onclick: () => { progSecao = id; render(0); } }, nome))));
  if (progSecao === 'tempo') { add(m, cartaoTempo(), nativo ? cartaoYoutubeResumo() : null); return; }
  add(m, cartaoPlanos(), cartaoPlanoHoje(),
    el('div', { class: 'prog-hero' },
      el('div', { class: 'anel grande', style: `--p:${pct};--cor:var(--ouro)` }, el('b', { texto: `${pct}%` }), el('small', { texto: 'da Bíblia' })),
      el('div', {}, el('h2', { texto: `${total} capítulos lidos` }), el('div', { class: 'suave', texto: `Faltam ${1189 - total} · ${livrosCompletos()} de 66 livros completos` }),
        el('div', { class: 'suave', texto: 'Vale ler em qualquer ordem: tudo conta.' }))),
    cartaoHoje(hoje),
    semanaFaixa(),
    cartaoFonte(),
    cartaoPapel(),
    el('div', { class: 'grade-caixas' },
      caixa('📖', total, 'capítulos lidos'), caixa('⏳', 1189 - total, 'faltam'), caixa('🔥', sequencia(), 'dias seguidos'),
      caixa('☀️', hoje, 'lidos hoje'), caixa('📅', semana, 'nos últimos 7 dias'), caixa('📚', livrosCompletos(), 'livros completos')),
    el('div', { class: 'grade-test' },
      ...[['Antigo Testamento', at, atT, '#a8722a'], ['Novo Testamento', nt, ntT, '#2f5d7c']].map(([nome, n, t, cor]) => el('div', { class: 'caixa-test', style: `--cor:${cor}` },
        el('div', { class: 'entre' }, el('b', { texto: nome }), el('span', { class: 'suave', texto: `${n}/${t}` })),
        el('div', { class: 'barra' }, el('i', { style: `width:${Math.round(n / t * 100)}%;background:${cor}` })),
        el('div', { class: 'suave pequeno', texto: `${Math.round(n / t * 100)}% · faltam ${t - n}` })))),
    el('div', { class: 'entre' }, el('div', { class: 'secao-titulo', texto: 'Por gênero' }), el('span', { class: 'suave pequeno', texto: 'toque para ver os livros' })),
    gradeGenerosProg(),
    el('div', { class: 'cartao' }, el('div', { class: 'entre' }, el('div', {}, el('h3', { texto: '🔔 Lembrete diário' }),
      el('p', { class: 'suave', texto: E.config.lembrete.ativo ? `${E.config.lembrete.auto ? '✈️ Automático' : 'Ligado'}: ${horasLembrete().join(' · ')}` : 'Desligado' })),
      el('button', { class: 'btn pequeno fantasma', onclick: () => irAba('ajustes') }, 'Ajustar'))));
}
// seção Leitura: resumo de hoje
function cartaoHoje(lidosHoje) {
  const d = hojeStr(), versos = E.versosDia && E.versosDia[d] ? Object.values(E.versosDia[d]).reduce((x, y) => x + y, 0) : 0;
  return el('div', { class: 'cartao' }, el('h3', { texto: '☀️ Hoje' }),
    el('div', { class: 'faixa-resumo' },
      el('div', { class: 'resumo-n' }, el('b', { texto: String(lidosHoje) }), el('span', { texto: 'capítulos lidos' })),
      el('div', { class: 'resumo-n' }, el('b', { texto: String(versos) }), el('span', { texto: 'versículos marcados' }))));
}
// seção Leitura: últimos 7 dias (✓ quando leu; toque para ver)
function semanaFaixa() {
  const dias = Array.from({ length: 7 }, (_, i) => hojeStr(new Date(Date.now() - (6 - i) * 864e5)));
  return el('div', { class: 'cartao' }, el('h3', { texto: '📅 Últimos 7 dias' }),
    el('div', { class: 'semana-faixa' }, ...dias.map((d) => {
      const n = Object.values(E.lidos).filter((t) => hojeStr(new Date(t)) === d).length;
      return el('button', { class: 'dia-sem' + (n ? ' on' : ''), onclick: () => aviso(`${d.slice(8)}/${d.slice(5, 7)}: ${n ? n + ' capítulo(s) lido(s)' : 'nenhuma leitura'}`) },
        el('b', { texto: n ? '✓' : '·' }), el('small', { texto: d.slice(8) }));
    })));
}
// seção Decorar do progresso
function progDecorar(m) {
  const d = decEst(), hoje = hojeStr(), its = Object.entries(d.itens);
  const dec = its.filter(([, x]) => x.dec), em = its.filter(([, x]) => !x.dec), rev = dec.filter(([, x]) => x.prox <= hoje);
  const comTempo = dec.map(([k, x]) => ({ k, x, dias: durDecorar(x) })).filter((y) => y.dias !== null).sort((a, b) => a.x.decTs - b.x.decTs);
  const media = comTempo.length ? comTempo.reduce((s, y) => s + y.dias, 0) / comTempo.length : null;
  let tendencia = 'Ainda sem dados suficientes (decore alguns versos para ver a tendência).';
  if (comTempo.length >= 6) {
    const pri = comTempo.slice(0, 3).reduce((s, y) => s + y.dias, 0) / 3, ult = comTempo.slice(-3).reduce((s, y) => s + y.dias, 0) / 3;
    tendencia = ult < pri ? `↓ Você está decorando mais rápido: de ${textoDuracao(pri)} para ${textoDuracao(ult)} por verso.` : `↑ Seu tempo por verso subiu: de ${textoDuracao(pri)} para ${textoDuracao(ult)}.`;
  }
  add(m, el('div', { class: 'faixa-resumo' },
    el('div', { class: 'resumo-n' }, el('b', { texto: String(em.length) }), el('span', { texto: 'decorando' })),
    el('div', { class: 'resumo-n' }, el('b', { texto: String(dec.length) }), el('span', { texto: 'já decorados' })),
    el('div', { class: 'resumo-n' }, el('b', { texto: String(rev.length) }), el('span', { texto: 'revisões hoje' })),
    el('div', { class: 'resumo-n' }, el('b', { texto: media === null ? '—' : textoDuracao(media) }), el('span', { texto: 'tempo médio' }))));
  add(m, el('div', { class: 'cartao' }, el('h3', { texto: '📈 Tendência' }), el('p', { class: 'suave', texto: tendencia })));
  if (rev.length) add(m, el('div', { class: 'secao-titulo', texto: `Revisões de hoje (${rev.length})` }), el('div', { class: 'opcoes' }, ...rev.map(([k]) => el('span', { class: 'tema-chip leve', texto: nomeK(k, true) }))));
  add(m, el('div', { class: 'secao-titulo', texto: `Decorando agora (${em.length})` }), em.length ? el('div', { class: 'opcoes' }, ...em.slice(0, 60).map(([k]) => el('span', { class: 'tema-chip leve', texto: nomeK(k, true) }))) : el('p', { class: 'suave pequeno', texto: 'Nenhum verso em decoração.' }));
  add(m, el('div', { class: 'secao-titulo', texto: `Já decorados (${dec.length})` }));
  add(m, el('div', { class: 'lista-decorados' }, ...(comTempo.length ? comTempo.slice().reverse().map((y) => el('div', { class: 'linha-decorado' },
    el('b', { texto: nomeK(y.k, true) }), el('span', { class: 'suave pequeno', texto: `levou ${textoDuracao(y.dias)}` }))) : [el('p', { class: 'suave pequeno', texto: 'Quando você marcar um verso como decorado, ele aparece aqui com o tempo que levou.' })])));
}
let generoAberto = null;
function gradeGenerosProg() {
  const contaFaixa = (de, ate) => { let n = 0, t = 0; for (let b = de; b <= ate; b++) { const l = livro(b); t += l.caps.length; n += capsLidosLivro(l); } return [n, t]; };
  const area = el('div', { class: 'genero-livros' });
  const botoes = [];
  const abrirGenero = (gi) => {
    generoAberto = generoAberto === gi ? null : gi;
    botoes.forEach((x, i) => x.classList.toggle('aberto', i === generoAberto));
    if (generoAberto == null) { area.replaceChildren(); return; }
    const g = INFO.generos[gi], [n, t] = contaFaixa(g.de, g.ate);
    area.replaceChildren(el('div', { class: 'cartao gaveta', style: `--cor:${CORES[gi]}` },
      el('div', { class: 'entre' }, el('b', { texto: `${g.nome} · ${n}/${t} capítulos` }), el('button', { class: 'fechar-x', 'aria-label': 'Fechar', onclick: () => abrirGenero(gi) }, '✕')),
      el('div', { class: 'grade-bolinhas livros' }, ...LIVROS.slice(g.de - 1, g.ate).map((l) => {
        const lidos = capsLidosLivro(l), p = Math.round(lidos / l.caps.length * 100);
        const bt = el('button', { class: 'livro-anel', onclick: () => ir(() => { aba = 'inicio'; navLivro = l.id; navCap = null; }) },
          el('span', { class: 'bolinha' + (p === 100 ? ' cheia' : ''), style: `--p:${p};--cor:${CORES[gi]}` }, el('span', { texto: p === 100 ? '✓' : `${p}%` })),
          el('small', { texto: l.abrev }));
        return bt;
      }))));
  };
  const grade = el('div', { class: 'grade-generos' }, ...INFO.generos.map((g, gi) => {
    const [n, t] = contaFaixa(g.de, g.ate), p = Math.round(n / t * 100);
    const bt = el('button', { class: 'caixa-genero', style: `--cor:${CORES[gi]}`, onclick: () => abrirGenero(gi) },
      el('div', { class: 'anel mini', style: `--p:${p};--cor:${CORES[gi]}` }, el('b', { texto: `${p}%` })), el('span', { texto: g.nome }), el('small', { texto: `${n}/${t}` }));
    botoes.push(bt); return bt;
  }));
  const wrap = el('div', {}, grade, area);
  if (generoAberto != null) { const gi = generoAberto; generoAberto = null; abrirGenero(gi); }
  return wrap;
}




// ---------- ALÇA PARA ARRASTAR AS BARRAS DE BAIXO ----------
function aplicarSubir(px) {
  const max = Math.max(0, window.innerHeight - 340);
  const v = Math.max(0, Math.min(max, Math.round(px)));
  document.documentElement.style.setProperty('--subir', `${v}px`);
  return v;
}
function alcaArrastar() {
  const a = el('div', { class: 'alca-arrastar', role: 'slider', 'aria-label': 'Arraste para subir ou descer a barra', title: 'Arraste para mover · toque duas vezes para voltar ao lugar' }, el('i'), el('span', { texto: '↕ arraste' }));
  let y0 = null, base = 0, ultimoToque = 0;
  a.addEventListener('pointerdown', (ev) => { y0 = ev.clientY; base = E.config.barraSubir || 0; try { a.setPointerCapture(ev.pointerId); } catch { /* */ } a.classList.add('arrastando'); ev.preventDefault(); });
  a.addEventListener('pointermove', (ev) => { if (y0 == null) return; E.config.barraSubir = aplicarSubir(base + (y0 - ev.clientY)); });
  const fim = () => {
    if (y0 == null) return; y0 = null; a.classList.remove('arrastando'); salvar();
    if (Date.now() - ultimoToque < 350 && Math.abs((E.config.barraSubir || 0) - base) < 4) { E.config.barraSubir = aplicarSubir(0); salvar(); aviso('Barra de volta ao lugar'); }
    ultimoToque = Date.now();
  };
  a.addEventListener('pointerup', fim); a.addEventListener('pointercancel', fim);
  return a;
}

// ---------- BOTÃO VOLTAR DO CELULAR + DESTINO DAS NOTIFICAÇÕES ----------
let ultimoVoltar = 0;
function tratarVoltar() {
  // volta para a tela anterior; só sai do app com 2 toques seguidos na tela inicial
  if (tourAtivo) { fecharTour(); return; }
  if (!$('#painel').hidden) { fecharPainel(); return; }
  if (modoLidos) { sairModoLidos(); return; }
  if (selCaps || selVers) { selCaps = null; selVers = null; render(window.scrollY); return; }
  if (selec) { limparSelecao(); return; }
  if (pilha.length) { history.back(); return; }
  if (aba !== 'inicio' || navLivro) { navLivro = null; navCap = null; irAba('inicio', { semPilha: true }); return; }
  if (Date.now() - ultimoVoltar < 2200) { AppNativo.exitApp().catch(() => {}); return; }
  ultimoVoltar = Date.now(); aviso('Toque em voltar de novo para sair');
}
function irDestino(d) {
  // abre a tela de que a notificação estava falando
  if (!d || typeof d !== 'object') return;
  if (tourAtivo) fecharTour(true);
  if (!$('#painel').hidden) fecharPainel();
  limparSelecao();
  if (d.ir === 'ler' && Number.isInteger(+d.b) && +d.b >= 1 && +d.b <= 66 && Number.isInteger(+d.c) && +d.c >= 1 && +d.c <= (livro(+d.b)?.caps.length || 0)) {
    navLivro = null; navCap = null; E.pos = { b: +d.b, c: +d.c, v: Math.max(1, +d.v || 1) }; salvar(); irAba('ler'); aviso(+d.v > 1 ? '🧠 Verso para decorar' : '📖 Boa leitura!'); if (+d.v > 1) setTimeout(() => document.getElementById(`v${+d.v}`)?.scrollIntoView({ block: 'center' }), 700);
  } else if (d.ir === 'plano') {
    navLivro = null; navCap = null; irAba('progresso');
    const s = estadoPlano(); if (s) aviso(s.resta ? `📅 Faltam ${s.resta} capítulo(s) da meta de hoje` : '✓ Meta de hoje cumprida!');
    setTimeout(() => document.querySelector('.plano-hoje')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 500);
  } else if (d.ir === 'tempo') { navLivro = null; navCap = null; irAba('tempo'); }
  else if (d.ir === 'sermao') { navLivro = null; navCap = null; const s = E.sermoes.find((x) => x.id === String(d.id)); navSermao = s ? s.id : null; irAba('notas'); }
}
async function pegarDestinoNativo() {
  if (!nativo) return;
  await aplicarFilaLembrete();
  try {
    const r = await Uso.pegarDestino(); if (!r?.ir) return;
    const m = String(r.ir).match(/^ler:(\d{1,2})\.(\d{1,3})(?:\.(\d{1,3}))?$/);
    if (m) { irDestino({ ir: 'ler', b: +m[1], c: +m[2], v: m[3] ? +m[3] : 1 }); return; }
    irDestino({ ir: r.ir });
  } catch { /* */ }
}
function iniciarVoltarENotificacoes() {
  if (!nativo) return;
  AppNativo.addListener('backButton', tratarVoltar).catch(() => {});
  AppNativo.addListener('resume', () => { setTimeout(pegarDestinoNativo, 250); if (aba === 'ativar') setTimeout(() => render(window.scrollY), 400); }).catch(() => {});
  Notificacoes.addListener('localNotificationActionPerformed', (a) => setTimeout(() => irDestino(a?.notification?.extra), 300)).catch(() => {});
  setTimeout(pegarDestinoNativo, 600);
  setTimeout(() => { if (!tourAtivo && $('#painel').hidden) verificarAtivarAoAbrir(); }, 2500);
}

// ---------- MARCAR VERSÍCULOS LIDOS (segure um versículo) ----------
let modoLidos = null; // { b, c }
function entrarModoLidos(b, c, v) {
  limparSelecao();
  modoLidos = { b, c, fonte: E.config.ultimaFonte || 'app' };
  document.body.classList.add('modo-lidos');
  alternarLido(b, c, v, true);
  barraLidos();
}
function sairModoLidos() {
  modoLidos = null; document.body.classList.remove('modo-lidos');
  $('#barraLidos')?.remove();
}
function alternarLido(b, c, v, ligar) {
  const s = conjuntoLido(b, c), total = versosNoCap(b, c), tinha = s.has(v);
  if (ligar === true && tinha) { barraLidos(); return; }
  tinha ? s.delete(v) : s.add(v);
  const antes = definirVersos(b, c, s, modoLidos?.fonte);
  const pil = document.querySelector('.pilula-plano'); if (pil) { const nova = pilulaPlano(); if (nova) pil.replaceWith(nova); }
  document.querySelectorAll('#conteudo .vers').forEach((x) => x.classList.toggle('lido-v', s.size < total && s.has(+x.dataset.v)));
  if (E.config.vibrar && navigator.vibrate) try { navigator.vibrate(10); } catch { /* */ }
  if (s.size >= total && antes < total) {
    sairModoLidos(); aviso('🎉 Capítulo completo! Marcado como lido'); confete(false);
    if (E.config.lembrete.ativo) agendarLembrete(true);
    render(window.scrollY); return;
  }
  barraLidos();
}
function barraLidos() {
  if (!modoLidos) return;
  const { b, c } = modoLidos, s = conjuntoLido(b, c), total = versosNoCap(b, c);
  let bar = $('#barraLidos');
  if (!bar) { bar = el('div', { id: 'barraLidos', class: 'barra-lidos' }); document.body.append(bar); }
  bar.replaceChildren(alcaArrastar(),
    el('div', { class: 'entre' }, el('b', { texto: `📖 ${s.size} de ${total} versículos lidos` }), el('span', { class: 'suave pequeno', texto: 'toque nos que você leu' })),
    el('div', { class: 'barra' }, el('i', { style: `width:${Math.round(s.size / total * 100)}%` })),
    el('div', { class: 'fonte-mini' }, el('span', { texto: 'Leu onde?' }),
      ...[['app', '📱 Celular'], ['papel', '📖 Bíblia de papel']].map(([f, nome]) => el('button', { class: modoLidos.fonte === f ? 'ativa' : '', onclick: () => { modoLidos.fonte = f; E.config.ultimaFonte = f; salvar(); barraLidos(); } }, nome))),
    el('div', { class: 'linha' },
      el('button', { class: 'btn', style: 'flex:1', onclick: sairModoLidos }, '✓ Pronto'),
      el('button', { class: 'btn fantasma', onclick: () => { const t = new Set(Array.from({ length: total }, (_, i) => i + 1)); const antes = definirVersos(b, c, t, modoLidos?.fonte); sairModoLidos(); if (antes < total) { aviso('🎉 Capítulo marcado como lido'); confete(false); } render(window.scrollY); } }, 'Capítulo todo')));
}


// ---------- MARCAÇÃO RÁPIDA (um toque na cor) ----------
function pintarVersos(k, cor) {
  const { b, c, vs } = lerSel(k); if (aba !== 'ler' || E.pos.b !== b || E.pos.c !== c) return;
  for (const v of vs) { const e = document.getElementById(`v${v}`); if (!e) continue;
    if (cor) { e.classList.add('salvo', 'pinta'); e.style.setProperty('--mc', cor); } else { const mc = marcaDe(b, c, v); if (mc) e.style.setProperty('--mc', mc.cor); else { e.classList.remove('salvo'); e.style.removeProperty('--mc'); } } }
}
function marcarRapida(k, cor, quieto) {
  const ja = E.rapidas.find((x) => x.r === k);
  if (ja) { ja.cor = cor; ja.d = Date.now(); E.rapidas = [...E.rapidas.filter((x) => x !== ja), ja]; }
  else E.rapidas.push({ id: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, r: k, cor, d: Date.now(), titulo: '', desc: '' });
  E.config.coresRapidas = [cor, ...(E.config.coresRapidas || CORES_RAPIDAS).filter((x) => x !== cor)].slice(0, 8);
  salvar(); pintarVersos(k, cor);
  if (E.config.vibrar && navigator.vibrate) try { navigator.vibrate(12); } catch { /* */ }
  if (quieto) return;
  const ag = new Date(); aviso(`🎨 ${nomeK(k, true)} marcado ${ag.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })}, ${agoraHora(ag)} · em Anotações › Marcações › Rápidas`);
  limparSelecao();
}
function tirarRapida(k) {
  const { b, c, vs } = lerSel(k);
  E.rapidas = E.rapidas.filter((x) => { const y = lerSel(x.r); return !(y.b === b && y.c === c && y.vs.some((v) => vs.includes(v))); });
  salvar(); pintarVersos(k, null); aviso('Marcação rápida removida'); limparSelecao();
}
function linhaRapida(k) {
  const { b, c, vs } = lerSel(k);
  const tem = E.rapidas.some((x) => { const y = lerSel(x.r); return y.b === b && y.c === c && y.vs.some((v) => vs.includes(v)); });
  const cores = E.config.coresRapidas || CORES_RAPIDAS;
  return el('div', { class: 'linha-rapida' }, el('span', { class: 'rapida-rotulo', texto: '🎨' }),
    el('div', { class: 'rapida-cores' },
      el('button', { class: 'cor-rapida mais', 'aria-label': 'Mais cores', onclick: () => abrirPainel(() => desenharPaleta(k)) }, '＋'),
      tem ? el('button', { class: 'cor-rapida tirar', 'aria-label': 'Tirar marcação rápida', onclick: () => tirarRapida(k) }, '⌫') : null,
      ...cores.map((cor) => el('button', { class: 'cor-rapida', style: `--c:${cor}`, 'aria-label': 'Marcar com esta cor', onclick: () => marcarRapida(k, cor) }))));
}
function desenharPaleta(k, aoEscolher) {
  $('#painel').replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: '🎨 Escolha a cor' }),
    k ? el('p', { class: 'suave', texto: nomeK(k) }) : null,
    el('div', { class: 'paleta-grande' }, ...CORES_MARCA.map((cor) => el('button', { class: 'cor-rapida grande', style: `--c:${cor}`, 'aria-label': 'Cor',
      onclick: () => { fecharPainel(); setTimeout(() => (aoEscolher ? aoEscolher(cor) : marcarRapida(k, cor)), 60); } }))));
}

// ---------- TELA: MARCAÇÕES RÁPIDAS (juntar, dar título e montar sermão) ----------
let filtroCorRapida = null, selRapidas = new Set();
function diaRotulo(t) {
  const d = new Date(t), h = inicioDia(), dd = inicioDia(new Date(t));
  if (dd === h) return 'Hoje'; if (dd === h - 864e5) return 'Ontem';
  return d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
}
function telaRapidas(m) {
  add(m, abasDoGrupo('anotacoes'), dicaLocal('Na leitura, segure um versículo e toque numa cor: ele aparece aqui, por dia.'));
  const usadas = [...new Set(E.rapidas.map((x) => x.cor))];
  const lista = [...E.rapidas].reverse().filter((x) => !filtroCorRapida || x.cor === filtroCorRapida);
  selRapidas = new Set([...selRapidas].filter((id) => E.rapidas.some((x) => x.id === id)));
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '🎨' }), el('div', {}, el('h2', { texto: 'Marcações rápidas' }),
      el('div', { class: 'suave', texto: `${E.rapidas.length} marcação(ões) · toque na cor ao selecionar um versículo` }))),
    el('div', { class: 'dica-rapidas', texto: 'Os versos marcados com cor, por dia. Para trocar a cor, toque na bolinha. Para apagar, selecione e toque em 🗑 Apagar.' }),
    usadas.length > 1 ? el('div', { class: 'filtro-cores' }, el('button', { class: 'chip' + (!filtroCorRapida ? ' ativa' : ''), onclick: () => { filtroCorRapida = null; render(window.scrollY); } }, 'Todas'),
      ...usadas.map((cor) => el('button', { class: 'cor-rapida' + (filtroCorRapida === cor ? ' ativa' : ''), style: `--c:${cor}`, 'aria-label': 'Filtrar por cor', onclick: () => { filtroCorRapida = filtroCorRapida === cor ? null : cor; render(window.scrollY); } }))) : null);
  if (!lista.length) { add(m, el('div', { class: 'vazio', texto: 'Nenhuma marcação rápida ainda. Na leitura, toque num versículo e escolha uma cor.' })); return; }
  let dia = null;
  for (const x of lista) {
    const rot = diaRotulo(x.d);
    if (rot !== dia) { dia = rot; add(m, el('div', { class: 'secao-titulo', texto: rot })); }
    add(m, cartaoRapida(x));
  }
  barraRapidas();
}
function cartaoRapida(x) {
  const { b, c, vs } = lerSel(x.r);
  const txt = el('div', { class: 'rapida-texto suave', texto: '…' });
  textoSel(E.config.versao, b, c, vs).then((t) => { txt.textContent = t.map((y) => y.t).join(' ').slice(0, 220) + (t.map((y) => y.t).join(' ').length > 220 ? '…' : ''); }).catch(() => {});
  const marcado = selRapidas.has(x.id);
  const caixa = el('div', { class: 'cartao rapida' + (marcado ? ' escolhida' : ''), style: `--c:${x.cor}` });
  caixa.append(
    el('div', { class: 'entre' },
      el('button', { class: 'rapida-check' + (marcado ? ' on' : ''), 'aria-label': 'Selecionar para juntar', onclick: () => { selRapidas.has(x.id) ? selRapidas.delete(x.id) : selRapidas.add(x.id); caixa.classList.toggle('escolhida'); caixa.querySelector('.rapida-check').classList.toggle('on'); barraRapidas(); } }, '✓'),
      el('button', { class: 'rapida-ref', onclick: () => abrir(b, c, vs[0]) }, el('b', { texto: nomeK(x.r) }), el('small', { texto: new Date(x.d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) })),
      el('button', { class: 'cor-rapida', style: `--c:${x.cor}`, 'aria-label': 'Trocar cor', onclick: () => abrirPainel(() => desenharPaleta(null, (cor) => { x.cor = cor; salvar(); render(window.scrollY); })) })),
    txt,
    el('div', { class: 'linha rapida-acoes' },
      el('button', { class: 'link perigo', onclick: () => confirmarApagar({ titulo: `Apagar a marcação de ${nomeK(x.r)}?`, nome: x.titulo || '', acao: () => { E.rapidas = E.rapidas.filter((y) => y !== x); salvar(); }, depois: () => render(window.scrollY) }) }, 'Apagar')));
  return caixa;
}
function barraRapidas() {
  let bar = $('#barraRapidas');
  if (aba !== 'rapidas' || !selRapidas.size) { bar?.remove(); return; }
  if (!bar) { bar = el('div', { id: 'barraRapidas', class: 'barra-caps' }); document.body.append(bar); }
  bar.replaceChildren(alcaArrastar(),
    el('div', { class: 'entre' }, el('b', { texto: `${selRapidas.size} selecionada(s)` }),
      el('button', { class: 'link', onclick: () => { E.rapidas.forEach((x) => selRapidas.add(x.id)); render(window.scrollY); } }, 'Todas')),
    el('div', { class: 'linha' },
      el('button', { class: 'btn', style: 'flex:1', onclick: () => confirmarApagar({ titulo: `Apagar ${selRapidas.size} marcação(ões)?`, texto: 'Os versos voltam a ficar sem cor. As anotações continuam.', acao: () => { E.rapidas = E.rapidas.filter((y) => !selRapidas.has(y.id)); selRapidas.clear(); salvar(); render(window.scrollY); } }) }, '🗑 Apagar selecionadas'),
      el('button', { class: 'btn fantasma', 'aria-label': 'Cancelar', onclick: () => { selRapidas.clear(); render(window.scrollY); } }, '✕')));
}
function desenharJuntar() {
  const itens = E.rapidas.filter((x) => selRapidas.has(x.id)).sort((a, b) => a.d - b.d);
  const juntar = (mc) => {
    for (const x of itens) if (!mc.itens.some((i) => i.r === x.r)) mc.itens.push({ r: x.r, d: x.d });
    const notas = itens.filter((x) => x.titulo || x.desc).map((x) => `• ${nomeK(x.r)}${x.titulo ? ` — ${x.titulo}` : ''}${x.desc ? `: ${x.desc}` : ''}`);
    if (notas.length) mc.desc = [mc.desc, ...notas].filter(Boolean).join('\n').slice(0, 3000);
    if ($('#painelManter')?.checked !== true) E.rapidas = E.rapidas.filter((x) => !selRapidas.has(x.id));
    selRapidas.clear(); salvar(); fecharPainel();
    aviso(`📝 ${itens.length} versículo(s) em "${mc.titulo}"`); confete(false);
    setTimeout(() => { navMarca = mc.id; irAba('marcas'); }, 120);
  };
  const manter = el('input', { type: 'checkbox', id: 'painelManter' });
  $('#painel').replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: '📝 Juntar numa marcação' }),
    el('p', { class: 'suave', texto: `${itens.length} versículo(s): ${itens.map((x) => nomeK(x.r, true)).join(', ')}` }),
    el('div', { class: 'secao-titulo', texto: 'Nova marcação (ex.: sermão de domingo)' }),
    formMarcacao(null, (mc) => juntar(mc)),
    E.marcacoes.length ? el('div', { class: 'secao-titulo', texto: 'Ou juntar numa que já existe' }) : null,
    ...E.marcacoes.slice(-20).reverse().map((mc) => el('button', { class: 'item-tour', onclick: () => juntar(mc) },
      el('span', { class: 'item-tour-ic', style: `background:${mc.cor}`, texto: '🖍️' }), el('span', {}, el('b', { texto: mc.titulo }), el('small', { texto: `${mc.itens.length} versículo(s)` })), el('span', { class: 'seta', texto: '›' }))),
    el('label', { class: 'ajuste' }, el('span', { texto: 'Manter também nas marcações rápidas' }), manter));
}


// ---------- ONDE LEU: Bíblia de papel ou celular ----------
function perguntarFonte(n, fn, tipo) {
  $('#painel').hidden || fecharPainel();
  abrirPainel(() => {
    const ultima = E.config.ultimaFonte || 'papel';
    const op = (f, ic, nome, sub) => el('button', { class: 'fonte-op' + (ultima === f ? ' sugerida' : ''), onclick: () => { E.config.ultimaFonte = f; salvar(); fecharPainel(); setTimeout(() => fn(f), 60); } },
      el('span', { class: 'fonte-ic', texto: ic }), el('span', {}, el('b', { texto: nome }), el('small', { texto: sub })));
    $('#painel').replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: `Onde você leu ${tipo === 'versiculos' ? (n > 1 ? `estes ${n} versículos` : 'este versículo') : (n > 1 ? `estes ${n} capítulos` : 'este capítulo')}?` }),
      el('p', { class: 'suave', texto: 'Vai junto para o progresso e os relatórios, separado por onde você leu.' }),
      el('div', { class: 'fonte-ops' },
        op('papel', '📖', 'Na Bíblia de papel', 'A sua Bíblia de casa ou da igreja'),
        op('app', '📱', 'No celular', 'Aqui pelo aplicativo')),
      el('button', { class: 'btn fantasma largo', onclick: () => fecharPainel() }, 'Cancelar'));
  });
}
function contaFonte(dias) {
  // capítulos lidos no período, separados por onde leu
  const ini = dias ? inicioDia() - (dias - 1) * 864e5 : 0;
  let papel = 0, app = 0;
  for (const [k, t] of Object.entries(E.lidos)) { if (t < ini) continue; if (E.papel[k]) papel++; else app++; }
  return { papel, app, total: papel + app };
}
function cartaoFonte() {
  const corpo = el('div'), filtros = el('div', { class: 'filtros-tempo cinco' });
  let f = 'semana';
  const PER = { hoje: 1, semana: 7, mes: 30, ano: 365, tudo: 0 };
  const desenhar = () => {
    filtros.querySelectorAll('button').forEach((x) => x.classList.toggle('ativa', x.dataset.f === f));
    const c = contaFonte(PER[f]), t = Math.max(1, c.total);
    corpo.replaceChildren(
      el('div', { class: 'fonte-barra' }, el('i', { class: 'f-app', style: `width:${c.app / t * 100}%` }), el('i', { class: 'f-papel', style: `width:${c.papel / t * 100}%` })),
      el('div', { class: 'tempo-caixas' },
        el('div', { class: 'tempo-caixa', style: '--cor:var(--ouro)' }, el('span', { texto: '📱' }), el('b', { texto: c.app }), el('small', { texto: 'capítulos no celular' })),
        el('div', { class: 'tempo-caixa', style: '--cor:var(--azul)' }, el('span', { texto: '📖' }), el('b', { texto: c.papel }), el('small', { texto: 'capítulos na Bíblia de papel' }))),
      el('p', { class: 'suave pequeno', texto: c.total ? `${c.total} capítulo(s) no período · ${Math.round(c.papel / t * 100)}% na Bíblia de papel` : 'Nenhum capítulo lido neste período ainda.' }));
  };
  [['hoje', 'Hoje'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano'], ['tudo', 'Tudo']].forEach(([k, nome]) => filtros.append(el('button', { 'data-f': k, onclick: () => { f = k; desenhar(); } }, nome)));
  desenhar();
  return el('div', { class: 'cartao cartao-fonte' }, el('div', { class: 'entre' }, el('h3', { texto: '📊 Por onde você leu' }), el('span', { class: 'selo', texto: 'Relatório' })), filtros, corpo);
}

// ---------- MAIS (outras telas; é só acrescentar aqui) ----------
const MENU_MAIS = [
  { ic: '🧭', nome: 'Estudar', sub: 'Linha do tempo e versos conectados', ir: () => { navTrilha = null; irAba('linha'); } },
  { ic: '📝', nome: 'Anotações e marcações', sub: 'O que entendi e as cores dos versos', ir: () => { navMarca = null; navSermao = null; irAba('notas'); } },
  { ic: '✍️', nome: 'Li na minha Bíblia', sub: 'Marcar a Bíblia de papel', ir: () => abrirPapel() },
  { ic: '🎵', nome: 'Música para ler', sub: 'Hinos e músicas do celular', se: 'musica', ir: () => abrirMusica() },
  { ic: '⏱', nome: 'Tempo e apps', sub: 'Bíblia x Instagram, YouTube…', ir: () => irAba('tempo') },
  { ic: '❓', nome: 'Ajuda', sub: 'Como usar cada parte, e o tour', ir: () => irAba('ajuda') },
  { ic: '⚙️', nome: 'Ajustes', sub: 'Leitura, funções, lembretes', ir: () => irAba('ajustes') },
];
function desenharMais() {
  $('#painel').replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: 'Mais' }),
    el('div', { class: 'grade-mais' }, ...MENU_MAIS.filter((x) => !x.se || E.config.recursos[x.se]).map((x) => el('button', { class: 'item-mais', onclick: () => { fecharPainel(); setTimeout(x.ir, 60); } },
      el('span', { class: 'item-mais-ic', texto: x.ic }), el('b', { texto: x.nome }), el('small', { texto: x.sub })))));
}

// ---------- MÚSICA (hinos instrumentais + músicas do celular) ----------
const musica = criarMusica(), meus = criarMeusAudios();
let abaMus = 'hinos', fonteMus = null; // qual das duas está tocando
const cfgMus = () => E.config.musica;
const minHino = (h) => Math.max(1, Math.round((h.dur * h.vezes + 1.2 * (h.vezes - 1)) / 60));
const tamanhoTxt = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(n > 1e8 ? 0 : 1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
function aplicarMusica() {
  const m = cfgMus();
  musica.definir({ instr: m.inst, volume: m.vol, repetir: m.repetir, aleatorio: m.aleatorio });
  meus.definir({ volume: m.vol, repetir: m.repetir, aleatorio: m.aleatorio });
}
const tocadorAtivo = () => (fonteMus === 'minhas' ? meus : musica);
function abaixarMusica(sim) { musica.definir({ abaixar: sim }); meus.definir({ abaixar: sim }); }
async function abrirMusica(qual) {
  try { await Promise.all([musica.carregar(), meus.carregar().catch(() => [])]); } catch { aviso('Não foi possível abrir as músicas'); return; }
  if (qual) abaMus = qual;
  aplicarMusica(); abrirPainel(desenharMusica);
}
function tocarDe(fonte, ids, comecar) {
  const outro = fonte === 'minhas' ? musica : meus; outro.parar();
  fonteMus = fonte;
  (fonte === 'minhas' ? meus : musica).tocar(ids, { comecar }).catch(() => aviso('O som do celular não respondeu'));
}
function desenharMusica() {
  const m = cfgMus(), p = $('#painel');
  const redesenhar = () => { salvar(); if (!p.hidden) { const y = p.scrollTop; desenharMusica(); p.scrollTop = y; } };
  const chip = (ativo, txt, fn) => el('button', { class: 'chip-mus' + (ativo ? ' ativa' : ''), 'aria-pressed': String(ativo), onclick: () => { fn(); aplicarMusica(); redesenhar(); } }, txt);
  const vol = el('input', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(m.vol * 100)), 'aria-label': 'Volume da música', class: 'vol-mus' });
  vol.addEventListener('input', () => { m.vol = Number(vol.value) / 100; aplicarMusica(); });
  vol.addEventListener('change', () => salvar());
  const fonte = abaMus, tocador = fonte === 'minhas' ? meus : musica, st = fonteMus === fonte ? tocador.estado() : { hino: null };
  const lista = fonte === 'minhas' ? meus.lista() : musica.lista();
  const selKey = fonte === 'minhas' ? 'selMinhas' : 'sel';
  if (!Array.isArray(m[selKey])) m[selKey] = [];
  const selOrd = m[selKey].filter((id) => lista.some((h) => h.id === id)); // na ordem em que a pessoa escolheu
  const ordem = lista.map((h) => h.id);
  const abas = el('div', { class: 'abas-mus', role: 'tablist' },
    ...[['hinos', '🎹 Hinos'], ['minhas', '📁 Minhas músicas']].map(([id, nome]) => el('button', { role: 'tab', 'aria-selected': String(abaMus === id), class: abaMus === id ? 'ativa' : '', onclick: () => { abaMus = id; redesenhar(); } }, nome)));
  const agora = st.hino ? el('div', { class: 'tocando-agora' }, el('div', { class: 'onda' + (st.pausado ? ' parada' : '') }, el('i'), el('i'), el('i'), el('i')),
    el('div', { class: 'player-txt' }, el('b', { texto: st.hino.nome }), el('span', { texto: `${st.pausado ? 'Pausado' : 'Tocando'} · ${st.pos + 1} de ${st.total}${st.vezes ? ` · estrofe ${st.rep} de ${st.vezes}` : ''}` })),
    el('button', { class: 'btn pequeno fantasma', 'aria-label': 'Anterior', onclick: () => tocador.pular(-1) }, '⏮'),
    el('button', { class: 'btn pequeno', 'aria-label': st.pausado ? 'Continuar' : 'Pausar', onclick: () => tocador.alternar() }, st.pausado ? '▶' : '⏸'),
    el('button', { class: 'btn pequeno fantasma', 'aria-label': 'Próxima', onclick: () => tocador.pular(1) }, '⏭'),
    el('button', { class: 'btn pequeno fantasma', 'aria-label': 'Parar a música', onclick: () => tocador.parar() }, '⏹')) : null;
  const linhaItem = (h, sub) => {
    const marcado = selOrd.includes(h.id), tocandoEste = st.hino?.id === h.id;
    return el('div', { class: 'hino' + (marcado ? ' marcado' : '') + (tocandoEste ? ' agora' : '') },
      el('button', { class: 'hino-sel', role: 'checkbox', 'aria-checked': String(marcado), 'aria-label': `Escolher ${h.nome}`, onclick: () => { m[selKey] = marcado ? m[selKey].filter((x) => x !== h.id) : [...m[selKey].filter((x) => x !== h.id), h.id]; redesenhar(); } },
        el('span', { class: 'caixa-sel', texto: marcado ? String(selOrd.indexOf(h.id) + 1) : '' }),
        el('span', { class: 'hino-txt' }, el('b', { texto: h.nome }), el('small', { texto: sub }))),
      el('button', { class: 'btn pequeno fantasma', 'aria-label': `Tocar ${h.nome}`, onclick: () => tocarDe(fonte, selOrd.includes(h.id) ? selOrd : [h.id], h.id) }, tocandoEste && !st.pausado ? '🔊' : '▶'),
      fonte === 'minhas' ? el('button', { class: 'btn pequeno fantasma', 'aria-label': `Apagar ${h.nome}`, onclick: () => perguntarApagarMusica(h) }, '🗑') : null);
  };
  const acoes = el('div', { class: 'acoes-mus' },
    el('button', { class: 'btn', disabled: !selOrd.length, onclick: () => tocarDe(fonte, selOrd) }, selOrd.length ? `▶ Tocar ${selOrd.length === 1 ? 'a escolhida' : `as ${selOrd.length} escolhidas`}` : 'Escolha na lista abaixo'),
    lista.length ? el('button', { class: 'btn fantasma', onclick: () => tocarDe(fonte, ordem) }, '▶ Tocar todas') : null,
    selOrd.length ? el('button', { class: 'btn fantasma', onclick: () => { m[selKey] = []; redesenhar(); } }, 'Limpar') : null);
  let corpo;
  if (fonte === 'hinos') {
    corpo = [
      el('p', { class: 'suave pequeno-txt', texto: 'Hinos conhecidos tocados com som gravado de instrumentos de verdade, sem vozes. Escolha vários: eles tocam um depois do outro, e cada um se repete pelas estrofes.' }),
      el('div', { class: 'linha-mus col' }, el('span', { texto: 'Instrumento' }), el('div', { class: 'chips-mus' }, ...INSTRUMENTOS.map(([id, nome]) => chip(m.inst === id, nome, () => (m.inst = id))))),
      agora, acoes,
      el('div', { class: 'lista-hinos' }, ...lista.map((h) => linhaItem(h, `${h.tema} · ~${minHino(h)} min · ${h.melodia}`))),
      el('p', { class: 'suave pequeno-txt', texto: 'Melodias de domínio público (Open Hymnal Project). Sons de instrumentos: "tonejs-instruments" de Nicholaus Brosowsky (VSCO-2, Freesound), licença CC BY 3.0. Os nomes são os usados nos hinários em português. Funciona sem internet.' })];
  } else {
    const entrada = el('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac', multiple: true, hidden: true, 'aria-hidden': 'true' });
    entrada.addEventListener('change', async () => {
      const arqs = [...(entrada.files || [])]; entrada.value = '';
      if (!arqs.length) return;
      aviso(`Guardando ${arqs.length} música(s)…`);
      try {
        const r = await meus.adicionar(arqs);
        aviso(r.ok ? `🎵 ${r.ok} música(s) adicionada(s)${r.recusados ? ` · ${r.recusados} não era(m) áudio` : ''}` : 'Nenhum arquivo de áudio foi escolhido');
      } catch { aviso('Não coube no celular. Libere espaço e tente de novo.'); }
      redesenhar();
    });
    const total = lista.reduce((s, x) => s + (x.tamanho || 0), 0);
    corpo = [
      el('p', { class: 'suave pequeno-txt', texto: 'Toque as músicas que você já tem no celular (MP3 e outros), como instrumentais de 1 hora. O app guarda uma cópia aqui dentro, então tocam mesmo sem internet.' }),
      el('button', { class: 'btn largo btn-adicionar-mus', onclick: () => entrada.click() }, '＋ Adicionar músicas do celular'), entrada,
      agora, lista.length ? acoes : null,
      lista.length ? el('div', { class: 'lista-hinos' }, ...lista.map((h) => linhaItem(h, tamanhoTxt(h.tamanho || 0)))) : el('div', { class: 'vazio-mus' }, el('span', { texto: '🎧' }), el('p', { texto: 'Nenhuma música ainda. Toque em "Adicionar músicas do celular" e escolha os arquivos.' })),
      lista.length ? el('p', { class: 'suave pequeno-txt', texto: `${lista.length} música(s) · ${tamanhoTxt(total)} guardados no app. Para liberar espaço, apague com 🗑.` }) : null];
  }
  p.replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: '🎵 Música para ler' }), abas,
    el('div', { class: 'linha-mus' }, el('span', { texto: 'Volume' }), vol),
    el('div', { class: 'chips-mus' }, chip(m.repetir, '🔁 Repetir a lista', () => (m.repetir = !m.repetir)), chip(m.aleatorio, '🔀 Embaralhar', () => (m.aleatorio = !m.aleatorio))),
    ...corpo);
}
function perguntarApagarMusica(h) {
  confirmarApagar({ titulo: 'Apagar esta música do app?', texto: `"${h.nome}" sai da lista do app. O arquivo original continua no seu celular.`, nome: h.nome,
    acao: async () => { await meus.remover(h.id); cfgMus().selMinhas = (cfgMus().selMinhas || []).filter((x) => x !== h.id); salvar(); }, depois: () => abrirMusica() });
}
function desenharMiniMusica() {
  const b = $('#miniMusica'); if (!b) return;
  const t = tocadorAtivo(), st = fonteMus ? t.estado() : { hino: null };
  if (!st.hino) { b.hidden = true; b.replaceChildren(); return; }
  b.hidden = false;
  b.replaceChildren(
    el('button', { class: 'mini-nome', 'aria-label': 'Abrir a música', onclick: () => abrirMusica(fonteMus) }, el('span', { class: 'onda pequena' + (st.pausado ? ' parada' : '') }, el('i'), el('i'), el('i')), el('span', { texto: st.hino.nome })),
    el('button', { class: 'mini-bt', 'aria-label': st.pausado ? 'Continuar música' : 'Pausar música', onclick: () => t.alternar() }, st.pausado ? '▶' : '⏸'),
    el('button', { class: 'mini-bt', 'aria-label': 'Próxima música', onclick: () => t.pular(1) }, '⏭'),
    el('button', { class: 'mini-bt', 'aria-label': 'Parar a música', onclick: () => t.parar() }, '✕'));
}
const aoMudarMusica = () => { desenharMiniMusica(); if (!$('#painel').hidden && $('#painel .abas-mus')) { const y = $('#painel').scrollTop; desenharMusica(); $('#painel').scrollTop = y; } };
musica.ouvir(aoMudarMusica); meus.ouvir(aoMudarMusica);

// ----- vozes do celular (usadas na leitura e no tour) -----
let vozesLista = null;
async function listarVozes() {
  if (vozesLista) return vozesLista;
  try {
    if (nativo) vozesLista = (await Voz.getSupportedVoices()).voices || [];
    else if ('speechSynthesis' in window) { vozesLista = speechSynthesis.getVoices(); if (!vozesLista.length) { await new Promise((r) => setTimeout(r, 400)); vozesLista = speechSynthesis.getVoices(); } }
  } catch { vozesLista = []; }
  return vozesLista || [];
}
function vozEscolhida() { const n = E.config.vozNome; if (!n || !vozesLista) return -1; return vozesLista.findIndex((v) => v.name === n || v.voiceURI === n); }
function opcoesFala(texto) { const o = { text: texto, lang: 'pt-BR', rate: E.config.vozVel, pitch: 1.0, category: 'playback' }; const i = vozEscolhida(); if (i >= 0) o.voice = i; return o; }
function enunciado(texto) { const u = new SpeechSynthesisUtterance(texto); u.lang = 'pt-BR'; u.rate = E.config.vozVel; const i = vozEscolhida(); if (i >= 0) u.voice = vozesLista[i]; return u; }
function nomeVoz(v, i) {
  const n = String(v.name || `Voz ${i + 1}`).replace(/^pt-br-x-/i, '').replace(/[-_#]+/g, ' ').trim();
  return `${n}${/network|online/i.test(v.name || '') ? ' (internet)' : ''}`;
}
function cartaoVozes() {
  const caixa = el('div', { class: 'ajuste col' });
  listarVozes().then((vs) => {
    const pt = vs.map((v, i) => ({ v, i })).filter(({ v }) => /^pt/i.test(v.lang || ''));
    if (!pt.length) { caixa.replaceChildren(el('span', { texto: 'Voz' }), el('small', { class: 'suave', texto: 'Usa a voz padrão do celular.' })); return; }
    const sel = el('select', { 'aria-label': 'Escolher a voz' }, el('option', { value: '' }, 'Padrão do celular'),
      ...pt.map(({ v, i }) => el('option', { value: v.name || v.voiceURI, selected: E.config.vozNome && (v.name === E.config.vozNome || v.voiceURI === E.config.vozNome) }, `${nomeVoz(v, i)} · ${v.lang}`)));
    sel.addEventListener('change', () => { E.config.vozNome = sel.value; salvar(); });
    caixa.replaceChildren(el('span', { texto: `Voz (${pt.length} em português neste celular)` }),
      el('div', { class: 'linha' }, sel, el('button', { class: 'btn pequeno fantasma', onclick: () => falar('Esta é a voz que vai ler a Bíblia para você.').catch(() => aviso('Voz indisponível')) }, '▶ Ouvir')));
  });
  return caixa;
}

// ----- ouvido do próprio app (offline, sem internet): microfone da busca -----
const Ouvido = nativo ? registerPlugin('Ouvido') : (window.__OuvidoFalso || null);

// ----- ouvir: começa e para; o texto aparece enquanto a pessoa fala -----
let ouvidoParcial = null, ouvindoAgora = false;
async function comecarOuvir(aoParcial) {
  abaixarMusica(true); carregarNomes().catch(() => {});
  if (!Ouvido) throw new Error('O ouvido funciona no app instalado no celular.');
  ouvidoParcial?.remove?.();
  ouvidoParcial = await Ouvido.addListener('parcial', (d) => aoParcial?.(d.texto || ''));
  await Ouvido.ouvir(); ouvindoAgora = true;
}
async function pararOuvir() {
  if (!ouvindoAgora) return '';
  ouvindoAgora = false;
  try {
    const r = await Ouvido.parar(); return corrigirFala(r.texto || '');
  } finally { ouvidoParcial?.remove?.(); ouvidoParcial = null; abaixarMusica(false); }
}
const erroVoz = (e) => ({ CURTO: 'Fale um pouco mais e toque de novo no fim.', SEM_MICROFONE: 'Permita o microfone para procurar falando.' })[e?.message] || 'O microfone não funcionou agora. Tente de novo.';

// ----- corrigir o que o ouvido entendeu: palavras ensinadas + nomes da Bíblia parecidos -----
const NUMEROS_FALA = { um: 1, uma: 1, primeiro: 1, primeira: 1, dois: 2, duas: 2, segundo: 2, segunda: 2, tres: 3, terceiro: 3, terceira: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100 };
function numerosDaFala(t) {
  // "joão três dezesseis" → "joão 3 16"; "salmo cento e cinquenta" → "salmo 150"
  const ps = t.split(/\s+/), out = [];
  for (let i = 0; i < ps.length; i++) {
    let n = NUMEROS_FALA[normal(ps[i])];
    if (n === undefined) { out.push(ps[i]); continue; }
    let j = i;
    while (j + 2 < ps.length && normal(ps[j + 1]) === 'e' && NUMEROS_FALA[normal(ps[j + 2])] !== undefined && NUMEROS_FALA[normal(ps[j + 2])] < n) { n += NUMEROS_FALA[normal(ps[j + 2])]; j += 2; }
    const prox = ps[i - 1] && /^(capitulo|versiculo|verso|livro)$/.test(normal(ps[i - 1]));
    const ordinal = /^(primeir|segund|terceir)/.test(normal(ps[i])) && !prox;
    out.push(ordinal ? ps[i] : String(n)); i = j;
  }
  return out.join(' ');
}
let NOMES_BIBLIA = null, NOMES_ARQ = null;
async function carregarNomes() { if (!NOMES_ARQ) NOMES_ARQ = (await json('data/nomes.json')) || []; await carregarHistorias().catch(() => {}); NOMES_BIBLIA = null; }
function nomesBiblia() {
  if (NOMES_BIBLIA) return NOMES_BIBLIA;
  const s = new Set([...LIVROS.map((l) => l.nome.replace(/^\d\s/, '')), ...(NOMES_ARQ || [])]);
  for (const h of HISTORIAS || []) for (const p of h.p || []) s.add(p);
  for (const g of GLOSSARIO || []) if (g.t && g.t.length >= 4) s.add(g.t);
  const lista = [...s].filter((x) => x.length >= 4).map((x) => ({ x, n: normal(x) }));
  if (NOMES_ARQ) NOMES_BIBLIA = lista;
  return lista;
}
function distancia(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 99;
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let ant = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, ant + (a[i - 1] === b[j - 1] ? 0 : 1)); ant = t; } }
  return d[b.length];
}
const COMUNS_FALA = new Set('onde fala sobre como quando quem qual porque para pela pelo isso esse essa este esta aquele minha minhas meu meus voce hoje ontem amanha capitulo versiculo verso livro biblia leitura ler li lido meta tempo historia historias explica explique significa quero saber deus senhor jesus cristo tela isso coisa'.split(' '));
function corrigirFala(t) {
  if (!t) return t;
  let s = ` ${t} `;
  // 1) palavras que a pessoa ensinou (ouviu → certo)
  for (const [ouviu, certo] of E.config.ensinadas || []) {
    const re = new RegExp(`(^|[^a-zà-ÿ0-9])${escRe(ouviu)}(?=[^a-zà-ÿ0-9]|$)`, 'gi');
    s = s.replace(re, (m, a) => a + certo);
  }
  s = numerosDaFala(s.trim());
  // 2) nomes da Bíblia parecidos (ex.: "nabuco do no sor" → "Nabucodonosor", "eliseo" → "Eliseu")
  const nomes = nomesBiblia(), pal = s.split(/\s+/);
  const out = [];
  for (let i = 0; i < pal.length; i++) {
    let feito = false;
    for (const tam of [4, 3, 2, 1]) {
      if (i + tam > pal.length) continue;
      const pedaco = pal.slice(i, i + tam).join(''), np = normal(pedaco);
      if (np.length < 4 || /\d/.test(np) || (tam === 1 && COMUNS_FALA.has(np))) continue;
      if (tam > 1) { const ini = normal(pal[i]), fim = normal(pal[i + tam - 1]); if (PALAVRAS_VAZIAS.has(ini) || PALAVRAS_VAZIAS.has(fim) || ini.length < 2 || nomes.some((o) => o.n === ini || o.n === fim)) continue; }
      let melhor = null, md = 99;
      for (const o of nomes) { if (o.n === np) { melhor = o; md = 0; break; } const dd = distancia(np, o.n); if (dd < md) { md = dd; melhor = o; } }
      const lim = np.length >= 9 ? 2 : np.length >= 6 ? 1 : 0;
      if (melhor && md <= lim && (tam > 1 || md > 0 || pal[i] !== melhor.x)) { out.push(melhor.x); i += tam - 1; feito = true; break; }
    }
    if (!feito) out.push(pal[i]);
  }
  return out.join(' ');
}

// microfone da busca: toque para ouvir, toque de novo para parar (o texto só vai para a caixa)
let ouvindoCampo = null;
async function ouvirPergunta(campo, botao) {
  if (ouvindoCampo === campo) {
    ouvindoCampo = null; botao.classList.remove('ouvindo'); botao.setAttribute('aria-label', 'Falar');
    try { const t = await pararOuvir(); if (t) { campo.value = t; campo.dispatchEvent(new Event('input')); campo.focus(); } } catch (e) { aviso(erroVoz(e)); }
    return;
  }
  if (ouvindoCampo) return;
  const antes = campo.value;
  try {
    await comecarOuvir((parcial) => { campo.value = parcial; });
    ouvindoCampo = campo; botao.classList.add('ouvindo'); botao.setAttribute('aria-label', 'Parar de ouvir'); aviso('🎤 Ouvindo… toque de novo para parar');
  } catch (e) { campo.value = antes; aviso(erroVoz(e)); }
}

function procurarTexto(t) { ultimaBusca = t; irAba('busca'); }

// ----- segurar um versículo: menu com significado, explicação e marcar como lido -----
let palavraSegurada = null;
function segurarVerso(b, c, v) {
  const pt = ultimoToquePt, w0 = pt && Date.now() - pt.t < 3000 ? palavraNoPonto(pt.x, pt.y) : null;
  palavraSegurada = w0 && w0.length >= 4 && !PALAVRAS_VAZIAS.has(normal(w0)) ? w0 : null;
  if (!selec || selec.b !== b || selec.c !== c || !selec.vs.includes(v)) { if (selec && (selec.b !== b || selec.c !== c)) limparSelecao(); tocarVersiculo(b, c, v); }
  else mostrarBarraSel();
  if (E.config.vibrar && navigator.vibrate) try { navigator.vibrate(15); } catch { /* */ }
}
// ----- onde a pessoa tocou (para saber a palavra segurada) -----
let ultimoToquePt = null;
document.addEventListener('pointerdown', (ev) => { ultimoToquePt = { x: ev.clientX, y: ev.clientY, t: Date.now() }; }, true);
function palavraNoPonto(x, y) {
  let no, pos;
  if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); if (!r) return null; no = r.startContainer; pos = r.startOffset; }
  else if (document.caretPositionFromPoint) { const r = document.caretPositionFromPoint(x, y); if (!r) return null; no = r.offsetNode; pos = r.offset; }
  if (!no || no.nodeType !== 3 || no.parentElement?.closest('sup')) return null;
  const t = no.textContent, letra = /[A-Za-zÀ-ÿ]/;
  let i = pos, f = pos;
  while (i > 0 && letra.test(t[i - 1])) i--;
  while (f < t.length && letra.test(t[f])) f++;
  const w = t.slice(i, f);
  return w.length >= 3 && w.length <= 30 ? w : null;
}
// ----- arrastar a alça para selecionar vários versículos -----
let ancoraSel = null;
function posicionarAlcaSel() {
  let a = $('#alcaSel');
  if (!selec || aba !== 'ler' || modoLidos) { a?.remove(); return; }
  const ult = document.getElementById(`v${selec.vs[selec.vs.length - 1]}`); if (!ult) { a?.remove(); return; }
  if (!a) {
    a = el('div', { id: 'alcaSel', class: 'alca-sel', role: 'slider', 'aria-label': 'Arraste para selecionar mais versículos', tabindex: '-1' }, el('span', { texto: '⇕' }));
    document.body.append(a); ligarArrasteSel(a);
  }
  const rs = ult.getClientRects(), r = rs[rs.length - 1];
  a.style.cssText = `left:${Math.min(innerWidth - 46, r.right + window.scrollX - 8)}px;top:${r.bottom + window.scrollY - 6}px`;
}
function ligarArrasteSel(a) {
  let rolar = 0, ptY = 0;
  const auto = () => { if (!rolar) return; window.scrollBy(0, rolar); estender(lastX, ptY); requestAnimationFrame(auto); };
  let lastX = 0;
  const estender = (x, y) => {
    a.style.visibility = 'hidden'; const alvo = document.elementFromPoint(x, y)?.closest('.vers'); a.style.visibility = '';
    if (!alvo || !selec) return;
    const v = +alvo.dataset.v, ini = Math.min(ancoraSel, v), fim = Math.max(ancoraSel, v);
    const novos = Array.from({ length: fim - ini + 1 }, (_, i) => ini + i);
    if (novos.join() === selec.vs.join()) return;
    document.querySelectorAll('.vers.sel').forEach((e) => e.classList.remove('sel'));
    selec.vs = novos; novos.forEach((n) => document.getElementById(`v${n}`)?.classList.add('sel'));
    if (E.config.vibrar && navigator.vibrate) try { navigator.vibrate(5); } catch { /* */ }
    mostrarBarraSel();
  };
  a.addEventListener('pointerdown', (ev) => {
    ev.preventDefault(); a.classList.add('arrastando'); try { a.setPointerCapture(ev.pointerId); } catch { /* */ }
    ancoraSel = selec?.vs[0] ?? null; lastX = ev.clientX; ptY = ev.clientY;
  });
  a.addEventListener('pointermove', (ev) => {
    if (!a.classList.contains('arrastando') || ancoraSel == null) return;
    lastX = ev.clientX; ptY = ev.clientY;
    const antes = rolar; rolar = ev.clientY > innerHeight - 170 ? 9 : ev.clientY < 120 ? -9 : 0;
    if (rolar && !antes) requestAnimationFrame(auto);
    estender(ev.clientX, ev.clientY - 28);
    a.style.top = `${ev.clientY + window.scrollY - 18}px`;
  });
  const soltar = () => { rolar = 0; a.classList.remove('arrastando'); posicionarAlcaSel(); };
  a.addEventListener('pointerup', soltar); a.addEventListener('pointercancel', soltar);
}

// ---------- CAIXINHAS (partes do capítulo) ----------
function conjuntoLido(b, c) { const k = `${b}.${c}`; return new Set(E.lidos[k] ? Array.from({ length: versosNoCap(b, c) }, (_, i) => i + 1) : (E.versos[k] || [])); }
function contarVersosDia(k, delta) {
  // quantos versículos de cada capítulo você leu HOJE (para a meta mostrar o parcial)
  if (!delta) return; const d = hojeStr();
  for (const x of Object.keys(E.versosDia)) if (x !== d) delete E.versosDia[x];
  const dia = E.versosDia[d] || (E.versosDia[d] = {});
  dia[k] = Math.max(0, (dia[k] || 0) + delta); if (!dia[k]) delete dia[k];
}
function definirVersos(b, c, s, fonte) {
  const k = `${b}.${c}`, total = versosNoCap(b, c), antes = conjuntoLido(b, c).size;
  if (s.size >= total) { delete E.versos[k]; if (!E.lidos[k]) E.lidos[k] = Date.now(); if (fonte === 'papel') E.papel[k] = Date.now(); else if (fonte === 'app') delete E.papel[k]; }
  else { delete E.lidos[k]; delete E.papel[k]; if (s.size) E.versos[k] = [...s].sort((x, y) => x - y); else delete E.versos[k]; }
  if (s.size > antes) E.dias[hojeStr()] = 1;
  somarTempo('versos', s.size - antes);
  contarVersosDia(k, s.size - antes);
  if (fonte === 'papel' && s.size !== antes) somarTempo('papel', (s.size - antes) * segundosCap(b, c) / total);
  salvar();
  return antes;
}
function botaoCaixinha(b, c, vs) {
  const bt = el('button', { class: 'btn-caixinha' });
  const pintar = () => { const s = conjuntoLido(b, c), ok = vs.every((v) => s.has(v)); bt.classList.toggle('ok', ok);
    bt.textContent = ok ? `✓ Parte lida (v.${vs[0]}–${vs[vs.length - 1]})` : `Li esta parte · v.${vs[0]}–${vs[vs.length - 1]}`; };
  bt.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const s = conjuntoLido(b, c), ok = vs.every((v) => s.has(v)), total = versosNoCap(b, c);
    vs.forEach((v) => (ok ? s.delete(v) : s.add(v)));
    const antes = definirVersos(b, c, s);
    if (!ok) somarTempo('caixas', 1); else somarTempo('caixas', -1); salvar();
    pintar();
    if (!ok && s.size >= total && antes < total) { aviso('🎉 Capítulo completo!'); confete(false); render(window.scrollY); if (E.config.lembrete.ativo) agendarLembrete(true); }
    else if (!ok) aviso(`✓ Parte lida · faltam ${total - s.size} versículo(s) no capítulo`);
  });
  pintar();
  return bt;
}
function faltaNoCap() {
  const { b, c, v } = E.pos, k = `${b}.${c}`; if (E.lidos[k]) return '';
  const total = versosNoCap(b, c), lidos = conjuntoLido(b, c).size || Math.max(0, (v || 1) - 1);
  if (!lidos) return '';
  const falta = Math.max(1, total - lidos);
  return ` · faltam ${falta} vers. (~${Math.max(1, Math.round(segundosCap(b, c) * falta / total / 60))} min)`;
}
function capParcial() {
  // capítulo começado (caixinhas/papel) para terminar
  const ks = Object.keys(E.versos); if (!ks.length) return null;
  const k = ks.includes(`${E.pos.b}.${E.pos.c}`) ? `${E.pos.b}.${E.pos.c}` : ks[ks.length - 1];
  const [b, c] = k.split('.').map(Number), total = versosNoCap(b, c), n = E.versos[k].length;
  if (!total || n >= total) return null;
  const prox = Array.from({ length: total }, (_, i) => i + 1).find((x) => !E.versos[k].includes(x)) || 1;
  return { b, c, n, total, prox, seg: segundosCap(b, c) * (total - n) / total };
}
function cartaoTerminar() {
  const p = capParcial(); if (!p) return null;
  const l = livro(p.b);
  return el('button', { class: 'cartao-terminar', onclick: () => abrir(p.b, p.c, p.prox) },
    el('span', { class: 'mini-anel', style: `--p:${Math.round(p.n / p.total * 100)}` }),
    el('span', {}, el('b', { texto: `Termine ${l.nome} ${p.c}` }), el('small', { texto: `Você leu ${p.n} de ${p.total} versículos · faltam ~${Math.max(1, Math.round(p.seg / 60))} min. Termine para ir ao próximo!` })),
    el('span', { class: 'seta', texto: '›' }));
}

// ---------- META DE TEMPO + SUGESTÕES (curtos e longos alternados) ----------
function minutosHoje() { const d = E.tempo[hojeStr()]; return d ? (d.leitura + d.papel) / 60 : 0; }
function sugestaoTempo(max = 5) {
  const restante = Math.max(0, E.config.metaMin * 60 - minutosHoje() * 60);
  const lista = []; let soma = 0;
  const p = capParcial();
  if (p) { lista.push({ b: p.b, c: p.c, seg: p.seg, tipo: 'terminar' }); soma += p.seg; }
  const pool = (E.plano ? capsDoEscopo(E.plano.escopo) : capsDoEscopo('biblia')).filter(([b, c]) => !E.lidos[`${b}.${c}`] && !(p && p.b === b && p.c === c));
  // começa perto de onde você está lendo
  const i0 = Math.max(0, pool.findIndex(([b, c]) => b > E.pos.b || (b === E.pos.b && c >= E.pos.c)));
  const ordem = [...pool.slice(i0), ...pool.slice(0, i0)];
  const curtos = [...pool].sort((x, y) => segundosCap(...x) - segundosCap(...y));
  const usados = new Set(lista.map((x) => `${x.b}.${x.c}`));
  let vezCurto = soma > 0 || (lista.length % 2 === 1);
  let io = 0, ic = 0;
  const alvo = restante || 6 * 60;
  while (lista.length < max && (soma < alvo || lista.length < 2)) {
    let esc = null;
    if (vezCurto) { while (ic < curtos.length && usados.has(curtos[ic].join('.'))) ic++; esc = curtos[ic]; }
    else { while (io < ordem.length && usados.has(ordem[io].join('.'))) io++; esc = ordem[io]; }
    if (!esc) break;
    usados.add(esc.join('.')); const seg = segundosCap(...esc);
    lista.push({ b: esc[0], c: esc[1], seg, tipo: vezCurto ? 'curto' : 'ordem' }); soma += seg; vezCurto = !vezCurto;
  }
  return { lista, restante, soma };
}
function dicaCurta() {
  const { lista } = sugestaoTempo(2); const x = lista[0]; if (!x) return '';
  return `${x.tipo === 'terminar' ? 'Termine' : 'Sugestão:'} ${livro(x.b).abrev} ${x.c} (~${Math.max(1, Math.round(x.seg / 60))} min).`;
}
function cartaoMeta() {
  const feito = minutosHoje(), meta = E.config.metaMin, pct = Math.min(100, Math.round(feito / meta * 100));
  const { lista, restante } = sugestaoTempo(5);
  const rotulo = { terminar: 'termine', curto: 'curtinho', ordem: 'na sequência' };
  return el('div', { class: 'cartao cartao-meta' },
    el('div', { class: 'meta-topo' },
      el('div', { class: 'anel grande', style: `--p:${pct};--cor:var(--ouro)` }, el('b', { texto: `${Math.round(feito)}` }), el('small', { texto: `de ${meta} min` })),
      el('div', {}, el('h3', { texto: '🎯 Meta de tempo de hoje' }),
        el('p', { class: 'suave', texto: restante ? `Faltam ${Math.ceil(restante / 60)} min. Leia no app ou na sua Bíblia de papel — tudo conta.` : '✓ Meta cumprida! Quer ir além?' }))),
    el('div', { class: 'suave pequeno', texto: '📚 Sugestão para completar (alterna capítulos curtos e da sequência):' }),
    el('div', { class: 'plano-caps' }, ...lista.map((x) => el('button', { class: 'chip-cap' + (x.tipo === 'curto' ? ' rapido' : x.tipo === 'terminar' ? ' terminar' : ''), onclick: () => abrir(x.b, x.c) },
      `${livro(x.b).abrev} ${x.c}`, el('small', { texto: `${rotulo[x.tipo]} · ~${Math.max(1, Math.round(x.seg / 60))} min` })))),
    el('div', { class: 'opcoes meta-opcoes' }, ...[5, 10, 15, 20, 30, 45, 60].map((n) => el('button', { class: meta === n ? 'ativa' : '', onclick: () => { E.config.metaMin = n; salvar(); render(window.scrollY); } }, `${n} min`))));
}

// ---------- TEMPO EM OUTROS APPS (Android) ----------
let usoPermitido = null, usoHoje = [];
const nomeApp = (pk) => E.nomesApps[pk] || NOMES_PADRAO[pk] || pk.split('.').pop();
async function sincronizarUso() {
  if (!nativo) return;
  try {
    const r = await Uso.usoDias({ dias: 10 });
    usoPermitido = !!r.permitido; if (!usoPermitido) return;
    const vig = new Set(E.config.tempoApps.pacotes);
    for (const dia of r.dias || []) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dia.data)) continue;
      const d = { _outros: 0, _biblia: 0 };
      for (const a of dia.apps || []) {
        const pk = String(a.pacote || ''), sg = Math.min(86400, Math.max(0, Math.round(Number(a.seg) || 0)));
        if (!/^[A-Za-z0-9_.]{3,120}$/.test(pk)) continue;
        if (a.nome) E.nomesApps[pk] = String(a.nome).slice(0, 40);
        if (pk === MEU_PACOTE) d._biblia = sg; else if (vig.has(pk)) d[pk] = sg; else d._outros += sg;
      }
      E.apps[dia.data] = d;
      if (dia.data === hojeStr()) usoHoje = (dia.apps || []).filter((a) => a.pacote !== MEU_PACOTE).map((a) => ({ pk: a.pacote, seg: a.seg })).sort((x, y) => y.seg - x.seg).slice(0, 12);
    }
    salvar();
  } catch { /* sem parte nativa */ }
}
function configurarAlertas() {
  if (!nativo) return;
  const t = E.config.tempoApps;
  const livros = LIVROS.map((l, i) => [l.nome, Math.round(minutosLivroIniciante(i + 1) * 10) / 10, l.caps.length]).filter((x) => x[1] > 0);
  Uso.configurar({ ativo: t.ativo, limiteMin: t.limiteMin, intervaloMin: 45, resumoHora: t.resumoHora, pacotes: t.pacotes, dica: dicaCurta(), livros: livros.length === 66 ? JSON.stringify(livros) : '' }).catch(() => {});
}
function iniciarUso() {
  if (!nativo) return;
  sincronizarUso().then(() => {
    configurarAlertas();
    if (usoPermitido === false && !E.config.tempoApps.pedido) { const pedir = () => { if (tourAtivo || !E.config.tour.inicial) { setTimeout(pedir, 5000); return; } if ($('#painel').hidden) abrirPainel(desenharPedidoUso); }; setTimeout(pedir, 4500); }
    if (aba === 'inicio' && !navLivro) render(window.scrollY);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => sincronizarUso().then(() => { configurarAlertas(); if (aba === 'tempo') render(window.scrollY); }), 600); });
}
function pedirUso() { E.config.tempoApps.pedido = true; salvar(); Uso.abrirPermissao().catch(() => aviso('Abra: Configurações › Apps › Acesso especial › Acesso ao uso')); }
function desenharPedidoUso() {
  $('#painel').replaceChildren(el('div', { class: 'alca' }),
    el('div', { class: 'pedido-uso' }, el('div', { class: 'pedido-ic', texto: '📱⏱📖' }),
      el('h2', { texto: 'Bíblia x outros apps' }),
      el('p', { texto: 'Quer ver quanto tempo passa no Instagram, YouTube, Facebook e TikTok comparado com a Palavra? O app avisa quando os vídeos passarem do limite e manda o resumo do dia à noite.' }),
      el('p', { class: 'suave pequeno', texto: 'Na próxima tela, toque em “Bíblia Estudo” e ligue “Permitir acesso ao uso”. Tudo fica só no seu celular. Ele só mede — não bloqueia nada.' }),
      el('button', { class: 'btn largo', onclick: () => { fecharPainel(); pedirUso(); } }, 'Permitir no Android'),
      el('button', { class: 'btn fantasma largo', onclick: () => { E.config.tempoApps.pedido = true; salvar(); fecharPainel(); render(window.scrollY); } }, 'Agora não')));
}
function cartaoPedirUso() {
  if (!nativo || usoPermitido !== false || E.config.tempoApps.pedido) return null;
  return el('div', { class: 'cartao pedido-mini' }, el('b', { texto: '📱 Bíblia x vídeos: veja seu tempo' }),
    el('p', { class: 'suave pequeno', texto: 'Ligue o “Acesso ao uso” para comparar o tempo na Palavra com Instagram, YouTube, TikTok…' }),
    el('div', { class: 'linha' }, el('button', { class: 'btn', onclick: pedirUso }, 'Permitir'), el('button', { class: 'btn fantasma', onclick: () => { E.config.tempoApps.pedido = true; salvar(); render(window.scrollY); } }, 'Agora não')));
}
function totaisApps(dias) {
  // soma vídeos (apps vigiados), outros e tempo do app nos dias pedidos
  const vig = new Set(E.config.tempoApps.pacotes); let video = 0, outros = 0, app = 0; const porApp = {};
  for (const d of dias) { const a = E.apps[d]; if (!a) continue;
    for (const [pk, sg] of Object.entries(a)) { if (pk === '_outros') outros += sg; else if (pk === '_biblia') app += sg; else if (vig.has(pk)) { video += sg; porApp[pk] = (porApp[pk] || 0) + sg; } else outros += sg; } }
  return { video, outros, app, porApp };
}
function diasDoPeriodo(f) {
  const n = f === 'hoje' ? 1 : f === 'semana' ? 7 : f === 'mes' ? 30 : 365, out = [];
  for (let i = 0; i < n; i++) { const d = new Date(); d.setDate(d.getDate() - i); out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); }
  return out;
}
// ---------- Vídeos (YouTube, Instagram, TikTok, Facebook, Kwai…) com proveito / sem proveito ----------
let ytBlocos = [];
async function carregarYoutube() { if (!nativo) return ytBlocos; try { const r = await Uso.ytBlocos(); ytBlocos = Array.isArray(r.blocos) ? r.blocos.filter((b) => b && Number.isFinite(+b.id)) : []; } catch { /* */ } return ytBlocos; }
const diaDoBloco = (bl) => hojeStr(new Date(+bl.fim));
const proveitoDoBloco = (bl) => (bl.t === 'com' ? +bl.seg : bl.t === 'div' ? +bl.com || 0 : 0);
function proveitoDias(dias) { const s = new Set(dias); return ytBlocos.filter((bl) => s.has(diaDoBloco(bl))).reduce((t, bl) => t + proveitoDoBloco(bl), 0); }
function resumoYoutube(dias) {
  const s = new Set(dias); let com = 0, sem = 0, falta = 0;
  for (const bl of ytBlocos) { if (!s.has(diaDoBloco(bl))) continue; const c = proveitoDoBloco(bl); com += c; if (bl.t) sem += +bl.seg - c; else falta += +bl.seg; }
  return { com, sem, falta };
}
function cartaoYoutubeResumo() {
  const c = el('button', { class: 'cartao yt-mini', onclick: () => irAba('tempo') });
  const desenhar = () => { const r = resumoYoutube(diasDoPeriodo('semana')); c.replaceChildren(el('b', { texto: '📺 Vídeos nesta semana (YouTube, Instagram, TikTok, Facebook…)' }), el('span', { texto: `🙏 ${fmtTempo(r.com)} com proveito · 📱 ${fmtTempo(r.sem)} sem proveito${r.falta ? ` · ${fmtTempo(r.falta)} para marcar` : ''}` }), el('small', { class: 'suave', texto: 'Toque para marcar ou dividir ›' })); };
  desenhar(); carregarYoutube().then(desenhar); return c;
}
function cartaoYoutube() {
  const caixa = el('div', { class: 'cartao' });
  const desenhar = () => {
    const semana = diasDoPeriodo('semana'), r = resumoYoutube(semana), hoje = resumoYoutube(diasDoPeriodo('hoje'));
    const lista = ytBlocos.filter((bl) => semana.includes(diaDoBloco(bl))).sort((a, b) => b.fim - a.fim).slice(0, 12);
    const quando = (bl) => { const d = new Date(+bl.ini || +bl.fim), f = new Date(+bl.fim); return `${ehHoje(+bl.fim) ? 'Hoje' : d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric' })} · ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}–${f.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`; };
    const marcar = async (bl, tipo, com) => { bl.t = tipo; if (tipo === 'div') bl.com = com; else delete bl.com; try { await Uso.ytMarcar({ id: +bl.id, tipo, com: Math.round(com || 0) }); } catch { /* */ } desenhar(); };
    caixa.replaceChildren(el('h3', { texto: '📺 Vídeos: com proveito ou sem proveito?' }),
      el('p', { class: 'suave pequeno', texto: 'Hinos, estudos e conteúdo bíblico contam como com proveito e não entram no tempo perdido. Se foi um pouco de cada, arraste a barrinha.' }),
      el('div', { class: 'yt-resumo' },
        el('div', { class: 'yt-c com' }, el('b', { texto: fmtTempo(hoje.com) }), el('small', { texto: 'com proveito hoje' })),
        el('div', { class: 'yt-c sem' }, el('b', { texto: fmtTempo(hoje.sem) }), el('small', { texto: 'sem proveito hoje' })),
        el('div', { class: 'yt-c falta' }, el('b', { texto: fmtTempo(r.falta) }), el('small', { texto: 'falta marcar (7 dias)' }))),
      !nativo ? el('p', { class: 'suave pequeno', texto: 'No celular, os períodos em YouTube, Instagram, TikTok, Facebook, Kwai e outros apps de vídeo aparecem aqui para você marcar.' })
        : !lista.length ? el('p', { class: 'suave pequeno', texto: 'Nenhum período em apps de vídeo nos últimos 7 dias (o app anota a partir de 5 minutos seguidos).' })
          : el('div', { class: 'yt-lista' }, ...lista.map((bl) => {
            const seg = +bl.seg, com = proveitoDoBloco(bl);
            const barra = el('input', { type: 'range', min: '0', max: String(seg), step: '60', value: String(bl.t ? com : Math.round(seg / 2)), 'aria-label': 'Quanto foi com proveito' });
            const legenda = el('small', { class: 'yt-div' });
            const mostrar = () => { const v = +barra.value; legenda.textContent = `🙏 ${fmtTempo(v)} com proveito · 📱 ${fmtTempo(seg - v)} sem proveito`; };
            barra.addEventListener('input', mostrar); barra.addEventListener('change', () => marcar(bl, 'div', +barra.value)); mostrar();
            return el('div', { class: 'yt-bloco' + (bl.t ? ' marcado' : '') },
              el('div', { class: 'entre' }, el('span', { texto: `${quando(bl)}${bl.app ? ` · ${String(bl.app).slice(0, 60)}` : ''}` }), el('b', { texto: fmtTempo(seg) })),
              el('div', { class: 'chips-mus' },
                el('button', { class: 'chip-mus' + (bl.t === 'com' ? ' ativa' : ''), onclick: () => marcar(bl, 'com') }, '🙏 Com proveito'),
                el('button', { class: 'chip-mus' + (bl.t === 'sem' ? ' ativa' : ''), onclick: () => marcar(bl, 'sem') }, '📱 Sem proveito'),
                el('button', { class: 'chip-mus' + (bl.t === 'div' ? ' ativa' : ''), onclick: () => marcar(bl, 'div', +barra.value) }, '✂️ Dividir')),
              bl.t === 'div' || !bl.t ? el('div', { class: 'yt-barra' }, barra, legenda) : null);
          })));
  };
  desenhar(); carregarYoutube().then(desenhar);
  return caixa;
}
function diasAnteriores(f) {
  const n = f === 'hoje' ? 1 : f === 'semana' ? 7 : f === 'mes' ? 30 : 365, out = [];
  for (let i = n; i < 2 * n; i++) { const d = new Date(); d.setDate(d.getDate() - i); out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); }
  return out;
}
// quantos versículos (aprox. 25 palavras cada) e capítulos (leitura rápida) cabem em um tempo
function leituraEm(seg) {
  const todos = Object.values(TAMANHOS), chars = todos.reduce((s, a) => s + a.reduce((x, y) => x + y, 0), 0), caps = todos.reduce((s, a) => s + a.length, 0);
  const palCap = chars / 5.7 / caps, min = seg / 60;
  return { versos: Math.round(min * VELOCIDADES[E.config.velocidade][1] / 25), caps: Math.round(min * VELOCIDADES.rapida[1] / palCap) };
}
function somaTempo(dias) {
  const t = totaisApps(dias), prov = proveitoDias(dias); let biblia = 0, versos = 0, caixas = 0;
  for (const d of dias) { const x = E.tempo[d]; if (x) { biblia += x.leitura + x.papel; versos += x.versos || 0; caixas += x.caixas || 0; } }
  return { biblia, versos, caixas, prov, sem: Math.max(0, t.video - prov) + t.outros, porApp: t.porApp };
}
function cartaoComparar() {
  const corpo = el('div'), filtros = el('div', { class: 'filtros-tempo' });
  let f = filtroTempo;
  const desenhar = () => {
    filtros.querySelectorAll('button').forEach((x) => x.classList.toggle('ativa', x.dataset.f === f));
    const atual = somaTempo(diasDoPeriodo(f)), antes = somaTempo(diasAnteriores(f));
    const semDados = nativo ? usoPermitido === false : true;
    const total = atual.biblia + atual.sem, pct = total ? Math.round(atual.biblia / total * 100) : 0;
    const max = Math.max(60, atual.biblia, atual.sem);
    const linha = (ic, nome, seg, cls) => el('div', { class: 'comp-linha ' + cls }, el('div', { class: 'entre' }, el('span', { texto: `${ic} ${nome}` }), el('b', { texto: fmtTempo(seg) })),
      el('div', { class: 'comp-barra' }, el('i', { style: `width:${Math.max(seg ? 2 : 0, seg / max * 100)}%` })));
    let msg;
    if (semDados) msg = atual.biblia ? `🙌 ${fmtTempo(atual.biblia)} com a Palavra neste período. ${dicaCurta()}` : '📖 Que tal começar com um capítulo curtinho?';
    else if (!total) msg = '📖 Sem tempo registrado neste período. Que tal começar com um capítulo curtinho?';
    else if (!atual.biblia) msg = `📱 Ainda não há tempo na Palavra neste período. ${dicaCurta()}`;
    else if (atual.biblia >= atual.sem) msg = '🙌 A Palavra está na frente. Continue assim!';
    else if (pct >= 30) msg = `📈 A Palavra já tem ${pct}% do seu tempo. ${dicaCurta()}`;
    else msg = `⏳ Só ${pct}% do seu tempo foi para a Palavra. Dicas: leia logo cedo, com o celular longe, ou use a leitura rápida. ${dicaCurta()}`;
    let tend = '';
    if (atual.biblia && !antes.biblia) tend = '🌱 Você começou a ler a Palavra neste período. Continue!';
    else if (antes.biblia) { const v = (atual.biblia - antes.biblia) / antes.biblia; tend = v > 0.1 ? `📈 Melhorou ${Math.round(v * 100)}% em relação ao período anterior. Aumente mais um pouco.` : v < -0.1 ? `📉 Caiu ${Math.round(-v * 100)}% em relação ao período anterior. Volte ao ritmo de ${E.config.metaMin} min por dia.` : '➡️ Parecido com o período anterior.'; }
    const L = atual.sem >= 300 ? leituraEm(atual.sem) : null;
    corpo.replaceChildren(
      linha('📖', 'Na Palavra (app + papel)', atual.biblia, 'c-biblia'),
      semDados ? null : linha('📱', 'Tempo no celular, sem proveito', atual.sem, 'c-video'),
      semDados ? el('p', { class: 'suave pequeno', texto: nativo ? 'Ligue o “Acesso ao uso” para ver o tempo nos outros apps.' : 'No celular, aqui aparece também o tempo no celular.' }) : null,
      el('div', { class: 'comp-msg', texto: msg }),
      tend ? el('div', { class: 'comp-msg', texto: tend }) : null,
      atual.prov && !semDados ? el('p', { class: 'suave pequeno', texto: `🙏 ${fmtTempo(atual.prov)} com proveito (hinos, estudos) não entram no tempo perdido.` }) : null,
      L ? el('div', { class: 'comp-equivale' }, el('b', { texto: `⏳ ${fmtTempo(atual.sem)} no celular = ` }), `cerca de ${L.versos} versículos no modo ${VELOCIDADES[E.config.velocidade][0].toLowerCase()}, ou ${L.caps} capítulos na leitura rápida.`) : null,
      el('div', { class: 'tempo-caixas' },
        el('div', { class: 'tempo-caixa', style: '--cor:var(--ouro)' }, el('span', { texto: '📜' }), el('b', { texto: atual.versos }), el('small', { texto: 'versículos lidos' })),
        el('div', { class: 'tempo-caixa', style: '--cor:var(--azul)' }, el('span', { texto: '🗂️' }), el('b', { texto: atual.caixas }), el('small', { texto: 'caixinhas lidas' }))),
      Object.keys(atual.porApp).length && !semDados ? el('div', { class: 'top-apps' }, ...Object.entries(atual.porApp).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([pk, sg]) =>
        el('div', { class: 'entre pequeno' }, el('span', { texto: nomeApp(pk) }), el('span', { class: 'suave', texto: fmtTempo(sg) })))) : null);
  };
  [['hoje', 'Hoje'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']].forEach(([k, nome]) => filtros.append(el('button', { 'data-f': k, onclick: () => { f = k; desenhar(); } }, nome)));
  desenhar();
  return el('div', { class: 'cartao cartao-comparar' }, el('div', { class: 'entre' }, el('h3', { texto: '⚖️ Palavra x celular' }), el('span', { class: 'selo', texto: 'Relatório' })), filtros, corpo);
}
function cartaoAppsHoje() {
  if (!nativo || !usoPermitido || !usoHoje.length) return null;
  const vig = new Set(E.config.tempoApps.pacotes), max = Math.max(...usoHoje.map((x) => x.seg));
  return el('div', { class: 'cartao' }, el('h3', { texto: '📱 Apps de hoje' }),
    el('p', { class: 'suave pequeno', texto: 'Toque num app para contar (ou não) como “vídeos e redes”.' }),
    ...usoHoje.map((x) => { const on = vig.has(x.pk);
      return el('button', { class: 'app-linha' + (on ? ' vigiado' : ''), onclick: () => { const ps = E.config.tempoApps.pacotes; E.config.tempoApps.pacotes = on ? ps.filter((p) => p !== x.pk) : [...ps, x.pk].slice(0, 40); salvar(); configurarAlertas(); sincronizarUso().then(() => render(window.scrollY)); } },
        el('div', { class: 'entre' }, el('span', { texto: `${on ? '🎬 ' : ''}${nomeApp(x.pk)}` }), el('b', { texto: fmtTempo(x.seg) })),
        el('div', { class: 'comp-barra' }, el('i', { style: `width:${x.seg / max * 100}%` }))); }));
}
function telaTempo(m) {
  carregarYoutube();
  add(m, cartaoPedirUso(), cartaoMeta(), cartaoComparar(), cartaoYoutube(), cartaoFonte(), cartaoTempo(), cartaoAppsHoje(),
    el('button', { class: 'btn fantasma largo', onclick: () => irAba('ajustes') }, '⚙️ Ajustar alertas e apps'));
}
function secaoAjustesApps(troca, escolhas) {
  const t = E.config.tempoApps;
  return el('div', { class: 'cartao' }, el('h3', { texto: '📱 Tempo e outros apps' }),
    nativo ? el('div', { class: 'ajuste' }, el('span', { texto: usoPermitido ? '✓ Acesso ao uso ligado' : 'Acesso ao uso desligado' }),
      el('button', { class: 'btn pequeno fantasma', onclick: () => Uso.abrirPermissao().catch(() => {}) }, usoPermitido ? 'Abrir no Android' : 'Permitir')) :
      el('p', { class: 'suave pequeno', texto: 'Funciona no app instalado no celular.' }),
    el('div', { class: 'ajuste' }, el('span', {}, 'Alertar quando os vídeos passarem do limite', el('small', { class: 'suave', texto: ' (notificação do Android)' })), troca(t.ativo, () => { t.ativo = !t.ativo; configurarAlertas(); })),
    el('div', { class: 'ajuste col' }, el('span', { texto: 'Limite de vídeos por dia antes do alerta' }), escolhas(t.limiteMin, [15, 30, 45, 60, 90, 120].map((n) => [n, `${n} min`]), (v) => { t.limiteMin = v; configurarAlertas(); })),
    el('div', { class: 'ajuste col' }, el('span', { texto: 'Resumo do dia (Palavra x apps)' }), escolhas(t.resumoHora, [[20, '20h'], [21, '21h'], [22, '22h'], [-1, 'Desligado']], (v) => { t.resumoHora = v; configurarAlertas(); })),
    el('div', { class: 'ajuste col' }, el('span', { texto: 'Meta de tempo de leitura por dia' }), escolhas(E.config.metaMin, [5, 10, 15, 20, 30, 45, 60].map((n) => [n, `${n} min`]), (v) => { E.config.metaMin = v; })),
    el('p', { class: 'suave pequeno', texto: `Apps contados como vídeos: ${t.pacotes.map(nomeApp).filter((x, i, a) => a.indexOf(x) === i).join(', ') || 'nenhum'}. Mude na tela “Tempo e apps”.` }));
}

// ---------- TEMPO (cronômetro e relatórios) ----------
let ultimoToque = Date.now(), filtroTempo = 'semana';
function diaTempo(d = hojeStr()) { const t = E.tempo[d] || (E.tempo[d] = { app: 0, leitura: 0, papel: 0, versos: 0, caixas: 0 }); t.versos ??= 0; t.caixas ??= 0; return t; }
function somarTempo(tipo, seg) { const d = diaTempo(); d[tipo] = Math.min(tipo === 'versos' ? 40000 : 86400, Math.max(0, Math.round((d[tipo] || 0) + seg))); }
function fmtTempo(seg, curto) {
  const m = Math.round(seg / 60); if (m < 1) return seg > 0 ? '<1 min' : '0 min';
  const h = Math.floor(m / 60), r = m % 60; return h ? `${h}h${r ? (curto ? String(r).padStart(2, '0') : ` ${r}min`) : ''}` : `${m} min`;
}
function contarTempo() {
  // a cada 15 s com o app aberto na tela; leitura só se estiver na Bíblia e mexendo (ou ouvindo)
  if (document.hidden) return;
  const d = diaTempo(); d.app = Math.min(86400, d.app + 15);
  if ((aba === 'ler' && Date.now() - ultimoToque < 3 * 60e3) || lendo) d.leitura = Math.min(86400, d.leitura + 15);
  contarTempo.n = (contarTempo.n || 0) + 1; if (contarTempo.n % 2 === 0) salvar();
  if (nativo && contarTempo.n % 4 === 0) Uso.bibliaHoje({ data: hojeStr(), seg: Math.round(d.leitura + d.papel), dica: dicaCurta() }).catch(() => {});
  const c = document.getElementById('cronometro'); if (c) c.textContent = textoCronometro();
}
function textoCronometro() { const d = E.tempo[hojeStr()] || { leitura: 0, papel: 0 }; return `⏱ ${fmtTempo(d.leitura)} lendo hoje${d.papel ? ` · 📖 ${fmtTempo(d.papel)} no papel` : ''}`; }
function cronometroLeitura() { return el('button', { class: 'cronometro', id: 'cronometro', onclick: () => { filtroTempo = 'hoje'; irAba('progresso'); }, texto: textoCronometro() }); }
function iniciarCronometro() {
  for (const ev of ['pointerdown', 'keydown', 'wheel']) document.addEventListener(ev, () => { ultimoToque = Date.now(); }, { passive: true });
  window.addEventListener('scroll', () => { ultimoToque = Date.now(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) salvar(); else ultimoToque = Date.now(); });
  setInterval(contarTempo, 15000);
}
function periodoTempo(f) {
  // devolve as barras do gráfico e os dias do período
  const hoje = new Date(), dia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const zero = () => ({ app: 0, leitura: 0, papel: 0 }), soma = (a, t) => { if (t) { a.app += t.app; a.leitura += t.leitura; a.papel += t.papel; } return a; };
  const barras = [];
  if (f === 'ano') {
    for (let i = 11; i >= 0; i--) { const m = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1), ac = zero(), pre = dia(m).slice(0, 7);
      for (const [k, v] of Object.entries(E.tempo)) if (k.startsWith(pre)) soma(ac, v);
      barras.push({ rot: m.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '').slice(0, 3), ...ac }); }
    return { barras, dias: 365 };
  }
  const n = f === 'hoje' ? 1 : f === 'semana' ? 7 : 30;
  for (let i = n - 1; i >= 0; i--) { const d = new Date(hoje); d.setDate(d.getDate() - i);
    barras.push({ rot: n === 7 ? 'DSTQQSS'[d.getDay()] : String(d.getDate()), ...soma(zero(), E.tempo[dia(d)]) }); }
  return { barras, dias: n };
}
function cartaoTempo() {
  const corpo = el('div');
  const filtros = el('div', { class: 'filtros-tempo' });
  const desenhar = () => {
    filtros.querySelectorAll('button').forEach((x) => x.classList.toggle('ativa', x.dataset.f === filtroTempo));
    const { barras, dias } = periodoTempo(filtroTempo);
    const t = barras.reduce((a, x) => ({ app: a.app + x.app, leitura: a.leitura + x.leitura, papel: a.papel + x.papel }), { app: 0, leitura: 0, papel: 0 });
    const biblia = t.leitura + t.papel, comLeitura = barras.filter((x) => x.leitura + x.papel > 0).length;
    const max = Math.max(60, ...barras.map((x) => x.leitura + x.papel));
    const caixa = (ic, v, rot, cor) => el('div', { class: 'tempo-caixa', style: cor ? `--cor:${cor}` : null }, el('span', { texto: ic }), el('b', { texto: v }), el('small', { texto: rot }));
    corpo.replaceChildren(
      el('div', { class: 'tempo-total' }, el('b', { texto: fmtTempo(biblia) }), el('span', { texto: { hoje: 'com a Bíblia hoje', semana: 'com a Bíblia nos últimos 7 dias', mes: 'com a Bíblia nos últimos 30 dias', ano: 'com a Bíblia nos últimos 12 meses' }[filtroTempo] })),
      el('div', { class: 'tempo-caixas' },
        caixa('📱', fmtTempo(t.leitura), 'lendo no app', 'var(--ouro)'),
        caixa('📖', fmtTempo(t.papel), 'Bíblia de papel (estimado)', 'var(--azul)'),
        caixa('⏳', fmtTempo(t.app), 'app aberto'),
        caixa('📊', filtroTempo === 'hoje' ? `${comLeitura ? 'Sim' : 'Ainda não'}` : fmtTempo(biblia / (filtroTempo === 'ano' ? Math.max(1, Object.keys(E.tempo).length) : dias)), filtroTempo === 'hoje' ? 'leu hoje' : 'média por dia')),
      filtroTempo === 'hoje' ? null : el('div', { class: 'grafico-tempo' + (barras.length > 12 ? ' fino' : '') }, ...barras.map((x) => el('div', { class: 'coluna' },
        el('div', { class: 'pilha', title: fmtTempo(x.leitura + x.papel) },
          el('i', { class: 'papel', style: `height:${x.papel / max * 100}%` }), el('i', { class: 'app', style: `height:${x.leitura / max * 100}%` })),
        el('small', { texto: x.rot })))),
      filtroTempo === 'hoje' ? null : el('div', { class: 'legenda-tempo' }, el('span', { class: 'l-app', texto: 'No app' }), el('span', { class: 'l-papel', texto: 'Bíblia de papel' }), el('span', { class: 'suave', texto: `${comLeitura} ${filtroTempo === 'ano' ? 'mês(es)' : 'dia(s)'} com leitura` })),
      el('div', { class: 'suave pequeno', texto: `Tempo no papel calculado pela leitura ${VELOCIDADES[E.config.velocidade][0].toLowerCase()} (${VELOCIDADES[E.config.velocidade][1]} palavras/min).` }),
      el('div', { class: 'opcoes vel-opcoes' }, ...Object.entries(VELOCIDADES).map(([k, [nome]]) => el('button', { class: E.config.velocidade === k ? 'ativa' : '', onclick: () => { E.config.velocidade = k; salvar(); desenhar(); corpo.querySelectorAll('.vel-opcoes button').forEach((x) => x.classList.toggle('ativa', x.textContent === nome)); } }, nome))));
  };
  [['hoje', 'Hoje'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']].forEach(([f, nome]) => filtros.append(el('button', { 'data-f': f, onclick: () => { filtroTempo = f; desenhar(); } }, nome)));
  desenhar();
  return el('div', { class: 'cartao cartao-tempo' }, el('div', { class: 'entre' }, el('h3', { texto: '⏱ Tempo com a Bíblia' }), el('span', { class: 'selo', texto: 'Relatório' })), filtros, corpo);
}

// ---------- LI NA MINHA BÍBLIA (de papel) ----------
// Marque em bolinhas os versículos lidos fora do app; quando o capítulo fica completo, conta como lido.
let papelNav = { b: null, c: null };
const FRASES_PAPEL = ['Ler na Bíblia de papel também conta, e muito! 📖', 'Pegue a sua Bíblia, leia e marque aqui ✍️', 'Sem tela, só você e a Palavra. Depois é só marcar.', 'A sua Bíblia de casa também faz parte do plano.'];
function versosNoCap(b, c) { return livro(b).caps[c - 1] || 0; }
function lidosNoCap(b, c) { const k = `${b}.${c}`; return E.lidos[k] ? versosNoCap(b, c) : (E.versos[k] || []).length; }
function totaisPapel() {
  let caps = 0, vs = 0;
  for (const k of Object.keys(E.papel)) if (E.lidos[k]) { const [b, c] = k.split('.').map(Number); caps++; vs += versosNoCap(b, c); }
  for (const v of Object.values(E.versos)) vs += v.length;
  return { caps, vs };
}
function abrirPapel(b, c) {
  papelNav = { b: b || null, c: c || null };
  aoFecharPainel = () => { if (aba === 'progresso' || aba === 'inicio') render(window.scrollY); };
  abrirPainel(desenharPapel);
}
function botaoPapel() {
  return el('button', { class: 'botao-papel', onclick: () => abrirPapel() }, el('span', { class: 'papel-ic', texto: '✍️' }),
    el('span', {}, el('b', { texto: 'Li na minha Bíblia' }), el('small', { texto: 'Marque os versículos lidos na Bíblia de papel' })), el('span', { class: 'seta', texto: '›' }));
}
function cartaoPapel() {
  const t = totaisPapel(), frase = FRASES_PAPEL[diaDoAno() % FRASES_PAPEL.length];
  const incompletos = Object.entries(E.versos).map(([k, v]) => { const [b, c] = k.split('.').map(Number); return { b, c, n: v.length, t: versosNoCap(b, c) }; }).filter((x) => x.t).slice(-4);
  return el('div', { class: 'cartao cartao-papel' },
    el('div', { class: 'entre' }, el('h3', { texto: '📖 Minha Bíblia de papel' }), el('span', { class: 'selo', texto: `${t.caps} cap.` })),
    el('p', { class: 'suave', texto: frase }),
    el('div', { class: 'papel-nums' }, el('div', {}, el('b', { texto: t.vs }), el('small', { texto: 'versículos marcados' })), el('div', {}, el('b', { texto: t.caps }), el('small', { texto: 'capítulos completos' }))),
    incompletos.length ? el('div', { class: 'plano-caps' }, ...incompletos.map((x) => el('button', { class: 'chip-cap', onclick: () => abrirPapel(x.b, x.c) },
      el('b', { texto: `${livro(x.b).abrev} ${x.c}` }), el('small', { texto: `${x.n}/${x.t} vers.` })))) : null,
    null);
}
function bolinha(rotulo, pct, cheia, extra) {
  return el('button', { class: 'bolinha' + (cheia ? ' cheia' : '') + (extra ? ' ' + extra : ''), style: `--p:${cheia ? 100 : pct}` }, el('span', { texto: rotulo }));
}
function desenharPapel() {
  const { b, c } = papelNav, P = $('#painel');
  const cab = (titulo, sub, voltar) => el('div', { class: 'papel-cab' },
    voltar ? el('button', { class: 'papel-voltar', 'aria-label': 'Voltar', onclick: voltar }, '‹') : null,
    el('div', {}, el('h2', { texto: titulo }), sub ? el('div', { class: 'suave pequeno', texto: sub }) : null));
  if (!b) {
    const grupo = (nome, de, ate) => el('div', {}, el('div', { class: 'secao-titulo', texto: nome }),
      el('div', { class: 'grade-bolinhas livros' }, ...LIVROS.slice(de - 1, ate).map((l) => {
        const n = capsLidosLivro(l), parc = l.caps.some((_, i) => E.versos[`${l.id}.${i + 1}`]);
        const bt = bolinha(l.abrev, Math.round(n / l.caps.length * 100), n === l.caps.length, (parc ? 'parcial' : '') + (l.id === E.pos.b ? ' atual' : ''));
        bt.style.setProperty('--cor', CORES[generoDe(l.id)]);
        bt.addEventListener('click', () => { papelNav = { b: l.id, c: null }; desenharPapel(); });
        return bt;
      })));
    P.replaceChildren(el('div', { class: 'alca' }), cab('✍️ Li na minha Bíblia', 'Escolha o livro que você leu na Bíblia de papel'), grupo('Antigo Testamento', 1, 39), grupo('Novo Testamento', 40, 66));
    return;
  }
  const l = livro(b);
  if (!c) {
    const grade = el('div', { class: 'grade-bolinhas' }, ...l.caps.map((nv, i) => {
      const cap = i + 1, n = lidosNoCap(b, cap);
      const bt = bolinha(String(cap), Math.round(n / nv * 100), n === nv, n && n < nv ? 'parcial' : '');
      bt.addEventListener('click', () => { papelNav = { b, c: cap }; desenharPapel(); });
      return bt;
    }));
    P.replaceChildren(el('div', { class: 'alca' }), cab(l.nome, `${capsLidosLivro(l)} de ${l.caps.length} capítulos lidos · toque no capítulo`, () => { papelNav = { b: null, c: null }; desenharPapel(); }), grade,
      el('div', { class: 'suave pequeno centro-txt', texto: 'Bolinha cheia = capítulo lido · anel = lido em parte' }));
    return;
  }
  // versículos
  const k = `${b}.${c}`, total = versosNoCap(b, c);
  const atual = () => new Set(E.lidos[k] ? Array.from({ length: total }, (_, i) => i + 1) : (E.versos[k] || []));
  const cont = el('b', {}), barra = el('i', {});
  const grade = el('div', { class: 'grade-bolinhas versos' });
  const pintar = () => { const s = atual(); grade.querySelectorAll('.bolinha').forEach((x) => x.classList.toggle('cheia', s.has(+x.dataset.v))); cont.textContent = `${s.size} de ${total} versículos`; barra.style.width = `${Math.round(s.size / total * 100)}%`; };
  const gravar = (s, antes) => {
    if (s.size >= total) { delete E.versos[k]; if (!E.lidos[k]) { E.lidos[k] = Date.now(); E.papel[k] = Date.now(); } }
    else { delete E.lidos[k]; delete E.papel[k]; if (s.size) E.versos[k] = [...s].sort((x, y) => x - y); else delete E.versos[k]; }
    if (s.size > antes) E.dias[hojeStr()] = 1;
    if (s.size !== antes) { somarTempo('papel', (s.size - antes) * segundosCap(b, c) / total); somarTempo('versos', s.size - antes); contarVersosDia(k, s.size - antes); }
    salvar(); pintar();
    if (s.size >= total && antes < total) { aviso(`🎉 ${l.nome} ${c} completo na sua Bíblia!`); confete(capsLidosLivro(l) === l.caps.length); if (E.config.lembrete.ativo) agendarLembrete(true); }
  };
  for (let v = 1; v <= total; v++) {
    const bt = segurar(el('button', { class: 'bolinha', 'data-v': v, onclick: () => { const s = atual(), antes = s.size; s.has(v) ? s.delete(v) : s.add(v); gravar(s, antes); } }, el('span', { texto: v })),
      () => { const s = atual(), antes = s.size; for (let i = 1; i <= v; i++) s.add(i); gravar(s, antes); aviso(`✓ Marcado do versículo 1 ao ${v}`); });
    grade.append(bt);
  }
  P.replaceChildren(el('div', { class: 'alca' }),
    cab(`${l.nome} ${c}`, 'Toque nos versículos que leu · segure um para marcar do 1 até ele', () => { papelNav = { b, c: null }; desenharPapel(); }),
    el('div', { class: 'entre' }, cont, el('span', { class: 'suave pequeno', texto: '📖 Bíblia de papel' })), el('div', { class: 'barra' }, barra),
    grade,
    el('div', { class: 'linha papel-acoes' },
      el('button', { class: 'btn', style: 'flex:1', onclick: () => { const antes = atual().size; gravar(new Set(Array.from({ length: total }, (_, i) => i + 1)), antes); } }, '✓ Capítulo inteiro'),
      el('button', { class: 'btn fantasma', onclick: () => { const antes = atual().size; gravar(new Set(), antes); } }, 'Limpar'),
      c < l.caps.length ? el('button', { class: 'btn fantasma', 'aria-label': 'Próximo capítulo', onclick: () => { papelNav = { b, c: c + 1 }; desenharPapel(); } }, '›') : null));
  pintar();
}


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
  mais: async () => { if ($('#painel').hidden || !$('#painel .grade-mais')) { if (!$('#painel').hidden) fecharPainel(); abrirPainel(desenharMais); } await esperarEl('#painel .grade-mais'); },
  papel: (b, c) => async () => { papelNav = { b, c }; if ($('#painel').hidden) abrirPainel(desenharPapel); else desenharPapel(); await esperarEl('#painel .bolinha'); },
  genero: async () => { await TV.aba('progresso', '.caixa-genero')(); if (!document.querySelector('.gaveta')) document.querySelector('.caixa-genero')?.click(); await esperarEl('.gaveta'); },
  fecharGenero: async () => { document.querySelector('.gaveta .fechar-x')?.click(); },
};
const PASSOS = {
  menu: [
    { alvo: '[data-aba="dia"]', t: '🧠 Decorar versos', x: 'Você decora 2 versos por vez, 3 vezes por dia. Marque: Sei de cor, Ainda não ou Já decorei. Depois a revisão volta sozinha.' },
    { alvo: '[data-aba="historias"]', t: '📜 Histórias', x: 'A vida de cada personagem da Bíblia, só com os versículos, na ordem dos acontecimentos.' },
    { alvo: '[data-aba="inicio"]', t: '📖 Bíblia', x: 'O botão do meio leva a todos os livros da Bíblia. Toque nele a qualquer momento para voltar aos livros.' },
    { alvo: '[data-aba="progresso"]', t: '📈 Progresso', x: 'Três partes separadas: Leitura (hoje, últimos 7 dias, plano e papel), Decorar (versos em memorização e revisões) e Tempo (YouTube, redes e Bíblia).' },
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
    { prep: TV.livro, alvo: '.grade-caps button[data-c="2"]', t: 'Marcar vários', x: 'Segure o dedo num número para marcar vários capítulos: depois toque nos outros e use Marcar lidos. O app pergunta se você leu na Bíblia de papel ou no celular.' },
  ],
  versiculos: [
    { alvo: '.sumario', t: 'Assuntos do capítulo', x: 'Toque num assunto para ler a partir dele.' },
    { alvo: '.grade-vers button', t: 'Abrir no versículo', x: 'Toque num número para ler a partir daquele versículo.' },
    { alvo: '.grade-vers button', t: '✓ Marcar os que leu', x: 'Segure o dedo num número e toque nos outros que você leu. Depois toque em Marcar lidos e diga se leu na Bíblia de papel ou no celular. Conta na meta do dia, mesmo sem terminar o capítulo.' },
  ],
  ler: [
    { prep: TV.ler, alvo: '.cap-titulo', t: 'O capítulo', x: 'Livro, capítulo e versão. Deslize o dedo para o lado para mudar de capítulo.' },
    { prep: TV.ler, alvo: '.pilula-plano', t: 'Seu plano', x: 'Quanto você já leu hoje e quanto falta. Toque para ver o plano.' },
    { prep: TV.ler, alvo: '#cronometro', t: '⏱ Cronômetro', x: 'Conta o tempo que você passa lendo hoje. Toque para ver os relatórios.' },
    { prep: TV.ler, alvo: '.topo-cap .btn-musica', t: '🎵 Música para ler', x: 'Hinos conhecidos com som de instrumentos de verdade, ou as músicas do seu celular, como instrumentais de 1 hora. Escolha várias e elas tocam em sequência.' },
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
    { prep: TV.ler, alvo: '.vers', t: 'Tocar no versículo', x: 'Toque num versículo para selecionar e estudar. Pode tocar em vários de uma vez.' },
    { prep: TV.ler, alvo: '.vers', t: '✋ Segurar o versículo', x: 'Segure o dedo num versículo (em cima de uma palavra, se quiser o significado dela): abre o marcar rápido, Anotar e guardar, Estudar e Enviar.' },
  ],
  selecao: [
    { prep: TV.selecionar, alvo: '#barraSel .barra-topo', t: 'Selecionados', x: 'Quantos versículos você escolheu. O X limpa a seleção.' },
    { prep: TV.selecionar, alvo: '#barraSel .alca-arrastar', t: '↕ Mover a barra', x: 'Arraste aqui para subir ou descer a barra, se ela estiver em cima do que você quer ver. Dois toques voltam ao lugar.' },
    { prep: TV.selecionar, alvo: '#barraSel .rapida-cores', t: '🎨 Marcar rápido', x: 'Toque numa cor e pronto. O app guarda sozinho o dia e a hora. Depois veja em Anotações › Marcações, separado por dia.' },
    { prep: TV.selecionar, alvo: porTexto('#barraSel .barra-acoes button', 'Anot'), t: '✍️ Anotar', x: 'Abre o bloco grande para escrever, com título e subtítulo se quiser. Escreva # e uma palavra (ex.: #fé) para pôr versículos. 💾 Salvar guarda o dia e a hora.' },
    { prep: TV.selecionar, alvo: porTexto('#barraSel .barra-acoes button', 'Ligar'), t: '🔗 Ligar', x: 'Ativa a função Ligar. Depois é só tocar nos versos, em qualquer livro. A barrinha de baixo guarda todos até você tocar em 💾 Salvar (ou ✕ para cancelar).' },
    { prep: TV.selecionar, alvo: porTexto('#barraSel .barra-acoes button', 'Estudar'), t: '📖 Estudar', x: 'O significado da palavra que você segurou, outras versões e passagens parecidas.' },
    { prep: TV.selecionar, alvo: porTexto('#barraSel .barra-acoes button', 'Enviar'), t: '📤 Enviar', x: 'Envia o texto pelo WhatsApp ou outro app.' },
    { prep: TV.selecionar, alvo: '#barraSel .sel-cap', t: '☑️ Capítulo todo', x: 'Seleciona o capítulo inteiro. Para pegar só uma história, toque no título numerado dela.' },
    { prep: TV.painel('versoes'), alvo: porTexto('#painel .tabs button', 'Versões'), t: 'Versões', x: 'O mesmo versículo em outras traduções, no hebraico e no grego.' },
    { prep: TV.painel('parecidos'), alvo: porTexto('#painel .tabs button', 'Parecidos'), t: 'Parecidos', x: 'Histórias paralelas, com as diferenças destacadas, e referências cruzadas.' },
    { prep: TV.painel('significado'), alvo: porTexto('#painel .tabs button', 'Significado'), t: '📘 Significado', x: 'O significado da palavra que você segurou e de outras palavras difíceis do texto.' },
  ],
  marcas: [
    { prep: TV.aba('marcas'), alvo: '.cabeca-tela', t: '🖍️ Marcações', x: 'Aqui ficam as suas marcações com título, por data. Em cima dá para trocar para as Rápidas (só a cor).' },
    { prep: TV.aba('marcas'), alvo: porTexto('#conteudo .btn.largo', ''), t: 'Nova marcação', x: 'Crie uma marcação com título, descrição e cor. Ela fica ativa para você ir marcando os versículos.' },
    { prep: TV.aba('marcas'), alvo: '.banner-ativa', t: '⚡ Marcação ativa', x: 'Com ela ativa, segure um verso e toque em ⚡ Pôr em… para guardar direto nela. Toque em Desligar para parar.' },
    { prep: TV.aba('marcas'), alvo: '.marca-card', t: 'Uma marcação', x: 'Mostra os versículos, a data e a hora. Toque para abrir, editar ou enviar.' },
  ],
  dia: [
    { prep: TV.aba('dia', '.decor-card'), alvo: '.decor-card', t: '🧠 Decorar', x: 'O verso que você está decorando. Toque em Sei de cor, Ainda não ou Já decorei.' },
    { prep: TV.aba('dia', '.decor-card'), alvo: '.decor-card .acoes-marca', t: 'Os três botões', x: 'Sei de cor avança a repetição. Ainda não volta amanhã. Já decorei pula para a revisão.' },
    { prep: TV.aba('dia', '.faixa-resumo'), alvo: '.faixa-resumo', t: 'Resumo', x: 'Quantos versos estão decorando, quantos já estão decorados e quantas revisões são hoje.' },
  ],
  progresso: [
    { prep: TV.aba('progresso'), alvo: '.cartao.plano', t: '📅 Plano de leitura', x: 'Monte o seu plano: o que ler e quantos capítulos por dia.' },
    { prep: TV.aba('progresso'), alvo: '.cartao.plano .opcoes.centro', t: 'O que ler', x: 'Bíblia toda, Antigo ou Novo Testamento, Evangelhos e outros.' },
    { prep: TV.aba('progresso'), alvo: '.slider-plano:not(.dias)', t: 'Capítulos por dia', x: 'Arraste para escolher. As barrinhas mostram se o plano é leve ou intenso.' },
    { prep: TV.aba('progresso'), alvo: '.slider-plano.dias', t: 'Ou em quantos dias', x: 'Escolha em quantos dias quer terminar, e ele calcula os capítulos por dia.' },
    { prep: TV.aba('progresso'), alvo: '.btn.fixar', t: '📌 Fixar plano', x: 'Fixa o plano. Dá para ajustar depois; o que atrasar passa para o dia seguinte.' },
    { prep: TV.aba('progresso'), alvo: '.plano-hoje', t: 'Meta de hoje', x: 'Quanto falta hoje, atrasados e capítulos rápidos sugeridos.' },
    { prep: TV.aba('progresso'), alvo: '.prog-hero', t: 'Quanto já leu', x: 'A porcentagem da Bíblia que você já leu.' },
    { prep: TV.aba('progresso'), alvo: '.cartao-fonte', t: '📊 Por onde você leu', x: 'Quantos capítulos você leu no celular e quantos na Bíblia de papel: hoje, na semana, no mês, no ano ou desde o começo.' },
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
    { prep: TV.aba('tempo', '.cartao-meta'), alvo: '.vel-opcoes', t: 'Velocidade de leitura', x: 'Usada para estimar o tempo: subiniciante (bem devagar), iniciante, média ou rápida.' },
    { prep: TV.aba('tempo', '.cartao-meta'), alvo: '.app-linha', t: 'Apps de hoje', x: 'Toque num app para contar, ou não, como vídeos e redes.' },
  ],
  historias: [
    { prep: async () => { navHist = null; histSecao = 'pessoas'; await TV.aba('historias', '.cabeca-tela')(); }, alvo: '[data-aba="historias"]', t: '📜 Histórias', x: 'As histórias da Bíblia, só com os versículos, na ordem dos acontecimentos.' },
    { prep: async () => { navHist = null; histSecao = 'pessoas'; await TV.aba('historias', '.cabeca-tela')(); }, alvo: '#conteudo .abas-grupo', t: '👤 Pessoas · ❓ Por quê? · 📜 Estudos', x: 'Pessoas: a vida de cada um. Por quê?: as passagens difíceis explicadas pela própria Bíblia. Estudos: assuntos verso a verso.' },
    { prep: async () => { navHist = null; histSecao = 'pessoas'; await TV.aba('historias', '.cabeca-tela')(); }, alvo: '#conteudo input[type=search]', t: '🔎 Procurar um nome', x: 'Se o nome não estiver na lista, digite aqui: o app acha todos os versículos que citam o nome e põe em ordem.' },
    { prep: async () => { navHist = null; histSecao = 'pessoas'; await TV.aba('historias', '.cabeca-tela')(); }, alvo: '#conteudo .cartao-hist', t: '👆 Toque num nome', x: 'Abre os textos em ordem, iguais à Bíblia: um pouco antes, a história e onde a Bíblia volta a falar dele.' },
  ],

  mais: [
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Estudar'), t: '🧭 Estudar', x: 'Linha do tempo (as histórias em ordem) e Versos conectados.' },
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Anotações'), t: '📝 Anotações e sermões', x: 'Tudo num lugar só: o que você entendeu de cada verso, as marcações e os sermões.' },
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Li na minha'), t: '✍️ Li na minha Bíblia', x: 'Marque o que leu na Bíblia de papel.' },
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Tempo e apps'), t: '⏱ Tempo e apps', x: 'Sua meta de tempo e a Palavra comparada com outros apps.' },
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Ajuda'), t: '❓ Ajuda', x: 'Todas as dúvidas explicadas, com "Me leve até lá", e o tour passo a passo.' },
    { prep: TV.mais, alvo: porTexto('#painel .item-mais', 'Ajustes'), t: '⚙️ Ajustes', x: 'Todas as configurações e as funções que você liga e desliga.' },
  ],
  estudos: [
    { prep: TV.aba('estudos', '.seg'), alvo: porTexto('#conteudo .seg button', 'Versos ligados'), t: '🔗 Versos ligados', x: 'A lista dos versículos que você ligou. Toque numa referência para ir até ela.' },
    { prep: TV.aba('estudos', '.seg'), alvo: porTexto('#conteudo .seg button', 'Colar texto'), t: '📋 Colar texto', x: 'Cole um texto, como um estudo ou sermão, e o app encontra as referências bíblicas.' },
    { prep: TV.aba('estudos', '.seg'), alvo: '.cartao.ligacao', t: 'Uma ligação', x: 'Os dois trechos ligados, lado a lado.' },
  ],
  notas: [
    { prep: TV.aba('notas'), alvo: '#conteudo .abas-grupo', t: '📝 Tudo num lugar', x: 'Anotações (o que você entendeu) e Marcações, nas abas de cima.' },
    { prep: TV.aba('notas'), alvo: '#conteudo .cabeca-tela', t: '✍️ O que eu entendi', x: 'As suas anotações de cada versículo, na ordem da Bíblia. Para escrever: segure um versículo → ✍️ Anotar.' },
  ],
  rapidas: [
    { prep: TV.aba('rapidas'), alvo: '.cabeca-tela', t: '🎨 Marcações rápidas', x: 'Aqui ficam os versículos que você marcou com um toque na cor, separados por dia.' },
    { prep: TV.aba('rapidas'), alvo: '.filtro-cores', t: 'Filtrar por cor', x: 'Veja só as marcações de uma cor.' },
    { prep: TV.aba('rapidas'), alvo: '.cartao.rapida', t: 'Uma marcação', x: 'A referência, a hora e o texto, com a cor que você escolheu. Toque na referência para abrir o capítulo.' },
    { prep: TV.aba('rapidas'), alvo: '.cartao.rapida .cor-rapida', t: 'Trocar a cor', x: 'Toque na bolinha para mudar a cor.' },
    { prep: TV.aba('rapidas'), alvo: '.cartao.rapida .rapida-check', t: 'Selecionar', x: 'Marque várias e toque em 🗑 Apagar para tirar as cores delas.' },
  ],
  busca: [
    { prep: TV.aba('busca', '#conteudo input'), alvo: '#conteudo .procura-caixa', t: '🔍 Procurar na Bíblia', x: 'Digite do jeito que lembrar: um nome (Eliseu), uma palavra (sábado), uma história (Davi e Golias), uma referência (jo 3 16) ou uma frase entre aspas. Funciona sem internet.' },
    { prep: TV.aba('busca', '#conteudo input'), alvo: '#conteudo .procura-opcoes', t: '🎯 Onde procurar', x: 'Escolha a Bíblia toda, só o Antigo ou o Novo Testamento, um livro, e se quer procurar na versão aberta ou em todas as versões.' },
    { prep: TV.aba('busca', '#conteudo input'), alvo: '#conteudo .mic-busca', t: '🎤 Procurar falando', x: 'Toque no microfone, fale o que procura e toque de novo. Os resultados vêm na ordem da Bíblia, da primeira vez que aparece até a última. Se não achar, tente outra palavra.' },
  ],
  ajustes: [
    { prep: TV.aba('ajustes', '#conteudo .cartao'), alvo: cartaoDe('🧠 Decorar versos'), t: '🧠 Decorar versos', x: 'Versos por vez, vezes por dia, revisão, o aviso por cima de outros apps (permita "Exibir sobre outros apps" no Android) e o verso no papel de parede.' },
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
  { id: 'versiculos', ic: '🔢', nome: 'Escolher e marcar versículos', tela: 'versiculos' },
  { id: 'ler', ic: '👓', nome: 'Lendo um capítulo', tela: 'ler' },
  { id: 'selecao', ic: '👆', nome: 'Versículos selecionados e estudo', tela: null },
  { id: 'historias', ic: '📜', nome: 'Histórias', tela: 'historias' },
  { id: 'notas', ic: '✍️', nome: 'Anotações', tela: 'notas' },
  { id: 'rapidas', ic: '🎨', nome: 'Marcações', tela: 'rapidas' },
  { id: 'dia', ic: '🧠', nome: 'Decorar versos', tela: 'dia' },
  { id: 'progresso', ic: '📈', nome: 'Progresso e plano', tela: 'progresso' },
  { id: 'papel', ic: '✍️', nome: 'Bíblia de papel', tela: null },
  { id: 'tempo', ic: '⏱', nome: 'Tempo e outros apps', tela: 'tempo' },
  { id: 'mais', ic: '☰', nome: 'Menu Mais', tela: null },
  { id: 'estudos', ic: '🧩', nome: 'Versos conectados', tela: 'estudos' },
  { id: 'busca', ic: '🔍', nome: 'Procurar na Bíblia', tela: 'busca' },
  { id: 'ajustes', ic: '⚙️', nome: 'Ajustes', tela: 'ajustes' },
];
const PASSOS_GERAL = () => [
  { t: '👋 Bem-vindo à Bíblia Estudo!', x: 'Vou te mostrar rapidinho como tudo funciona, parte por parte. Use Próximo e Anterior, ou Pular. Dá para ver de novo quando quiser em Mais › Tour.', inicio: true },
  ...PASSOS.menu,
  { prep: TV.inicio, alvo: '.continuar', t: 'Continuar', x: 'Continue de onde parou.' },
  { prep: TV.inicio, alvo: '.bloco', t: 'Os livros', x: 'Toque num livro para ver os capítulos. Segure o dedo para mais opções.' },
  { prep: TV.inicio, alvo: '.botao-papel', t: '✍️ Bíblia de papel', x: 'Leu na sua Bíblia de papel? Marque aqui. Tudo conta.' },
  { alvo: '#btnVersao', t: 'Versão', x: 'Troque a versão da Bíblia. A oficial é a Bíblia Livre.' },
  { alvo: '#btnTema', t: 'Claro ou escuro', x: 'Troca o modo claro e escuro.' },
  { prep: TV.ler, alvo: '.vers', t: 'Tocar no versículo', x: 'Na leitura, toque num versículo para estudar, comparar versões, marcar, ligar ou enviar. Segure o dedo para abrir o menu: significado da palavra, explicar o versículo ou marcar como lido.' },
  { prep: TV.ler, alvo: '.btn-caixinha', t: 'Caixinhas', x: 'Leu só uma parte? Toque em Li esta parte, e continue depois.' },
  { prep: TV.ler, alvo: '#cronometro', t: '⏱ Cronômetro', x: 'O app conta o seu tempo de leitura e mostra nos relatórios.' },
  { prep: TV.aba('progresso'), alvo: '.prog-hero', t: '📈 Progresso', x: 'Acompanhe quanto já leu, o plano e os relatórios.' },
  { t: '🎉 Pronto!', x: 'Na primeira vez que você abrir cada tela, eu mostro como ela funciona. E em Mais › Tour, você revê qualquer parte quando quiser.' },
];

// ---------- motor do tour ----------
function falarTour(txt) {
  pararFalaTour();
  if (!E.config.tour.voz) return;
  try {
    if (nativo) Voz.speak(opcoesFala(txt)).catch(() => {});
    else if ('speechSynthesis' in window) speechSynthesis.speak(enunciado(txt));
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
  const emoji = (p.t.match(/^\p{Extended_Pictographic}\uFE0F?/u) || [''])[0], titulo = emoji ? p.t.slice(emoji.length).trim() : p.t;
  const texto = el('p', { class: 'tour-texto' });
  const segs = visiveis <= 24 ? el('div', { class: 'tour-segs' }, ...Array.from({ length: visiveis }, (_, j) => el('i', { class: j < T.i ? 'feito' : j === T.i ? 'agora' : '' })))
    : el('div', { class: 'tour-barra' }, el('i', { style: `width:${Math.round(n / visiveis * 100)}%` }));
  balao.replaceChildren(segs,
    el('div', { class: 'tour-topo' }, el('span', { class: 'tour-conta', texto: `${n} de ${visiveis}` }),
      el('button', { class: 'tour-voz', 'aria-label': E.config.tour.voz ? 'Desligar voz' : 'Ligar voz', onclick: () => { E.config.tour.voz = !E.config.tour.voz; salvar(); if (E.config.tour.voz) falarTour(`${p.t}. ${p.x}`); else pararFalaTour(); mostrarPasso(p, alvo); } }, E.config.tour.voz ? '🔊' : '🔇')),
    el('div', { class: 'tour-cab' }, emoji ? el('span', { class: 'tour-emoji', texto: emoji }) : null, el('h3', { texto: titulo })),
    texto,
    el('div', { class: 'tour-botoes' },
      el('button', { class: 'tour-pular', onclick: () => fecharTour(false) }, p.inicio ? 'Depois' : 'Pular'),
      T.i > 0 ? el('button', { class: 'btn fantasma pequeno', onclick: () => irPasso(-1) }, '‹ Anterior') : null,
      el('button', { class: 'btn pequeno', onclick: () => irPasso(1) }, p.inicio ? 'Começar ›' : ultimo ? 'Concluir ✓' : 'Próximo ›')));
  // o texto aparece como se estivesse sendo escrito (toque no balão para ver tudo)
  clearInterval(T.digita);
  if (semMovimento.matches) texto.textContent = p.x;
  else { let k = 0; T.digita = setInterval(() => { k = Math.min(p.x.length, k + 3); texto.textContent = p.x.slice(0, k); if (k >= p.x.length) clearInterval(T.digita); }, 16); }
  balao.onclick = (ev) => { if (!ev.target.closest('button')) { clearInterval(T.digita); texto.textContent = p.x; } };
  // arrastar o balão para o lado também passa de passo
  let x0 = null;
  balao.onpointerdown = (ev) => { x0 = ev.clientX; };
  balao.onpointerup = (ev) => { if (x0 == null) return; const d = ev.clientX - x0; x0 = null; if (Math.abs(d) > 60) irPasso(d < 0 ? 1 : -1); };
  // mãozinha mostrando onde tocar
  let mao = $('#tourMao'); if (!mao) { mao = el('div', { id: 'tourMao', class: 'tour-mao', 'aria-hidden': 'true', texto: '👆' }); $('#tour')?.append(mao); }
  mao.hidden = !alvo || semMovimento.matches;
  balao.classList.remove('pop'); void balao.offsetWidth; if (!semMovimento.matches) balao.classList.add('pop');
  if (alvo) alvo.scrollIntoView({ block: 'center', behavior: semMovimento.matches ? 'auto' : 'smooth' });
  foco.classList.toggle('sem', !alvo); balao.classList.toggle('centro', !alvo);
  const resolver = () => (typeof p.alvo === 'function' ? p.alvo() : document.querySelector(p.alvo));
  const posicionar = () => {
    if (!tourAtivo || $('#tourBalao') !== balao) return;
    if (alvo && (!alvo.isConnected || !alvo.getClientRects().length)) alvo = resolver() || alvo; // a tela se redesenhou: acha a peça de novo
    if (!alvo) { foco.style.cssText = ''; balao.style.cssText = ''; balao.dataset.lado = ''; return; }
    const r = alvo.getBoundingClientRect(), pad = 6;
    const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
    const w = Math.min(innerWidth - 8 - x, r.width + pad * 2), h = Math.min(innerHeight - 8 - y, r.height + pad * 2);
    foco.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    const mao = $('#tourMao'); if (mao && !mao.hidden) mao.style.cssText = `left:${Math.min(innerWidth - 50, x + w / 2 - 8)}px;top:${Math.min(innerHeight - 60, y + h - 14)}px`;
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
  clearInterval(tourAtivo.relogio); tourAtivo.relogio = setInterval(posicionar, 300);
  tourAtivo.posicionar = posicionar;
  falarTour(`${p.t}. ${p.x}`);
}
function fecharTour(silencioso, concluiu) {
  const T = tourAtivo; if (!T) return;
  tourAtivo = null; clearInterval(T.relogio); clearInterval(T.digita);
  pararFalaTour();
  $('#tour')?.remove(); document.body.classList.remove('em-tour');
  if (!$('#painel').hidden) fecharPainel();
  limparSelecao();
  E.pos = { ...E.pos, ...T.origem.pos };
  if (T.opc.geral) { E.config.tour.inicial = true; if (!E.config.tour.vistos.includes('inicio')) E.config.tour.vistos.push('inicio'); salvar(); }
  fecharTour.fim = Date.now();
  if (T.opc.id && !E.config.tour.vistos.includes(T.opc.id)) { E.config.tour.vistos.push(T.opc.id); salvar(); }
  if (silencioso) return;
  // volta para onde estava
  const o = T.origem;
  aba = o.aba; navLivro = o.navLivro; navCap = o.navCap;
  irAba(o.aba, { semPilha: true, y: o.y });
  if (!concluiu && T.opc.geral) aviso('Tudo bem! Veja o tour quando quiser em ☰ Mais › Tour');
  else if (concluiu) aviso(T.opc.geral ? '🎉 Tour concluído! Os detalhes aparecem na primeira vez de cada tela.' : '✓ Tour concluído');
}
function tourDe(id) { return PASSOS[id] || []; }
function comecarTour(id) {
  // espera o toque terminar (senão o clique fecha o painel que o tour abre) e leva até a tela da parte quando os passos dependem dela
  setTimeout(async () => {
    const t = TOURS.find((x) => x.id === id);
    if (t?.tela && chaveTela() !== t.tela && !tourDe(id)[0]?.prep) {
      if (t.tela === 'versiculos' || t.tela === 'capitulos') { navLivro = E.pos.b; navCap = t.tela === 'versiculos' ? E.pos.c : null; irAba('inicio', { semPilha: true }); }
      else if (t.tela === 'inicio') { navLivro = null; navCap = null; irAba('inicio', { semPilha: true }); }
      else irAba(t.tela, { semPilha: true });
      await new Promise((r) => setTimeout(r, 600));
    }
    iniciarTour(tourDe(id), { id });
  }, 60);
}
function comecarTourGeral() { iniciarTour(PASSOS_GERAL(), { geral: true }); }
function chaveTela() { if (aba === 'sermoes' && navSermao) return 'sermao-aberto'; if (aba === 'historias' && navHist) return 'hist-aberta'; return aba === 'inicio' ? (navLivro ? (navCap ? 'versiculos' : 'livro') : 'inicio') : aba; }
function verificarTourPrimeiraVez() {
  if (tourAtivo || !E.config.tour.auto || !$('#painel').hidden || Date.now() - (fecharTour.fim || 0) < 4000) return;
  if (!E.config.tour.inicial) return; // o tour inicial é oferecido no começo
  const t = TOURS.find((x) => x.tela === chaveTela());
  if (!t || E.config.tour.vistos.includes(t.id)) return;
  clearTimeout(verificarTourPrimeiraVez.t);
  verificarTourPrimeiraVez.t = setTimeout(() => {
    if (tourAtivo || chaveTela() !== t.tela || !$('#painel').hidden) return;
    E.config.tour.vistos.push(t.id); salvar();
    iniciarTour([{ t: `${t.ic} Primeira vez aqui?`, x: `Vou te mostrar como funciona ${t.nome.toLowerCase()}, parte por parte. Se preferir, toque em Pular — dá para ver depois em Mais › Tour.` }, ...tourDe(t.id)], { id: t.id });
  }, 900);
}
// tela do tour (Mais › Tour)
function telaTour(m) {
  const cfg = E.config.tour;
  add(m, abasDoGrupo('ajuda'));
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '🎓' }), el('div', {}, el('h2', { texto: 'Tour' }),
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
  const troca = (on, fn) => el('button', { class: 'troca' + (on ? ' on' : ''), role: 'switch', 'aria-checked': on ? 'true' : 'false', onclick: () => { fn(); salvar(); sincronizarDecorar(); render(window.scrollY); } });
  return el('div', { class: 'cartao' }, el('h3', { texto: '🎓 Tour' }),
    el('div', { class: 'ajuste' }, el('span', { texto: 'Falar o tour em voz alta' }), troca(cfg.voz, () => { cfg.voz = !cfg.voz; if (!cfg.voz) pararFalaTour(); })),
    el('div', { class: 'ajuste' }, el('span', { texto: 'Mostrar o tour na primeira vez de cada tela' }), troca(cfg.auto, () => { cfg.auto = !cfg.auto; })),
    el('div', { class: 'linha' },
      el('button', { class: 'btn pequeno', onclick: () => irAba('tour') }, 'Abrir o Tour'),
      el('button', { class: 'btn pequeno fantasma', onclick: () => { cfg.vistos = []; cfg.inicial = true; salvar(); aviso('Pronto: cada tela vai mostrar o tour de novo na primeira vez'); } }, 'Rever tours das telas')));
}

// ---------- VERSO DO DIA ----------
let VERSOS_DIA = [];
function diaDoAno(d = new Date()) { return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); }
function versoDoDia(d) { const n = diaDoAno(d), t = VERSOS_DIA[n % VERSOS_DIA.length]; return { tema: t.t, k: t.r[Math.floor(n / VERSOS_DIA.length) % t.r.length] }; }
// ---------- DECORAR VERSOS (substitui o verso do dia) ----------
const PASSOS_DECORAR = [1, 3, 7, 14, 30]; // dias entre as repetições antes de decorado
function decEst() { if (!E.decorar || typeof E.decorar !== 'object') E.decorar = { itens: {}, cursor: null, dia: null }; E.decorar.itens ||= {}; return E.decorar; }
function decCfg() { E.config.decorar = { por: 2, vezes: 3, revisaoDias: 15, passoDias: 1, ...(E.config.decorar || {}) }; return E.config.decorar; }
function diasRevisao(cfg) { return cfg.revisaoDias === 'auto' ? 7 : (Number(cfg.revisaoDias) || 15); }
function somaDias(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return hojeStr(d); }
// livros, capítulos e versículos que entram no escopo escolhido (em ordem)
async function chavesDoEscopo(cfg) {
  const livrosIds = cfg.escopo === 'livros' ? [...(cfg.livros || [])].sort((a, b) => a - b) : (cfg.escopo === 'capitulo' || cfg.escopo === 'secao') ? [cfg.capB || 1] : Array.from({ length: 66 }, (_, i) => i + 1);
  const out = [];
  for (const b of livrosIds) {
    const L = livro(b); if (!L) continue;
    const caps = (cfg.escopo === 'capitulo' || cfg.escopo === 'secao') ? [cfg.capC || 1] : Array.from({ length: L.caps.length }, (_, i) => i + 1);
    for (const c of caps) {
      const n = versosNoCap(b, c); let de = 1, ate = n;
      if (cfg.escopo === 'secao') {
        const heads = await secoesDoCapitulo(b, c), i = cfg.secaoIdx || 0;
        if (heads[i]) { de = heads[i].v; ate = heads[i + 1] ? heads[i + 1].v - 1 : n; }
      }
      for (let v = de; v <= ate; v++) out.push(`${b}.${c}.${v}`);
    }
  }
  return out;
}
function assinaturaDec(cfg) { return JSON.stringify([cfg.por, cfg.escopo, cfg.livros, cfg.capB, cfg.capC, cfg.secaoIdx, cfg.ordem, !!cfg.tudo, diasDoCfg(cfg)]); }
// lista do dia: primeiro as repetições devidas, depois versos novos até chegar em "por" (ou tudo, se marcado)
async function listaDoDia() {
  const d = decEst(), cfg = decCfg(), hoje = hojeStr(), sig = assinaturaDec(cfg);
  if (d.dia && d.dia.data === hoje && d.dia.sig === sig) return d.dia.ks;
  if (!hojeEDiaDeDecorar(cfg)) { d.dia = { data: hoje, sig, ks: [] }; salvar(); return []; }
  const limite = cfg.tudo ? Infinity : cfg.por;
  const devidos = Object.entries(d.itens).filter(([, x]) => !x.dec && x.prox <= hoje).sort((a, b) => a[1].prox.localeCompare(b[1].prox)).map(([k]) => k).slice(0, limite);
  const faltam = cfg.tudo ? Infinity : Math.max(0, cfg.por - devidos.length);
  const cand = (await chavesDoEscopo(cfg)).filter((k) => !d.itens[k]);
  const novos = (cfg.ordem === 'aleatorio' ? embaralhar(cand) : cand).slice(0, faltam);
  for (const k of novos) d.itens[k] = { n: 0, prox: hoje, dec: false, revisoes: 0, ini: Date.now() };
  d.dia = { data: hoje, sig, ks: [...devidos, ...novos] }; salvar();
  return d.dia.ks;
}
async function textoDeKey(k) {
  const x = lerSel(k), t = (await textoSel(E.config.versao, x.b, x.c, x.vs)).map((y) => y.t).join(' ');
  return { t, nome: nomeSel(x.b, x.c, x.vs), b: x.b, c: x.c, v: x.vs[0] };
}
function marcarDecorar(k, acao) {
  const d = decEst(), it = d.itens[k], hoje = hojeStr(), cfg = decCfg(); if (!it) return;
  if (acao === 'sei') {
    it.n += 1;
    if (it.n >= PASSOS_DECORAR.length) { it.dec = true; it.decEm = hoje; it.decTs = Date.now(); it.prox = somaDias(hoje, diasRevisao(cfg)); }
    else it.prox = somaDias(hoje, PASSOS_DECORAR[it.n]);
  } else if (acao === 'ainda') { it.prox = somaDias(hoje, 1); }
  else if (acao === 'ja') { it.dec = true; it.decEm = hoje; it.decTs = Date.now(); it.prox = somaDias(hoje, diasRevisao(cfg)); }
  else if (acao === 'lembrei') { it.revisoes = (it.revisoes || 0) + 1; it.prox = somaDias(hoje, diasRevisao(cfg)); }
  else if (acao === 'esqueci') { it.dec = false; it.n = 0; it.prox = hoje; }
  d.dia = null; salvar(); render(window.scrollY);
}
const HORAS_DECORAR = { 1: ['09:00'], 2: ['09:00', '19:00'], 3: ['08:00', '13:00', '19:00'], 4: ['08:00', '12:00', '16:00', '20:00'], 6: ['08:00', '10:00', '12:00', '14:00', '16:00', '20:00'] };
// manda os versos do dia, os horários e a opção "sobre outros apps" para a parte nativa
async function sincronizarDecorar() {
  if (!Decorar) return;
  try {
    const cfg = decCfg(), ks = await listaDoDia(), itens = [];
    for (const [idx, k] of ks.slice(0, 60).entries()) {
      const t = await textoDeKey(k), cen = cenarioDe(k), fase = faseDoItem(decEst().itens[k], cfg), txt = textoComLacunas(t.t, fase, k);
      let img = '';
      if (idx < 8) { try { img = (await cartaoImagem({ t: t.t, nome: t.nome, k }, fase, cen)).split(',')[1] || ''; } catch { /* sem imagem: usa o texto */ } }
      itens.push({ k, t: txt, tc: t.t, nome: t.nome, c1: cen.c[0], c2: cen.c[2], fg: cen.fg, img });
    }
    const diaCiclo = Math.floor(Date.now() / 86400000);
    const folga = ((cfg.diasEntre || 1) > 1 && diaCiclo % (cfg.diasEntre || 1) !== 0) || !hojeEDiaDeDecorar(cfg); // repetir a cada X dias e só nos dias escolhidos
    const padrao = HORAS_DECORAR[cfg.vezes] || HORAS_DECORAR[3];
    const horas = Array.from({ length: cfg.vezes || 3 }, (_, j) => (cfg.horas && cfg.horas[j]) || padrao[j] || '09:00');
    await Decorar.salvar({ itens, horas: folga ? [] : horas, sobre: !!cfg.sobre });
    atualizarFundo(false);
  } catch { /* sem aviso nativo: segue normal */ }
}
// desenha o verso como imagem (para o papel de parede)
function quebrarLinhas(g, t, larg) {
  const out = []; let l = '';
  for (const p of t.split(' ')) { const x = l ? l + ' ' + p : p; if (g.measureText(x).width > larg && l) { out.push(l); l = p; } else l = x; }
  if (l) out.push(l); return out;
}
function desenharFundo(texto, ref, cen) {
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; const g = cv.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 1920); grad.addColorStop(0, cen.c[0]); grad.addColorStop(0.6, cen.c[1]); grad.addColorStop(1, cen.c[2]);
  g.fillStyle = grad; g.fillRect(0, 0, 1080, 1920);
  g.beginPath(); g.fillStyle = 'rgba(255,240,200,.85)'; g.arc(780, 1380, 230, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.fillStyle = 'rgba(40,30,20,.35)'; g.moveTo(0, 1920); g.lineTo(0, 1500); g.quadraticCurveTo(300, 1400, 560, 1560); g.quadraticCurveTo(820, 1700, 1080, 1480); g.lineTo(1080, 1920); g.fill();
  const fg = cen.fg === 'claro' ? '#fff8ea' : '#2b2118';
  g.textAlign = 'center'; g.fillStyle = fg; g.font = 'bold 52px sans-serif'; g.fillText('🧠 Decorar este verso', 540, 520);
  g.fillStyle = fg; g.font = '64px serif';
  let y = 640; for (const l of quebrarLinhas(g, `“${texto}”`, 900).slice(0, 14)) { g.fillText(l, 540, y); y += 84; }
  g.fillStyle = fg; g.font = 'bold 52px sans-serif'; g.fillText(ref, 540, Math.min(y + 60, 1700));
  return cv.toDataURL('image/png');
}
// troca o papel de parede pelo verso que está sendo decorado (tela normal e/ou tela de bloqueio)
async function atualizarFundo(forcar) {
  if (!Papel) return;
  const c = E.config.papel || (E.config.papel = { tela: false, bloqueio: false, chave: '' });
  if (!c.tela && !c.bloqueio) return;
  try {
    const k = (await listaDoDia())[0]; if (!k) return;
    if (k === c.chave && !forcar) return;
    const t = await textoDeKey(k);
    await Papel.definir({ png: desenharFundo(t.t, t.nome, cenarioDe(k)), tela: false, bloqueio: false });
    c.chave = k; salvar();
  } catch { /* sem trocar o papel */ }
}
// aplica as respostas dadas no aviso (Sei de cor / Ainda não)
async function aplicarRespostasDecorar() {
  if (!Decorar) return;
  try {
    const r = await Decorar.pegarRespostas();
    for (const x of (r.respostas || [])) { if (x.acao === 'sei' || x.acao === 'ainda' || x.acao === 'ja') marcarDecorar(x.k, x.acao); }
  } catch { /* */ }
}
// ao ligar "por cima de outros apps", pede a permissão do Android
async function pedirSobreDecorar() {
  if (!Decorar) return;
  try { const r = await Decorar.permissao(); if (!r.sobre) { await Decorar.pedirPermissao(); aviso('Ligue a permissão e volte. Se der "Acesso negado", veja o passo a passo logo abaixo.'); } } catch { /* */ }
}
// revisão: mostra livro, capítulo e versículo; a pessoa diz de cor e só depois confere o texto
function cartaoRevisao(info, k) {
  const txt = el('blockquote', { class: 'verso-texto', texto: `“${info.t}”` });
  txt.hidden = true;
  const mostrar = el('button', { class: 'btn pequeno fantasma', onclick: () => { txt.hidden = false; mostrar.hidden = true; } }, '👁️ Conferir o verso');
  return el('div', { class: 'verso-dia decor-card' },
    el('div', { class: 'entre' }, el('span', { class: 'tema-chip', texto: '🔁 Revisão' }), el('span', { class: 'suave pequeno', texto: 'Você já disse que decorou' })),
    el('p', { class: 'suave', texto: 'Diga o verso de cor. Depois confira.' }),
    el('div', { class: 'verso-ref', texto: info.nome }),
    txt,
    el('div', { class: 'acoes-marca' }, mostrar,
      el('button', { class: 'btn pequeno', onclick: () => marcarDecorar(k, 'lembrei') }, '💪 Lembrei'),
      el('button', { class: 'btn pequeno fantasma', onclick: () => marcarDecorar(k, 'esqueci') }, '😕 Esqueci')));
}
// seções (títulos e subtítulos) de um capítulo, com o versículo onde começam
async function secoesDoCapitulo(b, c) {
  const est = await json(`data/estrutura/${b}.json`), t = est?.t || {};
  return Object.entries(t).filter(([k]) => +k.split('.')[0] === c)
    .map(([k, ts]) => ({ v: +k.split('.')[1], nome: ts.map((x) => x[0]).filter(Boolean).join(' · ') || 'Seção' }))
    .sort((x, y) => x.v - y.v);
}
const DIAS_NOMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
function diasDoCfg(cfg) { return Array.isArray(cfg.dias) ? cfg.dias : [0, 1, 2, 3, 4, 5, 6]; }
function hojeEDiaDeDecorar(cfg) { return diasDoCfg(cfg).includes(new Date().getDay()); }
function hashStr(s) { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
// versão com palavras escondidas: a cada fase, mais palavras somem (fase 0 = verso inteiro)
// fase = quantos "passos" de palavras escondidas: 1 a cada X dias (X = passoDias nos ajustes), até 5 (só traços)
function faseDoItem(it, cfg) {
  if (!it || !it.ini) return 0;
  const dias = Math.floor((Date.now() - it.ini) / 864e5);
  return Math.min(5, Math.floor(dias / Math.max(1, Number(cfg.passoDias) || 1)));
}
function textoComLacunas(t, fase, k) {
  if (!fase) return t;
  const pct = [0, 20, 40, 60, 80, 100][Math.min(5, fase)];
  return t.split(' ').map((w, i) => (pct >= 100 || (w.length > 2 && hashStr(`${k}#${i}`) % 100 < pct) ? '____' : w)).join(' ');
}
// imagem do cartão (cenário + caixa clara com o verso), para o pop-up por cima de outros apps
async function cartaoImagem(info, fase, cen) {
  const W = 900, H = 600, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, cen.c[0]); grad.addColorStop(0.6, cen.c[1]); grad.addColorStop(1, cen.c[2]);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(cen.svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); });
    g.drawImage(im, 0, H * 0.5, W, H * 0.5);
  } catch { /* sem desenho de fundo */ }
  const txt = `“${textoComLacunas(info.t, fase, info.k || '')}”`;
  let size = 44, linhas = [];
  for (; size >= 24; size -= 2) { g.font = `${size}px serif`; linhas = quebrarLinhas(g, txt, 720); if (linhas.length * size * 1.35 <= 300) break; }
  const alt = linhas.length * size * 1.35 + 110, px = 50, py = 40, pw = W - 100;
  g.fillStyle = 'rgba(255,248,234,.94)'; g.beginPath();
  if (g.roundRect) g.roundRect(px, py, pw, alt, 28); else g.rect(px, py, pw, alt);
  g.fill();
  g.fillStyle = '#2b2118'; g.font = `${size}px serif`; g.textAlign = 'left';
  let y = py + 30 + size; for (const l of linhas) { g.fillText(l, px + 40, y); y += size * 1.35; }
  g.fillStyle = '#8a5a1e'; g.font = 'bold 28px sans-serif';
  g.fillText(info.nome, px + 40, py + alt - 30);
  return cv.toDataURL('image/jpeg', 0.85);
}
function durDecorar(it) {
  if (!it || !it.ini || !it.decTs) return null;
  return Math.max(0, it.decTs - it.ini) / 864e5; // em dias
}
function textoDuracao(dias) {
  if (dias === null) return '';
  return dias < 1 ? 'menos de 1 dia' : `${Math.round(dias)} dia${Math.round(dias) > 1 ? 's' : ''}`;
}
// cenários dos versos (fundo + desenho simples)
const CENARIOS = [
  { nome: 'Amanhecer', c: ['#ff9a8b', '#ffd194', '#7f5a83'], fg: 'claro', svg: '<svg viewBox="0 0 300 160" preserveAspectRatio="none"><circle cx="150" cy="120" r="50" fill="#ffe59a" opacity=".9"/><path d="M0 160 L0 110 Q70 70 140 110 T300 100 L300 160Z" fill="#7a4e7c" opacity=".7"/></svg>' },
  { nome: 'Mar ao entardecer', c: ['#1e3c72', '#f6a46b', '#ffd9a0'], fg: 'claro', svg: '<svg viewBox="0 0 300 160" preserveAspectRatio="none"><circle cx="220" cy="90" r="34" fill="#ffd27a"/><path d="M0 120 Q75 105 150 120 T300 120 L300 160 L0 160Z" fill="#1e3c72" opacity=".75"/><path d="M0 140 Q75 128 150 140 T300 140 L300 160 L0 160Z" fill="#16294d" opacity=".85"/></svg>' },
  { nome: 'Floresta', c: ['#0b3d2e', '#2e7d5b', '#a8e6a1'], fg: 'claro', svg: '<svg viewBox="0 0 300 160" preserveAspectRatio="none"><path d="M20 160 L50 60 L80 160Z M70 160 L100 40 L130 160Z M170 160 L200 50 L230 160Z M220 160 L260 70 L290 160Z" fill="#0b3d2e" opacity=".8"/></svg>' },
  { nome: 'Noite estrelada', c: ['#0b1026', '#1c2a5a', '#3b4f9c'], fg: 'claro', svg: '<svg viewBox="0 0 300 160" preserveAspectRatio="none"><circle cx="240" cy="40" r="18" fill="#f5f1d0"/><circle cx="60" cy="30" r="2" fill="#fff"/><circle cx="120" cy="55" r="1.6" fill="#fff"/><circle cx="180" cy="22" r="2" fill="#fff"/><circle cx="90" cy="90" r="1.5" fill="#fff"/><path d="M0 160 L0 120 Q100 100 180 125 T300 115 L300 160Z" fill="#0b1026" opacity=".7"/></svg>' },
  { nome: 'Campo dourado', c: ['#f7e7a1', '#e9b44c', '#b8741a'], fg: 'escuro', svg: '<svg viewBox="0 0 300 160" preserveAspectRatio="none"><path d="M0 160 Q80 110 160 130 T300 120 L300 160Z" fill="#b8741a" opacity=".6"/><path d="M0 160 Q120 140 300 150 L300 160Z" fill="#8a5a12" opacity=".5"/></svg>' },
  { nome: 'Montanha', c: ['#e0eafc', '#9fb8d8', '#4a6fa5'], fg: 'escuro', svg: '<svg viewBox="0 0 300 160" preserveAspectRatio="none"><path d="M0 160 L70 70 L120 120 L170 50 L240 130 L300 90 L300 160Z" fill="#4a6fa5" opacity=".75"/><path d="M0 160 L60 110 L110 140 L300 130 L300 160Z" fill="#2c4a78" opacity=".7"/></svg>' },
];
function cenarioDe(k) { let h = 0; for (const ch of String(k)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return CENARIOS[h % CENARIOS.length]; }
function embaralhar(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function cartaoDecorar(info, k, botoes, extra) {
  const cen = cenarioDe(k), arte = document.createElement('div'); arte.className = 'cena-arte'; arte.innerHTML = cen.svg;
  const it = decEst().itens[k] || {}, fase = faseDoItem(it, decCfg());
  const corpo = el('blockquote', { class: 'verso-texto', texto: `“${textoComLacunas(info.t, fase, k)}”` });
  const ver = el('button', { class: 'btn pequeno fantasma', onclick: () => { corpo.textContent = `“${info.t}”`; ver.hidden = true; } }, '👁️ Ver o verso');
  return el('div', { class: 'verso-dia decor-card cena-card ' + (cen.fg === 'claro' ? 'cena-claro' : 'cena-escuro'), style: `background:linear-gradient(165deg, ${cen.c[0]}, ${cen.c[1]} 60%, ${cen.c[2]})` },
    arte,
    el('div', { class: 'entre' }, el('span', { class: 'tema-chip', texto: '🧠 Decorar' }), extra ? el('span', { class: 'suave pequeno', texto: extra }) : null),
    corpo,
    el('div', { class: 'verso-ref', texto: info.nome }),
    el('div', { class: 'acoes-marca' }, ...botoes(k), fase > 0 ? ver : null));
}
let decSecao = 'hoje';
// teste do aviso agora (mostra o verso por cima de outros apps)
async function testarAvisoDecorar() {
  if (!Decorar) { aviso('Disponível no app instalado no celular'); return; }
  await sincronizarDecorar();
  try {
    const r = await Decorar.permissao();
    if (!r.sobre) { await Decorar.pedirPermissao(); aviso('Dê a permissão e toque de novo'); return; }
    await Decorar.mostrarAgora();
  } catch { aviso('Não deu para mostrar o aviso'); }
}
function cartaoLembretesDecorar() {
  const c = decCfg();
  return el('div', { class: 'cartao' }, el('h3', { texto: '🔔 Lembretes do Decorar' }),
    el('p', { class: 'suave', texto: 'O verso aparece por cima de outros apps, sem som, nos horários abaixo. Precisa da permissão "Exibir sobre outros apps".' }),
    el('p', { class: 'suave pequeno', texto: `Horários: ${(HORAS_DECORAR[c.vezes] || HORAS_DECORAR[3]).join(' · ')}${c.diasEntre === 2 ? ' (a cada 2 dias)' : ''}` }),
    el('button', { class: 'btn largo', onclick: testarAvisoDecorar }, '🔔 Testar o aviso agora'),
    el('button', { class: 'btn largo fantasma', onclick: () => pedirSobreDecorar() }, '🔓 Dar a permissão de aparecer por cima'));
}
// bloquinho nos Ajustes que leva para as configurações do Decorar
function cartaoBloquinhoDecorar() {
  return el('div', { class: 'cartao' }, el('h3', { texto: '🧠 Decorar versos' }),
    el('p', { class: 'suave pequeno', texto: 'Versos por vez, dias, horários, revisão e aviso ficam na própria aba Decorar versos.' }),
    el('button', { class: 'btn pequeno', onclick: () => { decSecao = 'ajustes'; irAba('dia'); } }, 'Abrir configurações do Decorar'));
}
async function telaDia(m) {
  aplicarRespostasDecorar(); sincronizarDecorar();
  const d = decEst(), cfg = decCfg(), hoje = hojeStr();
  const ks = await listaDoDia(); if (aba !== 'dia') return;
  const decorados = Object.values(d.itens).filter((x) => x.dec).length, emDecoracao = Object.values(d.itens).filter((x) => !x.dec).length;
  const revisaoHoje = Object.entries(d.itens).filter(([, x]) => x.dec && x.prox <= hoje).map(([k]) => k);
  add(m, el('div', { class: 'cabeca-tela' }, el('div', { class: 'cabeca-icone', texto: '🧠' }), el('div', {}, el('h2', { texto: 'Decorar versos' }),
    el('div', { class: 'suave', texto: `${cfg.por} verso(s) por vez · ${cfg.vezes} vez(es) por dia` }))));
  add(m, el('div', { class: 'segmentos' }, ...[['hoje', '☀️ Hoje'], ['progresso', '📊 Progresso'], ['ajustes', '⚙️ Ajustes'], ['lembretes', '🔔 Lembretes']].map(([id, nome]) =>
    el('button', { class: decSecao === id ? 'ativa' : '', onclick: () => { decSecao = id; render(0); } }, nome))));
  if (decSecao === 'progresso') { progDecorar(m); return; }
  if (decSecao === 'ajustes') { add(m, cartaoDecorarAjustes()); return; }
  if (decSecao === 'lembretes') { add(m, cartaoLembretesDecorar()); return; }
  add(m, el('div', { class: 'faixa-resumo' },
    el('div', { class: 'resumo-n' }, el('b', { texto: String(emDecoracao) }), el('span', { texto: 'decorando' })),
    el('div', { class: 'resumo-n' }, el('b', { texto: String(decorados) }), el('span', { texto: 'já decorados' })),
    el('div', { class: 'resumo-n' }, el('b', { texto: String(revisaoHoje.length) }), el('span', { texto: 'revisões hoje' }))));
  add(m, el('div', { class: 'secao-titulo', texto: 'Para decorar hoje' }));
  const botoesAtivos = (k) => [
    el('button', { class: 'btn pequeno', onclick: () => marcarDecorar(k, 'sei') }, '✅ Sei de cor'),
    el('button', { class: 'btn pequeno fantasma', onclick: () => marcarDecorar(k, 'ainda') }, '🔁 Ainda não'),
    el('button', { class: 'btn pequeno fantasma', onclick: () => marcarDecorar(k, 'ja') }, '🏁 Já decorei')];
  const mostrar = ks.slice(0, 200), col = el('div', { class: 'coluna-versos' });
  for (const k of mostrar) {
    const info = await textoDeKey(k); if (aba !== 'dia') return;
    col.append(cartaoDecorar(info, k, botoesAtivos, d.itens[k] && d.itens[k].n ? `${d.itens[k].n}ª vez` : 'Novo'));
  }
  add(m, col);
  if (ks.length > mostrar.length) add(m, el('p', { class: 'suave pequeno', texto: `Mostrando ${mostrar.length} de ${ks.length} versos. Os outros aparecem conforme você marca.` }));
  if (!ks.length) add(m, el('p', { class: 'suave', texto: cfg.escopo === 'livros' && !(cfg.livros || []).length ? 'Escolha os livros nos ajustes de Decorar versos.' : 'Nada para hoje. Volte amanhã.' }));
  if (revisaoHoje.length) {
    add(m, el('div', { class: 'secao-titulo', texto: 'Revisão: você já disse que decorou' }));
    const colRev = el('div', { class: 'coluna-versos' });
    for (const k of revisaoHoje) { const info = await textoDeKey(k); if (aba !== 'dia') return; colRev.append(cartaoRevisao(info, k)); }
    add(m, colRev);
  }
  const lista = (titulo, filtro, dica) => {
    const itens = Object.entries(d.itens).filter(filtro).sort((a, b) => a[1].prox.localeCompare(b[1].prox));
    add(m, el('div', { class: 'secao-titulo', texto: `${titulo} (${itens.length})` }));
    add(m, el('div', { class: 'opcoes' }, ...itens.slice(0, 60).map(([k]) => el('span', { class: 'tema-chip leve', texto: nomeK(k, true) }))));
    if (dica && !itens.length) add(m, el('p', { class: 'suave pequeno', texto: dica }));
  };
}

// ---------- LEMBRETE DENTRO DO APP ----------
function textoLembrete() {
  if (!E.plano) return null;
  if (E.plano) {
    const st = estadoPlano(); if (!st.faltamTotal) return null;
    if (!st.resta) return `✓ Meta de hoje cumprida! Faltam ${st.faltamTotal} capítulos para completar o plano`;
    const r = sugestoes(2).rapidos.map(([b, c]) => `${livro(b).abrev} ${c}`).join(', ');
    return `📖 Faltam ${st.resta} capítulo(s) hoje${st.atraso ? ` (${st.atraso} de ontem)` : ''} · rápidos: ${r}`;
  }
  return null;
}
function mostrarLembrete() {
  if (tourAtivo || !E.config.tour.inicial) return;
  let t = textoLembrete(); if (!t) return;
  mostrarLembrete.n = (mostrarLembrete.n || 0) + 1;
  if (mostrarLembrete.n % 2 === 0 && !t.startsWith('✓')) t += ' · Pode ser na sua Bíblia de papel ✍️';
  const e = $('#lembrete');
  e.replaceChildren(el('span', { texto: t }), el('button', { class: 'lixo', 'aria-label': 'Fechar', onclick: (ev) => { ev.stopPropagation(); e.classList.remove('aberto'); } }, '✕'));
  e.onclick = () => { e.classList.remove('aberto'); irAba('progresso'); };
  e.classList.add('aberto'); clearTimeout(mostrarLembrete.t); mostrarLembrete.t = setTimeout(() => e.classList.remove('aberto'), 7000);
}

// ---------- AJUSTES ----------
function telaAjustes(m) {
  const cfg = E.config;
  const escolhas = (atual, opcoes, fn) => el('div', { class: 'opcoes' }, ...opcoes.map(([v, nome]) => el('button', { class: atual === v ? 'ativa' : '', onclick: () => { fn(v); salvar(); aplicarVisual(true); render(); } }, nome)));
  const troca = (on, fn) => el('button', { class: 'troca' + (on ? ' on' : ''), role: 'switch', 'aria-checked': on ? 'true' : 'false', onclick: () => { fn(); salvar(); aplicarVisual(); render(); } });
  const horas = ['☀️ Manhã', '🌤️ Meio-dia', '🌙 Noite'].map((nome, i) => {
    const inp = el('input', { type: 'time', value: cfg.lembrete.horas[i] || '' });
    inp.addEventListener('change', () => { const hs = [...cfg.lembrete.horas]; if (/^\d{2}:\d{2}$/.test(inp.value)) hs[i] = inp.value; else hs.splice(i, 1); cfg.lembrete.horas = hs.filter(Boolean).slice(0, 3); salvar(); agendarLembrete(); });
    return el('div', { class: 'ajuste' }, el('span', { texto: nome }), inp);
  });
  const letra = el('input', { type: 'range', min: 15, max: 28, value: cfg.letra, style: 'width:140px' });
  letra.addEventListener('input', () => { cfg.letra = +letra.value; aplicarVisual(); salvar(); });
  add(m, el('div', { class: 'indice-ajustes' }, ...[['🧩 Funções', '#ajFuncoes'], ['📖 Leitura', '#ajLer'], ['🔔 Lembretes', '#ajLemb'], ['💾 Backup', '#ajBackup']].map(([n, sel]) => el('button', { class: 'chip-mus', onclick: () => $(sel)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, n))),
    cartaoFuncoes(),
    cartaoBloquinhoDecorar(),
    el('div', { class: 'cartao', id: 'ajLer' }, el('h3', { texto: 'Como você quer ler' }), el('p', { class: 'suave pequeno', texto: 'Muda só a aparência do texto da Bíblia. Não muda o que você leu.' }),
      el('div', { class: 'ajuste col' }, el('span', { texto: 'Estilo do texto' }), escolhas(cfg.estilo, [['secoes', 'Por seções (caixas)'], ['paragrafos', 'Parágrafos'], ['linhas', 'Um verso por linha'], ['corrido', 'Texto corrido']], (v) => (cfg.estilo = v))),
      el('div', { class: 'ajuste col' }, el('span', { texto: 'Espaçamento' }), escolhas(cfg.espaco, [['normal', 'Normal'], ['amplo', 'Amplo (mais fácil)']], (v) => (cfg.espaco = v))),
      el('div', { class: 'ajuste col' }, el('span', { texto: 'Letra' }), escolhas(cfg.fonte, [['classica', 'Clássica'], ['moderna', 'Moderna']], (v) => (cfg.fonte = v))),
      el('div', { class: 'ajuste' }, el('span', { texto: 'Tamanho da letra' }), letra),
      el('div', { class: 'ajuste' }, el('span', { texto: 'Subtítulos das seções' }), troca(cfg.titulos, () => (cfg.titulos = !cfg.titulos))),
      el('div', { class: 'ajuste' }, el('span', { texto: 'Números dos versículos' }), troca(cfg.numeros, () => (cfg.numeros = !cfg.numeros))),
      el('div', { class: 'ajuste col' }, el('span', { texto: 'Alinhamento do texto' }), escolhas(cfg.alinhar, [['esquerda', 'À esquerda'], ['justificado', 'Justificado']], (v) => (cfg.alinhar = v)))),
    el('div', { class: 'cartao' }, el('h3', { texto: '📖 Bíblia' }), el('p', { class: 'suave pequeno', texto: 'Versão que abre primeiro e as que aparecem ao comparar. A velocidade só serve para estimar o tempo de leitura.' }),
      el('div', { class: 'ajuste col' }, el('span', { texto: 'Velocidade de leitura (para estimar o tempo e os capítulos rápidos)' }), escolhas(cfg.velocidade, Object.entries(VELOCIDADES).map(([k, [n, ppm]]) => [k, `${n} · ${ppm} p/min`]), (v) => (cfg.velocidade = v))),
      el('div', { class: 'ajuste col' }, el('span', { texto: 'Versão principal' }), escolhas(cfg.versao, PT.map((k) => [k, VERSOES[k].nome]), (v) => (cfg.versao = v))),
      el('div', { class: 'ajuste col' }, el('span', { texto: 'Versões que aparecem ao comparar' }),
        el('div', { class: 'opcoes' }, ...Object.keys(VERSOES).map((k) => el('button', { class: cfg.comparar.includes(k) ? 'ativa' : '', onclick: () => {
          cfg.comparar = cfg.comparar.includes(k) ? cfg.comparar.filter((x) => x !== k) : [...cfg.comparar, k]; salvar(); render(); } }, VERSOES[k].curta === 'HEB' ? 'Hebraico' : VERSOES[k].curta === 'GRC' ? 'Grego' : VERSOES[k].nome.replace(/ \(.*\)/, ''))))),
      el('div', { class: 'ajuste' }, el('span', { texto: 'Sublinhar palavras difíceis' }), troca(cfg.palavras, () => (cfg.palavras = !cfg.palavras))),
      el('div', { class: 'ajuste' }, el('span', { texto: 'Mostrar ∥ nas passagens paralelas' }), troca(cfg.paralelos, () => (cfg.paralelos = !cfg.paralelos))),
      el('div', { class: 'ajuste' }, el('span', { texto: 'Mostrar 🔗 e 📝 no texto' }), troca(cfg.icones, () => (cfg.icones = !cfg.icones))),
      el('div', { class: 'ajuste' }, el('span', { texto: 'Mostrar "Neste capítulo"' }), troca(cfg.indice, () => (cfg.indice = !cfg.indice))),
      el('div', { class: 'ajuste' }, el('span', { texto: 'Resumo do livro no capítulo 1' }), troca(cfg.intro, () => (cfg.intro = !cfg.intro)))),
    el('div', { class: 'cartao' }, el('h3', { texto: '🔊 Voz' }),
      el('div', { class: 'ajuste col' }, el('span', { texto: 'Velocidade da leitura' }), escolhas(cfg.vozVel, [[0.8, 'Devagar'], [1, 'Normal'], [1.25, 'Rápida']], (v) => (cfg.vozVel = v))),
      el('div', { class: 'ajuste' }, el('span', { texto: 'Falar o número do versículo' }), troca(cfg.vozNumero, () => (cfg.vozNumero = !cfg.vozNumero))),
      cartaoVozes()),
    el('div', { class: 'cartao' }, el('h3', { texto: '✨ Aparência' }), el('p', { class: 'suave pequeno', texto: 'Tema e animações. Não muda nada do que está salvo.' }),
      el('div', { class: 'ajuste col' }, el('span', { texto: 'Tema' }), escolhas(cfg.tema, [['claro', '☀️ Claro'], ['escuro', '🌙 Escuro'], ['auto', '⚙️ Automático']], (v) => (cfg.tema = v))),
      el('div', { class: 'ajuste col' }, el('span', { texto: 'Animações' }), escolhas(cfg.animacoes, [['completas', 'Completas'], ['reduzidas', 'Reduzidas']], (v) => (cfg.animacoes = v))),
      el('div', { class: 'ajuste' }, el('span', { texto: 'Vibrar ao tocar' }), troca(cfg.vibrar, () => (cfg.vibrar = !cfg.vibrar)))),
    secaoAjustesApps(troca, escolhas),
    cartaoAjustesTour(),
    nativo ? el('div', { class: 'cartao', id: 'ajAtivar' }, el('h3', { texto: '🔔 Deixar os lembretes mais fortes' }),
      el('p', { class: 'suave', texto: 'Notificação no alto da tela com a imagem do progresso, botões (Ler agora, Verso do dia, Daqui 30 min, Já li), número vermelho no ícone e widget. Libere as permissões aqui, uma de cada vez.' }),
      el('button', { class: 'btn pequeno', onclick: () => irAba('ativar') }, '🔔 Ativar tudo')) : null,
    E.plano ? el('div', { class: 'cartao', id: 'ajPlano' }, el('h3', { texto: '📅 Plano de leitura' }),
      el('p', { class: 'suave', texto: 'Atrasou muito? Reorganize a partir de hoje: o que você já leu fica marcado e o app calcula a nova data para terminar. O resumo final mostra quantas vezes você reorganizou.' }),
      el('div', { class: 'linha' }, el('button', { class: 'btn pequeno', onclick: recomecarPlano }, '🔄 Reorganizar a partir de hoje'), el('button', { class: 'btn pequeno fantasma', onclick: () => irAba('progresso') }, 'Ver o plano'))) : null,
    el('div', { class: 'cartao', id: 'ajLemb' }, el('h3', { texto: '🔔 Lembretes de leitura' }),
      el('p', { class: 'suave', texto: 'Notificações do celular até 3 vezes por dia: dizem quanto falta da meta (com o que acumulou de ontem) e sugerem os capítulos mais rápidos.' }),
      el('div', { class: 'ajuste' }, el('span', { texto: 'Ativar notificações' }), el('button', { class: 'troca' + (cfg.lembrete.ativo ? ' on' : ''), role: 'switch', onclick: async () => { cfg.lembrete.ativo = !cfg.lembrete.ativo; salvar(); await agendarLembrete(); render(); } })),
      el('div', { class: 'ajuste' }, el('span', {}, '✈️ Piloto automático', el('small', { class: 'suave bloco-txt', texto: 'O app aprende em que horas você costuma ler e lembra um pouco antes' })),
        el('button', { class: 'troca' + (cfg.lembrete.auto ? ' on' : ''), role: 'switch', onclick: () => { cfg.lembrete.auto = !cfg.lembrete.auto; salvar(); agendarLembrete(true); render(window.scrollY); } })),
      ...(cfg.lembrete.auto ? [el('p', { class: 'suave', texto: `Horários escolhidos agora: ${horasAuto().join(' · ')}` })] : horas),
      el('div', { class: 'ajuste' }, el('span', { texto: 'Mostrar turnos (manhã/tarde/noite) no plano' }), troca(cfg.turnos, () => (cfg.turnos = !cfg.turnos))),
      nativo ? null : el('p', { class: 'suave', texto: 'O lembrete funciona no app instalado no celular.' })),
    el('div', { class: 'cartao', id: 'ajBackup' }, el('h3', { texto: '💾 Backup' }),
      el('p', { class: 'suave', texto: 'Tudo fica só no seu celular. Copie o backup e guarde (ex.: mande para você no WhatsApp) para não perder ao trocar de aparelho.' }),
      el('div', { class: 'linha' }, el('button', { class: 'btn pequeno', onclick: () => copiar(JSON.stringify(E)) }, 'Copiar backup'),
        el('button', { class: 'btn pequeno fantasma', onclick: () => abrirPainel(desenharRestaurar) }, 'Restaurar backup'))),
    el('div', { class: 'cartao' }, el('h3', { texto: '🧹 Recomeçar' }),
      el('p', { class: 'suave', texto: '“Zerar capítulos lidos” apaga só a leitura e a sequência. “Apagar tudo” limpa o app inteiro.' }),
      el('button', { class: 'btn pequeno fantasma perigo', onclick: () => confirmarApagar({ titulo: 'Zerar a leitura?', texto: `Isso desmarca os ${capsLidos()} capítulo(s) lidos e zera a sequência e o tempo. Marcações e sermões continuam. Não dá para desfazer (a não ser com um backup).`, nome: 'ZERAR', botao: 'Zerar',
        acao: () => { E.lidos = {}; E.dias = {}; E.versos = {}; E.papel = {}; E.tempo = {}; E.apps = {}; salvar(); aviso('Leitura zerada'); }, depois: () => render() }) }, 'Zerar capítulos lidos'),
      el('button', { class: 'btn pequeno fantasma perigo', style: 'margin-left:8px', onclick: () => confirmarApagar({ titulo: '⚠️ Apagar tudo do app?', texto: `Apaga leitura, plano, marcações, ligações, notas, estudos e ajustes. O app volta a ficar como novo.${E.sermoes.length ? ` Seus ${E.sermoes.length} sermão(ões) CONTINUAM salvos (para apagar um sermão, abra ele e toque em 🗑).` : ''} Não dá para desfazer (só com um backup copiado antes).`, nome: 'APAGAR TUDO', botao: 'Apagar tudo',
        acao: () => { const sermoes = E.sermoes; E = padrao(); E.sermoes = sermoes; salvar(); aplicarVisual(true); pilha.length = 0; atualizarVoltar(); aviso('Tudo apagado (sermões guardados)'); }, depois: () => irAba('inicio', { semPilha: true }) }) }, 'Apagar tudo')),
    el('div', { class: 'cartao' }, el('h3', { texto: 'Sobre os textos' }),
      el('p', { class: 'suave', texto: 'Tradução Brasileira (1917) e Almeida (1911): domínio público. Bíblia Livre © 2018 Diego Santos, Mario Sérgio e Marco Teles (CC BY 3.0 BR). Bíblia Livre Para Todos © 2022 Free Bible Ministry (CC BY-SA 4.0). Tradução para Tradutores © Ellis W. Deibler Jr. (CC BY-SA 4.0). Textos obtidos via eBible.org. Hebraico: Westminster Leningrad Codex. Grego: Texto Bizantino. Subtítulos e parágrafos: baseados na Berean Standard Bible (domínio público), traduzidos para este app. Referências cruzadas: OpenBible.info (CC-BY). Funciona 100% sem internet.' })),
  );
}
function desenharRestaurar() {
  const ta = el('textarea', { placeholder: 'Cole aqui o backup copiado antes' });
  $('#painel').replaceChildren(el('div', { class: 'alca' }), el('h2', { texto: 'Restaurar backup' }), el('p', { class: 'suave', texto: 'Isso substitui os dados atuais do app.' }), ta,
    el('div', { class: 'linha', style: 'margin-top:10px' },
      el('button', { class: 'btn', onclick: () => {
        try {
          if (ta.value.length > 3_000_000) throw 0;
          const novo = validarEstado(JSON.parse(ta.value)); if (!novo) throw 0;
          const ids = new Set(novo.sermoes.map((x) => x.id)); novo.sermoes.push(...E.sermoes.filter((x) => !ids.has(x.id))); // sermões do celular nunca se perdem
          E = novo; salvar(); aplicarVisual(); aplicarRecursos(); fecharPainel(); render(); aviso('Backup restaurado');
        } catch { aviso('Backup inválido'); }
      } }, 'Restaurar'), el('button', { class: 'btn fantasma', onclick: () => fecharPainel() }, 'Cancelar')));
}
// piloto automático: aprende em que horas você costuma ler e lembra um pouco antes
function horasAuto() {
  const conta = new Array(24).fill(0), lim = Date.now() - 30 * 864e5;
  for (const t of Object.values(E.lidos)) if (t > lim) conta[new Date(t).getHours()]++;
  const escolhidas = [];
  for (const h of conta.map((n, h) => [n, h]).filter(([n, h]) => n >= 2 && h >= 6 && h <= 22).sort((a, b) => b[0] - a[0]).map((x) => x[1])) {
    if (escolhidas.every((e) => Math.abs(e - h) >= 3)) escolhidas.push(h);
    if (escolhidas.length === 3) break;
  }
  for (const h of [9, 14, 20]) { if (escolhidas.length >= 3) break; if (escolhidas.every((e) => Math.abs(e - h) >= 3)) escolhidas.push(h); }
  return escolhidas.sort((a, b) => a - b).map((h) => `${String(Math.max(6, h - (h > 6 ? 1 : 0))).padStart(2, '0')}:${h > 6 ? '30' : '00'}`);
}
const horasLembrete = () => (E.config.lembrete.auto ? horasAuto() : E.config.lembrete.horas);
async function agendarLembrete(silencioso) {
  // agenda os próximos 7 dias × até 3 horários, com o texto calculado pelo plano (refeito sempre que você lê algo)
  if (!nativo) return;
  try {
    const pend = await Notificacoes.getPending().catch(() => ({ notifications: [] }));
    if (pend.notifications?.length) await Notificacoes.cancel({ notifications: pend.notifications.map((n) => ({ id: n.id })) }).catch(() => {});
    const sermoesLemb = lembretesSermao();
    if (!E.config.lembrete.ativo && !sermoesLemb.length) { await enviarEstadoLembrete(); return; }
    let perm = await Notificacoes.checkPermissions();
    if (perm.display !== 'granted') perm = await Notificacoes.requestPermissions();
    if (perm.display !== 'granted' && !E.config.lembrete.ativo) return;
    if (perm.display !== 'granted') { E.config.lembrete.ativo = false; salvar(); aviso('Permita as notificações do app nas configurações do celular'); render(); return; }
    const st = estadoPlano(), rap = sugestoes(3).rapidos.map(([b, c]) => `${livro(b).abrev} ${c}`).join(', ');
    const titulos = ['☀️ Bom dia! Hora da Palavra', '🌤️ Uma pausa para a leitura', '🌙 Antes de dormir, leia a Bíblia'];
    const lista = [...sermoesLemb]; let id = 100;
    await enviarEstadoLembrete(); // lembrete de leitura forte (nativo): imagem, botões, número na bolinha
    for (let k = 0; k < 7 && E.config.lembrete.ativo && !nativo; k++) {
      horasLembrete().forEach((hh, i, todas) => {
        const [h, mi] = hh.split(':').map(Number); const quando = new Date(); quando.setDate(quando.getDate() + k); quando.setHours(h, mi, 0, 0);
        if (quando.getTime() <= Date.now() + 60000) return;
        let corpo;
        if (st) {
          if (!st.faltamTotal) return;
          const meta = k === 0 ? st.meta : Math.min(st.faltamTotal, E.plano.porDia + (k === 1 ? st.resta : 0));
          const devido = k === 0 ? Math.max(0, Math.ceil(st.meta * (i + 1) / todas.length) - st.hoje) : meta;
          if (k === 0 && devido <= 0) return;
          corpo = `${k === 0 ? `Faltam ${devido} capítulo(s) para a meta até agora` : `Sua meta: ${devido} capítulo(s)${devido > E.plano.porDia ? ' (inclui atrasados)' : ''}`}. Sugestão rápida: ${rap}.${st.adiantado && k === 0 ? ` Você está ${st.adiantado} adiantado 🚀` : ''}`;
        } else corpo = `Continue em ${livro(E.pos.b).nome} ${E.pos.c}. Sua sequência: ${sequencia()} dia(s).`;
        if (i === 1 || (k + i) % 3 === 2) corpo += ' Pode ler na sua Bíblia de papel e marcar depois no app ✍️';
        lista.push({ id: id++, title: titulos[i] || titulos[0], body: corpo, schedule: { at: quando, allowWhileIdle: true }, extra: st ? { ir: 'plano' } : { ir: 'ler', b: E.pos.b, c: E.pos.c } });
      });
    }
    if (lista.length) await Notificacoes.schedule({ notifications: lista });
    if (!silencioso && E.config.lembrete.ativo) aviso(`🔔 Lembretes ativos: ${horasLembrete().join(' · ')}`);
  } catch { if (!silencioso) aviso('Não foi possível marcar os lembretes'); }
}
const escuroSistema = matchMedia('(prefers-color-scheme: dark)');
const temaEfetivo = () => (E.config.tema === 'auto' ? (escuroSistema.matches ? 'escuro' : 'claro') : E.config.tema);
function aplicarVisual(suave) {
  const h = document.documentElement;
  if (suave) { h.classList.add('trocando-tema'); clearTimeout(aplicarVisual.t); aplicarVisual.t = setTimeout(() => h.classList.remove('trocando-tema'), 600); }
  h.dataset.tema = temaEfetivo(); h.classList.toggle('anim-reduzidas', E.config.animacoes === 'reduzidas');
  const b = document.getElementById('btnTema'); if (b) b.textContent = temaEfetivo() === 'escuro' ? '☀️' : '🌙';
  document.documentElement.style.setProperty('--letra', `${E.config.letra}px`);
}

// ---------- início do app ----------
async function iniciar() {
  carregar(); aplicarVisual(); aplicarRecursos(); setTimeout(() => prepararNomes().catch(() => {}), 1500);
  [LIVROS, PARALELOS, GLOSSARIO, INFO, VERSOS_DIA] = await Promise.all([json('data/livros.json'), json('data/paralelos.json'), json('data/glossario.json'), json('data/livros-info.json'), json('data/versos-do-dia.json')]);
  TAMANHOS = (await json('data/tamanhos.json')) || {};
  montarRotulos(); montarGlossario(); montarMapaParalelos();
  document.querySelectorAll('#abas button').forEach((b) => b.addEventListener('click', () => { if (b.dataset.aba === 'mais') { abrirPainel(desenharMais); return; } if (b.dataset.aba === 'inicio') { navLivro = null; navCap = null; } if (b.dataset.aba === 'marcas') navMarca = null; if (b.dataset.aba === 'historias') { if (aba === 'historias' && navHist) { navHist = null; histLeitura = false; render(); window.scrollTo(0, 0); return; } navHist = null; histLeitura = false; } irAba(b.dataset.aba); }));
  $('#btnLivro').addEventListener('click', () => { navLivro = aba === 'ler' ? E.pos.b : null; navCap = null; irAba('inicio'); });
  $('#btnBusca').addEventListener('click', () => irAba('busca'));
  $('#btnAjustes').addEventListener('click', () => irAba('ajustes'));
  // deslizar para o lado muda de capítulo
  let toque = null;
  $('#conteudo').addEventListener('touchstart', (e) => { if (aba === 'ler' && e.touches.length === 1) toque = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }; }, { passive: true });
  $('#conteudo').addEventListener('touchend', (e) => {
    if (!toque) return; const dx = e.changedTouches[0].clientX - toque.x, dy = e.changedTouches[0].clientY - toque.y, dt = Date.now() - toque.t; toque = null;
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2 && dt < 600) passo(dx < 0 ? 1 : -1);
  }, { passive: true });
  $('#btnTema').addEventListener('click', () => { E.config.tema = temaEfetivo() === 'escuro' ? 'claro' : 'escuro'; salvar(); aplicarVisual(true); if (aba === 'ajustes') render(); });
  escuroSistema.addEventListener('change', () => aplicarVisual(true));
  $('#btnVersao').addEventListener('click', () => { const i = PT.indexOf(E.config.versao); trocarVersaoMantendo(PT[(i + 1) % PT.length]); });
  $('#btnVoltar').addEventListener('click', voltar);
  $('#fundo').addEventListener('click', () => fecharPainel());
  window.addEventListener('popstate', () => {
    if (ignorarPop) { ignorarPop--; return; }
    if (tourAtivo) { fecharTour(); return; }
    if (!$('#painel').hidden) { fecharPainel(true); return; }
    if (selec) { limparSelecao(); history.pushState({ nav: pilha.length }, ''); return; }
    restaurarNav();
  });
  history.replaceState({ nav: 0 }, ''); irAba('inicio', { semPilha: true }); atualizarVoltar(); iniciarCronometro(); iniciarUso(); iniciarVoltarENotificacoes(); aplicarRespostasDecorar(); sincronizarDecorar(); aplicarSubir(E.config.barraSubir || 0);
  if (!E.config.notifPedida) { E.config.notifPedida = true; salvar(); setTimeout(() => agendarLembrete(false), 2500); }
  else if (E.config.lembrete.ativo) agendarLembrete(true);
  if (!E.config.tour.inicial) setTimeout(() => { if (!tourAtivo) comecarTourGeral(); }, 1400);
  setTimeout(mostrarLembrete, 1800);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(mostrarLembrete, 800); });
}
iniciar();
