// Portal: de onde os inimigos chegam. Longe, escondidos, espalhados, e cada tipo luta na sua distância
import {test, expect, montado, TUDO} from './portal-apoio.js';
montado();
const entra = async portal => { const p = await portal.abre({guardado: {'arena-carreira': TUDO, 'visor-teclas': '1'}, parado: true, tela: {viewport: {width: 320, height: 160}}}); return p; };
for (const local of ['galpao', 'rua', 'garagem']) test('Chegada: ' + local, async ({portal}) => {
  test.setTimeout(240000); const p = await entra(portal), r = await p.evaluate(async local => {
    const A = arena, P = A.P, c = A.car, V = (x, y, z) => P.p.clone().set(x, y, z), o = {n: 0, perto: 0, medio: 0, longe: 0, vista: 0, lado: 0, junto: 0, nunca: 0, dist: {}}; let u = null; c.sobrevive = true; c.oferece = null; A.C.local = local; c.S.nivel = 1; await A.vai(local);
    const bate = (x, y, z) => A.B.some(b => { let a = 0, e = 1; const O = [P.p.x, P.p.y, P.p.z], D = [x - P.p.x, y - P.p.y, z - P.p.z]; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (O[i] < b[i] || O[i] > b[i + 3]) return false; continue; } let m = (b[i] - O[i]) / D[i], n = (b[i + 3] - O[i]) / D[i]; if (m > n) [m, n] = [n, m]; a = Math.max(a, m); e = Math.min(e, n); } return a < e; });
    for (let s = 1; s < 9; s++) { semear(s * 313); A.setMode('sala'); c.start(); const em = new Map(); let w = null, troca = 0;
      for (let t = 0; t < 110 && !c.fim; t += 1 / 30) { P.hp = 100; if (s % 2) { if (!w || (troca -= 1 / 30) < 0) { w = A.E.WP[Math.floor(Math.random() * A.E.WP.length)]; troca = 7; } const dx = w[0] - P.p.x, dz = w[1] - P.p.z, d = Math.hypot(dx, dz) || 1, k = Math.cos(P.yaw), q = Math.sin(P.yaw); d > 0.5 ? A.mover((dx * k - dz * q) / d * 0.6, (dx * q + dz * k) / d * 0.6) : A.mover(0, 0); P.yaw += 0.006; } else A.mover(0, 0);
        const antes = new Set(A.bots.filter(b => !b.off)); A.step(1 / 30);
        for (const b of A.bots) { if (b.off || b.dead) { em.delete(b); continue; } const d = Math.hypot(b.p.x - P.p.x, b.p.z - P.p.z);
          if (!antes.has(b)) { o.n++; d < 5.9 ? o.perto++ : d < 9 ? o.medio++ : o.longe++; const f = (-(b.p.x - P.p.x) * Math.sin(P.yaw) - (b.p.z - P.p.z) * Math.cos(P.yaw)) / d; if (f > 0.55 && [1.6, 1].some(y => !bate(b.p.x, y, b.p.z))) o.vista++; const g = Math.atan2(b.p.x - P.p.x, b.p.z - P.p.z); if (u) { const a = Math.atan2(u.x - P.p.x, u.z - P.p.z) - g; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.5) o.lado++; if (Math.hypot(u.x - b.p.x, u.z - b.p.z) < 5) o.junto++; } u = {x: b.p.x, z: b.p.z}; em.set(b, {t: 0, v: 0}); continue; }
          const q = em.get(b); if (!q) continue; q.t += 1 / 30; if (b.see > 0) q.v = 1; if (q.t > 11 && q.t < 11.04 && s % 2 === 0) (o.dist[b.tipo] ||= []).push(d); if (q.t > 16) { if (!q.v) o.nunca++; A.hurtBot(b, 1e6, 'tiro'); em.delete(b); } } }
      c.stop(); }
    for (const k in o.dist) { o.dist[k].sort((a, b) => a - b); o.dist[k] = +o.dist[k][o.dist[k].length >> 1].toFixed(1); } return o; }, local);
  console.log(local, JSON.stringify(r)); expect(r.n).toBeGreaterThan(35); expect(r.perto, 'a menos de 6 m').toBe(0); expect(r.medio / r.n).toBeLessThanOrEqual(0.2); expect(r.vista, 'surgiu à vista').toBe(0); expect(r.lado / r.n, 'dois seguidos do mesmo lado').toBeLessThan(0.15); expect(r.junto / r.n, 'dois seguidos colados').toBeLessThan(0.06); expect(r.nunca / r.n, 'entrou e não achou a briga').toBeLessThan(0.05);
  expect(r.dist.invasor).toBeLessThan(6); expect(r.dist.atirador).toBeGreaterThan(r.dist.assalto + 1.5);
});
test('O jogo com câmera continua com os locais, a chegada e a distância de antes', async () => {
  const {readFileSync, readdirSync} = await import('node:fs'), {execFileSync} = await import('node:child_process'); for (const f of readdirSync('portal/locais').filter(f => /^(galpao|rua|garagem)/.test(f))) expect(readFileSync('portal/locais/' + f).equals(readFileSync('locais/' + f)), f).toBe(false);
  const s = readFileSync('jogo/inimigos.js', 'utf8'); for (const t of ['if (E.semCamera && E.lugar && E.mode === \'sala\') return surge(b);', 'if (E.semCamera && E.lugar && E.mode === \'sala\') return COMBATE']) expect(s).toContain(t);
});
