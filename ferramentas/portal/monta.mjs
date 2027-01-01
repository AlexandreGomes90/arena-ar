// Monta a versão do portal em dist/portal, a partir do mesmo código do jogo: npm run portal
import {build} from 'esbuild';
import {cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const raiz = fileURLToPath(new URL('../..', import.meta.url)),
  sai = path.join(raiz, 'dist/portal'),
  le = f => readFileSync(path.join(raiz, f), 'utf8');
rmSync(sai, {recursive: true, force: true});
mkdirSync(sai, {recursive: true});

// 1. Código: um arquivo só. O que está em portal/vazios toma o lugar do arquivo de mesmo nome em jogo/
const troca = {
  name: 'portal',
  setup(b) {
    b.onResolve({filter: /\?v=\d+$/}, a => {
      const f = path.resolve(a.resolveDir, a.path.replace(/\?v=\d+$/, '')),
        nome = path.basename(f);
      // Mãos, arma e corpo dos inimigos: o portal tem os seus, e o jogo com câmera segue com os de fp/
      if (path.dirname(f) === path.join(raiz, 'fp')) return {path: path.join(raiz, 'portal', nome)};
      if (path.dirname(f) !== path.join(raiz, 'jogo')) return {path: f};
      // A troca pode partir do original: quem está em portal/ e pede o arquivo de mesmo nome recebe o do jogo
      if (['painel.js', 'aparencia.js', 'textos.js'].includes(nome) && a.importer !== path.join(raiz, 'portal', nome)) return {path: path.join(raiz, 'portal', nome)};
      const vazio = path.join(raiz, 'portal/vazios', nome);
      return {path: existsSync(vazio) ? vazio : f};
    });
  },
};
const r = await build({
  entryPoints: [path.join(raiz, 'portal/entrada.js')],
  outfile: path.join(sai, 'jogo.js'),
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  charset: 'utf8',
  legalComments: 'none', // as licenças vão em licenses.txt
  metafile: true,
  plugins: [troca],
  logLevel: 'warning',
});
const usados = Object.keys(r.metafile.inputs),
  proibido = usados.filter(f => /olho|sala\.js|nuvem|medida|mqtt|jogo\/(camera|duelo|turma|canal|rede|reconhecimento|calibracao|pessoas|ambiente)\.js/.test(f) && !f.startsWith('portal/'));
if (proibido.length) throw Error('Entrou o que devia ficar fora: ' + proibido.join(', '));

// 2. Página: o painel da partida e os estilos saem do index.html, para não existirem duas cópias
const index = le('index.html'),
  corta = (de, ate) => {
    const a = index.indexOf(de),
      b = index.indexOf(ate, a);
    if (a < 0 || b < 0) throw Error('Não achei no index.html: ' + de);
    return index.slice(a, b);
  },
  FORA = /#(video|xrc|cal|sala|turma|tplaca|tespera|tip|warn|out)\b/,
  // Regra por regra, sem a parte da câmera e da rede
  estilos = [...index.matchAll(/<style>([\s\S]*?)<\/style>/g)]
    .map(m => m[1])
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/([^{}]+)\{([^{}]*)\}/g, (t, s) => {
      const fica = s.split(',').filter(q => !FORA.test(q));
      return fica.length === s.split(',').length ? t : fica.length ? `${fica.join(',')}{${t.slice(s.length + 1)}` : '';
    }),
  partida = corta('<div id="view">', '<style>\n#start')
    .split('\n')
    .filter(l => !/id="(cal|tplaca)"/.test(l))
    .join('\n')
    .replace('id="life" role="img" aria-label="Vida"', 'id="life" role="img" data-l="vida"')
    .replace('aria-label="Radar"', 'data-l="radar"')
    .replace('aria-label="Ajustar"', 'data-l="pausar"')
    .replace('aria-label="Mirar"', 'data-l="mirar"')
    .replace('aria-label="Lançar granada. Segure para trocar"', 'data-l="granada"')
    .replace('<button id="gren"', '<button id="tiro" data-l="atirar"><svg viewBox="0 0 32 32" fill="currentColor"><path d="M13 28V13c0-4 1-8 3-10 2 2 3 6 3 10v15zM7 28v-9c0-3 1-5 2-6 1 1 2 3 2 6v9zM21 28v-9c0-3 1-5 2-6 1 1 2 3 2 6v9z"/></svg></button>\n  <button id="recarrega" data-l="recarregar"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M26 16a10 10 0 1 1-3-7.1M24 4v6h-6"/></svg></button>\n  <button id="agacha" data-l="agachar" aria-pressed="false"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="19" cy="6.5" r="2.6" fill="currentColor" stroke="none"/><path d="M17 12l-5 6 7 3-2 7M12 18l-5 3v6M17 12l6 5"/></svg></button>\n  <button id="pula" data-l="pular"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="17" cy="5" r="2.6" fill="currentColor" stroke="none"/><path d="M16 10v8l5 4M16 18l-5 4M9 11l7 1 6-3M10 28h12"/></svg></button>\n  <div id="licao" hidden></div>\n  <div id="abates" aria-live="polite"></div>\n  <button id="gren"')
    .replace('<div id="stick">', '<div id="teclas" hidden></div>\n  <div id="escolha" hidden></div>\n  <div id="stick">'),
  virar = corta('<div id="turn"', '<section id="panel"').replace(/<h2>.*?<\/h2><p>.*?<\/p>/, '<h2 data-t="vire"></h2><p data-t="vire2"></p>');
// Código novo, endereço novo: ninguém fica com o arquivo antigo guardado
const codigo = createHash('sha256').update(readFileSync(path.join(sai, 'jogo.js'))).digest('hex').slice(0, 8);
// A página nasce em inglês, com os textos de portal/textos.js: o que aparece antes de o jogo carregar já vem certo
const {TEXTOS} = await import('../../portal/textos.js'),
  texto = k => TEXTOS.en.pagina[k] ?? (() => { throw Error('Sem texto: ' + k); })();
writeFileSync(
  path.join(sai, 'index.html'),
  le('portal/pagina.html').replace('{{estilos}}', () => estilos).replace('{{partida}}', () => partida).replace('{{virar}}', () => virar).replace('{{codigo}}', codigo)
    .replace('{{erro}}', () => JSON.stringify({en: TEXTOS.en.pagina.erro, pt: TEXTOS.pt.pagina.erro}))
    .replace(/(data-t="(\w+)"[^>]*>)</g, (t, a, k) => a + texto(k) + '<')
    .replace(/data-l="(\w+)"/g, (t, k) => `${t} aria-label="${texto(k)}"`),
);

// 3. Arquivos que o jogo baixa
const copia = (pasta, f, para = pasta) => {
  mkdirSync(path.join(sai, para), {recursive: true});
  for (const n of readdirSync(path.join(raiz, pasta))) if (f.test(n)) cpSync(path.join(raiz, pasta, n), path.join(sai, para, n));
};
const {CORPO} = await import('../../portal/aparencia.js'); // só o corpo em uso vai no pacote
copia('m2', CORPO === 'soldado' ? /\.glb$/ : /^(?!soldado\.glb).*\.glb$/);
copia('fp', /^(?!rpg|rifle_ak|lancador).*\.glb$/);
copia('portal/fp', /\.glb$/, 'fp');
cpSync(path.join(raiz, 'fp/rifle_ak.glb'), path.join(sai, 'fp/rifle.glb'));
copia('sons', /\.wav$/);
copia('locais', /^(?!sinais).*\.(bin|jpg|png)$/);
copia('locais/t', /\.jpg$/);
// Locais refeitos só para o portal entram por cima dos originais
copia('portal/locais', /\.(bin|jpg|webp)$/, 'locais');
mkdirSync(path.join(sai, 'fontes'));
for (const [p, n, q] of [['barlow', 'barlow', [400, 600]], ['barlow-semi-condensed', 'barlow-semi', [600, 700]]])
  for (const k of q) cpSync(path.join(raiz, `node_modules/@fontsource/${p}/files/${p}-latin-${k}-normal.woff2`), path.join(sai, `fontes/${n}-${k}.woff2`));

// 4. Licenças que exigem aviso junto do jogo
const rocketbox = le('fp/CREDITOS.md').match(/Copyright \(c\) 2020 Microsoft[\s\S]*?SOFTWARE\.\n/)[0];
writeFileSync(
  path.join(sai, 'licenses.txt'),
  [
    le('portal/licencas.txt'),
    '\n## Microsoft Rocketbox: MIT License\n',
    rocketbox,
    '\n## three.js: MIT License\n',
    le('node_modules/three/LICENSE'),
    '\n## Barlow e Barlow Semi Condensed\n',
    le('node_modules/@fontsource/barlow/LICENSE'),
  ].join('\n'),
);

// 5. Conferência dos limites
let n = 0,
  bytes = 0;
const anda = d => {
  for (const f of readdirSync(d)) {
    const p = path.join(d, f),
      s = statSync(p);
    if (s.isDirectory()) anda(p);
    else n++, (bytes += s.size);
  }
};
anda(sai);
console.log(`dist/portal: ${n} arquivos, ${(bytes / 1048576).toFixed(1)} MB, código ${Math.round(statSync(path.join(sai, 'jogo.js')).size / 1024)} KB`);
if (bytes > 20 * 1048576) throw Error('Passou de 20 MB');
