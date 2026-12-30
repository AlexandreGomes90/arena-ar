// Troca o número da versão em todos os arquivos de uma vez: node ferramentas/versao.js 16
import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
const n = process.argv[2];
if (!/^\d+$/.test(n || '')) throw Error('Diga o número da versão. Exemplo: node ferramentas/versao.js 16');
const raiz = new URL('..', import.meta.url);
for (const pasta of ['', 'jogo/', 'fp/', 'olho/', 'testes/', 'portal/', 'portal/vazios/'])
  for (const f of readdirSync(new URL(pasta || '.', raiz))) {
    if (!/\.(js|html)$/.test(f)) continue;
    const u = new URL(pasta + f, raiz), antes = readFileSync(u, 'utf8'), depois = antes.replace(/\?v=\d+/g, '?v=' + n);
    if (antes !== depois) writeFileSync(u, depois);
  }
