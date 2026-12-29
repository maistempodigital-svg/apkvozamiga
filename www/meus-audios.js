// Músicas do próprio celular: a pessoa escolhe arquivos de áudio, o app guarda uma cópia
// no aparelho (IndexedDB, sem internet) e toca em sequência.

const BANCO = 'biblia-musicas', LOJA = 'arquivos';
const EXT_OK = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|weba|webm|3gp|amr)$/i;
const MAX_ARQ = 600 * 1024 * 1024;

function abrir() {
  return new Promise((ok, erro) => {
    const r = indexedDB.open(BANCO, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(LOJA, { keyPath: 'id' });
    r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
  });
}
async function loja(modo, fn) {
  const db = await abrir();
  return new Promise((ok, erro) => {
    const tx = db.transaction(LOJA, modo), s = tx.objectStore(LOJA);
    let res; Promise.resolve(fn(s)).then((x) => { res = x; });
    tx.oncomplete = () => { db.close(); ok(res); }; tx.onerror = tx.onabort = () => { db.close(); erro(tx.error); };
  });
}
const pedido = (r) => new Promise((ok, erro) => { r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });

export const ehAudio = (f) => f && (String(f.type).startsWith('audio/') || EXT_OK.test(f.name || '')) && f.size > 0 && f.size <= MAX_ARQ;
const limpaNome = (n) => String(n || 'Música').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) || 'Música';

export function criarMeusAudios() {
  let lista = [], fila = [], pos = 0, audio = null, url = null, repetir = true, aleatorio = false, volume = 0.8, abaixado = false;
  const ouvintes = new Set();
  const avisar = () => ouvintes.forEach((f) => { try { f(estado()); } catch { /* */ } });

  async function carregar() {
    const itens = await loja('readonly', (s) => pedido(s.getAll()));
    lista = (itens || []).map(({ id, nome, tamanho, criado }) => ({ id, nome, tamanho, criado })).sort((a, b) => a.criado - b.criado);
    return lista;
  }
  async function adicionar(arquivos) {
    const bons = [...arquivos].filter(ehAudio); let n = 0;
    try { await navigator.storage?.persist?.(); } catch { /* */ }
    for (const f of bons) {
      const item = { id: `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, nome: limpaNome(f.name), tamanho: f.size, criado: Date.now() + n, blob: f };
      await loja('readwrite', (s) => pedido(s.put(item))); n++;
    }
    await carregar(); avisar();
    return { ok: n, recusados: arquivos.length - n };
  }
  async function remover(id) {
    if (fila[pos] === id) parar();
    await loja('readwrite', (s) => pedido(s.delete(id)));
    fila = fila.filter((x) => x !== id); await carregar(); avisar();
  }
  async function renomear(id, nome) {
    await loja('readwrite', async (s) => { const x = await pedido(s.get(id)); if (x) { x.nome = limpaNome(nome); await pedido(s.put(x)); } });
    await carregar(); avisar();
  }

  function garantirAudio() {
    if (audio) return audio;
    audio = new Audio(); audio.preload = 'auto';
    audio.addEventListener('ended', () => proxima(true));
    audio.addEventListener('play', avisar); audio.addEventListener('pause', avisar);
    audio.addEventListener('error', () => { if (fila.length) proxima(true); });
    return audio;
  }
  async function tocarAtual() {
    const id = fila[pos]; if (!id) return parar();
    const x = await loja('readonly', (s) => pedido(s.get(id)));
    if (!x?.blob) { fila.splice(pos, 1); return fila.length ? tocarAtual() : parar(); }
    const a = garantirAudio();
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(x.blob); a.src = url; a.volume = abaixado ? volume * 0.25 : volume;
    try { await a.play(); } catch { /* precisa de toque */ }
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: x.nome, artist: 'Bíblia Estudo' });
        navigator.mediaSession.setActionHandler('nexttrack', () => proxima(false));
        navigator.mediaSession.setActionHandler('previoustrack', () => pular(-1));
      } catch { /* */ }
    }
    avisar();
  }
  function embaralhar() { for (let i = fila.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fila[i], fila[j]] = [fila[j], fila[i]]; } }
  function proxima(auto) {
    if (!fila.length) return;
    if (pos + 1 >= fila.length) { if (auto && !repetir) { parar(); return; } pos = 0; if (aleatorio) embaralhar(); } else pos++;
    tocarAtual();
  }
  function pular(passo) { if (!fila.length) return; if (passo > 0) return proxima(false); pos = (pos - 1 + fila.length) % fila.length; tocarAtual(); }
  async function tocar(ids, opc = {}) {
    await carregar();
    fila = ids.filter((id) => lista.some((x) => x.id === id)); if (!fila.length) return;
    if (aleatorio && !opc.comecar) embaralhar();
    pos = Math.max(0, opc.comecar ? fila.indexOf(opc.comecar) : 0);
    await tocarAtual();
  }
  function parar() {
    if (audio) { audio.pause(); audio.removeAttribute('src'); try { audio.load(); } catch { /* */ } }
    if (url) { URL.revokeObjectURL(url); url = null; }
    fila = []; pos = 0; avisar();
  }
  function estado() {
    const x = lista.find((y) => y.id === fila[pos]);
    return { tocando: !!x, pausado: !!x && !!audio?.paused, hino: x ? { id: x.id, nome: x.nome } : null, pos, total: fila.length, fila: [...fila] };
  }
  const aplicarVol = () => { if (audio) audio.volume = abaixado ? volume * 0.25 : volume; };
  return {
    carregar, adicionar, remover, renomear, tocar, parar, pular, estado,
    lista: () => lista,
    alternar: () => { if (!audio || !fila.length) return; if (audio.paused) audio.play().catch(() => {}); else audio.pause(); },
    pausar: () => { if (audio && !audio.paused) audio.pause(); },
    ouvir: (f) => { ouvintes.add(f); return () => ouvintes.delete(f); },
    definir(o) {
      if (typeof o.repetir === 'boolean') repetir = o.repetir;
      if (typeof o.aleatorio === 'boolean') aleatorio = o.aleatorio;
      if (Number.isFinite(o.volume)) { volume = Math.min(1, Math.max(0, o.volume)); aplicarVol(); }
      if (typeof o.abaixar === 'boolean') { abaixado = o.abaixar; aplicarVol(); }
    },
  };
}
