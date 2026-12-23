// Canal do grupo: até 8 celulares falando pelo mesmo código. Só passam nome, pontos e avisos, cifrados com uma chave que sai do código
const URLS = () =>
  window.SALA_URLS || [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://public:public@public.cloud.shiftr.io',
  ];
const hex = b => [...b].map(v => v.toString(16).padStart(2, '0')).join('');
export const novoId = () => hex(crypto.getRandomValues(new Uint8Array(6)));
export function abreCanal({codigo, eu, onMsg, onRede}) {
  const enc = new TextEncoder(),
    dec = new TextDecoder(),
    vistos = new Map();
  let chave = null,
    topico = '',
    clientes = [],
    fechado = false,
    n = Date.now(); // cresce sempre, mesmo se a página recarregar
  const online = () => clientes.some(c => c.connected);
  async function recebe(m) {
    if (fechado || !chave || m.length > 8000) return;
    try {
      m = new Uint8Array(m);
      const o = JSON.parse(
        dec.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: m.slice(0, 12)}, chave, m.slice(12))),
      );
      if (!o || typeof o.s !== 'string' || o.s === eu || o.s.length > 24 || typeof o.n !== 'number') return;
      if (o.n <= (vistos.get(o.s) || 0)) return; // a mesma mensagem chega por mais de um servidor
      vistos.set(o.s, o.n);
      if (o.d && typeof o.d === 'object') onMsg(o.s, o.d);
    } catch (e) {}
  }
  function liga() {
    clientes.forEach(c => c.end(true));
    clientes = URLS().map(u => {
      const m = u.match(/^(wss?:\/\/)(\w+):(\w+)@(.+)$/),
        c = mqtt.connect(m ? m[1] + m[4] : u, {
          ...(m ? {username: m[2], password: m[3]} : {}),
          clientId: 'arena' + novoId(),
          keepalive: 15,
          reconnectPeriod: 1500,
          connectTimeout: 8000,
          clean: true,
          queueQoSZero: false,
        });
      c.on('connect', () => {
        if (fechado) return;
        c.subscribe(topico, {qos: 0});
        onRede(online());
      });
      c.on('message', (t, m) => recebe(m));
      c.on('close', () => fechado || onRede(online()));
      c.on('error', () => {});
      return c;
    });
  }
  (async () => {
    const raw = await crypto.subtle.importKey('raw', enc.encode(codigo), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(
      await crypto.subtle.deriveBits(
        {name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('arena-ar-grupo-v1'), iterations: 150000},
        raw,
        384,
      ),
    );
    chave = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    topico = 'arena-ar/' + hex(bits.slice(32)) + '/g';
    if (!fechado) liga();
  })().catch(() => onRede(false));
  // Voltou do segundo plano: o iPhone costuma derrubar a conexão sem avisar
  let sumiu = 0;
  const volta = () => {
    if (document.hidden) sumiu = Date.now();
    else if (chave && sumiu && Date.now() - sumiu > 1500) liga();
  };
  document.addEventListener('visibilitychange', volta);
  return {
    async manda(d) {
      if (!chave || fechado) return;
      const iv = crypto.getRandomValues(new Uint8Array(12)),
        corpo = new Uint8Array(
          await crypto.subtle.encrypt({name: 'AES-GCM', iv}, chave, enc.encode(JSON.stringify({s: eu, n: ++n, d}))),
        ),
        m = new Uint8Array(12 + corpo.length);
      m.set(iv);
      m.set(corpo, 12);
      for (const c of clientes) if (c.connected) c.publish(topico, mqtt.Buffer ? mqtt.Buffer.from(m) : m, {qos: 0});
    },
    fecha() {
      fechado = true;
      document.removeEventListener('visibilitychange', volta);
      clientes.forEach(c => c.end(true));
    },
  };
}
