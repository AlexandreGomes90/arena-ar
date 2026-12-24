// Falhas achadas pelo Codex na versão 21, em 24/12/2026. Um teste para cada uma
import {test, expect, LIBERADO} from './apoio.js';
import {readFileSync} from 'node:fs';
import {pontos, sala, sorteio} from './raios.js';
const modulo = f => import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../' + f, import.meta.url), 'utf8')));
const {createField} = await modulo('campo.js'), nuvem = await modulo('nuvem.js');
const mesa = [-0.7, 0.68, -1.15, 0.7, 0.74, -0.35];
const lugares = (p, olho = [0, 0], f = createField()) => { f.mesa = true; for (let i = 0; i < 3; i++) f.update(p, ...olho); return f.places(); };

test('2. Porta de vidro de 5 m com mesa na frente: ninguém além do vidro', () => {
  const R = sorteio(77), z = -2.2, w = 5.4, larg = 5;
  const c = [...sala(w, z, 2.4), [-w / 2, 0, z - 0.1, -larg / 2, 2.6, z, 0.4], [larg / 2, 0, z - 0.1, w / 2, 2.6, z, 0.4], [-larg / 2, 0, z - 0.05, larg / 2, 2.2, z, 0.3, 0.02], [-larg / 2 - 0.05, 0, z - 0.06, -larg / 2, 2.2, z], [larg / 2, 0, z - 0.06, larg / 2 + 0.05, 2.2, z], mesa, [-6, -0.2, z - 6, 6, 0, z - 0.1], [-6, 0, z - 6.1, 6, 2.6, z - 6]];
  let ruins = 0;
  for (let i = 0; i < 60; i++) {
    const o = [(R() - 0.5) * 0.3, 1.14, (R() - 0.5) * 0.2], m = new Map(pontos(c, o, R, 2500).map((q, i) => [i, {...q, n: 5, v: 0, t: 1}]));
    if (lugares(nuvem.limpa(m, {x: o[0], y: o[1], z: o[2]}, 0), [o[0], o[2]]).some(q => q[1] < z - 0.1)) ruins++;
  }
  console.log('vidro 5 m', ruins, 'de 60');
  expect(ruins).toBeLessThanOrEqual(1);
});
test('3. Pessoa na frente do guarda-corpo não abre passagem', () => {
  const R = sorteio(3);
  let ruins = 0;
  for (let v = 0; v < 30; v++) {
    const p = pontos([...sala(3.5, -1, 1.5), [-1.75, 0, -1.08, 1.75, 1.05, -1], [-6, -0.2, -6, 6, 0, -1.1], [-6, 0, -6.1, 6, 2.6, -6]], [0, 1.14, 0], R, 3500), f = createField();
    f.gente = a => Math.cos(a) > Math.cos(0.41);
    if (lugares(p, [0, 0], f).some(q => q[1] < -1.15)) ruins++;
  }
  console.log('pessoa no guarda-corpo', ruins, 'de 30');
  expect(ruins).toBe(0);
});
test('4. Chão visto só dos lados não autoriza inimigo no meio', () => {
  const R = sorteio(4), p = [], pt = (x, y, z) => p.push({x, y, z});
  for (let i = 0; i < 1500; i++) { const a = R() * 6.283, cos = Math.cos(a); if (cos > 0.2) pt(Math.sin(a) / cos, R() * 0.75, -1); else pt(Math.sin(a) * 2, R() * 2.2, -Math.cos(a) * 2); }
  for (let i = 0; i < 600; i++) pt(-5 + 10 * R(), R() * 2.2, -5);
  for (const s of [-1, 1]) for (let i = 0; i < 60; i++) { const a = s * (0.3 + 0.18 * R()), d = 3.7 + 0.9 * R(); pt(Math.sin(a) * d, 0, -Math.cos(a) * d); }
  const l = lugares(p).filter(([x, z]) => z < -1.1 && Math.abs(Math.atan2(x, -z)) < 0.22);
  console.log('centro sobre o vão', JSON.stringify(l.slice(0, 4)));
  expect(l.length).toBe(0);
});
test('5. Desnível confirmado retira os lugares na hora', () => {
  const R = sorteio(5), f = createField(), p = [];
  const setor = (k, d, y, n) => { for (let i = 0; i < n; i++) { const a = ((k + 0.1 + 0.8 * R()) * Math.PI) / 12; p.push({x: Math.sin(a) * d, y: y + (R() - 0.5) * 0.05, z: -Math.cos(a) * d}); } };
  for (let k = 0; k < 6; k++) { for (let i = 0; i < 12; i++) setor(k, 5, 0.3 + i * 0.15, 1); }
  for (let i = 0; i < 3; i++) f.update(p, 0, 0);
  const antes = f.places().length;
  for (let k = 0; k < 6; k++) setor(k, 3, -1, 8);
  f.update(p, 0, 0);
  f.update(p, 0, 0);
  console.log('desnível', antes, f.places().length);
  expect(antes).toBeGreaterThan(0);
  expect(f.places().filter(([x, z]) => Math.hypot(x, z) > 2.6).length).toBe(0);
});

const camera = `window.arenaStop = 1; { const pontos = []; let id = 0; const pt = (x, y, z) => pontos.push({id: ++id, position: {x, y, z}}); for (let g = 0; g < 360; g += 2) for (const y of [.4, .8, 1.2, 1.6]) { const r = g * Math.PI / 180; pt(Math.sin(r) * 5, y, -Math.cos(r) * 5); } for (let x = -5; x <= 5; x += .4) for (let z = -5; z <= 5; z += .4) pt(x, 0, z); window.lugarFalso = {pontos, paredes: []}; }`;
async function noAr(jogo, missao) {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: false});
  await p.evaluate(camera);
  await p.locator('#ar').click();
  await p.locator('#calok').waitFor();
  await p.waitForFunction(() => !arena.falta(), null, {timeout: 60000});
  await p.evaluate(m => {
    const A = arena, F = xrFalso;
    A.car.sel = m;
    A.car.S.nivel = 0;
    let t = 0;
    const t0 = performance.now();
    performance.now = () => t0 + t * 1000;
    window.quadro = yaw => { t += 1 / 30; F.olhar(yaw, 0, 0); F.quadro(); A.P.p.copy(A.cam.position); A.readEnv(); };
    for (let i = 0; i < 120; i++) quadro(i / 19);
    document.getElementById('calok').click();
  }, missao);
  return p;
}
test('6. Pessoa que esconde o inimigo também segura o tiro', async ({jogo}) => {
  const p = await noAr(jogo, 0);
  const r = await p.evaluate(() => {
    const A = arena, V3 = A.cam.position.constructor;
    let b = null;
    for (let i = 0; i < 300 && !(b && b.born <= 0); i++) { A.P.hp = 100; quadro(0); A.step(1 / 30); b = A.bots.find(q => !q.off && !q.dead); }
    quadro(0);
    b.p.set(0, 0, -2.4);
    b.g.position.set(0, 0, -2.4);
    b.fora = false;
    b.hp = b.max = 9999;
    const tiro = () => { const h = b.hp; A.pick(4); A.P.cool = A.P.rel = 0; A.P.trig = true; A.mags[4] = 5; A.cam.quaternion.identity(); A.cam.lookAt(new V3(0, 1.15, -2.4)); A.cam.updateMatrixWorld(true); A.shoot(); return h - b.hp; };
    const livre = tiro();
    quadro(0);
    A.fotografa();
    A.liga.pessoas({cobre: [{box: [0.2, 0.05, 0.8, 1], crop: [0, 0, 1, 1], mask: new Uint8Array(128 * 128).fill(255)}]});
    return {livre, coberto: tiro()};
  });
  console.log('tiro', JSON.stringify(r));
  expect(r.livre).toBeGreaterThan(0);
  expect(r.coberto).toBe(0);
});
test('7. Titã sem lugar não fica vivo e invisível: sai e volta com a vida que tinha', async ({jogo}) => {
  const p = await noAr(jogo, 2);
  const r = await p.evaluate(() => {
    const A = arena, o = {}, ch = () => A.bots.find(b => b.tipo === 'chefe' && !b.off && !b.dead);
    const anda = (seg, falha) => { let inv = 0; for (let i = 0; i < seg * 30; i++) { A.P.hp = 100; quadro(0); if (falha) { A.campo.free.fill(0); A.campo.perfil = {...A.campo.perfil, limite: 0, tipo: 'fechado'}; A.WP; } A.step(1 / 30); const c = ch(); if (c && c.fora) inv += 1 / 30; } return inv; };
    anda(8, false);
    o.chegou = !!ch();
    ch().hp = 200;
    window.lugarFalso.pontos = [];
    A.xr.pts.clear();
    A.campo.reset();
    o.invisivel = anda(25, true);
    return {...o, ainda: !!ch()};
  });
  console.log('titã', JSON.stringify(r));
  expect(r.chegou).toBe(true);
  expect(r.invisivel, 'segundos vivo e invisível').toBeLessThan(4);
});
test('10. Reconhecimento que falhou na carreira tenta de novo no um contra um', async ({jogo}) => {
  const p = await jogo({parado: true});
  let pedidos = 0;
  await p.route('**/olho/olho.js*', r => { pedidos++; return pedidos === 1 ? r.abort() : r.fulfill({body: 'postMessage({ready:1})', contentType: 'text/javascript'}); });
  await p.evaluate(() => arena.openEye());
  await p.waitForFunction(() => arena.olho.err);
  await p.evaluate(() => arena.openEye());
  await p.waitForFunction(() => arena.olho.ok, null, {timeout: 5000});
  expect(pedidos).toBe(2);
});

// ---- Um contra um: olho.js de verdade, com o detector trocado por respostas prontas
import vm from 'node:vm';
async function olho(arq = 'olho/olho.js') {
  let agora = 1000, saida = null, regiao = [0, 0, 1, 1];
  const um = {data: new Float32Array(256 * 256).fill(0.9)};
  const g = {console, Math, Float32Array, Uint8Array, Uint16Array, Int32Array, Promise, Error, String, Object, Array, Infinity, URL, self: {location: {href: 'http://x/olho/olho.js'}}, performance: {now: () => agora}, importScripts() {}, postMessage: o => { saida = o; }, ort: {env: {wasm: {}}, Tensor: class {}, InferenceSession: {create: async () => ({inputNames: ['i'], outputNames: ['o'], run: async () => ({o: um})})}}};
  g.globalThis = g;
  vm.createContext(g);
  vm.runInContext(readFileSync(new URL('../' + arq, import.meta.url), 'utf8') + ';globalThis.troca=(p,c)=>{people=p;check=c}', g);
  await new Promise(r => setTimeout(r, 20));
  const px = new Uint8ClampedArray(640 * 228 * 4).fill(128);
  return {
    troca: (gente, celular) => g.troca(async () => gente.map(b => [...b]), celular),
    // celular(região procurada) devolve a nota do aparelho ali
    trocaRegiao: (gente, celular) => g.troca(async () => gente.map(b => [...b]), async () => ({person: 0.9, phone: celular(regiao), at: [0.5, 0.3]})),
    async roda(ms, passo = 100) {
      let r = null;
      for (let t = 0; t < ms; t += passo) {
        agora += passo;
        const want = saida && saida.want;
        regiao = want || [0, 0, 1, 1];
        await g.onmessage({data: {px, w: 640, h: 228, id: 1, naMao: true, ...(want ? {hi: {px, w: 100, h: 100}, rect: want} : null)}});
        r = saida;
      }
      return r;
    },
  };
}
const centro = r => (r && r.box ? (r.box[0] + r.box[2]) / 2 : null);
test('8. Celular de quem assiste não toma o lugar do rival confirmado', async () => {
  const o = await olho(), A = [0.2, 0.1, 0.36, 1, 0.9], B = [0.62, 0.1, 0.78, 1, 0.9];
  let vez = 'A', nota = 0.8;
  // O celular só é achado quando a região procurada é a da pessoa certa
  const cel = async (hi, lie) => { void lie; return {person: 0.9, phone: vez ? nota : 0, at: [0.5, 0.3]}; };
  o.troca([A, B], cel);
  let r = await o.roda(1200);
  const antes = centro(r);
  vez = '';
  await o.roda(1300);
  vez = 'B';
  nota = 0.4;
  r = await o.roda(2500);
  console.log('rival', antes, '->', centro(r));
  expect(antes).not.toBeNull();
  expect(Math.abs(centro(r) - antes)).toBeLessThan(0.1);
});
test('9. O celular de outra pessoa não vira a cabeça do rival', async () => {
  const o = await olho(), A = [0.05, 0.55, 0.42, 0.8, 0.9], B = [0.6, 0.1, 0.76, 1, 0.9];
  let nota = 0.8;
  o.troca([A], async () => ({person: 0.9, phone: nota, at: [0.5, 0.5]}));
  let r = await o.roda(1500);
  expect(centro(r)).toBeLessThan(0.45);
  o.troca([A, B], async () => ({person: 0.9, phone: 0.16, at: [0.5, 0.3]}));
  let pior = 0;
  for (let i = 0; i < 40; i++) { r = await o.roda(100); if (r.box && centro(r) < 0.45 && r.spot) pior = Math.max(pior, r.spot[0]); }
  console.log('celular marcado no máximo em', pior);
  expect(pior).toBeLessThan(0.5);
});

// Teste de 24/12/2026, três crianças juntas: o jogo grudou na roupa da pessoa errada e parou de procurar o celular nas outras
test('No meio de um grupo, quem mostra o celular vira o rival mesmo com outro marcado antes', async () => {
  const o = await olho(), A = [0.1, 0.1, 0.26, 1, 0.9], B = [0.4, 0.1, 0.56, 1, 0.9], C = [0.7, 0.1, 0.86, 1, 0.9];
  o.troca([A], async () => ({person: 0.9, phone: 0.5, at: [0.5, 0.3]}));
  expect(centro(await o.roda(1500))).toBeLessThan(0.3);
  // Chegam mais dois, e agora quem segura o celular é C: só a região dele mostra o aparelho
  o.trocaRegiao([A, B, C], r => (r[0] > 0.55 ? 0.5 : 0));
  const r = await o.roda(9000);
  console.log('grupo', centro(r));
  expect(centro(r)).toBeGreaterThan(0.7);
});
test('No meio de um grupo, sem ver celular nenhum por alguns segundos, não marca ninguém', async () => {
  const o = await olho(), A = [0.1, 0.1, 0.26, 1, 0.9], B = [0.4, 0.1, 0.56, 1, 0.9];
  o.troca([A, B], async () => ({person: 0.9, phone: 0, at: null}));
  expect((await o.roda(9000)).box).toBeUndefined();
  o.trocaRegiao([A, B], r => (r[0] < 0.2 ? 0.5 : 0));
  expect(centro(await o.roda(3000))).toBeLessThan(0.3);
  o.trocaRegiao([A, B], () => 0);
  expect((await o.roda(16000)).box).toBeUndefined();
});
