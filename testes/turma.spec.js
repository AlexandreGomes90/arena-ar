// Em grupo: três celulares na mesma sala, servidor MQTT local
import {test, expect} from './apoio.js';
const entraTela = async (p, nome) => { await p.locator('#vg').click(); await p.locator('#tnome').fill(nome); };
async function grupo(jogo, nomes, url) {
  const ps = []; for (let i = 0; i < nomes.length; i++) ps.push(await jogo({semente: 40 + i, parado: true}));
  await entraTela(ps[0], nomes[0]); await ps[0].locator('#tcria').click(); await expect(ps[0].locator('#tcodigo')).toHaveText(/^\d{6}$/);
  const codigo = await ps[0].locator('#tcodigo').textContent();
  for (let i = 1; i < ps.length; i++) { await entraTela(ps[i], nomes[i]); await ps[i].locator('#tcod').fill(codigo); await ps[i].locator('#tentra').click(); }
  for (const p of ps) for (const n of nomes) await expect(p.locator('#tmsg')).toContainText(n);
  return [ps, codigo];
}
const joga = async ps => { for (const p of ps) { await p.locator('#go').click(); await expect(p.locator('#tespera')).toBeVisible(); } };
const abate = (p, n, cab = false) => p.evaluate(([n, cab]) => { for (let i = 0; i < n; i++) window.arena.liga.abate({tipo: 'assalto', n: 'Lince'}, cab); }, [n, cab]);
const jogando = p => p.waitForFunction(() => window.arena.turma.jogando);
const acaba = p => p.evaluate(() => { window.arena.turma.jogo.ate = performance.now() + 50; });

test('Disputa com três: placar comum, surpresa para o líder e o mesmo resultado em todos', async ({jogo}) => {
  const [ps, codigo] = await grupo(jogo, ['Ana', 'Bia', 'Caio']), [a, b, c] = ps; await joga(ps);
  await expect(a.locator('#ttitulo')).toHaveText('3 prontos'); await expect(b.locator('#tcomeca')).toBeVisible(); await a.locator('#tcomeca').click();
  for (const p of ps) await jogando(p);
  await abate(b, 2, true); await abate(a, 1);
  for (const p of ps) await expect(p.locator('#tplaca')).toContainText('1. Bia 30');
  await b.evaluate(() => { const A = window.arena; A.P.blind = 0; window.veio = ''; const m = document.getElementById('msg'); new MutationObserver(() => { if (/Surpresa de/.test(m.textContent)) window.veio = m.textContent; }).observe(m, {childList: true, characterData: true, subtree: true}); });
  await abate(c, 3); await b.waitForFunction(() => /Surpresa de Caio/.test(window.veio));
  await c.evaluate(() => window.arena.liga.queda()); await expect(a.locator('#tplaca')).toContainText('Caio 25');
  await acaba(a); for (const p of ps) await p.waitForFunction(() => { const j = window.arena.turma.jogo; return j.fim; }, null, {timeout: 20000});
  for (const p of ps) await expect(p.locator('#fim ol li').first()).toContainText('Bia: 30 pontos');
  await expect(b.locator('#fim h2')).toHaveText('Você venceu'); await expect(a.locator('#fim h2')).toHaveText('Bia venceu');
  await a.locator('#fim button').first().click(); for (const p of ps) { await expect(p.locator('#fim')).toBeHidden(); await jogando(p); }
  expect(await b.evaluate(() => window.arena.turma.pontos)).toBe(0);
});
test('Juntos: soma dos abates vence, soma das quedas perde', async ({jogo}) => {
  const [ps] = await grupo(jogo, ['Ana', 'Bia']), [a, b] = ps; await joga(ps); await a.locator('#ttroca').click(); await a.locator('#tcomeca').click(); await expect(b.locator('#ttexto')).toContainText('Juntos');
  for (const p of ps) await jogando(p); await abate(a, 12); await abate(b, 12);
  for (const p of ps) await expect(p.locator('#fim h2')).toHaveText('Vocês venceram');
  await a.locator('#fim button').first().click(); for (const p of ps) await jogando(p);
  await b.evaluate(() => { for (let i = 0; i < 5; i++) window.arena.liga.queda(); }); for (const p of ps) await expect(p.locator('#fim h2')).toHaveText('Não foi desta vez');
});
test('Quem criou sai no meio: a partida continua, e quem chega tarde entra no tempo certo', async ({jogo}) => {
  const [ps, codigo] = await grupo(jogo, ['Ana', 'Bia', 'Caio']), [a, b, c] = ps; await joga(ps); await a.locator('#tcomeca').click(); for (const p of ps) await jogando(p);
  const id = await b.evaluate(() => window.arena.turma.jogo.id); await a.close(); await b.waitForTimeout(10000);
  const d = await jogo({semente: 50, parado: true}); await entraTela(d, 'Duda'); await d.locator('#tcod').fill(codigo); await d.locator('#tentra').click(); await d.locator('#go').click(); await jogando(d);
  for (const p of [b, c, d]) expect(await p.evaluate(() => window.arena.turma.jogo.id)).toBe(id);
  const falta = p => p.evaluate(() => (window.arena.turma.jogo.ate - performance.now()) / 1000); expect(Math.abs(await falta(d) - await falta(b))).toBeLessThan(2);
  await acaba(c); for (const p of [b, c, d]) await expect(p.locator('#fim ol')).toBeVisible();
  await c.locator('#fim button').first().click(); for (const p of [b, c, d]) await jogando(p); // qualquer um recomeça
});
test('Resultado recebido antes de abrir a tela do jogo aparece uma vez', async ({jogo}) => {
  const [[a, b]] = await grupo(jogo, ['Ana', 'Bia']);
  await joga([a]);
  await a.locator('#tcomeca').click();
  await jogando(b);
  // O relógio do grupo já corre, mas Bia ainda está no menu. Ela recebe o fim antes de Ana.
  await acaba(b);
  await expect(a.locator('#fim ol')).toBeVisible();
  await expect(b.locator('#hud')).toBeHidden();
  await b.locator('#go').click();
  await expect(b.locator('#fim ol')).toBeVisible();
  await b.locator('#fim button').last().click();
  await expect(b.locator('#ttroca')).toBeVisible();
  await b.locator('#ttroca').click();
  await expect(a.locator('#tjuntos')).toHaveAttribute('aria-pressed', 'true');
  await expect(b.locator('#fim')).toBeHidden();
});
// Tela bloqueada: página escondida, sem rede e com o JavaScript parado
const dorme = p => p.evaluate(() => { window.dorme = true; Object.defineProperty(document, 'hidden', {configurable: true, get: () => window.dorme}); document.dispatchEvent(new Event('visibilitychange')); });
const acorda = p => p.evaluate(() => { window.dorme = false; document.dispatchEvent(new Event('visibilitychange')); });
const congela = async (p, ms) => { await dorme(p); await p.context().setOffline(true); await p.evaluate(ms => { const t = Date.now(); while (Date.now() - t < ms); }, ms); };
const descongela = async p => { await p.context().setOffline(false); await acorda(p); };
test('Criou, saiu para mandar o convite e voltou: ainda consegue começar', async ({jogo}) => {
  const [ps, codigo] = await grupo(jogo, ['Pai', 'Bia']), [a, b] = ps; const some = congela(a, 14000);
  const c = await jogo({semente: 60, parado: true}); await entraTela(c, 'Caio'); await c.locator('#tcod').fill(codigo); await c.locator('#tentra').click(); await some; await descongela(a);
  await expect(a.locator('#tmsg')).toContainText('Caio'); const todos = [a, b, c]; await joga(todos); await expect(a.locator('#ttitulo')).toHaveText('3 prontos'); await a.locator('#tcomeca').click(); for (const p of todos) await jogando(p);
});
test('Bloqueou a tela, a turma acabou e começou outra: quem volta entra na nova sem apagar os pontos', async ({jogo}) => {
  const [ps] = await grupo(jogo, ['Ana', 'Bia', 'Caio']), [a, b, c] = ps; await joga(ps); await a.locator('#ttroca').click(); await a.locator('#tcomeca').click(); for (const p of ps) await jogando(p); await abate(a, 5);
  const some = congela(a, 16000); await abate(b, 40); for (const p of [b, c]) await expect(p.locator('#fim h2')).toHaveText('Vocês venceram');
  await c.locator('#fim button').first().click(); for (const p of [b, c]) await jogando(p); await abate(b, 2); const nova = await b.evaluate(() => window.arena.turma.jogo.id); await some; await descongela(a);
  await a.waitForFunction(id => window.arena.turma.jogo && window.arena.turma.jogo.id === id && window.arena.turma.jogando, nova); await b.waitForTimeout(3000);
  for (const p of [b, c]) expect(await p.evaluate(() => window.arena.turma.jogo.id)).toBe(nova); expect(await b.evaluate(() => window.arena.turma.abates)).toBe(2); expect(await a.evaluate(() => window.arena.turma.abates)).toBe(0);
});
for (const meio of [false, true]) test(`Um fica bloqueado ${meio ? 'no meio da' : 'depois da'} segunda partida e os outros reabrem o convite: a partida nova vale para todos`, async ({jogo}) => {
  const [ps, codigo] = await grupo(jogo, ['Vó', 'Bia', 'Caio']), [a, b, c] = ps; await joga(ps); await a.locator('#tcomeca').click(); for (const p of ps) await jogando(p); await acaba(a); for (const p of ps) await expect(p.locator('#fim ol')).toBeVisible();
  await a.locator('#fim button').first().click(); for (const p of ps) await jogando(p); if (!meio) { await acaba(a); for (const p of ps) await expect(p.locator('#fim ol')).toBeVisible(); }
  const some = congela(a, 22000); for (const p of [b, c]) { await p.reload(); await p.waitForFunction(() => window.arenaOk); await p.locator('#vg').click(); await p.locator('#tcod').fill(codigo); await p.locator('#tentra').click(); await p.locator('#go').click(); }
  await expect(b.locator('#ttitulo')).toHaveText('2 prontos'); await b.locator('#tcomeca').click(); for (const p of [b, c]) await jogando(p); await abate(b, 2); const nova = await b.evaluate(() => window.arena.turma.jogo.id);
  await some; await descongela(a); await a.waitForFunction(id => window.arena.turma.jogo && window.arena.turma.jogo.id === id, nova); await b.waitForTimeout(2500);
  for (const p of ps) expect(await p.evaluate(() => window.arena.turma.jogo.id)).toBe(nova); expect(await b.evaluate(() => window.arena.turma.abates)).toBe(2);
});
test('Recarregou a página no meio: volta para a mesma partida com os próprios pontos', async ({jogo}) => {
  const [ps, codigo] = await grupo(jogo, ['Ana', 'Bia']), [a, b] = ps; await joga(ps); await b.locator('#tcomeca').click(); for (const p of ps) await jogando(p); await abate(a, 3); await abate(b, 1);
  const id = await b.evaluate(() => window.arena.turma.jogo.id); await a.reload(); await a.waitForFunction(() => window.arenaOk); await a.locator('#vg').click(); await a.locator('#tcod').fill(codigo); await a.locator('#tentra').click(); await a.locator('#go').click(); await jogando(a);
  expect(await a.evaluate(() => [window.arena.turma.jogo.id, window.arena.turma.pontos])).toEqual([id, 30]); await b.waitForTimeout(1500); expect(await b.evaluate(() => [window.arena.turma.jogo.id, window.arena.turma.pontos])).toEqual([id, 10]);
});
test('Dois tocam em Começar juntos: todos ficam na mesma partida', async ({jogo}) => {
  const [ps] = await grupo(jogo, ['Ana', 'Bia', 'Caio']), [a, b, c] = ps; await joga(ps); await Promise.all([a, b].map(p => p.evaluate(() => document.getElementById('tcomeca').click()))); for (const p of ps) await jogando(p); await a.waitForTimeout(1500);
  expect(new Set(await Promise.all(ps.map(p => p.evaluate(() => window.arena.turma.jogo.id)))).size).toBe(1);
});
test('Partida de verdade: dois inimigos por vez, só depois da contagem, e o jogador pode cair e voltar', async ({jogo}) => {
  const [ps] = await grupo(jogo, ['Ana', 'Bia']), [a] = ps; await joga(ps);
  // Quatro segundos no laço de verdade, com a turma pronta e ninguém começando
  await a.evaluate(() => { window.arenaStop = 0; }); await a.waitForTimeout(4000); expect(await a.evaluate(() => { window.arenaStop = 1; return window.arena.bots.filter(b => !b.off).length; }), 'inimigo antes da hora').toBe(0);
  await a.locator('#tcomeca').click(); await jogando(a);
  const r = await a.evaluate(() => { const A = window.arena; let max = 0, tiros = 0; semear(4); for (let i = 0; i < 3600; i++) { A.cam.parent.updateMatrixWorld(true); A.step(1 / 40); max = Math.max(max, A.bots.filter(b => !b.off && !b.dead).length); } return {max, quedas: A.turma.quedas, chefe: !A.bots.find(b => b.tipo === 'chefe').off}; });
  console.log('partida', JSON.stringify(r)); expect(r.max).toBe(2); expect(r.chefe).toBe(false); expect(r.quedas).toBeGreaterThan(0);
});
test('Entrada: sem grupo não joga, código errado avisa, convite por link preenche, sair devolve os outros modos', async ({jogo}) => {
  const p = await jogo({parado: true}); await entraTela(p, 'Ana'); await p.locator('#go').click(); await expect(p.locator('#tmsg')).toContainText('Crie um grupo'); await expect(p.locator('#start')).toBeVisible();
  await p.locator('#tcod').fill('12'); await p.locator('#tentra').click(); await expect(p.locator('#tmsg')).toContainText('6 números');
  await p.locator('#tnome').fill('<b>oi</b>muito longo'); await p.locator('#tcria').click(); expect(await p.evaluate(() => [window.arena.turma.nome.length <= 10, document.querySelector('#tmsg b')])).toEqual([true, null]);
  await p.locator('#vc').click(); await expect(p.locator('#turma')).toBeHidden(); await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible(); expect(await p.evaluate(() => window.arena.car.on)).toBe(true);
  const q = await jogo({parado: true, url: '/#g123456'}); await expect(q.locator('#tcod')).toHaveValue('123456'); await expect(q.locator('#turma')).toBeVisible();
});
