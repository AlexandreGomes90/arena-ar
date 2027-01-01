// Tela do celular no portal: abertura de lado a lado, área visível de verdade, botões no lugar e dica da Tela de Início
import {test, expect, montado, TUDO} from './portal-apoio.js';
montado();
const celular = (width, height, mais = {}) => ({guardado: {'arena-carreira': TUDO}, parado: true, ...mais, tela: {viewport: {width, height}, hasTouch: true, isMobile: true, ...mais.tela}});
const entra = async p => { await p.locator('#vb').tap(); await p.locator('#go').tap(); await expect(p.locator('#hud')).toBeVisible({timeout: 90000}); };
const medidas = p => p.evaluate(() => {
  const A = arena, c = A.R.domElement.getBoundingClientRect(), m = document.getElementById('cross').getBoundingClientRect(), meio = r => [r.left + r.width / 2, r.top + r.height / 2], v = A.cam.fov * Math.PI / 360;
  const bot = {}; for (const e of document.querySelectorAll('#hud button, #stick, #radar')) { const r = e.getBoundingClientRect(); if (r.width && getComputedStyle(e).visibility !== 'hidden') bot[e.id] = [r.left, r.top, r.right, r.bottom].map(Math.round); }
  return {tela: [c.width, c.height].map(Math.round), meio: meio(c).map(Math.round), mira: meio(m).map(Math.round), lado: 2 * Math.atan(Math.tan(v) * A.cam.aspect) * 180 / Math.PI, prop: A.cam.aspect, bot};
});
for (const [w, h] of [[874, 402], [874, 290], [667, 375], [800, 360]])
  test(`${w} x ${h}: abertura de até 100 graus, mira no centro da imagem e botões sem se cobrir, fora do meio`, async ({portal}) => {
    const p = await portal.abre(celular(w, h)); await entra(p); const m = await medidas(p); console.log(w, h, JSON.stringify(m));
    expect(m.tela).toEqual([w, h]); expect(m.prop).toBeCloseTo(w / h, 2); expect(m.lado).toBeLessThanOrEqual(100); expect(m.lado).toBeGreaterThan(90);
    for (const k of [0, 1]) expect(Math.abs(m.meio[k] - m.mira[k])).toBeLessThanOrEqual(1);
    const l = Object.entries(m.bot), toca = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], centro = [w * 0.34, h * 0.2, w * 0.66, h * 0.72];
    for (const [n, r] of l) { expect(r[0] >= 0 && r[1] >= 0 && r[2] <= w && r[3] <= h, n + ' dentro da tela').toBe(true); expect(toca(r, centro), n + ' longe do meio').toBe(false); if (n !== 'radar' && n !== 'open') expect(Math.min(r[2] - r[0], r[3] - r[1]), n + ' do tamanho de um dedo').toBeGreaterThanOrEqual(36); }
    for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) expect(toca(l[i][1], l[k][1]), l[i][0] + ' e ' + l[k][0]).toBe(false);
  });
// O Safari do iPhone não existe aqui: a janela visível é de mentira, com as barras abrindo e fechando sem aviso de tamanho
const vvFalso = () => { const e = new EventTarget(); Object.assign(e, {width: 874, height: 402, offsetLeft: 0, offsetTop: 0, scale: 1}); Object.defineProperty(window, 'visualViewport', {value: e, configurable: true}); };
test('Barras do navegador: abrem, fecham e giram a tela, com ou sem aviso, e imagem, mira e botões acompanham juntos', async ({portal}) => {
  const p = await portal.abre(celular(874, 402, {antes: vvFalso})); await entra(p);
  for (const [v, aviso] of [[{height: 290, offsetTop: 50}, 'resize'], [{height: 330, offsetTop: 0}, null], [{height: 402}, 'volta'], [{height: 300, offsetTop: 62}, 'gira']]) {
    await p.evaluate(([v, a]) => { Object.assign(visualViewport, v); if (a === 'resize') visualViewport.dispatchEvent(new Event('resize')); if (a === 'volta') document.dispatchEvent(new Event('visibilitychange')); if (a === 'gira') dispatchEvent(new Event('orientationchange')); }, [v, aviso]);
    await p.waitForTimeout(900); const m = await medidas(p), y = (v.offsetTop || 0);
    expect(m.tela).toEqual([874, v.height]); expect(m.meio).toEqual([437, y + v.height / 2]); expect(Math.abs(m.mira[1] - m.meio[1])).toBeLessThanOrEqual(1); expect(m.lado).toBeLessThanOrEqual(100);
    for (const [n, r] of Object.entries(m.bot)) expect(r[1] >= y && r[3] <= y + v.height, `${n} dentro da área visível`).toBe(true);
  }
});
test('Computador: a imagem continua como era, e a dica da Tela de Início não aparece fora da página de teste', async ({portal}) => {
  const p = await portal.abre({guardado: {'arena-carreira': TUDO}, parado: true, tela: {viewport: {width: 1280, height: 720}}});
  const m = await medidas(p); expect(await p.evaluate(() => arena.cam.fov)).toBe(62); expect(m.tela).toEqual([1280, 720]);
  await expect(p.locator('#inicio')).toBeHidden(); await expect(p.locator('#fps')).toBeHidden();
  const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1', sem = () => { window.PAGINA_TESTE = 1; delete Element.prototype.requestFullscreen; };
  const i = await portal.abre(celular(874, 290, {antes: sem, tela: {userAgent: ua}})); await expect(i.locator('#inicio')).toBeVisible(); await expect(i.locator('#inicio')).toContainText('Tela de Início'); await expect(i.locator('#fps')).toBeVisible();
  const fora = await portal.abre(celular(874, 290, {antes: () => { delete Element.prototype.requestFullscreen; }, tela: {userAgent: ua}})); await expect(fora.locator('#inicio')).toBeHidden();
});
test('Android: tocar em Jogar pede a tela cheia, e jogar com mouse não', async ({portal}) => {
  const conta = () => { window.pediu = 0; Element.prototype.requestFullscreen = function () { window.pediu++; return Promise.resolve(); }; };
  const a = await portal.abre(celular(800, 360, {antes: conta})); await entra(a); expect(await a.evaluate(() => window.pediu)).toBe(1);
  const b = await portal.abre({guardado: {'arena-carreira': TUDO}, parado: true, antes: conta, tela: {viewport: {width: 1000, height: 600}}}); await b.locator('#vb').click(); await b.locator('#go').click(); await expect(b.locator('#hud')).toBeVisible({timeout: 90000}); expect(await b.evaluate(() => window.pediu)).toBe(0);
});
