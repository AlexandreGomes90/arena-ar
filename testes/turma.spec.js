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
  await expect(a.locator('#ttitulo')).toHaveText('3 prontos'); await expect(b.locator('#tcomeca')).toBeHidden(); await a.locator('#tcomeca').click();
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
test('Quem criou sai no meio: outro assume, e quem chega tarde entra no tempo certo', async ({jogo}) => {
  const [ps, codigo] = await grupo(jogo, ['Ana', 'Bia', 'Caio']), [a, b, c] = ps; await joga(ps); await a.locator('#tcomeca').click(); for (const p of ps) await jogando(p);
  await a.close(); await b.waitForFunction(() => window.arena.turma.dono, null, {timeout: 25000}).catch(() => {});
  const donos = async () => [await b.evaluate(() => window.arena.turma.dono), await c.evaluate(() => window.arena.turma.dono)].filter(Boolean).length;
  await expect.poll(donos, {timeout: 25000}).toBe(1);
  const d = await jogo({semente: 50, parado: true}); await entraTela(d, 'Duda'); await d.locator('#tcod').fill(codigo); await d.locator('#tentra').click(); await d.locator('#go').click(); await jogando(d);
  const falta = p => p.evaluate(() => (window.arena.turma.jogo.ate - performance.now()) / 1000); expect(Math.abs(await falta(d) - await falta(b))).toBeLessThan(2);
});
test('Partida de verdade: dois inimigos por vez, só depois da contagem, e o jogador pode cair e voltar', async ({jogo}) => {
  const [ps] = await grupo(jogo, ['Ana', 'Bia']), [a] = ps; await joga(ps);
  const r1 = await a.evaluate(() => { for (let i = 0; i < 400; i++) window.arena.bots.forEach(b => { if (!b.off) throw Error('inimigo antes da hora'); }); return true; }); expect(r1).toBe(true);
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
