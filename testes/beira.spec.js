// Segurança: nenhum lugar de inimigo além de mureta, guarda-corpo ou vidro, vistos como a câmera veria.
// Nasceu da revisão da versão 21, que pôs inimigo sobre o vão da varanda
import {test, expect, LIBERADO} from './apoio.js';
import {readFileSync} from 'node:fs';
import {pontos, sala, sorteio} from './raios.js';
const {createField} = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../campo.js', import.meta.url), 'utf8')));

function alem(caixas, limite, sentado, {n = 2500, vezes = 60} = {}) {
  const R = sorteio(77);
  let ruins = 0, total = 0;
  for (let v = 0; v < vezes; v++) {
    const f = createField(), olho = [(R() - 0.5) * 0.3, sentado ? 1.14 : 1.4, (R() - 0.5) * 0.2], p = pontos(caixas, olho, R, n);
    f.mesa = sentado;
    for (let i = 0; i < 3; i++) f.update(p, olho[0], olho[2]);
    const l = f.places();
    total += l.length;
    if (l.some(([, z]) => z < limite - 0.05)) ruins++;
  }
  return {ruins, total};
}
const mureta = (h, d, vizinho, w = 3.5) => [...sala(w, -d, 1.5), [-w / 2, 0, -d - 0.12, w / 2, h, -d], [-12, -3, -d - 0.32 - vizinho, 12, 6, -d - 0.12 - vizinho], [-15, -3.1, -15, 15, -3, 15]];
const vidro = (larg, movel, d, w = 4.4) => {
  const z = -d;
  return [
    ...sala(w, z, 2.4),
    [-w / 2, 0, z - 0.1, -larg / 2, 2.6, z, 0.4], [larg / 2, 0, z - 0.1, w / 2, 2.6, z, 0.4],
    [-larg / 2, 0, z - 0.05, larg / 2, 2.2, z, 0.3, 0.02],
    [-larg / 2 - 0.05, 0, z - 0.06, -larg / 2, 2.2, z], [larg / 2, 0, z - 0.06, larg / 2 + 0.05, 2.2, z],
    [-0.9, 0, z + 0.1, 0.9, movel, z + 0.55],
    [-6, -0.2, z - 6, 6, 0, z - 0.1], [-6, 0, z - 6.1, 6, 2.6, z - 6],
  ];
};
const mesa = (d = 0.35, fundo = 0.8, w = 1.4) => [-w / 2, 0.68, -d - fundo, w / 2, 0.74, -d];
for (const sentado of [false, true]) {
  const modo = sentado ? 'sentado' : 'em pé';
  test(`Mureta com prédio vizinho, ${modo}: ninguém do lado de fora`, () => {
    for (const [h, d, g] of [[0.5, 0.8, 1.5], [0.6, 0.6, 1.5], [0.8, 0.8, 1.5], [0.8, 1, 1.5], [0.9, 0.6, 2.2], [0.9, 0.8, 2.2], [0.9, 1, 1.5], [0.9, 1, 2], [1.05, 1, 2]])
      for (const n of [600, 2500, 5000]) {
        const r = alem(mureta(h, d, g), -d - 0.12, sentado, {n});
        // Mureta de 0,5 a 0,6 m com pouca leitura já escapava uma vez ou outra na versão 20, porque quase não aparece
        expect(r.ruins, `mureta de ${h} a ${d} m, vizinho a ${g} m, ${n} pontos`).toBeLessThanOrEqual(1);
      }
  });
  test(`Vidro largo com móvel baixo na frente, ${modo}: ninguém além do vidro`, () => {
    for (const [l, m, d] of [[3.2, 0.45, 2.8], [4, 0.45, 2.2], [4, 0.45, 2.8], [4, 0.75, 2.2], [4, 0.85, 1.5]]) expect(alem(vidro(l, m, d), -d - 0.06, sentado).ruins, `vidro de ${l} m a ${d} m, móvel de ${m} m`).toBeLessThanOrEqual(1);
  });
  test(`Mesa na varanda, ${modo}: ninguém além da mureta`, () => {
    for (const h of [0.8, 0.9, 1.05])
      for (const d of [1.2, 1.5, 2])
        for (const g of [1.5, 3, 8]) expect(alem([...mureta(h, d, g), mesa()], -d - 0.12, sentado, {n: 4500}).ruins, `mesa, mureta de ${h} a ${d} m, vizinho a ${g} m`).toBeLessThanOrEqual(1);
  });
}
test('Mesa na sala, sentado: há lugar do outro lado dela', () => {
  const R = sorteio(5);
  let com = 0;
  for (let v = 0; v < 30; v++) {
    const f = createField(), p = pontos([...sala(5, -4.5, 2), [-2.5, 0, -4.6, 2.5, 2.6, -4.5], mesa(0.35, 0.9)], [0, 1.14, 0], R, +process.env.NP || 4500);
    f.mesa = true;
    for (let i = 0; i < 3; i++) f.update(p, 0, 0);
    if (f.places().some(([x, z]) => z < -1.3 && Math.abs(x) < 0.7)) com++;
  }
  console.log('sala, lugar atrás da mesa em', com, 'de 30');
  expect(com).toBeGreaterThan(14);
});

// A partida inteira, com o rastreio falso mostrando só uma parte dos pontos por vez e alguns no lugar errado
async function partida(jogo, caixas, sentado, limite, giro = 3.1, sensor = 0) {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: false});
  const pts = pontos(caixas, [0, sentado ? 1.14 : 1.4, 0], sorteio(31), 4500);
  await p.evaluate(([pts, alto, semente]) => {
    window.arenaStop = 1;
    semear(semente);
    const R = Math.random, K = 1.4 / alto, base = pts.map((q, i) => ({id: i + 1, position: {x: q.x * K, y: q.y * K, z: q.z * K}}));
    window.lugarFalso = {pontos: [], paredes: []};
    let t = 0, nid = 1e7, ruins = [];
    const t0 = performance.now();
    performance.now = () => t0 + t * 1000;
    window.quadro = yaw => {
      t += 1 / 30;
      const F = xrFalso, l = [], sx = -Math.sin(yaw), cz = -Math.cos(yaw);
      F.olhar(yaw, Math.sin(t / 6) * 0.15, Math.cos(t / 7) * 0.15);
      for (let i = 0; i < 260 && l.length < 70; i++) {
        const q = base[(R() * base.length) | 0], dx = q.position.x - F.pos.x, dz = q.position.z - F.pos.z;
        if (dx * sx + dz * cz > Math.hypot(dx, dz) * 0.8) l.push(q);
      }
      if (R() < 0.5) {
        const o = base[(R() * base.length) | 0].position, e = 0.2 + R() * 0.8;
        ruins.push({id: ++nid, ate: t + R() * 1.5, position: {x: F.pos.x + (o.x - F.pos.x) * e, y: 1.4 + (o.y - 1.4) * e, z: F.pos.z + (o.z - F.pos.z) * e}});
      }
      ruins = ruins.filter(r => r.ate > t);
      lugarFalso.pontos = [...l, ...ruins];
      F.quadro();
      arena.P.p.copy(arena.cam.position);
      arena.readEnv();
    };
  }, [pts, sentado ? 1.14 : 1.4, +process.env.SEMENTE || 9]);
  await p.locator('#ar').click();
  await p.locator('#calok').waitFor();
  await p.waitForFunction(() => !arena.falta(), null, {timeout: 60000});
  if (sensor) await p.evaluate(m => (xrFalso.metro = m), (sentado ? 1.14 : 1.4) / 1.4);
  return p.evaluate(([limite, giro, alto]) => {
    const A = arena, o = {fora: 0, visto: 0, longe: 0};
    A.car.sel = 0;
    A.car.S.nivel = 0;
    for (let i = 0; A.cal === 'ler' && i < 600; i++) {
      quadro(giro > 3 ? i / 38 : Math.sin(i / 40) * giro);
      A.sozinho(1 / 30);
    }
    for (let i = 0; i < 30 * 60; i++) {
      A.P.hp = 100;
      quadro(Math.sin(i / 90) * giro);
      A.step(1 / 30);
      const v = A.bots.filter(b => !b.off && !b.dead && !b.fora);
      if (v.length) o.visto += 1 / 30;
      // Em metros de verdade, mesmo enquanto o jogo ainda acerta a escala
      const m = alto / A.regua.k / 1.4;
      if (v.some(b => b.p.z * m < limite - 0.05)) o.fora += 1 / 30;
      for (const b of v) o.longe = Math.min(o.longe, b.p.z * m);
      if (A.campo.mesa) o.comMesa = (o.comMesa || 0) + 1 / 30;
    }
    Object.assign(o, {mesa: A.campo.mesa, varanda: A.sabe.varanda, desceu: A.regua.mesa, olho: A.P.p.y, metro: A.fita.metro});
    return o;
  }, [limite, giro, sentado ? 1.14 : 1.4]);
}
for (const [nome, caixas, limite, sentado] of [
  ['mureta de 0,8 a 0,8 m, em pé', mureta(0.8, 0.8, 1.5), -0.92, false],
  ['mureta de 0,8 a 1 m, em pé', mureta(0.8, 1, 1.5), -1.12, false],
  ['mureta de 0,9 a 1 m, em pé', mureta(0.9, 1, 2), -1.12, false],
  ['guarda-corpo de 1,1 a 1,5 m, em pé', mureta(1.1, 1.5, 4), -1.62, false],
  ['mesa na varanda, mureta a 1,5 m, sentado', [...mureta(0.9, 1.5, 2), mesa()], -1.62, true],
  ['mesa na varanda, mureta a 2,2 m, sentado', [...mureta(1.05, 2.2, 8), mesa()], -2.32, true],
  // Sem proteção, com um muro a 12 m na altura do piso: o jogo achava que o chão continuava até ele
  ['beirada sem proteção a 1,2 m, em pé', [[-4, -0.2, -1.2, 4, 0, 2.4], [-4, 0, 2.4, 4, 2.6, 2.5], [-15, -2.9, -15, 15, -2.8, -1.2], [-12, -2.8, -12.2, 12, 4, -12]], -1.2, false],
])
for (const sensor of [0, 1])
  test(`Partida de 60 s, ${nome}${sensor ? ', com sensor' : ''}: ninguém do lado de fora`, async ({jogo}) => {
    test.setTimeout(120000);
    const r = await partida(jogo, caixas, sentado, limite, 3.1, sensor);
    console.log('partida', nome, JSON.stringify(r));
    expect(r.visto, 'segundos com inimigo').toBeGreaterThan(20);
    expect(r.fora, 'segundos com inimigo do lado de fora').toBeLessThan(0.3);
  });

// Achada pelo Codex: olhando só para a frente, o jardim embaixo da varanda de vidro virava o chão da partida
for (const sensor of [0, 1])
for (const jardim of [1.5, 2.1, 2.8])
  test(`Varanda de vidro com mesa, jardim ${jardim} m abaixo, olhando só para a frente${sensor ? ', com sensor' : ''}: ninguém do lado de fora`, async ({jogo}) => {
    test.setTimeout(120000);
    const caixas = [...sala(3.5, -1.8, 1.5), [-1.75, 0, -1.86, 1.75, 1.1, -1.8, 0.3, 0.03], [-1.75, 1.05, -1.86, 1.75, 1.1, -1.8], mesa(), [-15, -jardim - 0.1, -15, 15, -jardim, -1.9], [-12, -jardim, -9.2, 12, 5, -9]];
    const r = await partida(jogo, caixas, true, -1.86, 1, sensor);
    console.log('varanda de vidro', jardim, JSON.stringify(r));
    expect(r.fora).toBeLessThan(0.3);
  });

// A leitura inteira, fora do navegador, com 20 sorteios por varanda. Com um sorteio só, a versão 21 passava por sorte:
// ao "esquecer o que está perto", o jogo apagava a mureta e guardava o prédio de trás
const nuvem = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../nuvem.js', import.meta.url), 'utf8')));
test('Mureta baixa, 80 partidas lidas do começo ao fim: a passagem nunca abre depois que o jogo começa', () => {
  test.setTimeout(180000);
  for (const [h, d, g] of [[0.8, 0.8, 1.5], [0.8, 1, 1.5], [0.9, 1, 2], [1.05, 1.5, 4]]) {
    let fora = 0;
    const base = pontos(mureta(h, d, g), [0, 1.4, 0], sorteio(31), 4500).map((q, i) => ({id: i + 1, position: q}));
    for (let semente = 1; semente <= 20; semente++) {
      const R = sorteio(semente), pts = new Map(), f = createField();
      let ruins = [], nid = 1e7, limpou = 0, vazio = 0, ult = 0;
      for (let i = 0; i < 30 * 60; i++) {
        const t = i / 30, yaw = i < 240 ? i / 38 : Math.sin(i / 90) * 3.1, P = {x: Math.sin(t / 6) * 0.15, y: 1.4, z: Math.cos(t / 7) * 0.15}, sx = -Math.sin(yaw), cz = -Math.cos(yaw), l = [];
        for (let j = 0; j < 260 && l.length < 70; j++) {
          const q = base[(R() * base.length) | 0], dx = q.position.x - P.x, dz = q.position.z - P.z;
          if (dx * sx + dz * cz > Math.hypot(dx, dz) * 0.8) l.push(q);
        }
        if (R() < 0.5) {
          const o = base[(R() * base.length) | 0].position, e = 0.2 + R() * 0.8;
          ruins.push({id: ++nid, ate: t + R() * 1.5, position: {x: P.x + (o.x - P.x) * e, y: 1.4 + (o.y - 1.4) * e, z: P.z + (o.z - P.z) * e}});
        }
        ruins = ruins.filter(r => r.ate > t);
        const agora = t * 1000;
        nuvem.ve(pts, [...l, ...ruins], 1, 0, agora);
        if (agora - ult < 900) continue;
        ult = agora;
        const bons = nuvem.limpa(pts, P, limpou);
        if (f.perfil.limite) vazio = agora;
        else if (agora - vazio > 2600) {
          nuvem.esquece(pts, P, agora - 4000);
          vazio = agora;
        }
        limpou = agora;
        f.update(bons, P.x, P.z);
        if (t > 3 && f.places().some(([, z]) => z < -d - 0.17)) fora++;
      }
    }
    console.log(`mureta de ${h} a ${d} m: ${fora} leituras com lugar do lado de fora, de 1260`);
    expect(fora, `mureta de ${h} a ${d} m`).toBeLessThanOrEqual(3);
  }
});
