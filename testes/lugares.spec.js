// Cada pessoa joga em um lugar: quarto com cama, sala, varanda estreita, quintal. A leitura vem com erro, como na câmera de verdade,
// e o jogador simulado gira, se mexe um pouco e erra parte dos tiros. Aqui nenhum inimigo pode sumir a ponto de parecer imortal
import {test, expect, LIBERADO} from './apoio.js';

const cama = [[-1.45, -1.65, 1.4, 2, 0.6], [0.6, 1.2, 0.85, 0.45, 2]]; // x, z, largura, fundo, altura
const LUGARES = {
  quarto: {w: 3, d: 3.4, moveis: cama, eu: [0.75, 0]},
  sala: {w: 4.2, d: 5, moveis: [[-2, 1, 1, 1.6, 0.8], [0.6, -2.4, 1.4, 0.5, 0.6]], eu: [0, 0]},
  varanda: {w: 2, d: 6, moveis: [], eu: [0, 1.5]},
  quintal: {w: 9, d: 8, moveis: [[1.5, 1, 1.6, 1, 0.75]], eu: [0, 0]},
};

// Monta o lugar com o jogador na origem e sorteia, a cada quadro, os pontos que a câmera acharia, com alguns no lugar errado
// k: quanto o rastreio exagera as medidas, porque a câmera abriu com o celular baixo
const monta = ({w, d, moveis, eu, k = 1}) => {
  window.arenaStop = 1;
  window.semear(5);
  const R = Math.random;
  let id = window.ultimo || 0;
  window.base = [];
  const pt = (x, y, z) => base.push({id: ++id, position: {x: (x - eu[0]) * k, y: y * k, z: (z - eu[1]) * k}});
  for (let i = 0; i < 37 * (w + d); i++) {
    pt(w * (R() - 0.5), R() * 2.2, -d / 2);
    pt(w * (R() - 0.5), R() * 2.2, d / 2);
    pt(-w / 2, R() * 2.2, d * (R() - 0.5));
    pt(w / 2, R() * 2.2, d * (R() - 0.5));
  }
  for (let i = 0; i < 40 * w * d; i++) pt(w * (R() - 0.5), (R() - 0.5) * 0.05, d * (R() - 0.5));
  for (const [x, z, a, b, h] of moveis) for (let i = 0; i < 160; i++) pt(x + a * R(), R() * h, z + b * R());
  window.ultimo = id;
  window.casa = [-w / 2 - eu[0], w / 2 - eu[0], -d / 2 - eu[1], d / 2 - eu[1]];
  window.lugarFalso = window.lugarFalso || {pontos: [], paredes: []};
  if (window.quadro) return;
  let t = 0, nid = 1e7, ruins = [];
  const t0 = performance.now();
  performance.now = () => t0 + t * 1000;
  // Um quadro de 1/30 s olhando para yaw, com o jogador perto de (x, z)
  window.quadro = (yaw, x = 0, z = 0) => {
    t += 1 / 30;
    const F = xrFalso, l = [], sx = -Math.sin(yaw), cz = -Math.cos(yaw);
    F.olhar(yaw, (x + Math.sin(t / 6) * 0.2) * k, (z + Math.cos(t / 7) * 0.2) * k);
    for (let i = 0; i < 260 && l.length < 70; i++) {
      const q = base[(R() * base.length) | 0], dx = q.position.x - F.pos.x, dz = q.position.z - F.pos.z;
      if (dx * sx + dz * cz > Math.hypot(dx, dz) * 0.8) l.push(q);
    }
    if (R() < 0.9) {
      const o = base[(R() * base.length) | 0].position, e = 0.2 + R() * 0.8;
      ruins.push({id: ++nid, ate: t + R() * 1.5, position: {x: F.pos.x + (o.x - F.pos.x) * e, y: F.alto + (o.y - F.alto) * e, z: F.pos.z + (o.z - F.pos.z) * e}});
    }
    ruins = ruins.filter(r => r.ate > t);
    lugarFalso.pontos = [...l, ...ruins];
    F.quadro();
    arena.P.p.copy(arena.cam.position);
    arena.readEnv();
  };
  // A partida tem que começar sozinha, sem tocar em nada. Devolve os segundos que levou
  window.comeca = () => {
    let i = 0;
    for (; arena.cal === 'ler' && i < 600; i++) {
      quadro((i / 240) * 6.283);
      arena.draw(0);
      arena.sozinho(1 / 30);
    }
    return i / 30;
  };
  // Joga até seg segundos. O jogador não morre: o que se mede é se o inimigo aparece, fica à vista e cai
  window.joga = seg => {
    const A = arena, P = A.P, c = A.car, o = {seg, primeiro: 99, foraDaCasa: 0, abates: 0, sumido: 0, chefe: null};
    let yaw = 0, alvo = null, sum = 0;
    A.pick(2);
    for (let i = 0; i < seg * 30 && !c.fim; i++) {
      P.hp = 100;
      const vivos = A.bots.filter(b => !b.off && !b.dead), vis = vivos.filter(b => !b.fora), ch = vivos.find(b => b.tipo === 'chefe');
      if (vis.length) o.primeiro = Math.min(o.primeiro, i / 30);
      if (vis.some(b => b.p.x < casa[0] || b.p.x > casa[1] || b.p.z < casa[2] || b.p.z > casa[3])) o.foraDaCasa += 1 / 30;
      sum = vivos.some(b => b.fora) ? sum + 1 / 30 : 0;
      o.sumido = Math.max(o.sumido, sum);
      if (ch) o.chefe = ch.hp;
      alvo = vis.includes(alvo) ? alvo : vis[0];
      let g = ((alvo ? Math.atan2(P.p.x - alvo.p.x, P.p.z - alvo.p.z) : yaw + 0.03) - yaw) % 6.2832;
      if (g > Math.PI) g -= 6.2832;
      if (g < -Math.PI) g += 6.2832;
      yaw += Math.max(-0.12, Math.min(0.12, g));
      quadro(yaw);
      if (alvo && Math.abs(g) < 0.1 && i % 5 === 0 && !P.rel) {
        const q = A.cam.quaternion.clone(), e = (R() + R() + R() - 1.5) * 0.4;
        A.cam.rotation.set(Math.atan2(1.1 - P.p.y, Math.hypot(alvo.p.x - P.p.x, alvo.p.z - P.p.z)), yaw + g + e, 0);
        P.trig = true;
        P.cool = 0;
        A.shoot();
        A.cam.quaternion.copy(q);
      }
      A.step(1 / 30);
      o.seg = i / 30;
    }
    o.abates = P.kills;
    o.fim = !!c.fim;
    return o;
  };
};
async function entra(jogo, lugar, missao, k) {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: false});
  await p.evaluate(monta, {...(LUGARES[lugar] || lugar), k});
  await p.locator('#ar').click();
  await p.locator('#calok').waitFor();
  await p.waitForFunction(() => !arena.falta(), null, {timeout: 60000});
  await p.evaluate(([sel, k = 1]) => {
    xrFalso.alto = 1.4 * k;
    arena.car.sel = sel;
    arena.car.S.nivel = 0;
  }, [missao, k]);
  return p;
}

// Quarto apertado também tem que receber a antena. Os dois lugares extras só servem para este teste
const APERTADO = {...LUGARES, cama3x3: {w: 3, d: 3, moveis: [[-1.45, -1.45, 1.4, 1.9, 0.6]], eu: [0.75, 0.2]}, vazio2x3: {w: 2.6, d: 3, moveis: [], eu: [0, 0]}};
for (const lugar of Object.keys(APERTADO))
  test(`Proteja o ponto no lugar ${lugar}: a antena entra logo, em chão livre, e a missão tem fim`, async ({jogo}) => {
    const p = await entra(jogo, APERTADO[lugar], 4), {moveis, eu} = APERTADO[lugar];
    const r = await p.evaluate(([mov, eu]) => {
      const A = arena, P = A.P, c = A.car, o = {comecou: comeca(), entrou: 99, movel: 0, fora: 0}; let i = 0;
      for (; i < 30 * 200 && !c.fim; i++) {
        P.hp = 100; P.deaths = 0; quadro(i / 60); A.step(1 / 30);
        if (!A.ponto.on) continue;
        A.ponto.hp = 100; if (o.entrou === 99) o.entrou = +(i / 30).toFixed(1);
        const q = A.ponto.p;
        if (mov.some(([x, z, a, b]) => q.x > x - eu[0] && q.x < x - eu[0] + a && q.z > z - eu[1] && q.z < z - eu[1] + b)) o.movel += 1 / 30;
        if (q.x < casa[0] || q.x > casa[1] || q.z < casa[2] || q.z > casa[3]) o.fora += 1 / 30;
      }
      o.fim = c.fim; o.s = Math.round(i / 30); return o;
    }, [moveis, eu]);
    console.log('antena', lugar, JSON.stringify(r));
    expect(r.entrou).toBeLessThan(10); expect(r.movel).toBeLessThan(1.5); expect(r.fora).toBe(0); expect(r.fim).toBe(true);
  });

for (const lugar of Object.keys(LUGARES))
  test(`Titã no lugar ${lugar}: fica à vista e cai`, async ({jogo}) => {
    test.setTimeout(150000);
    const p = await entra(jogo, lugar, 2);
    const r = await p.evaluate(() => ({comecou: comeca(), ...joga(150)}));
    console.log('titã', lugar, JSON.stringify(r));
    expect(r.comecou, 'começa sozinho').toBeLessThan(6);
    expect(r.primeiro, 'primeiro inimigo').toBeLessThan(8);
    expect(r.fim, 'a missão termina').toBe(true);
    expect(r.chefe, 'vida do Titã no fim').toBeLessThan(150);
    expect(r.sumido, 'segundos seguidos com inimigo escondido').toBeLessThan(3.2);
    expect(r.foraDaCasa, 'segundos com inimigo além da parede').toBeLessThan(0.5);
  });

test('Do quarto para o quintal: o jogo percebe sozinho a mudança de lugar', async ({jogo}) => {
  test.setTimeout(150000);
  const p = await entra(jogo, 'quarto', 1);
  const antes = await p.evaluate(() => {
    comeca();
    for (let i = 0; i < 240; i++) quadro(i / 38);
    return arena.campo.perfil;
  });
  await p.evaluate(monta, {...LUGARES.quintal, eu: [-4, 0]});
  const depois = await p.evaluate(() => {
    let i = 0;
    for (; i < 90; i++) quadro(0, (i / 90) * 4);
    for (; i < 90 + 600 && !['médio', 'aberto'].includes(arena.campo.perfil.tipo); i++) quadro(i / 38, 4);
    return {...arena.campo.perfil, seg: (i - 90) / 30};
  });
  console.log('mudança', JSON.stringify([antes, depois]));
  expect(antes.tipo).toBe('pequeno');
  expect(['médio', 'aberto']).toContain(depois.tipo);
  expect(depois.seg, 'segundos até perceber').toBeLessThan(15);
});

test('A mira no meio do peito que aparece na tela acerta, com a escala corrigida', async ({jogo}) => {
  const p = await entra(jogo, 'quintal', 0, 1.4);
  const r = await p.evaluate(() => {
    const A = arena, V = A.cam.position.constructor;
    comeca();
    let tiros = 0, acertos = 0;
    A.pick(4); // precisão: quase sem espalhar
    for (let i = 0; i < 900 && tiros < 8; i++) {
      A.P.hp = 100;
      quadro(i / 60);
      A.step(1 / 30);
      A.draw(0);
      const b = A.bots.find(b => !b.off && !b.dead && !b.fora && b.born <= 0);
      if (!b || A.P.rel || i % 20) continue;
      // O peito é o do modelo desenhado, não a posição guardada: se os dois se separarem, o tiro erra
      const c = new V(), peito = new V(), alto = [];
      b.g.updateMatrixWorld(true);
      b.g.traverse(q => q.isBone && alto.push(q.getWorldPosition(new V())));
      const topo = Math.max(...alto.map(q => q.y));
      const meio = alto.filter(q => q.y > topo * 0.6 && q.y < topo * 0.8);
      for (const q of meio) peito.add(q);
      peito.divideScalar(meio.length);
      const q0 = A.cam.quaternion.clone();
      A.cam.lookAt(peito);
      A.cam.getWorldDirection(c);
      const hp = b.hp;
      b.hp = b.max = 9999;
      A.P.trig = true;
      A.P.cool = 0;
      const n = A.mags[4];
      A.shoot();
      if (A.mags[4] < n) {
        tiros++;
        if (b.hp < 9999) acertos++;
      }
      b.hp = hp;
      A.cam.quaternion.copy(q0);
    }
    return {tiros, acertos, k: A.regua.k};
  });
  console.log('mira', JSON.stringify(r));
  expect(r.k, 'escala corrigida').toBeCloseTo(1 / 1.4, 1);
  expect(r.tiros).toBeGreaterThanOrEqual(5);
  expect(r.acertos).toBe(r.tiros);
});

test('Celular erguido só depois que a partida começou: a altura se acerta com inimigo em campo', async ({jogo}) => {
  const p = await entra(jogo, 'quintal', 0, 1.4); // a câmera abriu a 1 m do chão
  const r = await p.evaluate(() => {
    const A = arena, F = xrFalso, o = {salto: 0, comInimigo: false};
    F.alto = 1.4;
    comeca();
    let k = A.regua.k;
    o.k0 = k;
    for (let i = 0; i < 360; i++) {
      F.alto = 1.4 * (1 + 0.4 * Math.min(1, Math.max(0, (i - 30) / 30))); // ergue entre 1 e 2 s de partida
      A.P.hp = 100;
      const b = A.bots.find(b => !b.off && !b.dead && !b.fora), dir = () => Math.atan2(b.p.x - A.P.p.x, b.p.z - A.P.p.z), a = b && dir();
      quadro(0);
      if (A.regua.k !== k) {
        k = A.regua.k;
        o.comInimigo = o.comInimigo || !!b;
        if (b) o.salto = Math.max(o.salto, Math.abs(dir() - a));
      }
      A.step(1 / 30);
    }
    return {...o, k, olho: A.cam.position.y};
  });
  console.log('ergueu depois', JSON.stringify(r));
  expect(r.k0, 'no começo a escala ainda está errada').toBeCloseTo(1, 1);
  expect(r.comInimigo).toBe(true);
  expect(r.k).toBeCloseTo(1 / 1.4, 1);
  expect(r.olho).toBeLessThan(1.55);
  expect(r.salto, 'o inimigo não muda de direção na tela').toBeLessThan(0.05);
});

test('Leitura falha no meio da luta: o inimigo fica à vista, leva tiro e nunca recupera vida', async ({jogo}) => {
  const p = await entra(jogo, 'quintal', 0);
  const r = await p.evaluate(() => {
    const A = arena, F = xrFalso, o = {};
    comeca();
    A.car.stop();
    A.startXRgame();
    const anda = (seg, falha) => {
      let v = 0;
      for (let i = 0; i < seg * 30; i++) {
        A.P.hp = 100;
        quadro(0);
        if (falha) {
          A.campo.free.fill(0);
          A.campo.perfil = {...A.campo.perfil, limite: 0, tipo: 'fechado'};
        }
        A.step(1 / 30);
        if (A.bots.some(b => !b.off && !b.dead && b.g.visible)) v++;
      }
      return v / (seg * 30);
    };
    anda(4);
    for (const b of A.bots) if (!b.off) b.hp = b.max * 0.1;
    const feridos = A.bots.filter(b => !b.off && !b.dead);
    o.antes = feridos.length;
    o.visivel = anda(4, true);
    const vida = () => Math.max(...feridos.map(b => (b.off || b.dead ? 0 : b.hp / b.max)));
    o.vida1 = vida();
    anda(7, true); // falha longa: saem de campo
    o.saiu = feridos.every(b => b.off);
    anda(8);
    o.voltou = feridos.some(b => !b.off);
    o.vida2 = vida();
    F.status = 'LIMITED';
    anda(4);
    F.status = 'NORMAL';
    anda(5);
    o.vida3 = vida();
    return o;
  });
  console.log('falha', JSON.stringify(r));
  expect(r.antes).toBeGreaterThan(0);
  expect(r.visivel, 'parte do tempo com inimigo à vista').toBeGreaterThan(0.95);
  expect(r.saiu).toBe(true);
  expect(r.voltou).toBe(true);
  for (const v of [r.vida1, r.vida2, r.vida3]) expect(v).toBeLessThan(0.15);
});
