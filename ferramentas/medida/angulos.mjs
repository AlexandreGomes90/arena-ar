// Fotos de um local em vários ângulos fixos, no PC e no celular com barras
// Uso: node ferramentas/medida/angulos.mjs pasta/de/saida [pasta do portal] [locais] [celular]
import {createServer} from 'node:http';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {LIBERADO} from '../../testes/apoio.js';
const [sai, raiz = 'dist/portal', locais = 'galpao,rua,garagem', cel] = process.argv.slice(2);
mkdirSync(sai, {recursive: true});
const srv = createServer((q, r) => { try { const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)); r.writeHead(200, {'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream'}).end(readFileSync(f)); } catch (e) { r.writeHead(404).end(); } }).listen(8779);
const nav = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}),
  c = await nav.newContext(cel ? {viewport: {width: 874, height: 290}, hasTouch: true, isMobile: true} : {viewport: {width: 960, height: 540}});
await c.route(u => u.hostname !== '127.0.0.1', r => r.abort());
await c.addInitScript(g => { window.arenaStop = 1; Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('foto', 'NotAllowedError')); localStorage.setItem('arena-carreira', g); localStorage.setItem('visor-teclas', '1'); }, LIBERADO);
const p = await c.newPage(); p.on('pageerror', e => console.log('ERRO', e.message));
await p.goto('http://127.0.0.1:8779/index.html?lang=pt', {waitUntil: 'domcontentloaded'}); await p.waitForFunction(() => window.arenaOk, null, {timeout: 120000}); await p.click('#vb'); await p.click('#go'); await p.waitForFunction(() => arena.E.run && document.getElementById('start').hidden, null, {timeout: 120000}); await p.waitForTimeout(1500);
const A = {galpao: [[0, 6.2, 0], [-8.5, 0.5, -1.1], [8.5, -6, 2.2], [-1.5, -6.5, 3.6], [-4.2, 1.6, 0.9], [0.9, 1.6, -0.3]], rua: [[0, 11.4, 0], [0, 2, 0], [0, -3, 3.14], [-3.5, 8.5, -0.6], [3.5, -7.5, 1.1], [-4.4, 3.6, 1.1]], garagem: [[0, 6.6, 0], [-9.5, 0, -1.57], [9.3, -5, 2.0], [0, -6, 3.14], [-4, 5, 0.9], [4, 1, 0.9]]};
for (const l of locais.split(',')) { let i = 0; for (const v of A[l]) { const t = await p.evaluate(async ([l, v]) => { const A = arena, P = A.P; if (!A.lugar || A.lugar.nome !== l) { await A.vai(l); A.setMode('sala'); } A.C.revidam = false; A.ai.forEach(b => { b.off = true; b.g.visible = false; b.wait = 1e9; }); P.p.set(v[0], 1.62, v[1]); P.yaw = v[2]; P.pitch = -0.05; for (let k = 0; k < 3; k++) A.draw(1 / 60); return A.R.domElement.toDataURL('image/jpeg', 0.92); }, [l, v]); writeFileSync(path.join(sai, `${l}-${++i}.jpg`), Buffer.from(t.split(',')[1], 'base64')); } }
await nav.close(); srv.close();
