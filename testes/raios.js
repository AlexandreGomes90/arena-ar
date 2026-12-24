// Lança raios do olho da pessoa contra caixas: só vira ponto o que a câmera poderia ver, com o que está na frente tapando o que está atrás.
// Caixa: [x0, y0, z0, x1, y1, z1, textura de 0 a 1, opacidade de 0 a 1]. Opaco sem textura não dá ponto; vidro deixa ver atrás
export function sorteio(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function pontos(caixas, olho, R, n = 2500) {
  const o = [];
  for (let v = 0; v < n * 3 && o.length < n; v++) {
    const yaw = R() * 6.283, alto = -0.95 + 1.35 * R(), hs = [];
    const d = [Math.sin(yaw) * Math.cos(alto), Math.sin(alto), -Math.cos(yaw) * Math.cos(alto)];
    const e = [olho[0] + (R() - 0.5) * 0.15, olho[1] + (R() - 0.5) * 0.1, olho[2] + (R() - 0.5) * 0.15];
    for (const b of caixas) {
      let t0 = 1e-3, t1 = 40;
      for (let i = 0; i < 3; i++) {
        const x = (b[i] - e[i]) / d[i], y = (b[i + 3] - e[i]) / d[i];
        t0 = Math.max(t0, Math.min(x, y));
        t1 = Math.min(t1, Math.max(x, y));
      }
      if (t0 <= t1 && t0 > 0.01) hs.push([t0, b[6] ?? 1, b[7] ?? 1]);
    }
    hs.sort((p, q) => p[0] - q[0]);
    for (const [t, textura, opaco] of hs) {
      if (R() > opaco) continue;
      if (R() < textura) {
        const s = 0.02 + t * 0.008;
        o.push({x: e[0] + d[0] * t + (R() - 0.5) * 2 * s, y: e[1] + d[1] * t + (R() - 0.5) * 2 * s, z: e[2] + d[2] * t + (R() - 0.5) * 2 * s});
      }
      break;
    }
  }
  return o;
}
export const sala = (w, z0, z1, h = 2.6) => [[-w / 2 - 0.1, 0, z0, -w / 2, h, z1], [w / 2, 0, z0, w / 2 + 0.1, h, z1], [-w / 2, 0, z1, w / 2, h, z1 + 0.1], [-w / 2 - 0.1, -0.2, z0, w / 2 + 0.1, 0, z1]];
