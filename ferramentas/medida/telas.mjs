// Fotos da tela inteira, com botões, em tamanhos de celular e de computador
// Uso: node ferramentas/medida/telas.mjs pasta/de/saida [pasta do portal] [tamanhos: 874x290,667x375] [cenas: parado,mira,recarga,pausa,menu]
import {createServer} from 'node:http';
import {mkdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {LIBERADO} from '../../testes/apoio.js';

const [sai, raiz = 'dist/portal', quais = '874x402,874x290,667x375,800x360,1280x720', cenas = 'parado,mira'] = process.argv.slice(2);
if (!sai) throw Error('Diga a pasta de saída');
mkdirSync(sai, {recursive: true});
// Borda segura de cada aparelho: esquerda, direita e baixo
const BORDA = {'874x402': [62, 62, 20], '874x290': [62, 62, 20], '800x360': [30, 0, 0]},
  tipos = {html: 'text/html', js: 'text/javascript', wav: 'audio/wav', jpg: 'image/jpeg', png: 'image/png'},
  srv = createServer((q, r) => {
    try {
      const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname));
      r.writeHead(200, {'content-type': tipos[f.split('.').pop()] || 'application/octet-stream'}).end(readFileSync(f));
    } catch (e) {
      r.writeHead(404).end();
    }
  }).listen(8778);
const nav = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
for (const t of quais.split(',')) {
  const [width, height] = t.split('x').map(Number),
    cel = height < 600,
    c = await nav.newContext({viewport: {width, height}, hasTouch: cel, isMobile: cel, deviceScaleFactor: 1});
  await c.route(u => u.hostname !== '127.0.0.1', r => r.abort());
  await c.addInitScript(g => {
    window.arenaStop = 1;
    let a = 7;
    window.semear = n => (a = n);
    Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('foto', 'NotAllowedError'));
    Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('foto', 'NotAllowedError'));
    localStorage.setItem('arena-carreira', g);
    localStorage.setItem('visor-teclas', '1');
  }, LIBERADO.replace('4000', '9000'));
  const p = await c.newPage(),
    b = BORDA[t];
  p.on('pageerror', e => console.log('ERRO', e.message));
  if (b) await (await c.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride', {insets: {left: b[0], right: b[1], bottom: b[2]}}).catch(e => console.log('sem borda', e.message));
  await p.goto('http://127.0.0.1:8778/index.html?lang=pt', {waitUntil: 'domcontentloaded'});
  await p.waitForFunction(() => window.arenaOk && arena.ai.every(b => b.g.weapon === arena.TIPO[b.tipo].arma), null, {timeout: 120000});
  const foto = n => p.screenshot({path: path.join(sai, `${t}-${n}.png`), timeout: 90000});
  if (cenas.includes('menu')) await foto('menu');
  await p.evaluate(() => { window.passa = (n, f) => { const R = arena.R, r = R.render; R.render = () => {}; try { for (let i = 0; i < n; i++) { if (f) f(i); arena.draw(1 / 60); } } finally { R.render = r; } }; });
  for (const b of ['#vb', '#go']) await (cel ? p.tap(b) : p.click(b));
  await p.waitForFunction(() => arena.E.run && document.getElementById('start').hidden, null, {timeout: 120000});
  await p.waitForFunction(() => arena.ARM.every(a => arena.fp.W[a.id] && arena.fp.W[a.id].ok), null, {timeout: 60000}).catch(() => {});
  for (const q of cenas.split(',')) {
    if (q === 'menu') continue;
    await p.evaluate(async q => {
      const A = arena, P = A.P, E = A.E;
      semear(11);
      if (A.detalhe) A.detalhe.on = A.extra.brilho = true; // sem placa de vídeo, o jogo desliga o acabamento sozinho; na foto ele aparece
      A.C.revidam = false;
      P.hp = 80; P.rel = 0; E.firing = false; E.aimOn = q === 'mira';
      P.p.set(A.lugar.h.ini[0], 1.62, A.lugar.h.ini[1]); P.yaw = A.lugar.h.ini[2]; P.pitch = -0.03;
      const f = [-Math.sin(P.yaw), -Math.cos(P.yaw)], d = [-f[1], f[0]];
      A.ai.forEach(b => { b.off = true; b.g.visible = false; b.wait = 1e9; });
      A.ai.filter(b => ['assalto', 'atirador', 'granadeiro'].includes(b.tipo)).forEach((b, i) => {
        Object.assign(b, {off: false, dead: 0, born: 0, fora: false, lum: 1}); b.g.visible = true; b.g.fade(1);
        const m = [5, 7.5, 10][i], q = [0, 1.9, -2.2][i];
        b.p.set(P.p.x + f[0] * m + d[0] * q, 0, P.p.z + f[1] * m + d[1] * q); b.g.position.copy(b.p); b.yaw = b.g.rotation.y = P.yaw + Math.PI;
        b.g.light(0.9);
        for (let k = 0; k < 40; k++) b.g.step(1 / 60, 0, {aim: 0, low: 0, ergue: 0});
      });
      A.mags[A.cur] = 12;
      if (q === 'recarga') A.reload();
      passa(40, () => { P.cool = 0; });
      if (q === 'recarga') P.rel = P.relT * 0.55;
      // Movimento: simula alguns quadros de verdade
      if (['correr', 'agachar', 'pular', 'deslizar'].includes(q)) {
        const R = A.R, r = R.render; R.render = () => {};
        const anda = (n, f) => { for (let i = 0; i < n; i++) { if (f) f(i); A.step(1 / 60); A.draw(1 / 60); } };
        A.agacha(false); anda(3); E.entrada = 'mouse'; E.mv = {x: 0, y: q === 'agachar' ? 0 : -1}; A.quer.corre = q !== 'pular' && q !== 'agachar';
        if (q === 'agachar') A.agacha(true); if (q === 'pular') A.pula();
        anda(q === 'pular' ? 14 : q === 'correr' ? 34 : 24); if (q === 'deslizar') { A.agacha(true); anda(14); }
        R.render = r; E.mv = {x: 0, y: 0}; A.quer.corre = false; E.entrada = document.body.classList.contains('mouse') ? 'mouse' : 'toque';
      }
      if (q === 'pausa') document.getElementById('open').click();
      document.getElementById('msg').style.opacity = 0;
      A.hud(1 / 60); A.draw(1e-4);
    }, q);
    await foto(q);
  }
  await c.close();
}
await nav.close();
srv.close();
