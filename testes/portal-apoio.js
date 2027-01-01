// Apoio dos testes do portal: monta a pasta, abre só com arquivos dela e reprova pedido para fora ou erro no console
import {test as base, expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {readdirSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {vigia} from './apoio.js';
export {expect};
export const SDK = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
export const raiz = fileURLToPath(new URL('..', import.meta.url)), pasta = raiz + 'dist/portal/', URL_PORTAL = 'http://127.0.0.1:8765/dist/portal/index.html';

export const test = base.extend({
  portal: async ({playwright}, use) => {
    // Um navegador por teste: sem placa de vídeo, o desenho que sobra de um teste pesado atrasava a abertura do seguinte em mais de um minuto
    const browser = await playwright.chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
    const erros = [], fora = [], pedidos = new Map(), abertos = [];
    await use({fora, pedidos, abre: async (op = {}) => {
      const c = await browser.newContext({permissions: [], ...op.tela}); abertos.push(c);
      // Aqui nada é servido de mentira: pedido para outro endereço é falha
      // A única exceção é o SDK do portal: sem op.sdk, ele não carrega, e o jogo tem de abrir igual. op.sdk é o código de um SDK de mentira
      await c.route(u => u.hostname !== '127.0.0.1', r => { if (r.request().url() === SDK) return op.sdk ? r.fulfill({contentType: 'text/javascript', body: op.sdk}) : op.sdk === 0 ? undefined : r.abort(); fora.push(r.request().url()); return r.abort(); });
      // Sem tela, este navegador manda avisos de mouse sem parar enquanto ele está preso, e a memória estoura em teste longo.
      // Com tela isso não acontece (medido em 30/12/2026). Só portal-mouse.spec.js prende de verdade
      await c.addInitScript(([g, q, m]) => { if (!m) Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('teste', 'NotAllowedError')); if (q) window.arenaStop = 1; let a = 1; window.semear = n => { a = n; }; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
        window.pediuCamera = 0; if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { window.pediuCamera++; return Promise.reject(Error('câmera')); };
        for (const k in g) localStorage.setItem(k, g[k]); }, [op.guardado || {}, !!op.parado, !!op.mouse]);
      await c.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('teste', 'NotAllowedError')); }); // em tela cheia, o teste não consegue girar a tela
      if (op.antes) await c.addInitScript(op.antes);
      const p = await c.newPage(); vigia(p, erros); p.on('response', async r => { try { pedidos.set(r.url(), (await r.body()).length); } catch (e) {} });
      await p.goto(URL_PORTAL + (op.idioma === undefined ? '?lang=pt' : op.idioma && '?lang=' + op.idioma), {waitUntil: 'domcontentloaded'}); await p.waitForFunction(() => window.arenaOk, null, {timeout: 120000}); return p;
    }});
    for (const c of abertos) await c.close(); await browser.close();
    expect(erros, 'erros no console').toEqual([]); expect(fora, 'pedidos para fora da pasta').toEqual([]);
  },
});
export const montado = () => test.beforeAll(() => { execFileSync('node', ['ferramentas/portal/monta.mjs'], {cwd: raiz, stdio: 'inherit'}); });
export const TUDO = JSON.stringify({xp: 9000, est: {c1m1: [3, 3, 3], c1m2: [3, 3, 3], c1m3: [3, 3, 3], c2m1: [3, 3, 3], c2m2: [3, 3, 3], c2m3: [3, 3, 3]}, nivel: 0, dias: [], partidas: []}); // as seis missões abertas
// Com o mouse preso, nenhum botão da tela recebe clique: a pausa é pelo teclado
export const pausa = async p => { await p.keyboard.press('KeyP'); await expect(p.locator('#panel')).toBeVisible(); };
export const joga = async p => { await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible({timeout: 90000}); },
  lista = d => readdirSync(d).flatMap(f => statSync(d + f).isDirectory() ? lista(d + f + '/') : [d + f]);
