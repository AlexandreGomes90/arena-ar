// Jogador sentado à mesa, com gente em volta. O rastreio vê primeiro o tampo e acha que ele é o chão: tudo parece 3,5 vezes maior
import {test, expect, LIBERADO} from './apoio.js';

// Medidas de verdade, com o chão em y=0 e o jogador na origem, celular a 1,14 m. O tampo fica a 0,74 m, na frente dele
const monta = ({chao, gente}) => {
  window.arenaStop = 1;
  window.semear(5);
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
async function entra(jogo, op, sentado) {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO, ...(sentado ? {'arena-sentado': 1} : null)}, parado: false});
  await p.evaluate(monta, op);
  await p.locator('#ar').click();
  await p.locator('#calok').waitFor();
  await p.waitForFunction(() => !arena.falta(), null, {timeout: 60000});
  return p;
}
const joga = () => {
  const A = arena, o = {};
  A.car.sel = 0;
  A.car.S.nivel = 0;
  let i = 0;
  for (; A.cal === 'ler' && i < 600; i++) {
    quadro(Math.sin(i / 40) * 1.2);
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
for (const [nome, op, sentado] of [
  ['chão visto em volta da mesa', {chao: true}, false],
  ['com gente sentada do outro lado', {chao: true, gente: true}, false],
  ['chão nunca visto, com a opção Sentado', {chao: false, gente: true}, true],
])
  test(`Sentado à mesa, ${nome}: inimigos atrás da mesa, do tamanho certo`, async ({jogo}) => {
    test.setTimeout(120000);
    const p = await entra(jogo, op, sentado), r = await p.evaluate(joga);
    console.log('mesa', nome, JSON.stringify(r));
    expect(r.k, 'escala, 1 é a certa').toBeGreaterThan(0.85);
    expect(r.k).toBeLessThan(1.15);
    expect(r.olho).toBeGreaterThan(1);
    expect(r.olho).toBeLessThan(1.3);
    expect(r.mesa, 'altura do tampo lida').toBeGreaterThan(0.55);
    expect(r.mesa).toBeLessThan(1.3);
    expect(r.visto).toBeGreaterThan(600);
    expect(r.dentro / r.visto, 'em cima da mesa').toBeLessThan(0.02);
    expect(r.atras / r.visto, 'do outro lado da mesa').toBeGreaterThan(0.3);
  });

test('A mesa e a pessoa da frente cobrem o corpo do inimigo que está atrás', async ({jogo}) => {
  test.setTimeout(120000);
  const p = await entra(jogo, {chao: true}, false);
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
