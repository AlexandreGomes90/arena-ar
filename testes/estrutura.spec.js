// Confere a organização dos arquivos, sem abrir o navegador
import {test, expect} from '@playwright/test';
import {readFileSync, readdirSync} from 'node:fs';
const raiz = new URL('..', import.meta.url), le = f => readFileSync(new URL(f, raiz), 'utf8'), jogo = readdirSync(new URL('jogo/', raiz));

test('Todos os arquivos usam o mesmo número de versão', () => {
  const v = new Set();
  for (const pasta of ['', 'jogo/', 'fp/'])
    for (const f of readdirSync(new URL(pasta || '.', raiz)).filter(f => /\.(js|html)$/.test(f))) {
      const t = le(pasta + f);
      for (const m of t.matchAll(/\?v=(\d+)/g)) v.add(m[1]);
      for (const m of t.matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)) expect(m[1], `${pasta + f} importa sem versão`).toMatch(/\?v=\d+$/);
    }
  expect([...v]).toHaveLength(1);
});
test('Nenhum arquivo do jogo depende de outro em círculo', () => {
  const g = Object.fromEntries(jogo.map(f => [f, [...le('jogo/' + f).matchAll(/from '\.\/([\w.]+)\?/g)].map(m => m[1])])), estado = {};
  const visita = (f, caminho) => { expect(estado[f], [...caminho, f].join(' > ')).not.toBe(1); if (estado[f]) return; estado[f] = 1; g[f].forEach(t => visita(t, [...caminho, f])); estado[f] = 2; };
  for (const f of jogo) visita(f, []);
});
test('Só a entrada espera carregamento no topo do arquivo', () => {
  for (const f of jogo) if (f !== 'entrada.js') expect(le('jogo/' + f), f).not.toMatch(/^(?:export )?(?:const \w+ = |let \w+ = )?await /m);
});
test('Todo arquivo do jogo é baixado de antemão pela página', () => {
  const pagina = le('index.html');
  for (const f of jogo.filter(f => f !== 'entrada.js')) expect(pagina, f).toContain(`rel="modulepreload" href="jogo/${f}?v=`);
});
