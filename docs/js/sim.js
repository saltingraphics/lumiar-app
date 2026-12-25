// Regras do jogo. Quem abre a sala roda isto; os outros só mandam intenções.
import { CLS, MOBS, CAMPS, MATS, OUTFITS, MOUNTS, QUESTS, CHAL, ACH, TREE, CAP, need, calc, clean, mkItem, upCost, sellV, treePts, craftCost, rollCost, sockCost, rollStats, CRAFT, ESS, SLOTS, LOOKN } from './data.js';
import { RUNES, LINK, mods, skillOf, runeCost, rndRune, NEU } from './runas.js';
import { Eventos } from './eventos.js';
import { POI, SEALS, RINGS, NODES, NPCS, WAYS, SAFE, zoneAt, solve } from './terrain.js';
const hyp = Math.hypot, r2 = v => Math.round(v * 100) / 100, own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), fin = Number.isFinite;
const S = Math.sin, K = Math.cos, adiff = (a, b) => { let d = (a - b) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return Math.abs(d); };
export const SPD = 5.6, HOME = { x: 0, z: 160 }, TELE = 5; const N0 = NEU();
export class Sim {
  constructor() { this.t = 0; this.day = .36; this.pl = {}; this.mb = new Map(); this.pr = []; this.q = []; this.ar = []; this.ev = []; this.uid = 1; this.nodes = NODES.map(() => 0); this.tr = null; this.dp = new Map(); this.trades = []; this.dirty = new Set(); CAMPS.forEach((c, i) => { for (let n = 0; n < c.n; n++) this.spawn(c, i); }); this.E = new Eventos(this); }
  at(d, f) { this.q.push({ t: this.t + d, f }); }
  emit(e, ...a) { this.ev.push([e, ...a]); }
  tell(p, e, ...a) { this.ev.push(['@' + p.i, e, ...a]); }
  // ---------- jogadores ----------
  join(id, prof) {
    const v = clean(prof); if (!v) return null; const n = Object.keys(this.pl).length, p = this.pl[id] = { i: id, v, x: HOME.x + (n % 2 ? 1.4 : -1.4) * (n + 1) / 2, z: HOME.z, a: Math.PI, m: 0, ride: false, c: calc(v), M: mods(v), en: 0, cd: [0, 0, 0, 0, 0], ca: 0, combo: 0, sh: 0, shT: 0, inv: 0, down: 0, rev: 0, last: this.t, hurt: -9, budget: 4, dashT: 0, potT: 0, chal: null };
    p.M = mods(v, p.c); p.hp = p.c.hp; p.mp = p.c.mp; const w = v.ways.at(-1); if (w && v.qi > 2) { const W = WAYS[w]; p.x = W.x + 1.6; p.z = W.z + 1.6; solve(p, .4); } this.dirty.add(id); this.emit('join', id, v.name); return p;
  }
  leave(id) { if (this.pl[id]) { this.cancelTrade(id); this.emit('left', id, this.pl[id].v.name); for (const [i, d] of this.dp) if (d.o === id) this.dp.delete(i); delete this.pl[id]; } }
  recalc(p) { p.c = calc(p.v); p.M = mods(p.v, p.c); p.hp = Math.min(p.hp, p.c.hp); p.mp = Math.min(p.mp, p.c.mp); this.dirty.add(p.i); }
  near(p, x, z, r) { return hyp(p.x - x, p.z - z) < r; }
  act(id, a) {
    const p = this.pl[id]; if (!p || !a || typeof a !== 'object') return; const v = p.v, k = a.t;
    if (k === 'mv') {
      if (![a.x, a.z, a.a].every(fin) || p.down) return; const d = hyp(a.x - p.x, a.z - p.z); if (d > p.budget) { this.tell(p, 'tp', r2(p.x), r2(p.z)); return; }
      p.budget -= d; const q = solve({ x: a.x, z: a.z }, .3); p.x = q.x; p.z = q.z; p.a = a.a; p.m = a.m ? 1 : 0; return;
    }
    if (k === 'say') { const m = String(a.m ?? '').replace(/[<>&"'`]/g, '').trim().slice(0, 120); if (m) this.emit('say', p.i, v.name, m); return; }
    if (k === 'home') { if (p.down) return this.respawn(p); if (this.t - p.hurt > 5) { const h = this.homeOf(p); this.warp(p, h.x, h.z); } return; }
    if (k === 'go') { const w = WAYS[a.w]; if (w && Number.isInteger(a.w) && v.ways.includes(a.w) && !p.down) { if (this.t - p.hurt > TELE) this.warp(p, w.x + 1.6, w.z + 1.6); else this.tell(p, 'msg', 'Espere a luta esfriar para viajar.'); } return; }
    if (k === 'emo') { if (!p.down) this.emit('emo', p.i, a.e === 1 ? 1 : 0); return; }
    if (p.down) return;
    if (k === 'atk' || k === 'sk' || k === 'dash') { if (p.ride) { p.ride = false; this.emit('ride', p.i, 0); } if (fin(a.a)) p.a = a.a; return k === 'atk' ? this.attack(p, a) : k === 'dash' ? this.dash(p) : this.skill(p, a); }
    if (k === 'pot') { if (v.pot > 0 && this.t > p.potT && p.hp < p.c.hp) { v.pot--; p.potT = this.t + 5; this.heal(p, p.c.hp * .4); p.mp = Math.min(p.c.mp, p.mp + p.c.mp * .3); this.emit('fx', 'pot', r2(p.x), r2(p.z)); this.dirty.add(p.i); } return; }
    if (k === 'ride') { if (p.ride) p.ride = false; else if (v.mount && this.t - p.hurt > 3) p.ride = true; else return; this.emit('ride', p.i, p.ride ? 1 : 0); return; }
    if (k === 'use') return this.use(p, a); if (k === 'talk') return this.talk(p, a.npc); if (k === 'evu') return this.E.use(p, a.e); if (k === 'esc') return this.E.answer(p, a.e, a.o);
    this.menu(p, a);
  }
  homeOf(p) { let b = HOME, bd = hyp(p.x - HOME.x, p.z - HOME.z); for (const i of p.v.ways) { const w = WAYS[i], d = hyp(p.x - w.x, p.z - w.z); if (d < bd) { bd = d; b = { x: w.x + 1.6, z: w.z + 1.6 }; } } return b; }
  warp(p, x, z) { p.x = x; p.z = z; p.budget = 6; this.tell(p, 'tp', x, z); this.emit('fx', 'warp', r2(x), r2(z)); }
  respawn(p) { p.down = 0; p.hp = p.c.hp; p.mp = p.c.mp; p.inv = this.t + 2; const h = this.homeOf(p); this.warp(p, h.x, h.z); this.emit('up', p.i); }
  dash(p) { if (this.t < p.dashT) return; p.dashT = this.t + (p.c.k_dash ? .8 : 1.25); p.inv = Math.max(p.inv, this.t + .36); p.budget += 6; this.emit('dash', p.i, r2(p.a)); }
  heal(p, n) { n = Math.round(Math.min(n, p.c.hp - p.hp)); if (n > 0) { p.hp += n; if (n > 3) this.emit('heal', p.i, n); } }
  // ---------- ataques ----------
  attack(p, a, rep) {
    const c = p.v.cls, M = p.M[5], T = CLS[c].atkT / (1 + p.c.vatk / 100) * M.cd; if (!rep) { if (this.t < p.ca) return; p.ca = this.t + T - .04; p.combo = this.t - (p.lastA || 0) < 1.1 ? (p.combo + 1) % 3 : 0; p.lastA = this.t; if (M.sangue && p.hp > p.c.hp * .1) p.hp -= Math.max(1, p.c.hp * .008); if (M.eco) this.at(.17, () => this.attack(p, a, .45)); }
    const cb = p.combo, k = rep || 1; if (!rep) this.emit('atk', p.i, r2(p.a), cb); else this.emit('eco', p.i, r2(p.a), cb);
    if (M.pj && !M.nat) this.at(.1, () => this.shoot(p, 'onda', p.a, { sp: 19, l: .42, m: .62 * k, r: .75, el: 'luz' }, M)); if (M.trail && cb === 2) this.at(.2, () => this.mark(p, p.x + S(p.a) * 2.4, p.z + K(p.a) * 2.4, M, 'fis', 1.5));
    if (c === 'espada') { const hit = () => this.cone(p, (cb === 2 ? 3.3 : 2.8) * M.ar, cb === 2 ? 1.9 : 1.15, [1, 1.1, 1.7][cb] * M.dm * k, M.el || 'fis', { kb: (cb === 2 ? 1.4 : .4) * M.kb, M }); this.at(cb === 2 ? .19 : .1, hit); if (cb === 2 && p.c.k_combo) this.at(.32, hit); }
    else if (c === 'arco') { this.at(.1, () => { this.shoot(p, 'fl', p.a, { sp: 24, l: .75, m: (cb === 2 ? 1.35 : .95) * k, r: .35 }, M); if (p.c.k_ghost && Math.random() < .25) this.shoot(p, 'fl', p.a + .1, { sp: 24, l: .75, m: .7 * k, r: .35 }, M); }); }
    else this.at(.14, () => this.shoot(p, 'orb', p.a, { sp: 15, l: 1, m: (cb === 2 ? 1.4 : 1) * k, r: .45, el: ['fogo', 'gelo', 'raio'][cb], home: 1, splash: 1.1 }, M));
  }
  skill(p, a) {
    const i = a.i | 0; if (i < 0 || i > 4 || this.t < p.cd[i] || this.t < p.ca - .25) return; const M = p.M[i], Q = skillOf(p.v, i, M), bl = Q.blood ? p.c.hp * .07 : 0; if (i === 4 ? p.en < 100 : bl ? p.hp <= bl + 1 : p.mp < Q.mp) return;
    let x = fin(a.x) ? a.x : p.x, z = fin(a.z) ? a.z : p.z; const R = i === 4 ? 12 : 13, d = hyp(x - p.x, z - p.z); if (d > R) { x = p.x + (x - p.x) / d * R; z = p.z + (z - p.z) / d * R; }
    if (i === 4) p.en = 0; else if (bl) p.hp -= bl; else p.mp -= Q.mp; p.cd[i] = this.t + Q.cd * (1 - p.c.cd / 100); p.ca = this.t + .38; this.cast(p, i, x, z, 1); if (M.eco) this.at(i === 4 ? 1.3 : .5, () => { if (!p.down) this.cast(p, i, x, z, i === 4 ? .35 : .5); });
  }
  cast(p, i, x, z, k) {
    const M = p.M[i], c = p.v.cls, Q = skillOf(p.v, i, M), el = Q.el, A = (r, m, e, o, X = x, Z = z) => this.area(p, X, Z, r * M.ar, m * M.dm * k, el, { ...o, kb: (o && o.kb || 0) * M.kb, M }), sh = (kd, an, o) => this.shoot(p, kd, an, { el, ...o, m: o.m * k }, M);
    this.emit(k < 1 ? 'sk2' : 'sk', p.i, i, r2(p.x), r2(p.z), r2(p.a), r2(x), r2(z), M.pow, r2(M.ar), M.el);
    if (M.pj && !M.nat) this.at(.12, () => sh(c === 'arco' ? 'fl' : c === 'mago' ? 'orb' : 'onda', p.a, { sp: 19, l: .55, m: .9, r: .6 })); if (M.trail) this.at(.45, () => this.mark(p, M.nat || !M.pow && c === 'espada' && i !== 3 ? p.x + S(p.a) * 3 : x, M.nat || !M.pow && c === 'espada' && i !== 3 ? p.z + K(p.a) * 3 : z, M, el, 2.6));
    if (M.pow) {
      if (M.pow === 'pLanca') this.at(.1, () => sh('lanca', p.a, { sp: 26, l: .7, m: 2.3, r: .55, pc: 1, kb: .6 }));
      if (M.pow === 'pOrbe') this.at(.1, () => sh('orbe', p.a, { sp: 4.6, l: 3.2, m: .55, r: .6, zap: 4.6 * M.ar, dt: .34, gh: 1 }));
      if (M.pow === 'pTornado') this.at(.12, () => sh('tornado', p.a, { sp: 5.6, l: 2.6, m: .5, r: 2.1 * M.ar, zap: 0, dt: .25, gh: 1, pull: 1 }));
      if (M.pow === 'pLaminas') { this.ar.push({ o: p.i, fo: 1, x: p.x, z: p.z, r: 2.6 * M.ar, e: this.t + 6, n: this.t + .3, dt: .36, m: .62 * M.dm * k, el, opt: { kb: .2, M } }); this.emit('area', 'laminas', r2(p.x), r2(p.z), r2(2.6 * M.ar), 6, p.i, el); }
      if (M.pow === 'pTotem') { this.ar.push({ o: p.i, tot: 1, x, z, r: 11, e: this.t + 8, n: this.t + .5, dt: .75, m: 1.05 * k, el, M }); this.emit('area', 'totem', r2(x), r2(z), 1, 8, p.i, el); }
      if (M.pow === 'pPasso') { A(3, 1.7, el, { stun: .5, kb: 1 }, p.x, p.z); this.emit('chain', [[r2(p.x), r2(p.z)], [r2(x), r2(z)]]); if (k === 1) { const q = solve({ x, z }, .4); p.inv = Math.max(p.inv, this.t + .4); this.warp(p, r2(q.x), r2(q.z)); } this.at(.08, () => { A(3.4, 2.1, el, { stun: .6, kb: 1 }); this.emit('fx', 'over', r2(x), r2(z)); }); } return;
    }
    if (c === 'espada') {
      if (i === 0) { if (k === 1) { p.budget += 9; p.inv = Math.max(p.inv, this.t + .3); } const sx = p.x, sz = p.z, s = S(p.a), q = K(p.a), H = new Set(); for (let n = 1; n <= 4; n++) this.at(n * .055, () => A(1.7, 2.1, el, { kb: .6, once: H }, sx + s * n * 1.7, sz + q * n * 1.7)); }
      if (i === 1) for (let n = 0; n < 4; n++) this.at(.12 + n * .2, () => A(3.4, .95, el, { kb: p.c.k_spin ? -1.6 : .2 }, p.x, p.z));
      if (i === 2) { for (const q of Object.values(this.pl)) if (!q.down && this.near(q, p.x, p.z, 9 * M.ar)) { q.sh = Math.max(q.sh, Math.round((p.c.hp * .28 + p.c.def * 2) * (p.c.k_shield ? 1.6 : 1) * M.dm * k)); q.shT = this.t + (p.c.k_shield ? 11 : 7); } if (M.n) A(3.4, .8, el, { kb: 1 }, p.x, p.z); }
      if (i === 3) { if (k === 1) { p.budget += 14; p.inv = Math.max(p.inv, this.t + .62); } this.at(.55, () => A(3.6, 2.6, el, { stun: 1.6, kb: .5 })); }
      if (i === 4) { this.at(.75, () => A(7, 7.5, el, { stun: 2, kb: 2 })); this.at(1.15, () => A(8, 2, el)); }
    } else if (c === 'arco') {
      if (i === 0) this.at(.08, () => { for (let n = -2; n < 3; n++) sh('fl', p.a + n * .15, { sp: 24, l: .62, m: 1.15, r: .4, kb: .6 }); });
      if (i === 1) this.at(.12, () => sh('vend', p.a, { sp: 27, l: .75, m: 2.5, r: .95, pierce: 1, kb: 1 }));
      if (i === 2) { const T = p.c.k_trap ? 10 : 5; this.ar.push({ o: p.i, x, z, r: 2.7 * M.ar, e: this.t + T, n: this.t + .3, dt: .5, m: .5 * M.dm * k, el, opt: { slow: 1.2, root: 1, M } }); this.emit('area', 'trap', r2(x), r2(z), r2(2.7 * M.ar), T, p.i, el); }
      if (i === 3) for (let n = 0; n < 8; n++) this.at(.35 + n * .2, () => A(3.7, .62, el, { slow: .5 }));
      if (i === 4) this.at(.3, () => sh('fenix', p.a, { sp: 15, l: 1.5, m: 6.5, r: 2.9, pierce: 1, kb: 2.5 }));
    } else {
      if (i === 0) this.at(.12, () => sh('bola', p.a, { sp: 16, l: Math.max(.2, Math.min(.85, hyp(x - p.x, z - p.z) / 16)), m: 2.3, r: .6, splash: p.c.k_fire ? 3.9 : 2.8, boom: 1, burn: el === 'fogo' }));
      if (i === 1) { this.at(.12, () => A(4.8, 1.8, el, { slow: 4, stun: .7 }, p.x, p.z)); if (p.c.k_ice) { p.sh = Math.round(p.c.hp * .25); p.shT = this.t + 7; } }
      if (i === 2) this.at(.1, () => { let cx = p.x, cz = p.z, tx = x, tz = z; const H = new Set(), pts = [[r2(cx), r2(cz)]]; for (let n = 0; n < (p.c.k_chain ? 10 : 6) + M.chain * 2; n++) { let b = null, bd = n ? 7 * M.ar : 5; for (const m of this.mb.values()) if (!H.has(m)) { const d = hyp(m.x - tx, m.z - tz) - m.d.r; if (d < bd && (n || hyp(m.x - cx, m.z - cz) < 14)) { bd = d; b = m; } } if (!b) break; H.add(b); pts.push([r2(b.x), r2(b.z)]); tx = b.x; tz = b.z; this.hit(p, b, 2 * Math.pow(.92, n) * M.dm * k, el, { stun: .35, M }); } if (pts.length < 2) pts.push([r2(x), r2(z)]); this.emit('chain', pts); });
      if (i === 3) { this.emit('area', 'hole', r2(x), r2(z), r2(5.5 * M.ar), 2.6); for (let n = 0; n < 12; n++) this.at(.2 + n * .2, () => { this.pull(x, z, 6.5 * M.ar, .85); if (n % 2) A(5.5, .42, el, { slow: .4 }); }); }
      if (i === 4) { this.at(1, () => A(7.5, 8, el, { stun: 1.2, kb: 2.5, burn: el === 'fogo' })); this.ar.push({ o: p.i, x, z, r: 6 * M.ar, e: this.t + 5, n: this.t + 1.4, dt: .6, m: .5 * M.dm * k, el, opt: { burn: el === 'fogo', M } }); this.at(1, () => this.emit('area', 'lava', r2(x), r2(z), r2(6 * M.ar), 4, p.i, el)); }
    }
  }
  pull(x, z, R, f) { for (const m of this.mb.values()) if (!m.d.boss && !m.d.elite && !m.d.still) { const dx = x - m.x, dz = z - m.z, d = hyp(dx, dz); if (d < R && d > .5) { m.x += dx / d * Math.min(d, f); m.z += dz / d * Math.min(d, f); solve(m, m.d.r * .7); } } }
  // Runa Rastro: chão que continua ferindo
  mark(p, x, z, M, el, r) { r *= M.ar; this.ar.push({ o: p.i, x, z, r, e: this.t + 3, n: this.t + .2, dt: .5, m: .3 * M.dm, el, opt: { burn: el === 'fogo', x: 1 } }); this.emit('area', 'marca', r2(x), r2(z), r2(r), 3, p.i, el); }
  cone(p, r, w, m, el, o) { let n = 0; for (const b of [...this.mb.values()]) { const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz); if (d < r + b.d.r && (d < b.d.r + .7 || adiff(Math.atan2(dx, dz), p.a) < w)) { this.hit(p, b, m, el, o); n++; } } return n; }
  area(p, x, z, r, m, el, o = {}) { for (const b of [...this.mb.values()]) if (hyp(b.x - x, b.z - z) < r + b.d.r * .8) { if (o.once) { if (o.once.has(b)) continue; o.once.add(b); } this.hit(p, b, m, el, { ...o, fx: x, fz: z }); } }
  // Projéteis: as runas viajam junto e decidem o que acontece no acerto e no fim do caminho
  shoot(p, k, a, o, M = p.M[5]) { const n = 1 + M.multi * 2, sp = k === 'fenix' || k === 'tornado' || k === 'orbe' ? .5 : .16; for (let j = 0; j < n; j++) this.proj(p, k, p.x + S(a) * .6, p.z + K(a) * .6, a + (j - (n - 1) / 2) * sp, { ...o, m: o.m * M.dm * (n > 1 ? k === 'fenix' ? .5 : .68 : 1), el: M.el || o.el || 'fis', kb: (o.kb || .3) * M.kb, r: o.gh ? o.r : o.r * Math.sqrt(M.ar), splash: o.splash ? o.splash * M.ar : 0, sc: r2(o.boom || o.gh ? M.ar : Math.sqrt(M.ar)), pc: (o.pc || 0) + M.perf, fk: M.fork, ch: M.chain, rt: M.ret, home: o.home || (M.home && !o.gh ? 1 : 0), M }); }
  proj(p, k, x, z, a, o) { if (this.pr.length > 260) return; const i = this.uid++, q = { H: new Set(), ...o, i, k, o: p.i, x, z, a, L: o.l, ea: undefined, nt: 0 }; this.pr.push(q); this.emit('pr', i, k, r2(x), r2(z), r2(a), o.sp, r2(o.l), o.el || '', o.sc || 1); return q; }
  split(p, q, m) { q.l = -1; q.done = 1; for (const s of [-1, 1]) { const H = new Set(q.H); this.proj(p, q.k, q.x, q.z, q.a + s * .55, { ...q, H, l: q.gh ? 1.4 : Math.max(.42, q.L * .75), fk: q.fk - 1, m: q.m * .72, back: 0, done: 0 }); } }
  back(q, m) { q.back = 1; q.rt = 0; q.l = 2.2; q.home = 0; q.m *= .8; q.H = new Set(m ? [m] : []); if (q.gh) { q.sp *= 1.7; } else q.sp = Math.max(q.sp, 18); this.emit('pb', q.i, r2(q.x), r2(q.z), q.o, q.sp); }
  landed(p, q, m) { // depois de acertar: atravessa, divide, salta, volta ou some
    if (q.back || q.pierce) return false; if (q.pc > 0) { q.pc--; return false; } if (q.fk > 0) { this.split(p, q, m); return true; }
    if (q.ch > 0) { let b = null, bd = 8.5; for (const n of this.mb.values()) if (!q.H.has(n)) { const d = hyp(n.x - q.x, n.z - q.z) - n.d.r; if (d < bd) { bd = d; b = n; } } if (b) { q.ch--; q.a = Math.atan2(b.x - q.x, b.z - q.z); q.l = Math.max(q.l, .55); this.emit('pa', q.i, r2(q.x), r2(q.z), r2(q.a), r2(q.l)); return true; } }
    if (q.rt) { this.back(q, m); return true; } q.l = -1; q.done = 1; return true;
  }
  hit(p, m, mult, el = 'fis', o = {}) {
    if (!this.mb.has(m.i) || !this.pl[p.i]) return; const c = p.c, crit = Math.random() * 100 < c.crit; let d = c.atk * mult * (.92 + Math.random() * .16) * (crit ? 1 + c.critd / 100 : 1) * (1 - (m.d.df || 0) * .8) * (m.d.boss || m.d.elite || m.big ? 1 + c.boss / 100 : 1) * (1 + (c['e' + el] || 0) / 100) * (o.pj ? 1 + c.proj / 100 : 1), re = ''; const gap = m.lv - p.v.lv; if (gap > 2 && !m.d.boss) d *= Math.max(.35, 1 - .1 * (gap - 2)); if (el === 'raio' && this.E.wx) d *= 1.2;
    if (el === m.d.w) d *= 1.3;
    if (el === 'fogo' && m.slowT > this.t && m.ice) { re = 'Derreter'; d *= 1.7; m.slowT = 0; m.ice = 0; } else if (el === 'gelo' && m.burnT > this.t) { re = 'Choque térmico'; d *= 1.6; m.burnT = 0; } else if (el === 'raio' && m.burnT > this.t) { re = 'Sobrecarga'; m.burnT = 0; this.emit('fx', 'over', r2(m.x), r2(m.z)); const x = m.x, z = m.z; this.at(.05, () => this.area(p, x, z, 3, .9, 'fis', { kb: 1 })); } else if (el === 'raio' && m.ice && m.slowT > this.t) { re = 'Supercondução'; d *= 1.35; o = { ...o, stun: 1 }; m.ice = 0; } else if (el === 'vento' && m.burnT > this.t) { re = 'Propagar'; for (const b of this.mb.values()) if (hyp(b.x - m.x, b.z - m.z) < 4) { b.burnT = this.t + 4; b.burnBy = p.i; } }
    if (re) this.stat(p, 'rea'); if (el === 'gelo') { m.slowT = Math.max(m.slowT, this.t + 2.5); m.ice = 1; } if (o.slow) m.slowT = Math.max(m.slowT, this.t + o.slow); if (o.burn || (el === 'fogo' && Math.random() < .5)) { m.burnT = this.t + 4; m.burnBy = p.i; } if (o.stun) { m.stunT = this.t + o.stun * (m.d.boss ? .25 : m.d.elite || m.big ? .4 : 1); if (!m.d.boss && !m.d.elite && m.st >= 2) { m.st = 1; m.tt = this.t; } }
    if (o.kb && !m.d.boss && !m.d.elite && !m.d.still && !m.big) { const X = o.fx ?? p.x, Z = o.fz ?? p.z, dx = m.x - X, dz = m.z - Z, l = hyp(dx, dz) || 1, k = o.kb / (m.d.r > .7 ? 2 : 1); m.x += dx / l * k; m.z += dz / l * k; solve(m, m.d.r * .7); }
    if (m.ev && m.ev.k === 'disputa' && m.d.calm) d *= .3; d = Math.max(1, Math.round(d)); m.hp -= d; m.pd = (m.pd || 0) + d; m.by.add(p.i); if (!m.tg || !this.pl[m.tg]) m.tg = p.i; m.ag = this.t; if (m.d.calm) for (const b of this.mb.values()) if (b.d.calm && b !== m && b.ag < this.t - 5 && hyp(b.x - m.x, b.z - m.z) < 11) { b.ag = this.t; b.tg = p.i; this.emit('aggro', b.i); } p.en = Math.min(100, p.en + (el === 'fis' ? 1.5 : .75) * (1 + c.ult / 100)); const lc = c.leech + (o.M ? o.M.leech : 0); if (lc) this.heal(p, Math.min(d * lc / 100, c.hp * .06)); if (o.M && o.M.expl && !o.x && this.t > (m.exT || 0)) { m.exT = this.t + .22; const X = m.x, Z = m.z, ex = mult * .38; this.at(.05, () => { this.emit('fx', 'expl', r2(X), r2(Z), el); this.area(p, X, Z, 2.1 * o.M.ar, ex, el, { x: 1, kb: .3 }); }); } if (o.M && o.M.shard && !o.x && m.hp <= 0) { const X = m.x, Z = m.z, a0 = Math.random() * 6; this.at(.04, () => { for (let n = 0; n < 5; n++) this.proj(p, 'caco', X, Z, a0 + n * 1.2566, { sp: 17, l: .5, m: Math.max(.45, mult * .4), r: .4, el, kb: .3, M: { ...N0, x: 1 } }); }); } this.emit('dmg', m.i, r2(m.x), r2(m.z), d, crit ? 1 : 0, el, re, p.i); if (m.hp <= 0) this.kill(m);
  }
  hurt(p, n, x, z) {
    if (p.down || this.t < p.inv) return; n = Math.max(1, Math.round(n * (40 / (40 + p.c.def)) * (.9 + Math.random() * .2))); p.hurt = this.t; if (p.ride) { p.ride = false; this.emit('ride', p.i, 0); }
    if (p.sh > 0) { const s = Math.min(p.sh, n); p.sh -= s; n -= s; if (!n) { this.emit('block', p.i); return; } } p.hp -= n; p.inv = this.t + .25; this.emit('hurt', p.i, n, r2(x ?? p.x), r2(z ?? p.z)); if (p.chal && p.chal.id === 'intoc') this.failChal(p, 'Você levou dano');
    if (p.hp <= 0) { p.hp = 0; p.down = this.t; p.rev = 0; p.sh = 0; p.m = 0; this.cancelTrade(p.i); this.emit('down', p.i, p.v.name); }
  }
  // ---------- inimigos ----------
  spawn(c, ci, x, z) { const d = MOBS[c.k], i = this.uid++, a = Math.random() * 6.28, R = Math.sqrt(Math.random()) * c.r, m = { i, k: c.k, d, ci, hx: c.x, hz: c.z, hr: c.r, x: x ?? c.x + Math.sin(a) * R, z: z ?? c.z + Math.cos(a) * R, a, st: 0, tt: this.t, wait: Math.random() * 3, tg: '', slowT: 0, stunT: 0, burnT: 0, ag: -99, by: new Set(), lv: c.lv, cd: this.t + 1 + Math.random() * 2, n: 0 }; const s = 1 + (c.lv - 1) * .2, np = d.boss || d.elite ? 1 + (Math.max(1, Object.keys(this.pl).length) - 1) * .7 : 1; if (c.big) { m.big = 1; m.d = { ...d, r: d.r * 1.9 }; } m.mh = m.hp = Math.round(d.hp * (d.boss || d.elite ? np : s) * (c.big ? 7 : 1)); m.at = (c.big ? 1.3 : 1) * d.at * (d.boss || d.anel ? 1 : 1 + (c.lv - 1) * (c.lv > 9 ? .115 : .08)); solve(m, d.r * .7); this.mb.set(i, m); return m; }
  kill(m) {
    if (!this.mb.delete(m.i)) return; this.emit('die', m.i, m.k, r2(m.x), r2(m.z)); const d = m.d; if (m.ci >= 0) { const c = CAMPS[m.ci]; this.at(d.boss ? 75 : m.k === 'ouro' ? 150 : d.anel ? 120 : m.k === 'mae' ? 60 : 16 + Math.random() * 10, () => { this.spawn(c, m.ci); if (d.boss) this.emit('msg', 'Glomund voltou à clareira.'); }); }
    if (d.split) for (let n = 0; n < 3; n++) { const b = this.spawn({ k: d.split, x: m.ev ? m.x : m.hx, z: m.ev ? m.z : m.hz, r: 5, lv: Math.max(1, m.lv - 1) }, -1, m.x + Math.sin(n * 2.1) * 1.4, m.z + Math.cos(n * 2.1) * 1.4); b.tg = m.tg; b.ag = this.t; b.st = 1; if (m.ev) b.fade = this.t + 30; }
    if (d.boss) { for (const b of [...this.mb.values()]) if (b.minion) { this.mb.delete(b.i); this.emit('die', b.i, b.k, r2(b.x), r2(b.z)); } this.pr = this.pr.filter(q => !q.foe); this.ar = this.ar.filter(q => !q.foe); this.emit('boss', 0); }
    for (const p of Object.values(this.pl)) if (m.by.has(p.i) || (this.near(p, m.x, m.z, 32) && !m.vsk)) this.reward(p, m); this.E.died(m);
  }
  reward(p, m) {
    const v = p.v, d = m.d, first = !v.kills[m.k]; v.kills[m.k] = (v.kills[m.k] || 0) + 1; this.stat(p, 'kills'); if (m.k === 'rei') this.stat(p, 'rei'); if (m.k === 'ouro') this.stat(p, 'ouro'); if (first) this.tell(p, 'best', m.k);
    const s = 1 + (m.lv - 1) * .12, g = Math.round(d.g * s * (.8 + Math.random() * .4) * (m.big ? 6 : 1)), top = d.boss || d.anel, lk = 1 + p.c.sorte / 100, L = { m: [], i: [], r: [] }; if (top || m.big || Math.random() < .62) L.g = Math.round(g * (top || m.big ? 1 : 1.5)); this.xp(p, Math.round(d.xp * (d.boss || d.anel ? 1 : s) * (m.big ? 6 : 1) * (v.lv > m.lv + 5 ? .4 : 1)));
    if (Math.random() < d.dr[1]) L.m.push([d.dr[0], top ? 6 : m.k === 'mae' || m.big ? 4 : 1 + (Math.random() < .35 ? 1 : 0)]); if (Math.random() < (top || m.big ? 1 : .05 * lk)) L.m.push(['po', top ? 8 : m.big ? 4 : 1 + (Math.random() * 2 | 0)]);
    const n = top ? 3 : m.big ? 2 : 1; for (let i = 0; i < n; i++) if (Math.random() < (top || m.big ? 1 : m.k === 'mae' ? .55 : d.elite ? 1 : m.k === 'ouro' ? .9 : .11 * lk)) { let r = Math.random() / Math.sqrt(lk), q = r < .01 ? 4 : r < .06 ? 3 : r < .2 ? 2 : r < .5 ? 1 : 0; if (top || d.elite || m.big) q = Math.max(2, q); if (m.k === 'ouro') q = Math.max(1, q); L.i.push(mkItem(Math.max(1, Math.min(CAP + 2, m.lv + Math.floor(Math.random() * 3) - 1)), q, v.cls)); }
    if (Math.random() < (top || m.big ? 1 : d.elite ? .8 : m.k === 'mae' ? .25 : .045 * lk)) L.r.push(rndRune(m.lv)); if (Math.random() < .06) L.p = 1; this.scatter(p, m.x, m.z, L, m.d.r); if (p.chal && ['faxina', 'intoc'].includes(p.chal.id)) this.stepChal(p); if (p.chal && p.chal.id === 'duelo' && m.k === 'rei') this.stepChal(p); this.quest(p, 'kill', m.k); this.checkAch(p); this.dirty.add(p.i);
  }
  // ---------- coisas no chão ----------
  // Cada herói tem o próprio loot: ninguém pega o do outro
  scatter(p, x, z, L, r0 = .3) { const f = (k, v) => { const a = Math.random() * 6.283, r = r0 + .7 + Math.random() * 1.3, q = solve({ x: x + S(a) * r, z: z + K(a) * r }, .3), i = this.uid++; this.dp.set(i, { i, o: p.i, k, v, x: q.x, z: q.z, x0: r2(x), z0: r2(z), t: this.t }); }; if (L.g) f('g', L.g); for (const m of L.m || []) f('m', m); for (const i of L.i || []) f('i', i); for (const r of L.r || []) f('r', r); for (let n = 0; n < (L.p || 0); n++) f('p', 1); }
  pick(p, d) {
    const v = p.v; if (d.k === 'i' && v.bag.length >= 60) { if (this.t > (p.fullT || 0)) { p.fullT = this.t + 6; this.tell(p, 'msg', 'Mochila cheia. Venda ou desmonte algo para pegar isto.'); } return; } this.dp.delete(d.i); let lb;
    if (d.k === 'g') { v.gold += d.v; lb = d.v; } if (d.k === 'm') { v.mats[d.v[0]] = (v.mats[d.v[0]] || 0) + d.v[1]; lb = d.v; } if (d.k === 'p') { v.pot++; lb = 1; } if (d.k === 'i') { v.bag.push(d.v); lb = [d.v.n, d.v.r]; } if (d.k === 'r') { v.runas[d.v] = (v.runas[d.v] || 0) + 1; lb = d.v; } this.tell(p, 'pick', d.i, d.k, lb); this.dirty.add(p.i);
  }
  sweep(id) { const p = this.pl[id]; if (p) for (const d of [...this.dp.values()]) if (d.o === id) this.pick(p, d); }
  give(p, it) { if (p.v.bag.length >= 60) { p.v.gold += sellV(it); this.tell(p, 'msg', 'Mochila cheia: item vendido na hora.'); return null; } p.v.bag.push(it); return it; }
  xp(p, n) { const v = p.v; if (v.lv >= CAP) return; v.xp += n; let up = false; while (v.lv < CAP && v.xp >= need(v.lv)) { v.xp -= need(v.lv); v.lv++; up = true; } if (up) { p.c = calc(v); p.hp = p.c.hp; p.mp = p.c.mp; this.emit('lvl', p.i, v.lv); } this.dirty.add(p.i); }
  stat(p, k, n = 1) { p.v.st[k] = (p.v.st[k] || 0) + n; }
  checkAch(p) { const v = p.v, val = k => k === 'lv' ? v.lv : k === 'best' ? Object.keys(v.kills).length : v.st[k] || 0; for (const k in ACH) { const a = ACH[k]; if (!v.ach.includes(k) && val(a.s) >= a.v) { v.ach.push(k); v.gold += a.g; if (a.ti) v.titles.push(a.ti); if (k === 'rei' && !v.outs.includes('rei')) v.outs.push('rei'); this.tell(p, 'ach', k); this.dirty.add(p.i); } } }
  target(m, R) { let b = null, bd = R; for (const p of Object.values(this.pl)) { if (p.down || SAFE.includes(zoneAt(p.x, p.z))) continue; const d = hyp(p.x - m.x, p.z - m.z) - (p.i === m.tg ? 2 : 0); if (d < bd) { bd = d; b = p; } } return b; }
  tele(x, z, r, t) { this.emit('tele', r2(x), r2(z), r, t); }
  slam(x, z, r, dmg) { for (const p of Object.values(this.pl)) if (this.near(p, x, z, r + .3)) this.hurt(p, dmg, x, z); }
  spit(m, a, sp, l, k, dmg, r = .45) { const i = this.uid++, x = m.x + Math.sin(a) * m.d.r, z = m.z + Math.cos(a) * m.d.r; this.pr.push({ i, foe: 1, x, z, a, sp, l, r, dmg }); this.emit('pr', i, k, r2(x), r2(z), r2(a), sp, l, ''); }
  mob(m, dt) {
    const T = this.t, d = m.d, s = T - m.tt; if (m.burnT > T && T > (m.bn || 0)) { m.bn = T + .6; const p = this.pl[m.burnBy], n = Math.max(1, Math.round((p ? p.c.atk : 10) * .22)); m.hp -= n; this.emit('dmg', m.i, r2(m.x), r2(m.z), n, 0, 'fogo', '', ''); if (m.hp <= 0) return this.kill(m); }
    if (d.still) return; if (m.stunT > T) return; const slow = m.slowT > T ? .45 : 1, go = st => { m.st = st; m.tt = T; }; if (d.boss) return this.king(m, dt, s, slow, go);
    const out = !m.keep && hyp(m.x - m.hx, m.z - m.hz) > m.hr + 20, p = out ? null : this.target(m, m.keep ? 40 : m.ag > T - 7 ? 17 : d.calm ? 0 : m.prey ? 4.5 : d.at ? 7.5 : 8);
    if (m.st < 2 && !p) { m.tg = ''; if (m.st === 1) { go(0); m.wait = 0; } if (m.prey && this.hunt(m, dt, slow)) return; if (out || m.ret) { m.ret = hyp(m.x - m.hx, m.z - m.hz) > 2; m.a = Math.atan2(m.hx - m.x, m.hz - m.z); this.step(m, d.sp * 1.5 * dt); m.hp = Math.min(m.mh, m.hp + m.mh * dt * .3); return; } if (s > m.wait) { m.wait = 2 + Math.random() * 3; m.tt = T; m.a = hyp(m.x - m.hx, m.z - m.hz) > m.hr ? Math.atan2(m.hx - m.x, m.hz - m.z) : Math.random() * 6.28; m.walk = T + 1.1; } if (m.walk > T) this.step(m, d.sp * .6 * slow * dt); return; }
    const D = p ? hyp(p.x - m.x, p.z - m.z) : 99, A = p ? Math.atan2(p.x - m.x, p.z - m.z) : m.a; if (m.st < 2) {
      if (m.st === 0) { go(1); m.tg = p.i; this.emit('aggro', m.i); } m.tg = p.i; if (d.b === 'foge') { m.a = A + Math.PI + Math.sin(T * 2 + m.i) * .7; this.step(m, d.sp * (m.sl || 1) * slow * dt); if (hyp(m.x - m.hx, m.z - m.hz) > 34) m.a = Math.atan2(m.hx - m.x, m.hz - m.z), this.step(m, d.sp * 2 * dt); return; }
      m.a = A; const rg = d.b === 'carga' ? 8 + d.r : d.b === 'cuspe' ? 7 : d.b === 'dash' ? 5.5 : d.b === 'esporo' ? 2.6 : d.b === 'bomba' && m.hp < m.mh * .4 ? 1.8 : 3.4 + d.r; if (D < rg && T > m.cd) { go(2); m.tx = p.x; m.tz = p.z; m.wd = d.b === 'bomba' && m.hp < m.mh * .4 ? 1.1 : d.b === 'dash' ? .45 : d.b === 'carga' ? (d.elite ? .85 : .8) : .6; if (d.b === 'carga') this.emit('telel', r2(m.x), r2(m.z), r2(A), d.elite ? 15 : 11.5, d.r + .35, m.wd); if (m.wd > 1) { m.boom = 1; this.tele(m.x, m.z, 3.4, 1.1); } else if (d.b === 'esporo') this.tele(m.x, m.z, 3, .6); else if (d.b !== 'cuspe' && d.b !== 'dash' && d.b !== 'carga') { const l = Math.min(D, 4.6) / (D || 1); m.tx = m.x + (p.x - m.x) * l; m.tz = m.z + (p.z - m.z) * l; this.tele(m.tx, m.tz, d.r + .75, 1.05); } }
      else if (d.b === 'cuspe' && D < 4) this.step(m, -d.sp * .7 * slow * dt); else if (D > d.r + .7 && !(d.b === 'cuspe' && D < 6.5)) this.step(m, d.sp * slow * dt); return;
    }
    if (m.st === 2 && s > m.wd) { go(3); m.sx = m.x; m.sz = m.z; m.hitS = new Set(); if (m.boom) { this.emit('fx', 'boom', r2(m.x), r2(m.z)); this.slam(m.x, m.z, 3.4, m.at * 1.9); return this.kill(m); } if (d.b === 'cuspe') { this.spit(m, m.a, 9, 1.3, 'bolha', m.at); go(4); } else if (d.b === 'esporo') { this.ar.push({ foe: 1, x: m.x, z: m.z, r: 3, e: T + 3.2, n: T + .1, dt: .7, dmg: m.at * .65 }); this.emit('area', 'esporo', r2(m.x), r2(m.z), 3, 3.2); go(4); } return; }
    if (m.st === 3 && d.b === 'carga') { // corre reto; se bater em árvore, pedra ou casa, fica tonto
      const v = d.elite ? 15.5 : 13, x = m.x, z = m.z, fx = S(m.a) * v * dt, fz = K(m.a) * v * dt; this.step(m, v * dt); for (const q of Object.values(this.pl)) if (!m.hitS.has(q.i) && this.near(q, m.x, m.z, d.r + .5)) { m.hitS.add(q.i); this.hurt(q, m.at, m.x, m.z); } for (const b of [...this.mb.values()]) if (b !== m && !b.d.beast && !b.d.boss && !m.hitS.has(b.i) && hyp(b.x - m.x, b.z - m.z) < d.r + b.d.r) { m.hitS.add(b.i); this.bite(m, b, m.at * 2.2); }
      if (s > .1 && ((m.x - x) * fx + (m.z - z) * fz) / (v * dt * v * dt) < .55) { m.stunT = T + (d.elite ? 3 : 2.2); this.emit('fx', 'tonto', r2(m.x), r2(m.z)); if (d.elite) { m.hp -= Math.round(m.mh * .06); this.emit('dmg', m.i, r2(m.x), r2(m.z), Math.round(m.mh * .06), 1, 'fis', 'Trombada', ''); if (m.hp <= 0) return this.kill(m); } return go(4); } if (s > (d.elite ? .95 : .85)) { if (d.elite && (m.cb = (m.cb || 0) + 1) % 3 && m.hp < m.mh * .6 && p) { m.a = A; m.wd = .45; this.emit('telel', r2(m.x), r2(m.z), r2(A), 15, d.r + .35, .45); return go(2); } go(4); } return;
    }
    if (m.st === 3) { if (d.b === 'dash') { this.step(m, 15 * slow * dt); for (const q of Object.values(this.pl)) if (!m.hitS.has(q.i) && this.near(q, m.x, m.z, .95)) { m.hitS.add(q.i); this.hurt(q, m.at, m.x, m.z); } if (s > .45) go(4); } else { const k = Math.min(1, s / .45); m.x = m.sx + (m.tx - m.sx) * k; m.z = m.sz + (m.tz - m.sz) * k; if (k >= 1) { solve(m, d.r * .7); this.emit('land', r2(m.x), r2(m.z), d.r); this.slam(m.x, m.z, d.r + .75, m.at); go(4); } } return; }
    if (m.st === 4 && s > .7) { if (d.anel && (m.an = (m.an || 0) + 1) % 2 === 0 && p) { const n = m.hp < m.mh * .5 ? 16 : 11, o = Math.random(); this.tele(m.x, m.z, d.r + 1.6, .5); for (let w = 0; w < (m.hp < m.mh * .5 ? 2 : 1); w++) this.at(.5 + w * .4, () => { if (this.mb.has(m.i)) for (let i = 0; i < n; i++) this.spit(m, o + w * .2 + i / n * 6.283, 7, 1.9, d.anel, m.at * .6); }); } go(1); m.cd = T + .7 + Math.random() * 1.1; }
  }
  // Bicho contra bicho, ou bicho atrás de uma coisa (carroça, estrela)
  bite(m, b, n) { n = Math.max(1, Math.round(n)); b.hp -= n; if (b.d) { b.vsk = !b.by.size; this.emit('dmg', b.i, r2(b.x), r2(b.z), n, 0, 'fis', '', '-'); if (b.hp <= 0) this.kill(b); else if (!b.prey && b.ag < this.t - 5) b.prey = m; } else this.emit('morde', b.i, r2(b.x), r2(b.z)); }
  hunt(m, dt, slow) { const q = m.prey; if (q.d ? !this.mb.has(q.i) : !(q.hp > 0)) { m.prey = null; return false; } const D = hyp(q.x - m.x, q.z - m.z), R = m.d.r + (q.d ? q.d.r : 1.1) + .3; m.a = Math.atan2(q.x - m.x, q.z - m.z); if (D > R) this.step(m, m.d.sp * slow * dt); else if (this.t > (m.bt || 0)) { m.bt = this.t + 1.1 + Math.random() * .4; if (q.mh < 1e8) this.bite(m, q, q.d ? m.at * 1.1 : 3.4); else this.emit('morde', q.i, r2(m.x), r2(m.z)); } return true; }
  lightSeal(i) { const s = SEALS[i]; for (const q of Object.values(this.pl)) if (this.near(q, s.x, s.z, 30)) { const Q = QUESTS[q.v.qi]; if (Q && Q.t === 'seal' && !q.v.seals.includes(i)) { q.v.seals.push(i); this.quest(q, 'seal'); } } this.emit('fx', 'seal', s.x, s.z); }
  step(m, n) { m.x += Math.sin(m.a) * n; m.z += Math.cos(m.a) * n; solve(m, m.d.r * .7); const zk = zoneAt(m.x, m.z); if (SAFE.includes(zk)) { const V = POI[zk], dx = m.x - V.x, dz = m.z - V.z, l = hyp(dx, dz) || 1; m.x = V.x + dx / l * (V.r + 2.1); m.z = V.z + dz / l * (V.r + 2.1); } }
  king(m, dt, s, slow, go) {
    const T = this.t, A = POI.arena, inA = Object.values(this.pl).filter(p => !p.down && this.near(p, A.x, A.z, 18)); if (!inA.length) { if (m.on) { m.on = 0; this.emit('boss', 0); for (const b of [...this.mb.values()]) if (b.minion) { this.mb.delete(b.i); this.emit('die', b.i, b.k, r2(b.x), r2(b.z)); } } go(0); m.hp = Math.min(m.mh, m.hp + m.mh * dt * .12); m.x += (A.x - m.x) * dt; m.z += (A.z - m.z) * dt; return; }
    if (!m.on) { m.on = 1; m.cd = T + 2.4; const f = m.hp / m.mh; m.mh = Math.round(m.d.hp * (1 + (Object.keys(this.pl).length - 1) * .7)); m.hp = Math.max(1, Math.round(m.mh * f)); this.emit('boss', 1); for (const p of inA) p.kt = T; } const rage = m.hp < m.mh * .5, p = inA.reduce((a, b) => hyp(a.x - m.x, a.z - m.z) < hyp(b.x - m.x, b.z - m.z) ? a : b); if (rage && !m.rg) { m.rg = 1; this.emit('msg', 'Glomund está furioso!'); this.emit('fx', 'rage', r2(m.x), r2(m.z)); } if (!rage) m.rg = 0; const D = hyp(p.x - m.x, p.z - m.z);
    if (m.st < 2) { go(1); m.a = Math.atan2(p.x - m.x, p.z - m.z); if (D > 3.4) this.step(m, m.d.sp * slow * dt); if (T > m.cd) { m.mv = (m.n++) % 4; go(2); m.wd = m.mv === 0 || m.mv === 2 ? .7 : .8; if (m.mv === 0 || m.mv === 2) { const q = inA[Math.floor(Math.random() * inA.length)], l = hyp(q.x - A.x, q.z - A.z), k = l > 13 ? 13 / l : 1; m.tx = A.x + (q.x - A.x) * k; m.tz = A.z + (q.z - A.z) * k; m.jumps = rage ? 3 : 1; this.tele(m.tx, m.tz, 4.6, 1.5); } } return; }
    if (m.st === 2 && s > m.wd) {
      if (m.mv === 0 || m.mv === 2) { go(3); m.sx = m.x; m.sz = m.z; return; }
      if (m.mv === 1) { const n = rage ? 18 : 12, o = Math.random(); for (let w = 0; w < (rage ? 3 : 2); w++) this.at(w * .45, () => { if (this.mb.has(m.i)) for (let i = 0; i < n; i++) this.spit(m, o + w * .17 + i / n * 6.283, 7.5, 2.1, 'gosma', m.at * .7); }); }
      if (m.mv === 3) { const n = [...this.mb.values()].filter(b => b.minion).length; for (let i = n; i < (rage ? 6 : 4); i++) { const a = i * 1.3 + T, b = this.spawn({ k: ['verde', 'azul', 'raio'][i % 3], x: A.x, z: A.z, r: 14, lv: 4 }, -1, m.x + Math.sin(a) * 4.5, m.z + Math.cos(a) * 4.5); b.minion = 1; b.ag = T; this.emit('fx', 'pop', r2(b.x), r2(b.z)); } } go(4); return;
    }
    if (m.st === 3) { const k = Math.min(1, s / .8); m.x = m.sx + (m.tx - m.sx) * k; m.z = m.sz + (m.tz - m.sz) * k; if (k >= 1) { this.emit('land', r2(m.x), r2(m.z), 4.6); this.slam(m.x, m.z, 4.6, m.at * 1.5); if (--m.jumps > 0) { const q = inA[Math.floor(Math.random() * inA.length)], l = hyp(q.x - A.x, q.z - A.z), f = l > 13 ? 13 / l : 1; m.tx = A.x + (q.x - A.x) * f; m.tz = A.z + (q.z - A.z) * f; m.wd = .45; go(2); this.tele(m.tx, m.tz, 4.6, 1.25); } else go(4); } return; }
    if (m.st === 4 && s > (rage ? .9 : 1.5)) { go(1); m.cd = T + (rage ? .5 : 1.3); }
  }
  // ---------- mundo e missões ----------
  use(p, a) {
    if (a.k === 'node') { const i = a.i | 0, n = NODES[i]; if (n && this.nodes[i] <= this.t && this.near(p, n.x, n.z, 3)) { this.nodes[i] = this.t + 80; const c = 1 + (Math.random() < .4 ? 1 : 0); p.v.mats[n.k] = (p.v.mats[n.k] || 0) + c; this.stat(p, 'col'); this.emit('node', i, 0); p.v.mats[n.k] -= c; if (!p.v.mats[n.k]) delete p.v.mats[n.k]; this.scatter(p, n.x, n.z, { m: [[n.k, c]] }, .1); this.xp(p, 4); this.checkAch(p); this.at(80, () => this.emit('node', i, 1)); } }
    if (a.k === 'seal') { const i = a.i | 0, s = SEALS[i], Q = QUESTS[p.v.qi]; if (s && this.near(p, s.x, s.z, 3.5) && Q && Q.t === 'seal' && !p.v.seals.includes(i) && !this.E.L.some(e => e.k === 'selo')) this.E.start('selo', s.x, s.z, { i }); }
  }
  quest(p, t, k) { const v = p.v, Q = QUESTS[v.qi]; if (!Q || Q.t !== t || ((t === 'kill' || t === 'evt') && Q.k !== k) || (t === 'talk' && Q.npc !== k)) return false; this.dirty.add(p.i); if (++v.qn < (Q.n || 1)) return true; const w = Q.rw; v.qi++; v.qn = 0; if (w.gold) v.gold += w.gold; let it; if (w.item) { it = mkItem(Math.max(2, v.lv), w.item[1], v.cls, w.item[0]); v.bag.push(it); } for (const k of w.runes || []) v.runas[k] = (v.runas[k] || 0) + 1; if (w.out && !v.outs.includes(w.out)) v.outs.push(w.out); if (w.mount && !v.mounts.includes(w.mount)) { v.mounts.push(w.mount); v.mount = w.mount; } this.tell(p, 'quest', v.qi - 1, it ? [it.n, it.r] : 0, w.runes || 0); if (w.xp) this.xp(p, w.xp); return true; }
  talk(p, k) { const n = own(NPCS, k) && NPCS[k]; if (n && this.near(p, n.x, n.z, 5)) this.quest(p, 'talk', k); }
  stepChal(p) { const c = p.chal; if (!c) return; c.n++; const C = CHAL[c.id]; if (c.n >= C.n1) { p.chal = null; const first = !p.v.chal.includes(c.id); if (first) { p.v.chal.push(c.id); p.v.titles.push(C.ti); } p.v.gold += first ? C.g : Math.round(C.g / 5); this.tell(p, 'chal', c.id, 1); this.dirty.add(p.i); } }
  failChal(p, why) { const c = p.chal; p.chal = null; this.tell(p, 'chal', c.id, 0, why); }
  menu(p, a) {
    const v = p.v, k = a.t, nb = n => this.near(p, NPCS[n].x, NPCS[n].z, 7), bi = v.bag.findIndex(i => i.id === a.id), it = v.bag[bi], pay = (g, m = {}) => { if (v.gold < g || Object.keys(m).some(q => (v.mats[q] || 0) < m[q])) return false; v.gold -= g; for (const q in m) { v.mats[q] -= m[q]; if (!v.mats[q]) delete v.mats[q]; } return true; }, ok = s => { this.dirty.add(p.i); if (s) this.tell(p, 'ok', s); }; if (this.trades.some(t => t.a === p.i || t.b === p.i) && !k.startsWith?.('tr')) return;
    if (k === 'eq' && it && (!it.c || it.c === v.cls)) { v.bag.splice(bi, 1); if (v.eq[it.sl]) v.bag.push(v.eq[it.sl]); v.eq[it.sl] = it; this.recalc(p); ok('equip'); }
    else if (k === 'uneq' && own(v.eq, a.s) && v.bag.length < 60) { v.bag.push(v.eq[a.s]); delete v.eq[a.s]; this.recalc(p); }
    else if (k === 'sell' && it) { v.bag.splice(bi, 1); v.gold += sellV(it); ok('coin'); }
    else if (k === 'upg' && (nb('brom') || nb('dario'))) { const q = it || Object.values(v.eq).find(i => i.id === a.id); if (q && q.up < 10) { const c = upCost(q); if (pay(c.gold, c.m)) { q.up++; this.stat(p, 'up'); this.recalc(p); this.checkAch(p); ok('forge'); } } }
    else if (k === 'tree') { const t = TREE[v.cls].find(t => t.id === a.id); if (t && treePts(v) > 0 && (v.tree[t.id] || 0) < t.mx && (!t.q || v.tree[t.q])) { v.tree[t.id] = (v.tree[t.id] || 0) + 1; this.recalc(p); ok('tree'); } }
    else if (k === 'desm' && it) { v.bag.splice(bi, 1); v.mats.po = (v.mats.po || 0) + 1 + it.r * 2; const m = it.sl === 'botas' ? 'fibra' : it.sl === 'amuleto' ? 'cristal' : 'ferro'; v.mats[m] = (v.mats[m] || 0) + 1 + it.r; for (const r of it.ru) v.runas[r] = (v.runas[r] || 0) + 1; ok('forge'); }
    else if (k === 'craft' && nb('dario') && own(SLOTS, a.s) && CRAFT[a.n | 0] && (!a.e || own(ESS, a.e)) && v.bag.length < 60) { const T = CRAFT[a.n | 0], c = craftCost(a.n | 0, a.s, a.e || ''); if (pay(c.gold, c.m)) { let u = Math.random(), r = 0; while (r < 4 && (u -= T.w[r]) >= 0) r++; const q = mkItem(v.lv, r, v.cls, a.s, Math.random, a.e ? ESS[a.e] : undefined); v.bag.push(q); this.stat(p, 'craft'); this.checkAch(p); this.tell(p, 'feito', q.id, q.n, q.r); ok('forge'); } }
    else if (k === 'roll' && nb('dario')) { const q = it || Object.values(v.eq).find(i => i.id === a.id); if (q) { const c = rollCost(q); if (pay(c.gold, c.m)) { q.st = rollStats(q.lv, q.r, q.sl); this.recalc(p); ok('forge'); } } }
    else if (k === 'sock' && (nb('odete') || nb('dario'))) { const q = it || Object.values(v.eq).find(i => i.id === a.id); if (q && q.so < 4) { const c = sockCost(q); if (pay(c.gold, c.m)) { q.so++; this.recalc(p); ok('forge'); } } }
    else if (k === 'rput' && own(v.eq, a.s) && own(RUNES, a.id) && v.runas[a.id] > 0) { const q = v.eq[a.s], pod = RUNES[a.id].pod; if (q.ru.length < q.so && !q.ru.includes(a.id) && !(pod && (a.s === 'arma' || q.ru.some(r => RUNES[r].pod)))) { q.ru.push(a.id); if (!--v.runas[a.id]) delete v.runas[a.id]; this.stat(p, 'runa'); this.recalc(p); this.checkAch(p); ok('tree'); } }
    else if (k === 'rout' && own(v.eq, a.s)) { const q = v.eq[a.s], r = q.ru[a.i | 0]; if (r) { q.ru.splice(a.i | 0, 1); v.runas[r] = (v.runas[r] || 0) + 1; this.recalc(p); ok('equip'); } }
    else if (k === 'rmk' && nb('odete') && own(RUNES, a.id)) { const c = runeCost(a.id); if (pay(c.gold, c.m)) { v.runas[a.id] = (v.runas[a.id] || 0) + 1; ok('tree'); } }
    else if (k === 'rdes' && own(RUNES, a.id) && v.runas[a.id] > 0) { if (!--v.runas[a.id]) delete v.runas[a.id]; v.mats.po = (v.mats.po || 0) + (RUNES[a.id].pod ? 5 : 2); ok('forge'); }
    else if (k === 'look' && nb('celia') && a.k && typeof a.k === 'object') { if (pay(80)) { for (const q in LOOKN) if (Number.isInteger(a.k[q]) && a.k[q] >= 0 && a.k[q] < LOOKN[q]) v.look[q] = a.k[q]; ok('equip'); } }
    else if (k === 'track') { v.track = v.track ? 0 : 1; ok('equip'); }
    else if (k === 'reset') { if (pay(50 + v.lv * 10)) { v.tree = {}; this.recalc(p); ok('tree'); } }
    else if (k === 'bpot' && (nb('lira') || nb('bento'))) { if (pay(25)) { v.pot++; ok('coin'); } }
    else if (k === 'bout' && (nb('lira') || nb('celia')) && own(OUTFITS, a.id) && OUTFITS[a.id].p && !v.outs.includes(a.id)) { if (pay(OUTFITS[a.id].p)) { v.outs.push(a.id); v.out = a.id; ok('coin'); } }
    else if (k === 'out' && v.outs.includes(a.id)) { v.out = a.id; ok('equip'); }
    else if (k === 'bmt' && nb('taro') && own(MOUNTS, a.id) && !MOUNTS[a.id].q && !v.mounts.includes(a.id) && v.lv >= MOUNTS[a.id].lv) { if (pay(MOUNTS[a.id].p)) { v.mounts.push(a.id); v.mount = a.id; ok('coin'); } }
    else if (k === 'mt' && v.mounts.includes(a.id)) { v.mount = a.id; if (p.ride) { p.ride = false; this.emit('ride', p.i, 0); } ok('equip'); }
    else if (k === 'title' && v.titles.includes(a.id)) { v.title = a.id; ok('equip'); }
    else if (k === 'chal' && own(CHAL, a.id) && !p.chal) { p.chal = { id: a.id, n: 0, e: this.t + CHAL[a.id].t }; ok('equip'); }
    else if (k === 'nochal' && p.chal) this.failChal(p, 'Desafio cancelado');
    else if (typeof k === 'string' && k.startsWith('tr')) this.trade(p, a);
  }
  // ---------- troca entre jogadores ----------
  trade(p, a) {
    const T = this.trades.find(t => t.a === p.i || t.b === p.i); if (a.t === 'trq') { const q = own(this.pl, a.p) && this.pl[a.p]; if (!q || q === p || T || !this.near(p, q.x, q.z, 8) || this.trades.some(t => t.a === q.i || t.b === q.i)) return this.tell(p, 'msg', 'Chegue mais perto para trocar.'); p.ask = q.i; if (q.ask === p.i) { p.ask = q.ask = ''; this.trades.push({ a: p.i, b: q.i, o: { [p.i]: { it: [], m: {}, g: 0 }, [q.i]: { it: [], m: {}, g: 0 } }, ok: {} }); this.dirty.add(p.i).add(q.i); } else this.tell(q, 'trq', p.i, p.v.name); return; }
    if (!T) return; const me = T.o[p.i], v = p.v, oid = T.a === p.i ? T.b : T.a, q = this.pl[oid];
    if (a.t === 'trno') return this.cancelTrade(p.i); if (a.t === 'trok') { if (fin(a.v) && a.v !== (T.v || 0)) return; T.ok[p.i] = true; if (T.ok[oid]) return this.commit(T); }
    if (a.t === 'trit') { const i = me.it.indexOf(a.id); if (i >= 0) me.it.splice(i, 1); else if (me.it.length < 6 && v.bag.some(b => b.id === a.id)) me.it.push(a.id); T.ok = {}; T.v = (T.v || 0) + 1; }
    if (a.t === 'trm' && own(MATS, a.id) && fin(a.n)) { me.m[a.id] = Math.max(0, Math.min(v.mats[a.id] || 0, (me.m[a.id] || 0) + Math.trunc(a.n))); T.ok = {}; T.v = (T.v || 0) + 1; } if (a.t === 'trg' && fin(a.n)) { me.g = Math.max(0, Math.min(v.gold, Math.floor(a.n))); T.ok = {}; T.v = (T.v || 0) + 1; } this.dirty.add(p.i).add(q.i);
  }
  commit(T) {
    const A = this.pl[T.a], B = this.pl[T.b], oa = T.o[T.a], ob = T.o[T.b], has = (p, o) => o.it.every(id => p.v.bag.some(b => b.id === id)) && p.v.gold >= o.g && Object.keys(o.m).every(k => (p.v.mats[k] || 0) >= o.m[k]), room = (p, o, i) => p.v.bag.length - o.it.length + i.it.length <= 60;
    if (!has(A, oa) || !has(B, ob) || !room(A, oa, ob) || !room(B, ob, oa)) { this.tell(A, 'msg', 'A troca não coube ou mudou.'); this.tell(B, 'msg', 'A troca não coube ou mudou.'); return this.cancelTrade(A.i); }
    const mv = (f, t, o) => { for (const id of o.it) { const i = f.v.bag.findIndex(b => b.id === id); t.v.bag.push(f.v.bag.splice(i, 1)[0]); } f.v.gold -= o.g; t.v.gold += o.g; for (const k in o.m) if (o.m[k]) { f.v.mats[k] -= o.m[k]; if (!f.v.mats[k]) delete f.v.mats[k]; t.v.mats[k] = (t.v.mats[k] || 0) + o.m[k]; } }; mv(A, B, oa); mv(B, A, ob); this.trades.splice(this.trades.indexOf(T), 1); for (const p of [A, B]) { this.stat(p, 'tr'); this.checkAch(p); this.tell(p, 'ok', 'trade'); this.dirty.add(p.i); }
  }
  cancelTrade(id) { const i = this.trades.findIndex(t => t.a === id || t.b === id); if (i < 0) return; const T = this.trades.splice(i, 1)[0]; for (const k of [T.a, T.b]) if (this.pl[k]) { this.dirty.add(k); this.tell(this.pl[k], 'msg', 'Troca encerrada.'); } }
  // ---------- passo ----------
  step1(dt) {
    this.t += dt; this.day = (this.day + dt / 720) % 1; const T = this.t; if (this.q.length) { const d = this.q.filter(e => e.t <= T); if (d.length) { this.q = this.q.filter(e => e.t > T); for (const e of d) e.f(); } }
    for (const p of Object.values(this.pl)) {
      const sp = SPD * (1 + p.c.vel / 100) * (p.ride ? MOUNTS[p.v.mount]?.sp || 1 : 1); p.budget = Math.min(Math.max(p.budget, sp * .9 + 1.5), p.budget + sp * 1.15 * dt); if (p.shT < T) p.sh = 0;
      if (p.down) { const h = Object.values(this.pl).find(q => q !== p && !q.down && this.near(q, p.x, p.z, 2.2)); if (h) { p.rev += dt / 3; if (p.rev >= 1) { p.down = 0; p.hp = Math.round(p.c.hp * .5); p.inv = T + 2; this.stat(h, 'rv'); this.checkAch(h); this.emit('up', p.i); } } else p.rev = Math.max(0, p.rev - dt); if (p.down && T - p.down > 25) this.respawn(p); continue; }
      const calm = T - p.hurt > 6, v = SAFE.includes(zoneAt(p.x, p.z)); p.mp = Math.min(p.c.mp, p.mp + p.c.mp * (v ? .2 : .045) * dt + dt); p.hp = Math.min(p.c.hp, p.hp + p.c.hp * ((v ? .15 : calm ? .025 : 0) + p.c.reg / 100) * dt);
      if (T > (p.wT || 0)) { p.wT = T + .5; WAYS.forEach((w, i) => { if (!p.v.ways.includes(i) && this.near(p, w.x, w.z, 7)) { p.v.ways.push(i); this.tell(p, 'way', i); this.emit('fx', 'warp', w.x, w.z); this.dirty.add(p.i); } }); }
      const c = p.chal; if (c) { if (T > c.e) this.failChal(p, 'O tempo acabou'); else if (c.id === 'vento' && this.near(p, ...RINGS[c.n], 2.6)) { this.tell(p, 'ring', c.n); this.stepChal(p); } }
    }
    this.E.tick(dt); const act = Object.values(this.pl); for (const m of [...this.mb.values()]) if (m.d.boss || m.st || m.keep || act.some(p => this.near(p, m.x, m.z, 42))) this.mob(m, dt);
    for (const d of this.dp.values()) { const p = this.pl[d.o]; if (!p || T - d.t > 260) this.dp.delete(d.i); else if (T - d.t > .75 && !p.down && this.near(p, d.x, d.z, d.k === 'i' || d.k === 'r' ? 2.6 : 3.6)) this.pick(p, d); }
    for (const q of this.pr) { q.l -= dt; const O = this.pl[q.o];
      if (q.back) { if (!O || O.down) q.l = -1; else { const d = hyp(O.x - q.x, O.z - q.z); q.a = Math.atan2(O.x - q.x, O.z - q.z); if (d < .9) { q.l = -1; q.done = 1; } } } else if (q.home) { let b = null, bd = 7; for (const m of this.mb.values()) if (!q.H.has(m)) { const d = hyp(m.x - q.x, m.z - q.z); if (d < bd && adiff(Math.atan2(m.x - q.x, m.z - q.z), q.a) < 1.1) { bd = d; b = m; } } if (b) { let d = Math.atan2(b.x - q.x, b.z - q.z) - q.a; d = Math.atan2(S(d), K(d)); q.a += Math.max(-6 * dt, Math.min(6 * dt, d)); if (adiff(q.a, q.ea ?? q.a0 ?? q.a) > .22) { q.ea = q.a; this.emit('pa', q.i, r2(q.x), r2(q.z), r2(q.a), r2(q.l)); } else if (q.ea === undefined) q.ea = q.a; } }
      q.x += S(q.a) * q.sp * dt; q.z += K(q.a) * q.sp * dt;
      if (q.foe) { for (const p of act) if (!p.down && this.near(p, q.x, q.z, q.r + .35)) { this.hurt(p, q.dmg, q.x, q.z); q.l = -1; break; } }
      else { const p = O; if (!p) { q.l = -1; continue; } const M = q.M || N0, fo = { kb: q.kb, burn: q.burn, M, pj: 1, x: M.x };
        if (q.gh) { if (q.pull) this.pull(q.x, q.z, q.r + 1.4, 3 * dt); if (T > (q.nt || 0)) { q.nt = T + q.dt; if (q.zap) { let n = 0; for (const m of [...this.mb.values()].filter(m => hyp(m.x - q.x, m.z - q.z) < q.zap + m.d.r).sort((a, b) => hyp(a.x - q.x, a.z - q.z) - hyp(b.x - q.x, b.z - q.z))) { if (n++ > 2) break; this.emit('chain', [[r2(q.x), r2(q.z)], [r2(m.x), r2(m.z)]], q.el); this.hit(p, m, q.m, q.el, { ...fo, kb: 0 }); } } else this.area(p, q.x, q.z, q.r, q.m, q.el, { ...fo, kb: 0 }); } }
        else for (const m of [...this.mb.values()]) if (!q.H.has(m) && hyp(m.x - q.x, m.z - q.z) < q.r + m.d.r) { q.H.add(m); if (q.splash) { this.area(p, q.x, q.z, q.splash, q.m, q.el, { ...fo, kb: .4 }); if (q.boom) this.emit('bm', r2(q.x), r2(q.z), r2(q.splash), q.el); } else this.hit(p, m, q.m, q.el || 'fis', { ...fo, fx: q.x - S(q.a), fz: q.z - K(q.a) }); if (this.landed(p, q, m)) break; }
        if (q.l <= 0 && !q.done) { if (q.boom && !q.back) { this.area(p, q.x, q.z, q.splash, q.m, q.el, { ...fo, kb: .4 }); this.emit('bm', r2(q.x), r2(q.z), r2(q.splash), q.el); } if (q.gh && q.fk > 0) this.split(p, q); else if (q.rt && !q.back) this.back(q); } }
      if (q.l <= 0) this.emit('px', q.i, r2(q.x), r2(q.z)); }
    this.pr = this.pr.filter(q => q.l > 0); for (const a of this.ar) if (T > a.n) { a.n = T + a.dt; if (a.foe) { for (const p of act) if (!p.down && this.near(p, a.x, a.z, a.r)) this.hurt(p, a.dmg, a.x, a.z); } else if (this.pl[a.o]) { const p = this.pl[a.o]; if (a.fo) { if (p.down) { a.e = 0; continue; } a.x = p.x; a.z = p.z; } if (a.tot) { let b = null, bd = a.r; for (const m of this.mb.values()) { const d = hyp(m.x - a.x, m.z - a.z) - m.d.r; if (d < bd && (!m.d.calm || m.ag > T - 8)) { bd = d; b = m; } } if (b) { const an = Math.atan2(b.x - a.x, b.z - a.z), M = a.M, n = 1 + M.multi * 2; for (let j = 0; j < n; j++) this.proj(p, 'orb', a.x - S(an) * .5, a.z - K(an) * .5, an + (j - (n - 1) / 2) * .2, { sp: 15, l: .85, m: a.m * M.dm * (n > 1 ? .68 : 1), r: .45, el: a.el, splash: 1.3 * M.ar, kb: .3, burn: a.el === 'fogo', fk: M.fork, ch: M.chain, pc: M.perf, rt: 0, home: M.home, M }); } } else this.area(p, a.x, a.z, a.r, a.m, a.el, a.opt); } } this.ar = this.ar.filter(a => a.e > T);
  }
  // ---------- o que cada jogador enxerga ----------
  view(id) {
    const T = this.t, me = this.pl[id], pl = {}, mb = []; for (const p of Object.values(this.pl)) { const v = p.v; pl[p.i] = { i: p.i, n: v.name, c: v.cls, k: v.look, x: r2(p.x), z: r2(p.z), a: r2(p.a), m: p.m, hp: Math.ceil(p.hp), mh: p.c.hp, mp: Math.floor(p.mp), mm: p.c.mp, en: Math.floor(p.en), lv: v.lv, ti: v.title, o: v.out, w: v.eq.arma ? v.eq.arma.r : 0, r: p.ride ? v.mount : '', sh: Math.round(p.sh), d: p.down ? 1 : 0, rv: r2(p.rev) }; }
    if (me) for (const m of this.mb.values()) if (this.near(me, m.x, m.z, 46)) mb.push([m.i, m.k, r2(m.x), r2(m.z), r2(m.a), Math.max(0, Math.round(m.hp / m.mh * 1000) / 1000), m.st, m.mv | 0, m.lv, (m.slowT > T ? 1 : 0) | (m.burnT > T ? 2 : 0) | (m.stunT > T ? 4 : 0) | (m.rg ? 8 : 0) | (m.big ? 16 : 0)]);
    const dp = []; if (me) for (const d of this.dp.values()) if (d.o === id && this.near(me, d.x, d.z, 45)) dp.push([d.i, d.k, d.k === 'i' ? [d.v.sl, d.v.r, d.v.n, d.v.c] : d.v, r2(d.x), r2(d.z), d.x0, d.z0]);
    return { dp, day: Math.round(this.day * 1e4) / 1e4, pl, mb, cd: me ? me.cd.map(c => Math.max(0, r2(c - T))) : [], dc: me ? Math.max(0, r2(me.dashT - T)) : 0, pc: me ? Math.max(0, r2(me.potT - T)) : 0, wx: this.E.wx, ...(me ? this.E.view(me) : { ev: [], ac: [] }), ch: me && me.chal ? [me.chal.id, me.chal.n, Math.ceil(me.chal.e - T)] : null };
  }
  priv(id) { const p = this.pl[id]; if (!p) return null; const T = this.trades.find(t => t.a === id || t.b === id); let tr = null; if (T) { const o = T.a === id ? T.b : T.a, x = T.o[o]; tr = { with: this.pl[o].v.name, me: T.o[id], you: { it: x.it.map(i => this.pl[o].v.bag.find(b => b.id === i)).filter(Boolean), m: x.m, g: x.g }, ok: !!T.ok[id], yok: !!T.ok[o], v: T.v || 0 }; } return { v: p.v, tr, nodes: this.nodes.map((n, i) => n > this.t ? i : -1).filter(i => i >= 0) }; }
}
