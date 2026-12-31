import {test as base, expect} from '@playwright/test';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const aqui = path.dirname(fileURLToPath(import.meta.url)), mod = path.join(aqui, '..', 'node_modules');
export {expect};

// Bibliotecas de fora vêm de node_modules e o rastreio é falso: o teste não depende da internet
export async function prepara(ctx, erros, {semente = 1, guardado = {}, parado = false} = {}) {
  await ctx.route(u => u.hostname !== '127.0.0.1', async r => {
    const u = r.request().url(), m = u.match(/npm\/(three|mqtt)@[\d.]+\/([^?]+)/);
    if (u.includes('@8thwall/engine-binary')) return r.fulfill({path: path.join(aqui, 'xr8-falso.js'), contentType: 'text/javascript', headers: {'access-control-allow-origin': '*'}});
    if (m) return r.fulfill({path: path.join(mod, m[1], m[2]), contentType: 'text/javascript', headers: {'access-control-allow-origin': '*'}});
    if (/fonts\.(googleapis|gstatic)\.com/.test(u)) return r.fulfill({body: '', contentType: 'text/css'});
    if (u.startsWith('https://sdk.crazygames.com/')) return r.abort(); // só a versão do portal pede, e abre sem ele
    erros.push('pedido inesperado para fora: ' + u); return r.abort();
  });
  await ctx.addInitScript(([s, g, q]) => {
    if (q) window.arenaStop = 1; // só anda quando o teste manda
    // Sorteio com semente: a mesma partida se repete igual em qualquer computador
    let a = s; window.semear = n => { a = n; };
    Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.SALA_URLS = ['ws://127.0.0.1:8765/mqtt']; window.SALA_ICE = [];
    if (!sessionStorage.getItem('teste')) { sessionStorage.setItem('teste', 1); for (const k in g) localStorage.setItem(k, g[k]); }
  }, [semente, guardado, parado]);
}
export function vigia(pagina, erros) {
  pagina.on('pageerror', e => erros.push('erro: ' + (e.stack || e.message).slice(0, 400)));
  pagina.on('console', m => { if (m.type() === 'error' && !/sdk\.crazygames\.com/.test(m.location().url) && !/onnxruntime.*Unknown CPU vendor/.test(m.text())) erros.push('console: ' + m.text()); });
  pagina.on('response', r => { if (r.status() >= 400) erros.push(r.status() + ' ' + r.url()); });
}
export async function abre(pagina, url = '/') {
  await pagina.goto(url);
  await pagina.waitForFunction(() => window.arenaOk, null, {timeout: 120000});
}
// Todo teste reprova se alguma tela deixar erro no console
export const test = base.extend({
  erros: async ({}, use) => { const e = []; await use(e); expect(e, 'erros no console').toEqual([]); },
  jogo: async ({browser, erros}, use) => {
    const abertos = [];
    await use(async (op = {}) => { const c = await browser.newContext(); abertos.push(c); await prepara(c, erros, op); const p = await c.newPage(); vigia(p, erros); await abre(p, op.url); return p; });
    for (const c of abertos) await c.close();
  }
});
export const LIBERADO = JSON.stringify({xp: 4000, est: {c1m1: [3, 3, 3], c1m2: [3, 3, 3], c1m3: [3, 3, 3]}, nivel: 0, dias: [], partidas: []});
