// Rastreio falso: mesma interface do XR Engine, com pose, pontos e imagem dadas pelo teste.
// O teste define window.lugarFalso = {pontos: [{id, position}]} e chama xrFalso.quadro().
(() => {
  let mods = [], canvas = null, vivo = false;
  const F = window.xrFalso = {
    metro: 0, // metros por unidade. Com valor, a mão balança e o sensor de movimento conta a mesma história
    pos: {x: 0, y: 1.4, z: 0}, yaw: 0, status: 'NORMAL', recentros: 0, alto: 1.4,
    olhar(yaw, x = F.pos.x, z = F.pos.z) { F.yaw = yaw; F.pos = {x, y: F.alto, z}; },
    quadro() {
      if (!vivo) return;
      const mao = F.metro ? balanca() : [0, 0, 0];
      const asp = canvas.width / canvas.height, f = 1 / Math.tan(Math.PI / 6), n = .01, l = 1000;
      const intrinsics = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0];
      const meio = Math.atan(asp / f), s = Math.sin(F.yaw), c = Math.cos(F.yaw);
      // A câmera só enxerga o que está na frente dela
      const worldPoints = (window.lugarFalso ? window.lugarFalso.pontos : []).filter(p => { const x = p.position.x - F.pos.x, z = p.position.z - F.pos.z, fr = -x * s - z * c, la = x * c - z * s; return fr > .2 && Math.abs(Math.atan2(la, fr)) < meio; });
      // Parede opaca esconde o que está atrás dela; vidro não
      const corta = (p, [x0, z0, x1, z1]) => { const v = (ax, az, bx, bz, qx, qz) => (bx - ax) * (qz - az) - (bz - az) * (qx - ax), a = [F.pos.x, F.pos.z], b = [p.position.x, p.position.z]; return v(...a, ...b, x0, z0) * v(...a, ...b, x1, z1) < 0 && v(x0, z0, x1, z1, ...a) * v(x0, z0, x1, z1, ...b) < 0; };
      const paredes = window.lugarFalso && window.lugarFalso.paredes || [];
      const reality = {intrinsics, position: {x: F.pos.x + mao[0], y: F.pos.y + mao[1], z: F.pos.z + mao[2]}, rotation: {x: 0, y: Math.sin(F.yaw / 2), z: 0, w: Math.cos(F.yaw / 2)}, trackingStatus: F.status, trackingReason: '', worldPoints: worldPoints.filter(p => !paredes.some(q => corta(p, q)))};
      pinta(canvas); for (const m of mods) m.onUpdate && m.onUpdate({processCpuResult: {reality}});
      for (const m of mods) m.onRender && m.onRender();
    }
  };
  // Balanço da mão, em metros, e a aceleração dele no referencial do aparelho, com ruído. iPhone manda os sinais trocados
  function balanca() {
    const t = performance.now() / 1000, p = [0, 0, 0], a = [0, 0, 0], r = v => (Math.random() - 0.5) * v;
    for (const [k, f, m, d] of [[0, 0.5, 0.012, 1], [0, 1.3, 0.004, 2], [1, 0.7, 0.01, 0], [1, 1.6, 0.003, 4], [2, 0.6, 0.012, 3], [2, 1.1, 0.005, 5]]) {
      const w = f * 2 * Math.PI, s = m * Math.sin(w * t + d);
      p[k] += s;
      a[k] -= s * w * w;
    }
    const s = Math.sin(F.yaw), c = Math.cos(F.yaw), g = F.sinal || 1, q = [a[0] * c - a[2] * s + r(0.1) + 0.02, a[1] + r(0.1), a[0] * s + a[2] * c + r(0.1)].map(v => v * g);
    dispatchEvent(new DeviceMotionEvent('devicemotion', {acceleration: {x: q[0], y: q[1], z: q[2]}, accelerationIncludingGravity: {x: q[0], y: q[1] + 9.81 * g, z: q[2]}}));
    return p.map(v => (v + r(0.004)) / F.metro);
  }
  window.XR8 = {
    loadChunk: async () => {}, addCameraPipelineModules: m => { mods.push(...m); }, clearCameraPipelineModules: () => { mods = []; },
    GlTextureRenderer: {pipelineModule: () => ({name: 'textura'})},
    XrController: {configure() {}, pipelineModule: () => ({name: 'rastreio'}), updateCameraProjectionMatrix() {}, recenter() { F.recentros++; }},
    XrConfig: {device: () => ({ANY: 'any'}), camera: () => ({BACK: 'back'})},
    run({canvas: c}) {
      canvas = c; vivo = true;
      for (const m of mods) m.onStart && m.onStart(); setTimeout(() => F.quadro(), 30);
    },
    stop() { vivo = false; }
  };
  // Redesenha sempre: mudar o tamanho do canvas apaga a imagem
  function pinta(c) { const g = c.getContext('2d'), h = g.createLinearGradient(0, 0, 0, c.height);
      h.addColorStop(0, '#dfe3e6'); h.addColorStop(.6, '#b9bec2'); h.addColorStop(.61, '#8a7f70'); h.addColorStop(1, '#6d6357'); g.fillStyle = h; g.fillRect(0, 0, c.width, c.height); }
  setTimeout(() => dispatchEvent(new Event('xrloaded')), 0);
})();
