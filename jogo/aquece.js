// Prepara tudo o que a placa de vídeo vai precisar antes da partida, e mede o desempenho
import * as T from 'three';
import {$, V} from './base.js?v=24';
import {E, P, xr, bots, fx, liga} from './estado.js?v=24';
import {TX} from './textos.js?v=24';
import {carga, carregado} from './interface.js?v=24';
import {C, G} from './ajustes.js?v=24';
import {R, scene, cam, sun, room} from './cena.js?v=24';
import {fp} from './carga.js?v=24';
import {glowT, fireT, smokeT, nevoaT, puff, line, tracer, part, parts} from './efeitos.js?v=24';
import {kit, ghostM} from './modelos.js?v=24';
import {moveis, campo, sabe, fita, regua} from './ambiente.js?v=24';
import {cartoes} from './pessoas.js?v=24';
import {furos, locais, LUG} from './lugares.js?v=24';
import {nadeBody, mira} from './granadas.js?v=24';
import {ITEM, corpo} from './itens.js?v=24';
import {antena} from './ponto.js?v=24';
import {ritmo, NITIDEZ} from './camera.js?v=24';

// O three.js apaga o programa gráfico quando o último material que o usava é destruído, e o próximo tiro compila tudo de novo.
// No iPhone isso trava a imagem a cada rajada. Contar um uso a mais em cada programa impede que ele seja apagado
let vistos = 0;
export function guarda() {
  const l = R.info.programs;
  if (l.length === vistos) return;
  for (const p of l)
    if (!p.fixo) {
      p.fixo = true;
      p.usedTimes++;
      med.compilou++;
    }
  vistos = l.length;
}
// Uma peça de cada coisa que só apareceria no meio da partida
function amostras() {
  const g = new T.Group(),
    a = V(0, 1, -2),
    n = fx.length,
    m = parts.length;
  line(a, V(0, 1, -4), 0xffffff);
  tracer(a, V(0, 1, -6));
  part(a, V(), 0xffffff, 0.05, 1);
  for (const map of [glowT, ...fireT, ...smokeT, ...nevoaT, puff]) {
    part(a, V(), 0xffffff, 0.05, 1, {sprite: 1, map});
    part(a, V(), 0xffffff, 0.05, 1, {sprite: 1, map, add: 1});
  }
  g.add(
    new T.Sprite(new T.SpriteMaterial({map: puff, transparent: true, depthWrite: false})), // fumaça da granada
    ...G.map(q => nadeBody(q[0])),
    ...Object.keys(ITEM).map(corpo),
    antena(), // ponto a proteger
    kit({ghost: ghostM}), // boneco do decoy
    ...[moveis[0], cartoes[0]?.m].filter(Boolean).map(o => new T.Mesh(o.geometry, o.material)), // o que cobre o inimigo na câmera
  );
  // Saem das listas da partida: aqui são só amostras
  fx.splice(n).forEach(q => g.add(q.o));
  parts.splice(m).forEach(q => g.add(q.m));
  // Cada amostra fica escondida, e não o grupo: dentro de um grupo invisível nada é desenhado
  g.children.forEach(o => (o.visible = false));
  scene.add(g);
  return g;
}
// Uma peça por quadro, para o menu continuar vivo. Cada peça é desenhada uma vez em um único pixel: compila e sobe para a placa agora,
// e não no primeiro inimigo ou no primeiro tiro. Vale em dobro: do jeito da câmera (sem névoa nem fundo) e do jeito do local escolhido
let am = null,
  fila = [],
  rodando = false,
  espera = [];
const feitas = new Set();
const semLuz = (o, f) => o.traverse(q => q.isLight || f(q));
function desenha({k, o, camera, arma, faz}) {
  if (feitas.has(k)) return;
  feitas.add(k);
  if (faz) {
    faz();
    return guarda();
  }
  const volta = [],
    guardaEstado = q => volta.push([q, q.visible, q.frustumCulled]),
    v = R.getViewport(new T.Vector4()),
    limpa = R.autoClear,
    sc = arma ? fp.scene : scene,
    antes = [scene.fog, scene.background, sun.castShadow];
  try {
    if (camera && E.mode !== 'ar') {
      scene.fog = scene.background = null;
      sun.castShadow = true;
      for (const q of [...room, ...Object.values(locais.vivos).map(l => l.g)]) {
        guardaEstado(q);
        q.visible = false;
      }
    }
    // No portal, o resto da cena sai do caminho: desenhar o local inteiro a cada peça era quase todo o tempo de abertura
    if (E.semCamera && !arma)
      for (const c of scene.children)
        if (c !== o && c !== o.parent)
          c.traverse(q => {
            if (!q.isMesh && !q.isSprite && !q.isLine && !q.isPoints) return;
            guardaEstado(q);
            q.visible = false;
          });
    // Peça de um local ainda guardado: o grupo em volta dela aparece só durante este desenho
    for (let a = o.parent; a && a !== sc; a = a.parent) {
      guardaEstado(a);
      a.visible = true;
    }
    semLuz(o, q => {
      guardaEstado(q);
      q.visible = true;
      q.frustumCulled = false;
    });
    // O recorte impede que este desenho apague a tela
    R.setViewport(0, 0, 1, 1);
    R.setScissor(0, 0, 1, 1);
    R.setScissorTest(true);
    R.shadowMap.needsUpdate = !arma;
    R.autoClear = false;
    if (o.fade) o.fade(1); // arma recém-trocada pode estar transparente, e o programa opaco dela ficava para o meio da partida
    R.render(sc, arma ? fp.cam : cam);
    // O inimigo nasce e some aos poucos: transparente, ele usa outro programa
    if (o.fade) {
      o.fade(0.5);
      R.render(sc, cam);
      o.fade(1);
    }
    guarda();
  } catch (e) {
    console.warn(e);
  }
  R.autoClear = limpa;
  R.setScissorTest(false);
  R.setViewport(v);
  [scene.fog, scene.background, sun.castShadow] = antes;
  for (const [q, a, b] of volta.reverse()) {
    q.visible = a;
    q.frustumCulled = b;
  }
}
// O local, um material por vez: tudo junto travava a tela de uma vez só
const doLugar = p => {
  const l = [];
  p.g.traverse(o => (o.isMesh || o.isPoints || o.isLine || o.isSprite) && l.push({k: p.nome + o.uuid, o}));
  return l;
};
// Enquanto a pessoa lê o resultado da missão, prepara o próximo local, com a partida parada
export function adianta(p) {
  if (!p.g.parent) {
    p.g.visible = false;
    scene.add(p.g);
  }
  const l = doLugar(p).filter(q => !feitas.has(q.k) && !fila.some(o => o.k === q.k));
  fila.push(...l);
  anda();
}
// Põe na fila o que ainda não foi preparado. Pode ser chamada quantas vezes for preciso
export function aquece() {
  am = am || amostras();
  const pe = [
      ...bots.filter(b => b.g).map(b => [b.g.uuid + (b.g.weapon || ''), b.g]),
      ...am.children.map(o => [o.uuid, o]),
      ...furos.slice(0, 3).map(o => [o.uuid, o]),
      ...(E.semCamera ? mira.map(o => [o.uuid, o]) : []), // o primeiro G não pode compilar nada
    ],
    local = E.lugar && !E.duel ? E.lugar.nome : 'sala',
    modos = E.mode === 'ar' ? ['cam'] : E.semCamera ? [local] : ['cam', local],
    l = [];
  // No portal, os programas das peças soltas são os mesmos em todo local: uma vez basta. O jogo com câmera tem dois jeitos de desenhar
  for (const m of modos) for (const [k, o] of pe) l.push({k: (E.semCamera && E.lugar ? 'local' : m) + k, o, camera: m === 'cam'});
  // Cada peça é desenhada sem o resto da cena: o local precisa da vez dele
  if (E.semCamera && E.lugar) l.push(...doLugar(E.lugar));
  l.push({k: 'arma', o: fp.scene, arma: 1});
  for (const id in fp.W) if (fp.W[id].ok) l.push({k: 'arma' + id, o: fp.W[id].g, arma: 1});
  if (liga.brilho && E.lugar && E.lugar.g.parent && E.lugar.g.visible) l.push({k: local + 'brilho', faz: liga.brilho.prepara});
  fila = l.filter(q => !feitas.has(q.k));
  aquece.total = fila.length;
  anda();
}
function anda() {
  if (!fila.length || rodando) return;
  rodando = true;
  requestAnimationFrame(passo);
}
aquece.total = 0;
export const falta = () => fila.length;
function passo() {
  if (fila.length && !document.hidden) {
    const t = performance.now();
    do desenha(fila.shift());
    while (E.semCamera && espera.length && fila.length && performance.now() - t < 24);
  }
  if (fila.length) return setTimeout(() => requestAnimationFrame(passo), espera.length ? 0 : 40); // no menu, deixa a tela e a rede respirarem
  rodando = false;
  espera.splice(0).forEach(f => f());
}
// Termina agora o que sobrou: melhor esperar antes de começar do que travar no meio
export function termina() {
  while (fila.length) desenha(fila.shift());
}
export const esperando = () => espera.length > 0;
export async function pronto() {
  aquece();
  if (!fila.length) return;
  const e = $('espera');
  e.hidden = false;
  // No portal, a barra continua de onde o download parou
  const de = E.abrindo ? carregado() : 0,
    mostra = () => {
      const f = 1 - fila.length / aquece.total;
      if (E.semCamera && E.lugar) carga(TX.carregando(LUG[E.lugar.nome]), de + (1 - de) * f);
      else carga(TX.preparando(Math.round(f * 100)), f);
    };
  mostra();
  const t = setInterval(mostra, 100);
  await new Promise(f => espera.push(f));
  clearInterval(t);
  if (!E.abrindo) e.hidden = true;
}

// Medidor: quadros por segundo, pior travada e o que o jogo fez para acompanhar. Liga em Ajustes ou abrindo o link com #medir
export const med = {compilou: 0, n: 0, t: 0, pior: 0, travas: 0, tudo: {n: 0, t: 0, pior: 0, travas: 0}};
if (location.hash === '#medir') C.medidor = true;
export function mede(dt) {
  if (dt > 2) return;
  if (E.run)
    for (const q of [med, med.tudo]) {
      q.n++;
      q.t += dt;
      q.pior = Math.max(q.pior, dt);
      if (dt > 0.1) q.travas++;
    }
  const e = $('med');
  if (e.hidden !== !C.medidor) e.hidden = !C.medidor;
  if (med.t < 1) return;
  if (C.medidor) {
    const a = med.tudo;
    e.textContent =
      `${Math.round(med.n / med.t)} quadros/s, pior ${Math.round(med.pior * 1000)} ms\n` +
      `média ${Math.round(a.n / a.t)}, travadas ${a.travas}, pior ${Math.round(a.pior * 1000)} ms\n` +
      `nitidez ${NITIDEZ[ritmo.nv]}, programas ${med.compilou}, pontos ${xr.pts.size}` +
      (E.mode === 'ar' && xr.on && !E.duel ? `\n${campo.mesa ? 'mesa' : sabe.varanda ? 'beira' : campo.segura ? 'em dúvida' : 'chão'}, celular a ${(P.p.y * fita.metro) / regua.k ? ((P.p.y * fita.metro) / regua.k).toFixed(2) + ' m' : '? m'}, medidas ${fita.notas}` : '');
  }
  med.n = med.t = med.pior = med.travas = 0;
}
