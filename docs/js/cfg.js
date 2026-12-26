// Preferências deste aparelho. trava: off, olhar (o herói olha para o mouse) ou camera (o mouse gira a câmera)
export const cfg = { trava: 'off', graf: 'auto', balanco: 'suave' }; try { Object.assign(cfg, JSON.parse(localStorage.getItem('lumiar.cfg') || '{}')); } catch { }
export const setCfg = o => { Object.assign(cfg, o); try { localStorage.setItem('lumiar.cfg', JSON.stringify(cfg)); } catch { } };
