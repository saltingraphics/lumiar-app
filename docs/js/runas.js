// Runas: cada peça do equipamento comanda uma tecla, e as runas encaixadas nela mudam o que a habilidade faz.
import { CLS } from './data.js';
// Qual tecla cada peça comanda. 0 a 3 são as habilidades, 4 a suprema, 5 o ataque básico.
export const LINK = { arma: [5, 4], elmo: [0], peito: [1], botas: [2], amuleto: [3] };
export const PIECE = ['elmo', 'peito', 'botas', 'amuleto', 'arma', 'arma'];
const R = (n, c, ic, d, m, f) => ({ n, c, ic, d, m, f });
export const RUNES = {
  garfo: R('Garfo', '#7df0b4', 'rGarfo', 'Ao acertar, o projétil se divide em dois.', 'alga', M => { M.fork++; M.pj = 1; }),
  retorno: R('Retorno', '#8fdcff', 'rRetorno', 'No fim do caminho ou ao acertar, o projétil volta para você ferindo de novo.', 'fibra', M => { M.ret = 1; M.pj = 1; }),
  multi: R('Legião', '#ffd97a', 'rMulti', 'Dispara mais dois projéteis. Cada um causa menos dano.', 'presa', M => { M.multi++; M.pj = 1; }),
  perfura: R('Perfuração', '#dfe8f2', 'pierce', 'O projétil atravessa mais dois inimigos.', 'ferro', M => { M.perf += 2; M.pj = 1; }),
  ricochete: R('Ricochete', '#c59bff', 'rRico', 'O projétil salta para mais dois alvos próximos.', 'ambar', M => { M.chain += 2; M.pj = 1; }),
  caca: R('Caçadora', '#ff9ec4', 'rAlvo', 'O projétil faz curva atrás do inimigo.', 'gelA', M => { M.home = 1; M.pj = 1; }),
  vasta: R('Vastidão', '#a9e87a', 'rArea', 'Área 35% maior.', 'gelV', M => { M.ar *= 1.35; }),
  eco: R('Eco', '#b9a4ff', 'rEco', 'A habilidade se repete sozinha com metade da força.', 'esporo', M => { M.eco = 1; }),
  estouro: R('Estouro', '#ff9a5a', 'rBum', 'Cada acerto explode e fere quem estiver em volta.', 'nucleo', M => { M.expl = 1; }),
  estilhaco: R('Estilhaço', '#cfe6ff', 'rCaco', 'Quem for derrotado se parte em cinco estilhaços.', 'cristal', M => { M.shard = 1; }),
  rastro: R('Rastro', '#ffb04a', 'rRastro', 'Deixa o chão marcado, ferindo quem pisar por 3 segundos.', 'nucleo', M => { M.trail = 1; }),
  brasa: R('Brasa', '#ff8a4c', 'fire', 'Converte em fogo, queima e causa 12% mais dano.', 'nucleo', M => { M.el = 'fogo'; M.dm *= 1.12; }),
  geada: R('Geada', '#8fdcff', 'ice', 'Converte em gelo e deixa os inimigos lentos.', 'gelo', M => { M.el = 'gelo'; M.dm *= 1.08; }),
  trovao: R('Trovão', '#c59bff', 'bolt', 'Converte em raio e causa 15% mais dano.', 'ambar', M => { M.el = 'raio'; M.dm *= 1.15; }),
  ventania: R('Ventania', '#7df0b4', 'spin', 'Converte em vento e empurra mais longe.', 'alga', M => { M.el = 'vento'; M.dm *= 1.08; M.kb = 1.4; }),
  forca: R('Força Bruta', '#ff7f6e', 'arma', '35% mais dano, com recarga 20% maior.', 'presa', M => { M.dm *= 1.35; M.cd *= 1.2; }),
  pressa: R('Pressa', '#ffe27a', 'rRelogio', 'Recarrega 28% mais rápido e causa 12% menos dano.', 'fibra', M => { M.cd *= .72; M.dm *= .88; }),
  sangue: R('Pacto', '#ff5f6d', 'gota', 'Gasta vida no lugar de mana e causa 40% mais dano.', 'esporo', M => { M.sangue = 1; M.dm *= 1.4; }),
  vampira: R('Vampira', '#e4577f', 'coracao', 'Devolve em vida 4% do dano causado.', 'erva', M => { M.leech += 4; }),
};
// Runas de Poder: trocam a habilidade inteira da peça
const P = (n, c, ic, d, m, s) => ({ n, c, ic, d, m, pod: { n, d, ic, ...s } });
Object.assign(RUNES, {
  pLanca: P('Lança de Gelo', '#8fdcff', 'pLanca', 'Uma lança veloz que atravessa o primeiro alvo e congela.', 'gelo', { cd: 4, mp: 12, el: 'gelo', pj: 1 }),
  pOrbe: P('Orbe Errante', '#c59bff', 'pOrbe', 'Um orbe lento que solta raios em quem estiver perto.', 'ambar', { cd: 8, mp: 20, el: 'raio', pj: 1 }),
  pLaminas: P('Lâminas Dançantes', '#ffd97a', 'pLaminas', 'Lâminas de luz giram em volta de você por 6 segundos.', 'ferro', { cd: 12, mp: 20, el: 'luz' }),
  pTotem: P('Totem de Brasa', '#ff8a4c', 'pTotem', 'Finca um totem que cospe fogo sozinho por 8 segundos.', 'nucleo', { cd: 12, mp: 22, el: 'fogo' }),
  pPasso: P('Passo Fulminante', '#d8b4ff', 'pPasso', 'Vira raio e aparece no alvo, explodindo na saída e na chegada.', 'coroa', { cd: 7, mp: 18, el: 'raio' }),
  pTornado: P('Tornado', '#7df0b4', 'pTornado', 'Um tornado anda para a frente puxando os inimigos.', 'alga', { cd: 9, mp: 20, el: 'vento', pj: 1 }),
});
export const runeCost = k => RUNES[k].pod ? { gold: 260, m: { po: 10, [RUNES[k].m]: 5 } } : { gold: 90, m: { po: 4, [RUNES[k].m]: 4 } };
export const rndRune = (lv = 1, rnd = Math.random) => { const L = Object.keys(RUNES).filter(k => !!RUNES[k].pod === (rnd() < .14 + lv * .004)); return L.length ? L[rnd() * L.length | 0] : 'garfo'; };
const NAT = { espada: [0, 0, 0, 0, 0, 0], arco: [1, 1, 0, 0, 1, 1], mago: [1, 0, 0, 0, 0, 1] };
export const NEU = () => ({ L: [], n: 0, dm: 1, cd: 1, mp: 1, ar: 1, kb: 1, fork: 0, ret: 0, multi: 0, perf: 0, chain: 0, home: 0, eco: 0, expl: 0, shard: 0, trail: 0, el: '', sangue: 0, leech: 0, pj: 0, pow: '' });
export function mods(v, c) {
  return [0, 1, 2, 3, 4, 5].map(i => { const M = NEU(), it = v.eq[PIECE[i]]; if (c) M.ar *= Math.sqrt(1 + (c.area || 0) / 100); for (const k of (it && it.ru) || []) { const r = RUNES[k]; if (!r) continue; M.L.push(k); M.n++; if (r.pod) { if (i < 4) M.pow = k; } else r.f(M); } M.mp = 1 + M.n * .07; M.nat = M.pow ? RUNES[M.pow].pod.pj ? 1 : 0 : NAT[v.cls][i]; return M; });
}
// Habilidade já com runas: nome, elemento, custo e recarga de verdade
export function skillOf(v, i, M = mods(v)[i]) { const b = M.pow ? RUNES[M.pow].pod : CLS[v.cls].sk[i]; return { ...b, el: M.el || b.el, cd: b.cd * M.cd, mp: M.sangue ? 0 : Math.round(b.mp * M.mp), blood: M.sangue, M }; }
// Frase que explica a combinação das runas
export function combo(M) { const o = []; if (M.fork && M.ret) o.push('divide no primeiro alvo e as partes voltam para você'); else if (M.fork) o.push('divide no primeiro alvo'); else if (M.ret) o.push('volta para você'); if (M.multi) o.push(`${1 + M.multi * 2} de uma vez`); if (M.chain) o.push('salta entre alvos'); if (M.perf) o.push('atravessa'); if (M.home) o.push('persegue'); if (M.eco) o.push('se repete'); if (M.expl) o.push('explode'); if (M.shard) o.push('solta estilhaços'); if (M.trail) o.push('marca o chão'); if (M.pj && !M.nat) o.unshift('lança uma onda à frente'); return o.join(', '); }
