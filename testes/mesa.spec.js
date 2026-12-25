// Jogador sentado à mesa, com gente em volta. O rastreio vê primeiro o tampo e acha que ele é o chão: tudo parece 3,5 vezes maior
import {test, expect, LIBERADO} from './apoio.js';

// Medidas de verdade, com o chão em y=0 e o jogador na origem, celular a 1,14 m. O tampo fica a 0,74 m, na frente dele
const monta = ({chao, gente, semente = 5}) => {
  window.arenaStop = 1;
  window.semear(semente);
  const R = Math.random, K = 1.4 / 0.4; // o rastreio chama de 1,4 a altura do celular acima do tampo
  let id = 0;
  window.base = [];
  window.lugarFalso = {pontos: [], paredes: []};
  const pt = (x, y, z) => base.push({id: ++id, position: {x: x * K, y: (y - 0.74) * K, z: z * K}});
  for (let i = 0; i < 420; i++) {
    pt(-4 + 8 * R(), 0.3 + R() * 2.2, -5);
    pt(-4 + 8 * R(), 0.3 + R() * 2.2, 3);
    pt(-4, 0.3 + R() * 2.2, -5 + 8 * R());
    pt(4, 0.3 + R() * 2.2, -5 + 8 * R());
  }
  for (let i = 0; i < 500; i++) pt(-0.9 + 1.8 * R(), 0.73 + R() * 0.12, -1.7 + 1.4 * R()); // tampo, copos e pratos
  for (const [x, z] of [[-0.4, -1], [0.3, -0.8], [0.6, -1.3]]) for (let i = 0; i < 12; i++) pt(x, 0.75 + R() * 0.3, z); // garrafas
  if (chao)
    for (let i = 0; i < 900; i++) {
      const x = -4 + 8 * R(), z = -5 + 8 * R();
      if (Math.abs(x) > 1.1 || z < -2 || z > 0.3) pt(x, (R() - 0.5) * 0.04, z);
    }
  if (gente) for (const x of [-0.5, 0.5]) for (let i = 0; i < 90; i++) pt(x + (R() - 0.5) * 0.45, 0.5 + R() * 0.75, -2.05 + (R() - 0.5) * 0.25);
  window.K = K;
  let t = 0;
  const t0 = performance.now();
  performance.now = () => t0 + t * 1000;
  window.quadro = yaw => {
    t += 1 / 30;
    const F = xrFalso, l = [], sx = -Math.sin(yaw), cz = -Math.cos(yaw);
    F.alto = 1.4;
    F.olhar(yaw, Math.sin(t / 6) * 0.05 * K, Math.cos(t / 7) * 0.05 * K);
    for (let i = 0; i < 400 && l.length < 90; i++) {
      const q = base[(R() * base.length) | 0], dx = q.position.x - F.pos.x, dz = q.position.z - F.pos.z;
      if (dx * sx + dz * cz > Math.hypot(dx, dz) * 0.8) l.push(q);
    }
    lugarFalso.pontos = l;
    F.quadro();
    arena.P.p.copy(arena.cam.position);
    arena.readEnv();
  };
};
async function entra(jogo, op) {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: false});
  await p.evaluate(monta, {...op, semente: +process.env.SEMENTE || 5});
  await p.locator('#ar').click();
  await p.locator('#calok').waitFor();
  await p.waitForFunction(() => !arena.falta(), null, {timeout: 60000});
  if (op.sensor) await p.evaluate(s => Object.assign(xrFalso, {metro: 0.4 / 1.4, sinal: s}), op.sensor);
  return p;
}
const joga = ({gente, volta}) => {
  const A = arena, o = {};
  // A câmera reconhece as duas pessoas sentadas do outro lado
  if (gente) A.campo.gente = a => [-0.5, 0.5].some(x => Math.cos(a - Math.atan2(x, 2.05)) > Math.cos(0.25));
  A.car.sel = 0;
  A.car.S.nivel = 0;
  let i = 0;
  for (; A.cal === 'ler' && i < 600; i++) {
    quadro(volta ? i / 38 : Math.sin(i / 40) * 1.2);
    A.sozinho(1 / 30);
  }
  for (i = 0; i < 300; i++) {
    A.P.hp = 100;
    quadro(Math.sin(i / 40) * 1.2);
    A.step(1 / 30);
  }
  o.k = A.regua.k * K;
  o.olho = A.cam.position.y;
  const m = A.B.filter(b => b.movel && b[2] < -0.3 && b[5] > -1.7);
  o.mesa = m.length ? Math.max(...m.map(b => b[4])) : 0;
  Object.assign(o, {visto: 0, dentro: 0, atras: 0, perto: 9, longe: 0});
  for (i = 0; i < 30 * 40; i++) {
    A.P.hp = 100;
    quadro(Math.sin(i / 60) * 0.7);
    A.step(1 / 30);
    for (const b of A.bots) {
      if (b.off || b.dead || b.fora) continue;
      o.visto++;
      if (Math.abs(b.p.x) < 0.85 && b.p.z < -0.35 && b.p.z > -1.65) o.dentro++;
      if (Math.abs(b.p.x) < 1.6 && b.p.z < -1.7) o.atras++;
      const d = Math.hypot(b.p.x - A.P.p.x, b.p.z - A.P.p.z);
      o.perto = Math.min(o.perto, d);
      o.longe = Math.max(o.longe, d);
    }
  }
  return o;
};
// O jogo descobre sozinho que o primeiro plano é um tampo. Com o sensor de movimento (nos dois sinais) e sem ele
for (const [nome, op] of [
  ['chão visto em volta da mesa', {chao: true, sensor: 1}],
  ['chão visto, sem sensor, olhando em volta', {chao: true, volta: true}],
  ['com gente sentada do outro lado', {chao: true, gente: true, sensor: -1}],
  ['chão nunca visto', {chao: false, sensor: -1}],
  ['chão nunca visto, sem sensor', {chao: false}],
])
  test(`Sentado à mesa, ${nome}: inimigos do tamanho certo, fora do tampo`, async ({jogo}) => {
    test.setTimeout(120000);
    const p = await entra(jogo, op), r = await p.evaluate(joga, op);
    console.log('mesa', nome, JSON.stringify(r));
    expect(r.k, 'escala, 1 é a certa').toBeGreaterThan(0.85);
    expect(r.k).toBeLessThan(1.15);
    expect(r.olho).toBeGreaterThan(1);
    expect(r.olho).toBeLessThan(1.3);
    expect(r.mesa, 'altura do tampo lida').toBeGreaterThan(0.55);
    expect(r.mesa).toBeLessThan(1.3);
    expect(r.visto).toBeGreaterThan(600);
    expect(r.dentro / r.visto, 'em cima da mesa').toBeLessThan(0.02);
    // Sem ver o chão de trás não há prova de que ali é o mesmo cômodo: eles ficam dos lados
    if (op.chao) expect(r.atras / r.visto, 'do outro lado da mesa').toBeGreaterThan(0.1);
  });

test('Sem sensor e sem olhar em volta, o jogo não sabe se é mesa ou varanda: ninguém aparece em cima do tampo', async ({jogo}) => {
  test.setTimeout(120000);
  const p = await entra(jogo, {chao: true}), n = await p.evaluate(() => {
    let n = 0;
    for (let i = 0; i < 30 * 40; i++) {
      quadro(Math.sin(i / 40) * 1.2);
      if (arena.cal === 'ler') arena.sozinho(1 / 30);
      else arena.step(1 / 30);
      n += arena.bots.filter(b => !b.off && !b.dead && !b.fora).length;
    }
    return n;
  });
  expect(n).toBe(0);
});
test('A mesa e a pessoa da frente cobrem o corpo do inimigo que está atrás', async ({jogo}) => {
  test.setTimeout(120000);
  const p = await entra(jogo, {chao: true, sensor: 1});
  await p.evaluate(() => {
    const A = arena;
    A.car.sel = 0;
    for (let i = 0; A.cal === 'ler' && i < 600; i++) {
      quadro(Math.sin(i / 40) * 0.9);
      A.sozinho(1 / 30);
    }
    for (let i = 0; i < 240; i++) {
      A.P.hp = 100;
      quadro(Math.sin(i / 40) * 0.9);
      A.step(1 / 30);
    }
    quadro(0);
    A.bots.forEach(b => (b.g.visible = false));
    const b = (window.alvo = A.bots.find(b => b.tipo === 'assalto'));
    b.g.visible = true;
    b.g.fade(1);
    b.g.position.set(0, 0, -2.4);
    b.g.rotation.y = Math.PI;
    b.g.step(0.02, 0, {});
    A.cartoes.forEach(c => (c.m.visible = false));
  });
  // Conta quantos pontos da tela o corpo do inimigo ocupa, abaixo e acima da altura dada
  const conta = () =>
    p.evaluate(() => {
      const A = arena, R = A.R, W = 200, H = 200, T3 = R.getRenderTarget(), cv = document.createElement('canvas');
      A.draw(0);
      cv.width = W;
      cv.height = H;
      const g = cv.getContext('2d');
      A.R.render(A.scene, A.cam);
      g.drawImage(R.domElement, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data;
      let cima = 0, baixo = 0;
      for (let y = 0; y < H; y++) for (let x = 70; x < 130; x++) if (d[(y * W + x) * 4 + 3] > 100) y < H * 0.56 ? cima++ : baixo++;
      return {cima, baixo};
    });
  const com = await conta();
  if (process.env.FOTO) await p.screenshot({path: '/tmp/mesa.png'});
  await p.evaluate(() => arena.moveis.forEach(m => (m.visible = false)));
  const sem = await conta();
  // Pessoa de mentira ocupando a metade esquerda da imagem, a 1,3 m
  await p.evaluate(() => {
    const A = arena, m = new Uint8Array(128 * 128);
    for (let i = 0; i < m.length; i++) if (i % 128 < 64) m[i] = 255;
    A.pessoas.ligado = true;
    A.fotografa();
    A.liga.pessoas({cobre: [{box: [0.2, 0.05, 0.8, 1], crop: [0, 0, 1, 1], mask: m}]});
  });
  const pessoa = await conta();
  if (process.env.FOTO) await p.screenshot({path: '/tmp/pessoa.png'});
  console.log('cobre', JSON.stringify({sem, com, pessoa}));
  expect(sem.baixo).toBeGreaterThan(300);
  expect(com.baixo, 'pernas atrás da mesa').toBeLessThan(sem.baixo * 0.5);
  expect(com.cima, 'da cintura para cima continua à vista').toBeGreaterThan(sem.cima * 0.8);
  expect(pessoa.cima + pessoa.baixo, 'metade coberta pela pessoa').toBeLessThan((sem.cima + sem.baixo) * 0.7);
  expect(pessoa.cima + pessoa.baixo).toBeGreaterThan((sem.cima + sem.baixo) * 0.3);
});

// ---- Segurança: na dúvida, móvel baixo é parede. Conta feita direto em campo.js, com pontos com erro
import {readFileSync} from 'node:fs';
const {createField} = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../campo.js', import.meta.url), 'utf8')));
function varre(monta, sentado = false) {
  let a = 11;
  const R = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lugares = [];
  for (let vez = 0; vez < 25; vez++) {
    const pts = [], pt = (x, y, z) => pts.push({x: x + (R() - 0.5) * 0.06, y: y + (R() - 0.5) * 0.05, z: z + (R() - 0.5) * 0.06});
    monta(pt, R);
    const f = createField();
    f.mesa = sentado;
    const x = (R() - 0.5) * 0.3, z = (R() - 0.5) * 0.3;
    for (let i = 0; i < 3; i++) f.update(pts, x, z);
    lugares.push(...f.places());
  }
  return lugares;
}
for (const sentado of [false, true])
  test(`Ninguém do lado de fora: guarda-corpo, mureta, vidro largo e mezanino${sentado ? ', com mesa reconhecida' : ''}`, () => {
    const caixa = (pt, R, {w = 2.2, d = 6, h = 1.1, chaoFora = false, fundo = 6}) => {
      for (let i = 0; i < 260; i++) { pt(w / 2, R() * 2.2, d * (R() - 0.5)); pt(w * (R() - 0.5), R() * 2.2, -d / 2); pt(w * (R() - 0.5), R() * 2.2, d / 2); pt(-w / 2, R() * h, d * (R() - 0.5)); }
      for (let i = 0; i < 400; i++) pt(w * (R() - 0.5), 0, d * (R() - 0.5));
      for (let i = 0; i < 400; i++) pt(-fundo - 4 * R(), R() * 2.2, 12 * (R() - 0.5));
      for (let i = 0; i < 400; i++) pt(-w / 2 - 0.4 - 5 * R(), chaoFora ? 0 : -2.8, 10 * (R() - 0.5));
    };
    for (const h of [0.6, 0.8, 0.95, 1.1, 1.3]) {
      const fora = varre((pt, R) => caixa(pt, R, {h}), sentado).filter(([x]) => x < -1.15);
      expect(fora.length, `guarda-corpo de ${h} m, piso de baixo à vista`).toBe(0);
    }
    for (const h of [0.95, 1.1, 1.3]) {
      const fora = varre((pt, R) => caixa(pt, R, {h, chaoFora: true}), sentado).filter(([x]) => x < -1.15);
      expect(fora.length, `guarda-corpo de ${h} m, sem ver desnível`).toBe(0);
    }
    // Só o alto do guarda-corpo é visto, como em guarda-corpo de vidro
    const vidro = varre((pt, R) => { caixa(pt, R, {h: 0.05}); for (let i = 0; i < 200; i++) pt(-1.1, 1.05 + R() * 0.05, 6 * (R() - 0.5)); }, sentado).filter(([x]) => x < -1.15);
    expect(vidro.length, 'guarda-corpo de vidro').toBe(0);
    // Mesa de jantar na varanda, encostada ou perto do guarda-corpo, sem ver nada embaixo
    for (const vao of [0.05, 0.3, 0.7]) {
      const mesa = varre((pt, R) => {
        caixa(pt, R, {h: 1.1, d: 5, chaoFora: true});
        for (let i = 0; i < 400; i++) pt(-1.1 + vao + (0.85 - vao) * R(), 0.74, -0.7 + 1.4 * R());
      }, sentado).filter(([x]) => x < -1.15);
      expect(mesa.length, `mesa a ${vao} m do guarda-corpo`).toBe(0);
    }
    // Sofá encostado em porta de vidro de 4 m, com outra sala atrás
    const sofa = varre((pt, R) => {
      for (let i = 0; i < 260; i++) { pt(-2.1, R() * 2.2, 5 * (R() - 0.5)); pt(2.1, R() * 2.2, 5 * (R() - 0.5)); pt(4.2 * (R() - 0.5), R() * 2.2, 2.5); pt(-1.2 + 2.4 * R(), R() * 0.85, -2.4 + 0.8 * R()); }
      for (const x of [-2.05, 2.05]) for (let i = 0; i < 60; i++) pt(x, R() * 2.2, -2.5);
      for (let i = 0; i < 700; i++) pt(-3 + 6 * R(), 0, -6 + 8.4 * R());
      for (let i = 0; i < 500; i++) pt(-6 + 12 * R(), R() * 2.2, -6 - 3 * R());
    }, sentado).filter(([, z]) => z < -2.5);
    expect(sofa.length, 'além do vidro').toBe(0);
  });
test('Terraço e quintal: a escala continua certa com o jardim lá embaixo ou a casa alta', async ({jogo}) => {
  test.setTimeout(150000);
  for (const [nome, sentado, alto] of [['em pé', false, 1.4], ['sentado', true, 1.14]]) {
    const p = await jogo({guardado: {'arena-carreira': LIBERADO}, preparado: true});
    await p.evaluate(monta, {chao: true});
    await p.evaluate(alto => {
      const R = Math.random, k = 1.4 / alto; // aqui o rastreio achou o chão de verdade
      let id = 0;
      base.length = 0;
      const pt = (x, y, z) => base.push({id: ++id, position: {x: x * k, y: y * k, z: z * k}});
      for (let i = 0; i < 900; i++) pt(-2.5 + 5 * R(), (R() - 0.5) * 0.04, -2.5 + 5 * R());
      for (let i = 0; i < 700; i++) pt(-6 + 12 * R(), -2.8 + (R() - 0.5) * 0.06, -3 - 6 * R());
      for (let i = 0; i < 500; i++) pt(-6 + 12 * R(), R() * 5, 2.6); // fachada de 5 m
      for (let i = 0; i < 300; i++) pt(-6 + 12 * R(), -2.8 + R() * 6, -9.2);
    }, alto);
    await p.locator('#ar').click();
    await p.locator('#calok').waitFor();
    await p.waitForFunction(() => !arena.falta(), null, {timeout: 60000});
    if (sentado) await p.evaluate(m => (xrFalso.metro = m), alto / 1.4);
    const r = await p.evaluate(() => {
      const A = arena;
      let i = 0;
      for (; A.cal === 'ler' && i < 600; i++) { quadro((i / 240) * 6.283); A.sozinho(1 / 30); }
      const cedo = A.regua.k;
      for (i = 0; i < 600; i++) { A.P.hp = 100; quadro((i / 240) * 6.283); A.step(1 / 30); }
      return {cedo, k: A.regua.k, olho: A.cam.position.y, fora: A.campo.places().filter(([, z]) => z < -2.7).length};
    });
    console.log('terraço', nome, JSON.stringify(r));
    expect(r.olho, nome).toBeGreaterThan(alto - 0.12);
    expect(r.olho, nome).toBeLessThan(alto + 0.12);
    expect(r.k * (1.4 / alto), nome + ', escala final, 1 é a certa').toBeGreaterThan(0.88);
    expect(r.k * (1.4 / alto)).toBeLessThan(1.12);
    expect(r.fora, 'inimigo não passa da beira').toBe(0);
  }
});
test('Proteja o ponto, sentado à mesa: a antena fica fora do tampo, e quem não atira perde', async ({jogo}) => {
  const p = await entra(jogo, {chao: true, sensor: 1});
  const r = await p.evaluate(() => {
    const A = arena, P = A.P, c = A.car, o = {dentro: 0, postas: 0}; c.sel = 4; c.S.nivel = 0; let i = 0;
    for (; A.cal === 'ler' && i < 600; i++) { quadro(Math.sin(i / 40) * 1.2); A.sozinho(1 / 30); }
    const noTampo = () => { const q = A.ponto.p; return Math.abs(q.x) < 0.95 && q.z < -0.25 && q.z > -1.75; };
    for (const y of [-0.8, -0.4, 0, 0.4, 0.8]) { for (i = 0; i < 60; i++) quadro(y * Math.min(1, i / 20)); if (A.poePonto()) { o.postas++; if (noTampo() || A.campo.ocupado(A.ponto.p.x, A.ponto.p.z)) o.dentro++; } }
    c.start();
    for (i = 0; i < 30 * 130 && !c.fim; i++) { P.hp = 100; P.deaths = 0; quadro(Math.sin(i / 60) * 0.7); A.step(1 / 30); if (A.ponto.on && noTampo()) o.dentro++; }
    o.fim = c.fim; o.ok = c.S.partidas.at(-1).ok; o.hp = Math.round(A.ponto.hp); return o;
  });
  console.log('antena e mesa', JSON.stringify(r)); expect(r.postas).toBeGreaterThan(3); expect(r.dentro).toBe(0); expect(r.fim).toBe(true); expect(r.ok).toBe(false);
});
