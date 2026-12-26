// Masmorras dos chefes, ilha, Arca, mapas e baú. Tudo que a simulação precisa para esses lugares.
import { AR, PORTAS, ARCA, BAUS, area, sd, abreMapa, BIOMAS } from './areas.js';
import { WAYS, SPOT, ZLV, solve } from './terrain.js';
import { MOBS, QILHA, QPERG, LVM, NBAU, NPERG, PMAX, mkPerg, mkItem, pergB, selCost, sellV, QUESTS } from './data.js';
import { raro } from './ia.js'; import { PROV, VOLTA } from './provacao.js';
const hyp = Math.hypot, R = Math.random, r2 = n => Math.round(n * 100) / 100;
export const LUG = { ...PROV,
  gente(k) { return Object.values(this.pl).filter(p => p.x > 700 && area(p.x) === k); },
  povoa(k) {
    const A = AR[k], L = this.lug[k] = { on: 1, vz: this.t, n: 0, chefe: 0, feito: 0, sai: null }, Z = ZLV[k], M = k === 'mapa' ? this.mapa : null, z = [...A.cp.map(c => c[2])], z0 = Math.max(...z), z1 = Math.min(...z), PL = k === 'provacao' ? this.provLv() : 0, lvA = q => PL ? PL : M ? LVM(M.p.t) : Math.round(Z[0] + (Z[1] - Z[0]) * (z0 === z1 ? 1 : (z0 - q) / (z0 - z1))), md = M ? M.p.m : [], np = 1 + (Math.max(1, this.gente(k).length) - 1) * .45;
    const cria = (kk, x, z, r, lv, ch) => { const m = this.spawn({ k: kk, x: A.x + x, z: A.z + z, r, lv, cria: 1 }, -1); m.lug = k; m.fixo = 1; if (!ch) m.mh = m.hp = Math.round(m.hp * np); if (md.includes('vida')) m.mh = m.hp = Math.round(m.hp * 1.4); if (md.includes('dano')) m.at *= 1.25; if (md.includes('veloz')) m.d = { ...m.d, sp: m.d.sp * 1.2 }; L.n++; return m; };
    for (const [kk, x, z, r, n] of A.cp) for (let i = 0; i < Math.round(n * (md.includes('multid') ? 1.4 : 1)); i++) { const m = cria(kk, x, z, r, lvA(z)); if (R() < (md.includes('raros') ? .26 : .12)) raro(this, m, 1); }
    if (md.includes('unico')) { const c = A.cp[A.cp.length / 2 | 0]; raro(this, cria(c[0], c[1], c[2], 2, lvA(c[2])), 2); }
    if (!A.ch) return; for (let i = 0; i < (md.includes('gemeo') ? 2 : 1); i++) { const m = cria(A.ch[2], A.ch[0] + (i ? 4 : 0), A.ch[1], .1, lvA(z1), 1); m.chefe = 1; L.chefe++; if (PL) { m.mh = m.hp = Math.round(m.hp * Math.pow(PL / 30, 1.75)); m.at *= Math.pow(PL / 30, 1.15); } if (!m.d.boss) { raro(this, m, 2); m.mh = m.hp = Math.round(m.hp * 2.6 * np); m.d = { ...m.d, r: m.d.r * 1.15, elite: 1 }; } }
  },
  lugares(dt) {
    if (this.t < (this.lgT || 0)) return; this.lgT = this.t + .5; for (const k in AR) { if (k === 'ilha') continue; const L = this.lug[k], G = this.gente(k); if (G.length) { if (!L || !L.on) { if (k !== 'mapa' || this.mapa) this.povoa(k); } else L.vz = this.t; } else if (L && L.on && this.t - L.vz > (k === 'mapa' ? 240 : 45)) this.fecha(k); }
  },
  fecha(k) { for (const m of [...this.mb.values()]) if (m.lug === k || (m.dono && area(m.x) === k)) this.mb.delete(m.i); this.lug[k] = null; if (k === 'mapa') { for (const p of this.gente('mapa')) this.vai(p, 'ilha'); this.mapa = null; } },
  caiu(m) { // morreu um monstro de masmorra ou mapa
    const L = m.lug && this.lug[m.lug]; if (!L) return; L.n--; if (!m.chefe || --L.chefe > 0) return; L.feito = 1; L.sai = m.lug === 'provacao' ? [3200, -59.5] : [r2(m.hx), r2(m.hz)]; if (m.lug === 'provacao') this.provVence(); const G = this.gente(m.lug); this.emit('limpo', m.lug, r2(m.hx), r2(m.hz)); if (m.lug === 'mapa' && this.mapa) { const P = this.mapa.p; for (const p of G) { this.stat(p, 'mapa'); p.v.st.mmax = Math.max(p.v.st.mmax || 0, P.t); const n = 1 + (R() < .5 + pergB(P) / 130 ? 1 : 0); for (let i = 0; i < n; i++) this.solta(p, m, mkPerg(P.t + (i === 0 && R() < .62 ? 1 : R() < .3 ? -1 : 0))); this.dirty.add(p.i); } }
  },
  solta(p, m, g) { const a = R() * 6.283, q = solve({ x: m.x + Math.sin(a) * 1.8, z: m.z + Math.cos(a) * 1.8 }, .3), i = this.uid++; this.dp.set(i, { i, o: p.i, k: 'q', v: g, x: q.x, z: q.z, x0: r2(m.x), z0: r2(m.z), t: this.t }); },
  vai(p, k) { const A = AR[k]; if (!A) return; const q = solve({ x: A.x + A.ent[0] + (R() - .5) * 2, z: A.z + A.ent[1] - 1.5 }, .4); p.ride = false; p.a = Math.PI; this.warp(p, q.x, q.z); this.tell(p, 'lugar', k); },
  sai(p) { const k = area(p.x); if (!k) return; if (k === 'ilha') { const w = WAYS[p.wv ?? 0] || WAYS[0]; return this.warp(p, w.x + 1.6, w.z + 1.6); } if (k === 'mapa') return this.vai(p, 'ilha'); if (k === 'provacao') { this.tell(p, 'viagem', 0); return this.at(2, () => { if (this.pl[p.i] === p && area(p.x) === 'provacao') this.warp(p, VOLTA.x, VOLTA.z); }); } const o = PORTAS[k], q = solve({ x: o.x, z: o.z + 3.4 }, .4); this.warp(p, q.x, q.z); },
  ergue(p) { // cair dentro de uma área volta para a entrada; mapa tem um número de vidas
    const k = area(p.x); if (!k) return false; if (k === 'mapa' && this.mapa) { this.mapa.vidas--; if (this.mapa.vidas <= 0) { this.emit('msg', 'O mapa se fechou. O sonho cansou de esperar.'); this.fecha('mapa'); return true; } this.tell(p, 'msg', 'Restam ' + this.mapa.vidas + ' retornos neste mapa.'); } if (k === 'provacao') { this.provCai(p); return true; } this.vai(p, k); return true;
  },
  lugMenu(p, a, ok) {
    const v = p.v, k = a.t, near = (o, r = 4) => o && this.near(p, o.x, o.z, r), bau = BAUS.some(b => near(b, 5)), pi = v.perg.findIndex(q => q.id === a.id), P = v.perg[pi]; if (this.provMenu(p, a)) return true;
    if (k === 'ent') { const o = Object.prototype.hasOwnProperty.call(PORTAS, a.k) && PORTAS[a.k]; if (!near(o, 5) || p.down) return true; if (v.qi < o.q) this.tell(p, 'msg', 'A porta não responde. Ainda falta alguma coisa na história.'); else this.vai(p, a.k); return true; }
    if (k === 'sai') { const A = AR[area(p.x)], L = this.lug[area(p.x)]; if (A && (near({ x: A.x + A.ent[0], z: A.z + A.ent[1] }, 6) || (L && L.sai && near({ x: L.sai[0], z: L.sai[1] }, 6)))) this.sai(p); return true; }
    if (k === 'ilha') { const w = WAYS.findIndex(w => near(w, 6)); if (v.qi >= QILHA && w >= 0 && !p.down) { p.wv = w; this.vai(p, 'ilha'); } return true; }
    if (k === 'arca') { if (!P || !near(ARCA, 6) || v.qi < QILHA) return true; if (this.mapa && this.gente('mapa').length) { this.tell(p, 'msg', 'Já existe um mapa aberto com gente dentro. Entre pelo portal da Arca.'); return true; } if (this.mapa) this.fecha('mapa'); v.perg.splice(pi, 1); const sem = 1 + (R() * 1e9 | 0); this.mapa = { sem, p: P, vidas: 6, d: v.name }; abreMapa(sem, P.b); this.lug.mapa = null; this.emit('arca', p.i, P.t, P.b); this.quest(p, 'arca'); ok(); return true; }
    if (k === 'entm') { if (this.mapa && near(ARCA, 6) && v.qi >= QPERG && !p.down) this.vai(p, 'mapa'); return true; }
    if (k === 'sela') { if (!P || P.m.length >= 4 || !near(ARCA, 6)) return true; const c = selCost(P); if (v.gold < c.g || (v.mats.po || 0) < c.po) return true; v.gold -= c.g; v.mats.po -= c.po; let q; do q = mkPerg(1, 1).m[0]; while (P.m.includes(q)); P.m.push(q); ok('Pergaminho selado com mais um perigo.'); return true; }
    if (k === 'pgv') { if (P) { v.perg.splice(pi, 1); v.gold += 40 + P.t * 25; ok(); } return true; }
    if (k === 'bg') { const i = v.bag.findIndex(q => q.id === a.id); if (bau && i >= 0) { if (v.bau.length >= NBAU) this.tell(p, 'msg', 'O baú está cheio.'); else { v.bau.push(v.bag.splice(i, 1)[0]); ok(); } } return true; }
    if (k === 'bt') { const i = v.bau.findIndex(q => q.id === a.id); if (bau && i >= 0) { if (v.bag.length >= 60) this.tell(p, 'msg', 'A mochila está cheia.'); else { v.bag.push(v.bau.splice(i, 1)[0]); ok(); } } return true; }
    if (k === 'bgt') { if (bau) { while (v.bag.length && v.bau.length < NBAU) v.bau.push(v.bag.shift()); ok(); } return true; }
    if (k === 'itm') { if (Object.prototype.hasOwnProperty.call(BIOMAS, a.k)) { v.itm = a.k; ok(); } return true; }
    if (k === 'elmo') { v.elmo = v.elmo === 0 ? 1 : 0; ok(); return true; }
    if (k === 'ver') { const Q = QUESTS[v.qi], i = a.i | 0; if (Q && Q.t === 'ver' && Q.pts[i] && !(v.sel & 1 << i) && near({ x: Q.pts[i][0], z: Q.pts[i][1] }, 4)) { v.sel |= 1 << i; this.tell(p, 'ler', v.qi, i); this.emit('fx', 'seal', Q.pts[i][0], Q.pts[i][1]); if (v.sel === (1 << Q.pts.length) - 1) v.sel = 0; this.quest(p, 'ver'); } return true; }
    return false;
  },
  lugView(me) { if (!me || me.x < 700) return this.mapa && me ? { mp: [this.mapa.sem, this.mapa.p.b, this.mapa.p.t, this.mapa.p.m, this.mapa.vidas] } : {}; const k = area(me.x), L = this.lug[k]; return { lg: [k, L ? L.n : 0, L && L.sai ? L.sai : 0, L ? L.feito : 0], ...(this.mapa ? { mp: [this.mapa.sem, this.mapa.p.b, this.mapa.p.t, this.mapa.p.m, this.mapa.vidas] } : {}) }; },
};
