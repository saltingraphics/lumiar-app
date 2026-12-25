// Conta do jogador. Sem servidor de contas (ou sem querer entrar), o jogo continua salvando só neste aparelho.
import { clean } from './data.js';
import { heroes, saveHero, dropHero, useStore, setRev } from './net.js';
export const WEB = location.hostname.endsWith('.github.io'); // página pública: só arquivos, sem servidor de contas
export let conta = null, online = false, velho = false; const Q = new Map(); let busy = false, onConf = () => { };
async function api(m, p, b, keep) { let r; try { r = await fetch('/api/' + p, { method: m, credentials: 'same-origin', keepalive: !!keep, headers: b ? { 'content-type': 'application/json' } : {}, body: b ? JSON.stringify(b) : undefined }); } catch { throw Object.assign(Error('Sem conexão com o servidor.'), { s: 0 }); } const o = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(o.erro || 'Algo deu errado.'), { s: r.status, o }); return o; }
// Junta o que está no servidor com o que ainda não tinha subido deste aparelho
function enter(o) { conta = o.conta; velho = velho || !!o.velho; online = true; if (!conta) { useStore(''); return null; } useStore(conta.id); const L = new Map(heroes().map(h => [h.id, h])); for (const h of o.herois) { const l = L.get(h.id), p = clean(h.p); if (!p) continue; if (l && l.d && l.rev === h.rev) Q.set(h.id, l.p); else saveHero(h.id, p, h.rev, 0); L.delete(h.id); } for (const h of L.values()) if (h.rev) dropHero(h.id); else Q.set(h.id, h.p); flush(); return conta; }
export const init = async f => { onConf = f; if (WEB) return; try { enter(await api('GET', 'eu')); } catch (e) { online = e.s > 0 && e.s !== 404; } };
export const criar = async (email, senha, apelido) => { const o = await api('POST', 'conta', { email, senha, apelido }); enter(o); return o.codigo; };
export const entrar = async (email, senha) => enter(await api('POST', 'entrar', { email, senha }));
export const recuperar = async (email, codigo, senha) => { const o = await api('POST', 'recuperar', { email, codigo, senha }); enter(o); return o.codigo; };
export const trocar = (atual, nova) => api('POST', 'senha', { atual, nova });
export const sair = async () => { await flush(); await api('POST', 'sair', {}); if (!Q.size) wipe(); conta = null; useStore(''); Q.clear(); };
export const apagar = async senha => { await api('DELETE', 'conta', { senha }); wipe(); conta = null; Q.clear(); useStore(''); };
const wipe = () => { for (const h of heroes()) dropHero(h.id); };
// ---------- heróis ----------
export function salvar(id, p) { saveHero(id, p, undefined, 1); if (conta) Q.set(id, p); }
export async function flush(keep) {
  if (!conta || (busy && !keep)) return; busy = true; try { for (const [id, p] of [...Q]) { const h = heroes().find(h => h.id === id); if (!h) { Q.delete(id); continue; } try { const r = await api('PUT', 'heroi', { id, p, rev: h.rev || 0 }, keep); if (Q.get(id) === p) Q.delete(id); setRev(id, r.rev); } catch (e) { if (e.s === 409) { Q.delete(id); const q = e.o.p && clean(e.o.p); if (q) saveHero(id, q, e.o.rev, 0); onConf(id, e.message); } else if (e.s === 401) { conta = null; Q.clear(); useStore(''); onConf(id, 'Sua sessão terminou. Entre de novo.'); return; } else if (e.s === 400 || e.s === 413) Q.delete(id); else return; } } } finally { busy = false; }
}
export async function remover(id) { Q.delete(id); if (conta) await api('DELETE', 'heroi', { id }); dropHero(id); }
export const avulsos = () => conta ? heroes('') : []; // heróis salvos antes de ter conta
export async function trazer() { for (const h of avulsos()) { if (heroes().length >= 6) break; saveHero(h.id, h.p, 0, 1); Q.set(h.id, h.p); dropHero(h.id, ''); } await flush(); }
setInterval(() => Q.size && flush(), 20000);
