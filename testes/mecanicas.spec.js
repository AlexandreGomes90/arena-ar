// Recarga ativa, itens de campo e granadeiro
import {test, expect, LIBERADO} from './apoio.js';
const entra = async (jogo, sel = 1, nivel = 1) => { const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true}); await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible();
  await p.evaluate(async ([sel, nivel]) => { const A = window.arena, c = A.car; c.S.nivel = nivel; c.sel = sel; await A.vai(c.local()); A.setMode('sala'); c.start(); A.pick(2); window.anda = s => { for (let i = 0; i < Math.round(s * 40); i++) { A.cam.parent.updateMatrixWorld(true); A.step(1 / 40); } }; }, [sel, nivel]); return p; };

test('Recarga ativa: na faixa termina na hora, fora atrasa 0,6 s, sem toque nada muda', async ({jogo}) => {
  const p = await entra(jogo);
  const r = await p.evaluate(() => { const A = window.arena, P = A.P, o = {}; const nova = () => { P.rel = 0; A.mags[2] = 3; A.reload(); }, ate = () => { let t = 0; while (P.rel && t < 9) { anda(1 / 40); P.hp = 100; t += 1 / 40; } return +t.toFixed(2); };
    nova(); o.normal = ate(); o.pente = A.mags[2];
    nova(); anda(P.relZ[0] + .1); A.reload(); o.certo = [P.rel, A.mags[2]];
    nova(); anda(.3); A.reload(); o.errado = +(.3 + ate()).toFixed(2); 
    nova(); anda(.1); A.reload(); o.duplo = +(.1 + ate()).toFixed(2); // dois toques seguidos não punem
    nova(); anda(.3); A.reload(); anda(P.relZ[0] - .2); A.reload(); o.umaSo = P.rel > 0; // só uma tentativa
    o.faixas = [0, 1, 2].map(n => { A.car.S.nivel = n; A.car.start(); nova(); return +(P.relZ[1] - P.relZ[0]).toFixed(2); }); A.car.S.nivel = 1; return o; });
  console.log(JSON.stringify(r)); expect(r.pente).toBe(25); expect(r.certo).toEqual([0, 25]); expect(r.normal).toBeCloseTo(1.8, 1); expect(r.errado).toBeCloseTo(2.4, 1); expect(r.duplo).toBeCloseTo(1.8, 1); expect(r.umaSo).toBe(true); expect(r.faixas).toEqual([.36, .28, .22]);
});
test('Recarga ativa no botão: acerto conta ao encostar, e segurar fora da faixa ainda abre a roda de armas', async ({jogo}) => {
  const p = await entra(jogo), b = await p.locator('#wep').boundingBox(), x = b.x + 30, y = b.y + 25;
  await p.evaluate(() => { const A = window.arena; A.mags[2] = 3; A.reload(); anda(A.P.relZ[0] + .1); A.hud(0); }); await expect(p.locator('#rec')).toBeVisible(); await expect(p.locator('#wep')).toHaveClass(/agora/); await p.screenshot({path: '/tmp/rec.png'});
  await p.mouse.move(x, y); await p.mouse.down(); expect(await p.evaluate(() => [window.arena.P.rel, window.arena.mags[2]])).toEqual([0, 25]); await p.mouse.up(); expect(await p.evaluate(() => window.arena.P.rel)).toBe(0);
  await p.evaluate(() => { const A = window.arena; A.mags[2] = 3; A.reload(); anda(.3); }); await p.mouse.down(); await expect(p.locator('#arms')).toBeVisible(); expect(await p.evaluate(() => window.arena.P.relF)).toBe(0); await p.mouse.up();
});
test('Itens: aparecem à frente, de 1,2 a 3 m, em lugar livre, e o que falta vem primeiro', async ({jogo}) => {
  for (let sel = 0; sel < 3; sel++) { const p = await entra(jogo, sel, 0);
    const r = await p.evaluate(() => { const A = window.arena, P = A.P, o = []; A.car.step = () => {}; // sem inimigos: só os itens
      anda(14.5); const cedo = !!A.itens.item; anda(1); const primeiro = !!A.itens.item;
      for (let i = 0; i < 60; i++) { P.yaw = i * .7; P.hp = i % 2 ? 40 : 100; A.itens.prox = 0; anda(.05); const q = A.itens.item; if (!q || q.visto) { o.push(null); continue; } q.visto = 1; const x = q.p.x - P.p.x, z = q.p.z - P.p.z; o.push([Math.hypot(x, z), A.B.some(b => b[1] < 1.2 && q.p.x > b[0] && q.p.x < b[3] && q.p.z > b[2] && q.p.z < b[5]), q.k === 'kit' || !(i % 2)]); q.t = 13; q.mira = 0; anda(.03); }
      const v = o.filter(Boolean); return {cedo, primeiro, n: v.length, perto: Math.min(...v.map(a => a[0])), longe: Math.max(...v.map(a => a[0])), dentro: v.filter(a => a[1]).length, certo: v.every(a => a[2])}; });
    console.log(sel, JSON.stringify(r)); expect(r.cedo).toBe(false); expect(r.primeiro).toBe(true); expect(r.n).toBeGreaterThan(25); expect(r.perto).toBeGreaterThan(1.15); expect(r.longe).toBeLessThan(3.05); expect(r.dentro).toBe(0); expect(r.certo).toBe(true); }
});
test('Itens: pega apontando 1 segundo, soma o que promete e o colete recebe o dano antes da vida', async ({jogo}) => {
  const p = await entra(jogo, 0, 1);
  const r = await p.evaluate(() => { const A = window.arena, P = A.P, o = {}; A.car.step = () => {}; const olha = () => { const q = A.itens.item, v = {x: q.p.x - P.p.x, y: .8 - P.p.y, z: q.p.z - P.p.z}; P.yaw = Math.atan2(-v.x, -v.z); P.pitch = Math.atan2(v.y, Math.hypot(v.x, v.z)); A.cam.position.copy(P.p); A.cam.rotation.set(P.pitch, P.yaw, 0); A.cam.updateMatrixWorld(); };
    P.hp = 30; P.last = 1e9; A.poe('kit'); olha(); anda(.7); o.antes = !!A.itens.item; window.f1 = 1; A.draw(0); A.hud(0); o.circulo = !document.getElementById('pega').hidden; anda(.4); o.kit = [Math.round(P.hp), !A.itens.item];
    A.poe('colete'); olha(); anda(1.1); o.colete = P.colete; const h = P.hp; A.hurtMe(30); o.d1 = [P.colete, P.hp === h]; A.hurtMe(30); o.d2 = [P.colete, h - P.hp];
    A.mags[2] = 1; A.reload(); P.stock.ex = 0; A.poe('municao'); olha(); anda(1.1); o.mun = [A.mags[2], P.rel, P.stock.ex];
    A.itens.prox = 99; A.poe('kit'); P.yaw += 2; A.cam.rotation.set(0, P.yaw, 0); A.cam.updateMatrixWorld(); anda(12.2); o.sumiu = !A.itens.item;
    A.poe('kit'); A.car.stop(); anda(.1); o.fora = !A.itens.item; return o; });
  console.log(JSON.stringify(r)); expect(r).toEqual({antes: true, circulo: true, kit: [70, true], colete: 50, d1: [20, true], d2: [0, 10], mun: [25, 0, 1], sumiu: true, fora: true});
});
// Granadeiro sozinho, com o jogador olhando para ele. Devolve o que aconteceu com a granada
const brasa = (p, defesa, nivel) => p.evaluate(([defesa, nivel]) => { const A = window.arena, P = A.P, c = A.car; c.S.nivel = nivel; A.setMode('sala'); c.start(); c.step = () => {}; A.itens.prox = 99; A.mags[2] = 25; const b = A.wake(A.ai.find(b => b.tipo === 'granadeiro')), r = {arma: 0, aviso: 0, voo: 0, parada: 0, hp: 0};
  const mira = q => { const v = {x: q.x - P.p.x, y: q.y - P.p.y, z: q.z - P.p.z}; P.yaw = Math.atan2(-v.x, -v.z); P.pitch = Math.atan2(v.y, Math.hypot(v.x, v.z)); A.cam.position.copy(P.p); A.cam.rotation.set(P.pitch, P.yaw, 0); A.cam.updateMatrixWorld(); };
  let g = null, ant = null, lancou = 0; for (let i = 0; i < 40 * 60; i++) { P.last = 1e9; const gb = A.things.find(o => o.k === 'gb'); mira(gb ? gb.p : {x: b.p.x, y: 1.2, z: b.p.z}); if (b.arr > 0) { r.aviso += 1 / 40; ant = b.p.clone(); }
    if (defesa === 'homem' && b.arr > 0 && b.arr < .7) { P.trig = true; A.shoot(); } if (defesa === 'ar' && gb && gb.t > .4) { P.trig = true; A.shoot(); }
    if (gb) { r.voo += 1 / 40; lancou = 1; } A.step(1 / 40); if (b.arr > 0 && ant && Math.hypot(b.p.x - ant.x, b.p.z - ant.z) > .02) r.parada++; if (P.hp < 100 || (lancou && !A.things.some(o => o.k === 'gb')) || b.dead || b.hp < b.max * .5) break; }
  r.hp = P.hp; r.lancou = lancou; r.brasa = Math.round(b.hp); r.aviso = +r.aviso.toFixed(1); r.voo = +r.voo.toFixed(1); return r; }, [defesa, nivel]);
test('Granadeiro: avisa parado, dá tempo, e as duas defesas funcionam em todos os níveis', async ({jogo}) => {
  const p = await entra(jogo, 1, 0);
  for (const [n, aviso, voo, dano] of [[0, 1.6, 1.8, 25], [1, 1.3, 1.5, 35], [2, 1, 1.2, 45]]) {
    const nada = await brasa(p, '', n), ar = await brasa(p, 'ar', n), homem = await brasa(p, 'homem', n); console.log(n, JSON.stringify({nada, ar, homem}));
    expect(nada.hp).toBeCloseTo(100 - dano, 0); expect(nada.aviso).toBeCloseTo(aviso, 0); expect(nada.voo).toBeCloseTo(voo, 0); expect(nada.parada).toBeLessThan(6);
    expect(ar.lancou).toBe(1); expect(ar.hp).toBe(100); expect(homem.lancou).toBe(0); expect(homem.hp).toBe(100); expect(homem.brasa).toBeLessThan(45);
  }
});
test('Granadeiro só entra na carreira: nunca no treino livre', async ({jogo}) => {
  const p = await jogo({parado: true}); await p.locator('#vb').click(); await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible();
  expect(await p.evaluate(() => { const A = window.arena, v = new Set(); for (let i = 0; i < 1200; i++) { A.P.hp = 100; A.step(1 / 40); for (const b of A.bots) if (!b.off) v.add(b.tipo); if (i % 200 === 199) A.bots.forEach(b => { b.off || (b.hp = 1, A.hurtBot(b, 9, 'tiro')); }); } return [...v].sort(); })).toEqual(['assalto', 'atirador', 'invasor']);
});
test('Granadeiro: o lança-granadas também defende, no ar e no braço erguido', async ({jogo}) => {
  const p = await entra(jogo, 1, 2);
  const r = await p.evaluate(() => { const A = window.arena, P = A.P, c = A.car, o = []; for (const quando of ['ar', 'homem']) for (let s = 0; s < 6; s++) { window.semear(s * 31 + 7); A.setMode('sala'); c.start(); c.step = () => {}; A.itens.prox = 99; A.pick(5); A.mags[5] = 3; const b = A.wake(A.ai.find(b => b.tipo === 'granadeiro')); b.hp = b.max = 400; let lancou = 0, tiro = 0;
      for (let i = 0; i < 2400; i++) { P.last = 1e9; const gb = A.things.find(q => q.k === 'gb'), q = gb ? gb.p : {x: b.p.x, y: 1.3, z: b.p.z}, v = {x: q.x - P.p.x, y: q.y - P.p.y, z: q.z - P.p.z}, d = Math.hypot(v.x, v.z); P.yaw = Math.atan2(-v.x, -v.z); P.pitch = Math.atan2(v.y + (d * d) * .029 - d / 13 * .3, d); A.cam.position.copy(P.p); A.cam.rotation.set(P.pitch, P.yaw, 0); A.cam.updateMatrixWorld();
        if (gb) lancou = 1; if (!tiro && (quando === 'ar' ? gb && gb.t > .5 : b.arr > 0)) { P.trig = true; P.cool = 0; A.shoot(); tiro = 1; } A.step(1 / 40); if (P.hp < 100 || (tiro && !b.arr && !A.things.length)) break; }
      o.push([quando, lancou, P.hp]); } return o; });
  console.log('lançador', JSON.stringify(r)); expect(r.filter(a => a[2] === 100).length).toBeGreaterThanOrEqual(10); expect(r.filter(a => a[0] === 'homem' && a[1]).length).toBeLessThanOrEqual(1);
});
test('Granadeiro: nada sobra ao sair, e a granada não fere depois do fim nem com rastreio fraco', async ({jogo}) => {
  const p = await entra(jogo, 1, 1);
  const r = await p.evaluate(() => { const A = window.arena, P = A.P, c = A.car, o = {}, passo = c.step, acha = () => A.cam.parent.getObjectByName('granada-na-mao').visible;
    const ate = f => { for (let i = 0; i < 2400 && !f(); i++) { P.hp = 100; const b = A.ai.find(b => b.tipo === 'granadeiro'); P.yaw = Math.atan2(P.p.x - b.p.x, P.p.z - b.p.z); A.step(1 / 40); } }, nova = () => { c.step = passo; A.setMode('sala'); c.start(); c.step = () => {}; A.itens.prox = 99; return A.wake(A.ai.find(b => b.tipo === 'granadeiro')); };
    let b = nova(); ate(() => b.arr > 0 && b.arr < .8); o.naMao = acha(); document.getElementById('exit').click(); o.menu = acha(); A.setDuel(true); A.step(1 / 40); o.duelo = acha(); A.setDuel(false);
    b = nova(); ate(() => A.things.some(q => q.k === 'gb')); c.fim = true; P.hp = 10; for (let i = 0; i < 120; i++) A.step(1 / 40); o.fim = [P.hp >= 10, P.deaths, A.things.length]; c.fim = false;
    b = nova(); ate(() => A.things.some(q => q.k === 'gb')); A.xr.on = true; A.xr.st = 'LIMITED'; P.hp = 100; for (let i = 0; i < 120; i++) A.step(1 / 40); o.fraco = [P.hp, A.things.length]; A.xr.on = false; A.xr.st = ''; return o; });
  console.log('sobras', JSON.stringify(r)); expect(r).toEqual({naMao: true, menu: false, duelo: false, fim: [true, 0, 0], fraco: [100, 1]});
});
test('Itens na câmera sem rastreio: ficam dentro da sala medida', async ({jogo}) => {
  const p = await entra(jogo, 1, 0);
  const r = await p.evaluate(() => { const A = window.arena, P = A.P; A.car.step = () => {}; A.setMode('ar'); A.B.length = 0; Object.assign(A.L, {x0: -1.8, x1: 1.8, z0: -1.8, z1: 1.8}); P.p.set(0, 1.4, 0); let n = 0, fora = 0; for (let i = 0; i < 300; i++) { P.yaw = i * .3; const q = A.poe('kit'); if (!q) continue; n++; if (Math.abs(q.p.x) > 1.6 || Math.abs(q.p.z) > 1.6) fora++; } return {n, fora}; });
  console.log('sala medida', JSON.stringify(r)); expect(r.n).toBeGreaterThan(200); expect(r.fora).toBe(0);
});
