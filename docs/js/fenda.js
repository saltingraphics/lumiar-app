// A mecânica do Abismo na simulação: gotas de luz, lâmpadas, broto, descida, horta, mesa da seiva e prêmios com influência.
import { noPant } from './pantano.js'; import { est } from './missoes.js'; import { brotoDe, semDe, origem, fazB, nivelB, premioB, limpaB, noAbismo, COVAS, PRAGA, GUARDA, SITIO, LUZL, NINHO, NCOR, CANT, MESA, BAUV, VOLTAM, SEM, SEMT, CORS, estadoC, faseC, agora } from './abismo.js';
import { AR, area } from './areas.js'; import { solve } from './terrain.js'; import { mkItem, QUESTS, LVM, CAMPS } from './data.js'; import { mapaV, mapaF } from './balanco.js'; import { rndOrbe, ARCA_ON } from './mapas.js'; import { raro } from './ia.js'; import { rndRune } from './runas.js'; import { SEIVA, ORBI, migra } from './itens.js'; import { espacos, MOCHILA, nId } from './pilha.js';
const S = Math.sin, K = Math.cos, hyp = Math.hypot, R = Math.random, r2 = n => Math.round(n * 100) / 100, tem = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), um = L => L[R() * L.length | 0];
const mais = (v, k, n) => v.mats[k] = Math.min(9999, (v.mats[k] || 0) + n);
// seiva por raridade da semente
const SEI = [0, 4, 6, 9, 15, 24], DESC = 150;
export const FENDA = {
  // O broto leva no nome o lugar de onde caiu: tier e perigos do mapa, ou o nível do chão
  broto(k, m) { const P = m && this.doMapa(m); return 's_' + (P ? fazB(k, P.t, 0, this.mapa.bm) : m && m.sd ? fazB(k, m.sd.t, m.sd.lv, m.sd.m) : fazB(k, 0, nivelB(m ? m.lv : 15))); },
  feNova() { const a = this.fe ? this.fe.s : -1; let s = R() * 3 | 0; if (s === a) s = (s + 1) % 3; return this.fe = { s, l: 0, t: 0, k: '' }; },
  // Sorteia os moradores do lugar antes de povoar
  feSorteia(k) { const A = AR[k]; if (!A.cpo) A.cpo = A.cp.map(c => [...c]); A.cp = A.cpo.map(c => [c[0] === '?' ? um(PRAGA) : c[0], ...c.slice(1)]); if (COVAS.includes(k)) { const L = GUARDA.filter(g => g !== this.feU); this.feU = um(L); A.ch = [A.ch[0], A.ch[1], this.feU]; } },
  genteP() { return Object.values(this.pl).filter(p => noPant(p.x, p.z)); },
  // Nível das plantas do pântano: o do lugar, ou perto do mais fraco de quem está lá
  pnNivel(lv) { const G = this.genteP(); return lv + (G.length ? Math.max(0, Math.min(84, Math.min(...G.map(p => p.v.lv)) - 13)) : 0); },
  // Quem chega muito mais forte encontra plantas à altura: as que estão longe e quietas trocam de lugar com outras
  pnTick() {
    if (this.t < (this.pnT || 0)) return; this.pnT = this.t + 3; const G = this.genteP(); if (!G.length) return;
    for (const m of [...this.mb.values()]) { if (!m.pn || m.ci < 0 || m.by.size || m.tg || G.some(p => hyp(p.x - m.x, p.z - m.z) < 26)) continue; const c = CAMPS[m.ci], w = this.pnNivel(c.lv); if (Math.abs(m.lv - w) < 7) continue; this.mb.delete(m.i); this.spawn(c, m.ci); }
  },
  fePraga() { return um(PRAGA); }, feRonda() { return um(GUARDA); },
  feChefe(m, lv) { if (m.k === 'micon') { const f = lv / 20; m.mh = m.hp = Math.round(m.hp * Math.pow(Math.max(1, f), 1.85)); m.at *= Math.pow(Math.max(1, f), 1.1); } else { const np = 1 + (Math.max(1, this.gente(m.lug).length) - 1) * .5; m.nm = m.d.n; m.mh = m.hp = Math.round(m.d.hp * (1 + (lv - 1) * (lv > 50 ? .235 : .2)) * 6.2 * np); } },
  // ---------- a fenda ----------
  feTick() {
    this.pnTick(); const F = this.fe, G = this.genteP(); if (F && F.t && this.t > F.t) { this.emit('fx', 'murcha', r2(SITIO[F.s].x), r2(SITIO[F.s].z)); this.feNova(); if (G.length) this.emit('msg', 'O broto murchou. A terra rachou em outro lugar.'); }
    if (this.nt && this.t > this.nt) this.nt = 0;
    for (const p of this.gente('horta')) if (p.col && ![...this.mb.values()].some(m => m.col === p.i)) this.feColheu(p);
    for (const p of Object.values(this.pl)) if (p.col && area(p.x) !== 'horta') { p.v.hz[p.col.i] = [p.col.k, 3, 0, 0]; p.col = null; for (const m of [...this.mb.values()]) if (m.col === p.i) { this.mb.delete(m.i); this.emit('die', m.i, m.k, r2(m.x), r2(m.z)); } this.dirty.add(p.i); this.tell(p, 'msg', 'A colheita voltou para dentro da terra. Tente de novo.'); }
  },
  feLamp(p, i) {
    const F = this.fe || this.feNova(), P = SITIO[F.s], L = P.l[i], v = p.v; if (!L || F.t || F.l & 1 << i || !noPant(p.x, p.z) || !this.near(p, L.x, L.z, 4)) return; if ((v.mats.luzv || 0) < LUZL) return this.tell(p, 'msg', `A lâmpada pede ${LUZL} Gotas de Luz. As plantas do pântano carregam.`);
    v.mats.luzv -= LUZL; if (!v.mats.luzv) delete v.mats.luzv; F.l |= 1 << i; this.dirty.add(p.i); this.tell(p, 'ok', 'tree'); this.emit('lampada', r2(L.x), r2(L.z), i); this.quest(p, 'lamp'); this.feRecua(p, L.x, L.z, 15);
    if (F.l === 7) { this.at(1.1, () => { this.feRecua(p, P.x, P.z, 24); this.emit('broto', r2(P.x), r2(P.z)); }); const L = COVAS.filter(k => !this.gente(k).length && !(this.mapa && this.mapa.cv === k)); F.k = um(L.length ? L : COVAS); if (L.length && this.lug[F.k]) this.fecha(F.k); F.t = this.t + DESC; this.emit('msg', 'A terra abriu. O broto fica de pé por 2 minutos e meio: salte!'); } else this.emit('msg', `${F.l.toString(2).split('1').length - 1} de 3 lâmpadas acesas.`);
  },
  // A luz antiga empurra as plantas para longe e deixa todas tontas
  feRecua(p, x, z, r) { for (const m of [...this.mb.values()]) { const dx = m.x - x, dz = m.z - z, d = hyp(dx, dz) || 1; if (d > r || !m.d.ab || m.chefe) continue; m.kx = dx / d * 22; m.kz = dz / d * 22; m.stunT = Math.max(m.stunT, this.t + 2.4); m.st = m.st > 1 ? 1 : m.st; m.tt = this.t; this.hit(p, m, 1.2, 'luz', { x: 1, srv: 1 }); } },
  feMenu(p, a) {
    const v = p.v, k = a.t, pt = noPant(p.x, p.z), lg = area(p.x), F = this.fe; if (!noAbismo(p.x) && !pt && k !== 'orbi') return false;
    if (k === 'lamp') { if (!p.down) this.feLamp(p, a.i | 0); return true; }
    if (k === 'broto') { if (F && F.t && pt && !p.down && this.near(p, SITIO[F.s].x, SITIO[F.s].z, 5)) { p.fs = F.s; this.emit('fx', 'engole', r2(p.x), r2(p.z)); this.tell(p, 'queda'); const q = F.k; this.at(.9, () => { if (this.pl[p.i] === p && noPant(p.x, p.z)) this.vai(p, q); }); } return true; }
    if (k === 'trono') { if (!pt || p.down || !this.near(p, NINHO.x, NINHO.z, 5)) return true; if (!this.nt && !this.gente('ninhom').length) { if ((v.mats.corv || 0) < NCOR) return this.tell(p, 'msg', `O chão respira, mas não abre. Faltam ${NCOR - (v.mats.corv || 0)} Corações Enraizados.`), true; v.mats.corv -= NCOR; if (!v.mats.corv) delete v.mats.corv; this.dirty.add(p.i); if (this.lug.ninhom) this.fecha('ninhom'); this.nt = this.t + 120; this.emit('msg', `${v.name} pôs três corações na terra. O Trono de Raízes está aberto.`); } p.fs = -1; this.tell(p, 'queda'); this.at(.9, () => { if (this.pl[p.i] === p && noPant(p.x, p.z)) this.vai(p, 'ninhom'); }); return true; }
    if (lg !== 'horta') return false; const i = a.i | 0, C = CANT[i], perto = C && this.near(p, C.x, C.z, 3.6) && !p.down;
    if (k === 'plantar') { if (perto && !v.hz[i] && typeof a.k === 'string' && limpaB(a.k) === a.k && v.mats['s_' + a.k] > 0) { if (!--v.mats['s_' + a.k]) delete v.mats['s_' + a.k]; v.hz[i] = [a.k, 0, 0, 0]; this.emit('fx', 'planta', C.x, C.z); this.quest(p, 'planta'); this.dirty.add(p.i); this.tell(p, 'ok', 'node'); } return true; }
    if (k === 'regar') { const q = v.hz[i]; if (perto && q && estadoC(q) === 1) { q[1] = faseC(q); q[2] = agora() + SEMT[semDe(q[0]).t].T; q[3] = 1; this.emit('fx', 'rega', C.x, C.z); this.dirty.add(p.i); this.tell(p, 'ok', 'node'); } return true; }
    if (k === 'colher') { const q = v.hz[i]; if (!perto || !q || estadoC(q) !== 3) return true; if (p.col) return this.tell(p, 'msg', 'Termine a colheita que já estourou.'), true; const s = semDe(q[0]), T = SEMT[s.t], O = origem(q[0]), kb = brotoDe(q[0]), lv = O.t ? LVM(O.t) : O.lv || Math.max(12, v.lv), md = O.m, mais5 = md.includes('horda') ? 1.5 : 1, g = s.t > 3; p.col = { i, k: q[0], t: this.t }; v.hz[i] = 0; this.emit('ovo', C.x, C.z, CORS[s.c].c, s.t); this.dirty.add(p.i); const nasce = (kk, n, ch) => { for (let j = 0; j < n; j++) { const a = j / n * 6.283 + R(), o = solve({ x: C.x + S(a) * 2.6, z: C.z + K(a) * 2.6 }, .6), m = this.spawn({ k: kk, x: o.x, z: o.z, r: .1, lv, cria: 1 }, -1, o.x, o.z); m.lug = 'horta'; m.sd = O; m.ms = md; if (O.t) { m.vm *= mapaV(O.t); m.mh = m.hp = Math.round(m.hp * mapaV(O.t)); m.at *= mapaF(O.t); } this.aplica(m, md); m.col = p.i; m.tg = p.i; m.ag = this.t; m.stunT = this.t + .9; m.keep = 1; if (ch) { m.mh = m.hp = Math.round(m.hp * (s.t > 4 ? 6 : 4.5)); m.at *= 1.35; m.rk = 2; m.md = []; m.nm = m.d.n; } else if (R() < (md.includes('raros') ? .45 : .12)) raro(this, m, 1); this.emit('fx', 'pop', r2(m.x), r2(m.z)); } }; p.col.nasce = 1; this.at(.55, () => { if (!p.col) return; if (g) { nasce(kb, 1, 1); nasce(um(PRAGA), Math.round((s.t > 4 ? 4 : 3) * mais5)); } else nasce(kb, Math.round((T.n0 + (R() < .4 ? 1 : 0)) * mais5)); p.col.nasce = 0; }); return true; }
    if (k === 'seiva') { const Q = tem(SEIVA, a.r) && SEIVA[a.r], it = [...v.bag, ...Object.values(v.eq)].find(i => i && i.id === a.id); if (!Q || !it || !this.near(p, MESA.x, MESA.z, 6)) return true; if (est(v, 'mata')[0] < 5) return this.tell(p, 'msg', 'A Mesa da Seiva ainda está presa com a Raiz-Mãe, dentro da fenda.'), true; migra(it); if (!Q.pode(it, v.lv)) return this.tell(p, 'msg', 'Esta receita não serve nesta peça agora.'), true; if (Object.keys(Q.c).some(m => (v.mats[m] || 0) < Q.c[m])) return this.tell(p, 'msg', 'Falta seiva. Colha mais na horta.'), true; for (const m in Q.c) { v.mats[m] -= Q.c[m]; if (!v.mats[m]) delete v.mats[m]; } const f = Q.usa(it, R, v.lv, v.cls); this.recalc(p); this.quest(p, 'seiva'); this.emit('fx', 'seiva', MESA.x, MESA.z); this.tell(p, 'orbi', it.id, typeof f === 'string' ? f : Q.n + ' feito.'); this.dirty.add(p.i); this.tell(p, 'ok', 'forge'); return true; }
    if (k === 'bauv') { if (!this.near(p, BAUV.x, BAUV.z, 5) || v.nc < 6) return true; v.nc -= 6; this.emit('fx', 'luz', BAUV.x, BAUV.z); this.fePremio(p, BAUV.x, BAUV.z + 2, 4, 1); this.dirty.add(p.i); this.tell(p, 'ok', 'tree'); return true; }
    return false;
  },
  // ---------- prêmios ----------
  arcaAberta(v) { return ARCA_ON && v.qi >= QUESTS.length; },
  itemAb(lv, r, cls, sl) { return mkItem(Math.max(1, Math.min(99, lv)), r, cls, sl, Math.random, undefined, undefined, 1); },
  fePremio(p, x, z, t, bau, O) {
    const v = p.v, lv = O && (O.t ? LVM(O.t) : O.lv) || v.lv, bo = O ? 1 + premioB(O) / 100 : 1, L = { g: Math.round((50 + lv * 7) * t * (bau ? 2 : .7) * bo), m: [['mini', bau ? 2 : 1]], i: [], r: [] }; if (!bau && !(R() < [0, 0, .06, .16, .5, 1][t])) L.m = [];
    const s = (1 + (p.c.colhe || 0) / 100) * bo; for (let i = 0; i < (bau ? 3 : 1); i++) if (R() < (.28 + t * .13) * s) L.m.push([rndOrbe(R, this.arcaAberta(v)), 1]); if (R() < (bau ? .5 : t * .02)) L.m.push(['oAby', 1]);
    if (bau || R() < (.1 + t * .13) * Math.sqrt(bo)) { const q = R() / bo; L.i.push(this.itemAb(lv, bau ? (q < .1 ? 4 : q < .4 ? 3 : 2) : q < .012 * t ? 4 : q < .045 * t ? 3 : q < .4 ? 2 : 1, v.cls)); } if (R() < .05 * t * bo) L.r.push(rndRune(lv, R, v.cls)); this.scatter(p, x, z, L, 1);
  },
  feColheu(p) { if (p.col.nasce || this.t - p.col.t < 1.2) return; const q = p.col, s = semDe(q.k), O = origem(q.k), C = CANT[q.i], v = p.v; p.col = null; const n = Math.round(SEI[s.t] * (1 + premioB(O) / 100) * (O.m.includes('seivosa') ? 1.4 : 1) * (1 + (p.c.colhe || 0) / 100) * (.85 + R() * .35)); this.scatter(p, C.x, C.z, { m: [[CORS[s.c].m, n], ...(R() < (O.m.includes('fertil') ? .9 : .45) ? [[R() < .8 ? 's_' + q.k : q.k.includes('@') ? 's_' + fazB(um(Object.keys(SEM).filter(k => SEM[k].t <= s.t + 1)), O.t, O.lv, O.m) : 's_' + um(Object.keys(SEM).filter(k => SEM[k].t <= s.t + 1)), 1]] : [])] }, .6); this.fePremio(p, C.x, C.z, s.t, 0, O); v.nc = Math.min(99, v.nc + 1); this.emit('colheu', C.x, C.z, CORS[s.c].c); this.quest(p, 'colhe'); this.dirty.add(p.i); },
  // Toda planta derrubada: gota de luz na mata, broto em qualquer lugar
  feCai(p, m, L) {
    if (!m.d.ab || m.d.still || m.col) return; const s = SEM[m.k], c = 1 + (p.c.colhe || 0) / 100; if (m.pn && R() < (m.rk ? 1 : .55)) L.m.push(['luzv', m.rk ? 2 : 1]); if (s && R() < SEMT[s.t].ch * c * (m.minion ? .3 : 1)) L.m.push([this.broto(m.k, m), 1]);
    if (m.abg) { const v = p.v; L.m.push(['corv', 1], [this.broto(tem(SEM, m.k) ? m.k : 'dion', m), 2], ['mini', 1]); if (R() < .25) L.m.push(['oAby', 1]); L.i.push(this.itemAb(m.lv, R() < .12 ? 4 : R() < .4 ? 3 : 2, v.cls)); }
    for (const i of L.i) if (R() < .4 && !i.uq) Object.assign(i, this.itemAb(i.lv, i.r, p.v.cls, i.sl), { id: i.id });
  },
  // Guardião vencido: coração, influência e o passo da história
  feGuardiao(m, G) {
    const F = this.fe; if (F && F.t && F.k === m.lug) F.t = Math.min(F.t, this.t + 25);
    for (const p of G) { const v = p.v, mc = m.k === 'micon', L = { g: Math.round((120 + v.lv * 16) * (mc ? 3 : 1)), m: [], i: [], r: [] }; if (!mc) L.m.push(['corv', 1], [this.broto(tem(SEM, m.k) ? m.k : 'dion', m), 1]); else { L.m.push(['mini', 3], ['oAby', 1]); for (let i = 0; i < 2; i++) L.m.push([this.broto(um(GUARDA), m), 1]); L.r.push(rndRune(v.lv, R, v.cls)); }
      const q = R(); L.i.push(this.itemAb(m.lv, mc ? (q < .35 ? 4 : 3) : q < .05 ? 4 : q < .25 ? 3 : 2, v.cls)); L.m.push([rndOrbe(R, this.arcaAberta(v)), 1]); if (R() < (mc ? .8 : .12)) L.m.push(['oAby', 1]); this.scatter(p, m.x, m.z, L, m.d.r); if (!mc) this.quest(p, 'fenda'); this.dirty.add(p.i); }
  },
  // Ganchos dos atributos do Abismo
  feBate(p, m, d) { const c = p.c; if (c.pven && R() * 100 < c.pven && d > 0) { m.vD = Math.max(m.vT > this.t ? m.vD : 0, d * .11 * (1 + (c.eveneno || 0) / 100)); m.vT = this.t + 4; m.vBy = p.i; } },
  feMata(p, m) { const c = p.c; if (c.nuvem && R() * 100 < c.nuvem) { this.ar.push({ o: p.i, x: m.x, z: m.z, r: 2.6, m: .5, el: 'veneno', n: this.t + .3, dt: .5, e: this.t + 3, opt: { x: 1, srv: 1 } }); this.emit('area', 'esporo', r2(m.x), r2(m.z), 2.6, 3); } if (c.semea && R() * 100 < c.semea) for (let i = 0; i < 4; i++) this.proj(p, 'caco', m.x, m.z, i * 1.571 + R(), { sp: 15, l: .6, m: .8, r: .45, el: 'veneno', kb: .3, home: 1, x: 1, srv: 1 }); },
  // Orbe em item: a mesma bolsa de orbes dos mapas
  orbi(p, a) { const v = p.v, O = tem(ORBI, a.o) && ORBI[a.o], it = [...v.bag, ...Object.values(v.eq)].find(i => i && i.id === a.id); if (!O || !it || !(v.mats[a.o] > 0)) return; migra(it); if (!O.pode(it)) return this.tell(p, 'msg', it.x ? 'O Véu já selou este item.' : it.ve ? 'Escolha antes o atributo velado.' : 'Esta orbe não serve neste item agora.'); if (a.o === 'oEsp' && espacos(v) >= MOCHILA) return this.tell(p, 'msg', 'Abra um espaço na mochila para o reflexo.'); const f = O.usa(it, R); if (!f) return this.tell(p, 'msg', 'Nada coube.'); if (a.o === 'oEsp') v.bag.push({ ...JSON.parse(JSON.stringify(it)), id: nId(), ru: [], x: 1 }); if (!--v.mats[a.o]) delete v.mats[a.o]; this.recalc(p); this.tell(p, 'orbi', it.id, f); this.tell(p, 'ok', 'forge'); this.dirty.add(p.i); },
  feView(me, k) { const pt = me && !k && noPant(me.x, me.z), F = this.fe || (pt ? this.feNova() : null); return pt ? { fe: [F.s, F.l, F.t ? Math.max(1, Math.ceil(F.t - this.t)) : 0, this.nt || this.gente('ninhom').length ? 1 : 0] } : k === 'horta' ? { fe: [me.col ? me.col.i : -1] } : {}; },
};
