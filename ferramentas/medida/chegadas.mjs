// Mapa visto de cima com as chegadas dos inimigos: de onde vêm, a que distância e se dava para ver
// Uso: npm run portal, e depois node ferramentas/medida/chegadas.mjs saida.json [pasta do portal] [chegadas por local=100]
import {createServer} from 'node:http';
import {readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {LIBERADO} from '../../testes/apoio.js';
const [sai, raiz = 'dist/portal', N = 100] = process.argv.slice(2);
const srv = createServer((q, r) => { try { const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)); r.writeHead(200, {'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream'}).end(readFileSync(f)); } catch (e) { r.writeHead(404).end(); } }).listen(8776);
const nav = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}),
  c = await nav.newContext({viewport: {width: 320, height: 160}});
await c.route(u => u.hostname !== '127.0.0.1', r => r.abort());
await c.addInitScript(g => {
  window.arenaStop = 1; let a = 7; window.semear = n => (a = n);
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  localStorage.setItem('arena-carreira', g);
}, LIBERADO);
const p = await c.newPage();
p.on('pageerror', e => console.log('ERRO', e.message));
await p.goto('http://127.0.0.1:8776/index.html?lang=pt', {waitUntil: 'domcontentloaded'});
await p.waitForFunction(() => window.arenaOk, null, {timeout: 120000});
const o = {};
for (const l of ['galpao', 'rua', 'garagem']) {
  o[l] = await p.evaluate(async ([l, N]) => {
    const A = arena, P = A.P, c = A.car; c.sobrevive = true; c.oferece = null; A.C.local = l; c.S.nivel = 0; await A.vai(l); const sai = [], V = (x, y, z) => P.p.clone().set(x, y, z);
    const dentro = (o, d, b) => { let a = 0, z = 1; const O = [o.x, o.y, o.z], D = [d.x, d.y, d.z]; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (O[i] < b[i] || O[i] > b[i + 3]) return false; continue; } let p = (b[i] - O[i]) / D[i], q = (b[i + 3] - O[i]) / D[i]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); z = Math.min(z, q); } return a < z; };
    const livre = (x, y, z) => !A.B.some(b => dentro(P.p, {x: x - P.p.x, y: y - P.p.y, z: z - P.p.z}, b));
    for (let s = 1; sai.length < N && s < 40; s++) {
      semear(s * 991); A.setMode('sala'); c.start(); const visto = new Map(); let w = null, alvo = 0;
      for (let t = 0; t < 400 && !c.fim && sai.length < N; t += 1 / 30) {
        P.hp = 100;
        // Anda devagar entre pontos do lugar e olha para o inimigo mais perto
        if (!w || (alvo -= 1 / 30) < 0) { w = A.E.WP[Math.floor(Math.random() * A.E.WP.length)]; alvo = 7; }
        const dx = w[0] - P.p.x, dz = w[1] - P.p.z, d = Math.hypot(dx, dz), k = Math.cos(P.yaw), q = Math.sin(P.yaw); A.mover(0, 0); if (d > 0.5) A.mover((dx * k - dz * q) / d * 0.6, (dx * q + dz * k) / d * 0.6);
        const v = A.bots.filter(b => !b.off && !b.dead).sort((a, b) => a.p.distanceTo(P.p) - b.p.distanceTo(P.p))[0];
        if (v) { const y = Math.atan2(P.p.x - v.p.x, P.p.z - v.p.z), e = Math.atan2(Math.sin(y - P.yaw), Math.cos(y - P.yaw)); P.yaw += Math.max(-0.1, Math.min(0.1, e)); }
        const antes = new Set(A.bots.filter(b => !b.off && !b.dead)), jog = [P.p.x, P.p.z, P.yaw];
        A.step(1 / 30);
        for (const b of A.bots) {
          if (b.off || b.dead) { visto.delete(b); continue; }
          if (!antes.has(b)) { const x = b.p.x, z = b.p.z, d = Math.hypot(x - P.p.x, z - P.p.z), f = (-(x - P.p.x) * Math.sin(P.yaw) - (z - P.p.z) * Math.cos(P.yaw)) / d, vis = f > 0.55 && (livre(x, 1.6, z) || livre(x, 1, z) || livre(x, 0.4, z)); if (sai.length < N) sai.push({x, z, d, vis, tipo: b.tipo, jog, outros: [...antes].map(o => [o.p.x, o.p.z])}); visto.set(b, 0); }
          else { const t = visto.get(b) + 1 / 30; visto.set(b, t); if (t > 4) { A.hurtBot(b, 1e6, 'tiro'); } }
        }
      }
      c.stop();
    }
    return {L: {...A.L}, B: A.B.map(b => [...b]), WP: A.E.WP.map(w => [...w]), ini: A.lugar.h.ini, sai};
  }, [l, +N]);
  const s = o[l].sai, q = (a, b) => s.filter(e => e.d >= a && e.d < b).length; let lado = 0, perto = 0; for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i], an = e => Math.atan2(e.x - b.jog[0], e.z - b.jog[1]), g = Math.abs(Math.atan2(Math.sin(an(a) - an(b)), Math.cos(an(a) - an(b)))); if (g < 0.6) lado++; if (Math.hypot(a.x - b.x, a.z - b.z) < 5) perto++; }
  console.log(l, 'área', Object.values(o[l].L).map(v => +v.toFixed(1)).join(' '), '| pontos', o[l].WP.length, '| <6 m:', q(0, 6), '| 6-9:', q(6, 9), '| 9-16:', q(9, 16.01), '| >16:', q(16.01, 99), '| à vista:', s.filter(e => e.vis).length, '| seguidos do mesmo lado:', lado, '| seguidos a menos de 5 m:', perto);
}
writeFileSync(sai, JSON.stringify(o));
await nav.close(); srv.close();
