// Endereço do servidor do Lumiar. Vazio: o jogo funciona sem conta e as salas usam só os serviços públicos.
export const NUVEM = 'https://lumiar.saltingraphics.workers.dev';
const enc = new TextEncoder(), hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
export const chaveDe = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
// A senha não sai do aparelho: vai só a prova dela, cara de adivinhar e diferente para cada apelido.
export const provaDe = async (apelido, senha) => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('lumiar-conta-v1:' + chaveDe(apelido)), iterations: 600000 }, await crypto.subtle.importKey('raw', enc.encode(String(senha).normalize('NFC')), 'PBKDF2', false, ['deriveBits']), 256));
// text/plain evita uma pergunta extra do navegador antes de cada pedido (metade dos pedidos no servidor)
export async function chama(acao, corpo, { keep, ms = 15000 } = {}) {
  let r; try { r = await fetch(NUVEM + '/v1/' + acao, { method: 'POST', credentials: 'omit', keepalive: !!keep, headers: { 'content-type': 'text/plain' }, body: JSON.stringify(corpo || {}), signal: AbortSignal.timeout(ms) }); } catch { throw Object.assign(Error('Sem conexão com o servidor.'), { s: 0 }); }
  const o = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(o.erro || 'O servidor não respondeu direito. Tente de novo.'), { s: r.status, o }); return o;
}
export const salaEm = (tema, eu) => NUVEM.replace(/^http/, 'ws') + '/v1/sala/' + tema + '?eu=' + eu;
export const reserva = async () => { if (!NUVEM) return []; try { return (await chama('reserva', {}, { ms: 6000 })).gelo || []; } catch { return []; } };
