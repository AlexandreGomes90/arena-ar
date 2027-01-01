// Atualiza a página de teste: monta o portal, guarda a saída no ramo pagina-teste do GitHub e escreve em dist/teste
// os dois arquivos que vão para o Space do Hugging Face (index.html e manifest.json), presos a esta versão
import {execSync} from 'node:child_process';
import {cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
const roda = (c, cwd) => execSync(c, {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']}).trim(),
  raiz = roda('git rev-parse --show-toplevel'),
  aqui = path.join(raiz, 'ferramentas/teste');
console.log(roda('npm run -s portal', raiz));
const w = path.join(mkdtempSync(path.join(tmpdir(), 'teste-')), 'w');
roda('git fetch -q origin pagina-teste', raiz);
roda(`git worktree add -f --detach "${w}" FETCH_HEAD`, raiz);
try {
  for (const n of readdirSync(w)) if (n !== '.git' && n !== 'README.md') rmSync(path.join(w, n), {recursive: true});
  cpSync(path.join(raiz, 'dist/portal'), w, {recursive: true});
  for (const n of [180, 512]) cpSync(path.join(aqui, `icone-${n}.png`), path.join(w, `icone-${n}.png`));
  roda('git add -A', w);
  const de = roda('git rev-parse --short HEAD', raiz);
  roda(`git commit -q --allow-empty -m "Visor Down montado para a página de teste (visual ${de})"`, w);
  roda('git push -q origin HEAD:refs/heads/pagina-teste', w);
  const BASE = `https://cdn.jsdelivr.net/gh/AlexandreGomes90/arena-ar@${roda('git rev-parse HEAD', w)}/`,
    sai = path.join(raiz, 'dist/teste');
  mkdirSync(sai, {recursive: true});
  writeFileSync(path.join(sai, 'index.html'), readFileSync(path.join(aqui, 'index.html'), 'utf8').replaceAll('{{BASE}}', BASE));
  writeFileSync(path.join(sai, 'manifest.json'), JSON.stringify({name: 'Visor Down', short_name: 'Visor Down', lang: 'pt-BR', start_url: './?lang=pt', scope: './', display: 'fullscreen', display_override: ['fullscreen', 'standalone'], orientation: 'landscape', background_color: '#113b3a', theme_color: '#113b3a', icons: [180, 512].map(n => ({src: `${BASE}icone-${n}.png`, sizes: `${n}x${n}`, type: 'image/png'}))}, null, 1));
  console.log(BASE);
} finally {
  roda(`git worktree remove --force "${w}"`, raiz);
}
