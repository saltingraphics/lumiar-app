// Aparência de cada peça de equipamento: o fim do nome do item diz de onde ele veio, e isso define cor, material e formato.
// a principal · b clara · d escura · o metal/acabamento · g brilho · f família de formato
import { UNICOS } from './unicos.js';
const T = (n, s, a, b, d, o, g, f) => ({ n, s, a, b, d, o, g, f });
export const TEMAS = {
  yokaria: T('de Yokaria', 'do Vale de Yokaria', '#b8404a', '#ffe6c0', '#3a2440', '#e8b04a', '#ffb45a', 'lua'),
  simples: T('Simples', 'Simples', '#b58a5e', '#e2c79a', '#6a4a34', '#a8a29a', '', 'pano'), viajante: T('do Viajante', 'do Viajante', '#7f9a6a', '#d9cfa0', '#4a4a34', '#b48a4a', '', 'capuz'), vila: T('da Vila', 'da Vila', '#c9695a', '#ffe2b8', '#7a3a3c', '#c9a24a', '', 'pano'),
  polido: T('Polido', 'Polido', '#8f9bb0', '#e6edf7', '#4f5a70', '#d9dfe8', '', 'placa'), campina: T('da Campina', 'da Campina', '#5fae4a', '#d9f0a0', '#2f6b3c', '#e0b84a', '#c8ff8a', 'folha'), orvalho: T('do Orvalho', 'do Orvalho', '#4fa8d8', '#d8f6ff', '#2a5a9a', '#cfe6f2', '#8fe6ff', 'gota'),
  bosque: T('do Bosque', 'do Bosque', '#3f7a52', '#a9c97a', '#4a3324', '#a4693f', '#9dff8a', 'galho'), tempestade: T('da Tempestade', 'da Tempestade', '#5a5fc0', '#cfd4ff', '#2a2a5c', '#ffd84a', '#ffe96a', 'asa'), ruinas: T('das Ruínas', 'das Ruínas', '#8a9488', '#d4d9c6', '#4f5a55', '#4ad8c8', '#6ff0e0', 'pedra'),
  aurora: T('da Aurora', 'da Aurora', '#fff2dc', '#ffffff', '#e8a0b8', '#f2b83c', '#ffe08a', 'asa'), brasas: T('das Brasas Vivas', 'das Brasas Vivas', '#7a2a24', '#ff9a4a', '#2e1a1e', '#c8541a', '#ff7a2a', 'chama'), eclipse: T('do Eclipse', 'do Eclipse', '#2e2450', '#8a6ad8', '#140e28', '#c9b2ff', '#b07cff', 'lua'),
  glomund: T('de Glomund', 'de Glomund', '#3fbf8f', '#c8ffe0', '#1c6fa8', '#ffd04a', '#7dffc8', 'coroa'), veu: T('do Primeiro Véu', 'do Primeiro Véu', '#6a4ab0', '#f0dcff', '#2a1850', '#e8dff2', '#e0a8ff', 'cristal'), estrela: T('da Estrela Partida', 'da Estrela Partida', '#24407a', '#fff2b8', '#101c40', '#ffe08a', '#fff2a0', 'estrela'),
  ambar: T('de Âmbar', 'da Quimera de Âmbar', '#d9842a', '#ffe6a0', '#7a3420', '#ffb84a', '#ffc85a', 'fera'), geada: T('de Skarn', 'do Rei Troll', '#5f86b8', '#eaf7ff', '#2f4a78', '#e0b04a', '#8fe0ff', 'gelo'), forja: T('da Forja', 'da Forja Profunda', '#4a3a42', '#c8a0a0', '#241a20', '#ffb03a', '#ff6a1a', 'forja'), auberon: T('de Auberon', 'do Rei Esquecido', '#3a3354', '#e8dcff', '#5a1f3c', '#f2c94c', '#ffd97a', 'rei'),
};
const FIM = Object.entries(TEMAS).sort((a, b) => b[1].s.length - a[1].s.length);
export const temaDe = it => { if (!it) return ''; if (it.tm && TEMAS[it.tm]) return it.tm; for (const [k, t] of FIM) if (it.n && it.n.endsWith(t.s)) return k; return 'simples'; };
export const vesteI = i => { const sk = i.uq && UNICOS[i.uq] && UNICOS[i.uq].sk || i.sk; return temaDe(i) + '.' + i.r + (i.w || sk ? '.' + (i.w || '') : '') + (sk ? '.' + sk : ''); };
// Resumo que viaja na rede: arma, elmo, peito, botas, amuleto como "tema.raridade"
export const vesteDe = v => ['arma', 'elmo', 'peito', 'botas', 'amuleto', 'luvas'].map(k => { const i = v.eq && v.eq[k]; return i && !(k === 'elmo' && v.elmo === 0) ? vesteI(i) : ''; }).join();
