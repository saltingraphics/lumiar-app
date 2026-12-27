// Masmorras dos chefes, ilha, Arca, mapas e baú. Tudo que a simulação precisa para esses lugares.
import { VAREAS } from './vale.js';
import { AR, PORTAS, ARCA, BAUS, area, sd, abreMapa, BIOMAS, borda } from './areas.js'; import { PECA, NPECA, AMPLIA, montaEsc, porqueNao, limpaEsc, chegam, ondeMora } from './esconde.js'; import { usaOrbe, rndOrbe, bandos, faixa, ALTAR, MMOD } from './mapas.js';
import { WAYS, SPOT, ZLV, NPCS, solve } from './terrain.js';
import { MOBS, QILHA, QPERG, LVM, NBAU, NPERG, PMAX, mkPerg, mkItem, pergB, sellV, QUESTS, ORBES } from './data.js';
import { raro, ataca } from './ia.js'; import { rndRune } from './runas.js'; import { pontos, est } from './missoes.js'; import { PROV, VOLTA } from './provacao.js';
const hyp = Math.hypot, R = Math.random, r2 = n => Math.round(n * 100) / 100;
export const LUG = { ...PROV,
  // Os amigos moram na ilha de quem está na tela: a posição sai da arrumação do dono
  pertoDe(p, k, r) { const n = NPCS[k]; if (!n) return false; if (!n.esc) return this.near(p, n.x, n.z, r); const d = this.pl[this.dono], w = d && d.v.esc && area(p.x) === 'ilha' && ondeMora(d.v.esc.l, k); return !!w && this.near(p, w.x, w.z, r); },
  amigos(p) { const v = p.v; if (!v.esc) return; if (chegam(v.esc, v.qi)) { this.dirty.add(p.i); if (this.dono === p.i) this.mudaEsc(p); } },
  gente(k) { return Object.values(this.pl).filter(p => p.x > 700 && area(p.x) === k); },
  povoa(k) {
    const A = AR[k], L = this.lug[k] = { on: 1, vz: this.t, n: 0, chefe: 0, feito: 0, sai: null }, Z = ZLV[k], M = k === 'mapa' ? this.mapa : null, z = [...A.cp.map(c => c[2])], z0 = Math.max(...z), z1 = Math.min(...z), PL = k === 'provacao' ? this.provLv() : 0, SB = this.sobe(k), lvA = q => PL ? PL : M ? LVM(M.p.t) : SB + Math.round(Z[0] + (Z[1] - Z[0]) * (z0 === z1 ? 1 : (z0 - q) / (z0 - z1))), md = M ? M.p.m : [], np = 1 + (Math.max(1, this.gente(k).length) - 1) * .45;
    const cria = (kk, x, z, r, lv, ch) => { const m = this.spawn({ k: kk, x: A.x + x, z: A.z + z, r, lv, cria: 1 }, -1); m.lug = k; if (!ch) m.mh = m.hp = Math.round(m.hp * np); if (md.includes('vida')) m.mh = m.hp = Math.round(m.hp * 1.4); if (md.includes('dano')) m.at *= 1.25; if (md.includes('veloz')) m.d = { ...m.d, sp: m.d.sp * 1.2 }; if (md.includes('duro')) m.d = { ...m.d, df: 1 - (1 - (m.d.df || 0)) * .8 }; L.n++; return m; };
    for (const [kk, x, z, r, n] of A.cp) for (let i = 0; i < Math.round(n * (M ? 1 + bandos(M.p) / 100 : 1)); i++) { const m = cria(kk, x, z, r, lvA(z)); if (R() < (md.includes('raros') ? .26 : .12)) raro(this, m, 1); }
    if (md.includes('unico')) { const c = A.cp[A.cp.length / 2 | 0]; raro(this, cria(c[0], c[1], c[2], 2, lvA(c[2])), 2); }
    if (!A.ch) return; for (let i = 0; i < (md.includes('gemeo') ? 2 : 1); i++) { const m = cria(A.ch[2], A.ch[0] + (i ? 4 : 0), A.ch[1], .1, lvA(z1), 1); m.chefe = 1; L.chefe++; if (PL) { m.mh = m.hp = Math.round(m.hp * Math.pow(PL / 30, 1.75)); m.at *= Math.pow(PL / 30, 1.15); } if (!m.d.boss) { raro(this, m, 2); m.mh = m.hp = Math.round(m.hp * 2.6 * np); m.d = { ...m.d, r: m.d.r * 1.15, elite: 1 }; } }
    for (const [x, z, kk] of A.chs || []) { cria(kk, x, z, .1, lvA(z1), 1).chefe = 1; L.chefe++; }
  },
  lugares(dt) {
    if (this.t < (this.lgT || 0)) return; this.lgT = this.t + .5; { const G = this.gente('ilha'); if (!G.length) this.dono = ''; else if (!this.dono) this.recebe(G[0]); } for (const k in AR) { if (k === 'ilha') continue; const L = this.lug[k], G = this.gente(k); if (G.length) { if (!L || !L.on) { if (k !== 'mapa' || this.mapa) this.povoa(k); } else { L.vz = this.t; if (k === 'vale') this.voltam(L); } if (k === 'mapa') this.perigos(G, L); } else if (L && L.on && this.t - L.vz > (k === 'mapa' ? 240 : 45)) this.fecha(k); }
  },
  // O vale é grande e aberto: um bando novo aparece longe de todo mundo quando outro some
  // No Vale de Yokaria os yokais acompanham quem chega mais forte, até 14 níveis acima (vale o mais fraco do grupo)
  sobe(k) { const G = VAREAS[k] ? this.gente(k) : []; return G.length ? Math.max(0, Math.min(14, Math.min(...G.map(p => p.v.lv)) - ZLV[k][0] - 1)) : 0; },
  voltam(L) { if (this.t < (L.vT ??= this.t + 50)) return; L.vT = this.t + 22; const A = AR.vale, q = A.cp.filter(([, x, z]) => !this.gente('vale').some(p => hyp(p.x - A.x - x, p.z - A.z - z) < 26) && ![...this.mb.values()].some(m => m.lug === 'vale' && hyp(m.hx - A.x - x, m.hz - A.z - z) < 2)); if (!q.length) return; const [k, x, z, r, n] = q[R() * q.length | 0], Z = ZLV.vale; for (let i = 0; i < n; i++) { const m = this.spawn({ k, x: A.x + x, z: A.z + z, r, lv: this.sobe('vale') + Math.round(Z[0] + (Z[1] - Z[0]) * (36 - z) / 88), cria: 1 }, -1); m.lug = 'vale'; L.n++; if (R() < .1) raro(this, m, 1); } },
  // Perigos que agem sozinhos enquanto o grupo está dentro do mapa
  perigos(G, L) {
    if (!this.mapa || !L) return; const M = this.mapa, md = M.p.m, viva = G.filter(p => !p.down); if (md.includes('leve')) for (const p of G) this.buff(p, 'vel', 12, 2); if (!viva.length || L.feito) return; const lv = LVM(M.p.t), falso = { x: 0, z: 0, at: (12 + lv * 1.5), md: [], mh: 1, hp: 1 };
    if (md.includes('veio') && this.t > (M.vT || 0)) { M.vT = this.t + 5.5; for (const p of viva) { const x = p.x, z = p.z; this.tele(x, z, 2.6, 1.15); this.at(1.15, () => { this.emit('fx', 'pilar', r2(x), r2(z), 'alma'); ataca(this, falso, x, z, 2.6, falso.at * 1.5, {}); }); } }
    if (md.includes('cacador') && this.t > (M.cT ??= this.t + 20)) { M.cT = this.t + 45; if (![...this.mb.values()].some(m => m.caca)) { const p = viva[R() * viva.length | 0], a = R() * 6.283, q = solve({ x: p.x + Math.sin(a) * 9, z: p.z + Math.cos(a) * 9 }, .6), m = this.spawn({ k: 'lobso', x: q.x, z: q.z, r: .1, lv: lv + 2, cria: 1 }, -1); m.lug = 'mapa'; m.caca = 1; L.n++; raro(this, m, 1); m.nm = 'A Sombra que Caça'; m.tg = p.i; m.ag = this.t; m.st = 1; this.emit('fx', 'some', q.x, q.z, 'sombra'); this.emit('msg', 'A sombra encontrou o seu rastro.'); } }
  },
  abreCoisa(p, i) { // baú ou altar do mapa, uma vez só para o grupo
    const M = this.mapa, o = M && AR.mapa.co && AR.mapa.co[i]; if (!o || M.ab & 1 << i || area(p.x) !== 'mapa' || !this.near(p, o.x, o.z, 4)) return; M.ab |= 1 << i; const G = this.gente('mapa').filter(q => this.near(q, o.x, o.z, 45)), P = M.p, lv = LVM(P.t);
    if (o.k === 'altar') { const A = ALTAR[o.v]; for (const q of G) { this.buff(q, A.k, A.v, 60); this.heal(q, q.c.hp * .5); this.tell(q, 'msg', `${A.n}: ${A.d} por 1 minuto.`); } this.emit('fx', 'luz', r2(o.x), r2(o.z)); return; }
    this.emit('fx', 'luz', r2(o.x), r2(o.z)); const b = 1 + pergB(P) / 100; for (const q of G) { const L = { g: Math.round((60 + lv * 9) * b), m: [['po', 2 + faixa(P.t)]], i: [], r: [] }; if (R() < .45 * b) L.m.push([rndOrbe(), 1]); if (R() < .75) { const s = R() / Math.sqrt(b); L.i.push(mkItem(Math.min(99, lv), s < .012 ? 4 : s < .09 ? 3 : s < .4 ? 2 : 1, q.v.cls)); } if (R() < .12 * b) L.r.push(rndRune(lv, R, q.v.cls)); this.scatter(q, o.x, o.z + 1.2, L, .8); if (R() < .16 * b) this.solta(q, { x: o.x, z: o.z }, mkPerg(P.t + (R() < .3 ? 1 : 0))); this.dirty.add(q.i); }
  },
  // O Esconderijo na tela é de quem chegou primeiro; os outros entram como visita
  recebe(p) { this.dono = p.i; this.mudaEsc(p); },
  mudaEsc(p) { const v = p.v; v.esc = v.esc || limpaEsc(); montaEsc(v.esc.l, v.esc.t); this.revE = (this.revE || 0) + 1; for (const q of this.gente('ilha')) this.falaEsc(q); this.dirty.add(p.i); },
  falaEsc(q) { const p = this.pl[this.dono]; if (p) this.tell(q, 'esc', p.i, this.revE, p.v.name, p.v.esc.l, p.v.esc.t, p.v.itm); },
  arruma(p, a) {
    const v = p.v, e = v.esc, k = a.t; if (this.dono !== p.i || area(p.x) !== 'ilha' || !e) return; const nn = id => e.l.filter(q => q[0] === id).length, fim = () => this.mudaEsc(p);
    if (k === 'esx') { const m = AMPLIA[e.t]; if (!m || v.gold < m.g) return; v.gold -= m.g; e.t++; this.tell(p, 'msg', `${m.n} aberto. Sua ilha cresceu.`); return fim(); }
    if (k === 'est') { for (const q of e.l) if (!PECA[q[0]].fixa) e.e[q[0]] = Math.min(99, (e.e[q[0]] || 0) + 1); e.l = e.l.filter(q => PECA[q[0]].fixa); return fim(); }
    if (k === 'esg') { const q = e.l[a.i | 0]; if (!q || PECA[q[0]].fixa) return; e.l.splice(a.i | 0, 1); e.e[q[0]] = Math.min(99, (e.e[q[0]] || 0) + 1); return fim(); }
    if (k !== 'esp' || !Array.isArray(a.q)) return; const i = Number.isInteger(a.i) ? a.i : -1, id = a.q[0], c = Object.prototype.hasOwnProperty.call(PECA, id) && PECA[id]; if (!c) return; const L = limpaEsc({ l: [a.q] }).l.find(q => q[0] === id); if (!L || porqueNao(id, L[1], L[2], L[4])) return fim();
    if (i >= 0) { if (!e.l[i] || e.l[i][0] !== id) return fim(); e.l[i] = L; return fim(); } if (c.fixa || e.l.length >= NPECA || nn(id) >= c.mx || c.k && !v.kills[c.k] || c.z && !v.ways.some(w => w > 16)) return; if (e.e[id] > 0) { if (!--e.e[id]) delete e.e[id]; } else { if (v.gold < c.g) return; v.gold -= c.g; } e.l.push(L); fim();
  },
  fecha(k) { for (const m of [...this.mb.values()]) if (m.lug === k || (m.dono && area(m.x) === k)) this.mb.delete(m.i); this.lug[k] = null; if (k === 'mapa') { for (const p of this.gente('mapa')) this.vai(p, 'ilha'); this.mapa = null; } },
  caiu(m) { // morreu um monstro de masmorra ou mapa
    const L = m.lug && this.lug[m.lug]; if (!L) return; L.n--; if (m.lug === 'mapa' && this.mapa && this.mapa.p.m.includes('estouro') && !m.chefe) { const x = m.x, z = m.z, n = m.at; this.tele(x, z, 2.7, 1); this.at(1, () => { this.emit('fx', 'boom', r2(x), r2(z)); ataca(this, m, x, z, 2.7, n * 1.1); }); } if (!m.chefe || --L.chefe > 0) return; L.feito = 1; L.sai = m.lug === 'provacao' ? [3200, -59.5] : [r2(m.hx), r2(m.hz)]; if (m.lug === 'provacao') this.provVence(); const G = this.gente(m.lug); this.emit('limpo', m.lug, r2(m.hx), r2(m.hz)); if (m.lug === 'mapa' && this.mapa) { const P = this.mapa.p; for (const p of G) { this.stat(p, 'mapa'); p.v.st.mmax = Math.max(p.v.st.mmax || 0, P.t); const n = 1 + (R() < .5 + pergB(P) / 130 ? 1 : 0); for (let i = 0; i < 2 + (R() < pergB(P) / 90) + (P.m.includes('orbes') ? 1 : 0); i++) this.scatter(p, m.x, m.z, { m: [[rndOrbe(), 1]] }, 1.2); for (let i = 0; i < n; i++) this.solta(p, m, mkPerg(P.t + (i === 0 && R() < .62 ? 1 : R() < .3 ? -1 : 0))); this.dirty.add(p.i); } }
  },
  solta(p, m, g) { const a = R() * 6.283, q = solve({ x: m.x + Math.sin(a) * 1.8, z: m.z + Math.cos(a) * 1.8 }, .3), i = this.uid++; this.dp.set(i, { i, o: p.i, k: 'q', v: g, x: q.x, z: q.z, x0: r2(m.x), z0: r2(m.z), t: this.t }); },
  vai(p, k) { const A = AR[k]; if (!A) return; const q = solve({ x: A.x + A.ent[0] + (R() - .5) * 2, z: A.z + A.ent[1] - 1.5 }, .4); if (k === 'ilha') { if (!this.dono || !this.pl[this.dono] || !this.gente('ilha').length) this.recebe(p); } p.ride = false; p.a = Math.PI; this.warp(p, q.x, q.z); this.tell(p, 'lugar', k); },
  sai(p) { const k = area(p.x); if (!k) return; if (k === 'ilha') { const w = WAYS[p.wv ?? 0] || WAYS[0]; return this.warp(p, w.x + 1.6, w.z + 1.6); } if (k === 'mapa') return this.vai(p, 'ilha'); if (k === 'provacao') { this.tell(p, 'viagem', 0); return this.at(2, () => { if (this.pl[p.i] === p && area(p.x) === 'provacao') this.warp(p, VOLTA.x, VOLTA.z); }); } const o = PORTAS[k], q = solve({ x: o.x, z: o.z + 3.4 }, .4); this.warp(p, q.x, q.z); },
  ergue(p) { // cair dentro de uma área volta para a entrada; mapa tem um número de vidas
    const k = area(p.x); if (!k) return false; if (k === 'mapa' && this.mapa) { this.mapa.vidas--; if (this.mapa.vidas <= 0) { this.emit('msg', 'O mapa se fechou. O sonho cansou de esperar.'); this.fecha('mapa'); return true; } this.tell(p, 'msg', 'Restam ' + this.mapa.vidas + ' retornos neste mapa.'); } if (k === 'provacao') { this.provCai(p); return true; } this.vai(p, k); return true;
  },
  lugMenu(p, a, ok) {
    const v = p.v, k = a.t, near = (o, r = 4) => o && this.near(p, o.x, o.z, r), bau = BAUS.some(b => near(b, 5)), pi = v.perg.findIndex(q => q.id === a.id), P = v.perg[pi]; if (this.provMenu(p, a)) return true;
    if (k === 'ent') { const o = Object.prototype.hasOwnProperty.call(PORTAS, a.k) && PORTAS[a.k]; if (!near(o, 5) || p.down || (o.em || '') !== area(p.x)) return true; if (v.qi < o.q) this.tell(p, 'msg', 'A porta não responde. Ainda falta alguma coisa na história.'); else this.vai(p, a.k); return true; }
    if (k === 'sai') { const A = AR[area(p.x)], L = this.lug[area(p.x)]; if (A && (near({ x: A.x + A.ent[0], z: A.z + A.ent[1] }, 6) || (L && L.sai && near({ x: L.sai[0], z: L.sai[1] }, 6)))) this.sai(p); return true; }
    if (k === 'ilha') { const w = WAYS.findIndex(w => near(w, 6)); if (v.qi >= QILHA && w >= 0 && !p.down) { p.wv = w; this.vai(p, 'ilha'); } return true; }
    if (k === 'arca') { if (!P || !near(ARCA, 6) || v.qi < QILHA) return true; if (this.mapa && this.gente('mapa').length) { this.tell(p, 'msg', 'Já existe um mapa aberto com gente dentro. Entre pelo portal da Arca.'); return true; } if (this.mapa) this.fecha('mapa'); v.perg.splice(pi, 1); const sem = 1 + (R() * 1e9 | 0); this.mapa = { sem, p: P, vidas: 6, d: v.name, ab: 0 }; abreMapa(sem, P.b, P.t, P.m, P.f); this.lug.mapa = null; this.emit('arca', p.i, P.t, P.b); this.quest(p, 'arca'); ok(); return true; }
    if (k === 'entm') { if (this.mapa && near(ARCA, 6) && v.qi >= QPERG && !p.down) this.vai(p, 'mapa'); return true; }
    if (k === 'orbe') { if (!P || !Object.prototype.hasOwnProperty.call(ORBES, a.o) || !((v.mats[a.o] || 0) > 0)) return true; const f = usaOrbe(P, a.o); if (!f) { this.tell(p, 'msg', P.x ? 'Este pergaminho já foi selado pelo Véu.' : 'Esta orbe não serve neste pergaminho agora.'); return true; } v.mats[a.o]--; ok(f); return true; }
    if (k === 'mco') { if (!p.down) this.abreCoisa(p, a.i | 0); return true; }
    if (k === 'pgv') { if (P && Object.keys(NPCS).some(n => NPCS[n].vd && this.pertoDe(p, n, 6))) { v.perg.splice(pi, 1); v.gold += 40 + P.t * 25; ok(); } return true; }
    if (k === 'bg') { const i = v.bag.findIndex(q => q.id === a.id); if (bau && i >= 0) { if (v.bau.length >= NBAU) this.tell(p, 'msg', 'O baú está cheio.'); else { v.bau.push(v.bag.splice(i, 1)[0]); ok(); } } return true; }
    if (k === 'bt') { const i = v.bau.findIndex(q => q.id === a.id); if (bau && i >= 0) { if (v.bag.length >= 60) this.tell(p, 'msg', 'A mochila está cheia.'); else { v.bag.push(v.bau.splice(i, 1)[0]); ok(); } } return true; }
    if (k === 'bgt') { if (bau) { while (v.bag.length && v.bau.length < NBAU) v.bau.push(v.bag.shift()); ok(); } return true; }
    if (k === 'escq') { if (area(p.x) === 'ilha') this.falaEsc(p); return true; } if (['esp', 'esg', 'esx', 'est'].includes(k)) { this.arruma(p, a); return true; }
    if (k === 'itm') { if (Object.prototype.hasOwnProperty.call(BIOMAS, a.k)) { v.itm = a.k; ok(); if (this.dono === p.i) this.mudaEsc(p); } return true; }
    if (k === 'elmo') { v.elmo = v.elmo === 0 ? 1 : 0; ok(); return true; }
    if (k === 'ver' && a.z) { const q = pontos(v, this.day).find(q => q[0] === a.z && q[1] === (a.i | 0)); if (q && near({ x: q[2], z: q[3] }, 4)) { const e = est(v, q[0]); v.kz = { ...v.kz, [q[0]]: [e[0], e[1], e[2] | 1 << q[1]] }; this.tell(p, 'lerk', q[0], e[0], q[1]); this.emit('fx', 'luz', q[2], q[3]); this.quest(p, 'ver', q[0]); } return true; }
    if (k === 'ver') { const Q = QUESTS[v.qi], i = a.i | 0; if (Q && Q.t === 'ver' && Q.pts[i] && !(v.sel & 1 << i) && !(Q.seq && v.sel !== (1 << i) - 1) && near({ x: Q.pts[i][0], z: Q.pts[i][1] }, 4)) { v.sel |= 1 << i; this.tell(p, 'ler', v.qi, i); this.emit('fx', 'seal', Q.pts[i][0], Q.pts[i][1]); if (v.sel === (1 << Q.pts.length) - 1) v.sel = 0; this.quest(p, 'ver'); } return true; }
    return false;
  },
  mpV() { const M = this.mapa; return [M.sem, M.p.b, M.p.t, M.p.m, M.vidas, M.p.q || 0, M.ab || 0, M.p.f]; },
  lugView(me) { if (!me || !area(me.x)) return this.mapa && me ? { mp: this.mpV() } : {}; const k = area(me.x), L = this.lug[k]; return { ...(k === 'ilha' ? { es: [this.dono || '', this.revE || 0] } : {}), lg: [k, L ? L.n : 0, L && L.sai ? L.sai : 0, L ? L.feito : 0], ...(this.mapa ? { mp: this.mpV() } : {}) }; },
};
