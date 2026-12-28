// Itens únicos: cada um tem nome, história e um poder que não existe em outro lugar.
// f mexe nas habilidades (A são os seis conjuntos de modificadores, n as teclas da peça) · st soma no herói · c cor que tinge a habilidade · ap enfeite visual
// Cada único tem atributos fixos (itens.js, fixos) e UM especial.
// ao: gatilhos na simulação (usar, esquiva, crítico). Tudo o que é forte cobra alguma coisa.
export const CU = '#ff6f4d';
export const UNICOS = {
  // ---------- armas, uma por classe ----------
  amanhecer: { n: 'Amanhecer, a que Não Se Apaga', sl: 'arma', cl: 'espada', tm: 'auberon', c: '#ffe08a', ap: 'sol', h: 'Foi fincada no chão na última noite do mundo antigo. A noite foi embora primeiro.', mais: ['Cada golpe básico solta uma onda de luz que marca o alvo'], menos: ['Você recebe 8% mais dano'], st: { vul: 8 }, f: A => { A[5].onda = 1; A[5].el = 'luz'; A[5].mk = 1; } },
  semnome: { n: 'Vento Sem Nome', sl: 'arma', cl: 'arco', tm: 'geada', c: '#a8ffe0', ap: 'folhas', h: 'O arqueiro que o fez nunca assinou. Disse que o vento também não assina.', mais: ['O ataque básico dispara 3 flechas de vento que perseguem'], menos: ['Cada flecha causa 45% menos dano'], f: A => { A[5].multi++; A[5].home = 1; A[5].el = 'vento'; } },
  tresluas: { n: 'Cajado das Três Luas', sl: 'arma', cl: 'mago', tm: 'auberon', c: '#c9b0ff', ap: 'luas', h: 'Uma lua para ver, uma para esquecer, uma para cair.', mais: ['A suprema cai duas vezes'], menos: ['Suprema carrega 20% mais devagar'], st: { ult: -20 }, f: A => { A[4].eco = 1; } },
  ultimavela: { n: 'A Última Vela', sl: 'arma', cl: 'necro', tm: 'auberon', c: '#ffb870', ap: 'velas', h: 'Enquanto ela queimar, ninguém daqui está morto de verdade.', mais: ['Servos causam 45% mais dano'], menos: ['Servos com 20% menos vida'], st: { svd: 45, svh: -20 } },
  adeus: { n: 'Adeus, Xerife', sl: 'arma', cl: 'pist', tm: 'forja', c: '#ffd45e', ap: 'moedas', h: 'Tem um nome riscado na coronha. E outro embaixo. E outro.', mais: ['Cada tiro ricocheteia em mais 2 alvos'], menos: ['Sem crítico, o tiro causa 25% menos'], f: A => { A[5].chain += 2; A[5].nc *= .75; } },
  mekazero: { n: 'Chave do Meka Zero', sl: 'arma', cl: 'eng', tm: 'forja', c: '#ff8a5c', ap: 'faiscas', h: 'O primeiro Meka não tinha botão de desligar. Ainda não tem.', mais: ['Marteladas explodem em fogo'], menos: ['Ataque básico 15% mais lento'], st: { vatk: -15 }, f: A => { A[5].expl = 1; A[5].el = 'fogo'; } },
  inacabada: { n: 'Canção Inacabada', sl: 'arma', cl: 'bardo', tm: 'auberon', c: '#ff9ed8', ap: 'notas', h: 'Falta a última estrofe. Dizem que quem escutar o fim não acorda mais.', mais: ['O ataque básico solta 3 notas'], menos: ['10% menos vida'], st: { hpp: -10 }, f: A => { A[5].multi++; } },
  coracaom: { n: 'Coração de Malog Hul', sl: 'arma', cl: 'malog', tm: 'forja', c: '#ff6a2c', ap: 'brasas', h: 'Ainda bate. Devagar, como quem espera.', mais: ['Os golpes no chão explodem de novo'], menos: ['Você anda 8% mais devagar'], st: { vel: -8 }, f: A => { A[5].expl = 1; } },
  ultimacol: { n: 'A Última Colheita', sl: 'arma', cl: 'reaper', tm: 'auberon', c: '#7dffa0', ap: 'velas', h: 'Tem um entalhe para cada nome. O próximo já está riscado de leve.', mais: ['Os golpes básicos devolvem 3% do dano como vida'], menos: ['10% menos vida'], st: { hpp: -10 }, f: A => { A[5].leech += 3; } },
  // ---------- elmos: comandam a tecla 1 ----------
  coroaglo: { n: 'Coroa Engolida de Glomund', sl: 'elmo', c: '#8df06a', ap: 'gosma', h: 'Ainda gruda. Lavar não adianta.', mais: ['A habilidade 1 deixa uma poça de veneno'], menos: ['Recarga da habilidade 1 é 15% maior'], f: (A, n) => { const M = A[n[0]]; M.el = 'veneno'; M.trail = 1; M.cd *= 1.15; } },
  espelho: { n: 'Espelho de Auberon', sl: 'elmo', c: '#b79bff', ap: 'espelho', h: 'O rei esquecido olhava nele todas as manhãs. Um dia, quem olhou de volta não foi ele.', mais: ['A habilidade 1 se repete sozinha com metade da força'], menos: ['Você recebe 10% mais dano'], f: (A, n) => { const M = A[n[0]]; M.eco = 1; M.vul += 10; } },
  // ---------- peitorais: tecla 2 ----------
  meteoro: { n: 'Coração de Meteoro', sl: 'peito', c: '#ff7a3a', ap: 'brasas', ao: 'meteoro', h: 'Caiu no quintal de Tobias. Ele jura que ouviu bater.', mais: ['Usar a habilidade 2 faz cair um meteoro no alvo por 220% do ataque'], menos: ['Você anda 8% mais devagar'], st: { vel: -8 } },
  petalas: { n: 'Manto das Mil Pétalas', sl: 'peito', c: '#ffa8cf', ap: 'petalas', ao: 'petalas', h: 'Cada pétala é uma despedida que deu certo.', mais: ['Usar a habilidade 2 cura você e os aliados perto em 7% da vida'], menos: ['Ela causa 15% menos dano'], f: (A, n) => { A[n[0]].dm *= .85; } },
  // ---------- botas: tecla 3 ----------
  inverno: { n: 'Passos do Inverno', sl: 'botas', c: '#a8e4ff', ap: 'neve', h: 'Skarn guardou estas botas por cem anos. Nenhuma pegada delas derreteu.', mais: ['Quem morre pela habilidade 3 se estilhaça em gelo'], menos: ['Recarga dela 12% maior'], f: (A, n) => { const M = A[n[0]]; M.el = 'gelo'; M.shard = 1; M.cd *= 1.12; } },
  vapor: { n: 'Botas do Último Trem', sl: 'botas', c: '#ffc48a', ap: 'vapor', ao: 'vapor', h: 'Quem as usou nunca perdeu uma partida. Só não sabia para onde ia.', mais: ['A esquiva deixa um rastro de vapor que fere'], menos: ['12% menos defesa'], st: { defp: -12 } },
  // ---------- amuletos: tecla 4 ----------
  relogio: { n: 'Relógio Parado', sl: 'amuleto', c: '#ffe9a8', ap: 'horas', h: 'Marca sempre a mesma hora. Quem confere descobre que está certo.', mais: ['30% de chance de a habilidade 4 voltar na hora'], menos: ['Ataque básico 12% mais lento'], st: { vatk: -12 }, f: (A, n) => { const M = A[n[0]]; M.livre = Math.max(M.livre, .3); } },
  tempestade: { n: 'Olho da Tempestade', sl: 'amuleto', c: '#b48cff', ap: 'raios', ao: 'raio', h: 'Pisca quando vai chover. Às vezes chove porque ele piscou.', mais: ['Críticos soltam uma corrente de raio em 4 alvos'], menos: ['Mana máxima 20% menor'], st: { mpp: -20 } },
  avarento: { n: 'Anel do Avarento', sl: 'amuleto', c: '#ffcf4a', ap: 'moedas', h: 'Ele não morreu rico. Morreu segurando.', mais: ['+1% de dano a cada 5.000 moedas que você carrega, até 20%'], menos: ['Curas 25% menores'], st: { cura: -25, avaro: 1 } },
};
const own = k => Object.prototype.hasOwnProperty.call(UNICOS, k);
export const ehUnico = k => typeof k === 'string' && own(k);
export const unicosDe = (cls, sl) => Object.keys(UNICOS).filter(k => (!UNICOS[k].cl || UNICOS[k].cl === cls) && (!sl || UNICOS[k].sl === sl));
export const temU = v => { const L = []; for (const s in v.eq) { const q = v.eq[s]; if (q && q.uq) L.push(q.uq); } return L; };
// Qual item único tinge a tecla i: a peça que comanda a tecla, ou o amuleto que muda todas
export const corU = (L, i) => { let c = null; for (const k of L || []) { const U = UNICOS[k]; if (!U) continue; const T = { arma: [5, 4], elmo: [0], peito: [1], botas: [2], amuleto: [3] }[U.sl]; if (T.includes(i) || (k === 'tempestade' && i < 5 && !c)) c = U; } return c; };
