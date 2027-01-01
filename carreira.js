// Modo carreira: missões, níveis de combate, experiência e liberação de armas. Tudo guardado só neste aparelho.
import {TX} from './jogo/textos.js?v=24';
import {SV, PONTOS, onda, fila, sorteia, recorde, anota} from './sobrevive.js?v=24';

export const NIVEIS = [
  {n: TX.niveis[0], hit: 0.3, dano: 0.7, react: 1.7, hp: 0.9, vel: 0.85, xp: 1, faixa: 0.36, itens: 20, aviso: 1.6, voo: 1.8, gran: 25},
  {n: TX.niveis[1], hit: 0.42, dano: 1, react: 1.1, hp: 1, vel: 1, xp: 1.5, faixa: 0.28, itens: 25, aviso: 1.3, voo: 1.5, gran: 35},
  {n: TX.niveis[2], hit: 0.54, dano: 1.25, react: 0.7, hp: 1.1, vel: 1.15, xp: 2.2, faixa: 0.22, itens: 30, aviso: 1, voo: 1.2, gran: 45},
];
// aj: ajuste da missão em cada nível (Recruta, Soldado, Veterano), por cima dos números de NIVEIS. max: inimigos ao mesmo tempo.
// Os valores saem de ferramentas/equilibrio: mudou aqui, meça de novo
export const MISSOES = [
  {
    id: 'c1m1',
    local: 'galpao',
    n: TX.missoes.c1m1[0],
    d: TX.missoes.c1m1[1],
    tipo: 'abates',
    meta: 8,
    max: 2,
    fila: ['assalto', 'assalto', 'invasor'],
    aj: [{}, {max: 3, hit: 0.52, dano: 1.6, react: 0.85}, {max: 3, dano: 1.85}],
  },
  {
    id: 'c1m2',
    local: 'rua',
    n: TX.missoes.c1m2[0],
    d: TX.missoes.c1m2[1],
    tipo: 'tempo',
    meta: 90,
    max: 3,
    fila: ['invasor', 'assalto', 'granadeiro', 'invasor', 'atirador'],
    aj: [{max: 2, dano: 1.1}, {max: 2, hit: 0.42, dano: 0.7}, {max: 2, hit: 0.42, dano: 0.6}],
  },
  {
    id: 'c1m3',
    local: 'garagem',
    n: TX.missoes.c1m3[0],
    d: TX.missoes.c1m3[1],
    tipo: 'chefe',
    meta: 1,
    max: 2,
    fila: ['assalto', 'granadeiro', 'atirador', 'invasor'],
    aj: [{hit: 0.36, dano: 1.85}, {hit: 0.42, dano: 1.75}, {hit: 0.5, dano: 1.65}],
  },
  // Capítulo 2. h: frase de história antes e depois. crit: as duas estrelas além de concluir
  {
    id: 'c2m1',
    cap: 2,
    local: 'garagem',
    n: TX.missoes.c2m1[0],
    d: TX.missoes.c2m1[1],
    h: TX.missoes.c2m1.slice(2),
    tipo: 'municao',
    meta: 10,
    balas: 60,
    levas: [2, 2, 3, 3], // entre uma leva e outra, uma pausa com uma caixa de munição
    max: 2,
    fila: ['assalto', 'invasor', 'assalto', 'invasor', 'assalto', 'atirador', 'invasor'],
    crit: ['balas', 'queda'],
    aj: [
      {caixa: 20, itens: 50, folga: 4, abrigo: 0.3, dano: 0.97},
      {caixa: 18, itens: 50, folga: 4, abrigo: 0.3, dano: 0.93},
      {caixa: 17, itens: 50, folga: 4, abrigo: 0.3, dano: 1.1},
    ],
  },
  {
    id: 'c2m2',
    cap: 2,
    local: 'rua',
    n: TX.missoes.c2m2[0],
    d: TX.missoes.c2m2[1],
    h: TX.missoes.c2m2.slice(2),
    tipo: 'ponto',
    meta: 120,
    max: 3,
    fila: ['assalto', 'invasor', 'assalto', 'invasor', 'atirador'],
    crit: ['ponto', 'pontaria'],
    aj: [{max: 2, ponto: 0.75}, {max: 2, hit: 0.42, dano: 0.65, ponto: 0.6}, {max: 2, hit: 0.46, dano: 0.58, ponto: 0.62, react: 0.8}],
  },
  {
    id: 'c2m3',
    cap: 2,
    local: 'galpao',
    n: TX.missoes.c2m3[0],
    d: TX.missoes.c2m3[1],
    h: TX.missoes.c2m3.slice(2),
    tipo: 'dupla',
    meta: 2,
    max: 2,
    par: ['martelo', 'raio'],
    onda: 4, // quando um dos dois passa da metade da vida perdida, os dois recuam uma vez e mandam estes comuns
    fila: ['atirador', 'granadeiro'], // os corpos de assalto e invasor estão com a dupla. A cada troca entra um reforço, se couber
    crit: ['juntos', 'queda'],
    aj: [{abrigo: 0.3, dano: 0.98}, {abrigo: 0.3, dano: 0.88}, {abrigo: 0.3, dano: 0.75}],
  },
];
const CAPS = [TX.capitulo(1), TX.capitulo(2)],
  capDe = m => m.cap || 1,
  JUNTOS = 20, // segundos entre a queda de um elite e a do outro, para a estrela
  SOBRA = 15; // balas que precisam sobrar, para a estrela
const PATENTES = TX.patentes;
// Patente em que cada arma é liberada, na ordem do arsenal: pistola, SMG, rifle, escopeta, precisão, lança-granadas
const LIBERA = [1, 2, 1, 3, 4, 5],
  ARMAS = TX.armas;
// Esperteza dos inimigos, de 0 a 1: cresce com a patente do jogador e com o nível de combate. Quem começa enfrenta gente que erra;
// de Tenente para cima, eles se cobrem, espiam por outro lado, cercam e saem da mira
export const tatica = (patente, nivel) => Math.min(1, 0.1 + (patente - 1) * 0.065 + nivel * 0.16);
const custo = p => 120 * p * (p - 1),
  KEY = 'arena-carreira',
  PTS = {assalto: 20, invasor: 25, atirador: 35, granadeiro: 35, chefe: 200, martelo: 110, raio: 110};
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
export function createCareer({$, P, say, tone, spawn, sai, limite = () => 9, municao, ponto, clear, begin, exit, lugar = () => 'galpao', mod = {}, despe = () => {}, enche = () => {}, canto = () => false}) {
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
    // Capítulo concluído em um nível. O capítulo 2 abre com o 1 concluído em qualquer nível, e os níveis dependem só do 1
    feito = (cap, n) => MISSOES.every(m => capDe(m) !== cap || est(m.id, n) > 0),
    capAberto = cap => cap === 1 || NIVEIS.some((q, n) => feito(cap - 1, n)),
    aberta = (i, n = S.nivel) => {
      const m = MISSOES[i],
        a = MISSOES[i - 1];
      return !a || capDe(a) !== capDe(m) ? capAberto(capDe(m)) : est(a.id, n) > 0;
    },
    nivelAberto = n => n === 0 || feito(1, n - 1);
  const c = {
    on: false,
    fim: false,
    m: null,
    sel: 0,
    // Na partida, o nível vem com o ajuste daquela missão
    get nivel() {
      return (c.nv && c.aperta && c.aperta(c.nv, c.m.id, S.nivel)) || c.nv || NIVEIS[S.nivel];
    },
    sobrevive: false, // o menu escolheu a sobrevivência, e não uma missão
    sobreviveAberta: () => NIVEIS.some((q, n) => est('c1m1', n) > 0),
    recorde,
    tem: () => (J && J.tem) || {},
    tita: null, // portal: as partes da luta com o Titã (portal/tita.js)
    carta: null, // portal: na tela de fim, oferece levar a arma recém-liberada (portal/arma.js)
    proximo: () => (c.on && !c.sobrevive && MISSOES[c.sel + 1]?.local) || null, // local da missão seguinte, para o portal adiantar
    oferece: null, // portal: mostra as duas melhorias e devolve a escolhida. Sem tela, uma sai no sorteio
    aperta: null, // portal: números dos inimigos contra quem joga com mouse (portal/dificuldade.js)
    nv: null,
    so: null, // única arma permitida na missão
    missoes: MISSOES,
    nomes: TX.tipos,
    get S() {
      return S;
    },
    pat,
    libera: i => pat() >= LIBERA[i],
    quando: i => LIBERA[i],
  };
  let J = null;
  const liberou = (de, ate) => LIBERA.flatMap((l, i) => (l > de && l <= ate ? [i] : [])); // armas liberadas entre duas patentes
  const estrelas = k =>
    '<span class="st" aria-label="' +
    TX.estrelas(k) +
    '">' +
    [0, 1, 2].map(i => `<i class="${i < k ? 'on' : ''}">★</i>`).join('') +
    '</span>';
  c.menu = () => {
    const p = pat(),
      a = custo(p),
      b = custo(p + 1),
      top = p >= PATENTES.length;
    if (!nivelAberto(S.nivel)) S.nivel = 0;
    // Missão fechada neste nível: a primeira do mesmo capítulo, ou a primeira de todas
    if (!aberta(c.sel)) c.sel = MISSOES.findIndex((m, i) => capDe(m) === capDe(MISSOES[c.sel]) && aberta(i));
    if (c.sel < 0) c.sel = 0;
    const cap = capDe(MISSOES[c.sel]);
    $('car').innerHTML =
      `<div class="pt"><b>${PATENTES[p - 1]}</b><span>${top ? S.xp + ' XP' : TX.de(S.xp - a, b - a) + ' XP'}</span></div><div class="bar"><i style="width:${top ? 100 : Math.round(((S.xp - a) / (b - a)) * 100)}%"></i></div><div class="niv">${NIVEIS.map((n, i) => `<button data-n="${i}" aria-pressed="${i === S.nivel}" ${nivelAberto(i) ? '' : 'disabled'}>${n.n}</button>`).join('')}</div><div class="niv caps">${CAPS.map((n, i) => `<button data-c="${i + 1}" aria-pressed="${i + 1 === cap}" ${capAberto(i + 1) ? '' : 'disabled'}>${capAberto(i + 1) ? n : TX.fechado(n, i)}</button>`).join('')}</div>` +
      MISSOES.map((m, i) =>
        capDe(m) !== cap
          ? ''
          : `<button class="mi" data-m="${i}" aria-pressed="${i === c.sel}" ${aberta(i) ? '' : 'disabled'}><b>${m.n}</b><span>${aberta(i) ? m.d : TX.anterior}</span>${estrelas(est(m.id, S.nivel))}</button>`,
      ).join('');
  };
  $('car').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.n) {
      S.nivel = +b.dataset.n;
      save();
    } else if (b.dataset.c) c.sel = MISSOES.findIndex(m => capDe(m) === +b.dataset.c);
    else c.sel = +b.dataset.m;
    c.menu();
    if (c.muda) c.muda();
  });
  c.local = () => (c.sobrevive ? lugar() : MISSOES[c.sel].local);
  // ---- partida
  c.start = () => {
    const m = c.sobrevive ? SV : MISSOES[c.sel];
    mod.zera?.();
    Object.assign(c, {on: true, fim: false, m, nv: c.sobrevive ? onda(1, lugar()) : {...NIVEIS[S.nivel], ...(m.aj ? m.aj[S.nivel] : null), tat: tatica(pat(), S.nivel)}});
    // abrigo: nesta missão eles se escondem mais do que a patente do jogador pediria
    c.nv.tat = Math.min(1, c.nv.tat + (c.nv.abrigo || 0));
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
    if (c.sobrevive) Object.assign(J, {num: 1, fila: fila(1), pts: 0, tem: {}, mortos: 0, grandes: []});
    c.so = m.balas ? 2 : null;
    municao.conta(m.balas ?? null);
    ponto.tira();
    J.hist = m.h ? 3 : 0; // segundos até a frase de história
    if (m.h) J.wait = 5.5;
    $('fim').hidden = true;
    barras();
    const d = new Date().toLocaleDateString('sv');
    if (!S.dias.includes(d)) S.dias = [...S.dias, d].slice(-60);
    save();
    say(m.n + '. ' + m.d, 3);
  };
  c.stop = () => {
    c.on = false;
    mod.zera?.();
    c.larga?.();
    c.so = null;
    municao.conta(null);
    ponto.tira();
    c.nv = null;
    c.fim = false;
    J = null;
    $('fim').hidden = true;
    $('boss').hidden = true;
  };
  // Titã sem lugar na câmera: sai de campo e volta, com a vida que tinha, quando couber
  c.sumiu = b => {
    const e = J && J.par && J.par.find(q => q.b === b);
    if (e) {
      e.b = null;
      J.wait = 1;
    }
    if (J && J.chefe === b) {
      J.chefe = null;
      J.wait = 1;
    }
  };
  c.shot = (n, ok, cab) => {
    if (J) {
      if (ok && J.num && !c.fim) J.pts += cab ? PONTOS.critico : PONTOS.acerto;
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
    if (J.num) {
      J.mortos++;
      J.pts += PONTOS.queda;
      if (mod.cura) P.hp = Math.min(100, P.hp + mod.cura);
      return (canto(cab ? TX.critico : TX.fora(b.n)) || say(cab ? TX.critico : TX.fora(b.n), 1));
    }
    const t = (cab ? TX.critico : TX.fora(b.n)) + '  +' + x + ' XP';
    canto(t) || say(t, 1.3); // no portal, o aviso vai para o canto da tela
    if (b.tipo === 'chefe') return fim(true);
    if ((c.m.tipo === 'abates' || c.m.tipo === 'municao') && J.k >= c.m.meta) fim(true);
    const e = J.par && J.par.find(q => q.b === b);
    if (!e) return;
    Object.assign(e, {morto: true, b: null});
    barras();
    const o = J.par.find(q => !q.morto);
    if (!o) {
      J.entre = J.t - J.caiu;
      return fim(true);
    }
    J.caiu = J.t;
    J.vez = J.par.indexOf(o);
    J.wait = Math.min(J.wait, 1);
    J.furia = 1.4; // depois do aviso de abate
  };
  c.down = () => {
    if (!J || c.fim) return;
    if (J.num) {
      if (!mod.chance) return fimOndas();
      mod.chance = 0;
      return say(TX.sobrevive.chance, 2.4);
    }
    if (P.deaths >= 2) {
      say(TX.caiu, 1);
      fim(false);
    } else say(TX.ultima, 2.6);
  };
  // Entrada dos inimigos: poucos por vez, espaçados, e mais apertado conforme a missão avança. O ambiente limita quantos cabem.
  // Se o reforço do chefe não achar lugar em 8 segundos, desiste
  c.step = (dt, vivos) => {
    if (!J || c.fim) return;
    const m = c.m;
    // Sem espaço para inimigo, o tempo de resistir espera. Até 60 s no total, para a missão nunca ficar sem fim
    if ((m.tipo === 'tempo' || (m.tipo === 'ponto' && ponto.on)) && !vivos && !limite() && (J.parado = (J.parado || 0) + dt) < 60) return;
    // O ponto precisa de chão livre por perto. Enquanto não há, a missão espera, como já espera por espaço para inimigo
    // Espera no máximo 60 s, como o Cerco: depois disso o tempo corre sem a antena, e ela ainda entra se aparecer lugar
    if (m.tipo === 'ponto' && !ponto.on && !ponto.poe()) {
      J.semLugar = (J.semLugar || 0) + dt;
      if (J.semLugar % 6 < dt && J.semLugar < 60) say(TX.aponteChao, 2.4);
      if (J.semLugar < 60) return;
      if (J.semLugar - dt < 60) say(TX.semAntena, 2.6);
    }
    J.t += dt;
    if ((m.tipo === 'tempo' || m.tipo === 'ponto') && J.t >= m.meta) return fim(true);
    if (J.hist > 0 && (J.hist -= dt) <= 0) say(m.h[0], 3.6);
    J.wait -= dt;
    if (m.tipo === 'ponto') {
      barra(0, ponto.hp / ponto.max);
      if (ponto.on && ponto.hp <= 0) {
        say(TX.pontoCaiu, 1.6);
        return fim(false);
      }
    }
    if (m.tipo === 'ondas') return ondas(dt, vivos);
    if (m.tipo === 'dupla') return dupla(dt, vivos);
    if (m.tipo === 'municao' && !seca(dt)) return;
    if (m.tipo === 'chefe' && c.tita) return c.tita(J, m, dt, vivos, {spawn, barra, limite});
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
      barra(0, f);
      if (J.fase < 2 && f < (J.fase ? 0.34 : 0.67)) {
        J.fase++;
        J.wait = 0;
        b.esc = 3.5; // recua e se protege enquanto o reforço chega
        b.gt = 0;
        J.ref = 2;
        say(TX.reforcos, 1.8);
      }
      if (J.ref > 0 && J.wait < -8) J.ref = 0;
      if (J.ref > 0 && J.wait <= 0 && vivos < Math.max(1, limite()) && spawn(m.fila[J.n++ % m.fila.length])) {
        J.ref--;
        J.wait = 1;
      }
      return;
    }
    if (m.tipo === 'municao') {
      // Levas: entra uma, cai inteira, pausa com uma caixa de munição, entra a próxima
      const L = m.levas[J.leva || 0],
        sumidos = J.n - J.k - vivos; // saíram de campo sem morrer, por falta de lugar na câmera: entram de novo
      if (sumidos > 0) {
        J.n -= sumidos;
        J.saiu -= sumidos;
      }
      if ((J.saiu || 0) >= L) {
        if (vivos || J.k < J.n) return;
        J.leva = (J.leva || 0) + 1;
        J.saiu = 0;
        J.wait = 12;
        J.caixa = 1.2;
        say(TX.pausaCaixa, 2.2);
        return;
      }
      if (J.caixa > 0 && (J.caixa -= dt) <= 0 && !municao.caixa()) J.caixa = 0.5;
      if (vivos < Math.min(L, c.nivel.max || m.max, limite()) && J.wait <= 0 && spawn(m.fila[J.n % m.fila.length])) {
        J.n++;
        J.saiu = (J.saiu || 0) + 1;
        J.wait = c.nivel.folga || 1.4;
      }
      return;
    }
    const tempo = m.tipo !== 'abates',
      faltam = tempo ? 99 : m.meta - J.k,
      M = c.nivel.max || m.max,
      max = Math.min(faltam, limite(), tempo ? (J.t < 20 ? 1 : J.t < 60 ? Math.min(2, M) : M) : J.k < 2 && J.t < 25 ? 1 : M);
    if (vivos < max && J.wait <= 0 && spawn(m.fila[J.n++ % m.fila.length])) J.wait = c.nivel.folga || 1.4;
  };
  // Sobrevivência: a onda entra aos poucos; quando cai o último, vem a escolha e depois a próxima
  function ondas(dt, vivos) {
    if (J.escolhe) return;
    J.grandes = J.grandes.filter(b => !b.dead && !b.off);
    barras();
    J.grandes.forEach((b, i) => barra(i, b.hp / b.max));
    if (J.despe) {
      if (despe() === false) return;
      J.despe = false;
    }
    if (J.fila.length) {
      if (vivos >= Math.min(c.nivel.max, limite()) || J.wait > 0) return;
      const b = spawn(J.fila[0]);
      if (!b) return void (J.wait = 0.5);
      J.fila.shift();
      if (['chefe', 'martelo', 'raio'].includes(b.tipo)) J.grandes.push(b);
      J.wait = c.nivel.folga;
      return;
    }
    if (vivos) return;
    const feita = J.num;
    J.pts += PONTOS.onda * feita;
    J.escolhe = sorteia(J.tem, P.hp);
    say(TX.sobrevive.limpa(feita, PONTOS.onda * feita), 2);
    tone(420, 880, 0.4, 'triangle', 0.12);
    if (c.oferece) c.oferece(J.escolhe, melhora);
    else melhora(J.escolhe[Math.floor(Math.random() * J.escolhe.length)]);
  }
  function melhora(q) {
    if (!J || !J.escolhe || c.fim) return;
    J.escolhe = null;
    J.tem[q.k] = (J.tem[q.k] || 0) + 1;
    q.usa(mod, P);
    if (mod.colete) P.colete = 50;
    if (mod.granadas) enche();
    J.num++;
    J.fila = fila(J.num);
    J.wait = 1.8;
    c.nv = onda(J.num, lugar());
    J.despe = true; // Martelo e Raio devolvem os corpos para o assalto e o invasor, depois que o último some do chão
    say(TX.sobrevive.vem(J.num, J.num % 10 === 0 ? 2 : J.num % 5 === 0 ? 1 : 0), 2);
  }
  function fimOndas() {
    c.fim = true;
    say(TX.caiu, 1);
    clear();
    c.larga?.();
    const antes = pat(),
      g = Math.round(J.xp / 2),
      l = lugar(),
      r = recorde(l),
      novo = anota(l, J.pts, J.num),
      j = J;
    S.xp += g;
    save();
    const dep = pat(),
      arma = dep > antes ? LIBERA.map((q, i) => (q > antes && q <= dep ? ARMAS[i] : '')).filter(Boolean) : [];
    c.resultado = {onda: j.num, pontos: j.pts, t: j.t, novo};
    setTimeout(() => {
      if (!c.on || !c.fim || J !== j) return;
      $('fim').innerHTML = `<div><h2>${TX.sobrevive.fim(j.num)}</h2><p class="pts"><b>${TX.sobrevive.pontos(j.pts)}</b>${novo ? `<em>${TX.sobrevive.novo}</em>` : ''}</p><p>${r.pontos ? TX.sobrevive.antes(r.pontos, r.onda) + '. ' : ''}<b>+${g} XP</b>${dep > antes ? TX.fim.patente(PATENTES[dep - 1]) : ''}${arma.length ? TX.fim.arma(arma) : ''}</p>${c.carta ? c.carta(liberou(antes, dep)) : ''}<div class="ln"><button data-f="r" class="main">${TX.sobrevive.denovo}</button><button data-f="i">${TX.fim.inicio}</button></div></div>`;
      $('fim').hidden = false;
      tone(novo ? 420 : 300, novo ? 880 : 140, 0.5, 'triangle', 0.14);
    }, 900);
  }
  // Sem balas no pente nem fora dele: vem uma última caixa. Gastou essa também, a missão acaba. Devolve se a missão continua
  function seca(dt) {
    if (municao.resta() > 0 || municao.voando()) {
      J.seca = 0;
      return true;
    }
    J.seca = (J.seca || 0) + dt;
    if (J.seca < 0.8 || municao.temCaixa()) return true;
    if (!J.ultima) {
      if (municao.caixa()) {
        J.ultima = 1;
        say(TX.ultimaCaixa, 2.4);
      }
      return true;
    }
    if (J.seca < 3) return true;
    say(TX.semMunicao, 1.6);
    fim(false);
    return false;
  }
  // Dupla de elite: um ataca, o outro se protege, e trocam. Quem se protege leva dano normal, só está mais difícil de achar.
  // Onde só cabe um, eles se revezam em campo, cada um com a vida que tinha
  function dupla(dt, total) {
    const m = c.m,
      par = (J.par = J.par || m.par.map(t => ({t, b: null, vida: 1, morto: false})));
    J.vez = J.vez || 0;
    par.forEach((e, i) => {
      if (e.b) e.vida = e.b.hp / e.b.max;
      barra(i, e.morto ? 0 : e.vida);
    });
    const vivos = par.filter(e => !e.morto),
      cabe = limite(),
      campo = vivos.filter(e => e.b);
    // Um deles abaixo de 45% da vida: os dois saem de campo uma vez e o jogador enfrenta uma leva comum
    if (J.onda > 0 || (J.onda === 0 && total > 0)) {
      if (J.onda > 0 && J.wait <= 0 && total < Math.min(2, Math.max(1, cabe)) && spawn(m.fila[J.n++ % m.fila.length])) {
        J.onda--;
        J.wait = 1.4;
      }
      return;
    }
    if (J.onda === 0) {
      J.onda = -1;
      J.wait = 1.5;
      J.troca = 8;
      say(TX.duplaVoltou, 1.6);
    }
    if (J.onda === undefined && vivos.length === 2 && (par[0].vida < 0.45 || par[1].vida < 0.45)) {
      campo.forEach(e => {
        sai(e.b);
        e.b = null;
      });
      J.onda = m.onda;
      J.ref = 0;
      J.wait = 1.5;
      say(TX.recuaram, 2);
      return;
    }
    if (J.furia > 0 && (J.furia -= dt) <= 0) say(TX.ficouSo(c.nomes[vivos[0].t]), 2);
    J.troca = (J.troca ?? 7) - dt;
    const at = par[J.vez];
    // Troca por tempo ou porque quem ataca já apanhou bastante
    if (vivos.length > 1 && at.b && (J.troca <= 0 || (J.marca !== undefined && J.marca - at.vida > 0.22 && J.troca < 5))) {
      J.vez = 1 - J.vez;
      J.troca = c.nivel.troca || 7;
      J.marca = par[J.vez].vida;
      J.ref = 1;
      say(TX.ataca(c.nomes[par[J.vez].t]), 1.1);
      tone(240, 360, 0.25, 'square', 0.06);
    }
    const agora = par[J.vez];
    if (J.marca === undefined && at.b) J.marca = at.vida;
    // Só cabe um: quem não está na vez sai para o outro entrar
    if (cabe === 1 && campo.length && !agora.b) {
      sai(campo[0].b);
      campo[0].b = null;
      J.wait = 0.8;
      return;
    }
    for (const e of [agora, ...vivos.filter(e => e !== agora)]) {
      if (e.b || J.wait > 0 || (campo.length >= Math.max(1, cabe) && cabe < 2) || (cabe === 1 && e !== agora)) continue;
      e.b = spawn(e.t);
      if (e.b) {
        J.wait = 1.4;
        tone(110, 60, 0.9, 'sawtooth', 0.1);
      }
    }
    // Reforço comum: só com os dois em campo e lugar para um terceiro
    if (J.ref && J.wait <= 0 && total < Math.min(3, cabe) && total === campo.length && campo.length === vivos.length && spawn(m.fila[J.n++ % m.fila.length])) {
      J.ref = 0;
      J.wait = 1.4;
    }
    for (const e of vivos)
      if (e.b) {
        const g = vivos.length > 1 && e !== agora;
        if (e.b.guarda !== g) {
          e.b.guarda = g;
          e.b.gt = 0;
          if (!g) e.b.esc = 0;
        }
        e.b.furia = vivos.length === 1;
      }
  }
  // Barras no alto: vida do Titã, da dupla ou do ponto
  function barras() {
    const m = c.m,
      n = m.tipo === 'chefe' || m.tipo === 'ponto' ? 1 : m.tipo === 'dupla' ? 2 : m.tipo === 'ondas' ? J.grandes.length : 0,
      e = $('boss');
    e.hidden = !n;
    e.classList.toggle('ponto', m.tipo === 'ponto');
    const quem = m.tipo + (J.grandes || []).map(b => b.tipo);
    if (e.children.length !== n || quem !== J.barra) {
      const nomes = m.tipo === 'ondas' ? J.grandes.map(b => c.nomes[b.tipo]) : m.tipo === 'dupla' ? m.par.map(t => c.nomes[t]) : m.tipo === 'ponto' ? [TX.ponto] : [''];
      e.innerHTML = nomes.slice(0, n).map(t => `<div>${t ? `<span>${t}</span>` : ''}<i><b></b></i></div>`).join('');
    }
    J.barra = quem;
  }
  const barra = (i, f) => {
    const e = $('boss').children[i];
    if (e) e.querySelector('b').style.transform = `scaleX(${Math.max(0, Math.min(1, f))})`;
  };
  c.hud = () => {
    if (!J) return '';
    const m = c.m;
    if (J.num) return TX.sobrevive.placar(J.num, J.pts);
    if (m.tipo === 'tempo' || m.tipo === 'ponto') {
      const s = Math.max(0, Math.ceil(m.meta - J.t));
      return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
    }
    return m.tipo === 'chefe' ? TX.tipos.chefe : m.tipo === 'dupla' ? TX.de(J.par ? J.par.filter(e => e.morto).length : 0, 2) : TX.de(J.k, m.meta);
  };
  // Critério de cada estrela: [cumpriu, texto]
  const CRIT = {
    pontaria: pr => [pr >= 0.4, TX.crit.pontaria(Math.round(pr * 100))],
    queda: () => [P.deaths === 0, TX.crit.queda],
    balas: () => [municao.resta() >= SOBRA, TX.crit.balas(SOBRA, municao.resta())],
    ponto: () => [ponto.hp >= ponto.max / 2, TX.crit.ponto(Math.round((ponto.hp / ponto.max) * 100))],
    juntos: () => [J.entre < JUNTOS, TX.crit.juntos(JUNTOS, J.entre === undefined ? null : Math.round(J.entre))],
  };
  function fim(ok) {
    c.fim = true;
    clear();
    const m = c.m,
      pr = J.tiros ? J.certos / J.tiros : 0,
      // As duas estrelas além de concluir: cada missão tem as suas
      crit = (m.crit || ['pontaria', 'queda']).map(k => CRIT[k](pr)),
      e = ok ? 1 + crit.filter(q => q[0]).length : 0,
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
      ultima = !MISSOES[i + 1] || capDe(MISSOES[i + 1]) !== capDe(m),
      prox = ok && i + 1 < MISSOES.length && aberta(i + 1),
      sobe = ok && ultima && capDe(m) === 1 && NIVEIS[S.nivel + 1] && nivelAberto(S.nivel + 1);
    setTimeout(
      () => {
        if (!c.on || !c.fim) return;
        $('fim').innerHTML =
          `<div><h2>${ok ? TX.fim.sim : TX.fim.nao}</h2>${estrelas(e)}${ok && m.h ? `<p class="hist">${m.h[1]}</p>` : ''}<ul><li class="${ok ? 'on' : ''}">${TX.fim.concluir}</li>${crit.map(q => `<li class="${ok && q[0] ? 'on' : ''}">${q[1]}</li>`).join('')}</ul><p><b>+${g} XP</b>${dep > antes ? TX.fim.patente(PATENTES[dep - 1]) : ''}${arma.length ? TX.fim.arma(arma) : ''}${sobe ? TX.fim.nivel(NIVEIS[S.nivel + 1].n) : ''}</p>${c.carta ? c.carta(liberou(antes, dep), !!(prox ? MISSOES[i + 1] : m).balas) : ''}<div class="ln">${prox ? `<button data-f="p" class="main">${ultima ? CAPS[1] : TX.fim.proxima}</button>` : ''}${sobe ? `<button data-f="s" class="${prox ? '' : 'main'}">${TX.fim.jogar(NIVEIS[S.nivel + 1].n)}</button>` : ''}<button data-f="r" class="${prox || sobe ? '' : 'main'}">${TX.fim.repetir}</button><button data-f="i">${TX.fim.inicio}</button></div></div>`;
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
