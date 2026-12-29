// Profissões: Mineração (picareta), Lenha (machado) e Pesca (vara). Onde nascem as coisas e o que a sala decide.
import { H, WATER, R_WORLD, NODES, NPCS, WAYS, SEALS, blocked, pathDist, pav, zoneAt, seaAt } from './terrain.js';
import { PORTAS } from './areas.js'; import { noKaze, KX, kpath } from './kaze.js';
const hyp = Math.hypot, S = Math.sin, K = Math.cos, r2 = v => Math.round(v * 100) / 100, own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
import { OF, golpes, ritmo, nMetal, ganha, conta, xpBase, chanceX, fisga, BATE, JAN, SEQT, SEQM } from './oficiolv.js'; export * from './oficiolv.js';
// ---------- onde nascem ----------
// Sorteio próprio, depois de tudo pronto: o resto do mapa continua igual.
const sorte = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const CEL = 12, B2 = 100000; // os de Kazemori começam em 100000
class Mapa {
  constructor(b, sem, cx, R, nP, nB) {
    this.b = b; this.L = []; this.g = new Map(); this.C = []; const r = sorte(sem), kz = b > 0, G = [...Object.values(NPCS), ...WAYS, ...SEALS, ...Object.values(PORTAS), ...NODES].filter(o => noKaze(o.x) === kz && (kz || o.x < 700)), gg = new Map(), ch = (x, z) => Math.floor((x - cx) / 6) * 4096 + Math.floor(z / 6); for (const o of G) { const k = ch(o.x, o.z); (gg.get(k) || gg.set(k, []).get(k)).push(o); }
    const ocupa = (x, z) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of gg.get(ch(x + i * 6, z + j * 6)) || []) if (hyp(o.x - x, o.z - z) < 3.4) return true; return false; };
    const bom = (x, z, d, mx) => { if ((kz ? kpath(x, z) : pathDist(x, z)) < 2.4 || this.perto(x, z, d) || blocked(x, z, 1.5) || ocupa(x, z)) return false; const h = H(x, z); return h > WATER + .35 && (kz || pav(x, z) < .1 && seaAt(x, z) < .05) && Math.abs(H(x + 1.2, z) - h) < mx && Math.abs(H(x, z + 1.2) - h) < mx; };
    const sort = q => { const a = r() * 6.283, d = Math.sqrt(r()) * q; return [cx + K(a) * d, S(a) * d]; }, poe = (k, x, z) => { const o = { i: b + this.L.length, k, x: r2(x), z: r2(z), a: r2(r() * 6.28), s: r2(.88 + r() * .34), r: r() < .08 ? 1 : 0 }; this.L.push(o); const c = this.ch(o.x, o.z); (this.g.get(c) || this.g.set(c, []).get(c)).push(o); };
    let n = 0; for (let t = 0; t < nP * 30 && n < nP; t++) { const [x, z] = sort(R); if (bom(x, z, 11, 1)) { poe('min', x, z); n++; } }
    n = 0; const SEM = ['dunas', 'cinzas', 'arena', 'neve', 'kyuk', 'kjig']; for (let t = 0; t < nB * 30 && n < nB; t++) { const [x, z] = sort(R - 12); if (SEM.includes(zoneAt(x, z)) || this.perto(x, z, 22, 'mad') || !bom(x, z, 5, .7)) continue; poe('mad', x, z); n++; for (let j = 0, m = 2 + (r() * 3 | 0); j < m; j++) { const a = r() * 6.283, d = 4.6 + r() * 3, u = x + K(a) * d, v = z + S(a) * d; if (bom(u, v, 4.2, .7)) poe('mad', u, v); } }
    // Cardumes: água funda com chão firme por perto
    n = 0; const mC = kz ? 70 : 46; for (let t = 0; t < 9000 && n < mC; t++) { const [x, z] = sort(R); if (H(x, z) > WATER - .55 || this.C.some(q => hyp(q[0] - x, q[1] - z) < (kz ? 40 : 16))) continue; for (let j = 0; j < 8; j++) { const a = j * .785, u = x + K(a) * 6, v = z + S(a) * 6, h = H(u, v); if (h > WATER + .1 && h < WATER + 2.5) { this.C.push([r2(x), r2(z)]); n++; break; } } }
  }
  ch(x, z) { return Math.floor(x / CEL) * 4096 + Math.floor(z / CEL); }
  volta(x, z, d, f) { const n = Math.ceil(d / CEL); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const o of this.g.get(this.ch(x + i * CEL, z + j * CEL)) || []) if (hyp(o.x - x, o.z - z) < d) f(o); }
  perto(x, z, d, k) { let q = false; this.volta(x, z, d, o => { if (!k || o.k === k) q = true; }); return q; }
}
let MA, MB; export const mapaOf = x => noKaze(x) ? MB ||= new Mapa(B2, 4711, KX, 950, 1000, 90) : x < 700 ? MA ||= new Mapa(0, 1312, 0, R_WORLD - 9, 430, 46) : null;
export const veio = i => Number.isInteger(i) && i >= 0 ? i >= B2 ? mapaOf(KX).L[i - B2] : mapaOf(0).L[i] : undefined;
// ---------- água ----------
export const agua = (x, z) => (x < 700 || noKaze(x)) && H(x, z) < WATER - .45;
export const cardume = (x, z, d) => { const M = mapaOf(x); let b = null, m = d; if (M) for (const q of M.C) { const e = hyp(q[0] - x, q[1] - z); if (e < m) { m = e; b = q; } } return b; };
// Onde a isca cai para quem está em (x, z) olhando para a: o cardume, se der para alcançar, ou a água mais perto da frente
export function lanca(x, z, a) { if (!(x < 700 || noKaze(x))) return null; const c = cardume(x, z, 9.5); if (c) return [c[0], c[1], 1]; if (H(x, z) > WATER + 3) return null; for (const d of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.14]) for (const r of [3.4, 4.8, 6.2]) { const u = x + S(a + d) * r, v = z + K(a + d) * r; if (agua(u, v)) return [r2(u), r2(v), 0]; } return null; }
// ---------- a sala decide ----------
export const RENASCE = 90;
export const OFICIO = {
  ofLivre(i) { return !((this.vq ||= new Map()).get(i) > this.t); },
  ofVq() { const L = []; for (const [i, t] of this.vq || []) if (t > this.t) L.push(i); else this.vq.delete(i); return L; },
  // {t:'of', k, i} começa numa pedra ou árvore · {t:'of', k:'pes', x, z} lança a isca · {t:'ofb'} é o toque na hora certa · {t:'ofx'} para
  ofAct(p, a) {
    if (a.t === 'ofx') return this.ofPara(p); if (a.t === 'ofb') return this.ofToque(p); if (!own(OF, a.k) || p.ride || p.down || p.gol > this.t || p.of) return; const l = p.v.of[a.k][0], F = { k: a.k, t0: this.t, perf: 0 };
    if (a.k === 'pes') { if (![a.x, a.z].every(Number.isFinite) || !this.near(p, a.x, a.z, 10.5) || !agua(a.x, a.z)) return; F.x = r2(a.x); F.z = r2(a.z); F.card = cardume(F.x, F.z, 5) ? 1 : 0; }
    else { const o = veio(a.i); if (!o || o.k !== a.k || !this.ofLivre(o.i) || !this.near(p, o.x, o.z, 4)) return; F.i = o.i; F.x = o.x; F.z = o.z; F.r = o.r; F.hp = F.mh = golpes(l, o.r, a.k); }
    p.a = Math.atan2(F.x - p.x, F.z - p.z); p.m = 0; p.of = F; this.emit('ofi', p.i, F.k, F.i ?? -1, F.x, F.z, nMetal(l), p.v.of[a.k][2]); if (F.k === 'pes') this.ofIsca(p, F); else this.ofGolpe(p, F);
  },
  ofPara(p) { if (p.of) { p.of = null; this.emit('ofx', p.i); } },
  ofGolpe(p, F) { const d = ritmo(p.v.of[F.k][0]); F.d = d; F.bt = this.t + d * BATE; F.fim = this.t + d; F.ok = F.err = 0; this.emit('ofs', p.i, r2(d)); },
  ofIsca(p, F) { F.fs = 0; F.q = null; F.perf = 0; F.bt = this.t + .7 + (2 + Math.random() * 3.6) * (F.card ? .6 : 1) * (1 - .003 * p.v.of.pes[0]); this.emit('ofv', p.i, F.x, F.z); },
  ofMorde(p, F) { F.fs = 1; F.bi = this.t; F.bt = this.t + 1.15; this.emit('off', p.i, 1.15, F.pu, F.q[3]); },
  ofToque(p) {
    const F = p.of, T = this.t; if (!F) return;
    if (F.k === 'pes') { if (F.fs !== 1) { if (F.fs === 0 && !F.err) { F.err = 1; F.bt += .8; } return; } const c = T - F.bi < .5 ? 1 : 0; F.perf += c; F.pu--; if (F.pu > 0) { F.fs = 2; F.bt = T + .45 + Math.random() * .55; this.emit('ofp', p.i, c, F.pu); return; } this.emit('ofp', p.i, c, 0); this.ofPronto(p, F); F.fs = 3; F.bt = T + 1.1; return; }
    if (F.ok || F.err || T > F.bt) return; if (F.bt - T <= JAN) { F.ok = 1; this.tell(p, 'ofok'); } else F.err = 1;
  },
  ofTick(p) {
    const F = p.of, T = this.t; if (!F) return; if (p.m || p.down || p.ride || p.hurt > F.t0 || !this.near(p, F.x, F.z, F.k === 'pes' ? 11.5 : 4.6)) return this.ofPara(p);
    if (F.k === 'pes') { if (T < F.bt) return; if (F.fs === 0) { F.err = 0; F.q = fisga(p.v.of.pes[0], F.card); F.pu = F.q[3]; this.ofMorde(p, F); } else if (F.fs === 1) { this.emit('ofw', p.i); F.fs = 3; F.bt = T + .9; } else if (F.fs === 2) this.ofMorde(p, F); else this.ofIsca(p, F); return; }
    if (F.bt && T >= F.bt) { F.bt = 0; if (!this.ofLivre(F.i)) return this.ofPara(p); F.hp -= F.ok ? 2 : 1; F.perf += F.ok; this.emit('ofg', p.i, F.k, F.i, F.ok, Math.max(0, r2(F.hp / F.mh))); if (F.hp <= 0) { this.vq.set(F.i, T + RENASCE); this.at(RENASCE, () => this.emit('ofq', F.i, 1)); this.emit('ofq', F.i, 0, r2(p.x), r2(p.z)); this.ofPronto(p, F); F.acaba = 1; } }
    if (T >= F.fim) { if (F.acaba) this.ofPara(p); else this.ofGolpe(p, F); }
  },
  ofPronto(p, F) {
    const o = p.v.of[F.k], l = o[0], T = this.t, q = p.ofS, seq = p.ofS = q && q.k === F.k && T - q.t < SEQT + (F.k === 'pes' ? 20 : 0) ? { k: F.k, n: Math.min(SEQM, q.n + 1), t: T } : { k: F.k, n: 0, t: T }, ex = F.r || Math.random() < chanceX(l) ? 1 : 0, mat = F.k === 'pes' ? F.q[0] : OF[F.k].mat, n = F.k === 'pes' ? 1 + ex : 1 + (Math.random() < .5 ? 1 : 0) + nMetal(l) + (ex ? 2 : 0) + (F.r ? 3 : 0);
    const x = conta(xpBase(l), { perf: F.perf, seq: seq.n, extra: ex, mul: F.k === 'pes' ? F.q[4] * (F.card ? 1.25 : 1) : (F.r ? 3 : 1) * (F.k === 'mad' ? 1.15 : 1) }), g = ganha(o, x); o[3]++; if (ex) o[4]++;
    this.scatter(p, F.k === 'pes' ? p.x : F.x, F.k === 'pes' ? p.z : F.z, { m: [[mat, n]] }, .1); if (F.k === 'pes') this.emit('ofz', p.i, mat, F.x, F.z); this.tell(p, 'ofxp', F.k, x, ex, F.perf, seq.n, g.pr ? 3 : g.mt ? 2 : g.nv ? 1 : 0, F.r || 0); this.xp(p, F.r ? 12 : 4); this.dirty.add(p.i);
  },
};
