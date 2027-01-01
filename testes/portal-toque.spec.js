// Controle no toque, só no portal: dedos de verdade (vários ao mesmo tempo), pelo protocolo do navegador
import {test, expect, montado, TUDO} from './portal-apoio.js';
montado();
const entra = async (portal, guardado = {}) => {
  const p = await portal.abre({guardado: {'arena-carreira': TUDO, ...guardado}, parado: true, tela: {viewport: {width: 874, height: 402}, hasTouch: true, isMobile: true}});
  await p.locator('#vb').tap(); await p.locator('#go').tap(); await expect(p.locator('#hud')).toBeVisible({timeout: 90000});
  const c = await p.context().newCDPSession(p), dedos = new Map(), manda = (type, l) => c.send('Input.dispatchTouchEvent', {type, touchPoints: l});
  const todos = () => [...dedos].map(([id, [x, y]]) => ({id, x, y}));
  p.desce = async (id, x, y) => { dedos.set(id, [x, y]); await manda('touchStart', todos()); };
  p.anda = async (id, x, y) => { dedos.set(id, [x, y]); await manda('touchMove', todos()); };
  p.sobe = async id => { dedos.delete(id); await manda('touchEnd', todos()); };
  // Segundo dedo: este protocolo não sabe soltar um dedo e manter o outro
  p.toca2 = s => p.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); for (const k of ['pointerdown', 'pointerup']) e.dispatchEvent(new PointerEvent(k, {pointerId: 88, pointerType: 'touch', isPrimary: false, clientX: r.left + 9, clientY: r.top + 9, bubbles: true, cancelable: true})); }, s);
  p.meio = async s => { const b = await p.locator(s).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  await p.evaluate(() => { const A = arena; A.C.revidam = false; A.ai.forEach(b => { b.off = true; b.wait = 1e9; b.g.visible = false; }); window.roda = n => { for (let i = 0; i < n; i++) { A.step(1 / 60); } A.hud(1 / 60); }; roda(40);
    window.poe = (m, lado = 0) => { const b = A.ai[0], P = A.P, f = [-Math.sin(P.yaw), -Math.cos(P.yaw)]; Object.assign(b, {off: false, dead: 0, born: 0, fora: false, hp: 1e6, max: 1e6}); b.g.visible = true; b.p.set(P.p.x + f[0] * m - f[1] * lado, 0, P.p.z + f[1] * m + f[0] * lado); b.g.position.copy(b.p); return b; };
    window.mira = () => { A.cam.position.copy(A.P.p); A.cam.rotation.set(A.P.pitch, A.P.yaw, 0); A.cam.updateMatrixWorld(); }; });
  return p;
};
const ve = p => p.evaluate(() => ({balas: arena.mags[arena.cur], yaw: arena.P.yaw, mv: {...arena.E.mv}, fogo: arena.E.firing, mira: arena.E.aimOn}));

test('Botão de tiro: atira ao encostar, segurar dá rajada, arrastar gira, soltar para. Na tela, o toque só olha', async ({portal}) => {
  const p = await entra(portal), [x, y] = await p.meio('#tiro'), a = await ve(p);
  await p.desce(1, x, y); const b = await ve(p); expect(b.balas).toBe(a.balas - 1); expect(b.fogo).toBe(true);
  await p.evaluate(() => roda(40)); const c = await ve(p); expect(c.balas).toBeLessThan(b.balas - 2);
  for (let i = 1; i <= 8; i++) await p.anda(1, x - i * 9, y); const d = await ve(p); expect(d.yaw).toBeGreaterThan(c.yaw + 0.1); expect(d.fogo).toBe(true);
  await p.sobe(1); const e = await ve(p); expect(e.fogo).toBe(false); await p.evaluate(() => roda(30)); expect((await ve(p)).balas).toBe(e.balas);
  // Tocar e arrastar no meio da tela: olha, e nunca atira
  await p.desce(2, 560, 120); await p.waitForTimeout(260); await p.sobe(2); await p.desce(2, 560, 120); await p.sobe(2); await p.evaluate(() => roda(30)); expect((await ve(p)).balas).toBe(e.balas);
});
test('Dois polegares juntos: anda, mira, atira e recarrega sem soltar o direcional, que nasce onde o dedo encosta', async ({portal}) => {
  const p = await entra(portal);
  await p.desce(1, 260, 200); expect((await ve(p)).mv).toEqual({x: 0, y: 0}); await p.anda(1, 260, 130); const a = await ve(p); expect(a.mv.y).toBeLessThan(-0.95); expect(Math.abs(a.mv.x)).toBeLessThan(0.05); expect(a.yaw).toBe((await ve(p)).yaw);
  await p.toca2('#aim'); expect((await ve(p)).mira).toBe(true); expect((await ve(p)).mv.y).toBeLessThan(-0.95);
  const n = (await ve(p)).balas; await p.toca2('#tiro'); expect((await ve(p)).balas).toBe(n - 1); expect((await ve(p)).mv.y).toBeLessThan(-0.95);
  await p.toca2('#recarrega'); expect(await p.evaluate(() => arena.P.rel)).toBeGreaterThan(0);
  await p.toca2('#open'); await expect(p.locator('#panel')).toBeVisible(); expect((await ve(p)).mv).toEqual({x: 0, y: 0}); await p.sobe(1);
  await p.locator('#close').tap(); await p.evaluate(() => roda(5)); expect((await ve(p)).mv).toEqual({x: 0, y: 0});
});
test('Giro: devagar é preciso, rápido vira muito, e mirando vira menos', async ({portal}) => {
  const p = await entra(portal);
  const g = await p.evaluate(() => [20, 200, 600, 1500, 3000].map(arena.ganho)); console.log('giro por ponto', g.map(v => v.toFixed(4))); for (let i = 1; i < g.length; i++) expect(g[i]).toBeGreaterThanOrEqual(g[i - 1]); expect(g[3] / g[0]).toBeGreaterThan(2.5);
  // O mesmo gesto, com e sem mira, em horas inventadas: o teste não depende da velocidade da máquina
  const r = await p.evaluate(() => { const A = arena, v = document.getElementById('view'), gesto = (px, ms) => { const y0 = A.P.yaw; let t = 1000; const ev = (k, x) => { const e = new PointerEvent(k, {pointerId: 77, pointerType: 'touch', clientX: x, clientY: 100, bubbles: true}); Object.defineProperty(e, 'timeStamp', {value: t}); v.dispatchEvent(e); }; ev('pointerdown', 700); for (let i = 1; i <= 20; i++) { t += ms / 20; ev('pointermove', 700 - px * i / 20); } ev('pointerup', 700 - px); return A.P.yaw - y0; };
    const o = {devagar: gesto(100, 1200), rapido: gesto(100, 60)}; A.E.aimOn = true; for (let i = 0; i < 40; i++) A.draw(1 / 60); o.mirando = gesto(100, 1200); A.ajusta('mira', 2); o.dobro = gesto(100, 1200); A.ajusta('mira', 1); return o; });
  console.log(JSON.stringify(r)); expect(r.devagar).toBeGreaterThan(0.2); expect(r.devagar).toBeLessThan(0.4); expect(r.rapido / r.devagar).toBeGreaterThan(2); expect(r.mirando / r.devagar).toBeLessThan(0.7); expect(r.dobro / r.mirando).toBeCloseTo(2, 1);
});
test('Ajuda de mira: freia perto de quem se vê, não atravessa parede, não puxa com o dedo parado e pode ser desligada', async ({portal}) => {
  const p = await entra(portal); const r = await p.evaluate(() => { const A = arena, P = A.P, o = {}, passo = () => { mira(); A.E.entrada = 'toque'; A.E.time += 1 / 60; A.E.mv = {x: 0, y: 0}; A.step(1e-4); return A.ajuda().freio; };
    P.pitch = -0.1; const y = P.yaw; let b = poe(5); o.perto = passo(); P.yaw = y + 0.5; o.longe = passo(); P.yaw = y;
    // Dedo parado e inimigo andando: a mira não sai do lugar
    passo(); for (let i = 0; i < 20; i++) { b.p.x += 0.02; passo(); } o.parado = P.yaw - y; P.yaw = y;
    // Dedo em movimento: acompanha só uma parte
    b = poe(5); passo(); const a0 = Math.atan2(P.p.x - b.p.x, P.p.z - b.p.z); const view = document.getElementById('view'), ev = (k, x) => view.dispatchEvent(new PointerEvent(k, {pointerId: 7, pointerType: 'touch', clientX: x, clientY: 100, bubbles: true})); ev('pointerdown', 700); let soma = 0; for (let i = 0; i < 20; i++) { ev('pointermove', 700 + (i % 2 ? 0.01 : -0.01)); b.p.x += Math.cos(P.yaw) * 0.01; b.p.z -= Math.sin(P.yaw) * 0.01; const q = P.yaw; mira(); A.step(1 / 60); soma += P.yaw - q; } ev('pointerup', 700);
    const a1 = Math.atan2(P.p.x - b.p.x, P.p.z - b.p.z); o.parte = soma / (a1 - a0); P.yaw = y;
    // Atrás de uma parede
    b = poe(5); const f = [-Math.sin(y), -Math.cos(y)], c = [P.p.x + f[0] * 2.5, P.p.z + f[1] * 2.5]; A.B.push([c[0] - 1.5, 0, c[1] - 1.5, c[0] + 1.5, 3, c[1] + 1.5]); o.parede = passo(); A.B.pop(); o.volta = passo(); A.ajusta('ajuda', false); o.desligada = passo(); A.ajusta('ajuda', true); return o; });
  console.log(JSON.stringify(r)); expect(r.perto).toBeLessThan(0.65); expect(r.perto).toBeGreaterThan(0.35); expect(r.longe).toBe(1); expect(r.parado).toBe(0); expect(r.parte).toBeGreaterThan(0.1); expect(r.parte).toBeLessThan(0.5); expect(r.parede).toBe(1); expect(r.volta).toBeLessThan(0.65); expect(r.desligada).toBe(1);
});
test('Atirar sozinho: desligado de início; ligado, só com a mira em cima e sem parede na frente', async ({portal}) => {
  const p = await entra(portal); const r = await p.evaluate(() => { const A = arena, P = A.P, tenta = () => { const n = A.mags[A.cur] = 20; A.E.entrada = 'toque'; for (let i = 0; i < 30; i++) { mira(); A.ai[0].p.copy(pos); A.ai[0].g.position.copy(pos); A.ai[0].g.updateMatrixWorld(true); A.step(1 / 60); } return n - A.mags[A.cur]; }; P.pitch = -0.09; const b = poe(5), pos = b.p.clone(), y = P.yaw, o = {}; o.desligado = tenta(); A.ajusta('auto', true); o.ligado = tenta(); P.yaw = y + 0.15; o.fora = tenta(); P.yaw = y; const f = [-Math.sin(y), -Math.cos(y)], c = [P.p.x + f[0] * 2.5, P.p.z + f[1] * 2.5]; A.B.push([c[0] - 1.5, 0, c[1] - 1.5, c[0] + 1.5, 3, c[1] + 1.5]); o.parede = tenta(); A.B.pop(); return o; });
  console.log(JSON.stringify(r)); expect(r.desligado).toBe(0); expect(r.ligado).toBeGreaterThan(1); expect(r.fora).toBe(0); expect(r.parede).toBe(0);
});
test('Munição: pega ao passar perto, sem apontar. E a dica da recarga aparece só duas vezes, mesmo voltando outro dia', async ({portal}) => {
  const p = await entra(portal); const r = await p.evaluate(async () => { const A = arena, P = A.P, o = {}; A.E.car.on = true; A.E.car.fim = false; P.pitch = 1; const v = P.p.clone(); v.y = 0; v.z += 2.4; const it = A.poe('municao', v); A.mags[A.cur] = 1; for (let i = 0; i < 60; i++) { mira(); A.stepItensTeste(1 / 60); } o.longe = !!A.itens.item; P.p.z += 1.6; A.stepItensTeste(1 / 60); o.perto = !!A.itens.item; o.balas = A.mags[A.cur]; A.E.car.on = false;
    o.dicas = []; for (let i = 0; i < 4; i++) { document.getElementById('msg').textContent = ''; A.mags[A.cur] = 1; P.rel = 0; A.reload(); o.dicas.push(document.getElementById('msg').textContent !== ''); P.rel = 0; A.fp.cancel(); } o.guardado = localStorage.getItem('visor-recarga'); return o; });
  console.log(JSON.stringify(r)); expect(r.longe).toBe(true); expect(r.perto).toBe(false); expect(r.balas).toBeGreaterThan(5); expect(r.dicas).toEqual([true, true, false, false]); expect(r.guardado).toBe('0');
});
test('Pausa no toque: sensibilidades, tamanho dos botões, ajuda e tiro automático mudam na hora e ficam guardados', async ({portal}) => {
  const p = await entra(portal), antes = (await p.locator('#tiro').boundingBox()).width; await p.locator('#open').tap(); await expect(p.locator('#panel')).toBeVisible();
  expect(await p.evaluate(() => ({...arena.toque}))).toEqual({sens: 1, mira: 1, botoes: 1, ajuda: true, auto: false});
  for (const [k, v] of [['sens', 1.6], ['mira', 0.7], ['botoes', 1.25]]) await p.locator('#t-' + k).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); }, v);
  await p.locator('#t-auto').check(); await p.locator('#t-ajuda').uncheck(); await p.locator('#close').tap(); expect((await p.locator('#tiro').boundingBox()).width / antes).toBeCloseTo(1.25, 1);
  expect(JSON.parse(await p.evaluate(() => localStorage.getItem('visor-toque')))).toEqual({sens: 1.6, mira: 0.7, botoes: 1.25, ajuda: false, auto: true});
});
test('Pausa com toque de verdade: abre e continua aberta depois de soltar o dedo, em todo tamanho de tela', async ({portal}) => {
  test.setTimeout(400000);
  const p = await entra(portal), pausa = p.locator('#panel');
  for (const [width, height] of [[667, 375], [740, 340], [800, 360], [844, 390], [851, 393], [874, 290], [874, 402], [915, 412]]) {
    await p.setViewportSize({width, height}); await p.waitForTimeout(300);
    const q = await p.locator('#open').boundingBox();
    for (const [fx, fy] of [[0.15, 0.5], [0.5, 0.5], [0.85, 0.5], [0.5, 0.85]]) {
      await p.desce(1, q.x + q.width * fx, q.y + q.height * fy); await p.waitForTimeout(80); await p.sobe(1); await p.waitForTimeout(350);
      await expect(pausa, `${width}x${height} em ${fx}, ${fy}`).toBeVisible({timeout: 1000}); await p.locator('#close').tap(); await expect(pausa).toBeHidden();
    }
  }
});
test('Dedo no tiro quando surge uma tela por cima: soltar não escolhe nada sozinho', async ({portal}) => {
  const p = await entra(portal), [x, y] = await p.meio('#tiro');
  // Um botão que nasce debaixo do dedo, como os da tela de fim e das cartas
  await p.evaluate(() => { document.getElementById('tiro').addEventListener('pointerdown', () => { const b = document.createElement('button'); b.id = 'nasceu'; b.style.cssText = 'position:fixed;inset:0;z-index:99'; b.onclick = () => (window.escolheu = 1); document.body.append(b); }, {once: true}); });
  await p.desce(1, x, y); await p.waitForTimeout(80); await p.sobe(1); await p.waitForTimeout(400); expect(await p.evaluate(() => [!!document.getElementById('nasceu'), !!window.escolheu])).toEqual([true, false]);
  // E o toque seguinte, de propósito, vale
  await p.desce(1, x, y); await p.waitForTimeout(80); await p.sobe(1); await p.waitForTimeout(400); expect(await p.evaluate(() => !!window.escolheu)).toBe(true);
});
test('Trocar de arma com toque de verdade: a roda abre, a escolha vale, e nenhum clique sobra para o que surgiu por baixo', async ({portal}) => {
  const p = await entra(portal), [x, y] = await p.meio('#wep'), toca = async (x, y, t = 80) => { await p.desce(1, x, y); await p.waitForTimeout(t); await p.sobe(1); await p.waitForTimeout(300); };
  await p.evaluate(() => { window.cliques = 0; addEventListener('click', () => window.cliques++, true); arena.mags[arena.cur] = 1e3; });
  const a = await p.evaluate(() => arena.cur); await toca(x, y, 380); await expect(p.locator('#arms')).toBeVisible();
  const r = await p.locator('#arms').boundingBox(); let trocou = false;
  for (const g of [0, 90, 180, 270, 45, 135, 225, 315]) { if (await p.locator('#arms').isHidden()) break; await toca(r.x + r.width / 2 + Math.cos(g * Math.PI / 180) * r.width * 0.36, r.y + r.height / 2 + Math.sin(g * Math.PI / 180) * r.height * 0.36); trocou = (await p.evaluate(() => arena.cur)) !== a; if (trocou) break; if (await p.locator('#arms').isHidden()) { await p.evaluate(() => (arena.mags[arena.cur] = 1e3)); await toca(x, y, 380); } }
  expect(trocou).toBe(true); await expect(p.locator('#arms')).toBeHidden(); expect(await p.evaluate(() => window.cliques)).toBe(0);
});
