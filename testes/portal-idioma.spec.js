// Portal: inglês e português, SDK do CrazyGames e jogo sem ele, e tamanho das letras
import {test, expect, montado, joga, pausa, pasta, TUDO} from './portal-apoio.js';
import {readFileSync} from 'node:fs';
import {TEXTOS} from '../portal/textos.js';
import {TX as CAMERA} from '../jogo/textos.js';
montado();
// SDK de mentira: anota as chamadas, como o de verdade faria com o portal
const falso = ({locale = 'pt-BR', demora = 0, ambiente = 'crazygames', mudo = false, quebra = false} = {}) => `window.chamadas = []; window.ouve = null;
  const c = n => () => { chamadas.push(n); ${quebra ? "throw Error('sdk');" : ''} };
  window.CrazyGames = {SDK: {environment: 'local', async init() { await new Promise(q => setTimeout(q, ${demora})); ${quebra === 'init' ? "throw Error('init');" : ''} this.environment = '${ambiente}'; },
    game: {settings: {muteAudio: ${mudo}}, addSettingsChangeListener(f) { window.ouve = f; }, gameplayStart: c('inicio'), gameplayStop: c('fim'), loadingStart: c('carregando'), loadingStop: c('carregou')}, user: {systemInfo: {locale: '${locale}'}}}};`;
const chaves = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? chaves(v, p + k + '.') : [p + k + ':' + typeof v]));
const chamadas = p => p.evaluate(() => window.chamadas), PORTUGUES = /[ãõçáéíóúâêô]|\b(de|não|você|missão|jogar|arma|granada|inimigos|patente|recarga)\b/i;

test('Inglês e português têm as mesmas chaves, e nenhum texto do jogo com câmera ficou de fora', () => {
  expect(chaves(TEXTOS.en)).toEqual(chaves(TEXTOS.pt)); const pt = new Set(chaves(TEXTOS.pt)); expect(chaves(CAMERA).filter(k => !pt.has(k))).toEqual([]);
  // Nenhum texto inglês esquecido em português
  const usa = (o, p = '') => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' ? usa(v, p + k + '.') : [[p + k, typeof v === 'function' ? String(k === 'arma' ? v(['A', 'B']) : k === 'numero' ? v(1.5) : v('X', 'Y')) : v]]);
  for (const [k, v] of usa(TEXTOS.en)) expect(PORTUGUES.test(v.replace(/\bde\b(?=.*Dune)/, '')), k + ': ' + v).toBe(false);
  for (const l of ['en', 'pt']) for (const [k, v] of usa(TEXTOS[l])) expect(/\b(kill|dead|die|blood|headshot|eliminat|morre|morto|mata|sangue|abate|eliminad)/i.test(v), l + ' ' + k + ': ' + v).toBe(false);
});
test('Sem SDK, o jogo abre em inglês, sem esperar por ele, e nada na tela fica em português', async ({portal}) => {
  const p = await portal.abre({idioma: '', guardado: {'arena-carreira': TUDO}, tela: {viewport: {width: 800, height: 450}, locale: 'pt-BR'}});
  expect(await p.evaluate(() => [arena.idioma, document.documentElement.lang, document.title])).toEqual(['en', 'en', 'Visor Down']); await expect(p.locator('#go')).toHaveText('Play');
  const tela = () => p.evaluate(() => [...document.querySelectorAll('body *')].flatMap(e => [e.getAttribute('aria-label'), ...[...e.childNodes].filter(n => n.nodeType === 3 && !/^(SCRIPT|STYLE)$/.test(e.tagName)).map(n => n.data)]).filter(t => t && /[a-zà-ú]{2}/i.test(t) && !/^Onça Rajada Games/.test(t.trim())));
  const ve = async onde => { for (const t of await tela()) expect(PORTUGUES.test(t), onde + ': ' + t).toBe(false); };
  await ve('menu'); for (const c of [1, 2]) { await p.locator(`[data-c="${c}"]`).click(); await ve('capítulo ' + c); } await p.locator('#vs').click(); await ve('sobrevivência'); await p.locator('#vb').click(); await ve('treino'); await joga(p); await ve('jogo'); await pausa(p); await ve('pausa'); await p.locator('#exit').click();
  await p.locator('#vc').click(); await p.locator('[data-c="1"]').click(); await p.locator('.mi').first().click(); await joga(p); await p.evaluate(() => { for (let i = 0; i < 8; i++) arena.car.kill({tipo: 'assalto', n: arena.TIPO.assalto.n}, true); }); await expect(p.locator('#fim')).toBeVisible(); await expect(p.locator('#fim h2')).toHaveText('Mission complete'); await ve('fim');
});
test('O idioma vem do SDK: português do Brasil e de Portugal em português, o resto em inglês', async ({portal}) => {
  for (const [locale, l, jogar] of [['pt-BR', 'pt', 'Jogar'], ['pt-PT', 'pt', 'Jogar'], ['en-US', 'en', 'Play'], ['pt_BR', 'pt', 'Jogar'], ['PT', 'pt', 'Jogar'], ['fr-FR', 'en', 'Play'], ['pta', 'en', 'Play'], ['', 'en', 'Play']]) { const p = await portal.abre({idioma: '', sdk: falso({locale}), parado: true}); expect(await p.evaluate(() => arena.idioma), locale).toBe(l); await expect(p.locator('#go')).toHaveText(jogar); await expect(p.locator('#seg button').first()).toHaveText(l === 'pt' ? 'Carreira' : 'Career'); }
});
test('O portal fica sabendo quando o jogo carrega, começa, pausa, volta e termina', async ({portal}) => {
  const p = await portal.abre({idioma: '', sdk: falso(), guardado: {'visor-teclas': '1'}}); await expect.poll(() => chamadas(p)).toEqual(['carregando', 'carregou']);
  await joga(p); await expect.poll(() => chamadas(p)).toEqual(['carregando', 'carregou', 'inicio']);
  await pausa(p); await expect.poll(async () => (await chamadas(p)).slice(3)).toEqual(['fim']); await p.locator('#close').click(); await expect.poll(async () => (await chamadas(p)).slice(4)).toEqual(['inicio']);
  await p.evaluate(() => { for (let i = 0; i < 8; i++) arena.car.kill({tipo: 'assalto', n: 'x'}, true); }); await expect(p.locator('#fim')).toBeVisible(); await expect.poll(async () => (await chamadas(p)).slice(5)).toEqual(['fim']);
  await p.locator('#fim [data-f=r]').click(); await expect.poll(async () => (await chamadas(p)).slice(6), {timeout: 60000}).toEqual(['inicio']); await pausa(p); await p.locator('#exit').click(); await p.waitForTimeout(400); expect((await chamadas(p)).slice(7)).toEqual(['fim']);
});
test('Falha do SDK não acusa erro na tela; falha de arquivo do jogo acusa, no idioma certo', async ({portal}) => {
  const p = await portal.abre({parado: true}); const diz = (src, lang) => p.evaluate(([src, l]) => { const ok = window.arenaOk; window.arenaOk = 0; window.IDIOMA = l; const s = document.createElement('script'), a = document.getElementById('ar'); a.textContent = 'x'; s.src = src; s.type = 'nada'; document.head.append(s); s.dispatchEvent(new Event('error')); s.remove(); window.arenaOk = ok; return a.textContent; }, [src, lang]);
  expect(await diz('https://sdk.crazygames.com/crazygames-sdk-v3.js', 'en')).toBe('x'); expect(await diz('jogo.js', 'en')).toBe(TEXTOS.en.pagina.erro); expect(await diz('jogo.js', 'pt-BR')).toBe(TEXTOS.pt.pagina.erro);
});
test('Celular em pé para o jogo, e o portal fica sabendo', async ({portal}) => {
  const p = await portal.abre({idioma: '', sdk: falso(), tela: {hasTouch: true, isMobile: true, viewport: {width: 844, height: 390}}}); await p.locator('#go').tap(); await expect(p.locator('#hud')).toBeVisible({timeout: 90000}); await expect.poll(async () => (await chamadas(p)).slice(2)).toEqual(['inicio']);
  await p.setViewportSize({width: 390, height: 844}); await expect.poll(async () => (await chamadas(p)).slice(3)).toEqual(['fim']); await p.setViewportSize({width: 844, height: 390}); await expect.poll(async () => (await chamadas(p)).slice(4)).toEqual(['inicio']);
});
test('SDK que falha, demora, vem desligado ou nunca responde: o jogo abre e joga do mesmo jeito', async ({portal}) => {
  for (const [nome, sdk] of [['falha ao iniciar', falso({quebra: 'init'})], ['falha em cada chamada', falso({quebra: true})], ['demora 7 s', falso({demora: 7000})], ['desligado', falso({ambiente: 'disabled'})], ['vazio', '/* */'], ['nunca responde', 0]]) {
    const t = Date.now(), p = await portal.abre({idioma: '', sdk, tela: {viewport: {width: 740, height: 340}}}); const s = (Date.now() - t) / 1000; console.log('sdk', nome, s.toFixed(1) + ' s'); expect(s, nome).toBeLessThan(12);
    await joga(p); expect(await p.evaluate(() => arena.E.run), nome).toBe(true); if (nome === 'desligado') expect(await chamadas(p)).toEqual([]); await p.context().close(); }
});
test('Som desligado no portal desliga o do jogo, antes e durante a partida', async ({portal}) => {
  const p = await portal.abre({idioma: '', sdk: falso({mudo: true})}); await p.evaluate(() => { const f = AudioNode.prototype.connect; window.gerais = []; AudioNode.prototype.connect = function (d, ...r) { if (d === this.context.destination) gerais.push(this); return f.call(this, d, ...r); }; });
  await joga(p); await expect.poll(() => p.evaluate(() => gerais.map(g => g.gain && g.gain.value))).toEqual([0]); await p.evaluate(() => ouve({muteAudio: false})); expect(await p.evaluate(() => gerais[0].gain.value)).toBe(1); await p.evaluate(() => ouve({muteAudio: true})); expect(await p.evaluate(() => gerais[0].gain.value)).toBe(0);
});
test('Letras de 11 px ou mais, e nenhum texto cortado, nos dois idiomas e nos tamanhos do portal', async ({portal}) => {
  test.setTimeout(600000);
  const mede = () => { const ruim = []; for (const e of document.querySelectorAll('body *')) { if (/^(SCRIPT|STYLE)$/.test(e.tagName)) continue; const t = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).join(''); const r = e.getBoundingClientRect(); if (!/[\wà-ú]/i.test(t) || !r.width || !r.height || !e.checkVisibility({opacityProperty: false})) continue;
      const esc = e.ownerSVGElement ? e.getScreenCTM().a : 1, px = parseFloat(getComputedStyle(e).fontSize) * esc; if (px < 11) ruim.push(`${t.slice(0, 30)}: ${px.toFixed(1)} px`); if (!e.ownerSVGElement && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') ruim.push(`${t.slice(0, 30)}: cortado, ${e.scrollWidth} em ${e.clientWidth}`); if (r.left < -1 || r.right > innerWidth + 1) ruim.push(`${t.slice(0, 30)}: fora da tela`); } return ruim; };
  for (const idioma of ['en', 'pt']) { const p = await portal.abre({idioma, parado: true, tela: {viewport: {width: 667, height: 375}, hasTouch: true, isMobile: true}}); expect(await p.evaluate(mede), idioma + ' primeira vez, com tudo fechado').toEqual([]); await p.context().close(); }
  for (const idioma of ['en', 'pt']) for (const [width, height, toque] of [[800, 450, true], [667, 375, true], [821, 462], [907, 510], [1216, 684]]) {
    const p = await portal.abre({idioma, guardado: {'arena-carreira': TUDO}, tela: {viewport: {width, height}, hasTouch: !!toque, isMobile: !!toque}}), nota = async onde => expect(await p.evaluate(mede), `${idioma} ${width}x${height} ${onde}`).toEqual([]);
    await nota('menu'); await p.locator('[data-c="2"]').click(); await nota('capítulo 2'); await p.locator('#vs').click(); await nota('sobrevivência'); await p.locator('#vb').click(); await nota('treino'); await joga(p); await nota('jogo'); await p.evaluate(() => { for (const i of ['arms', 'wheel']) document.getElementById(i).hidden = false; }); await nota('rodas'); await p.evaluate(() => { for (const i of ['arms', 'wheel']) document.getElementById(i).hidden = true; document.getElementById('open').onclick(); }); await expect(p.locator('#panel')).toBeVisible(); await nota('pausa'); await p.context().close(); }
});
test('Placas do cenário no idioma da tela', async ({portal}) => {
  for (const [idioma, sim, nao] of [['en', 'sinais-en.webp', 'sinais.webp'], ['pt', 'sinais.webp', 'sinais-en.webp']]) { const p = await portal.abre({idioma, parado: true}); await joga(p); const l = await p.evaluate(() => performance.getEntriesByType('resource').map(r => r.name.split('/').pop().split('?')[0])); expect(l).toContain(sim); expect(l).not.toContain(nao); }
  expect(readFileSync(pasta + 'licenses.txt', 'utf8')).toContain('Onça Rajada Games');
});
