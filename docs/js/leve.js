// Herói enxuto: a forma que viaja pela sala e fica na conta. Cada peça vira uma lista curta e o que se recalcula não vai junto.
// A classe leva a marca "2:". Um jogo antigo não a conhece e deixa o herói quieto, em vez de abrir e apagar o que não entende.
import { soma } from './itens.js'; import { skNome } from './colecao.js'; import { UNICOS } from './unicos.js';
const SL = ['arma', 'elmo', 'peito', 'botas', 'amuleto'], MARCA = '2:';
// Atributos num texto só: nome, valor e uma letra maiúscula que junta faixa (0 a 5) e origem (0 a 3). "crit8.1E" é crítico 8,1
const txt = L => L.map(([k, v, t, o]) => k + v + String.fromCharCode(65 + t * 4 + o)).join(''), lin = s => typeof s === 'string' ? [...s.slice(0, 400).matchAll(/([a-z]+)([\d.]+)([A-X])/g)].map(m => { const c = m[3].charCodeAt(0) - 65; return [m[1], +m[2], c >> 2, c & 3]; }) : [];
// Nome que o jogo sabe refazer não viaja
const nomeDe = (uq, sk, sl, c, r) => (typeof uq === 'string' && Object.hasOwn(UNICOS, uq) ? UNICOS[uq].n : '') || (sk ? skNome(sk, sl, c, r) : '') || '';
const fecha = i => { if (!i || Array.isArray(i) || !i.ax || !SL.includes(i.sl)) return i; const q = [i.id, SL.indexOf(i.sl), i.r, i.lv, i.n === nomeDe(i.uq, i.sk, i.sl, i.c || '', i.r) ? 0 : i.n, i.so, txt(i.ax), i.up || 0, i.c || 0, i.tm || 0, i.sk || 0, i.w || 0, i.ru.length ? i.ru : 0, (i.ab ? 1 : 0) + (i.x ? 2 : 0), i.uq || 0, i.fr || 0, i.ve ? txt(i.ve) : 0]; while (q.at(-1) === 0) q.pop(); return q; };
const abre = q => { if (!Array.isArray(q)) return q; const [id, sl, r, lv, n, so, ax, up, c, tm, sk, w, ru, m, uq, fr, ve] = q, i = { id, sl: SL[sl], r, lv, up: up || 0, c: c || '', n: n || nomeDe(uq, sk, SL[sl], c || '', r), st: {}, so, ru: Array.isArray(ru) ? ru : [], ax: lin(ax) }; if (w) i.w = w; if (tm) i.tm = tm; if (sk) i.sk = sk; if (uq) i.uq = uq; if (m & 1) i.ab = 1; if (m & 2) i.x = 1; if (fr) i.fr = fr; if (ve) i.ve = lin(ve); return i; };
const troca = (p, f) => ({ ...p, bag: (p.bag || []).map(f), bau: (p.bau || []).map(f), eq: Object.fromEntries(Object.entries(p.eq || {}).map(([k, i]) => [k, f(i)])) });
const nova = p => typeof p?.cls === 'string' && p.cls.startsWith(MARCA) && Array.isArray(p.bag) && Array.isArray(p.bau);
export const leva = p => !p || nova(p) ? p : { ...troca(p, fecha), cls: MARCA + p.cls };
// Sem os números somados: quem chama é o clean, que confere tudo e soma de novo
export const traz = p => nova(p) ? { ...troca(p, abre), cls: p.cls.slice(MARCA.length) } : p;
// Para a tela do convidado: já com os números
export const mostra = p => { if (!nova(p)) return p; const v = traz(p); for (const i of [...v.bag, ...v.bau, ...Object.values(v.eq)]) if (i && i.sl) soma(i); return v; };
