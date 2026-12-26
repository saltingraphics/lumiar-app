// Mapa compartilhado: relevo, caminhos, objetos e colisões. Sem nada de tela, para a simulação e os testes usarem.
import { area, borda, empurra, HF, AR, PORTAS, BAUS } from './areas.js';
export { borda };
export const R_WORLD = 236, SPAN = 500; // raio jogável e lado do quadrado do mapa
export const POI = {
  vila: { x: 0, z: 46, r: 21, n: 'Vila de Lumiar' }, lago: { x: -50, z: 2, r: 17, n: 'Lago Espelho' }, bosque: { x: -46, z: -46, r: 20, n: 'Bosque dos Cogumelos' },
  ruinas: { x: 50, z: -4, r: 17, n: 'Ruínas do Véu' }, brasas: { x: 50, z: -52, r: 18, n: 'Encosta das Brasas' }, arena: { x: 0, z: -76, r: 17, n: 'Clareira do Rei' }, toca: { x: 58, z: 38, r: 15, n: 'Vale das Presas' }, sonho: { x: -34, z: 32, r: 9, n: 'Árvore dos Sonhos' },
  reino: { x: 0, z: 172, r: 36, n: 'Reino de Aurélia' }, campos: { x: 0, z: 108, r: 30, n: 'Campos Dourados' }, cerejal: { x: -112, z: 112, r: 42, n: 'Vale das Cerejeiras' }, costa: { x: 138, z: 128, r: 48, n: 'Costa das Conchas' },
  brejo: { x: -164, z: 4, r: 48, n: 'Brejo da Névoa' }, dunas: { x: 166, z: 6, r: 50, n: 'Dunas de Âmbar' }, neve: { x: -112, z: -142, r: 52, n: 'Picos Brancos' }, cinzas: { x: 122, z: -138, r: 48, n: 'Coroa de Cinzas' }, veu: { x: 0, z: -184, r: 40, n: 'Fenda do Véu' },
};
// Nível recomendado de cada área: [mínimo, máximo]
export const ZLV = { campos: [1, 3], campina: [1, 3], sonho: [1, 3], cerejal: [3, 6], toca: [3, 5], lago: [3, 5], costa: [5, 8], bosque: [5, 7], ruinas: [7, 9], brasas: [9, 11], arena: [10, 10], brejo: [11, 15], dunas: [15, 20], neve: [21, 29], cinzas: [30, 38], veu: [39, 47], ilha: [1, 1], mapa: [50, 70], templo: [19, 21], salao: [28, 30], forja: [37, 39], trono: [46, 50] };
export const SAFE = ['vila', 'reino', 'ilha'];
export const zoneAt = (x, z) => { if (x > 700) return area(x); for (const k in POI) { const p = POI[k]; if (Math.hypot(x - p.x, z - p.z) < p.r + (k === 'lago' ? 7 : k === 'reino' ? 0 : 2)) return k; } return 'campina'; };
export const ZN = k => k === 'campina' ? 'Campina Verde' : (POI[k] || AR[k]).n;
const PATHS = [[[0, 46], [1, 26], [-3, 10], [0, -8], [3, -28], [-2, -46], [0, -76]], [[-3, 10], [-16, 12], [-28, 7]], [[0, -8], [18, -3], [34, -6], [50, -4]], [[3, -28], [-16, -36], [-32, -42], [-46, -46]], [[3, -28], [22, -38], [36, -47], [50, -52]], [[0, 46], [10, 46.8], [20, 47.5], [38, 43], [58, 38]], [[-16, 12], [-25, 21], [-32, 27]],
  // estrada real e trilhas das regiões novas
  [[10, 46.8], [19, 56], [15, 72], [4, 88], [-2, 108], [0, 124], [0, 172], [0, 190]], [[0, 172], [-17, 171], [-34, 168], [-52, 156], [-80, 132], [-112, 112], [-132, 92]], [[0, 172], [17, 171], [34, 168], [56, 158], [88, 140], [118, 122], [128, 112]], [[-2, 108], [-20, 104], [-40, 108], [-80, 132]], [[-2, 108], [22, 104], [44, 110], [88, 140]],
  [[-112, 112], [-124, 72], [-142, 38], [-160, 6], [-150, -30], [-132, -76], [-112, -130]], [[-76, -12], [-108, 0], [-142, 6], [-160, 6]], [[50, -4], [78, 2], [112, 8], [150, 8], [172, 2]], [[118, 122], [132, 78], [146, 42], [150, 8]], [[50, -52], [76, -82], [100, -110], [122, -138]], [[172, 2], [166, -52], [146, -98], [122, -138]], [[-46, -46], [-70, -84], [-92, -112], [-112, -142]], [[-112, -142], [-62, -164], [-30, -178], [0, -184]], [[122, -138], [66, -162], [30, -176], [0, -184]]];
const h2 = (x, z) => { let n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let f = x - i, g = z - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };
export const fbm = (x, z) => noise(x, z) * .55 + noise(x * 2.1 + 7, z * 2.1 + 3) * .3 + noise(x * 4.3 + 1, z * 4.3 + 9) * .15;
const ss = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
// Trechos de caminho por quadrado de 12 m: a conta fica barata mesmo com o mapa grande. Longe de tudo devolve 14.
const PC = 12, SEG = new Map(); for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], E = 14; for (let u = Math.floor((Math.min(ax, bx) - E) / PC); u <= Math.floor((Math.max(ax, bx) + E) / PC); u++) for (let v = Math.floor((Math.min(az, bz) - E) / PC); v <= Math.floor((Math.max(az, bz) + E) / PC); v++) { const k = u * 1000 + v; if (!SEG.has(k)) SEG.set(k, []); SEG.get(k).push([ax, az, bx - ax, bz - az]); } }
export function pathDist(x, z) {
  let m = 14; const L = SEG.get(Math.floor(x / PC) * 1000 + Math.floor(z / PC)); if (!L) return m; for (const [ax, az, dx, dz] of L) { let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t; m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
  return m + (noise(x * .35, z * .35) - .5) * 1.6;
}
export const WATER = -1.05;
const FLAT = [['vila', .2, .75, 1.45], ['ruinas', .8, .75, 1.45], ['arena', .2, .75, 1.45], ['toca', .2, .75, 1.45], ['sonho', .2, .75, 1.45], ['reino', .6, .95, 1.3]];
// Mar da Costa: tudo depois desta curva desce para a água
export const seaAt = (x, z) => { const d = (x * .74 + z * .673); return ss(196, 214, d + (noise(x * .05, z * .05) - .5) * 16) * ss(40, 66, x) * ss(30, 62, z); };
// Sítios: plantações que os slimes gostam de invadir. O primeiro é o da história
export const FARMS = [{ x: 17, z: 114, a: -.4, n: 'Dona Cida', c: 0 }, { x: -22, z: 116, a: .5, n: 'Seu Anselmo', c: 1 }, { x: -18, z: 91, a: 2.4, n: 'Marta', c: 2 }, { x: 32, z: 94, a: -2.2, n: 'Os gêmeos', c: 0 }, { x: -92, z: 98, a: 1, n: 'Vó Sakura', c: 2 }, { x: 98, z: 106, a: -1, n: 'Joaquim', c: 1 }, { x: -110, z: 34, a: 1.2, n: 'Eremita Osmo', c: 2 }, { x: 98, z: 22, a: -1.4, n: 'Zaira', c: 1 }];
export function H(x, z) { if (x > 700) return HF(x, z);
  const r = Math.hypot(x, z); let h = (fbm(x * .035 + 5, z * .035 + 2) - .42) * 7.5; h *= ss(1, 9, pathDist(x, z)) * .75 + .25; const at = (k, a, b) => { const p = POI[k], d = Math.hypot(x - p.x, z - p.z); return d > p.r * b ? 0 : 1 - ss(p.r * a, p.r * b, d); };
  if (r > 100) { // cada região tem o próprio relevo
    let q = at('dunas', .5, 1.15); if (q) h = h * (1 - q) + q * (Math.abs(((x * .06 + z * .025 + fbm(x * .02, z * .02) * 3) % 1 + 1) % 1 - .5) * 6 * ss(1, 8, pathDist(x, z)) + .4); q = at('neve', .3, 1.2); if (q) h += q * (3.4 + (fbm(x * .05, z * .05) - .4) * 9 * ss(1, 9, pathDist(x, z))); q = at('cinzas', .3, 1.2); if (q) h += q * (2.6 + (fbm(x * .06 + 4, z * .06) - .4) * 8 * ss(1, 8, pathDist(x, z)));
    q = at('brejo', .6, 1.1); if (q) { const pd = pathDist(x, z); h = h * (1 - q) + q * (-.1 - 1.12 * ss(.52, .66, noise(x * .07 + 3, z * .07 + 8)) * ss(2, 5, pd)); } q = at('campos', .7, 1.3); if (q) h = h * (1 - q * .75) + .3 * q; q = at('veu', .4, 1.1); if (q) h = h * (1 - q * .6) + q * 2;
  }
  for (const [k, y, a, b] of FLAT) { const p = POI[k], d = Math.hypot(x - p.x, z - p.z); if (d > p.r * b) continue; const s = ss(p.r * a, p.r * b, d); h = h * s + y * (1 - s); }
  for (const f of FARMS) { const d = Math.hypot(x - f.x, z - f.z); if (d < 17 && h < .2) h += (.2 - h) * (1 - ss(10.5, 17, d)); } // sítio nunca fica debaixo d'água
  const L = POI.lago, D = Math.hypot(x - L.x, z - L.z); if (D < 40) { const dl = Math.hypot(x - L.x, (z - L.z) * 1.12) + (noise(x * .18, z * .18) - .5) * 5; h = h * ss(L.r - 1, L.r + 13, dl) + -.25 * (1 - ss(L.r - 1, L.r + 13, dl)); h -= 3.4 * (1 - ss(L.r - 6.5, L.r + 1.5, dl)); }
  const sea = x > 40 && z > 30 ? seaAt(x, z) : 0; if (sea) h = h * (1 - sea) - 4.6 * sea; if (r < R_WORLD - 4) return h; const e = ss(R_WORLD - 4, R_WORLD + 34, r) * (1 - sea); return h + e * (13 + fbm(x * .07, z * .07) * 26);
}
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Casas e pessoas da vila e do reino
export const HOUSES = [{ x: -13, z: 53, a: .9, k: 0 }, { x: 13, z: 54, a: -.9, k: 1 }, { x: -15, z: 40, a: 1.7, k: 2 }, { x: 15.5, z: 41, a: -1.7, k: 0 }, { x: 0, z: 62, a: 0, k: 3 }, ...[[13, 150, 0], [23, 157, 1], [-26, 179, 0], [26, 179, 2], [-21, 189, 1], [21, 189, 0], [13, 160.5, 2], [-9, 198, 0], [9, 198, 2], [0, 201, 1]].map(([x, z, k]) => ({ x, z, k, a: 0, r: 1 }))];
export const CASTLE = { x: -16, z: 151 };
export const NPCS = {
  aurelio: { n: 'Rei Aurélio', r: 'Soberano de Aurélia', x: -11.5, z: 164, a: .3 }, isolde: { n: 'Capitã Isolde', r: 'Guarda real', x: 4.6, z: 144.5, a: -2.6 }, odete: { n: 'Mestra Odete', r: 'Runas e encaixes', x: -11.5, z: 174.5, a: 1.6 }, dario: { n: 'Dário', r: 'Forja real: criar itens', x: 11.5, z: 174.5, a: -1.6 }, celia: { n: 'Célia', r: 'Aparência e ateliê', x: -9, z: 184, a: 1.2 }, bento: { n: 'Bento', r: 'Poções e viagens', x: 8.5, z: 164.6, a: -2.2 },
  maelis: { n: 'Anciã Maelis', r: 'Guardiã da vila', x: 0, z: 53.5, a: 0 }, brom: { n: 'Brom', r: 'Ferreiro', x: -9.5, z: 41, a: 1.2 }, lira: { n: 'Lira', r: 'Loja e ateliê', x: 9.8, z: 51.5, a: -.9 }, taro: { n: 'Taro', r: 'Estábulo de montarias', x: 10.5, z: 39.5, a: -1.3 }, nina: { n: 'Nina', r: 'Mural de desafios', x: -8.5, z: 50.5, a: .9 }, dalia: { n: 'Dália', r: 'Gravadora de runas', x: 7.7, z: 45, a: -1.5 },
  iara: { n: 'Iara', r: 'Barqueira do brejo', x: -143, z: 12.5, a: 1.9 }, salia: { n: 'Sália', r: 'Cantora das dunas', x: 131, z: 15, a: -1.9 }, hilda: { n: 'Hilda', r: 'Caçadora dos Picos', x: -97, z: -113.5, a: .4 }, tobias: { n: 'Tobias', r: 'Último ferreiro da montanha', x: 103, z: -109.5, a: -.3 }, noctelia: { n: 'Noctélia', r: 'A filha do rei', x: -22.5, z: -169.5, a: .7, q: 32 } };
export const SEALS = [{ x: -31, z: 12.5, n: 'Selo do Lago' }, { x: -48, z: -52, n: 'Selo do Bosque' }, { x: 55, z: -6, n: 'Selo das Ruínas' }];
// Marcos de viagem: tocou uma vez, dá para voltar de qualquer outro
export const WAYS = [{ x: 5.5, z: 178.5, n: 'Reino de Aurélia' }, { x: -4.5, z: 34.5, n: 'Vila de Lumiar' }, { x: -106, z: 106, n: 'Vale das Cerejeiras' }, { x: 114, z: 118, n: 'Costa das Conchas' }, { x: -146, z: 9, n: 'Brejo da Névoa' }, { x: 134, z: 12, n: 'Dunas de Âmbar' }, { x: -100, z: -116, n: 'Picos Brancos' }, { x: 106, z: -112, n: 'Coroa de Cinzas' }, { x: -26, z: -172, n: 'Fenda do Véu' }];
// Onde as histórias da estrada acontecem
export const SPOT = { horta: FARMS[0], teo: { x: 4.5, z: 17 }, filhote: { x: 23, z: 47 }, toca: { x: 57, z: 38 }, duna: { x: 186, z: -6 }, geleao: { x: -124, z: -166 }, cinzal: { x: 134, z: -156 }, noturna: { x: 0, z: -200 }, templo: PORTAS.templo, salao: PORTAS.salao, forja: PORTAS.forja, trono: PORTAS.trono };
export const RINGS = [[0, 18], [-15, 8], [-24, -10], [-22, -34], [0, -40], [22, -34], [28, -10], [6, 16]];
export const OBJ = [], NODES = [];
const GC = 6, grid = new Map(), reg = o => { if (!o.cr) return; const e = o.cr + 1; for (let i = Math.floor((o.x - e) / GC); i <= Math.floor((o.x + e) / GC); i++) for (let j = Math.floor((o.z - e) / GC); j <= Math.floor((o.z + e) / GC); j++) { const k = i * 1000 + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o); } }, put = o => { if (o.cr && ([...Object.values(PORTAS), ...BAUS].some(q => Math.hypot(q.x - o.x, q.z - o.z) < 3.6 + o.cr))) return; OBJ.push(o); reg(o); };
export const blocked = (x, z, d) => { const i = Math.floor(x / GC), j = Math.floor(z / GC); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const o of grid.get((i + a) * 1000 + j + b) || []) if (Math.hypot(o.x - x, o.z - z) < d + o.cr) return true; return false; };
(() => {
  const r = rng(77), far = (x, z, d) => !blocked(x, z, d), RB = POI.reino, FA = FARMS, SP = [SPOT.duna, SPOT.geleao, SPOT.cinzal, SPOT.noturna];
  const free = (x, z, d) => pathDist(x, z) > d && !Object.values(NPCS).some(n => Math.hypot(n.x - x, n.z - z) < 4) && !SEALS.some(n => Math.hypot(n.x - x, n.z - z) < 5) && !WAYS.some(n => Math.hypot(n.x - x, n.z - z) < 4) && !FA.some(n => Math.hypot(n.x - x, n.z - z) < 13) && !SP.some(n => Math.hypot(n.x - x, n.z - z) < 13) && !RINGS.some(n => Math.hypot(n[0] - x, n[1] - z) < 3.5) && Math.hypot(x + 34, z - 32) > 9.5 && Math.hypot(x - 4.5, z - 17) > 5 && Math.hypot(x - 66, z - 43) > 5 && Math.hypot(x - RB.x, z - RB.z) > 38;
  for (const h of HOUSES) put({ k: 'casa', v: h.k, x: h.x, z: h.z, a: h.a, s: 1, cr: 4.1 });
  put({ k: 'fonte', x: 0, z: 46, a: 0, s: 1, cr: 2.5 }); put({ k: 'bigorna', x: -11, z: 42.4, a: 1.2, s: 1, cr: .8 }); put({ k: 'mural', x: -10, z: 51.6, a: .9, s: 1, cr: .9 }); put({ k: 'banca', x: 11.6, z: 52.6, a: -.9, s: 1, cr: 1.5 }); put({ k: 'altar', x: 9.7, z: 45.4, a: -1.6, s: 1, cr: 1.1 }); put({ k: 'curral', x: 14, z: 34.6, a: -.4, s: 1, cr: 2.8 });
  put({ k: 'sonho', x: -34, z: 32, a: 0, s: 1, cr: 2.1 }); put({ k: 'toca', x: 66, z: 43, a: -2.1, s: 1, cr: 3.3 }); put({ k: 'tronco', x: 51, z: 46.5, a: .5, s: 1, cr: 1.5 }); put({ k: 'c', x: 53, z: 47.6, cr: 1 }); put({ k: 'pedra', x: 50, z: 29, a: 1, s: 1.5, cr: 1.45 }); put({ k: 'pedra', x: 67, z: 32, a: 4, s: 1.7, cr: 1.6 });
  // reino: muralha redonda com três portões, castelo, praça e feira
  const WR = 35.5, gate = a => [0, Math.PI / 2, -Math.PI / 2].some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < .125); for (let i = 0; i < 88; i++) { const a = i / 88 * 6.283, x = RB.x + Math.sin(a) * WR, z = RB.z - Math.cos(a) * WR; if (!gate(a)) put({ k: 'c', x, z, cr: 1.5 }); }
  put({ k: 'castelo', x: CASTLE.x, z: CASTLE.z, a: 0, s: 1, cr: 6 }); for (const [x, z, cr] of [[-6.5, 4.6, 2.1], [6.5, 4.6, 2.1], [-6, -4, 2.8], [6, -4, 2.8], [-3.4, 4, 2.2], [3.4, 4, 2.2]]) put({ k: 'c', x: CASTLE.x + x, z: CASTLE.z + z, cr });
  put({ k: 'fonte', x: 0, z: 167, a: 0, s: 1.25, cr: 3.1 }); put({ k: 'altar', x: -13.4, z: 175.6, a: 1.6, s: 1, cr: 1.2 }); put({ k: 'bigorna', x: 13.4, z: 175.4, a: -1.2, s: 1.1, cr: .9 }); put({ k: 'banca', x: 10.6, z: 165.4, a: -2.2, s: 1, cr: 1.5 }); put({ k: 'banca', x: -11.2, z: 185, a: 1.2, s: 1, cr: 1.5 }); put({ k: 'banca', x: 6.6, z: 153.5, a: -1.5, s: 1, cr: 1.4 }); put({ k: 'mural', x: 7.2, z: 146.4, a: -2.4, s: 1, cr: .9 });
  for (const [x, z] of [[-4, 142], [4, 142], [-4.4, 156], [4.4, 156], [-7.5, 171], [7.5, 171], [-5, 183], [5, 183], [-18, 168.6], [18, 168.6], [-29, 171], [29, 171]]) put({ k: 'lampiao', x, z, a: 0, s: 1, cr: .3 });
  for (const [x, z, k] of [[18, 147, 'carvalho'], [-29, 162, 'cereja'], [29, 164, 'cereja'], [-17, 180, 'cereja'], [14, 184, 'cereja'], [-30, 187, 'pinho'], [30, 187, 'pinho'], [17, 167, 'carvalho']]) if (far(x, z, .6)) put({ k, x, z, a: x, s: .95, cr: .55 });
  // sítios
  for (const f of FA) { const c = Math.cos(f.a), s = Math.sin(f.a), P = (a, b) => [f.x + a * c + b * s, f.z - a * s + b * c]; let [x, z] = P(-6.4, -5.5); put({ k: 'celeiro', x, z, a: f.a, s: 1, cr: 3.4 }); put({ k: 'horta', x: f.x, z: f.z, a: f.a, v: f.c, s: 1, cr: 0 }); [x, z] = P(5.6, -6.4); if (f.c === 1) put({ k: 'moinho', x, z, a: f.a, s: 1, cr: 2.2 }); }
  for (const [x, z] of [[-4.2, 19.5], [4.2, 1], [-3.6, -19], [6.4, -35], [-14, 15.6], [13, 1.4], [31, 48], [44, 44.6], [-13, -31], [14, -30], [18.5, 66], [3, 97], [3.6, 128], [-60, 146], [66, 148], [-128, 60], [-134, -70], [84, 7], [138, 60], [80, -92], [160, -60], [-72, -94], [-50, -172], [50, -172]]) put({ k: 'marco', x, z, a: x, s: 1, cr: .45 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .35, x = 50 + Math.cos(a) * 11, z = -4 + Math.sin(a) * 11; if (pathDist(x, z) > 2) put({ k: 'coluna', v: i % 3, x, z, a, s: 1, cr: .9 }); }
  put({ k: 'arco', x: 50, z: -15, a: 0, s: 1, cr: 0 }); put({ k: 'c', x: 47.6, z: -15, cr: .8 }); put({ k: 'c', x: 52.4, z: -15, cr: .8 });
  // portões torii no cerejal, colunas no deserto, dentes de basalto nas cinzas, monólitos na fenda
  for (const [x, z, a] of [[-86, 128, .9], [-112, 112, .8], [-122, 80, .3]]) { put({ k: 'torii', x, z, a, s: 1, cr: 0 }); for (const s of [-1, 1]) put({ k: 'c', x: x + Math.cos(a) * 2.3 * s, z: z - Math.sin(a) * 2.3 * s, cr: .45 }); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, x = 186 + Math.cos(a) * 14, z = -6 + Math.sin(a) * 14; if (pathDist(x, z) > 3) put({ k: 'coluna', v: i % 3, x, z, a, s: 1.15, cr: 1, t: 1 }); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .2, x = Math.cos(a) * 21, z = -194 + Math.sin(a) * 21; if (pathDist(x, z) > 3.5) put({ k: 'mono', x, z, a: -a, s: .9 + (i % 3) * .3, cr: 1 }); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, x = Math.cos(a) * 18.5, z = -76 + Math.sin(a) * 18.5; if (pathDist(x, z) > 3.5) put({ k: 'pedra', x, z, a: r() * 6, s: 1.5 + r() * .7, cr: 1.7 }); }
  const KIND = { bosque: [['cogu', .45], ['pinho', 1]], brasas: [['seca', 1]], cerejal: [['cereja', .8], ['pinho', .88], ['carvalho', 1]], costa: [['palma', .8], ['carvalho', 1]], brejo: [['chorao', .55], ['seca', .85], ['cogu', 1]], dunas: [['cacto', .75], ['palma', .85], ['seca', 1]], neve: [['nevado', .86], ['gelo', 1]], cinzas: [['basalto', .6], ['seca', 1]], veu: [['mono', .35], ['lilas', 1]] }, DN = { bosque: .9, cerejal: .5, costa: .4, brejo: .5, dunas: .3, neve: .6, cinzas: .45, veu: .4, campos: .12 };
  let n = 0; for (let t = 0; t < 30000 && n < 1500; t++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (R_WORLD + 12), x = Math.cos(a) * d, z = Math.sin(a) * d, q = zoneAt(x, z), dens = DN[q] ?? (d > R_WORLD - 6 ? .9 : fbm(x * .045, z * .045) > .5 ? .75 : .1);
    if (['vila', 'arena', 'ruinas', 'lago', 'toca', 'sonho', 'reino'].includes(q)) continue; if (r() > dens || !free(x, z, 3.2) || !far(x, z, q === 'bosque' ? 4.2 : 3.4) || H(x, z) < WATER + (q === 'brejo' ? .25 : .7) || seaAt(x, z) > .05) continue;
    let k; if (KIND[q]) { const u = r(); k = KIND[q].find(e => u < e[1])[0]; } else k = r() < .13 ? 'cereja' : r() < .35 ? 'pinho' : 'carvalho'; put({ k, x, z, a: r() * 6.28, s: .85 + r() * .5, cr: k === 'cogu' || k === 'basalto' || k === 'mono' ? .8 : .55 }); n++;
  }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .2, x = Math.cos(a) * 19.5, z = 46 + Math.sin(a) * 19.5; if (free(x, z, 3) && far(x, z, 2)) put({ k: i % 2 ? 'cereja' : 'carvalho', x, z, a: i, s: 1, cr: .55 }); }
  n = 0; for (let t = 0; t < 9000 && n < 330; t++) { const a = r() * 6.283, d = Math.sqrt(r()) * (R_WORLD - 4), x = Math.cos(a) * d, z = Math.sin(a) * d; if (['vila', 'arena', 'reino'].includes(zoneAt(x, z)) || !free(x, z, 2.4) || !far(x, z, 1.8) || H(x, z) < WATER + .4) continue; const s = .35 + r() * r() * 1.1; put({ k: 'pedra', x, z, a: r() * 6, s, cr: s * .95 }); n++; }
  for (const [x, z] of [[2.6, 27], [-2.6, 31], [-6, 13], [3.4, -7], [5.6, -27], [-19, 14], [20, -6], [-4.4, 38], [4.4, 38], [-5.5, 46.5], [5.5, 46.5], [-4, 56.5], [4, 56.5], [17, 80], [-4.6, 103], [3, 118]]) put({ k: 'lampiao', x, z, a: 0, s: 1, cr: .3 });
  n = 0; const NK = { bosque: 'erva', ruinas: 'cristal', brasas: 'cristal', dunas: 'ferro', cinzas: 'ferro', neve: 'gelo', brejo: 'alga', costa: 'alga', campos: 'fibra', cerejal: 'fibra', veu: 'cristal' };
  for (let t = 0; t < 14000 && n < 190; t++) { const a = r() * 6.283, d = Math.sqrt(r()) * (R_WORLD - 12), x = Math.cos(a) * d, z = Math.sin(a) * d, q = zoneAt(x, z); if (['vila', 'arena', 'reino'].includes(q) || !free(x, z, 2) || !far(x, z, 1.4) || H(x, z) < WATER + .35 || NODES.some(o => Math.hypot(o.x - x, o.z - z) < 6)) continue; NODES.push({ x, z, k: r() < .25 ? 'erva' : NK[q] || ['erva', 'fibra', 'ferro', 'cristal'][r() * 4 | 0] }); n++; }
})();
// Empurra um corpo redondo para fora de obstáculos, água funda e borda do mapa
export const WALLR = 35.5;
export function solve(p, r = .4) { if (p.x > 700) return empurra(p, r);
  for (let it = 0; it < 2; it++) for (const o of grid.get(Math.floor(p.x / GC) * 1000 + Math.floor(p.z / GC)) || []) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = o.cr + r; if (d < m) { const k = d > 1e-3 ? m / d : 1; p.x = o.x + (d > 1e-3 ? dx : m) * k; p.z = o.z + dz * k; } }
  for (let i = 0; i < 8 && H(p.x, p.z) < WATER - .35; i++) { let dx = H(p.x + .8, p.z) - H(p.x - .8, p.z), dz = H(p.x, p.z + .8) - H(p.x, p.z - .8); const d = Math.hypot(dx, dz) || 1; p.x += dx / d * .45; p.z += dz / d * .45; }
  const d = Math.hypot(p.x, p.z), M = R_WORLD - 6; if (d > M) { p.x *= M / d; p.z *= M / d; } return p;
}
