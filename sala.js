// Conexão da sala. Caminho garantido: servidores públicos MQTT por WebSocket (funciona em Wi-Fi e dados móveis).
// Quando dá, um canal direto WebRTC assume, porque atrasa menos. Tudo vai cifrado com uma chave derivada do código.
window.Sala = function ({code, host, onState, onStatus}) {
  const URLS = window.SALA_URLS || [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://public:public@public.cloud.shiftr.io',
  ];
  const ICE = window.SALA_ICE || [{urls: 'stun:stun.l.google.com:19302'}];
  // O nome deste celular na sala sobrevive a recarregar a página: sem isso, ele encontraria a própria vaga ocupada
  const gaveta = 'arena-sala-' + code + (host ? 'h' : 'g'),
    guarda = f => {
      try {
        return f(sessionStorage);
      } catch (e) {
        return null;
      }
    },
    sid =
      guarda(g => g.getItem(gaveta)) ||
      [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
  guarda(g => g.setItem(gaveta, sid));
  const enc = new TextEncoder(),
    dec = new TextDecoder();
  let key,
    topic,
    clients = [],
    closed = false,
    seq = Date.now(), // sempre maior do que antes de recarregar
    vazia = 0, // desde quando a vaga está guardada sem ninguém
    foe = null,
    last = 0,
    seen = 0,
    fullAt = 0,
    paired = false,
    mine = null,
    sentAt = 0;
  let pc = null,
    dc = null,
    call = 0,
    tried = 0,
    viaDirect = 0;
  const me = host ? 'h' : 'g',
    other = host ? 'g' : 'h';
  // O WebSocket pode fechar antes de o MQTT receber o evento de desconexão.
  const connected = c => c.connected && (!c.stream?.socket || c.stream.socket.readyState === WebSocket.OPEN),
    online = () => clients.some(connected),
    direct = () => !!dc && dc.readyState === 'open';
  const status = () => {
    if (!closed)
      onStatus({
        online: online(),
        foe: !!last,
        waiting: !!foe && !last,
        direct: direct() && Date.now() - viaDirect < 3000,
        servers: clients.filter(connected).map(c => c.nome),
        full: !!fullAt && Date.now() - fullAt < 12000,
      });
  };

  async function setup() {
    const raw = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(
      await crypto.subtle.deriveBits(
        {name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('arena-ar-sala-v1'), iterations: 150000},
        raw,
        384,
      ),
    );
    key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    topic = 'arena-ar/' + [...bits.slice(32)].map(b => b.toString(16).padStart(2, '0')).join('') + '/';
    if (!closed) open();
  }
  function open() {
    clients.forEach(c => c.end(true));
    clients = URLS.map(u => {
      const m = u.match(/^(wss?:\/\/)(\w+):(\w+)@(.+)$/);
      const c = mqtt.connect(m ? m[1] + m[4] : u, {
        ...(m ? {username: m[2], password: m[3]} : {}),
        clientId: 'arena' + crypto.getRandomValues(new Uint32Array(2)).join(''),
        keepalive: 15,
        reconnectPeriod: 1500,
        connectTimeout: 8000,
        clean: true,
        queueQoSZero: false,
      });
      c.on('connect', () => {
        if (closed) return;
        c.subscribe(topic + other, {qos: 0});
        status();
      });
      c.on('message', (t, m) => receive(m));
      c.on('close', status);
      c.on('error', () => {});
      c.nome = new URL(u).hostname;
      return c;
    });
  }
  async function publish(o) {
    if (!key || closed) return;
    const iv = crypto.getRandomValues(new Uint8Array(12)),
      body = new Uint8Array(
        await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, enc.encode(JSON.stringify(o))),
      );
    if (closed && !o.bye) return;
    const out = new Uint8Array(12 + body.length);
    out.set(iv);
    out.set(body, 12);
    for (const c of clients)
      if (connected(c)) c.publish(topic + me, mqtt.Buffer ? mqtt.Buffer.from(out) : out, {qos: 0});
  }
  async function receive(m) {
    if (closed || m.length > 20000) return;
    try {
      m = new Uint8Array(m);
      handle(
        JSON.parse(
          dec.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: m.slice(0, 12)}, key, m.slice(12))),
        ),
        false,
      );
    } catch (e) {}
  }
  const wrap = () => ({s: sid, n: ++seq, to: foe, d: mine});
  const left = new Set();
  function handle(o, isDirect) {
    if (closed || !o || typeof o.s !== 'string' || !o.s || left.has(o.s) || typeof o.n !== 'number') return;
    const now = Date.now();
    if (foe && o.s !== foe) return;
    // Só quem criou escolhe o par. Um anúncio sem destinatário não confirma a entrada.
    if (!host && o.to !== sid) {
      if (o.to && !foe) fullAt = now;
      return status();
    }
    if (host && o.to && o.to !== sid) return;
    if (o.n <= seen) return; // repetida pelo outro servidor
    if (o.bye) {
      if (o.s !== foe || o.to !== sid) return;
      left.add(o.s);
      drop();
      onState(null);
      return status();
    }
    const first = !foe;
    foe = o.s;
    if (o.to === sid) paired = true;
    fullAt = 0;
    seen = o.n;
    last = now;
    if (first && mine) publish(wrap());
    if (isDirect) viaDirect = now;
    if (o.sig) return signal(o.sig);
    if (o.d && typeof o.d === 'object') onState(o.d);
    status();
  }
  function drop(reserve = false) {
    if (dc) dc.onclose = null;
    if (pc) pc.close();
    pc = dc = null;
    if (!reserve) {
      foe = null;
      paired = false;
      seen = 0;
    }
    last = tried = viaDirect = 0;
  }
  const useDc = c => {
    dc = c;
    c.onopen = status;
    c.onclose = () => {
      if (dc === c) {
        dc = null;
        status();
      }
    };
    c.onmessage = e => {
      if (typeof e.data === 'string' && e.data.length < 20000)
        try {
          handle(JSON.parse(e.data), true);
        } catch (x) {}
    };
  };
  const gathered = p =>
    new Promise(r => {
      if (p.iceGatheringState === 'complete') return r();
      setTimeout(r, 2500);
      p.onicegatheringstatechange = () => p.iceGatheringState === 'complete' && r();
    });
  function fresh() {
    if (dc) dc.onclose = null;
    if (pc) pc.close();
    dc = null;
    pc = new RTCPeerConnection({iceServers: ICE});
    return pc;
  }
  async function offer() {
    if (!host || !foe || direct() || !window.RTCPeerConnection) return;
    tried = Date.now();
    try {
      const p = fresh(),
        id = ++call;
      useDc(p.createDataChannel('jogo', {ordered: true}));
      await p.setLocalDescription(await p.createOffer());
      await gathered(p);
      if (pc === p) publish({...wrap(), sig: {id, type: 'offer', sdp: p.localDescription.sdp}});
    } catch (e) {}
  }
  async function signal(s) {
    try {
      if (!host && s.type === 'offer') {
        const p = fresh();
        p.ondatachannel = e => useDc(e.channel);
        await p.setRemoteDescription({type: 'offer', sdp: String(s.sdp)});
        await p.setLocalDescription(await p.createAnswer());
        await gathered(p);
        if (pc === p) publish({...wrap(), sig: {id: s.id, type: 'answer', sdp: p.localDescription.sdp}});
      } else if (host && s.type === 'answer' && s.id === call && pc)
        await pc.setRemoteDescription({type: 'answer', sdp: String(s.sdp)});
    } catch (e) {}
  }
  // Chamado a cada 50 ms pelo jogo. Só confia no canal direto se o outro lado também estiver chegando por ele
  function send(state) {
    mine = state;
    const now = Date.now(),
      ok = direct() && now - viaDirect < 1500;
    if (direct() && dc.bufferedAmount < 2e4) dc.send(JSON.stringify(wrap()));
    if (now - sentAt >= (ok ? 1000 : foe ? 90 : 500)) {
      sentAt = now;
      publish(wrap());
    }
  }
  const timer = setInterval(() => {
    if (last && Date.now() - last > 8000) {
      // Tela bloqueada interrompe o canal, mas a vaga confirmada continua sendo do mesmo celular.
      drop(host && paired);
      vazia = Date.now();
      onState(null);
    }
    // Fechou de vez, sem se despedir: a vaga não pode ficar presa para sempre
    if (foe && !last && Date.now() - vazia > 45000) drop();
    // A sala continua respondendo mesmo se a renderização parar por alguns quadros.
    if (mine && !document.hidden && Date.now() - sentAt >= 700) send(mine);
    if (host && last && !direct() && Date.now() - tried > 12000) offer();
    status();
  }, 700);
  let hid = 0;
  const vis = () => {
    if (document.hidden) hid = Date.now();
    else if (key && hid && Date.now() - hid > 1500) open();
  };
  document.addEventListener('visibilitychange', vis);
  setup().catch(() => onStatus({online: false, foe: false, error: true}));
  return {
    send,
    close() {
      if (closed) return;
      guarda(g => g.removeItem(gaveta));
      const msg = foe && {s: sid, n: ++seq, to: foe, bye: true};
      if (msg && direct()) {
        try {
          dc.send(JSON.stringify(msg));
        } catch (e) {}
      }
      const bye = msg && publish(msg);
      closed = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', vis);
      drop();
      const finish = () => clients.forEach(c => c.end(!connected(c)));
      if (bye) bye.then(finish, finish);
      else finish();
    },
  };
};
