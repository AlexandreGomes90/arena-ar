// Sons: gravações de sons/sons.wav e, de reserva, sons sintéticos
import {clamp} from './base.js?v=24';
import {P} from './estado.js?v=24';
import {FAIXAS} from './sons.js?v=24';

export let ac;
let mudo = false;
// O portal pode pedir o jogo sem som
export const silencia = v => {
  mudo = v;
  if (geral) geral.gain.value = v ? 0 : 1;
};
// Tudo passa por um limitador, para tiro e explosão juntos não estourarem
let mesa = null,
  geral = null;
const saida = () => {
  if (!mesa) {
    mesa = ac.createDynamicsCompressor();
    mesa.threshold.value = -10;
    mesa.ratio.value = 6;
    mesa.attack.value = 0.002;
    mesa.release.value = 0.12;
    geral = ac.createGain();
    geral.gain.value = mudo ? 0 : 1;
    mesa.connect(geral).connect(ac.destination);
  }
  return mesa;
};
// Eco do lugar: a resposta de um estalo em cada espaço, gerada na hora. O tiro soa longo e metálico no galpão,
// fechado e grave na garagem e quase seco na rua, com duas voltas nas fachadas. Só no portal
const ESPACO = {
  galpao: {dura: 1.5, cai: 4.2, abafa: 0.55, vol: 0.9, voltas: [[0.031, 0.5], [0.052, 0.4]]},
  garagem: {dura: 1.1, cai: 5, abafa: 0.16, vol: 1.25, voltas: [[0.012, 0.8], [0.021, 0.7], [0.034, 0.5]]},
  rua: {dura: 0.6, cai: 14, abafa: 0.4, vol: 0.5, voltas: [[0.085, 0.9], [0.17, 0.5]]},
};
export function resposta(nome, taxa) {
  const q = ESPACO[nome],
    n = Math.round(q.dura * taxa);
  return [0, 1].map(lado => {
    const a = new Float32Array(n);
    let l = 0;
    for (let i = 0; i < n; i++) {
      const t = i / taxa;
      l += ((Math.random() * 2 - 1) * Math.exp(-t * q.cai) - l) * q.abafa; // quanto menor, mais abafado
      a[i] = l * Math.min(1, t / 0.008);
    }
    for (const [t, v] of q.voltas) {
      const i = Math.round((t + lado * 0.0017) * taxa);
      for (let k = 0; k < 40; k++) a[i + k] += v * (1 - k / 40) * (Math.random() * 2 - 1);
    }
    return a;
  });
}
let sala = null; // {nome, entra}: por onde o som entra para ganhar eco
export function eco(nome) {
  if (!ac || (sala && sala.nome === nome) || (!sala && !nome)) return;
  if (sala) {
    sala.entra.disconnect();
    sala = null;
  }
  if (!ESPACO[nome]) return;
  try {
    const c = ac.createConvolver(),
      b = ac.createBuffer(2, Math.round(ESPACO[nome].dura * ac.sampleRate), ac.sampleRate),
      e = ac.createGain();
    resposta(nome, ac.sampleRate).forEach((a, i) => b.getChannelData(i).set(a));
    c.buffer = b;
    e.gain.value = ESPACO[nome].vol;
    e.connect(c).connect(saida());
    sala = {nome, entra: e};
  } catch (e) {
    console.warn(e);
  }
}
export const espaco = () => (sala ? sala.nome : '');
// O som do lugar é fraco e contínuo: não passa pelo limitador, mas obedece ao mudo
export const direto = () => saida() && geral;
// Gravações: carregam no primeiro toque, sem segurar a abertura. Enquanto não chegam, ou se falharem, toca o sintético
export const gravados = {estado: 'espera', buffer: null, vozes: 0, tocados: {}, ultimo: null};
const anterior = {};
async function carregarSons() {
  if (gravados.estado !== 'espera') return;
  gravados.estado = 'baixando';
  try {
    const r = await fetch('sons/sons.wav?v=24');
    if (!r.ok) throw Error('sons ' + r.status);
    const b = await r.arrayBuffer();
    gravados.buffer = await new Promise((ok, no) => {
      const p = ac.decodeAudioData(b, ok, no); // o Safari antigo só avisa pelas funções
      if (p && p.catch) p.catch(() => {});
    });
    gravados.estado = 'pronto';
  } catch (e) {
    console.warn(e);
    gravados.estado = 'falhou';
  }
}
// Toca uma gravação. Devolve false quando não dá, para quem chamou usar o som sintético.
// dist em metros: mais longe fica mais fraco e abafado. varia: quanto o tom muda de uma vez para outra
export function toca(nome, {vol = 1, pan = 0, dist = 0, atraso = 0, tom = 1, varia = 0.05, eco: volta = 0} = {}) {
  acorda();
  if (!ac || !gravados.buffer) return false;
  if (gravados.vozes > 28) return true;
  const F = FAIXAS[nome];
  let i = Math.floor(Math.random() * F.length);
  if (F.length > 1 && i === anterior[nome]) i = (i + 1) % F.length;
  anterior[nome] = i;
  const t = ac.currentTime + atraso,
    s = ac.createBufferSource(),
    g = ac.createGain(),
    p = ac.createStereoPanner ? ac.createStereoPanner() : null;
  s.buffer = gravados.buffer;
  s.playbackRate.value = tom * (1 - varia + Math.random() * varia * 2);
  g.gain.value = vol / (1 + dist * 0.16);
  let fim = s;
  const corte = 1500 + 16500 * Math.exp(-dist / 6);
  if (dist > 0.5) {
    const q = ac.createBiquadFilter();
    q.type = 'lowpass';
    q.frequency.value = corte;
    s.connect(q);
    fim = q;
  }
  fim.connect(g);
  if (p) {
    p.pan.value = clamp(pan, -1, 1);
    g.connect(p);
    p.connect(saida());
  } else g.connect(saida());
  if (volta && sala) {
    const e = ac.createGain();
    e.gain.value = volta;
    g.connect(e).connect(sala.entra);
  }
  gravados.vozes++;
  s.onended = () => gravados.vozes--;
  s.start(t, F[i][0], F[i][1]);
  gravados.tocados[nome] = (gravados.tocados[nome] || 0) + 1;
  gravados.ultimo = {nome, i, tom: s.playbackRate.value, vol: g.gain.value, pan: p ? p.pan.value : 0, corte};
  return true;
}
// Ligação ou alarme param o áudio do iPhone com o jogo na tela: o próximo toque o traz de volta
const acorda = () => {
  if (ac && ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
};
export const tone = (f, f2, d, type, vol, pan = 0, noise) => {
  if (!ac) return;
  const t = ac.currentTime,
    g = ac.createGain(),
    p = ac.createStereoPanner ? ac.createStereoPanner() : null;
  let s;
  if (noise) {
    s = ac.createBufferSource();
    const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate),
      a = b.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    s.buffer = b;
    const q = ac.createBiquadFilter();
    q.type = 'lowpass';
    q.frequency.setValueAtTime(f, t);
    q.frequency.exponentialRampToValueAtTime(f2, t + d);
    s.connect(q);
    q.connect(g);
  } else {
    s = ac.createOscillator();
    s.type = type;
    s.frequency.setValueAtTime(f, t);
    s.frequency.exponentialRampToValueAtTime(f2, t + d);
    s.connect(g);
  }
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  if (p) {
    p.pan.value = clamp(pan, -1, 1);
    g.connect(p);
    p.connect(saida());
  } else g.connect(saida());
  s.start(t);
  s.stop(t + d);
};
export const panTo = q => {
  const d = q.clone().sub(P.p);
  return Math.sin(Math.atan2(d.x, -d.z) + P.yaw) * 0.8;
};
export const sound = () => {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    carregarSons();
  } catch (e) {}
};
