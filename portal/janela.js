// Área que se vê de verdade. No iPhone, as barras do Safari abrem e fecham sem avisar, e a página continua achando que tem a tela toda.
// Aqui a página inteira é recortada para essa área: imagem, mira, botões e toque ficam sempre com o mesmo centro
import {$} from '../jogo/base.js?v=24';
import {E, liga} from '../jogo/estado.js?v=24';
import {size} from '../jogo/tela.js?v=24';

const vv = window.visualViewport,
  raiz = document.documentElement;
export const area = {w: innerWidth, h: innerHeight, x: 0, y: 0, botoes: 1};
liga.area = () => area;
const unidade = () => raiz.style.setProperty('--u', (Math.min(1.12, Math.max(0.78, area.h / 360)) * area.botoes).toFixed(3));
export function confere(forca) {
  const solto = vv && Math.abs(vv.scale - 1) < 0.01, // com a página ampliada, o que vale é a janela
    w = Math.round(solto ? vv.width : innerWidth),
    h = Math.round(solto ? vv.height : innerHeight),
    x = solto ? Math.round(vv.offsetLeft) : 0,
    y = solto ? Math.round(vv.offsetTop) : 0;
  if (!w || !h || (!forca && w === area.w && h === area.h && x === area.x && y === area.y)) return false;
  const mudou = forca || w !== area.w || h !== area.h;
  Object.assign(area, {w, h, x, y});
  for (const [k, v] of [['--w', w], ['--h', h], ['--x', x], ['--y', y]]) raiz.style.setProperty(k, v + 'px');
  unidade();
  if (mudou) size();
  return true;
}
export const tamanhoBotoes = v => {
  area.botoes = v;
  unidade();
};
// O iPhone avisa cedo demais ao girar: confere agora e mais algumas vezes
const logo = () => [0, 120, 350, 800, 1500].forEach(t => setTimeout(confere, t));
for (const n of ['resize', 'scroll']) if (vv) vv.addEventListener(n, () => confere());
for (const n of ['resize', 'orientationchange', 'pageshow', 'focus']) addEventListener(n, logo);
for (const n of ['visibilitychange', 'fullscreenchange']) document.addEventListener(n, logo);
// Barra que muda sem nenhum aviso
setInterval(confere, 500);
confere(true);

// ---- Tela cheia no toque, onde o navegador deixa. Dentro do portal, quem cuida disso é o próprio portal
const sozinha = self === top || window.PAGINA_TESTE,
  instalada = () => navigator.standalone === true || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches;
export const podeCheia = () => sozinha && !instalada() && !!raiz.requestFullscreen;
export function cheia() {
  if (E.entrada !== 'toque' || !podeCheia() || document.fullscreenElement) return;
  Promise.resolve(raiz.requestFullscreen({navigationUI: 'hide'}))
    .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
    .catch(() => {});
}
// iPhone não tem tela cheia em página: só pela Tela de Início. A dica aparece só na página de teste
export const iphone = /iPhone|iPod/.test(navigator.userAgent);
if ($('inicio')) $('inicio').hidden = !(window.PAGINA_TESTE && iphone && !instalada() && !raiz.requestFullscreen);
E.instalada = instalada();
