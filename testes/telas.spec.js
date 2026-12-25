// Passa por todas as telas. O apoio reprova se qualquer uma deixar erro no console
import {test, expect, LIBERADO} from './apoio.js';

test('Todas as telas abrem sem erro', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}}), sair = async () => { await p.locator('#open').click(); await expect(p.locator('#panel')).toBeVisible(); await p.locator('#exit').click(); await expect(p.locator('#start')).toBeVisible(); };
  for (let i = 0; i < 3; i++) { await p.locator('.mi').nth(i).click(); await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible(); await expect(p.locator('#espera')).toBeHidden(); await sair(); }
  await p.locator('[data-c="2"]').click(); await p.locator('.mi').first().click(); await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible(); await expect(p.locator('#espera')).toBeHidden(); await sair(); await p.locator('[data-c="1"]').click();
  await p.locator('#vb').click(); await expect(p.locator('#loc button')).toHaveCount(3);
  for (let i = 0; i < 3; i++) { await p.locator('#loc button').nth(i).click(); await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible(); await expect(p.locator('#espera')).toBeHidden(); await sair(); }
  await p.locator('#vp').click(); await expect(p.locator('#sala')).toBeVisible();
  await p.locator('#vc').click(); await p.locator('.mi').first().click(); await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible();
  await p.evaluate(() => { for (let i = 0; i < 8; i++) window.arena.car.kill({tipo: 'assalto', n: 'Lince'}, true); });
  await expect(p.locator('#fim')).toBeVisible(); await expect(p.locator('#fim')).toContainText('Missão cumprida');
  await p.locator('#fim [data-f=p]').click(); await expect(p.locator('#fim')).toBeHidden(); await expect(p.locator('#espera')).toBeHidden(); await sair();
});
test('Página de teste de conexão abre sem erro', async ({jogo}) => {
  const p = await jogo(); await p.goto('/conexao.html'); await p.locator('#c').fill('123456'); await p.locator('#h').click(); await expect(p.locator('#s')).not.toHaveText('Parado.');
});
