// O jogo entende o lugar sozinho: mesa, chão, beirada, degrau. Roda a leitura de verdade fora do navegador, em 25 lugares e vários sorteios
import {test, expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const aqui = path.dirname(fileURLToPath(import.meta.url)), raiz = path.join(aqui, '..');

test('Mesa, beirada, degrau e vidro: tamanho certo, ninguém do lado de fora nem em cima do tampo', () => {
  test.setTimeout(400000);
  const d = mkdtempSync(path.join(tmpdir(), 'leitor-'));
  cpSync(path.join(aqui, 'leitor'), d, {recursive: true});
  writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
  symlinkSync(path.join(raiz, 'node_modules'), path.join(d, 'node_modules'));
  for (const [de, para] of [['campo.js'], ['nuvem.js'], ['medida.js'], ['jogo/ambiente.js'], ['testes/raios.js', 'raios.js']]) writeFileSync(path.join(d, para || de), readFileSync(path.join(raiz, de), 'utf8').replace(/\?v=\d+/g, ''));
  const s = execFileSync(process.execPath, ['casos.js'], {cwd: d, encoding: 'utf8'});
  rmSync(d, {recursive: true});
  console.log(s.split('CASOS')[0].replace(/ {2,}/g, ' '));
  const casos = JSON.parse(s.split('CASOS')[1]);
  expect(casos.length).toBeGreaterThan(20);
  for (const c of casos) for (const k in c.limite) expect.soft(c[k], `${c.nome}: ${k}`).toBeLessThanOrEqual(c.limite[k]);
});
