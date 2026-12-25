// Capítulo 2: quando abre, munição contada, ponto a proteger, dupla de elite, estrelas e tiro na armadura
import {test, expect, LIBERADO} from './apoio.js';

const entra = async (jogo, sel, nivel = 0) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true});
  await p.locator('#go').click();
  await expect(p.locator('#hud')).toBeVisible({timeout: 60000});
  await p.evaluate(async ([sel, nivel]) => {
    const A = arena, c = A.car;
    c.S.nivel = nivel; c.sel = sel;
    await A.vai(c.local()); A.setMode('sala'); c.start(); A.pick(2);
    window.anda = (s, f) => { for (let i = 0; i < Math.round(s * 40); i++) { A.cam.parent.updateMatrixWorld(true); A.step(1 / 40); if (f && f()) return true; } return false; };
    window.vivos = () => A.ai.filter(b => !b.off && !b.dead);
    window.elite = () => vivos().filter(b => ['martelo', 'raio'].includes(b.tipo));
    window.mata = b => A.hurtBot(b, 1e4, 'tiro');
    window.mira = q => { const v = {x: q.x - A.P.p.x, y: q.y - A.P.p.y, z: q.z - A.P.p.z}; A.P.yaw = Math.atan2(-v.x, -v.z); A.P.pitch = Math.atan2(v.y, Math.hypot(v.x, v.z)); A.cam.position.copy(A.P.p); A.cam.rotation.set(A.P.pitch, A.P.yaw, 0); A.cam.updateMatrixWorld(); };
  }, [sel, nivel]);
  return p;
};

test('Quem já jogava não perde nada, e o capítulo 2 abre com o 1 concluído em qualquer nível', async ({jogo}) => {
  const abre = async est => {
    const p = await jogo({guardado: {'arena-carreira': JSON.stringify({xp: 900, est, nivel: 0, dias: [], partidas: []})}, parado: true});
    return p;
  };
  // Progresso da versão antiga, capítulo 1 pela metade: aba fechada e estrelas intactas
  let p = await abre({c1m1: [3, 0, 0], c1m2: [2, 0, 0]});
  await expect(p.locator('.mi')).toHaveCount(3);
  await expect(p.locator('[data-c="2"]')).toBeDisabled();
  expect(await p.evaluate(() => [arena.car.S.xp, arena.car.S.est])).toEqual([900, {c1m1: [3, 0, 0], c1m2: [2, 0, 0]}]);
  // Capítulo 1 concluído só no Soldado: abre mesmo com o Recruta selecionado
  p = await abre({c1m1: [0, 1, 0], c1m2: [0, 1, 0], c1m3: [0, 1, 0]});
  await expect(p.locator('[data-c="2"]')).toBeEnabled();
  // Concluído no Recruta: o Soldado continua aberto sem exigir o capítulo 2
  p = await abre({c1m1: [1, 0, 0], c1m2: [1, 0, 0], c1m3: [1, 0, 0]});
  await expect(p.locator('[data-n="1"]')).toBeEnabled();
  await expect(p.locator('[data-n="2"]')).toBeDisabled();
  await p.locator('[data-c="2"]').click();
  await expect(p.locator('.mi')).toHaveCount(3);
  await expect(p.locator('.mi').first()).toContainText('Munição contada');
  await expect(p.locator('.mi').first()).toHaveAttribute('aria-pressed', 'true');
  await expect(p.locator('.mi').nth(1)).toBeDisabled();
});
test('A tela de missões cabe no celular deitado, com os dois botões à vista', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true});
  for (const [width, height] of [[844, 390], [740, 360], [667, 375], [667, 331]]) {
    await p.setViewportSize({width, height});
    for (const cap of ['1', '2']) {
      await p.locator(`[data-c="${cap}"]`).click();
      for (const q of ['#ar', '#go', '[data-c="1"]']) {
        const b = await p.locator(q).boundingBox();
        expect(b.y, `${q} em ${width}x${height}`).toBeGreaterThanOrEqual(0);
        expect(b.y + b.height, `${q} em ${width}x${height}`).toBeLessThanOrEqual(height);
      }
      const ultima = await p.locator('.mi').last().boundingBox(), botao = await p.locator('#ar').boundingBox();
      expect(ultima.y + ultima.height, `última missão em ${width}x${height}`).toBeLessThanOrEqual(botao.y + 1);
      expect(await p.evaluate(() => document.getElementById('start').scrollWidth <= innerWidth)).toBe(true);
    }
  }
});
test('Munição contada: 60 balas de verdade, só o rifle, a caixa soma e cair não recarrega', async ({jogo}) => {
  const p = await entra(jogo, 3);
  const r = await p.evaluate(() => {
    const A = arena, P = A.P, o = {}, passo = A.car.step;
    A.car.step = () => {}; A.itens.prox = 1e9;
    o.comeco = [A.mags[2], A.paiol.n];
    A.pick(0); o.arma = A.cur;
    const total = () => A.mags[2] + A.paiol.n;
    mira({x: P.p.x, y: 9, z: P.p.z - 1});
    let tiros = 0;
    for (let i = 0; i < 4000 && total() > 0; i++) { const a = total(); P.trig = true; A.shoot(); tiros += a - total(); anda(1 / 40); }
    o.tiros = tiros; o.fim = [A.mags[2], A.paiol.n];
    P.trig = true; A.shoot(); A.reload(); anda(3); o.vazio = [A.mags[2], P.rel];
    // A caixa enche o pente na hora
    A.poe('municao'); const q = A.itens.item; mira({x: q.p.x, y: .8, z: q.p.z}); anda(1.2);
    o.caixa = total(); o.pente = A.mags[2];
    A.hurtMe(500); anda(3); o.caiu = [total(), P.hp];
    A.hud(0); o.tela = document.getElementById('ammo').textContent;
    A.car.step = passo; A.car.stop(); o.normal = [A.mags[2], A.paiol.n]; A.pick(0); o.livre = A.cur;
    return o;
  });
  console.log(JSON.stringify(r));
  expect(r.comeco).toEqual([25, 35]); expect(r.arma).toBe(2); expect(r.tiros).toBe(60); expect(r.fim).toEqual([0, 0]); expect(r.vazio).toEqual([0, 0]);
  expect(r.caixa).toBe(r.caiu[0]); expect(r.caixa).toBeGreaterThanOrEqual(15); expect(r.pente).toBeGreaterThan(0);
  expect(r.tela).toContain('+'); expect(r.normal).toEqual([25, null]); expect(r.livre).toBe(0);
});
test('Munição contada: a última caixa não vence enquanto não há bala', async ({jogo}) => {
  const p = await entra(jogo, 3);
  const r = await p.evaluate(() => { const A = arena, c = A.car, o = {}; const vivo = () => { A.P.hp = 100; A.P.deaths = 0; A.P.yaw += .1; };
    A.mags[2] = 0; A.paiol.n = 0; A.P.stock.ex = 0; A.itens.prox = 1e9; anda(3, vivo); o.veio = !!A.itens.item; A.P.yaw = Math.atan2(A.itens.item.p.x - A.P.p.x, A.itens.item.p.z - A.P.p.z);
    anda(30, () => { A.P.hp = 100; A.P.deaths = 0; A.cam.rotation.set(1.2, 0, 0); A.cam.updateMatrixWorld(); }); o.ficou = [!!A.itens.item, c.fim];
    A.mags[2] = 5; anda(14, () => { A.P.hp = 100; }); o.vence = !A.itens.item; return o; });
  expect(r).toEqual({veio: true, ficou: [true, false], vence: true});
});
test('Munição contada: levas de 2, 2, 3 e 3 com caixa na pausa, e sem balas a missão não fica presa', async ({jogo}) => {
  const p = await entra(jogo, 3);
  const r = await p.evaluate(() => {
    const A = arena, c = A.car, o = {levas: [], caixas: 0}; let n = 0, ant = 0, parado = 0;
    for (let i = 0; i < 40 * 200 && !c.fim; i++) {
      A.P.hp = 100; anda(1 / 40);
      if (A.itens.item) { o.caixas++; A.itens.item.t = 99; A.itens.item.mira = 0; }
      const v = vivos();
      if (v.length && ++parado > 80) { mata(v[0]); n++; parado = 60; }
      if (!v.length && ant) { o.levas.push(n); }
      ant = v.length;
    }
    o.fim = c.fim; o.k = A.P.kills;
    return o;
  });
  console.log(JSON.stringify(r)); expect(r.fim).toBe(true); expect(r.k).toBe(10); expect(r.caixas).toBeGreaterThanOrEqual(3);
  // Um inimigo que sai de campo por falha da câmera volta, em vez de travar a leva
  const s = await p.evaluate(() => {
    const A = arena, c = A.car; A.setMode('sala'); c.start(); const o = {};
    anda(15, () => { A.P.hp = 100; return vivos().length === 2; }); const b = vivos()[0]; b.off = true; b.dead = 1; o.saiu = vivos().length;
    anda(10, () => { A.P.hp = 100; return vivos().length === 2; }); o.voltou = vivos().length;
    // Sem balas nem granadas: última caixa e, gasta essa, fim
    A.mags[2] = 0; A.paiol.n = 0; A.P.stock.ex = 0; A.itens.prox = 1e9; if (A.itens.item) { A.itens.item.t = 99; A.itens.item.mira = 0; }
    o.caixa = anda(4, () => { A.P.hp = 100; return !!A.itens.item; }) && A.itens.item.k;
    A.itens.item.mira = 1.2; anda(1 / 40); o.pegou = A.mags[2] > 0; A.mags[2] = 0; A.paiol.n = 0; A.P.stock.ex = 0; A.itens.prox = 1e9;
    o.acabou = anda(25, () => { A.P.hp = 100; return c.fim; }); o.ok = c.S.partidas.at(-1).ok; return o;
  });
  console.log(JSON.stringify(s)); expect(s).toEqual({saiu: 1, voltou: 2, caixa: 'municao', pegou: true, acabou: true, ok: false});
});
test('Proteja o ponto: fica a até 2 m, em chão livre, apanha de quem mira nele, e atirar no inimigo o distrai', async ({jogo}) => {
  const p = await entra(jogo, 4);
  const r = await p.evaluate(() => {
    const A = arena, P = A.P, c = A.car, o = {lugares: []};
    for (const l of [0, 1, 2, 3, 4, 5]) { A.setMode('sala'); P.yaw = l; c.start(); anda(.1); const q = A.ponto.p; o.lugares.push([A.ponto.on, +Math.hypot(q.x - P.p.x, q.z - P.p.z).toFixed(2), A.B.some(b => b[1] < 1.2 && q.x > b[0] && q.x < b[3] && q.z > b[2] && q.z < b[5])]); }
    A.setMode('sala'); c.start();
    anda(40, () => { P.hp = 100; A.itens.prox = 99; return A.ponto.hp < 100; }); o.apanhou = A.ponto.hp < 100;
    
    // Só um inimigo em campo, sempre à vista: 20 s em paz e 20 s depois de levar tiro
    const passo = c.step, dano = raiva => { A.setMode('sala'); c.start(); anda(.1); c.step = () => {}; A.itens.prox = 1e9; const b = A.wake(A.ai.find(b => b.tipo === 'assalto')); b.noPonto = true; b.hp = b.max = 1e5; let d = 0; anda(20, () => { P.hp = 100; P.last = 1e9; if (raiva) b.bravo = 1e9; d += 100 - A.ponto.hp; A.ponto.hp = 100; }); c.step = passo; return Math.round(d); };
    o.calmo = dano(false); o.raiva = dano(true);
    A.setMode('sala'); c.start(); anda(12, () => { P.hp = 100; return vivos().length > 0; }); const b = vivos()[0]; A.hurtBot(b, 5, 'tiro'); const antes = b.bravo; anda(.1); o.bravo = b.bravo > antes;
    // Ninguém fica em cima dele
    let perto = 9; anda(20, () => { P.hp = 100; A.ponto.hp = 100; for (const b of vivos()) perto = Math.min(perto, Math.hypot(b.p.x - A.ponto.p.x, b.p.z - A.ponto.p.z)); }); o.perto = perto;
    A.ponto.hp = 1; A.ferePonto(5); anda(.1); o.perdeu = [c.fim, c.S.partidas.at(-1).ok];
    A.setMode('sala'); c.start(); anda(125, () => { P.hp = 100; P.deaths = 0; A.ponto.hp = Math.max(60, A.ponto.hp); return c.fim; }); o.venceu = [c.S.partidas.at(-1).ok, c.S.partidas.at(-1).s];
    c.stop(); o.sumiu = [A.ponto.on, A.ponto.g]; return o;
  });
  console.log(JSON.stringify(r));
  for (const [on, d, dentro] of r.lugares) { expect(on).toBe(true); expect(d).toBeLessThanOrEqual(2.01); expect(d).toBeGreaterThan(1.1); expect(dentro).toBe(false); }
  expect(r.apanhou).toBe(true); expect(r.bravo).toBe(true); expect(r.calmo).toBeGreaterThan(15); expect(r.raiva).toBe(0); expect(r.perto).toBeGreaterThan(0.3); expect(r.perdeu).toEqual([true, false]); expect(r.venceu[0]).toBe(true); expect(r.venceu[1]).toBe(120); expect(r.sumiu).toEqual([false, null]);
});
test('Dupla de elite: um ataca e o outro se protege, trocam, quem se protege leva dano normal, e no fim o corpo volta ao comum', async ({jogo}) => {
  const p = await entra(jogo, 5);
  const r = await p.evaluate(() => {
    const A = arena, P = A.P, c = A.car, o = {atacou: {}, juntos: 0, ambos: 0};
    anda(15, () => { P.hp = 100; return vivos().length === 2; });
    o.tipos = vivos().map(b => b.tipo).sort();
    o.peca = vivos().every(b => { let v = 0; b.g.traverse(q => (v += q.name === 'peca' && q.visible)); return v === 2; });
    elite().forEach(b => { const f = b.g.fire; b.g.fire = () => { if (b.guarda) o.atirou = 1; else o.tiros = (o.tiros || 0) + 1; f(); }; });
    anda(40, () => { P.hp = 100; P.deaths = 0; const a = elite().filter(b => !b.guarda); if (elite().length === 2) { o.ambos++; if (a.length !== 1) o.juntos++; else o.atacou[a[0].tipo] = (o.atacou[a[0].tipo] || 0) + 1;  } });
    const g = elite().find(b => b.guarda), h = g.hp; A.hurtBot(g, 20, 'tiro'); o.dano = h - g.hp;
    mata(g); anda(3); const s = elite()[0]; o.so = [s.guarda, s.furia]; mata(s); anda(1.7); o.fim = c.fim; o.ok = c.S.partidas.at(-1);
    A.setMode('sala'); o.volta = A.ai.map(b => b.tipo).sort(); o.nua = A.ai.filter(b => ['assalto', 'invasor'].includes(b.tipo)).every(b => { let v = 0; b.g.traverse(q => (v += q.name === 'peca' && q.visible)); return v === 0; });
    // Só cabe um: revezam em campo, cada um com a vida que tinha
    A.liga.teto = 1; c.start(); o.max = 0; const vistos = new Set(); let vida = null;
    anda(40, () => { P.hp = 100; P.deaths = 0; const v = vivos(); o.max = Math.max(o.max, v.length); v.forEach(b => { vistos.add(b.tipo); if (b.tipo === 'martelo') { if (vida === null) { b.hp = b.max * .6; vida = 1; } o.martelo = +(b.hp / b.max).toFixed(2); } }); });
    o.vistos = [...vistos].sort(); A.liga.teto = null; c.stop(); return o;
  });
  console.log(JSON.stringify(r));
  expect(r.tipos).toEqual(['martelo', 'raio']); expect(r.peca).toBe(true); expect(r.juntos).toBeLessThan(8); expect(r.atirou).toBeUndefined(); expect(r.tiros).toBeGreaterThan(20);
  expect(r.atacou.martelo).toBeGreaterThan(200); expect(r.atacou.raio).toBeGreaterThan(200); expect(r.dano).toBe(20);
  expect(r.so).toEqual([false, true]); expect(r.fim).toBe(true); expect(r.ok).toMatchObject({m: 'c2m3', ok: true});
  expect(r.volta).toEqual(['assalto', 'atirador', 'chefe', 'granadeiro', 'invasor']); expect(r.nua).toBe(true);
  expect(r.max).toBe(1); expect(r.vistos).toEqual(['martelo', 'raio']); expect(r.martelo).toBe(0.6);
});
test('Dupla de elite: um deles ferido, os dois recuam uma vez, vem uma leva comum, e voltam com a vida que tinham', async ({jogo}) => {
  const p = await entra(jogo, 5);
  const r = await p.evaluate(() => {
    const A = arena, P = A.P, c = A.car, o = {comuns: 0}; const vivo = () => { P.hp = 100; P.deaths = 0; P.last = 1e9; };
    anda(15, () => { vivo(); return elite().length === 2; }); elite()[0].hp *= .4; elite()[1].hp *= .5; anda(.2, vivo); o.sairam = elite().length;
    let k = P.kills; anda(60, () => { vivo(); for (const b of vivos()) if (!b.born || b.born <= 0) if (!elite().includes(b)) mata(b); return elite().length === 2; });
    o.comuns = P.kills - k; o.vida = elite().map(b => +(b.hp / b.max).toFixed(2)).sort();
    elite().forEach(b => (b.hp = b.max * .2)); anda(3, vivo); o.ficaram = elite().length; return o;
  });
  console.log(JSON.stringify(r)); expect(r).toEqual({comuns: 4, sairam: 0, vida: [0.4, 0.5], ficaram: 2});
});
test('Estrelas próprias de cada missão, e a história antes e depois', async ({jogo}) => {
  const p = await entra(jogo, 3);
  const vence = (sel, f) => p.evaluate(async ([sel, f]) => {
    const A = arena, c = A.car; c.sel = sel; c.S.est = {...c.S.est, c2m1: [0, 0, 0], c2m2: [0, 0, 0], c2m3: [0, 0, 0]}; A.setMode('sala'); c.start(); anda(3.1); const antes = document.getElementById('msg').textContent;
    await new Function('A', 'c', f)(A, c); const e = c.S.partidas.at(-1).e; await new Promise(r => setTimeout(r, 1700)); const t = document.getElementById('fim').innerText; return {antes, e, t};
  }, [sel, f]);
  const mata10 = 'for (let i = 0; i < 10; i++) c.kill({tipo: "assalto", n: "x"}, false);';
  let r = await vence(3, mata10); expect(r.antes).toContain('depósito'); expect(r.e).toBe(3); expect(r.t).toContain('sobraram 60'); expect(r.t).toContain('O depósito é nosso');
  r = await vence(3, 'A.paiol.n = 0; A.mags[2] = 9;' + mata10); expect(r.e).toBe(2);
  r = await vence(4, 'c.shot(10, 5); A.ponto.hp = 40; anda(120, () => { A.P.hp = 100; A.ponto.hp = 40; return c.fim; });'); expect(r.e).toBe(2); expect(r.t).toContain('ficou com 40%');
  const dupla = s => `anda(12, () => { A.P.hp = 100; return vivos().length === 2; }); mata(elite()[0]); anda(${s}, () => { A.P.hp = 100; }); mata(elite()[0]);`;
  r = await vence(5, dupla(5)); expect(r.e).toBe(3); r = await vence(5, dupla(24)); expect(r.e).toBe(2); expect(r.t).toContain('você levou 24');
});
test('Tiro na mochila, nas chaminés e no tubo vale como tronco, e não rouba tiro na cabeça', async ({jogo}) => {
  const p = await entra(jogo, 2, 0);
  const r = await p.evaluate(() => {
    const A = arena, P = A.P, V3 = P.p.constructor, o = {};
    A.car.step = () => {}; A.B.length = 0;
    for (const tipo of ['chefe', 'granadeiro']) {
      const b = A.wake(A.ai.find(b => b.tipo === tipo), [P.p.x, P.p.z - 4]);
      const poe = () => { b.p.set(P.p.x, 0, P.p.z - 4); b.g.position.copy(b.p); b.yaw = Math.PI; b.g.rotation.set(0, b.yaw, 0); b.v.set(0, 0, 0); b.born = 0; b.hp = b.max = 1e6; b.dead = 0; b.off = false; b.g.updateMatrixWorld(true); };
      poe();
      const q = {corpo: 0, placa: 0, ar: 0, cabeca: 0};
      const partes = b.g.corpo(), pega = (d, r0) => partes.some(([, de, ate, r]) => { // raio contra segmento, por amostragem
        for (let i = 0; i <= 10; i++) { const c = de.clone().lerp(ate, i / 10).sub(P.p), t = c.dot(d); if (c.addScaledVector(d, -t).length() < r + r0) return true; } return false; });
      for (let y = 0; y < 2.3; y += .06) for (let x = -.6; x <= .6; x += .06) {
        const d = new V3(b.p.x + x, y, b.p.z).sub(P.p).normalize(), placa = b.g.placa(P.p, d, 30) < 30, corpo = pega(d, 0);
        A.cam.position.copy(P.p); A.cam.lookAt(b.p.x + x, y, b.p.z); A.cam.updateMatrixWorld(); const s = A.ARM[4].s; A.pick(4); A.mags[4] = 5; P.cool = 0; P.rel = 0; P.trig = true; const h = b.hp; A.shoot(); const dano = h - b.hp;
        if (placa && !pega(d, .03)) { q.placa++; if (Math.abs(dano - 85 * 1.35) > .01) q.erro = (q.erro || 0) + 1; }
        else if (!placa && !pega(d, .03)) { q.ar++; if (dano) q.erroAr = (q.erroAr || 0) + 1; }
        if (Math.abs(dano - 85 * 4.5) < .01) q.cabeca++;
        poe();
      }
      o[tipo] = q; b.off = true; b.dead = 1; b.g.visible = false;
    }
    return o;
  });
  console.log(JSON.stringify(r));
  for (const t of ['chefe', 'granadeiro']) { expect(r[t].placa).toBeGreaterThan(12); expect(r[t].erro).toBeUndefined(); expect(r[t].erroAr).toBeUndefined(); expect(r[t].cabeca).toBeGreaterThan(8); expect(r[t].ar).toBeGreaterThan(100); }
});
// Com a câmera: cômodo quadrado de lado variável, com chão e paredes lidos. Quem joga gira para o inimigo e atira
const LADOS = {pequeno: 3.6, médio: 7.5, aberto: 13};
for (const [nome, lado] of Object.entries(LADOS)) test(`Com a câmera, lugar ${nome}: as três missões começam, têm fim, e o ponto fica no espaço livre`, async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true});
  await p.evaluate(L => {
    const m = L / 2, pontos = []; let id = 0; const pt = (x, y, z) => pontos.push({id: ++id, position: {x, y, z}});
    for (let t = -m; t <= m; t += .12) for (const y of [.2, .6, 1, 1.4, 1.8]) { pt(t, y, -m); pt(t, y, m); pt(-m, y, t); pt(m, y, t); }
    for (let x = -m + .2; x < m; x += .35) for (let z = -m + .2; z < m; z += .35) pt(x, 0, z);
    window.lugarFalso = {pontos, paredes: []};
  }, lado);
  await p.locator('#ar').click(); await expect(p.locator('#calok')).toBeVisible();
  for (const sel of [3, 4, 5]) {
    const r = await p.evaluate(([sel, m]) => {
      const A = arena, F = xrFalso, P = A.P, c = A.car, o = {fora: 0, max: 0, ponto: null, tipo: ''}; window.semear(sel * 7);
      c.stop(); c.sel = sel; c.S.nivel = 0; F.status = 'NORMAL';
      for (let i = 0; i < 24; i++) { F.olhar(i / 24 * 6.283, 0, 0); F.quadro(); } P.p.set(0, 1.4, 0);
      if (sel === 3) document.getElementById('calok').click(); else A.startXRgame();
      let yaw = 0, i = 0; for (; i < 40 * 420 && !c.fim; i++) {
        P.last = 1e9; P.hp = 100; P.deaths = 0; if (A.ponto.on) A.ponto.hp = Math.max(A.ponto.hp, 60);
        const v = A.ai.filter(b => !b.off && !b.dead && !b.fora), it = A.itens.item; o.max = Math.max(o.max, v.filter(b => ['martelo', 'raio'].includes(b.tipo)).length);
        for (const b of v) if (Math.max(Math.abs(b.p.x), Math.abs(b.p.z)) > m + .15) o.fora++;
        const q = it && (!v.length || A.paiol.n !== null) ? {x: it.p.x, y: .8, z: it.p.z} : v[0] && {x: v[0].p.x, y: 1.1, z: v[0].p.z};
        if (q) { const w = Math.atan2(q.x - P.p.x, -(q.z - P.p.z)); let d = (w - yaw) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; yaw += Math.max(-.1, Math.min(.1, d)); } else yaw += .02;
        F.olhar(yaw, 0, 0); F.quadro(); P.p.copy(A.cam.position); if (i % 36 === 0) A.readEnv(true);
        if (q) { A.cam.lookAt(q.x, q.y, q.z); A.cam.updateMatrixWorld(); if (i % 9 === 0 && !(it && q.y === .8)) { P.trig = true; A.shoot(); } }
        A.cam.parent.updateMatrixWorld(true); A.step(1 / 40);
        if (A.ponto.on && !o.ponto) { o.ponto = [Math.hypot(A.ponto.p.x, A.ponto.p.z), Math.max(Math.abs(A.ponto.p.x), Math.abs(A.ponto.p.z))].map(x => +x.toFixed(2)); }
      }
      o.tipo = A.campo.perfil.tipo; o.limite = A.campo.perfil.limite; o.s = Math.round(i / 40); o.fim = c.fim; o.ok = c.fim && c.S.partidas.at(-1).ok; o.k = P.kills; return o;
    }, [sel, lado / 2]);
    console.log(nome, sel, JSON.stringify(r));
    expect.soft(r.fim, `missão ${sel} tem fim`).toBe(true); expect.soft(r.ok, `missão ${sel}`).toBe(true); expect.soft(r.fora, 'inimigo na parede').toBe(0);
    if (sel === 4) { expect.soft(r.ponto[0]).toBeLessThanOrEqual(2.01); expect.soft(r.ponto[1]).toBeLessThan(lado / 2 - .1); }
    if (sel === 5 && r.limite === 1) expect.soft(r.max).toBe(1);
  }
});
test('Capítulo 2: ponto, dupla e caixa não preparam nada novo no meio da partida', async ({jogo}) => {
  test.setTimeout(400000);
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true});
  await p.setViewportSize({width: 480, height: 222});
  await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible({timeout: 60000});
  await p.waitForFunction(() => arena.ai.every(b => b.g.weapon === arena.TIPO[b.tipo].arma));
  for (const sel of [3, 4, 5]) {
    const r = await p.evaluate(async sel => {
      const A = arena, c = A.car, {R} = await import('/jogo/cena.js?v=23'), P = A.P; c.sel = sel; c.S.nivel = 0; await A.vai(c.local()); A.setMode('sala'); // já começa a missão e prepara a placa de vídeo
      const t0 = Date.now(); while (A.falta() && Date.now() - t0 < 120000) { A.draw(.025); await new Promise(r => setTimeout(r, 10)); }
      const antes = R.info.programs.length; let nomes = new Set(R.info.programs.map(q => q.cacheKey)), novos = 0;
      for (let i = 0; i < 40 * 45 && !c.fim; i++) { P.hp = 100; P.deaths = 0; A.step(1 / 40); if (i % 200 === 199) { const b = A.ai.find(b => !b.off && !b.dead); if (b) A.hurtBot(b, b.max * .6, 'tiro'); } if (i % 6 === 0) { const b = A.ai.find(b => !b.off); if (b) { P.yaw = Math.atan2(P.p.x - b.p.x, P.p.z - b.p.z); } A.draw(.15); } }
      for (const q of R.info.programs) if (!nomes.has(q.cacheKey)) novos++;
      return {antes, novos, falta: A.falta(), k: P.kills};
    }, sel);
    console.log(sel, JSON.stringify(r)); expect(r.falta).toBeFalsy(); expect(r.novos).toBe(0); expect(r.k).toBeGreaterThan(1);
  }
});
