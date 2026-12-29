// Tela Profissões (tecla V): quanto falta para o próximo nível, a escada de metais, o prestígio e o que rende mais XP.
import { ic } from './icons.js'; import { jan } from './telas.js'; import { mil } from './lanterna.js'; import { OF, METAIS, PREST, metal, nMetal, precisa, LMAX, PEIXES, golpes, ritmo, chanceX } from './oficiolv.js'; import { MATS } from './data.js';
const pct = v => Math.round(v * 100) + '%';
function vira(k, o) { // o que muda no próximo metal
  if (o[0] >= LMAX) { const q = PREST[Math.min(PREST.length - 1, o[2])]; return o[2] ? `Prestígio ${o[2] + 1} pede ${mil(precisa(o))} de XP` : `O próximo passo é o Prestígio 1, de ${q[0]}`; } const m = nMetal(o[0]); if (m > 2) return 'No nível 100 começa o prestígio'; const [l, n] = METAIS[m + 1];
  if (k === 'pes') return `${n} no nível ${l}: ${MATS[PEIXES[m + 2][0]].n} começa a morder`; return `${n} no nível ${l}: ${golpes(l, 0, k)} golpes em vez de ${golpes(o[0], 0, k)} e mais 1 ${k === 'min' ? 'pedra' : 'tora'}`;
}
function cartao(q, v, k) {
  const o = v.of[k], I = OF[k], [mt, c] = metal(o), m = nMetal(o[0]), pr = o[2], mx = o[0] >= LMAX, nc = precisa(o), peixe = PEIXES.filter(p => o[0] >= p[2]).length;
  const dados = k === 'pes' ? [[mil(o[3]), I.mt], [peixe + ' de 5', 'espécies na água'], [pct(chanceX(o[0])), 'chance de peixe extra']] : [[mil(o[3]), I.mt], [golpes(o[0], 0, k) + ' de ' + ritmo(o[0]).toFixed(1).replace('.', ',') + ' s', 'golpes por ' + (k === 'min' ? 'pedra' : 'árvore')], [pct(chanceX(o[0])), 'chance de achado extra']];
  return `<article class="k-of" style="--m:${c}"><header><figure><img alt="${I.fe} de ${mt}" src="${q.thumb('ferr', k + '.' + (pr ? 3 : m))}"></figure><div><h2>${I.n}</h2><p>${I.fe} de ${mt}</p></div><strong>${o[0]}<small>nível</small></strong></header>
  <div class="k-ofb"><span><b>${pr ? 'Prestígio ' + pr : mx ? 'Nível máximo' : `Nível ${o[0]}`}</b><em>${mil(o[1])} de ${mil(nc)} XP</em></span><u role="progressbar" aria-label="${I.n}" aria-valuemin="0" aria-valuemax="${nc}" aria-valuenow="${o[1]}"><i style="width:${(o[1] / nc * 100).toFixed(1)}%"></i></u></div>
  <ol class="k-ofm">${METAIS.map(([l, n, w], i) => `<li class="${o[0] >= l ? 'on' : ''}${!pr && i === m ? ' ag' : ''}" style="--w:${w}"><i></i><b>${n}</b><small>${l}</small></li>`).join('')}<li class="${pr ? 'on ag' : ''}" style="--w:${pr ? c : '#d6f4ff'}"><i></i><b>${pr ? mt : 'Prestígio'}</b><small>${pr ? 'P' + pr : 100}</small></li></ol>
  <p class="k-ofn">${vira(k, o)}</p><dl>${dados.map(([a, b]) => `<div><dt>${b}</dt><dd>${a}</dd></div>`).join('')}</dl><p class="k-ofo">${I.onde}</p></article>`;
}
const DICAS = [['alvo', 'Golpe certeiro', 'Aperte F quando o anel fechar. Bate em dobro e dá 6% a mais de XP por acerto.'], ['rCad', 'Sequência', 'Uma atrás da outra, sem parar: 4% a mais de XP por vez, até 40%.'], ['spark', 'Achado extra', 'Às vezes vem material a mais, com 60% a mais de XP. A chance sobe com o nível.']];
export const corpo = q => { const v = q.net().pv.v, t = q.toque(); return `<div class="k-ofg">${Object.keys(OF).map(k => cartao(q, v, k)).join('')}</div><h3>O que rende mais XP</h3><div class="k-ofd">${DICAS.map(([i, a, b]) => `<div>${ic(i === 'alvo' ? 'olho' : i)}<span><b>${a}</b><small>${t ? b.replace('Aperte F', 'Toque no botão') : b}</small></span></div>`).join('')}</div>`; };
export const prof = q => { const v = q.net().pv.v, n = Object.values(v.of).reduce((s, o) => s + o[0], 0); return jan(q, { ti: 'Profissões', sub: `${n} ${n === 1 ? 'nível' : 'níveis'} somando as três`, icone: ic('picareta'), cl: 'k-pf', corpo: corpo(q) }); };
