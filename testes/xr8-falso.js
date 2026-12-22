// Rastreio falso: mesma interface do XR Engine, com pose, pontos e imagem dadas pelo teste.
// O teste define window.lugarFalso = {pontos: [{id, position}]} e chama xrFalso.quadro().
(() => {
  let mods = [], canvas = null, vivo = false;
  const F = window.xrFalso = {
    pos: {x: 0, y: 1.4, z: 0}, yaw: 0, status: 'NORMAL', recentros: 0,
    olhar(yaw, x = F.pos.x, z = F.pos.z) { F.yaw = yaw; F.pos = {x, y: 1.4, z}; },
    quadro() {
      if (!vivo) return;
      const asp = canvas.width / canvas.height, f = 1 / Math.tan(Math.PI / 6), n = .01, l = 1000;
      const intrinsics = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0];
      const meio = Math.atan(asp / f), s = Math.sin(F.yaw), c = Math.cos(F.yaw);
      // A câmera só enxerga o que está na frente dela
      const worldPoints = (window.lugarFalso ? window.lugarFalso.pontos : []).filter(p => { const x = p.position.x - F.pos.x, z = p.position.z - F.pos.z, fr = -x * s - z * c, la = x * c - z * s; return fr > .2 && Math.abs(Math.atan2(la, fr)) < meio; });
      const reality = {intrinsics, position: {...F.pos}, rotation: {x: 0, y: Math.sin(F.yaw / 2), z: 0, w: Math.cos(F.yaw / 2)}, trackingStatus: F.status, trackingReason: '', worldPoints};
      for (const m of mods) m.onUpdate && m.onUpdate({processCpuResult: {reality}});
      for (const m of mods) m.onRender && m.onRender();
    }
  };
  window.XR8 = {
    loadChunk: async () => {}, addCameraPipelineModules: m => { mods.push(...m); }, clearCameraPipelineModules: () => { mods = []; },
    GlTextureRenderer: {pipelineModule: () => ({name: 'textura'})},
    XrController: {configure() {}, pipelineModule: () => ({name: 'rastreio'}), updateCameraProjectionMatrix() {}, recenter() { F.recentros++; }},
    XrConfig: {device: () => ({ANY: 'any'}), camera: () => ({BACK: 'back'})},
    run({canvas: c}) {
      canvas = c; vivo = true; const g = c.getContext('2d'), h = g.createLinearGradient(0, 0, 0, c.height);
      h.addColorStop(0, '#dfe3e6'); h.addColorStop(.6, '#b9bec2'); h.addColorStop(.61, '#8a7f70'); h.addColorStop(1, '#6d6357'); g.fillStyle = h; g.fillRect(0, 0, c.width, c.height);
      for (const m of mods) m.onStart && m.onStart(); setTimeout(() => F.quadro(), 30);
    },
    stop() { vivo = false; }
  };
  setTimeout(() => dispatchEvent(new Event('xrloaded')), 0);
})();
