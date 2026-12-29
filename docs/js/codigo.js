// Login com Google no jogo instalado: a janela dele não abre o Google, então a pessoa entra pelo site e digita um código.
import { SITE } from './nuvem.js'; import { ic } from './icons.js'; import * as C from './conta.js';
const URLE = SITE + 'entrar/', bonito = URLE.replace(/^https?:\/\//, '').replace(/\/$/, ''), espera = ms => new Promise(r => setTimeout(r, ms));
export const soSite = e => { e.innerHTML = `<p>No jogo instalado, isso é feito pelo site: <a href="${SITE}" target="_blank" rel="noopener">${SITE.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a></p>`; };
export function botaoC(e, pronto, diz) {
  e.innerHTML = `<button type="button" class="i-b2 i-g1">${ic('google')}<span>Entrar com Google</span></button>`; e.firstChild.onclick = async ev => {
    ev.currentTarget.disabled = true; diz(''); let o; try { o = await C.pedirCodigo(); } catch (x) { diz(x.message); return e.isConnected && botaoC(e, pronto, diz); } if (!e.isConnected) return;
    e.innerHTML = `<div class="i-cg"><p>Abra esta página, entre com o Google e digite o código:</p><b class="cod">${o.codigo}</b><a href="${URLE}" target="_blank" rel="noopener">${bonito}</a><p><small>Esperando você terminar lá. O código vale 10 minutos.</small></p></div>`;
    for (let ruim = 0; e.isConnected;) { await espera(3000); if (!e.isConnected) return; try { if (await C.porCodigo(o.seg)) return pronto(); ruim = 0; } catch (x) { if (/venceu/.test(x.message) || ++ruim > 5) { diz(x.message); return botaoC(e, pronto, diz); } } }
  };
}
