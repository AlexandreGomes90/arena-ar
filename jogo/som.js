// Sons sintéticos
import {clamp} from './base.js?v=15';
import {P} from './estado.js?v=15';

export let ac;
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
    p.connect(ac.destination);
  } else g.connect(ac.destination);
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
  } catch (e) {}
};
