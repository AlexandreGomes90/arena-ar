// O que acontece a cada quadro
import {stepClarao, claraoEm} from '../cenario.js?v=24';
import {$, V, clamp, eye, chest} from './base.js?v=24';
import {E, P, things, bots, xr, liga} from './estado.js?v=24';
import {C, ARM, TIPO, mags, paiol, enche, refill} from './ajustes.js?v=24';
import {TX} from './textos.js?v=24';
import {R, scene, cam, proj} from './cena.js?v=24';
import {fp} from './carga.js?v=24';
import {tone} from './som.js?v=24';
import {passo} from './efeitos.js?v=24';
import {clear, inSmoke, push} from './colisao.js?v=24';
import {say, last, put, paused} from './interface.js?v=24';
import {gun, views, held} from './modelos.js?v=24';
import {furos} from './lugares.js?v=24';
import {net} from './rede.js?v=24';
import {olho, glance, boxHit} from './reconhecimento.js?v=24';
import {shoot, naFaixa} from './armas.js?v=24';
import {olhaPessoas} from './pessoas.js?v=24';
import {campo, luz, readEnv} from './ambiente.js?v=24';
import {inf, preview, stepThings} from './granadas.js?v=24';
import {guarda, mede, esperando} from './aquece.js?v=24';
import {stepItens, hudItens, campoItens} from './itens.js?v=24';
import {ponto, stepPonto} from './ponto.js?v=24';
import {stepBots, lz} from './inimigos.js?v=24';
import {lensFx, pose, ritmo} from './camera.js?v=24';
import {netTick} from './duelo.js?v=24';
import {home} from './fluxo.js?v=24';
import {preparo, sozinho} from './calibracao.js?v=24';

export function step(dt) {
  E.time += dt;
  P.safe = Math.max(0, (P.safe || 0) - dt);
  P.cool -= dt;
  P.gcool -= dt;
  P.blind = Math.max(0, P.blind - dt);
  if (P.rel) {
    P.rel -= dt;
    if (P.rel <= 0) {
      P.rel = 0;
      enche(E.cur);
    }
  }
  if (P.dead) {
    P.dead -= dt;
    if (P.dead <= 0) {
      P.dead = 0;
      P.hp = 100;
      if (E.duel) {
        P.safe = 2;
        say(TX.protegido, 2);
      }
      if (paiol.n === null) ARM.forEach((a, i) => (mags[i] = a.m));
      home();
      refill();
    }
  } else {
    const s = Math.sin(P.yaw),
      c = Math.cos(P.yaw);
    if (liga.toque) liga.toque(dt);
    const corpo = liga.anda && liga.anda(dt), // no portal, portal/corpo.js cuida de andar, correr, agachar e pular
      an = C.andar * E.mod.andar * (E.lugar && E.mode === 'sala' ? 2.15 : 1);
    if (!corpo) {
      P.p.x += (E.mv.x * c + E.mv.y * s) * an * dt;
      P.p.z += (-E.mv.x * s + E.mv.y * c) * an * dt;
    }
    if (!corpo && E.mode === 'sala' && E.lugar) {
      P.passo = (P.passo || 0) + Math.hypot(E.mv.x, E.mv.y) * an * dt;
      P.andou = ((P.andou || 0) + Math.hypot(E.mv.x, E.mv.y) * an * dt) % 2500;
      if (P.passo > 1.25) {
        P.passo = 0;
        passo(0.14) || tone(E.lugar.h.chuva ? 1900 : 900, 160, 0.09, '', 0.05, 0, true);
      }
    }
    if (!corpo && E.mode === 'sala') push(P.p, 0.28);
    if (P.hp < 100 && E.time - P.last > (E.car.on ? 5 : 4))
      P.hp = Math.min(100, P.hp + (E.car.on ? 7 : 12) * dt);
    if (E.firing) shoot();
  }
  stepBots(dt);
  stepThings(dt);
  stepPonto(dt);
  stepItens(dt, cam.getWorldDirection(V()));
  E.lzT -= dt;
  lz.visible = E.lzT > 0;
  E.frameN++;
  if (P.dir) P.dir[1] -= dt;
}
const longe = () => (xr.on && !E.duel ? Math.hypot(P.p.x - campo.base[0], P.p.z - campo.base[1]) : 0);
const rc = $('radar').getContext('2d');
function radar() {
  const c = rc,
    r = 92;
  c.clearRect(0, 0, 184, 184);
  c.save();
  c.translate(r, r);
  c.strokeStyle = '#ffffff40';
  c.lineWidth = 2;
  for (const k of [42, 84]) {
    c.beginPath();
    c.arc(0, 0, k, 0, 7);
    c.stroke();
  }
  c.fillStyle = '#fff';
  c.beginPath();
  c.moveTo(0, -9);
  c.lineTo(7, 7);
  c.lineTo(-7, 7);
  c.fill();
  const dot = (x, z, col, sq) => {
    const dx = x - P.p.x,
      dz = z - P.p.z,
      s = Math.sin(P.yaw),
      k = Math.cos(P.yaw);
    let X = (dx * k - dz * s) * 12,
      Y = (dx * s + dz * k) * 12,
      l = Math.hypot(X, Y);
    if (l > 82) {
      X *= 82 / l;
      Y *= 82 / l;
    }
    c.fillStyle = col;
    c.beginPath();
    sq ? c.rect(X - 5, Y - 5, 10, 10) : c.arc(X, Y, 6, 0, 7);
    c.fill();
  };
  bots.forEach(b => b.dead || b.fora || dot(b.p.x, b.p.z, '#ff5a3c'));
  things.forEach(o => {
    if (o.k === 'mi' && !o.rem) dot(o.p.x, o.p.z, '#ffc23d', 1);
    if (o.k === 'gb') dot(o.p.x, o.p.z, '#fff', 1);
    if (o.on > 0) dot(o.p.x, o.p.z, o.rem ? '#ff5a3c' : '#57e0c8');
  });
  // Longe de onde começou: o ponto amarelo mostra o caminho de volta
  if (longe() > 2) dot(campo.base[0], campo.base[1], '#ffc23d');
  if (ponto.on) dot(ponto.p.x, ponto.p.z, '#57e0c8', 1);
  if (campoItens.item) dot(campoItens.item.p.x, campoItens.item.p.z, '#4fd07a', 1);
  c.restore();
}
export function hud(dt) {
  $('hpb').style.transform = `scaleX(${P.hp / 100})`;
  put(
    'kd',
    E.duel
      ? `${P.kills} × ${P.deaths}`
      : E.car.on
        ? E.car.hud()
        : E.turma
          ? E.turma.hud()
          : TX.contagem(P.kills),
  );
  {
    const t = P.rel ? '...' : String(mags[E.cur]),
      u = P.rel ? TX.recarregando : paiol.n === null ? TX.pente(ARM[E.cur].m) : '+ ' + paiol.n;
    if (last.am !== t + u) {
      last.am = t + u;
      $('ammo').firstChild.data = t;
      $('ammo').lastChild.textContent = u;
      $('ammo').classList.toggle('conta', paiol.n !== null);
      $('ammo').classList.toggle('pouca', paiol.n !== null && mags[E.cur] + paiol.n <= 15);
    }
  }
  $('hurt').style.opacity = Math.max(P.dead ? 0.6 : 0, $('hurt').style.opacity - dt * 2);
  $('flash').style.background = C.escuro ? '#06100f' : '#fff';
  $('flash').style.opacity = P.blind
    ? Math.min(0.97, (P.blindK || 1) * 1.3) * Math.min(1, (P.blind / P.blindMax) * 1.7)
    : 0;
  if (!P.blind) P.blindK = 0;
  {
    const w = P.gcool > 0 ? clamp(P.gcool / (P.gmax || 1), 0, 1) : 0,
      b = $('gren');
    b.style.setProperty('--c', w.toFixed(2));
    b.classList.toggle('wait', w > 0);
  }
  {
    const r = P.rel && !P.dead;
    P.relOk = Math.max(0, (P.relOk || 0) - dt);
    $('rec').hidden = !r;
    if (r) {
      const e = $('rec'),
        z = P.relZ.map(v => (v / P.relT) * 100);
      e.firstElementChild.style.cssText = `left:${z[0].toFixed(1)}%;width:${(z[1] - z[0]).toFixed(1)}%`;
      e.lastElementChild.style.left = clamp((1 - P.rel / P.relT) * 100, 0, 100).toFixed(1) + '%';
      e.classList.toggle('errou', !!P.relF);
    }
    $('wep').classList.toggle('agora', naFaixa() && !(E.semCamera && E.entrada === 'toque')); // no toque do portal, quem acende é o botão de recarregar
    $('wep').classList.toggle('ok', P.relOk > 0);
  }
  if (E.duel)
    $('cross').classList.toggle(
      'on',
      !!E.foe && !E.foe.dead && !!boxHit(P.p, cam.getWorldDirection(V()), E.foe),
    );
  {
    const f = $('fix'),
      t = olho.err
        ? 'O reconhecimento não abriu: ' + olho.err
        : !olho.ok
          ? 'Carregando o reconhecimento'
          : net.foe && E.foe && E.foe.cand && E.foe.held === false
            ? 'O rival largou o celular'
            : net.foe && E.foe && E.foe.down
              ? 'Rival fora por instantes. Espere ele voltar'
            : '';
    f.hidden = !E.duel || !t;
    if (f.textContent !== t) f.textContent = t;
  }
  for (const b of bots) {
    proj.set(b.p.x, 2.02 * (b.hk || 1), b.p.z).project(cam);
    const v =
      !b.net &&
      !b.dead &&
      !b.fora &&
      proj.z < 1 &&
      Math.abs(proj.x) < 1.1 &&
      clear(P.p, eye(b)) &&
      !inSmoke(P.p, chest(b));
    const vv = v && (E.time - (b.vis ?? -9) < 2.2 || b.st) && !TIPO[b.tipo]?.forte;
    b.el.style.display = vv ? '' : 'none';
    if (vv) {
      b.el.style.transform = `translate(${((proj.x + 1) / 2) * (liga.area ? liga.area().w : innerWidth)}px,${((1 - proj.y) / 2) * (liga.area ? liga.area().h : innerHeight)}px) translate(-50%,-100%)`;
      b.el.querySelector('b').style.width = (b.hp / (b.max || 100)) * 100 + '%';
      const s = b.el.lastElementChild;
      if (s.textContent !== b.st) s.textContent = b.st;
    }
  }
  radar();
  hudItens();
  if (liga.hudToque) liga.hudToque();
  {
    const o = P.dir && P.dir[1] > 0 ? Math.min(1, P.dir[1] * 2) : 0,
      e = $('dir');
    if (o) e.style.transform = `rotate(${P.dir[0]}rad)`;
    e.style.opacity = o;
  }
  {
    const e = $('gren').lastElementChild,
      t = E.duel || inf() ? '' : String(P.stock[E.gk]);
    if (e.tagName === 'SPAN' && e.textContent !== t) e.textContent = t;
  }
}
export function draw(dt) {
  stepClarao(dt);
  if (E.mode === 'sala' && E.lugar && !E.duel) {
    E.lugar.step(dt, P.p);
    const c = E.lugar.light(P.p.x, P.p.z),
      e = E.lugar.h.exp * 1.15,
      f = v => {
        v *= e;
        return v / (1 + v);
      };
    fp.ambient(f(c[0]), f(c[1]), f(c[2]));
  }
  for (const m of furos)
    if (m.visible) {
      m.t -= dt;
      m.material.opacity = Math.min(1, m.t / 1.5);
      if (m.t <= 0) m.visible = false;
    }
  fp.aim(E.aimOn && !P.rel && !P.dead);
  lensFx(dt);
  if (xr.on) P.p.copy(cam.position);
  else cam.position.copy(P.p);
  if (xr.on) {
  } else if (E.mode === 'ar') pose();
  else {
    if (P.dead) cam.position.y = 0.5;
    cam.rotation.set(P.pitch, P.yaw, 0);
  }
  gun.kick = Math.max(0, (gun.kick || 0) - dt * 7);
  const th = 1 / cam.projectionMatrix.elements[5];
  gun.position.set(
    0.42 * th * cam.aspect * (E.duel ? 0.5 : 0.34),
    -0.42 * th * 0.6 - (P.rel ? 0.09 : 0),
    -0.42 + gun.kick * 0.05,
  );
  gun.rotation.y = 0.14;
  gun.scale.setScalar(E.duel ? 0.72 : 1);
  held.visible = !!(E.nade || E.aim);
  views.forEach((v, k) => (v.visible = !E.nade && !E.aim && k === E.cur));
  gun.rotation.x = gun.kick * 0.09 - (P.rel ? 0.5 : 0);
  cam.updateMatrixWorld();
  preview();
  const hold = E.cal === null && !P.dead;
  gun.visible = false;
  if (hold)
    fp.step(
      dt,
      cam.quaternion,
      cam.aspect,
      E.mode === 'ar' ? E.walkE : Math.min(1, Math.hypot(E.mv.x, E.mv.y) * 0.7),
      E.mode === 'ar' ? null : liga.passada && E.lugar ? liga.passada() : {x: E.mv.x, z: E.mv.y, fase: P.andou || 0},
    );
  const sc = hold && fp.scope;
  // O clarão do tiro também ilumina quem está perto
  if (E.semCamera && E.lugar) for (const b of bots) if (!b.off) b.g.clarao(Math.min(0.9, claraoEm(b.p.x, 1.1, b.p.z) * 1.6));
  if (liga.brilho) liga.brilho.antes(hold && !sc);
  // Sombra em quadros alternados: metade do custo, sem diferença visível
  R.shadowMap.needsUpdate = ++sombra % (ritmo.nv > 1 ? 4 : 2) === 0;
  R.render(scene, cam);
  $('scope').hidden = !sc;
  $('cross').classList.toggle('ads', hold && fp.ads > 0.5 && !(E.foe && !E.foe.dead && E.duel));
  if (hold && !sc) {
    R.autoClear = false;
    R.clearDepth();
    R.render(fp.scene, fp.cam);
    R.autoClear = true;
  }
  if (liga.brilho) liga.brilho.depois();
  guarda();
}
let prev = 0,
  sombra = 0;
export function frame(t) {
  requestAnimationFrame(frame);
  if (xr.on) return;
  tick(t);
}
function tick(t) {
  const real = (t - prev) / 1000 || 0,
    dt = Math.min(0.05, real);
  prev = t;
  if (window.arenaStop || (E.semCamera && (E.abrindo || esperando()))) return; // no portal, a tela de espera cobre tudo: não desenha por baixo
  if (E.run && E.cal !== 0 && !paused()) ritmo.step(real);
  mede(real);
  netTick(t);
  if (E.run && E.duel && E.mode === 'ar' && E.cal === null && !paused()) glance(t);
  if (E.run && !E.duel && E.mode === 'ar' && !xr.on) luz.read($('video'), t);
  if (xr.on) {
    readEnv();
    olhaPessoas(t);
    if (!E.duel && E.cal === null && xr.st === 'LIMITED' && t - (xr.warn || 0) > 4000) {
      xr.warn = t;
      say('Rastreio fraco. Aponte para algo com mais detalhe', 2);
    }
    // Quem joga olha para a tela, não para o chão: o jogo não pode deixar a pessoa ir parar na rua
    if (E.run && E.cal === null && longe() > 5 && t - (xr.longe || 0) > 6000) {
      xr.longe = t;
      say('Volte para perto de onde você começou', 2.6);
    }
  }
  if (E.run && E.cal !== null && !paused()) {
    preparo();
    sozinho(dt);
    draw(dt);
  } else if (E.run && !paused()) {
    let n = Math.ceil(dt / 0.034) || 1;
    for (let i = 0; i < n; i++) step(dt / n);
    draw(dt);
    hud(dt);
  } else if (!E.run && E.mode === 'sala') {
    P.yaw = (E.lugar && !E.duel ? E.lugar.h.ini[2] : 0) + Math.sin(t / 7000) * 0.35;
    draw(dt);
  }
}
liga.tick = tick;
