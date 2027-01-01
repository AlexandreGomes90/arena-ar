// Trocar, recarregar e atirar
import * as T from 'three';
import {clarao} from '../cenario.js?v=24';
import {$, V} from './base.js?v=24';
import {E, P, things, bots, xr, liga} from './estado.js?v=24';
import {ARM, PARTE, mags, paiol, enche} from './ajustes.js?v=24';
import {TX} from './textos.js?v=24';
import {REACAO} from './aparencia.js?v=24';
import {scene, cam, mat} from './cena.js?v=24';
import {fp} from './carga.js?v=24';
import {tone, toca} from './som.js?v=24';
import {rayBox, raioParte, wallDist, inSmoke} from './colisao.js?v=24';
import {say, stow} from './interface.js?v=24';
import {line, bang, spark, jolt, acerto, batida} from './efeitos.js?v=24';
import {gun, views, muzzle, thumbs} from './modelos.js?v=24';
import {casca, furo} from './lugares.js?v=24';
import {send, tell} from './rede.js?v=24';
import {boxHit} from './reconhecimento.js?v=24';
import {hurtBot} from './dano.js?v=24';

export function pick(i) {
  if (E.duel && ARM[i].gl) i = 2;
  if (E.car.on && !E.car.libera(i)) return say(TX.trancada(ARM[i].n, E.car.quando(i)), 1.6);
  if (E.car.on && E.car.so !== null && i !== E.car.so) {
    if (i !== E.cur) return say(TX.soArma(ARM[E.car.so].n), 1.6);
  }
  if (E.nade) stow();
  if (i !== E.cur) E.prev2 = E.cur;
  E.cur = i;
  P.rel = 0;
  P.cool = 0.35;
  fp.show(ARM[i].id);
  views.forEach((v, k) => (v.visible = k === i));
  $('wep').querySelector('img').src = thumbs[i];
  $('wep').querySelector('span').textContent = ARM[i].n;
  $('wep').setAttribute('aria-label', TX.ajudaArma(ARM[i].n));
  tone(500, 300, 0.08, 'square', 0.04);
}
const ATRASO = 0.6;
// Quantas vezes ainda explica a recarga ativa. No portal são duas ao todo, e não duas por visita
let dica = 2;
const guardaDica = v => {
  if (!E.semCamera) return;
  try {
    if (v === undefined) dica = Math.min(dica, +(localStorage.getItem('visor-recarga') ?? 2));
    else localStorage.setItem('visor-recarga', Math.max(0, v));
  } catch (e) {}
};
// Recarga em duas partes: tirar e pôr. Na escopeta, cartucho e bomba
const RECARGA = [
  ['tirarp', 'porp'],
  ['tirar', 'por'],
  ['tirar', 'por'],
  ['cartucho', 'bomba'],
  ['tirar', 'por'],
  ['cartucho', 'por'],
];
// Recarga ativa: uma faixa perto da metade. Tocar no botão da arma dentro dela termina na hora; fora, atrasa. Uma tentativa por recarga
export const naFaixa = () => {
  const t = P.relT - P.rel;
  return !!P.rel && !P.relF && t >= P.relZ[0] && t <= P.relZ[1];
};
export function ativa() {
  // Dois toques seguidos para recarregar não podem contar como erro
  if (!P.rel || P.relF || P.relT - P.rel < 0.25) return;
  const ok = naFaixa();
  P.relF = 1;
  if (!ok) {
    P.rel += ATRASO;
    P.relT += ATRASO;
    fp.atrasa(ATRASO);
    tone(210, 120, 0.16, 'square', 0.06);
    return;
  }
  dica = 0;
  guardaDica(0);
  P.rel = 0;
  P.relOk = 0.35;
  enche(E.cur);
  P.cool = Math.min(P.cool, 0.08);
  fp.cancel();
  toca(RECARGA[E.cur][1], {vol: 0.8}) || tone(2600, 500, 0.06, '', 0.25, 0, true);
  tone(1100, 1500, 0.07, 'triangle', 0.08);
}
export function reload() {
  const w = ARM[E.cur];
  if (P.rel) return ativa();
  if (paiol.n === 0) return mags[E.cur] || say(TX.semBalas, 0.8);
  if (mags[E.cur] < w.m) {
    const r = w.r * E.mod.recarga;
    P.rel = P.relT = r;
    P.relF = P.relOk = 0;
    const l = (!E.duel && E.car.on && E.car.nivel.faixa) || 0.28,
      m = r * (0.45 + Math.random() * 0.12);
    P.relZ = [m - l / 2, m + l / 2];
    fp.reload(r);
    guardaDica();
    if (dica-- > 0) say(TX.recarga(E.entrada === 'mouse'), 2);
    guardaDica(dica);
    const i = E.cur;
    setTimeout(() => P.rel && (toca(RECARGA[i][0], {vol: 0.6}) || tone(1800, 600, 0.05, '', 0.18, 0, true)), r * 280);
    setTimeout(() => P.rel && (toca(RECARGA[i][1], {vol: 0.7}) || tone(2600, 500, 0.06, '', 0.25, 0, true)), r * 690);
  }
}
const muzzleAt = () => {
  const m = fp.muzzle(V());
  return m
    ? V(m.x, m.y, 0.5).unproject(cam).sub(P.p).normalize().multiplyScalar(0.7).add(P.p)
    : P.p.clone().addScaledVector(cam.getWorldDirection(V()), 0.5);
};
const ALC = 32;
export function shoot() {
  const w = ARM[E.cur];
  if (P.dead || P.rel || P.cool > 0 || E.aim || (!w.a && !P.trig)) return;
  if (liga.pronta && !liga.pronta()) return; // no portal, correndo a arma está abaixada
  P.trig = false;
  if (!mags[E.cur]) return reload();
  // No portal, o resto do quadro conta para o próximo tiro: sem isso, monitor de 144 Hz atirava mais que um de 60
  P.cool = w.c * E.mod.cadencia + (E.semCamera && P.cool > -0.05 ? P.cool : 0);
  P.safe = 0;
  mags[E.cur]--;
  gun.kick = 1;
  muzzle.material.opacity = 1;
  muzzle.material.rotation = Math.random() * 6;
  const d = cam.getWorldDirection(V()),
    o = P.p.clone(),
    from = muzzleAt();
  fp.fire();
  clarao(0, from, w.d > 50 || w.p > 1 || w.gl ? 9 : 5);
  // No portal, o tremor se vê: 1 ponto na tela nas leves e 4 nas pesadas, por um instante. Mirando, menos
  jolt((w.d > 50 || w.p > 1 || w.gl ? (E.semCamera ? 0.55 : 0.3) : E.semCamera ? 0.3 : 0.09) * (E.semCamera ? 1 - 0.35 * fp.ads : 1));
  bang(E.cur, 1, 0);
  if (E.cur === 3) toca('bomba', {vol: 0.4, atraso: 0.26});
  else if (!w.gl) toca('capsula', {vol: 0.16, pan: 0.35, atraso: E.cur === 4 ? 0.8 : 0.42, varia: 0.12});
  if (w.gl) {
    const g = new T.Mesh(
      new T.SphereGeometry(0.05, 14, 10),
      mat(0xff5a3c, {emissive: 0xff5a3c, emissiveIntensity: 0.5}),
    );
    scene.add(g);
    {
      const n = {
        k: 'ex',
        p: o.clone().addScaledVector(d, 0.35),
        v: d
          .clone()
          .multiplyScalar(13)
          .add(V(0, 1, 0)),
        g,
        t: 0,
        impact: 1,
      };
      things.push(n);
      tell(n);
    }
    if (!mags[E.cur]) reload();
    return;
  }

  const fi = liga.firmeza ? liga.firmeza() : null, // no portal: agachado firma, no ar espalha
    zs = w.s * (1 - 0.6 * fp.ads) * (fi ? fi.k : 1) + (fi ? fi.mais : 0),
    corpos = new Map(), // partes do corpo de cada inimigo neste tiro
    got = new Map(),
    ends = [];
  let blocked = false,
    noAr = false, // acertou a granada do inimigo
    bateu = false;
  for (let i = 0; i < w.p; i++) {
    const q = d
      .clone()
      .add(
        V(
          (Math.random() - 0.5) * 2 * zs,
          (Math.random() - 0.5) * 2 * zs,
          (Math.random() - 0.5) * 2 * zs,
        ),
      )
      .normalize();
    const gente = xr.on && liga.tapa ? liga.tapa(o, q) : Infinity;
    let far = Math.min(wallDist(o, q, ALC), casca(o, q), gente, ALC),
      who = null,
      head = false,
      zona = '',
      lado = '';
    for (const b of bots)
      if (!b.dead && !b.fora) {
        if (b.net) {
          const u = boxHit(o, q, b);
          if (u && u[0] < far) {
            far = u[0];
            who = b;
            head = u[1];
          }
          continue;
        }
        // Longe da linha do tiro: nem calcula as partes
        const K = b.hk || 1,
          c = V(b.p.x, 0.95 * K, b.p.z).sub(o),
          ao = c.dot(q);
        if (ao < -1 || c.lengthSq() - ao * ao > 2.2) continue;
        const partes = corpos.get(b) || b.g.corpo();
        corpos.set(b, partes);
        for (const [parte, de, ate, r, s] of partes) {
          const u = raioParte(o, q, de, ate, r, far);
          if (u < far) {
            far = u;
            who = b;
            zona = parte;
            lado = s;
          }
        }
        // Mochila, chaminés e tubo também são ele: valem como tronco. A armadura só conta se o tiro não pegou o corpo, para não roubar tiro na cabeça
        if (who !== b && b.g.placa) {
          const u = b.g.placa(o, q, far);
          if (u < far) {
            far = u;
            who = b;
            zona = 'tronco';
            lado = '';
          }
        }
        head = who === b ? zona === 'cabeca' : head;
      }
    for (const m of things)
      if (m.k === 'mi') {
        const r = 0.16,
          p = m.p,
          t = rayBox(o, q, [p.x - r, p.y - 0.05, p.z - r, p.x + r, p.y + 0.18, p.z + r], ALC);
        if (t < far) {
          far = t;
          who = m;
        }
      } else if (m.k === 'gb') {
        const r = 0.2,
          p = m.p,
          t = rayBox(o, q, [p.x - r, p.y - r, p.z - r, p.x + r, p.y + r, p.z + r], ALC);
        if (t < far) {
          far = t;
          who = m;
        }
      }
    const end = o.clone().addScaledVector(q, far);
    line(from, end, 0xffe2b0, 0.05, 0.004);
    ends.push(end);
    if (!who && far === gente) continue; // parou em alguém de verdade: nenhuma marca sobre a pessoa
    if (!who) {
      if (far < ALC) {
        const feito = E.lugar && E.mode === 'sala' ? furo(end, q, null, bateu ? 1 : 4) : '';
        if (feito !== 'agua' && feito !== 'madeira') spark(end, 4, 0xffd9a0);
        if (!bateu) batida(feito, far);
        bateu = true;
      } else if (xr.on) {
        // Na câmera, a marca só aparece onde o lugar foi lido: chão ou obstáculo
        const s = liga.superficie(o, q);
        if (s) {
          spark(s.p, 4, 0xffd9a0);
          furo(s.p, q, s, bateu ? 1 : 4);
          if (!bateu) toca('parede', {vol: 0.4, dist: s.p.distanceTo(o), atraso: 0.03});
          bateu = true;
        }
      }
      continue;
    }
    if (inSmoke(o, end)) {
      blocked = true;
      continue;
    }
    if (who.k) {
      who.boom = true;
      if (who.k === 'gb') noAr = true;
      continue;
    }
    acerto(end, q);
    {
      const q = got.get(who) || [0, 0, ''];
      got.set(who, [q[0] + w.d * (who.net ? (head ? 2 : 1) : PARTE[zona] * E.mod.dano * (head ? E.mod.critico : 1)), q[1] || head, head ? 'cabeca' : zona, lado]);
    }
  }
  if (!E.duel && E.car.on) E.car.shot(1, got.size || noAr ? 1 : 0, [...got.values()].some(q => q[1]));
  if (E.duel) send({t: 's', w: E.cur});
  if (blocked && !got.size) say(TX.fumaca, 0.8);
  if (got.size) {
    $('cross').className = 'hit';
    setTimeout(() => ($('cross').className = ''), 90);
    let cabeca = false;
    for (const [b, [, h]] of got) {
      const q = b.net ? b.c : b.p;
      cabeca = cabeca || h;
      toca(h ? REACAO.som.cabeca : REACAO.som.corpo, {vol: h ? 0.7 : 0.6, dist: Math.hypot(q.x - P.p.x, q.z - P.p.z)});
    }
    // Aviso de acerto: dois toques agudos quando é na cabeça
    if (cabeca) {
      tone(1700, 1750, 0.05, 'square', 0.05);
      tone(2500, 2550, 0.12, 'triangle', 0.09);
    } else tone(900, 1300, 0.05, 'square', 0.04);
    got.forEach(([v, h, z, s], b) => hurtBot(b, v, 'tiro', 0, h, z, s));
  }
  if (!mags[E.cur]) reload();
}
