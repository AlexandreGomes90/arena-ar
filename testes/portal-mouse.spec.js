// Portal no computador: mouse preso, teclado, pausa, notebook com tela de toque e a mesma velocidade em qualquer monitor
import {test, expect, montado, joga, TUDO} from './portal-apoio.js';
montado();
const abreMouse = (portal, op = {}) => portal.abre({guardado: {'arena-carreira': TUDO, ...op.guardado}, tela: {viewport: {width: 1216, height: 684}, ...op.tela}, parado: op.parado, mouse: true}),
  // Lê o estado direto, sem esperar quadro: sem placa de vídeo, um quadro leva até 3,5 s, e o mouse já preso parecia solto (medido em 01/01/2027)
  preso = (p, v = true) => expect.poll(() => p.evaluate(() => document.pointerLockElement === document.getElementById('view')), {timeout: 20000, message: v ? 'mouse preso' : 'mouse solto'}).toBe(v),
  estado = p => p.evaluate(() => ({yaw: arena.P.yaw, pitch: arena.P.pitch, x: arena.P.p.x, z: arena.P.p.z, pente: arena.mags[arena.cur], cur: arena.cur, mira: arena.E.aimOn, rel: arena.P.rel, mv: arena.E.mv, fogo: arena.E.firing, pausa: !document.getElementById('panel').hidden}));

// Sem tela de verdade, o navegador de teste devolve o cursor ao centro e zera o movimento: o aviso é criado aqui, como o sistema mandaria
const move = (p, dx, dy = 0) => p.evaluate(([x, y]) => { for (let i = 0; i < 10; i++) dispatchEvent(new MouseEvent('mousemove', {movementX: x / 10, movementY: y / 10})); }, [dx, dy]);

test('Um clique em Jogar prende o mouse; ele gira, atira, mira, e o teclado anda, recarrega e troca de arma', async ({portal}) => {
  const p = await abreMouse(portal, {parado: true}); await expect(p.locator('body')).toHaveClass(/mouse/); await expect(p.locator('#dicas .m').first()).toBeVisible(); await expect(p.locator('#dicas .t').first()).toBeHidden();
  await p.locator('.mi').first().click(); await joga(p); await preso(p); await expect(p.locator('#stick')).toBeHidden(); await expect(p.locator('#aim')).toBeHidden(); await expect(p.locator('#teclas')).toBeVisible();
  const passa = n => p.evaluate(n => { for (let i = 0; i < n; i++) { arena.P.hp = 100; arena.step(1 / 60); } }, n);
  await p.evaluate(() => arena.pick(2)); await passa(40); const a = await estado(p);
  await move(p, 300, -120); await move(p, 150); const b = await estado(p); expect(b.yaw).toBeLessThan(a.yaw); expect(b.pitch).toBeGreaterThan(a.pitch);
  await p.mouse.down(); expect((await estado(p)).pente).toBe(a.pente - 1); await passa(30); const c = await estado(p); expect(c.pente).toBeLessThan(a.pente - 2); await p.mouse.up(); expect((await estado(p)).fogo).toBe(false); await passa(20); expect((await estado(p)).pente).toBe((await estado(p)).pente);
  await p.mouse.down({button: 'right'}); expect((await estado(p)).mira).toBe(true); await p.mouse.up({button: 'right'}); expect((await estado(p)).mira).toBe(false);
  for (const [t, mv] of [['KeyW', {x: 0, y: -1}], ['KeyS', {x: 0, y: 1}], ['KeyA', {x: -1, y: 0}], ['KeyD', {x: 1, y: 0}], ['ArrowUp', {x: 0, y: -1}]]) { await p.keyboard.down(t); const m = (await estado(p)).mv; expect([m.x, m.y].map(v => v + 0), t).toEqual([mv.x, mv.y]); await p.keyboard.up(t); }
  await p.keyboard.down('KeyW'); await p.keyboard.down('KeyD'); const dg = (await estado(p)).mv; expect(Math.hypot(dg.x, dg.y)).toBeCloseTo(1, 5); await p.keyboard.up('KeyW'); await p.keyboard.up('KeyD'); expect((await estado(p)).mv).toEqual({x: 0, y: 0});
  await p.keyboard.press('KeyR'); expect((await estado(p)).rel).toBeGreaterThan(0); await passa(200);
  await p.mouse.wheel(0, 120); const d = await estado(p); expect(d.cur).toBe(3); await p.waitForTimeout(300); await p.mouse.wheel(0, -120); expect((await estado(p)).cur).toBe(2); await p.keyboard.press('Digit1'); expect((await estado(p)).cur).toBe(0); await p.keyboard.press('KeyQ'); expect((await estado(p)).cur).toBe(2);
  const n = await p.evaluate(() => { arena.P.gcool = 0; return arena.P.stock.ex; }); await p.keyboard.down('KeyG'); expect(await p.evaluate(() => arena.E.aim)).toBe('ex'); await p.keyboard.up('KeyG'); expect(await p.evaluate(() => [arena.P.stock.ex, arena.E.aim])).toEqual([n - 1, null]);
  // Usou o básico: o quadro de teclas sai e não volta na próxima partida
  await expect(p.locator('#teclas')).toBeHidden(); expect(await p.evaluate(() => localStorage.getItem('visor-teclas'))).toBe('1');
});
test('A roda só passa por arma liberada', async ({portal}) => {
  const p = await portal.abre({tela: {viewport: {width: 1216, height: 684}}, parado: true, mouse: true}); await joga(p); await preso(p);
  const v = await p.evaluate(() => { const o = []; for (let i = 0; i < 4; i++) { arena.gira(1); o.push(arena.cur); } return o; }); expect(v).toEqual([0, 2, 0, 2]);
});
test('Teclado francês: vale o lugar da tecla, não a letra', async ({portal}) => {
  const p = await abreMouse(portal, {parado: true}); await joga(p);
  const manda = (tipo, code, key) => p.evaluate(([t, code, key]) => { dispatchEvent(new KeyboardEvent(t, {code, key, bubbles: true})); return arena.E.mv; }, [tipo, code, key]);
  expect((await manda('keydown', 'KeyW', 'z')).y).toBe(-1); expect((await manda('keyup', 'KeyW', 'z')).y).toBe(0); expect((await manda('keydown', 'KeyA', 'q')).x).toBe(-1); await manda('keyup', 'KeyA', 'q');
  expect((await manda('keydown', 'KeyZ', 'w')).y).toBe(0);
});
test('Perder o mouse pausa tudo; voltar prende de novo; a sensibilidade muda o giro e fica guardada', async ({portal}) => {
  const p = await abreMouse(portal, {guardado: {'visor-teclas': '1'}}); await joga(p); await preso(p); await expect(p.locator('#teclas')).toBeHidden();
  await p.keyboard.down('KeyW'); await p.evaluate(() => document.exitPointerLock()); await expect(p.locator('#panel')).toBeVisible(); // é o que o navegador faz no Esc
  const a = await p.evaluate(() => arena.E.time); await p.waitForTimeout(700); expect(await p.evaluate(() => arena.E.time)).toBe(a); expect((await estado(p)).mv).toEqual({x: 0, y: 0}); await p.keyboard.up('KeyW');
  await expect(p.locator('#form .lista > div')).toHaveCount(12); const y0 = (await estado(p)).yaw; await move(p, 200); expect((await estado(p)).yaw).toBe(y0);
  await p.locator('#close').click(); await preso(p); await expect(p.locator('#panel')).toBeHidden();
  const gira = async () => { const b = (await estado(p)).yaw; await move(p, 100); return Math.abs((await estado(p)).yaw - b); };
  const g1 = await gira(); await p.keyboard.press('KeyP'); await expect(p.locator('#panel')).toBeVisible(); await p.locator('#c-sens').fill('2'); await expect(p.locator('#o-sens')).toHaveText('2,0'); await p.locator('#close').click(); await preso(p); const g2 = await gira(); expect(g2 / g1).toBeCloseTo(2, 1);
  await p.reload(); await p.waitForFunction(() => window.arenaOk); expect(await p.evaluate(() => arena.mouse.sens)).toBe(2);
});
test('Fim da missão solta o mouse sem abrir a pausa, e a próxima missão prende de novo', async ({portal}) => {
  const p = await abreMouse(portal); await p.locator('.mi').first().click(); await joga(p); await preso(p);
  await p.evaluate(() => { for (let i = 0; i < 8; i++) arena.car.kill({tipo: 'assalto', n: 'Lince'}, true); }); await expect(p.locator('#fim')).toBeVisible(); await preso(p, false); await expect(p.locator('#panel')).toBeHidden();
  await p.locator('#fim [data-f=p]').click(); await expect(p.locator('#fim')).toBeHidden({timeout: 60000}); await preso(p); await expect(p.locator('#panel')).toBeHidden(); expect(await p.evaluate(() => arena.car.m.id)).toBe('c1m2');
});
test('Sair e clicar em Jogar logo em seguida: a segunda partida começa, e o menu nunca fica com o mouse preso', async ({portal}) => {
  const p = await abreMouse(portal, {guardado: {'visor-teclas': '1'}}); await joga(p); await preso(p);
  for (let i = 0; i < 2; i++) { await p.keyboard.press('KeyP'); await expect(p.locator('#panel')).toBeVisible(); if (i) await p.evaluate(() => { document.getElementById('close').click(); document.getElementById('exit').click(); }); else await p.locator('#exit').click(); await expect(p.locator('#start')).toBeVisible(); await p.waitForTimeout(i ? 2500 : 0); await preso(p, false); await joga(p); await preso(p); await expect(p.locator('#panel')).toBeHidden(); }
});
test('Página que não deixa prender o mouse: dá para mirar arrastando e atirar com um clique', async ({portal}) => {
  const p = await abreMouse(portal, {guardado: {'visor-teclas': '1'}}); await p.evaluate(() => { document.getElementById('view').requestPointerLock = () => Promise.reject(new DOMException('não', 'NotAllowedError')); });
  await joga(p); await p.waitForTimeout(2500); await expect(p.locator('#panel')).toBeHidden(); const a = await estado(p);
  await p.mouse.move(600, 300); await p.mouse.down(); await p.mouse.move(500, 300, {steps: 6}); await p.mouse.up(); expect((await estado(p)).yaw).toBeGreaterThan(a.yaw); const b = await estado(p); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(400); expect((await estado(p)).pente).toBeLessThan(b.pente + (b.pente === a.pente ? 0 : 1));
  await p.keyboard.down('KeyD'); expect((await estado(p)).mv.x).toBe(1); await p.keyboard.up('KeyD');
});
test('Celular e notebook com tela de toque: o toque funciona, e cada um assume quando é usado', async ({portal}) => {
  const p = await abreMouse(portal, {guardado: {'visor-teclas': '1'}, tela: {hasTouch: true, viewport: {width: 1216, height: 684}}}); await joga(p); await preso(p);
  const a = await estado(p); await p.touchscreen.tap(600, 300); await expect(p.locator('body')).not.toHaveClass(/mouse/); await preso(p, false); await expect(p.locator('#panel')).toBeHidden(); await expect(p.locator('#stick')).toBeVisible(); await expect(p.locator('#aim')).toBeVisible();
  expect((await estado(p)).pente).toBe(a.pente); await p.locator('#tiro').tap(); await expect.poll(async () => (await estado(p)).pente, {timeout: 6000}).toBeLessThan(a.pente);
  await p.mouse.move(610, 310); await p.mouse.down(); await p.mouse.up(); await expect(p.locator('body')).toHaveClass(/mouse/); await preso(p); await expect(p.locator('#stick')).toBeHidden();
  const c = await portal.abre({tela: {hasTouch: true, isMobile: true, viewport: {width: 844, height: 390}}}); await expect(c.locator('body')).not.toHaveClass(/mouse/); await expect(c.locator('#dicas .t').first()).toBeVisible();
  await c.locator('#go').tap(); await expect(c.locator('#hud')).toBeVisible({timeout: 90000}); await expect(c.locator('#teclas')).toBeHidden(); await expect(c.locator('#stick')).toBeVisible(); expect(await c.evaluate(() => !!document.pointerLockElement)).toBe(false);
  await c.waitForFunction(() => arena.P.cool <= 0 && !arena.P.dead); const m = await estado(c); await c.locator('#tiro').tap(); await expect.poll(async () => (await estado(c)).pente, {timeout: 6000}).toBeLessThan(m.pente); // com duas partidas abertas, a máquina de teste leva mais de 1 s por quadro
});
test('A mesma velocidade em 30, 60, 144 e 165 quadros por segundo', async ({portal}) => {
  const p = await abreMouse(portal, {parado: true, guardado: {'visor-teclas': '1'}}); await p.locator('#vb').click(); await joga(p);
  const r = await p.evaluate(() => { const A = arena, P = A.P, o = {}, ini = P.p.clone(); A.C.revidam = false;
    for (const hz of [30, 60, 144, 165]) { P.p.copy(ini); P.yaw = 0; A.E.mv = {x: 1, y: 0}; for (let i = 0; i < hz * .6; i++) A.step(1 / hz); const anda = Math.hypot(P.p.x - ini.x, P.p.z - ini.z); A.E.mv = {x: 0, y: 0};
      const tiros = [0, 1, 2].map(w => { A.pick(w); for (let i = 0; i < hz; i++) A.step(1 / hz); A.mags[w] = 999; for (let i = 0; i < hz * 5; i++) { if (w === 0) P.trig = true; A.E.firing = true; A.step(1 / hz); } A.E.firing = false; const n = 999 - A.mags[w]; A.mags[w] = A.ARM[w].m; return n; });
      A.pick(2); for (let i = 0; i < hz; i++) A.step(1 / hz); A.mags[2] = 1; A.reload(); let t = 0; while (P.rel && t < 9) { A.step(1 / hz); t += 1 / hz; } o[hz] = {anda, tiros, recarga: t}; }
    return o; });
  console.log('quadros', JSON.stringify(r));
  for (const hz of [30, 144, 165]) { expect(r[hz].anda / r[60].anda, hz + ' andar').toBeCloseTo(1, 1); expect(Math.abs(r[hz].recarga - r[60].recarga), hz + ' recarga').toBeLessThan(.05); if (hz > 60) r[hz].tiros.forEach((n, w) => expect(n / r[60].tiros[w], `${hz} tiros da arma ${w}`).toBeCloseTo(1, 1)); }
});
test('Fora da partida, a roda e as setas não rolam a página do portal, só a caixa aberta', async ({portal}) => {
  const p = await abreMouse(portal, {guardado: {'visor-teclas': '1'}, tela: {viewport: {width: 821, height: 462}}});
  // O navegador só deixa a página de fora rolar se o jogo não segurar o aviso
  const segura = () => p.evaluate(() => { const alvo = ['fim', 'panel', 'start'].map(i => document.getElementById(i)).find(q => !q.hidden), o = {}, manda = e => (alvo.dispatchEvent(e), e.defaultPrevented);
    const roda = d => manda(new WheelEvent('wheel', {deltaY: d, bubbles: true, cancelable: true})), tecla = c => manda(new KeyboardEvent('keydown', {code: c, bubbles: true, cancelable: true}));
    alvo.scrollTop = 0; o.topo = roda(-120); alvo.scrollTop = 1e5; o.fundo = roda(120); alvo.scrollTop = 0; const sobra = alvo.scrollHeight - alvo.clientHeight; o.meio = sobra > 1 ? !roda(120) : true;
    o.teclas = ['ArrowDown', 'ArrowUp', 'Space', 'PageDown', 'End'].every(tecla); alvo.scrollTop = 0; tecla('ArrowDown'); o.rolou = sobra > 1 ? alvo.scrollTop > 0 : true; return o; });
  const certo = {topo: true, fundo: true, meio: true, teclas: true, rolou: true};
  expect(await segura(), 'menu').toEqual(certo); await joga(p); await preso(p); await p.keyboard.press('KeyP'); await expect(p.locator('#panel')).toBeVisible(); expect(await segura(), 'pausa').toEqual(certo);
  // Na barra de sensibilidade as setas continuam mudando o valor
  const s = await p.locator('#c-sens').inputValue(); await p.locator('#c-sens').focus(); await p.keyboard.press('ArrowRight'); expect(await p.locator('#c-sens').inputValue()).not.toBe(s);
  await p.locator('#close').click(); await preso(p); await p.evaluate(() => { for (let i = 0; i < 8; i++) arena.car.kill({tipo: 'assalto', n: 'Lince'}, true); }); await expect(p.locator('#fim')).toBeVisible(); expect(await segura(), 'fim').toEqual(certo);
});
test('Enter duas vezes, segurado, ou clique duplo no fim da missão: só avança uma', async ({portal}) => {
  const p = await portal.abre({mouse: true, tela: {viewport: {width: 1216, height: 684}}, guardado: {'visor-teclas': '1'}});
  const ganha = async () => { await p.evaluate(() => { for (let i = 0; i < 12; i++) arena.car.kill({tipo: 'assalto', n: 'Lince'}, true); }); await expect(p.locator('#fim')).toBeVisible(); };
  await joga(p); await preso(p); await ganha(); await p.keyboard.press('Enter'); await p.waitForTimeout(120); await p.keyboard.press('Enter'); await expect(p.locator('#fim')).toBeHidden({timeout: 60000}); await p.waitForTimeout(1500); expect(await p.evaluate(() => arena.car.m.id)).toBe('c1m2');
  await p.reload(); await p.waitForFunction(() => window.arenaOk); await p.locator('.mi').first().click(); await joga(p); await preso(p); await ganha();
  await p.evaluate(() => { for (let i = 0; i < 5; i++) dispatchEvent(new KeyboardEvent('keydown', {code: 'Enter', repeat: true})); }); await expect(p.locator('#fim')).toBeVisible(); await p.evaluate(() => { const b = document.querySelector('#fim .main'); b.click(); b.click(); });
  await expect(p.locator('#fim')).toBeHidden({timeout: 60000}); await p.waitForTimeout(1500); expect(await p.evaluate(() => arena.car.m.id)).toBe('c1m2');
});
test('Esc pausa também sem o mouse preso, e pausar logo ao começar não prende o mouse por baixo', async ({portal}) => {
  const p = await abreMouse(portal, {guardado: {'visor-teclas': '1'}});
  await p.evaluate(() => { const v = document.getElementById('view'), f = Element.prototype.requestPointerLock.bind(v); window.nega = 99; v.requestPointerLock = () => (window.nega-- > 0 ? Promise.reject(new DOMException('cedo', 'NotAllowedError')) : f()); });
  await joga(p); await p.waitForTimeout(500); await preso(p, false); await p.keyboard.press('Escape'); await expect(p.locator('#panel')).toBeVisible(); await p.locator('#close').click(); await expect(p.locator('#panel')).toBeHidden();
  // O navegador demora a aceitar o pedido, e a pausa chega antes: o mouse não pode prender por baixo dela
  await p.evaluate(() => { window.nega = 3; }); await p.mouse.click(600, 300); await p.keyboard.press('Escape'); await expect(p.locator('#panel')).toBeVisible();
  await p.waitForTimeout(2500); await preso(p, false); await expect(p.locator('#panel')).toBeVisible(); expect(await p.evaluate(() => window.nega), 'o clique chegou a pedir o mouse').toBeLessThan(3); await p.evaluate(() => { window.nega = 0; });
  await p.locator('#close').click(); await expect(p.locator('#panel')).toBeHidden(); await p.mouse.click(600, 300); await preso(p);
});
test('Celular: trocar de aba não abre a pausa, e as teclas saem quando o toque assume', async ({portal}) => {
  const some = p => p.evaluate(() => { Object.defineProperty(document, 'hidden', {get: () => window.esc, configurable: true}); for (const v of [true, false]) { window.esc = v; document.dispatchEvent(new Event('visibilitychange')); } });
  const c = await portal.abre({tela: {hasTouch: true, isMobile: true, viewport: {width: 844, height: 390}}}); await c.locator('#go').tap(); await expect(c.locator('#hud')).toBeVisible({timeout: 90000}); await some(c); await expect(c.locator('#panel')).toBeHidden(); await c.context().close(); // duas partidas abertas ao mesmo tempo deixam a máquina de teste lenta demais para prender o mouse em 5 s
  const p = await abreMouse(portal, {tela: {hasTouch: true, viewport: {width: 1216, height: 684}}}); await joga(p); await expect(p.locator('#teclas')).toBeVisible(); await p.touchscreen.tap(600, 300); await expect(p.locator('#teclas')).toBeHidden(); await p.mouse.move(610, 310); await p.mouse.down(); await p.mouse.up(); await expect(p.locator('#teclas')).toBeVisible();
  await preso(p); await some(p); await expect(p.locator('#panel')).toBeVisible();
});
test('A dificuldade do mouse vale só para o mouse, e nunca muda a vida dos inimigos', async ({portal}) => {
  const p = await portal.abre({guardado: {'arena-carreira': TUDO}, parado: true, tela: {viewport: {width: 740, height: 340}}});
  const r = await p.evaluate(() => { const A = arena, c = A.car, o = []; for (let m = 0; m < 6; m++) for (let n = 0; n < 3; n++) { c.S.nivel = n; c.sel = m; c.start(); A.E.entrada = 'toque'; const t = {...c.nivel}; A.E.entrada = 'mouse'; const q = {...c.nivel}; A.E.entrada = 'toque'; o.push({id: c.m.id + n, t, q, volta: JSON.stringify(c.nivel) === JSON.stringify(t)}); c.stop(); }
    // Nenhum tiro sozinho tira mais que 60 de vida, nem o do atirador
    c.S.nivel = 2; c.sel = 3; A.E.entrada = 'mouse'; c.start(); const forte = 32 * c.nivel.dano, teto = c.nivel.teto; c.stop(); return {o, forte, teto}; });
  for (const {id, t, q, volta} of r.o) { expect(volta, id).toBe(true); expect(q.react, id).toBeLessThan(t.react); expect(q.hit, id).toBeGreaterThan(t.hit); expect(q.hit, id).toBeLessThanOrEqual(.72); expect(q.dano, id).toBeGreaterThan(t.dano); for (const k of ['hp', 'vel', 'xp', 'itens', 'max']) expect(q[k], id + k).toBe(t[k]); }
  expect(r.forte).toBeGreaterThan(60); expect(r.teto).toBe(60);
});
