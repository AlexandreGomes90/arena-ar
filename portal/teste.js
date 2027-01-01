// Só na página de teste (window.PAGINA_TESTE): quadros por segundo no canto, com o tamanho da tela e o corte de qualidade
import {$} from '../jogo/base.js?v=24';
import {E} from '../jogo/estado.js?v=24';
import {ritmo} from '../jogo/tela.js?v=24';
import {R} from '../jogo/cena.js?v=24';
import {area} from './janela.js?v=24';
if (window.PAGINA_TESTE) {
  const e = $('fps');
  let n = 0,
    de = performance.now();
  e.hidden = false;
  const conta = t => {
    requestAnimationFrame(conta);
    n++;
    if (t - de < 500) return;
    const q = Math.round((n * 1000) / (t - de));
    n = 0;
    de = t;
    e.textContent = `${q} qps${E.run ? ` · ${area.w}x${area.h} · ${R.getPixelRatio().toFixed(1)}x · corte ${ritmo.nv}` : ''}`;
  };
  requestAnimationFrame(conta);
}
