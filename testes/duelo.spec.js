// Um contra um: duas páginas, sala por código, servidor MQTT local. O rival visto pela câmera é um retângulo desenhado pelo teste
import {test, expect} from './apoio.js';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

async function camera(p) {
  // Sensor de movimento falso: celular em pé, com o tremor de quem segura na mão
  await p.evaluate(() => { let k = 0; window.treme = .6; window.sensor = setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientation', {alpha: 0, beta: 90 + Math.sin(k++) * window.treme, gamma: 0})), 60); });
  await expect(p.locator('#ar')).toBeEnabled(); await p.locator('#ar').click(); await expect(p.locator('#hud')).toBeVisible();
}
// Coloca o rival no centro da imagem por um tempo, como faria o reconhecimento
const mostra = p => p.evaluate(() => { clearInterval(window.alvo); const f = () => { const A = window.arena, C = A.cam; C.updateMatrixWorld(); const m = C.projectionMatrix.clone(); A.found({box: [.35, .1, .65, .95], crop: [.35, .1, .65, .95], mask: new Uint8Array(16384).fill(255)}, {p: C.position.clone(), q: C.quaternion.clone(), i: m.clone().invert(), m}); }; f(); window.alvo = setInterval(f, 40); });
const vida = p => p.evaluate(() => Math.round(window.arena.P.hp));
// Atira só depois de liberar a proteção de granada e a recarga
const tiro = p => p.evaluate(() => { const A = window.arena; A.pick(2); A.P.cool = 0; A.P.rel = 0; A.P.trig = true; A.shoot(); });
const granada = async (p, nome) => { await p.evaluate(() => { window.arena.P.gcool = 0; }); await p.locator('#gren').hover(); await p.mouse.down(); await expect(p.locator('#wheel')).toBeVisible(); await p.mouse.up(); await escolhe(p, nome); await p.evaluate(() => { window.arena.P.gcool = 0; }); await p.locator('#gren').click(); };
async function escolhe(p, k) { const b = await p.evaluate(k => { const t = document.querySelector(`#wheel g[data-g="${k}"] text, #wheel g[data-g="${k}"]`).getBoundingClientRect(); return [t.x + t.width / 2, t.y + t.height / 2]; }, k); await p.mouse.click(b[0], b[1]); await expect(p.locator('#wheel')).toBeHidden(); }

test('Sala por código, tiro de 20, granada, clarão, fumaça e isca', async ({jogo}) => {
  const a = await jogo({semente: 5}), b = await jogo({semente: 6});
  for (const p of [a, b]) { await p.route('**/olho/olho.js*', r => r.fulfill({body: '', contentType: 'text/javascript'})); await p.locator('#vp').click(); }
  await a.locator('#mk').click(); await expect(a.locator('#lob')).toContainText(/Sala \d{6}/);
  const codigo = (await a.locator('#lob').textContent()).match(/\d{6}/)[0];
  await b.locator('#cod').fill(codigo); await b.locator('#in').click();
  for (const p of [a, b]) await expect(p.locator('#lob')).toContainText('Conectados');
  await camera(a); await camera(b);
  for (const p of [a, b]) await p.waitForFunction(() => window.arena.net.foe);
  await mostra(a); await mostra(b);

  expect(await vida(b)).toBe(100); await tiro(a);
  await expect.poll(() => vida(b)).toBe(80);
  await expect.poll(() => a.evaluate(() => window.arena.foe.hp)).toBe(80);
  await tiro(b); await expect.poll(() => vida(a)).toBe(80);

  // Celular largado na mesa não é alvo
  await b.evaluate(() => { window.treme = 0; }); await a.waitForFunction(() => window.arena.foe.held === false); await tiro(a); await a.waitForTimeout(600); expect(await vida(b), 'celular parado não leva tiro').toBeGreaterThanOrEqual(80);
  await b.evaluate(() => { window.treme = .6; }); await a.waitForFunction(() => window.arena.foe.held === true && !window.arena.foe.dead);

  await b.evaluate(() => { window.arena.P.hp = 100; }); await granada(a, 'ex'); await expect.poll(() => vida(b)).toBeLessThan(60);
  await granada(a, 'fl'); await b.waitForFunction(() => window.arena.P.blind > 0);
  await granada(a, 'de'); await b.waitForFunction(() => window.arena.net.fake > performance.now());

  await b.evaluate(() => { window.arena.P.hp = 100; }); await a.evaluate(() => { window.arena.P.hp = 100; });
  await granada(a, 'fu'); await b.waitForFunction(() => window.arena.foe.smoke > performance.now());
  await b.waitForFunction(() => window.arena.foe.dead); await tiro(b); await b.waitForTimeout(600);
  expect(await vida(a), 'a fumaça protege de tiro').toBe(100);

  await a.evaluate(() => { document.getElementById('open').click(); document.getElementById('exit').click(); });
  await b.waitForFunction(() => !window.arena.net.foe);
});
test('Terceiro celular não entra em sala ocupada, e sair do um contra um devolve a carreira', async ({jogo}) => {
  const [a, b, c] = [await jogo({semente: 7}), await jogo({semente: 8}), await jogo({semente: 9})];
  for (const p of [a, b, c]) { await p.route('**/olho/olho.js*', r => r.fulfill({body: '', contentType: 'text/javascript'})); await p.locator('#vp').click(); }
  await a.locator('#mk').click(); await expect(a.locator('#lob')).toContainText(/Sala \d{6}/);
  const codigo = (await a.locator('#lob').textContent()).match(/\d{6}/)[0];
  await b.locator('#cod').fill(codigo); await b.locator('#in').click(); await expect(b.locator('#lob')).toContainText('Conectados');
  await c.locator('#cod').fill(codigo); await c.locator('#in').click(); await expect(c.locator('#lob')).toContainText('já tem dois jogadores');
  await a.locator('#vc').click(); await expect(a.locator('#car')).toBeVisible();
  expect(await a.evaluate(() => [window.arena.duel, window.arena.bots.length])).toEqual([false, 5]);
});

// Teste de 24/12/2026: o filho do dono ficou preso no lançador. Do canto da tela, o deslize rápido escolhia sempre o mesmo lugar da roda
test('Trocar de arma no um contra um: deslize rápido só abre a roda, toque com o pente cheio também, e não há lançador', async ({jogo}) => {
  const p = await jogo();
  await p.route('**/olho/olho.js*', r => r.fulfill({body: '', contentType: 'text/javascript'}));
  await p.setViewportSize({width: 667, height: 230}); // celular pequeno, deitado, com as barras do navegador
  await p.evaluate(() => arena.pick(5));
  await p.locator('#vp').click(); await p.locator('#mk').click(); await expect(p.locator('#lob')).toContainText(/Sala \d{6}/);
  await camera(p);
  expect(await p.evaluate(() => arena.cur), 'quem vinha com o lançador começa de rifle').toBe(2);
  const b = await p.locator('#wep').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2, roda = p.locator('#arms');
  for (let i = 0; i < 3; i++) {
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 40, y - 40); await p.mouse.up();
    await expect(roda).toBeVisible();
    expect(await p.evaluate(() => arena.cur)).toBe(2);
    await p.mouse.click(10, 115); // fora da roda, fecha
    await expect(roda).toBeHidden();
  }
  await p.mouse.click(x, y); await expect(roda, 'toque com o pente cheio').toBeVisible();
  const r = await roda.boundingBox(); expect(r.y).toBeGreaterThanOrEqual(0); expect(r.y + r.height, 'a roda cabe na tela').toBeLessThanOrEqual(230);
  expect(await p.locator('#arms g[data-g]').count()).toBe(5); await expect(roda).not.toContainText('Lançador');
  const t = await p.locator('#arms g[data-g="1"]').boundingBox(); await p.mouse.click(t.x + t.width / 2, t.y + t.height / 2);
  await expect(roda).toBeHidden(); expect(await p.evaluate(() => arena.cur)).toBe(1);
});

// Mesmo código da sala e mensagens reais. O teste controla o relógio e a entrega do MQTT.
const fonte = readFileSync(new URL('../sala.js', import.meta.url), 'utf8');
async function celular(host = false, gaveta = {}, agora = 100000) {
  const fila = [], eventos = {}, janela = {SALA_URLS: ['ws://localhost']};
  const c = {agora, recebido: null};
  const cliente = {
    connected: true,
    on: (nome, f) => { eventos[nome] = f; },
    subscribe() {}, end() {},
    publish: (_, m) => fila.push(m),
  };
  runInNewContext(fonte, {
    sessionStorage: {getItem: k => gaveta[k] ?? null, setItem: (k, v) => (gaveta[k] = v), removeItem: k => delete gaveta[k]},
    window: janela, crypto, TextEncoder, TextDecoder, URL,
    document: {addEventListener() {}, removeEventListener() {}},
    mqtt: {connect: () => cliente}, Date: {now: () => c.agora},
    setInterval: f => { c.pulso = f; }, clearInterval() {},
  });
  c.sala = janela.Sala({
    code: '123456', host,
    onState: d => { c.recebido = d; },
    onStatus: s => { c.estado = s; },
  });
  await expect.poll(() => !!eventos.connect).toBe(true);
  eventos.connect();
  c.entrega = async (...destinos) => {
    await expect.poll(() => fila.length).toBeGreaterThan(0);
    const m = fila.shift();
    for (const d of destinos) await d.recebe(m);
  };
  c.recebe = m => eventos.message('', m);
  return c;
}

test('Anúncio sem destinatário não confirma nenhum convidado', async () => {
  const [a, b, c] = await Promise.all([celular(true), celular(), celular()]);
  a.sala.send({nome: 'Ana'});
  await a.entrega(b, c);
  for (const p of [b, c]) expect(p.estado.foe).toBe(false);
});

test('Terceiro não toma a vaga entre 6 e 8 segundos de silêncio', async () => {
  const [a, b, c] = await Promise.all([celular(true), celular(), celular()]);
  b.sala.send({nome: 'Bia'});
  await b.entrega(a);
  a.agora += 6500;
  c.sala.send({nome: 'Caio'});
  await c.entrega(a);
  expect(a.recebido.nome).toBe('Bia');
});

test('Bloqueio da tela conserva o par e sair da sala libera a vaga', async () => {
  const [a, b, c] = await Promise.all([celular(true), celular(), celular()]);
  b.sala.send({nome: 'Bia'});
  await b.entrega(a);
  a.sala.send({nome: 'Ana'});
  await a.entrega(b, c);
  await b.entrega(a); // confirmação de Bia
  expect(c.estado.full).toBe(true);
  a.agora += 9500;
  a.pulso();
  expect(a.recebido).toBeNull();
  c.agora = a.agora;
  c.sala.send({nome: 'Caio'});
  await c.entrega(a);
  expect(a.recebido).toBeNull();
  await a.entrega(b, c);
  expect(c.recebido).toBeNull();
  b.agora = a.agora;
  b.sala.send({nome: 'Bia'});
  await b.entrega(a);
  expect(a.recebido.nome).toBe('Bia');
  b.sala.close();
  await b.entrega(a);
  expect(a.estado.foe).toBe(false);
  c.agora += 1000;
  c.sala.send({nome: 'Caio'});
  await c.entrega(a);
  expect(a.recebido.nome).toBe('Caio');
});

// Fechar de repente, sem despedida: o Safari recarrega a página sozinho quando falta memória
test('Quem recarrega a página volta na hora, e quem some de vez libera a vaga em menos de um minuto', async () => {
  const gaveta = {}, [a, b, c] = await Promise.all([celular(true), celular(false, gaveta), celular()]);
  b.sala.send({nome: 'Bia'}); await b.entrega(a);
  a.sala.send({nome: 'Ana'}); await a.entrega(b, c);
  await b.entrega(a);
  // Recarregou: página nova, mesma gaveta
  a.agora += 3000;
  const b2 = await celular(false, gaveta, a.agora);

  b2.sala.send({nome: 'Bia 2'}); await b2.entrega(a);
  expect(a.recebido.nome).toBe('Bia 2');
  // Sumiu de vez
  a.agora += 9000; a.pulso();
  expect(a.recebido).toBeNull();
  c.agora = a.agora; c.sala.send({nome: 'Caio'}); await c.entrega(a);
  expect(a.recebido, 'a vaga ainda está guardada').toBeNull();
  a.agora += 46000; a.pulso();
  c.agora = a.agora; c.sala.send({nome: 'Caio'}); await c.entrega(a);
  expect(a.recebido.nome).toBe('Caio');
});
