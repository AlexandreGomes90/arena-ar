// Versão do portal: montada em dist/portal, sem câmera, sem rede e sem nada de fora da pasta
import {test as base, expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {vigia, prepara, abre, LIBERADO} from './apoio.js';
const raiz = fileURLToPath(new URL('..', import.meta.url)), pasta = raiz + 'dist/portal/', URL_PORTAL = 'http://127.0.0.1:8765/dist/portal/index.html';

const test = base.extend({
  portal: async ({playwright}, use) => {
    // Um navegador por teste: sem placa de vídeo, o desenho que sobra de um teste pesado atrasava a abertura do seguinte em mais de um minuto
    const browser = await playwright.chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
    const erros = [], fora = [], pedidos = new Map(), abertos = [];
    await use({fora, pedidos, abre: async (op = {}) => {
      const c = await browser.newContext({permissions: [], ...op.tela}); abertos.push(c);
      // Aqui nada é servido de mentira: pedido para outro endereço é falha
      await c.route(u => u.hostname !== '127.0.0.1', r => { fora.push(r.request().url()); return r.abort(); });
      await c.addInitScript(([g, q]) => { if (q) window.arenaStop = 1; let a = 1; window.semear = n => { a = n; }; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
        window.pediuCamera = 0; if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { window.pediuCamera++; return Promise.reject(Error('câmera')); };
        for (const k in g) localStorage.setItem(k, g[k]); }, [op.guardado || {}, !!op.parado]);
      const p = await c.newPage(); vigia(p, erros); p.on('response', async r => { try { pedidos.set(r.url(), (await r.body()).length); } catch (e) {} });
      await p.goto(URL_PORTAL); await p.waitForFunction(() => window.arenaOk, null, {timeout: 120000}); return p;
    }});
    for (const c of abertos) await c.close(); await browser.close();
    expect(erros, 'erros no console').toEqual([]); expect(fora, 'pedidos para fora da pasta').toEqual([]);
  },
});
test.beforeAll(() => { execFileSync('node', ['ferramentas/portal/monta.mjs'], {cwd: raiz, stdio: 'inherit'}); });
const TUDO = JSON.stringify({xp: 9000, est: {c1m1: [3, 3, 3], c1m2: [3, 3, 3], c1m3: [3, 3, 3], c2m1: [3, 3, 3], c2m2: [3, 3, 3], c2m3: [3, 3, 3]}, nivel: 0, dias: [], partidas: []}); // as seis missões abertas
const joga = async p => { await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible({timeout: 90000}); },
  lista = d => readdirSync(d).flatMap(f => statSync(d + f).isDirectory() ? lista(d + f + '/') : [d + f]);

test('Portal: o pacote só tem o que o modo sem câmera usa e cabe nos limites', () => {
  const arq = lista(pasta), nomes = arq.map(f => f.slice(pasta.length)), bytes = arq.reduce((s, f) => s + statSync(f).size, 0);
  expect(bytes).toBeLessThan(20 * 1048576); expect(arq.length).toBeLessThan(1500);
  expect(nomes.filter(f => /olho|onnx|tflite|wasm|rpg|sala\.js|conexao/i.test(f))).toEqual([]);
  const texto = readFileSync(pasta + 'jogo.js', 'utf8') + readFileSync(pasta + 'index.html', 'utf8');
  for (const s of ['8thwall', 'XR8', 'getUserMedia', 'mqtt', 'wss://', 'RTCPeer', 'jsdelivr', 'googleapis', 'DeviceMotion', 'devicemotion', 'deviceorientation', 'Worker(']) expect(texto.includes(s), s).toBe(false);
  // Caminho começando com barra quebraria dentro do endereço do portal
  expect([...texto.matchAll(/(?:src|href)=["']\/|url\(["']?\/|["'`]\/(?:m2|fp|sons|locais|fontes)\//g)].map(m => m[0])).toEqual([]);
  const l = readFileSync(pasta + 'licencas.txt', 'utf8'); for (const s of ['Copyright (c) 2020 Microsoft', 'three.js authors', 'SIL Open Font License']) expect(l).toContain(s);
});
test('Portal: a tela inicial só oferece carreira e treino livre, e nada fala de câmera ou rival', async ({portal}) => {
  const p = await portal.abre({guardado: {'arena-carreira': LIBERADO}, tela: {viewport: {width: 800, height: 450}}});
  await expect(p.locator('#seg button')).toHaveText(['Carreira', 'Treino livre']);
  await expect(p.locator('body')).not.toContainText(/câmera|rival|em grupo|um contra um/i);
  await p.locator('#vb').click(); await expect(p.locator('#loc button')).toHaveCount(3); await expect(p.locator('#car')).toBeHidden();
  expect(await p.evaluate(() => document.fonts.ready.then(() => [document.fonts.check('600 16px Barlow'), document.fonts.check('700 20px "Barlow Semi Condensed"')]))).toEqual([true, true]);
  expect(await p.evaluate(() => window.pediuCamera)).toBe(0);
});
test('Portal: as seis missões da carreira começam e a primeira termina', async ({portal}) => {
  const p = await portal.abre({guardado: {'arena-carreira': TUDO}, parado: true});
  for (let i = 0; i < 6; i++) {
    await p.locator(`[data-c="${i < 3 ? 1 : 2}"]`).click(); await p.locator(`.mi[data-m="${i}"]`).click(); await joga(p);
    const r = await p.evaluate(() => { for (let k = 0; k < 40 * 12; k++) { arena.P.hp = 100; arena.step(1 / 40); if (k % 40 === 0) { arena.draw(1 / 40); arena.hud(1 / 40); } } return {on: arena.car.on, m: arena.car.m.id, local: arena.lugar.nome, em: arena.car.m.local, vivos: arena.bots.filter(b => !b.dead && !b.fora && !b.off).length}; });
    expect(r.on).toBe(true); expect(r.local).toBe(r.em); expect(r.vivos, r.m).toBeGreaterThan(0);
    if (!i) { await p.evaluate(() => { for (let k = 0; k < 8; k++) arena.car.kill({tipo: 'assalto', n: 'Lince'}, true); }); await expect(p.locator('#fim')).toContainText('Missão cumprida'); await p.locator('#fim [data-f=i]').click(); }
    else { await p.locator('#open').click(); await expect(p.locator('#panel')).toBeVisible(); await p.locator('#exit').click(); }
    await expect(p.locator('#start')).toBeVisible();
  }
});
test('Portal: treino livre nos três locais, com as seis armas e as cinco granadas', async ({portal}) => {
  const p = await portal.abre({parado: true}); await p.waitForFunction(() => arena.ARM.every(a => arena.fp.W[a.id]?.ok), null, {timeout: 60000});
  await p.locator('#vb').click();
  for (let i = 0; i < 3; i++) {
    await p.locator('#loc button').nth(i).click(); await joga(p);
    const r = await p.evaluate(async () => { const A = arena, P = A.P, o = {abates: 0, armas: []};
      for (let w = 0; w < 6; w++) { A.pick(w); await A.fp.show(A.ARM[w].id); for (let k = 0; k < 40; k++) A.step(1 / 40); const antes = A.mags[w]; P.trig = true; A.shoot(); o.armas.push(antes - A.mags[w]); A.draw(1 / 40); }
      for (const k of ['ex', 'fu', 'fl', 'mi', 'de']) { P.gcool = 0; A.use(k); for (let i = 0; i < 60; i++) A.step(1 / 40); A.draw(1 / 40); }
      for (let k = 0; k < 40 * 20 && !P.kills; k++) { P.hp = 100; A.step(1 / 40); const b = A.bots.find(b => !b.dead && !b.fora && !b.off); if (b && k % 20 === 0) A.hurtBot(b, 40, 'tiro', 0, false, 'tronco'); }
      A.P.hp = 1; A.P.safe = 0; A.hurtMe(50); for (let k = 0; k < 40 * 4; k++) A.step(1 / 40); A.hud(1 / 40);
      return {...o, abates: P.kills, vivo: !P.dead, quedas: P.deaths, lancador: A.fp.W.Grenade_1.v.f}; });
    expect(r.armas).toEqual([1, 1, 1, 1, 1, 1]); expect(r.abates).toBeGreaterThan(0); expect(r.vivo).toBe(true); expect(r.quedas).toBeGreaterThan(0); expect(r.lancador).toBe('lancador');
    await p.locator('#open').click(); await expect(p.locator('#form input')).toHaveCount(3); await p.locator('#exit').click();
  }
});
test('Portal: acerto sem vermelho, queda que some em até 2 segundos e corpo caído que não reage', async ({portal}) => {
  const p = await portal.abre({guardado: {'arena-carreira': TUDO}, parado: true}); await p.waitForFunction(() => arena.ARM.every(a => arena.fp.W[a.id]?.ok) && arena.ai.every(b => b.g.weapon === arena.TIPO[b.tipo].arma), null, {timeout: 60000});
  await p.locator('.mi').first().click(); await joga(p); await p.waitForFunction(() => arena.som.gravados.estado === 'pronto');
  const r = await p.evaluate(() => { const A = arena, P = A.P, o = {}, msg = document.getElementById('msg');
    for (const t of ['assalto', 'invasor', 'atirador', 'granadeiro', 'chefe', 'martelo', 'raio']) {
      for (const b of A.ai) Object.assign(b, {off: true, dead: 1, wait: 1e9}); A.car.stop(); A.car.on = false;
      const b = A.call(t), q = o[t] = {cores: [], sons: []}; b.born = 0; b.p.set(6.6, 0, -3.65); b.g.position.copy(b.p); for (let i = 0; i < 30; i++) b.g.step(1 / 30, 0, {}); b.g.updateMatrixWorld(true); P.p.set(7.5, 1.3, -1.8); P.hp = 100; b.hp = 1e4; b.g.lit = -1;
      const olha = y => { const d = [b.p.x - P.p.x, y - P.p.y, b.p.z - P.p.z]; P.yaw = Math.atan2(-d[0], -d[2]); P.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); A.cam.position.copy(P.p); A.cam.rotation.set(P.pitch, P.yaw, 0); A.cam.updateMatrixWorld(); }, corpo = b.g.corpo(), meio = z => { const c = corpo.find(k => k[0] === z); return z === 'cabeca' ? Math.max(c[1].y, c[2].y) + .05 : (c[1].y + c[2].y) / 2; };
      for (const z of ['tronco', 'cabeca']) { A.som.gravados.vozes = 0; const antes = {...A.som.gravados.tocados}, vida = b.hp, m = A.scene.children.length; A.pick(4); P.cool = P.rel = 0; A.mags[4] = 5; P.trig = true; olha(meio(z)); A.shoot(); q.mira = [getComputedStyle(document.getElementById('cross')).borderTopColor, getComputedStyle(b.el.querySelector('b')).backgroundColor]; q[z] = Math.round((vida - b.hp) * 100) / 100;
        for (const n in A.som.gravados.tocados) if (A.som.gravados.tocados[n] !== antes[n] && !/precisao|capsula/.test(n)) q.sons.push(n);
        for (const s of A.scene.children.slice(m)) if (s.isSprite) q.cores.push(s.material.color.getHex()); }
      A.hurtBot(b, 1e5, 'tiro', 0, true, 'cabeca'); q.texto = msg.textContent; let s = 0; q.visto = 0; const kills = P.kills;
      while (s < 2.6) { A.stepBots(1 / 60); s += 1 / 60; if (b.g.visible) q.visto = s; if (s > .5 && s < .52) { A.hurtBot(b, 50, 'tiro'); olha(.2); P.cool = 0; P.trig = true; const v = b.hp; A.shoot(); q.reage = b.hp !== v; } } q.livre = b.off; q.contou = P.kills - kills; }
    return o; });
  console.log('acertos', JSON.stringify(r));
  const dano = {}; for (const [t, q] of Object.entries(r)) { expect(q.sons, t).toEqual(['placa', 'capacete']); expect(q.tronco, t).toBeGreaterThan(0); expect(q.cabeca, t).toBeGreaterThan(q.tronco * 2); dano[t] = [q.tronco, q.cabeca];
    expect(q.visto, t).toBeGreaterThan(.8); expect(q.visto, t).toBeLessThanOrEqual(1.52); expect(q.reage, t).toBe(false); expect(q.contou, t).toBe(0); expect(q.livre, t).toBe(true); expect(q.texto, t).toContain('fora de combate'); expect(q.cores.length, t).toBeGreaterThan(8);
    expect(q.mira, t).toEqual(['rgb(255, 194, 61)', 'rgb(255, 194, 61)']);
    // Nada avermelhado: o vermelho nunca passa muito do verde
    for (const c of q.cores) expect((c >> 16) - ((c >> 8) & 255), t + ' ' + c.toString(16)).toBeLessThan(40); }
});
test('Portal: a área de acerto de cada inimigo é a mesma do jogo com câmera', async ({portal, browser}) => {
  const mede = () => { const o = {}; for (const b of arena.ai) { b.g.position.set(0, 0, 0); b.g.rotation.set(0, 0, 0); o[b.tipo] = [b.g.corpo().map(c => [c[0], ...c.slice(1, 3).flatMap(v => [v.x, v.y, v.z].map(n => +n.toFixed(4))), +c[3].toFixed(4)]), arena.TIPO[b.tipo].hp, arena.TIPO[b.tipo].v, b.hk]; } return o; };
  const pronto = p => p.waitForFunction(() => arena.ai.every(b => b.g.weapon === arena.TIPO[b.tipo].arma), null, {timeout: 60000});
  const a = await portal.abre({parado: true}); await pronto(a); const portalMede = await a.evaluate(mede);
  const c = await browser.newContext(); await prepara(c, [], {parado: true}); const b = await c.newPage(); await abre(b); await pronto(b); const cameraMede = await b.evaluate(mede); await c.close();
  expect(portalMede).toEqual(cameraMede);
});
test('Portal: textos neutros, sem nome de arma real', async () => {
  const js = readFileSync(pasta + 'jogo.js', 'utf8') + readFileSync(pasta + 'index.html', 'utf8') + readFileSync(pasta + 'licencas.txt', 'utf8');
  for (const s of ['Tiro na cabeça', 'eliminado', 'Elimine', 'abate`', 'Derrub', 'sangue', 'terrorista']) expect(js.includes(s), s).toBe(false);
  expect(js.match(/\b(AK-?47|AKM|RPG|M4A1|Glock|Mossberg|Kriss|Benelli|Walther|Tikka|Carl Gustav|Colt)\b/g)).toBeNull();
  expect(lista(pasta).filter(f => /_ak|rpg|akm/i.test(f))).toEqual([]);
});
test('Portal: desligar os tiros no treino livre não desarma a carreira', async ({portal}) => {
  const p = await portal.abre({guardado: {'arena-carreira': LIBERADO}, parado: true}), roda = () => p.evaluate(() => { let menor = 100; for (let i = 0; i < 40 * 60; i++) { arena.step(1 / 40); menor = Math.min(menor, arena.P.hp); } return {menor, quedas: arena.P.deaths}; }), sai = async () => { await p.locator('#exit').click(); await expect(p.locator('#start')).toBeVisible(); };
  await p.locator('#vb').click(); await joga(p); await p.locator('#open').click(); await p.locator('#c-revidam').uncheck(); await p.locator('#close').click(); expect((await roda()).menor).toBe(100); await p.locator('#open').click(); await sai();
  await p.locator('#vc').click(); await p.locator('.mi').first().click(); await joga(p); expect((await roda()).menor).toBeLessThan(100);
});
test('Portal: depois de começar, nenhum programa gráfico novo', async ({portal}) => {
  const p = await portal.abre({guardado: {'arena-carreira': LIBERADO}, parado: true});
  await p.waitForFunction(() => arena.ai.every(b => b.g.weapon === arena.TIPO[b.tipo].arma) && !arena.falta(), null, {timeout: 60000});
  await p.locator('.mi').nth(1).click(); await joga(p);
  const r = await p.evaluate(() => { const A = arena, P = A.P, n = A.R.info.programs.length; let k = 0;
    for (let i = 0; i < 40 * 45; i++) { P.hp = 100; if (i % 160 === 150) A.pick([0, 1, 3, 4, 5, 2][i / 160 | 0] ?? 2); if (i % 120 === 60) { const g = ['ex', 'fu', 'fl', 'mi', 'de'][k++ % 5]; P.stock[g] = 2; P.gcool = 0; A.use(g); } if (i === 700) A.poe('kit'); const b = A.bots.find(b => !b.off && !b.dead && !b.fora); if (b) { P.yaw = Math.atan2(P.p.x - b.p.x, P.p.z - b.p.z); P.pitch = 0; A.cam.position.copy(P.p); A.cam.rotation.set(0, P.yaw, 0); A.cam.updateMatrixWorld(); if (i % 60 < 14) { P.trig = true; A.shoot(); } } A.step(1 / 40); if (i % 3 === 0) A.draw(.075); if (A.car.fim) break; }
    return A.R.info.programs.length - n; });
  expect(r).toBe(0);
});
test('Portal: quanto baixa e quanto demora da abertura ao jogo', async ({portal}) => {
  const t0 = Date.now(), p = await portal.abre(), abriu = Date.now() - t0; await joga(p); const jogando = Date.now() - t0;
  await p.waitForFunction(() => arena.som.gravados.estado === 'pronto', null, {timeout: 60000});
  const mb = [...portal.pedidos.values()].reduce((a, b) => a + b, 0) / 1048576;
  console.log(`PORTAL menu em ${(abriu / 1000).toFixed(1)} s, jogando em ${(jogando / 1000).toFixed(1)} s, ${mb.toFixed(1)} MB em ${portal.pedidos.size} pedidos`);
  expect(mb).toBeLessThan(20); expect(abriu).toBeLessThan(20000);
});
