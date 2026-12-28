// O ritmo do jogo inteiro mora aqui: quanto o monstro aguenta, quanto ele bate e quantos abates valem um nível
const ate = (v, a, b) => Math.max(a, Math.min(b, v));
// Dano: o começo segue gentil e aperta até o 30; depois sobe devagar, porque a defesa do herói também sobe
export const forcaM = lv => 1 + ate((lv - 2) * .045, 0, 1.26) + ate((lv - 40) * .012, 0, .72);
// Chefes já têm vida e força escritas na ficha: ganham só um empurrão, maior no fim do jogo, onde os itens pesam mais
export const forcaC = lv => 1 + ate((lv - 20) * .01, 0, .2) + ate((lv - 50) * .04, 0, .7);
export const vidaC = lv => 1 + ate((lv - 50) * .02, 0, .5);
// Vida do bicho comum
export const vidaM = lv => 1 + ate((lv - 4) * .02, 0, .5) + ate((lv - 50) * .005, 0, .25);
// Mapa da Arca é fim de jogo: mais vida e mais dano por tier
export const mapaV = t => 1.9 + t * .07, mapaF = t => 1.7 + t * .1, mapaX = .75;
// Abates de bicho comum por nível, do 11 em diante (era 36 para sempre)
export const abates = lv => 40 + Math.max(0, lv - 10) * .9 + Math.max(0, lv - 45) * 4;
// ---------- prêmios ----------
// Raridade do que cai, em mil: normal, mágico, raro, épico, lendário. A sorte empurra mais as raras do que as comuns.
// Desde a 0.18 raridade é número de linhas, não força, então as de cima podem cair mais sem estragar o ritmo
const PESO = [520, 310, 125, 36, 9], EMP = [0, .3, .55, .65, .7];
export function sorteR(lk = 1, min = 0, r = Math.random) { const W = PESO.map((w, i) => i < min ? 0 : w * Math.pow(Math.max(.1, lk), EMP[i])); let q = r() * W.reduce((a, b) => a + b, 0); for (let i = 0; i < 5; i++) if ((q -= W[i]) < 0) return i; return min; }
// Chance de um bicho comum largar equipamento, e de cada tipo largar um único
export const CAI = .13;
export const unicoC = (d, m, top) => d.chef ? .24 : m.chefe ? .16 : top ? .14 : m.rk > 1 ? .06 : m.rk || d.elite || m.big ? .018 : .0012;
// Orbes de item caem desde o nível 8; as de mapa só depois da história
export const orbeC = (top, rk, mapa) => (top ? .55 : rk > 1 ? .28 : rk ? .09 : .009) * (mapa ? 1.35 : 1);
