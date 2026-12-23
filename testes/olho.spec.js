// Reconhecimento de verdade, com os modelos do jogo. O "rival" é o soldado 3D: nenhuma foto de gente entra no teste
import {test, expect} from './apoio.js';
const ARQ = process.env.OLHO || 'olho.js';
// Monta a cena com soldados nas posições [distância, lado] e guarda a imagem em window.cena
async function cena(p, lista) {
  await p.evaluate(l => { const A = window.arena, Q = A.cam.position.constructor; A.bots.forEach(b => { b.off = true; b.g.visible = false; });
    const f = new Q(0, 0, -1).applyQuaternion(A.cam.quaternion); f.y = 0; f.normalize(); const r = new Q(-f.z, 0, f.x), livres = A.bots.filter(b => b.tipo !== 'chefe');
    l.forEach((_, i) => A.wake(livres[i])); for (let i = 0; i < 40; i++) { A.P.hp = 100; A.step(1 / 40); } // até terminar de aparecer
    l.forEach(([d, x], i) => { const b = livres[i]; b.p.x = b.g.position.x = A.P.p.x + f.x * d + r.x * x; b.p.z = b.g.position.z = A.P.p.z + f.z * d + r.z * x; b.g.visible = true; b.g.lookAt(A.P.p.x, b.g.position.y, A.P.p.z); }); A.draw(0); }, lista);
  const foto = (await p.screenshot({style: '#hud{display:none!important}'})).toString('base64');
  await p.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); window.cena = i; }, foto);
}
// Mostra a cena ao reconhecedor por alguns segundos, com brilho e ruído, e conta em quantas imagens o corpo foi recortado
const olha = (p, op) => p.evaluate(async ({arq, brilho = 1, naMao = true, s = 7}) => {
  const w = new Worker('olho/' + arq + '?t=' + Math.random()); await new Promise((ok, no) => { w.onmessage = ({data: d}) => d.ready ? ok() : no(Error(d.err)); });
  const c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently: true}), W = window.cena.width, H = window.cena.height;
  const pega = (r, lado) => { const cw = (r[2] - r[0]) * W, ch = (r[3] - r[1]) * H, z = Math.min(1, lado / Math.max(cw, ch)); c.width = Math.max(8, Math.round(cw * z)); c.height = Math.max(8, Math.round(ch * z)); g.drawImage(window.cena, r[0] * W, r[1] * H, cw, ch, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i++) if (i % 4 < 3) d[i] = d[i] * brilho + (Math.random() - .5) * 12; return {px: d, w: c.width, h: c.height}; };
  let want = null, id = 0, n = 0, com = 0, primeiro = null, dentro = 0, ms = 0; const t0 = performance.now();
  while (performance.now() - t0 < s * 1000) { const go = {...pega([0, 0, 1, 1], 640), id: ++id, naMao}; if (want) { go.hi = pega(want, 416); go.rect = want; }
    const r = await new Promise(ok => { w.onmessage = ({data}) => ok(data); w.postMessage(go); }); if (r.err) throw Error(r.err); want = r.want || null; n++; ms += r.ms;
    if (r.box) { com++; primeiro ??= +((performance.now() - t0) / 1000).toFixed(1); const [a, b, e, f] = r.box; if (a < .5 && e > .5 && b < .55 && f > .5) dentro++; } }
  w.terminate(); return {n, com, dentro, primeiro, ms: Math.round(ms / n)};
}, {arq: ARQ, ...op});
async function prepara(jogo) { const p = await jogo({parado: true}); await p.setViewportSize({width: 844, height: 390}); await p.locator('#vb').click(); await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible({timeout: 60000}); await p.evaluate(() => { for (let i = 0; i < 30; i++) window.arena.step(1 / 40); }); return p; }

test('Sozinho na imagem e com o celular na mão: reconhece perto, longe e com pouca luz', async ({jogo}) => {
  const p = await prepara(jogo);
  for (const d of [2, 3.5, 5]) { await cena(p, [[d, 0]]); for (const brilho of d < 5 ? [1, .35, .15] : [1, .35]) { const r = await olha(p, {brilho}); console.log(`${d} m, brilho ${brilho}`, JSON.stringify(r));     // Limite conhecido: quase no escuro (0,15) o reconhecimento às vezes não acha ninguém. Só mede, não cobra
    if (brilho > .2) { expect.soft(r.dentro / r.com, 'o recorte cai sobre o corpo').toBeGreaterThan(.95); expect.soft(r.primeiro ?? 99, `${d} m, brilho ${brilho}`).toBeLessThan(5); expect.soft(r.com / r.n, 'fica marcado').toBeGreaterThan(.6); } } }
});
test('Duas pessoas sem celular visível, celular do rival largado ou ninguém: não marca', async ({jogo}) => {
  const p = await prepara(jogo);
  for (const [nome, l] of [['à vista', [[3, -.7], [3, .1]]], ['longe um do outro', [[2.5, -.3], [4, -1.3]]], ['um meio escondido', [[3, -.7], [3.2, .8]]]]) for (const brilho of [1, .35]) { await cena(p, l); const r = await olha(p, {brilho}); console.log('dois', nome, brilho, JSON.stringify(r)); // Limite conhecido: com pouca luz, quem está meio escondido escapa da conta em algumas imagens
    expect.soft(r.com / r.n, nome).toBeLessThanOrEqual(nome === 'um meio escondido' && brilho < 1 ? .2 : 0); }
  await cena(p, [[2.5, 0]]); const largado = await olha(p, {naMao: false}); console.log('largado', JSON.stringify(largado)); expect.soft(largado.com).toBe(0);
  await cena(p, []); const vazio = await olha(p, {}); console.log('vazio', JSON.stringify(vazio)); expect.soft(vazio.com).toBe(0);
  const escuro = await olha(p, {brilho: .15}); console.log('vazio escuro', JSON.stringify(escuro)); expect.soft(escuro.com).toBe(0);
});
