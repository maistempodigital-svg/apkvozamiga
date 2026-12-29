// ---------- estado salvo no aparelho ----------
const CHAVE = 'biblia-estudo:v1';
const padrao = () => ({
  lidos: {}, dias: {}, favoritos: [], notas: {}, ligacoes: [], estudos: [],
  config: { versao: 'TB', tema: 'claro', letra: 19, estilo: 'secoes', espaco: 'amplo', fonte: 'classica', numeros: true, palavras: true, titulos: true,
    lembrete: { ativo: false, hora: '07:00' } },
  pos: { b: 43, c: 1 },
});
let E = padrao();
function carregar() {
  try { const bruto = localStorage.getItem(CHAVE); if (bruto) E = validarEstado(JSON.parse(bruto)) || padrao(); } catch { E = padrao(); }
}
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch { aviso('Não foi possível salvar no aparelho.'); } }
// referência de seleção: "livro.capítulo.versos" — versos = "16" | "16-18" | "16,18,20"
const RE_SEL = /^\d{1,2}\.\d{1,3}\.\d{1,3}(?:[-,]\d{1,3}){0,60}$/;
function validarEstado(o) {
  // Confere o formato antes de aceitar (usado também ao restaurar backup)
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const p = padrao();
  const obj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const chaveCap = /^\d{1,2}\.\d{1,3}$/;
  const r = { ...p };
  if (obj(o.lidos)) for (const [k, v] of Object.entries(o.lidos)) if (chaveCap.test(k) && typeof v === 'number') r.lidos[k] = v;
  if (obj(o.dias)) for (const [k, v] of Object.entries(o.dias)) if (/^\d{4}-\d{2}-\d{2}$/.test(k)) r.dias[k] = Number(v) || 1;
  if (Array.isArray(o.favoritos)) r.favoritos = o.favoritos.filter((f) => obj(f) && typeof f.r === 'string' && RE_SEL.test(f.r)).slice(0, 5000).map((f) => ({ r: f.r, d: Number(f.d) || Date.now() }));
  if (obj(o.salvos)) for (const [k, v] of Object.entries(o.salvos)) if (RE_SEL.test(k)) r.favoritos.push({ r: k, d: Number(v) || Date.now() }); // versões antigas
  if (obj(o.notas)) for (const [k, v] of Object.entries(o.notas)) if (RE_SEL.test(k) && typeof v === 'string') r.notas[k] = v.slice(0, 2000);
  if (Array.isArray(o.ligacoes)) r.ligacoes = o.ligacoes.filter((l) => obj(l) && RE_SEL.test(String(l.a)) && RE_SEL.test(String(l.b))).slice(0, 5000)
    .map((l) => ({ a: l.a, b: l.b, nota: String(l.nota || '').slice(0, 500), d: Number(l.d) || Date.now() }));
  if (Array.isArray(o.estudos)) r.estudos = o.estudos.filter(obj).slice(0, 500).map((s) => ({
    id: String(s.id || Date.now()).slice(0, 20), titulo: String(s.titulo || 'Estudo').slice(0, 120), texto: String(s.texto || '').slice(0, 20000),
    refs: Array.isArray(s.refs) ? s.refs.filter((x) => typeof x === 'string' && /^\d{1,2}\.\d{1,3}\.\d{1,3}(-\d{1,3})?$/.test(x)).slice(0, 300) : [], d: Number(s.d) || Date.now(),
  }));
  if (obj(o.config)) {
    const c = o.config, rc = r.config;
    if (VERSOES[c.versao] && !VERSOES[c.versao].original && !VERSOES[c.versao].nt) rc.versao = c.versao;
    if (['escuro', 'claro', 'auto'].includes(c.tema)) rc.tema = c.tema;
    if (Number(c.letra) >= 15 && Number(c.letra) <= 28) rc.letra = Number(c.letra);
    if (['secoes', 'paragrafos', 'linhas', 'corrido'].includes(c.estilo)) rc.estilo = c.estilo;
    if (['normal', 'amplo'].includes(c.espaco)) rc.espaco = c.espaco;
    if (['classica', 'moderna'].includes(c.fonte)) rc.fonte = c.fonte;
    for (const k of ['numeros', 'palavras', 'titulos']) if (typeof c[k] === 'boolean') rc[k] = c[k];
    if (obj(c.lembrete)) rc.lembrete = { ativo: !!c.lembrete.ativo, hora: /^\d{2}:\d{2}$/.test(c.lembrete.hora) ? c.lembrete.hora : '07:00' };
  }
  if (obj(o.pos) && Number(o.pos.b) >= 1 && Number(o.pos.b) <= 66) r.pos = { b: Number(o.pos.b), c: Math.max(1, Number(o.pos.c) || 1) };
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
function contem(k, b, c, v) { const x = lerSel(k); return x.b === b && x.c === c && x.vs.includes(v); }
function sobrepoe(k, b, c, vs) { const x = lerSel(k); return x.b === b && x.c === c && x.vs.some((v) => vs.includes(v)); }
async function textoSel(ver, b, c, vs) { const cap = await capitulo(ver, b, c); return cap ? vs.map((v) => ({ v, t: cap[v - 1] || '' })).filter((x) => x.t) : []; }

