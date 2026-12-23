// Dano no inimigo e no jogador
import {$} from './base.js?v=20';
import {P, E, liga} from './estado.js?v=20';
import {S} from './ajustes.js?v=20';
import {tone, toca} from './som.js?v=20';
import {say, stow, menus} from './interface.js?v=20';
import {jolt} from './efeitos.js?v=20';
import {send} from './rede.js?v=20';

export function hurtBot(b, d, src, quiet, cab) {
  if (b.net) {
    if (d > 0 && !b.down && b.held !== false && performance.now() - b.at < 2500 && b.at) {
      send({t: 'h', d, b: src === 'tiro' ? 0 : 1});
      if (src !== 'tiro') S[src].efeito++;
    }
    return;
  }
  if (b.dead || d <= 0) return;
  if (b.escudo) {
    d *= 0.3;
    // Tiro no escudo soa e aparece diferente, e o jogo diz o que fazer
    if (!(E.time - (b.avisoEsc ?? -9) < 3)) {
      b.avisoEsc = E.time;
      say('Titã com escudo: derrube os reforços', 1.8);
    }
    tone(2100, 1500, 0.07, 'triangle', 0.09);
  }
  b.hp -= d;
  b.vis = E.time;
  b.g.flinch(Math.min(1, d / 45) * (b.tipo === 'chefe' ? 0.35 : 1));
  if (src !== 'tiro' && !quiet) S[src].efeito++;
  const preparava = b.arr > 0;
  if (b.hp <= 0) {
    b.dead = 3;
    b.hp = 0;
    b.mira = 0;
    P.kills++;
    if (src !== 'tiro') S[src].abate++;
    if (E.car.on) E.car.kill(b, cab);
    else if (!liga.abate(b, cab)) say(b.n + ' eliminado');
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
  toca('corpo', {vol: 0.75, tom: 0.8});
  $('hurt').style.opacity = 0.75;
  if (P.hp <= 0) {
    P.hp = 0;
    P.dead = 2.5;
    P.colete = 0;
    P.deaths++;
    stow();
    menus();
    say('Você caiu. Voltando em instantes', 2.3);
    if (E.car.on) E.car.down();
    else liga.queda();
  }
}
