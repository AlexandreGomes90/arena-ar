// Um contra um: fila de eventos para o outro celular
import {clamp} from './base.js?v=23';
import {E} from './estado.js?v=23';
import {C} from './ajustes.js?v=23';

export const net = {room: null, ready: false, foe: null, out: [], n: 0, seen: 0, sent: 0, state: 'off'};
export const rd = v => Math.round(v * 100) / 100,
  num = (v, a, b) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : null);
export const send = e => {
  if (!E.duel || !net.foe) return;
  e.i = ++net.n;
  net.out.push(e);
  while (net.out.length > 1 && JSON.stringify(net.out).length > 3000) {
    const i = net.out.findIndex(o => o.t === 's');
    net.out.splice(i < 0 ? 0 : i, 1);
  }
};
export function tell(o) {
  if (E.duel && o.impact) send({t: 'g'});
}
export const LOCAL = ['local', 'leitura', 'altura', 'lente', 'escuro', 'medidor'];
export function sendCfg() {
  send({t: 'c', c: Object.fromEntries(Object.entries(C).filter(([k]) => !LOCAL.includes(k)))});
}
