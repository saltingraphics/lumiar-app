// Rede: sozinho, dono da sala ou convidado. Quem abre a sala roda a simulação e liga os outros direto por WebRTC.
import { Sim } from './sim.js';
import { clean } from './data.js';
import { NUVEM, salaEm, reserva } from './nuvem.js';
// Cada conta tem a própria gaveta neste aparelho; '' é a de quem joga sem conta
const KEY = 'lumiar.herois'; let who = ''; const kOf = w => KEY + (w ? '.' + w : ''); export const useStore = w => who = w;
export const heroes = (w = who) => { try { return (JSON.parse(localStorage.getItem(kOf(w))) || []).map(h => { const p = clean(h.p); return p && { id: h.id, p, rev: h.rev | 0, d: h.d | 0 }; }).filter(Boolean); } catch { return []; } };
const put = (L, w = who) => { try { localStorage.setItem(kOf(w), JSON.stringify(L)); } catch { } };
export const saveHero = (id, p, rev, d = 1) => { const L = heroes(), h = L.find(h => h.id === id); if (h) { h.p = p; h.d = d; if (rev !== undefined) h.rev = rev; } else L.push({ id, p, rev: rev || 0, d }); put(L); };
export const setRev = (id, rev) => { const L = heroes(), h = L.find(h => h.id === id); if (h) { h.rev = rev; h.d = 0; put(L); } };
export const dropHero = (id, w = who) => put(heroes(w).filter(h => h.id !== id), w);
const forMe = (ev, id) => ev.filter(e => e[0][0] !== '@' || e[0] === '@' + id).map(e => e[0][0] === '@' ? e.slice(1) : e);
export class Solo {
  constructor(prof) { this.me = 'p1'; this.sim = new Sim(); this.sim.join('p1', prof); this.host = true; this.solo = true; this.acc = 0; this.q = []; this.sync(); }
  sync() { this.s = this.sim.view(this.me); this.pv = this.sim.priv(this.me); }
  act(a) { this.sim.act(this.me, a); }
  run(dt) { this.acc = Math.min(this.acc + dt, 1); while (this.acc >= 1 / 30) { this.sim.step1(1 / 30); this.acc -= 1 / 30; } const e = this.sim.ev; this.sim.ev = []; this.q.push(...forMe(e, this.me)); if (this.q.length > 400) this.q.splice(0, 200); this.s = this.sim.view(this.me); if (this.sim.dirty.has(this.me)) { this.pv = this.sim.priv(this.me); this.changed = true; } return e; }
  poll(dt) { this.run(dt); this.sim.dirty.clear(); const e = this.q; this.q = []; return e; }
  close() { }
}

// ---------- salas pela internet ----------
// O servidor do Lumiar apresenta os jogadores; dois serviços públicos (MQTT) ficam de reforço. O aviso vai sempre cifrado pelo código da sala.
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }, BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[b % 24]).join(''), enc = new TextEncoder(), dec = new TextDecoder();
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; }, mstr = s => { const b = enc.encode(s); return cat([b.length >> 8, b.length & 255], b); }, pkt = (h, ...b) => { const d = cat(...b), l = []; let n = d.length; do { let x = n % 128; n = n >> 7; if (n) x |= 128; l.push(x); } while (n); return cat([h], l, d); };
class Signal { // role: 'h' (dono) ou 'g' (convidado)
  constructor(code, role) { this.code = code; this.me = role + rid(10); this.role = role; this.ws = []; this.seen = new Set(); }
  async open() {
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('lumiar-rpg-v1'), iterations: 200000 }, await crypto.subtle.importKey('raw', enc.encode(this.code), 'PBKDF2', false, ['deriveBits']), 512));
    this.key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']); this.base = 'lumiar1/' + Array.from(bits.slice(32, 48), b => b.toString(16).padStart(2, '0')).join('') + '/';
    try { await Promise.any([...BROKERS.map((u, i) => this.link(u, i)), ...(NUVEM ? [this.casa(BROKERS.length)] : [])]); } catch { this.close(); throw Error('Sem conexão com o serviço de salas. Confira a internet.'); } return this;
  }
  casa(i, n = 0) { // ponto de encontro próprio
    return new Promise((ok, no) => {
      if (this.bye) return no(); const w = this.ws[i] = new WebSocket(salaEm(this.base.slice(8, -1), this.me)); let hb, cai; w.binaryType = 'arraybuffer'; w.nosso = true; const t = setTimeout(() => { no(); w.close(); }, 12000);
      w.onopen = () => { clearTimeout(t); w.up = true; n = 0; ok(); let vivo = true; w.bate = () => vivo = true; hb = setInterval(() => { if (!vivo) return w.close(); vivo = false; w.readyState === 1 && w.send('p'); }, 30000); }; w.onerror = () => no();
      w.onmessage = e => { if (typeof e.data === 'string') return w.bate(); this.read(new Uint8Array(e.data)); };
      w.onclose = () => { clearTimeout(t); clearInterval(hb); w.up = false; no(); if (!this.bye) setTimeout(() => this.casa(i, n + 1).catch(() => { }), Math.min(60000, 4000 * 2 ** n)); };
    });
  }
  link(url, i) {
    return new Promise((ok, no) => {
      if (this.bye) return no(); const w = this.ws[i] = new WebSocket(url, 'mqtt'); let buf = new Uint8Array(0), hb; w.binaryType = 'arraybuffer'; const t = setTimeout(() => { no(); w.close(); }, 16000);
      w.onopen = () => w.send(pkt(0x10, mstr('MQTT'), [4, 2, 0, 60], mstr('lm' + rid(16)))); w.onerror = () => no();
      w.onclose = () => { clearTimeout(t); clearInterval(hb); w.up = false; no(); if (!this.bye) setTimeout(() => this.link(url, i).catch(() => { }), 4000); };
      w.onmessage = e => { buf = cat(buf, new Uint8Array(e.data)); for (;;) { let n = 0, m = 1, k = 1, b; do { if (k >= buf.length) return; b = buf[k++]; n += (b & 127) * m; m *= 128; } while (b & 128 && k < 5); if (n > 60000) return w.close(); if (buf.length < k + n) return; const h = buf[0] >> 4, d = buf.slice(k, k + n); buf = buf.slice(k + n);
        if (h === 2) { if (d[1]) return w.close(); w.send(pkt(0x82, [0, 1], mstr(this.base + (this.role === 'h' ? 'h' : this.me)), [0])); hb = setInterval(() => w.readyState === 1 && w.send(new Uint8Array([0xc0, 0])), 25000); } else if (h === 9) { clearTimeout(t); w.up = true; ok(); } else if (h === 3) this.read(d.slice(2 + d[0] * 256 + d[1])); } };
    });
  }
  async read(d) { try { const m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, this.key, d.slice(12)))); if (this.seen.has(m.id)) return; if (this.seen.size > 500) this.seen.clear(); this.seen.add(m.id); this.on && this.on(m); } catch { } }
  async send(type, dst, sdp, reserva) { const iv = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify({ id: rid(12), type, src: this.me, sdp, reserva })))), p = pkt(0x30, mstr(this.base + dst), iv, d), q = cat([dst.length], enc.encode(dst), iv, d); for (const w of this.ws) if (w && w.up && w.readyState === 1) w.send(w.nosso ? q : p); }
  close() { this.bye = true; for (const w of this.ws) if (w) w.close(); }
}

const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2000); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
const ticker = (f, ms) => { let w; try { w = new Worker(new URL('./tique.js', import.meta.url)); } catch { const i = setInterval(f, ms); return () => clearInterval(i); } w.onmessage = f; w.postMessage(ms); return () => w.terminate(); }; // segue rodando com a aba escondida

export class Host extends Solo {
  constructor(prof) { super(prof); this.solo = false; this.peers = new Map(); this.seq = 1; this.out = []; this.lt = performance.now(); this.bt = 0; }
  async start() { this.code = rid(6); this.sig = await new Signal(this.code, 'h').open(); this.sig.on = m => this.signal(m).catch(() => { }); this.lt = performance.now(); this.stop = ticker(() => this.tick(), 33); return this; }
  async signal(m) {
    if (m.type !== 'OFFER' || typeof m.src !== 'string' || !/^g[A-Z]{10}$/.test(m.src)) return; let p = this.peers.get(m.src); if (p) { if (p.ans) this.sig.send('ANSWER', m.src, p.ans); return; } if (this.peers.size > 8) return;
    const pc = new RTCPeerConnection(ICE); p = { pc, n: 0, win: 0, ev: [] }; this.peers.set(m.src, p); pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) this.drop(m.src); };
    pc.ondatachannel = e => { const d = p.dc = e.channel; d.onmessage = e => this.msg(m.src, p, e.data); d.onclose = () => this.drop(m.src); }; setTimeout(() => { if (!p.id) this.drop(m.src); }, 25000);
    if (m.reserva) { const g = await this.gelo(); if (g.length) pc.setConfiguration({ iceServers: [...ICE.iceServers, ...g] }); } await pc.setRemoteDescription(m.sdp); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); p.ans = pc.localDescription; this.sig.send('ANSWER', m.src, p.ans);
  }
  gelo() { if (!this.gl || Date.now() - this.glT > 36e5) { this.glT = Date.now(); this.gl = reserva(); } return this.gl; }
  msg(src, p, data) {
    if (typeof data !== 'string' || data.length > 40000) return; const n = Date.now(); if (n - p.win > 1000) { p.win = n; p.n = 0; } if (++p.n > 90) return; let m; try { m = JSON.parse(data); } catch { return; } if (!m || typeof m !== 'object') return;
    if (!p.id) { if (m.k !== 'join') return; if (Object.keys(this.sim.pl).length >= 4) return p.dc.send(JSON.stringify({ k: 'err', m: 'O grupo já tem 4 heróis.' })); const id = 'p' + (++this.seq); if (!this.sim.join(id, m.p)) return p.dc.send(JSON.stringify({ k: 'err', m: 'Herói inválido.' })); p.id = id; p.dc.send(JSON.stringify({ k: 'hi', id, s: this.sim.view(id), pv: this.sim.priv(id) })); }
    else if (m.k === 'bye') this.drop(src); else if (m.k === 'a') { try { this.sim.act(p.id, m.a); } catch (e) { console.warn(e); } }
  }
  drop(src) { const p = this.peers.get(src); if (!p) return; this.peers.delete(src); if (p.id) this.sim.leave(p.id); try { p.pc.close(); } catch { } }
  tick() {
    const n = performance.now(), dt = Math.min(1, (n - this.lt) / 1000); this.lt = n; this.out.push(...this.run(dt)); if ((this.bt += dt) < .06) return; this.bt = 0;
    for (const p of this.peers.values()) if (p.id && p.dc.readyState === 'open') { p.ev.push(...forMe(this.out, p.id)); p.pd = p.pd || this.sim.dirty.has(p.id); if (p.dc.bufferedAmount > 1e5) continue; const m = { k: 's', s: this.sim.view(p.id), ev: p.ev }; if (p.pd) { m.pv = this.sim.priv(p.id); p.pd = false; } p.ev = []; p.dc.send(JSON.stringify(m)); } this.out = []; this.sim.dirty.clear();
  }
  poll() { const e = this.q; this.q = []; return e; }
  close() { this.stop && this.stop(); for (const p of this.peers.values()) { try { p.dc?.send('{"k":"end"}'); } catch { } setTimeout(() => p.pc.close(), 300); } this.sig && this.sig.close(); }
}
const safe = t => JSON.parse(t, (k, v) => typeof v === 'string' ? v.replace(/[<>&"'`]/g, '') : v); // o que vem de fora nunca vira HTML
export class Guest {
  constructor() { this.ev = []; this.solo = false; this.host = false; }
  // Tenta a ligação direta; se uma das redes bloquear, tenta de novo pelo caminho reserva
  async connect(code, prof, aviso) { try { return await this.tenta(code, prof); } catch (e) { if (!e.rede) throw e; const g = await reserva(); if (!g.length) throw e; aviso && aviso('A ligação direta não passou. Tentando o caminho reserva...'); return await new Guest().tenta(code, prof, g); } }
  async tenta(code, prof, gelo) {
    this.code = code; const sig = this.sig = await new Signal(code, 'g').open(), pc = this.pc = new RTCPeerConnection(gelo ? { iceServers: [...ICE.iceServers, ...gelo] } : ICE), dc = this.dc = pc.createDataChannel('jogo', { ordered: true });
    return new Promise((ok, no) => {
      let up = false, ans = false, rep, t; const net = 'Achei a sala, mas uma das redes bloqueou a ligação direta. Tente outra rede.', fail = m => { clearTimeout(t); clearInterval(rep); if (up) { if (!this.bye) { this.bye = true; this.onlost && this.onlost(m); } } else { no(Object.assign(Error(m), { rede: ans && m === net })); this.close(); } }; t = setTimeout(() => fail(ans ? net : 'Sala não encontrada. Confira o código e se o dono está com o jogo aberto.'), 18000);
      sig.on = m => { if (m.type === 'ANSWER' && !ans) { ans = true; clearInterval(rep); if (NUVEM && !gelo) { clearTimeout(t); t = setTimeout(() => fail(net), 9000); } pc.setRemoteDescription(m.sdp).catch(() => fail('A resposta da sala veio errada. Tente de novo.')); } };
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') fail(up ? 'A conexão com a sala caiu.' : net); }; dc.onopen = () => dc.send(JSON.stringify({ k: 'join', p: prof })); dc.onclose = () => fail('A conexão com a sala caiu.');
      dc.onmessage = e => { const m = safe(e.data); if (m.k === 'hi') { clearTimeout(t); up = true; this.me = m.id; this.s = m.s; this.pv = m.pv; sig.close(); ok(this); } else if (m.k === 's') { this.s = m.s; if (m.pv) { this.pv = m.pv; this.changed = true; } this.ev.push(...m.ev); if (this.ev.length > 600) this.ev.splice(0, 300); } else if (m.k === 'err') fail(m.m); else if (m.k === 'end') fail('O dono da sala encerrou a partida.'); };
      pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => gathered(pc)).then(() => { const f = () => sig.send('OFFER', 'h', pc.localDescription, gelo ? 1 : undefined); f(); rep = setInterval(f, 4000); }).catch(() => fail('Este navegador não aceita a conexão direta.'));
    });
  }
  act(a) { if (this.dc.readyState === 'open') this.dc.send(JSON.stringify({ k: 'a', a })); }
  poll() { const e = this.ev; this.ev = []; return e; }
  close() { this.bye = true; try { this.dc.send('{"k":"bye"}'); } catch { } setTimeout(() => this.pc && this.pc.close(), 200); this.sig && this.sig.close(); }
}
