// Runas: cada peça do equipamento comanda uma tecla, e as runas encaixadas nela mudam o que a habilidade faz.
import { CLS } from './data.js';
import { pedraDe } from './icons.js';
// Qual tecla cada peça comanda. 0 a 3 são as habilidades, 4 a suprema, 5 o ataque básico.
export const LINK = { arma: [5, 4], elmo: [0], peito: [1], botas: [2], amuleto: [3] };
export const PIECE = ['elmo', 'peito', 'botas', 'amuleto', 'arma', 'arma'];
// g grupo (define o formato da pedra) · mp quanto multiplica a mana · mais/menos: as linhas que aparecem na descrição
export const GRUPO = { pj: { n: 'Projétil', f: 'losango' }, ar: { n: 'Forma', f: 'circulo' }, el: { n: 'Elemento', f: 'hexagono' }, fo: { n: 'Força', f: 'escudo' }, vi: { n: 'Sustento', f: 'gota' }, po: { n: 'Poder', f: 'estrela' } };
const R = (n, c, ic, g, mp, d, mais, menos, m, f) => ({ n, c, ic, g, mp, d, mais, menos, m, f });
export const RUNES = {
  garfo: R('Garfo', '#7df0b4', 'rGarfo', 'pj', 1.25, 'Ao acertar, o projétil se divide em dois.', ['Projéteis se dividem em 2 no impacto'], ['Cada parte causa 28% menos dano'], 'alga', M => { M.fork++; M.pj = 1; }),
  retorno: R('Retorno', '#8fdcff', 'rRetorno', 'pj', 1.3, 'No fim do caminho ou ao acertar, o projétil volta para você ferindo de novo.', ['Projéteis retornam e acertam na volta'], ['Suporta com 8% menos dano'], 'fibra', M => { M.ret = 1; M.pj = 1; M.dm *= .92; }),
  multi: R('Legião', '#ffd97a', 'rMulti', 'pj', 1.4, 'Dispara mais dois projéteis.', ['+2 projéteis'], ['Cada projétil causa 30% menos dano'], 'presa', M => { M.multi++; M.pj = 1; }),
  perfura: R('Perfuração', '#dfe8f2', 'pierce', 'pj', 1.15, 'O projétil atravessa mais dois inimigos.', ['Atravessa +2 inimigos'], [], 'ferro', M => { M.perf += 2; M.pj = 1; }),
  ricochete: R('Ricochete', '#c59bff', 'rRico', 'pj', 1.3, 'O projétil salta para alvos próximos.', ['Salta para +2 alvos'], ['Suporta com 6% menos dano'], 'ambar', M => { M.chain += 2; M.pj = 1; M.dm *= .94; }),
  caca: R('Caçadora', '#ff9ec4', 'rAlvo', 'pj', 1.15, 'O projétil faz curva atrás do inimigo.', ['Projéteis perseguem'], [], 'gelA', M => { M.home = 1; M.pj = 1; }),
  vasta: R('Vastidão', '#a9e87a', 'rArea', 'ar', 1.25, 'A habilidade alcança mais longe para todos os lados.', ['Área 35% maior'], [], 'gelV', M => { M.ar *= 1.35; }),
  foco: R('Lente', '#ffe9b0', 'rLente', 'ar', 1.25, 'Aperta a força num espaço menor.', ['Suporta com 28% mais dano'], ['Área 25% menor'], 'cristal', M => { M.ar *= .75; M.dm *= 1.28; }),
  eco: R('Eco', '#b9a4ff', 'rEco', 'ar', 1.5, 'A habilidade se repete sozinha.', ['Repete 1 vez com 45% da força'], [], 'esporo', M => { M.eco = 1; }),
  estouro: R('Estouro', '#ff9a5a', 'rBum', 'ar', 1.35, 'Cada acerto explode e fere quem estiver em volta.', ['Acertos explodem por 38% do dano'], [], 'nucleo', M => { M.expl = 1; }),
  estilhaco: R('Estilhaço', '#cfe6ff', 'rCaco', 'ar', 1.2, 'Quem for derrotado se parte em pedaços que ferem.', ['Mortes soltam 5 estilhaços'], [], 'cristal', M => { M.shard = 1; }),
  rastro: R('Rastro', '#ffb04a', 'rRastro', 'ar', 1.25, 'Deixa o chão marcado por 3 segundos.', ['Marca o chão e fere quem pisa'], [], 'nucleo', M => { M.trail = 1; }),
  brasa: R('Brasa', '#ff8a4c', 'fire', 'el', 1.2, 'Converte a habilidade em fogo.', ['Converte em fogo', 'Queima por 4 s', 'Suporta com 12% mais dano'], [], 'nucleo', M => { M.el = 'fogo'; M.dm *= 1.12; }),
  geada: R('Geada', '#8fdcff', 'ice', 'el', 1.2, 'Converte a habilidade em gelo.', ['Converte em gelo', 'Deixa lento por 2,5 s', 'Suporta com 8% mais dano'], [], 'gelo', M => { M.el = 'gelo'; M.dm *= 1.08; }),
  trovao: R('Trovão', '#c59bff', 'bolt', 'el', 1.25, 'Converte a habilidade em raio.', ['Converte em raio', 'Suporta com 15% mais dano'], [], 'ambar', M => { M.el = 'raio'; M.dm *= 1.15; }),
  ventania: R('Ventania', '#7df0b4', 'spin', 'el', 1.2, 'Converte a habilidade em vento.', ['Converte em vento', 'Empurra 40% mais longe', 'Suporta com 8% mais dano'], [], 'alga', M => { M.el = 'vento'; M.dm *= 1.08; M.kb = 1.4; }),
  forca: R('Força Bruta', '#ff7f6e', 'arma', 'fo', 1.4, 'Bate mais forte e demora mais para voltar.', ['Suporta com 35% mais dano'], ['Recarga 20% maior'], 'presa', M => { M.dm *= 1.35; M.cd *= 1.2; }),
  pressa: R('Pressa', '#ffe27a', 'rRelogio', 'fo', 1.15, 'Volta mais rápido.', ['Recarga 28% menor'], ['Suporta com 12% menos dano'], 'fibra', M => { M.cd *= .72; M.dm *= .88; }),
  olho: R('Olho Fino', '#ffd04a', 'olho', 'fo', 1.25, 'Procura o ponto fraco.', ['+14% de chance de crítico'], [], 'ambar', M => { M.crit += 14; }),
  sentenca: R('Sentença', '#e05a7a', 'cranio', 'fo', 1.3, 'Termina o que já começou.', ['+45% de dano em quem tem menos de 35% da vida'], [], 'ferro', M => { M.exe = 1; }),
  gigante: R('Quebra-Gigantes', '#d9a05a', 'rGigante', 'fo', 1.3, 'Feita para o que é grande demais.', ['+25% de dano em raros, únicos e chefes'], [], 'presa', M => { M.gig = 1; }),
  marreta: R('Marreta', '#a9b0c4', 'rMarreta', 'fo', 1.2, 'O golpe tira o fôlego.', ['18% de chance de atordoar por 0,8 s'], ['Recarga 8% maior'], 'ferro', M => { M.atd = 1; M.cd *= 1.08; }),
  sangue: R('Pacto', '#ff5f6d', 'gota', 'vi', 1, 'Paga com vida em vez de mana.', ['Suporta com 40% mais dano', 'Não gasta mana'], ['Custa 7% da vida'], 'esporo', M => { M.sangue = 1; M.dm *= 1.4; }),
  vampira: R('Vampira', '#e4577f', 'coracao', 'vi', 1.3, 'Bebe um pouco do dano.', ['4% do dano volta como vida'], [], 'erva', M => { M.leech += 4; }),
  clareza: R('Clareza', '#7fc8ff', 'mente', 'vi', .75, 'Mente limpa, gasto menor.', ['Custo de mana 25% menor'], ['Suporta com 10% menos dano'], 'gelA', M => { M.dm *= .9; }),
};
// Runas de Poder: trocam a habilidade inteira da peça
const P = (n, c, ic, d, m, s) => ({ n, c, ic, g: 'po', mp: 1, d, mais: ['Troca a habilidade da peça por ' + n], menos: [], m, pod: { n, d, ic, ...s } });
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
const NAT = { espada: [0, 0, 0, 0, 0, 0], arco: [1, 1, 0, 0, 1, 1], mago: [1, 0, 0, 0, 0, 1], necro: [1, 0, 0, 0, 0, 1], pist: [1, 0, 0, 0, 0, 1] };
export const NEU = () => ({ L: [], n: 0, dm: 1, cd: 1, mp: 1, ar: 1, kb: 1, fork: 0, ret: 0, multi: 0, perf: 0, chain: 0, home: 0, eco: 0, expl: 0, shard: 0, trail: 0, el: '', sangue: 0, leech: 0, pj: 0, pow: '', crit: 0, exe: 0, gig: 0, atd: 0, ma: 0 });
export function mods(v, c) {
  return [0, 1, 2, 3, 4, 5].map(i => { const M = NEU(), it = v.eq[PIECE[i]]; if (c) M.ar *= Math.sqrt(1 + (c.area || 0) / 100); for (const k of (it && it.ru) || []) { const r = RUNES[k]; if (!r) continue; M.L.push(k); M.n++; M.mp *= r.mp; if (r.pod) { if (i < 4) M.pow = k; } else r.f(M); } M.ma = M.sangue ? 0 : Math.max(0, Math.round((M.mp - 1) * 40) / 10); M.nat = M.pow ? RUNES[M.pow].pod.pj ? 1 : 0 : NAT[v.cls][i]; return M; });
}
// Habilidade já com runas: nome, elemento, custo e recarga de verdade
export function skillOf(v, i, M = mods(v)[i]) { const b = M.pow ? RUNES[M.pow].pod : CLS[v.cls].sk[i]; return { ...b, el: M.el || b.el, cd: b.cd * M.cd, mp: M.sangue ? 0 : Math.round(b.mp * M.mp), blood: M.sangue, M }; }
// Frase que explica a combinação das runas
export function combo(M) { const o = []; if (M.fork && M.ret) o.push('divide no primeiro alvo e as partes voltam para você'); else if (M.fork) o.push('divide no primeiro alvo'); else if (M.ret) o.push('volta para você'); if (M.multi) o.push(`${1 + M.multi * 2} de uma vez`); if (M.chain) o.push('salta entre alvos'); if (M.perf) o.push('atravessa'); if (M.home) o.push('persegue'); if (M.eco) o.push('se repete'); if (M.expl) o.push('explode'); if (M.shard) o.push('solta estilhaços'); if (M.trail) o.push('marca o chão'); if (M.exe) o.push('termina os feridos'); if (M.gig) o.push('derruba os grandes'); if (M.atd) o.push('atordoa'); if (M.pj && !M.nat) o.unshift('lança uma onda à frente'); return o.join(', '); }
// Custo em mana do ataque básico com as runas da arma
export const custoAtk = M => M.ma;
export const pedra = k => pedraDe(RUNES[k], GRUPO[RUNES[k].g].f);
const vir = n => n.toFixed(2).replace('.', ',').replace(/,?0+$/, '');
// Linhas da descrição: o que dá, o que tira e quanto pesa na mana
export const linhas = k => { const r = RUNES[k]; return `<div class="rl2"><i>${GRUPO[r.g].n}</i>${r.mais.map(t => `<p class="mais">${t}</p>`).join('')}${r.menos.map(t => `<p class="menos">${t}</p>`).join('')}${r.pod ? '' : `<p class="${r.mp > 1 ? 'mana' : 'mais'}">Custo de mana x${vir(r.mp)}</p>`}</div>`; };
