// O que o dono achou no iPhone em 01/01/2027: som no silencioso, arma liberada sem uso, carregamento parado, direcional por cima da arma e roda no meio da luta
import {test, expect, montado, TUDO} from './portal-apoio.js';
montado();
// Com o dedo: clique de mouse deixaria a tela no desenho do computador
const joga = async p => { await p.locator('#go').tap(); await expect(p.locator('#hud')).toBeVisible({timeout: 90000}); await expect(p.locator('#espera')).toBeHidden({timeout: 90000}); };
const celular = (mais = {}) => ({...mais, tela: {viewport: {width: 874, height: 402}, hasTouch: true, isMobile: true}});
const ganha = async p => { await p.evaluate(() => { const c = arena.car; if (c.m.tipo === 'tempo') while (!c.fim) c.step(0.05, 9); else if (c.m.tipo === 'chefe') c.kill({tipo: 'chefe', n: 'x'}, true); else for (let i = 0; i < 8; i++) c.kill({tipo: 'assalto', n: 'x'}, true); }); await expect(p.locator('#fim')).toBeVisible(); };
const dedos = async p => { const c = await p.context().newCDPSession(p), manda = (type, l) => c.send('Input.dispatchTouchEvent', {type, touchPoints: l.map(([x, y], id) => ({x, y, id}))}); return {desce: (x, y) => manda('touchStart', [[x, y]]), anda: (x, y) => manda('touchMove', [[x, y]]), sobe: () => manda('touchEnd', [])}; };
const caixa = (p, s) => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, s), toca = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

test('Som: ao tocar em Jogar, pede para tocar mesmo no silencioso; fora da tela, para; aparelho sem o recurso joga igual', async ({portal}) => {
  const falso = () => { let t = 'auto'; window.pedidos = []; Object.defineProperty(navigator, 'audioSession', {configurable: true, value: {get type() { return t; }, set type(v) { t = v; window.pedidos.push(v); }}}); const A = window.AudioContext; window.AudioContext = class extends A { constructor() { super(); window.ctx = this; } }; };
  const p = await portal.abre(celular({antes: falso, parado: true})); expect(await p.evaluate(() => window.pedidos)).toEqual([]); await joga(p); expect(await p.evaluate(() => window.pedidos)).toEqual(['playback']);
  const some = v => p.evaluate(v => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => v}); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await expect.poll(() => p.evaluate(() => ctx.state)).toBe('running'); await some(true); await expect.poll(() => p.evaluate(() => ctx.state)).toBe('suspended'); await p.evaluate(() => arena.som.toca('passo')).catch(() => {}); expect(await p.evaluate(() => ctx.state)).toBe('suspended'); await some(false); await expect.poll(() => p.evaluate(() => ctx.state)).toBe('running');
  // Dentro de outra página, o iPhone ignora o pedido sem avisar: entra o áudio vazio, que para junto com o resto
  const surdo = () => { Object.defineProperty(navigator, 'userAgent', {get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)'}); Object.defineProperty(navigator, 'audioSession', {configurable: true, value: {get type() { return 'auto'; }, set type(v) {}}}); const A = window.Audio; window.Audio = function (u) { return (window.vazio = new A(u)); }; };
  const s = await portal.abre(celular({antes: surdo, parado: true})); expect(await s.evaluate(() => !!window.vazio)).toBe(false); await joga(s); await expect.poll(() => s.evaluate(() => !vazio.paused && vazio.loop && vazio.duration > 0.4)).toBe(true); await s.evaluate(() => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => true}); document.dispatchEvent(new Event('visibilitychange')); }); expect(await s.evaluate(() => vazio.paused)).toBe(true);
  const q = await portal.abre(celular({parado: true, antes: () => Object.defineProperty(navigator, 'audioSession', {configurable: true, get() { throw Error('sem'); }})})); await joga(q);
});

test('Arma liberada: um toque e ela vai na próxima missão; sem escolher, nada muda; missão só de rifle guarda para depois', async ({portal}) => {
  const xp = v => ({'arena-carreira': JSON.stringify({xp: v, est: {c1m1: [3, 0, 0], c1m2: [3, 0, 0]}, nivel: 0, dias: [], partidas: []}), 'visor-teclas': '1'});
  const p = await portal.abre(celular({guardado: xp(600), parado: true})); await p.locator('.mi').first().tap(); await joga(p); expect(await p.evaluate(() => arena.cur)).toBe(2); await ganha(p);
  const carta = p.locator('#fim [data-a]'); await expect(carta).toHaveCount(1); await expect(carta).toContainText('Escopeta'); await expect(carta).toContainText('Levar na próxima missão'); await carta.tap(); await expect(carta).toContainText('Vai com você'); await expect(p.locator('#fim')).toBeVisible();
  await p.locator('#fim [data-f=p]').tap(); await expect(p.locator('#espera')).toBeHidden({timeout: 90000}); await expect(p.locator('#fim')).toBeHidden(); expect(await p.evaluate(() => [arena.car.m.id, arena.cur, arena.lugar.nome])).toEqual(['c1m2', 3, 'rua']);
  await ganha(p); // patente nova, sem escolher: segue com a que estava
  await p.locator('#fim [data-f=p]').tap(); await expect(p.locator('#fim')).toBeHidden({timeout: 90000}); await expect(p.locator('#espera')).toBeHidden({timeout: 90000}); expect(await p.evaluate(() => [arena.car.m.id, arena.cur])).toEqual(['c1m3', 3]);
  // Titã vencido libera a Precisão (1.440 XP), e a missão seguinte é de munição contada, só com o rifle
  const q = await portal.abre(celular({guardado: xp(1400), parado: true})); await q.locator('.mi').nth(2).tap(); await joga(q); await ganha(q); await expect(q.locator('#fim .nova')).toContainText('só com o rifle'); await q.locator('#fim [data-a]').tap(); await q.locator('#fim [data-f=p]').tap(); await expect(q.locator('#fim')).toBeHidden({timeout: 90000}); expect(await q.evaluate(() => [arena.car.m.id, arena.cur])).toEqual(['c2m1', 2]);
  // Perdeu a de munição contada e subiu de patente: repetir também é só com o rifle, e o cartão avisa
  const d = await portal.abre(celular({guardado: {'arena-carreira': JSON.stringify({xp: 1435, est: {c1m1: [3, 0, 0], c1m2: [3, 0, 0], c1m3: [3, 0, 0]}, nivel: 0, dias: [], partidas: []}), 'visor-teclas': '1'}, parado: true})); await d.locator('[data-c="2"]').tap(); await joga(d); await d.evaluate(() => { const c = arena.car; for (let i = 0; i < 3; i++) c.kill({tipo: 'assalto', n: 'x'}, true); arena.P.deaths = 2; c.down(); }); await expect(d.locator('#fim')).toContainText('Missão'); await expect(d.locator('#fim .nova')).toContainText('só com o rifle');
  await q.evaluate(() => { arena.car.stop(); arena.car.sel = 0; }); await q.evaluate(async () => { await arena.vai('galpao'); arena.setMode('sala'); }); expect(await q.evaluate(() => [arena.car.m.id, arena.cur])).toEqual(['c1m1', 4]);
});

test('Carregamento entre missões: a barra anda sem voltar, e o próximo local já vem adiantado', async ({portal}) => {
  const p = await portal.abre(celular({guardado: {'visor-teclas': '1'}})); await joga(p); await ganha(p);
  // Adiantado: com o resultado na tela, os arquivos da rua já foram pedidos e o local já foi montado
  await expect.poll(() => p.evaluate(() => !!arena.locais.all.rua), {timeout: 30000}).toBe(true); await p.evaluate(() => arena.locais.all.rua); await expect.poll(() => p.evaluate(() => arena.falta()), {timeout: 60000}).toBe(0);
  expect(await p.evaluate(() => arena.lugar.nome), 'o local da partida não troca antes da hora').toBe('galpao');
  const t = Date.now(); await p.locator('#fim [data-f=p]').tap(); await expect(p.locator('#fim')).toBeHidden({timeout: 30000}); await expect(p.locator('#espera')).toBeHidden({timeout: 30000}); console.log('adiantado:', Date.now() - t, 'ms'); expect(await p.evaluate(() => [arena.car.m.id, arena.lugar.nome, arena.E.abrindo, arena.car.on])).toEqual(['c1m2', 'rua', false, true]);
  // Sem adiantar e com a rede lenta: a barra anda, nunca volta, e chega ao fim
  const q = await portal.abre(celular({guardado: {'arena-carreira': TUDO, 'visor-teclas': '1'}})); const c = await q.context().newCDPSession(q); await c.send('Network.enable'); await q.evaluate(() => { arena.car.proximo = () => null; }); await q.locator('[data-c="1"]').tap(); await q.locator('.mi').first().tap(); await joga(q);
  await c.send('Network.emulateNetworkConditions', {offline: false, latency: 120, downloadThroughput: 900000, uploadThroughput: 900000}); await q.evaluate(() => { window.passos = []; const e = document.getElementById('espera'); setInterval(() => { const m = !e.hidden && e.textContent.match(/(\d+)%/); if (m) passos.push(+m[1]); }, 60); const c = arena.car; for (let i = 0; i < 8; i++) c.kill({tipo: 'assalto', n: 'x'}, true); }); await expect(q.locator('#fim')).toBeVisible(); await q.locator('#fim [data-f=p]').tap(); await expect(q.locator('#espera')).toBeHidden({timeout: 90000}); await expect.poll(() => q.evaluate(() => arena.car.m.id)).toBe('c1m2');
  const v = await q.evaluate(() => passos); console.log('barra', [...new Set(v)].join(' ')); expect(new Set(v).size).toBeGreaterThan(8); for (let i = 1; i < v.length; i++) expect(v[i]).toBeGreaterThanOrEqual(v[i - 1]);
});

test('Direcional nunca fica por cima do quadro da arma, onde quer que o polegar encoste', async ({portal}) => {
  const p = await portal.abre(celular({guardado: {'arena-carreira': TUDO, 'visor-teclas': '1'}, parado: true})), d = await dedos(p);
  for (const [width, height] of [[874, 402], [874, 290], [667, 375], [800, 360]]) { await p.setViewportSize({width, height}); if (!(await p.evaluate(() => arena.E.run))) await joga(p); await p.waitForTimeout(700); const arma = await caixa(p, '#wep');
    for (let x = 0.03; x < 0.4; x += 0.05) for (const y of [0.55, 0.75, 0.9]) { const X = width * x, Y = height * y; if (X > arma[0] - 2 && Y > arma[1] - 2) continue; await d.desce(X, Y); await p.waitForTimeout(20); const s = await caixa(p, '#stick'), mv = await p.evaluate(() => Math.hypot(arena.E.mv.x, arena.E.mv.y)); await d.sobe(); expect(toca(s, arma), `${width}x${height} em ${Math.round(X)}, ${Math.round(Y)}: ${s.map(Math.round)} e ${arma.map(Math.round)}`).toBe(false); if (X > s[2]) expect(mv).toBe(0); } }
});

test('Roda de granadas: toque demorado ou escorregado ainda lança; segurar abre ao lado, sem tapar a mira nem o tiro, e sai sozinha', async ({portal}) => {
  const p = await portal.abre(celular({guardado: {'arena-carreira': TUDO, 'visor-teclas': '1'}, parado: true})), d = await dedos(p); await joga(p); const roda = p.locator('#wheel'), lancou = () => p.evaluate(() => { const n = arena.things.length; arena.things.splice(0).forEach(o => o.g && o.g.removeFromParent()); arena.P.gcool = 0; arena.P.stock.ex = 2; return n; });
  const meio = async () => { const r = await caixa(p, '#gren'); return [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; };
  for (const [width, height] of [[874, 402], [874, 290], [667, 375]]) { await p.setViewportSize({width, height}); await p.waitForTimeout(700); const [x, y] = await meio(); await lancou();
    await d.desce(x, y); await p.waitForTimeout(250); await d.anda(x - 40, y - 12); await p.waitForTimeout(30); await expect(roda).toBeHidden(); await d.sobe(); expect(await lancou(), 'lançou').toBe(1); await expect(roda).toBeHidden();
    const antes = await p.evaluate(() => arena.E.gk); await d.desce(x, y); await p.waitForTimeout(650); await expect(roda).toBeVisible(); const r = await caixa(p, '#wheel'), cruz = await caixa(p, '#cross'), tiro = await caixa(p, '#tiro'); expect(r[0] >= 0 && r[1] >= 0 && r[2] <= width && r[3] <= height, `${width}x${height} dentro da tela: ${r.map(Math.round)}`).toBe(true); expect(toca(r, cruz)).toBe(false); expect(r[0] - cruz[2]).toBeGreaterThan(50); expect(toca(r, tiro)).toBe(false);
    await d.sobe(); expect(await lancou()).toBe(0); await expect(roda).toBeVisible(); await expect(roda).toBeHidden({timeout: 4000}); expect(await p.evaluate(() => arena.E.gk)).toBe(antes);
    // Segurar e arrastar escolhe
    await d.desce(x, y); await p.waitForTimeout(700); await d.anda(x - 60, y - 20); await p.waitForTimeout(40); await d.sobe(); await expect(roda).toBeHidden(); expect(await p.evaluate(() => arena.E.gk)).toBe('de'); await p.evaluate(() => { arena.E.gk = 'ex'; }); }
  // A roda das armas também não fica no meio
  const a = await caixa(p, '#wep'); await d.desce((a[0] + a[2]) / 2, (a[1] + a[3]) / 2); await p.waitForTimeout(500); await expect(p.locator('#arms')).toBeVisible(); expect(toca(await caixa(p, '#arms'), await caixa(p, '#cross'))).toBe(false); await d.sobe();
});

test('Troca rápida: um toque no quadro volta à arma anterior e já dá para atirar; só com o rifle, recarrega', async ({portal}) => {
  const p = await portal.abre(celular({guardado: {'arena-carreira': TUDO, 'visor-teclas': '1'}, parado: true})), d = await dedos(p); await joga(p); const a = await caixa(p, '#wep'), toque = async () => { await d.desce((a[0] + a[2]) / 2, (a[1] + a[3]) / 2); await p.waitForTimeout(70); await d.sobe(); await p.waitForTimeout(120); }, cur = () => p.evaluate(() => arena.cur);
  await p.evaluate(() => { arena.pick(3); arena.pick(2); arena.mags[2] = 4; }); await toque(); expect(await cur()).toBe(3); await expect(p.locator('#arms')).toBeHidden(); expect(await p.evaluate(() => { const P = arena.P; let t = 0; while (P.cool > 0 && t < 3) { P.hp = 100; arena.step(1 / 40); t += 1 / 40; } return t; }), 'segundos até poder atirar').toBeLessThan(0.45); await toque(); expect(await cur()).toBe(2);
  // No meio da recarga, também troca: é quando mais precisa
  await p.evaluate(() => { arena.reload(); }); await toque(); expect(await p.evaluate(() => [arena.cur, arena.P.rel])).toEqual([3, 0]);
  // Missão só de rifle: não há para onde trocar
  await p.evaluate(() => { arena.car.so = 2; arena.pick(2); arena.mags[2] = 4; }); await toque(); expect(await p.evaluate(() => [arena.cur, arena.P.rel > 0])).toEqual([2, true]);
});
