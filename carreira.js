// Modo carreira: missões, níveis de combate, experiência e liberação de armas. Tudo guardado só neste aparelho.
export const NIVEIS = [
  {n: 'Recruta', hit: 0.3, dano: 0.7, react: 1.7, hp: 0.9, vel: 0.85, xp: 1, faixa: 0.36, itens: 20, aviso: 1.6, voo: 1.8, gran: 25},
  {n: 'Soldado', hit: 0.42, dano: 1, react: 1.1, hp: 1, vel: 1, xp: 1.5, faixa: 0.28, itens: 25, aviso: 1.3, voo: 1.5, gran: 35},
  {n: 'Veterano', hit: 0.54, dano: 1.25, react: 0.7, hp: 1.1, vel: 1.15, xp: 2.2, faixa: 0.22, itens: 30, aviso: 1, voo: 1.2, gran: 45},
];
// aj: ajuste da missão em cada nível (Recruta, Soldado, Veterano), por cima dos números de NIVEIS. max: inimigos ao mesmo tempo.
// Os valores saem de ferramentas/equilibrio: mudou aqui, meça de novo
export const MISSOES = [
  {
    id: 'c1m1',
    local: 'galpao',
    n: 'Primeiro contato',
    d: 'Elimine 8 inimigos',
    tipo: 'abates',
    meta: 8,
    max: 2,
    fila: ['assalto', 'assalto', 'invasor'],
    aj: [{}, {max: 3, hit: 0.52, dano: 1.6, react: 0.85}, {max: 3, dano: 1.85}],
  },
  {
    id: 'c1m2',
    local: 'rua',
    n: 'Cerco',
    d: 'Resista por 90 segundos',
    tipo: 'tempo',
    meta: 90,
    max: 3,
    fila: ['invasor', 'assalto', 'granadeiro', 'invasor', 'atirador'],
    aj: [{max: 2, dano: 1.1}, {max: 2, hit: 0.42, dano: 0.7}, {max: 2, hit: 0.42, dano: 0.6}],
  },
  {
    id: 'c1m3',
    local: 'garagem',
    n: 'Titã',
    d: 'Derrube o comandante',
    tipo: 'chefe',
    meta: 1,
    max: 2,
    fila: ['assalto', 'granadeiro', 'atirador', 'invasor'],
    aj: [{hit: 0.36, dano: 1.7}, {hit: 0.42, dano: 1.6}, {hit: 0.5, dano: 1.5}],
  },
];
const PATENTES = [
  'Recruta',
  'Soldado',
  'Cabo',
  'Sargento',
  'Subtenente',
  'Tenente',
  'Capitão',
  'Major',
  'Coronel',
  'General',
];
// Patente em que cada arma é liberada, na ordem do arsenal: pistola, SMG, rifle, escopeta, precisão, lança-granadas
const LIBERA = [1, 2, 1, 3, 4, 5],
  ARMAS = ['Pistola', 'SMG', 'Rifle', 'Escopeta', 'Precisão', 'Lança-granadas'];
// Esperteza dos inimigos, de 0 a 1: cresce com a patente do jogador e com o nível de combate. Quem começa enfrenta gente que erra;
// de Tenente para cima, eles se cobrem, espiam por outro lado, cercam e saem da mira
export const tatica = (patente, nivel) => Math.min(1, 0.1 + (patente - 1) * 0.065 + nivel * 0.16);
const custo = p => 120 * p * (p - 1),
  KEY = 'arena-carreira',
  PTS = {assalto: 20, invasor: 25, atirador: 35, granadeiro: 35, chefe: 200};
// Progresso guardado pode vir estragado: aproveita campo a campo o que faz sentido e descarta o resto
function limpa(q, S) {
  if (!q || typeof q !== 'object' || Array.isArray(q)) return S;
  const int = (v, a, b, d) =>
      typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d,
    est = {};
  for (const m of MISSOES) {
    const e = q.est && q.est[m.id];
    if (Array.isArray(e)) est[m.id] = NIVEIS.map((n, i) => int(e[i], 0, 3, 0));
  }
  return {
    xp: int(q.xp, 0, 1e7, 0),
    est,
    nivel: int(q.nivel, 0, NIVEIS.length - 1, 0),
    dias: Array.isArray(q.dias) ? q.dias.filter(d => typeof d === 'string') : [],
    partidas: Array.isArray(q.partidas) ? q.partidas.filter(p => p && typeof p === 'object') : [],
  };
}
export function createCareer({$, P, say, tone, spawn, limite = () => 9, clear, begin, exit}) {
  let S = {xp: 0, est: {}, nivel: 0, dias: [], partidas: []};
  try {
    S = limpa(JSON.parse(localStorage.getItem(KEY) || 'null'), S);
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
  };
  const pat = (xp = S.xp) => {
    let p = 1;
    while (p < PATENTES.length && xp >= custo(p + 1)) p++;
    return p;
  };
  const est = (id, n) => (S.est[id] || [])[n] || 0,
    aberta = (i, n = S.nivel) => i === 0 || est(MISSOES[i - 1].id, n) > 0,
    nivelAberto = n => n === 0 || MISSOES.every(m => est(m.id, n - 1) > 0);
  const c = {
    on: false,
    fim: false,
    m: null,
    sel: 0,
    // Na partida, o nível vem com o ajuste daquela missão
    get nivel() {
      return c.nv || NIVEIS[S.nivel];
    },
    nv: null,
    missoes: MISSOES,
    get S() {
      return S;
    },
    pat,
    libera: i => pat() >= LIBERA[i],
    quando: i => LIBERA[i],
  };
  let J = null;
  const estrelas = k =>
    '<span class="st" aria-label="' +
    k +
    ' de 3 estrelas">' +
    [0, 1, 2].map(i => `<i class="${i < k ? 'on' : ''}">★</i>`).join('') +
    '</span>';
  c.menu = () => {
    const p = pat(),
      a = custo(p),
      b = custo(p + 1),
      top = p >= PATENTES.length;
    if (!nivelAberto(S.nivel)) S.nivel = 0;
    if (!aberta(c.sel)) c.sel = 0;
    $('car').innerHTML =
      `<div class="pt"><b>${PATENTES[p - 1]}</b><span>${top ? S.xp + ' XP' : S.xp - a + ' de ' + (b - a) + ' XP'}</span></div><div class="bar"><i style="width:${top ? 100 : Math.round(((S.xp - a) / (b - a)) * 100)}%"></i></div><div class="niv">${NIVEIS.map((n, i) => `<button data-n="${i}" aria-pressed="${i === S.nivel}" ${nivelAberto(i) ? '' : 'disabled'}>${n.n}</button>`).join('')}</div>` +
      MISSOES.map(
        (m, i) =>
          `<button class="mi" data-m="${i}" aria-pressed="${i === c.sel}" ${aberta(i) ? '' : 'disabled'}><b>${m.n}</b><span>${aberta(i) ? m.d : 'Conclua a anterior'}</span>${estrelas(est(m.id, S.nivel))}</button>`,
      ).join('');
  };
  $('car').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.n) {
      S.nivel = +b.dataset.n;
      save();
    } else c.sel = +b.dataset.m;
    c.menu();
    if (c.muda) c.muda();
  });
  c.local = () => MISSOES[c.sel].local;
  // ---- partida
  c.start = () => {
    const m = MISSOES[c.sel];
    Object.assign(c, {on: true, fim: false, m, nv: {...NIVEIS[S.nivel], ...(m.aj ? m.aj[S.nivel] : null), tat: tatica(pat(), S.nivel)}});
    J = {
      t: 0,
      k: 0,
      xp: 0,
      tiros: 0,
      certos: 0,
      cab: 0,
      n: 0,
      wait: 1.6,
      fase: 0,
      chefe: null,
      ini: Date.now(),
    };
    $('fim').hidden = true;
    $('boss').hidden = m.tipo !== 'chefe';
    const d = new Date().toLocaleDateString('sv');
    if (!S.dias.includes(d)) S.dias = [...S.dias, d].slice(-60);
    save();
    say(m.n + '. ' + m.d, 3);
  };
  c.stop = () => {
    c.on = false;
    c.nv = null;
    c.fim = false;
    J = null;
    $('fim').hidden = true;
    $('boss').hidden = true;
  };
  // Titã sem lugar na câmera: sai de campo e volta, com a vida que tinha, quando couber
  c.sumiu = b => {
    if (J && J.chefe === b) {
      J.chefe = null;
      J.wait = 1;
    }
  };
  c.shot = (n, ok) => {
    if (J) {
      J.tiros += n;
      J.certos += ok;
    }
  };
  c.kill = (b, cab) => {
    if (!J || c.fim) return;
    J.k++;
    const x = Math.round((PTS[b.tipo] + (cab ? 10 : 0)) * c.nivel.xp);
    J.xp += x;
    if (cab) J.cab++;
    say((cab ? 'Tiro na cabeça' : b.n + ' eliminado') + '  +' + x + ' XP', 1.3);
    if (b.tipo === 'chefe') return fim(true);
    if (c.m.tipo === 'abates' && J.k >= c.m.meta) fim(true);
  };
  c.down = () => {
    if (!J || c.fim) return;
    if (P.deaths >= 2) {
      say('Você caiu', 1);
      fim(false);
    } else say('Última chance. A próxima queda encerra a missão', 2.6);
  };
  // Entrada dos inimigos: poucos por vez, espaçados, e mais apertado conforme a missão avança. O ambiente limita quantos cabem.
  // Se o reforço do chefe não achar lugar em 8 segundos, desiste
  c.step = (dt, vivos) => {
    if (!J || c.fim) return;
    const m = c.m;
    // Sem espaço para inimigo, o tempo de resistir espera. Até 60 s no total, para a missão nunca ficar sem fim
    if (m.tipo === 'tempo' && !vivos && !limite() && (J.parado = (J.parado || 0) + dt) < 60) return;
    J.t += dt;
    if (m.tipo === 'tempo' && J.t >= m.meta) return fim(true);
    J.wait -= dt;
    if (m.tipo === 'chefe') {
      if (!J.chefe) {
        if (J.wait <= 0) {
          J.chefe = spawn('chefe');
          if (J.chefe) {
            J.wait = 5;
            tone(90, 50, 1.2, 'sawtooth', 0.12);
          }
        }
        return;
      }
      const b = J.chefe,
        f = b.hp / b.max;
      $('bossb').style.transform = `scaleX(${Math.max(0, f)})`;
      if (J.fase < 2 && f < (J.fase ? 0.34 : 0.67)) {
        J.fase++;
        J.wait = 0;
        b.esc = 3.5; // recua e se protege enquanto o reforço chega
        b.gt = 0;
        J.ref = 2;
        say('Reforços chegando', 1.8);
      }
      if (J.ref > 0 && J.wait < -8) J.ref = 0;
      if (J.ref > 0 && J.wait <= 0 && vivos < Math.max(1, limite()) && spawn(m.fila[J.n++ % m.fila.length])) {
        J.ref--;
        J.wait = 1;
      }
      return;
    }
    const faltam = m.tipo === 'abates' ? m.meta - J.k : 99,
      M = c.nivel.max || m.max,
      max = Math.min(
        faltam,
        limite(),
        m.tipo === 'tempo'
          ? J.t < 20
            ? 1
            : J.t < 60
              ? Math.min(2, M)
              : M
          : J.k < 2 && J.t < 25
            ? 1
            : M,
      );
    if (vivos < max && J.wait <= 0 && spawn(m.fila[J.n++ % m.fila.length])) J.wait = 1.4;
  };
  c.hud = () => {
    if (!J) return '';
    const m = c.m;
    if (m.tipo === 'tempo') {
      const s = Math.max(0, Math.ceil(m.meta - J.t));
      return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
    }
    return m.tipo === 'chefe' ? 'Titã' : `${J.k} de ${m.meta}`;
  };
  function fim(ok) {
    c.fim = true;
    clear();
    const m = c.m,
      pr = J.tiros ? J.certos / J.tiros : 0,
      e = ok ? 1 + (pr >= 0.4 ? 1 : 0) + (P.deaths === 0 ? 1 : 0) : 0,
      antes = pat(),
      velho = est(m.id, S.nivel),
      novas = Math.max(0, e - velho),
      g = ok ? J.xp + Math.round(80 * c.nivel.xp) + novas * 40 : Math.round(J.xp / 2);
    S.xp += g;
    if (e > velho) {
      S.est[m.id] = S.est[m.id] || [];
      S.est[m.id][S.nivel] = e;
    }
    S.partidas = [
      ...S.partidas,
      {
        d: new Date().toISOString().slice(0, 16),
        m: m.id,
        n: S.nivel,
        ok,
        e,
        s: Math.round(J.t),
        p: Math.round(pr * 100),
      },
    ].slice(-100);
    save();
    const dep = pat(),
      arma = dep > antes ? LIBERA.map((l, i) => (l > antes && l <= dep ? ARMAS[i] : '')).filter(Boolean) : [],
      i = MISSOES.indexOf(m),
      prox = ok && i + 1 < MISSOES.length,
      sobe = ok && !prox && NIVEIS[S.nivel + 1] && nivelAberto(S.nivel + 1);
    setTimeout(
      () => {
        if (!c.on || !c.fim) return;
        $('fim').innerHTML =
          `<div><h2>${ok ? 'Missão cumprida' : 'Missão perdida'}</h2>${estrelas(e)}<ul><li class="${ok ? 'on' : ''}">Concluir a missão</li><li class="${ok && pr >= 0.4 ? 'on' : ''}">Acertar 40% dos tiros: você fez ${Math.round(pr * 100)}%</li><li class="${ok && P.deaths === 0 ? 'on' : ''}">Não cair nenhuma vez</li></ul><p><b>+${g} XP</b>${dep > antes ? `. Nova patente: ${PATENTES[dep - 1]}` : ''}${arma.length ? '. Arma liberada: ' + arma.join(' e ') : ''}${sobe ? '. Nível ' + NIVEIS[S.nivel + 1].n + ' liberado' : ''}</p><div class="ln">${prox ? '<button data-f="p" class="main">Próxima missão</button>' : sobe ? '<button data-f="s" class="main">Jogar no ' + NIVEIS[S.nivel + 1].n + '</button>' : ''}<button data-f="r" class="${prox || sobe ? '' : 'main'}">Repetir</button><button data-f="i">Início</button></div></div>`;
        $('fim').hidden = false;
        tone(ok ? 420 : 300, ok ? 880 : 140, 0.5, 'triangle', 0.14);
      },
      ok ? 1500 : 900,
    );
  }
  $('fim').addEventListener('click', e => {
    const f = e.target.dataset && e.target.dataset.f;
    if (!f) return;
    if (f === 'i') return exit();
    if (f === 'p') c.sel++;
    if (f === 's') {
      S.nivel++;
      c.sel = 0;
      save();
    }
    begin();
  });
  // Medição de uso, só local: serve para o dono do jogo ver se as pessoas voltam
  c.resumo = () => {
    const q = S.partidas,
      v = q.filter(p => p.ok).length;
    return `Carreira: ${PATENTES[pat() - 1]}, ${S.xp} XP, ${q.length} missões jogadas, ${v} vencidas, ${S.dias.length} ${S.dias.length === 1 ? 'dia' : 'dias'} de jogo.`;
  };
  c.menu();
  return c;
}
