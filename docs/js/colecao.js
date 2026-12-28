// A coleção do estúdio: 50 elmos, 50 couraças e 48 armas desenhados à parte, mais o conjunto do Miconídeo.
// Só nomes e regras de sorteio. O desenho mora em elmos50.js, couracas50.js, forjaveu.js e micotraje.js
export const NE = ["Carrasco do Abismo","Rei dos Mortos","Crânio de Sangue","Coveiro de Obsidiana","O Último Berrante","Mandíbula de Ferro","Demônio da Geada","Devorador de Sóis","Ossada do Tirano","Arauto da Peste","Máscara do Oni","Fúria da Montanha","O Sorriso Vazio","General das Cinzas","Guardião da Caldeira","Paladino do Alvorecer","Bastião Azul","Sentinela de Prata","Soberano de Ébano","Chama da Guarda","Bico de Aço","Corvo Imperial","Águia de Guerra","Olho do Falcão","Vigia do Poente","Raposa de Marfim","Lobo do Inverno","Gato da Meia-Noite","Caçador das Brumas","Dente de Sabre","Vapor de Cobre","Olho de Ciclope","Piloto do Relâmpago","Engrenagem Real","Forno de Cerco","Coroa da Serpente","Dragão Carmesim","Hidra Ancestral","Leviatã","Ruína do Céu","Andorinha Celeste","Rosa de Cristal","Oráculo da Lua","Cervo de Jade","Dama da Aurora","Samurai do Vento","Guerreiro do Sol","Ronin das Sombras","Comandante de Jade","Shogun do Fim"];
export const NC = ["Voto do Grifo","Muralha Rubra","Orquídea de Jade","Manto do Eclipse","Vanguarda de Cobre","Casca de Âmbar","Guarda da Vigília","Rosa dos Ventos","Colosso de Ónix","Véu da Garça","Lince Carmesim","Brigantina do Corsário","Coroa de Espinhos","Sol de Porcelana","Escamas de Safira","Trovão Partido","Couraça do Astrônomo","Pacto do Gladiador","Ferro de Cerco","Coração Mecânico","Falcão de Marfim","Cota do Alquimista","Armadura do Abade","Dália de Aço","Mandíbula de Bronze","Gelo Negro","Regente das Marés","Farda da Sentinela","Dorso de Dragão","Ombro do Duelista","Carrilhão de Prata","Guardião de Basalto","Traje da Raposa","Lótus de Quartzo","Juba do Campeão","Sombra do Carrasco","Asas de Mercúrio","Dínamo de Latão","Couro da Patrulha","Carapaça Perolada","Vestígio da Fênix","Bastião do Rei","Flor da Meia-Noite","Lâminas do Silêncio","Forja Ambulante","Escamas do Basilisco","Relicário Solar","Presa do Titã","Capa da Andorinha","Juramento Púrpura"];
const TMS = ['bosque', 'tempestade', 'ruinas', 'brasas', 'eclipse'];
const NA={
 espada:['Sabre de Espinho','Florete do Trovão','Gládio do Obelisco','Talho de Caldeira','Gume Bifurcado','Amanhecer, a que Não Se Apaga','auberon'],
 arco:['Gavinha Real','Asas da Chuva','Compasso de Pedra','Costelas de Brasa','Maré Negra','Vento Sem Nome','geada'],
 mago:['Botão de Íris','Para-raios','Oráculo Suspenso','Pira de Vidro','Astrolábio','Cajado das Três Luas','auberon'],
 necro:['Raiz Fúnebre','Corvo da Chuva','Sino da Cripta','Incensário','Olho do Abismo','A Última Vela','auberon'],
 pist:['Beija-flor','Faísca','Bastião','Salamandra','Meia-Noite','Adeus, Xerife','forja'],
 malog:['Tronco de Ferro','Martelo Alado','Pilar Caído','Forno de Cerco','Martelo da Maré','Coração de Malog Hul','forja'],
 reaper:['Ceifa de Hera','Garra do Céu','Foice de Basalto','Lua de Escória','Dente da Noite','A Última Colheita','auberon'],
 eng:['Chave de Poda','Garra de Raio','Morsa Antiga','Tenaz da Forja','Chave Orbital','Chave do Meka Zero','forja']
};
export const MICO = { elmo: 'Coroa do Micélio', peito: 'Relicário de Esporos', botas: 'Passos do Réquiem' };
const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k), num = (s, L) => { const n = +String(s).slice(1); return Number.isInteger(n) && n >= 1 && n <= L.length ? n : 0; };
// Nome do modelo, ou '' quando ele não serve naquele lugar
export function skNome(sk, sl, cls, r) {
  if (typeof sk !== 'string') return '';
  if (sk === 'mico') return tem(MICO, sl) ? MICO[sl] : '';
  if (sl === 'elmo' && sk[0] === 'e' && 'e' + num(sk, NE) === sk) return NE[num(sk, NE) - 1];
  if (sl === 'peito' && sk[0] === 'c' && 'c' + num(sk, NC) === sk) return NC[num(sk, NC) - 1];
  if (sl === 'arma' && tem(NA, cls)) { if (sk === 'estrela') return r === 4 ? NA[cls][5] : ''; const i = TMS.indexOf(sk); return i < 0 ? '' : NA[cls][i]; }
  return '';
}
export const temaEstrela = cls => tem(NA, cls) ? NA[cls][6] : '';
export const skSorteia = (sl, cls, r, rnd) => sl === 'elmo' ? 'e' + (1 + (rnd() * NE.length | 0)) : sl === 'peito' ? 'c' + (1 + (rnd() * NC.length | 0)) : sl === 'arma' && tem(NA, cls) ? r === 4 && rnd() < .5 ? 'estrela' : TMS[rnd() * TMS.length | 0] : '';
// Peças que combinam com quem carrega: além do sorteio comum, estes monstros têm as deles
const e = n => 'e' + (NE.indexOf(n) + 1), c = n => 'c' + (NC.indexOf(n) + 1), G = [
  [['fogo', 'magma', 'obsid', 'golmag', 'cinzal', 'wanyu', 'zenki', 'colosso'], ['brasas', e('Guardião da Caldeira'), e('Chama da Guarda'), e('Forno de Cerco'), e('Devorador de Sóis'), c('Forja Ambulante'), c('Vestígio da Fênix'), c('Guardião de Basalto')]],
  [['floco', 'javneve', 'trolg', 'lobo', 'yukio', 'yukih', 'skarn'], [e('Demônio da Geada'), e('Lobo do Inverno'), c('Gelo Negro'), c('Véu da Garça')]],
  [['raio', 'nue'], ['tempestade', e('Piloto do Relâmpago'), c('Trovão Partido')]],
  [['auto', 'dron', 'chal', 'valv', 'titan', 'rodao'], [e('Vapor de Cobre'), e('Engrenagem Real'), e('Olho de Ciclope'), c('Coração Mecânico'), c('Dínamo de Latão'), c('Vanguarda de Cobre')]],
  [['oni', 'ashi', 'shuten', 'gasha', 'goki', 'nuri'], [e('Máscara do Oni'), e('General das Cinzas'), e('Samurai do Vento'), e('Ronin das Sombras'), e('Comandante de Jade'), e('Shogun do Fim'), c('Muralha Rubra')]],
  [['kitsu'], [e('Raposa de Marfim'), c('Traje da Raposa')]], [['bake', 'mitsu'], [e('Gato da Meia-Noite'), c('Lince Carmesim')]],
  [['tengu', 'sojo', 'kamai'], [e('Bico de Aço'), e('Corvo Imperial'), e('Águia de Guerra'), c('Falcão de Marfim'), c('Rosa dos Ventos')]],
  [['cobra', 'naja', 'orochi', 'mukade'], [e('Coroa da Serpente'), e('Hidra Ancestral'), c('Escamas do Basilisco')]],
  [['esq_g', 'esq_a', 'espec', 'cavo', 'onryo'], [e('Rei dos Mortos'), e('Coveiro de Obsidiana'), e('Crânio de Sangue'), c('Sombra do Carrasco')]],
  [['azul', 'concha', 'kappa'], [e('Leviatã'), c('Escamas de Safira'), c('Regente das Marés')]], [['pedra', 'golem'], ['ruinas', e('Fúria da Montanha'), c('Colosso de Ónix')]],
  [['javali', 'presa', 'quim', 'quimam'], [e('Dente de Sabre'), c('Casca de Âmbar'), c('Presa do Titã')]], [['areia', 'duna'], [e('Guerreiro do Sol'), c('Relicário Solar')]],
  [['sombra', 'eco', 'lobso', 'noturna', 'auberon'], ['eclipse', e('Soberano de Ébano'), e('Oráculo da Lua'), c('Manto do Eclipse'), c('Flor da Meia-Noite')]], [['rei', 'mae'], [e('Paladino do Alvorecer'), c('Bastião do Rei')]],
  [['brota', 'cipoal', 'espora', 'cuspe', 'ourico', 'casca', 'jardi', 'dion', 'raff', 'trepa', 'driade', 'carv', 'raizg', 'hidra', 'urso'], ['bosque', e('Arauto da Peste'), e('Rosa de Cristal'), c('Coroa de Espinhos'), c('Orquídea de Jade'), c('Dália de Aço'), c('Lótus de Quartzo')]],
  [['cervo'], [e('Cervo de Jade')]], [['lobot'], [e('Caçador das Brumas')]], [['ossot', 'espan'], [e('Carrasco do Abismo'), c('Pacto do Gladiador')]], [['micon'], ['mico']],
];
export const DONO = Object.fromEntries(G.flatMap(([m, L]) => m.map(k => [k, L])));
export const skLugar = sk => sk === 'mico' ? '' : /^e\d/.test(sk) ? 'elmo' : /^c\d/.test(sk) ? 'peito' : 'arma';
