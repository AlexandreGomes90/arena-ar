// Dano no inimigo e no jogador
import {$} from './base.js?v=24';
import {P, E, liga} from './estado.js?v=24';
import {S, TIPO} from './ajustes.js?v=24';
import {REACAO} from './aparencia.js?v=24';
import {TX} from './textos.js?v=24';
import {tone, toca} from './som.js?v=24';
import {say, stow, menus} from './interface.js?v=24';
import {jolt} from './efeitos.js?v=24';
import {send} from './rede.js?v=24';

export function hurtBot(b, d, src, quiet, cab, parte, lado) {
  if (b.net) {
    if (d > 0 && !b.down && b.held !== false && performance.now() - b.at < 2500 && b.at) {
      send({t: 'h', d, b: src === 'tiro' ? 0 : 1});
      if (src !== 'tiro') S[src].efeito++;
    }
    return;
  }
  if (b.dead || d <= 0) return;
  const T = liga.tita && liga.tita.luta(b) ? liga.tita : null; // portal: a luta do Titã (portal/tita.js)
  if (T) d = T.dano(b, d, cab, parte, src);
  b.hp -= d;
  if (T && b.marca && b.hp < b.marca) b.hp = b.marca; // o tiro que passa da marca para nela: é ali que ele corre para se esconder
  b.vis = E.time;
  b.ferido = E.time;
  // Perna: manca. Braço: a pontaria piora. Titã e dupla de elite aguentam
  if (!TIPO[b.tipo].forte) {
    if (parte === 'perna') b.manca = E.time + 2.5;
    if (parte === 'braco') b.treme = E.time + 2.5;
  }
  // De onde veio o tiro, em relação à frente dele
  const de = Math.atan2(-(P.p.x - b.p.x), -(P.p.z - b.p.z)) - b.yaw;
  if (E.semCamera) b.g.flinch(Math.min(1, 0.35 + d / 60) * (TIPO[b.tipo].forte ? 0.3 : 1), cab ? 'cabeca' : parte, lado, de);
  else b.g.flinch(Math.min(1, d / 45) * (TIPO[b.tipo].forte ? 0.35 : 1));
  if (src !== 'tiro' && !quiet) S[src].efeito++;
  const preparava = b.arr > 0;
  if (b.hp <= 0) {
    b.dead = 3;
    b.hp = 0;
    b.mira = 0;
    if (E.semCamera) b.g.cai(cab ? 'cabeca' : parte, de);
    P.kills++;
    if (src !== 'tiro') S[src].abate++;
    if (E.car.on) E.car.kill(b, cab);
    else if (!liga.abate(b, cab)) liga.canto ? liga.canto(TX.fora(b.n)) : say(TX.fora(b.n));
    tone(300, 900, 0.2, 'triangle', 0.15);
  }
  // Dois tiros, uma explosão ou a queda dele interrompem o arremesso
  if (preparava && (b.dead || src !== 'tiro' || ++b.golpes >= 2)) liga.solta(b);
}
export function hurtMe(d, de) {
  if (de && d > 0 && !P.dead) {
    const a = Math.atan2(de.x - P.p.x, -(de.z - P.p.z)) + P.yaw;
    P.dir = [a, 1.1];
  }
  if (P.dead || P.safe > 0 || d <= 0) return;
  if (navigator.vibrate) navigator.vibrate(50);
  // O colete recebe primeiro
  const c = Math.min(P.colete || 0, d);
  P.colete = (P.colete || 0) - c;
  P.hp -= d - c;
  P.last = E.time;
  jolt(0.35 + d / 160);
  toca(REACAO.som.corpo, {vol: 0.75, tom: 0.8});
  $('hurt').style.opacity = 0.75;
  if (P.hp <= 0) {
    P.hp = 0;
    P.dead = 2.5;
    P.colete = 0;
    P.deaths++;
    stow();
    menus();
    say(TX.voltando, 2.3);
    if (E.car.on) E.car.down();
    else liga.queda();
  }
}
