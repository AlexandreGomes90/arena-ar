// Espaço livre em volta do jogador. Em vez de montar móveis com pontos soltos, mede em cada direção
// até onde dá para andar. O inimigo só aparece antes do primeiro obstáculo, então nunca precisa ser cortado.
const N = 24,
  W = (Math.PI * 2) / N,
  TAU = Math.PI * 2,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Distância mínima do inimigo quando não há leitura do lugar. Com leitura, quem decide é o perfil do ambiente
export const PERTO = 2.4,
  LONGE = 10;
const VAO = 3,
  COLADO = 1.35; // distância mínima em lugar pequeno
export const BAIXO = 1.35; // até esta altura, dá para ver por cima
export function createField() {
  const queda = new Float32Array(N).fill(Infinity), // distância até o desnível, em cada direção
    free = new Float32Array(N),
    seen = new Uint8Array(N),
    antes = [0, 1, 2].map(() => new Float32Array(N)); // o que as três leituras anteriores disseram
  let cx = 0,
    cz = 0,
    bom = null,
    prof = 0, // até onde o lugar vai, já confirmado
    firme = 0,
    raso = 0,
    fresh = true;
  const f = {
    N,
    free,
    seen,
    known: 0,
    mesa: false, // há uma mesa de verdade na frente da pessoa, reconhecida pela câmera
    segura: false, // ainda não se sabe se a superfície lida é chão ou tampo de mesa: ninguém entra
    recuo: false, // há um piso mais baixo que pode ser o chão de verdade: fica longe dele
    gente: null, // diz se há uma pessoa reconhecida naquela direção
    ocupado: null, // diz se há um móvel baixo naquele ponto
    vista: 2.8, // a que distância o inimigo cabe na tela da cintura para cima. Celular deitado com as barras do navegador pede mais
    perfil: {tipo: 'fechado', alcance: 0, perto: 1.7, limite: 0, lido: false},
    reset() {
      free.fill(0);
      seen.fill(0);
      fresh = true;
      bom = null;
      queda.fill(Infinity);
      f.known = 0;
      prof = firme = raso = 0;
    },
    // pts: pontos {x,y,z} com o chão em y=0; alto: altura do celular
    update(pts, x, z, alto = 1.4) {
      cx = x;
      cz = z;
      const s = Array.from({length: N}, () => []),
        piso = Array.from({length: N}, () => []),
        vala = new Uint16Array(N),
        passa = Array.from({length: N}, () => []); // onde o olhar cruzou a altura do chão e seguiu para baixo
      for (const p of pts) {
        if (p.y > 2.1) continue;
        const dx = p.x - x,
          dz = p.z - z,
          d = Math.hypot(dx, dz);
        if (d < 0.4 || d > 30) continue;
        const k = Math.floor(((Math.atan2(dx, -dz) + Math.PI * 2) % (Math.PI * 2)) / W) % N;
        if (p.y < -0.28) {
          // Degrau de 40 cm já conta. De longe a leitura do chão balança mais, e a folga cresce
          if (p.y < -0.31 - 0.025 * d) {
            vala[k]++; // piso mais baixo: varanda, escada, mezanino
            passa[k].push((d * alto) / (alto - p.y));
          }
          continue;
        }
        if (p.y < 0.25) piso[k].push(d);
        else s[k].push([d, dx, dz, p.y]);
      }
      // O obstáculo é o primeiro grupo de pontos, não a média: através do vidro a câmera enxerga a sala de dentro, e a moldura fica antes
      const borda = Array(N).fill(null),
        fundo = new Float32Array(N),
        baixos = Array(N).fill(null),
        // Coisa entre 0,95 e 1,35 m, sem nada mais alto junto: guarda-corpo, meia parede ou gente sentada. Guarda a distância.
        // Garrafa em cima da mesa não conta, porque a mesa continua depois dela
        meia = s.map(a => {
          const q = a.find(q => q[0] < 3.4 && q[3] > 0.95 && q[3] < BAIXO);
          if (!q || a.some(p => p[3] > BAIXO + 0.05 && Math.abs(p[0] - q[0]) < 0.35)) return 0;
          return a.some(p => p[0] > q[0] + 0.25 && p[0] < q[0] + 0.7 && p[3] < 0.9 && p[3] > 0.45) ? 0 : q[0];
        }),
        raw = s.map((a, k) => {
          a.sort((p, q) => p[0] - q[0]);
          // Sem obstáculo lido, o chão visto prova o espaço: gramado e quintal vazio quase não têm outros pontos
          if (a.length < 4) {
            const q = piso[k].sort((p, q) => q - p);
            return q.length < 3 ? 0 : clamp(Math.min(q[2], a.length ? a[0][0] : Infinity) - 0.3, 0, LONGE);
          }
          let i = 0;
          while (i + 3 < a.length && a[i + 3][0] - a[i][0] >= 0.45) i++;
          // Mesa, sofá ou gente sentada: baixo, e com coisa vista bem atrás. Anota, e depois vê se dá para passar
          if (i + 3 < a.length) {
            let e = i;
            while (e + 1 < a.length && a[e + 1][0] - a[e][0] < 0.45) e++;
            const alto = a.slice(i, e + 1).map(q => q[3]).sort((p, q) => q - p)[Math.min(2, e - i)];
            if (alto < BAIXO && a.length - e - 1 >= 4 && a[e + 1][0] - a[e][0] > 0.7)
              baixos[k] = {
                alto,
                frente: a[i][0],
                fim: a[e][0],
                alem: a[e + 1][0],
              };
          }
          if (i + 3 >= a.length) i = a.length >> 2;
          borda[k] = a[i];
          let e = i;
          while (e + 1 < a.length && a[e + 1][0] - a[e][0] < 0.6) e++;
          fundo[k] = a[e][0];
          return clamp(a[i][0] - 0.3, 0, LONGE);
        });
      // Leitura recente ainda tem poucos pontos da mureta e muitos do prédio de trás. Se o obstáculo baixo do lado continua aqui, mesmo com um ponto só, ele vale
      for (const [k, b] of [...borda].entries()) {
        if (!b) continue;
        for (const lado of [1, N - 1]) {
          const q = borda[(k + lado) % N];
          if (!q || q[0] > b[0] - 0.5) continue;
          if (s[(k + lado) % N].some(p => p[3] > BAIXO && Math.abs(p[0] - q[0]) < 0.4)) continue; // parede não precisa: tem ponto de sobra
          const c = s[k].find(p => p[3] < BAIXO && p[0] < b[0] - 0.5 && Math.hypot(p[1] - q[1], p[2] - q[2]) < 0.35 + q[0] * W);
          if (c) raw[k] = Math.min(raw[k], Math.max(0, c[0] - 0.3));
        }
      }
      // Porta de vidro: a câmera só marca as molduras e enxerga a sala de dentro. Vão de até 3 m entre dois obstáculos fecha na linha reta entre eles
      // Só é moldura se o que vem logo depois dela, para dentro do vão, estiver bem mais longe. Em parede contínua a distância cresce aos poucos
      const moldura = (k, passo, fim) => {
        for (let q = (k + passo + N) % N; q !== fim; q = (q + passo + N) % N)
          if (raw[q]) return (borda[q] ? borda[q][0] : raw[q] + 0.3) - fundo[k] > 0.8;
        return false;
      };
      const teto = new Float32Array(N).fill(Infinity);
      for (let i = 0; i < N; i++)
        for (let n = 2; n <= N / 2 - 1; n++) {
          const j = (i + n) % N,
            a = borda[i],
            b = borda[j];
          if (
            !a ||
            !b ||
            Math.hypot(a[1] - b[1], a[2] - b[2]) > VAO ||
            !moldura(i, 1, j) ||
            !moldura(j, -1, i)
          )
            continue;
          for (let m = 1; m < n; m++) {
            const k = (i + m) % N;
            for (const g of [k, k + 0.5, k + 1]) {
              const ux = Math.sin(g * W),
                uz = -Math.cos(g * W),
                ex = b[1] - a[1],
                ez = b[2] - a[2],
                det = ux * ez - uz * ex;
              if (Math.abs(det) < 1e-6) continue;
              const d = (a[1] * ez - a[2] * ex) / det;
              if (d > 0) teto[k] = Math.min(teto[k], Math.max(0, d - 0.3));
            }
          }
        }
      for (let i = 0; i < N; i++) if (raw[i] > teto[i]) raw[i] = teto[i];
      mapeia(pts);
      passar(raw, borda, baixos, piso, vala, meia, s);
      // Piso mais baixo à vista: o inimigo não passa de onde o chão daqui termina, mesmo sem guarda-corpo
      for (let i = 0; i < N; i++)
        if (vala[i] + vala[(i + 1) % N] + vala[(i + N - 1) % N] >= 6) {
          // O chão daqui é o pedaço contínuo a partir da pessoa. Depois de uma falha já é outra coisa: um muro lá longe, na mesma altura
          const c = piso[i].sort((p, q) => p - q);
          let e = 0;
          while (e + 1 < c.length && c[e + 1] - c[e] < 0.6) e++;
          // E se a câmera viu o piso de baixo por ali, naquele ponto não há chão: o olhar passou
          const v = (passa[i].length > 2 ? passa[i] : [...passa[i], ...passa[(i + 1) % N], ...passa[(i + N - 1) % N]]).sort((p, q) => p - q),
            beira = Math.min(c.length ? c[Math.floor(e * 0.7)] : 0, v[Math.floor(v.length * 0.1)]);
          raw[i] = Math.min(raw[i], Math.max(0, beira - 0.3));
          queda[i] = raw[i];
        } else queda[i] = Infinity;
      if (f.recuo) {
        const perto = queda.map((q, i) => (q < Infinity || queda[(i + 1) % N] < Infinity || queda[(i + N - 1) % N] < Infinity ? 1 : 0));
        for (let i = 0; i < N; i++) if (perto[i]) raw[i] = queda[i] = 0;
      }
      if (f.segura) {
        raw.fill(0);
        bom = null;
      }
      // Fechar vale na hora. Abrir, só até onde uma das três leituras anteriores também chegou
      for (let i = 0; i < N; i++) {
        const r = raw[i];
        if (fresh) antes[0][i] = antes[1][i] = antes[2][i] = 0;
        else raw[i] = Math.min(r, Math.max(antes[0][i], antes[1][i], antes[2][i]));
        antes[0][i] = antes[1][i];
        antes[1][i] = antes[2][i];
        antes[2][i] = r;
      }
      // Setor sem pontos fica fechado: parede lisa não dá referência à câmera. Só um buraco isolado entre dois setores lidos é preenchido
      f.known = 0;
      for (let i = 0; i < N; i++) {
        const a = raw[(i + 1) % N],
          b = raw[(i - 1 + N) % N];
        seen[i] = antes[2][i] ? 1 : 0; // o que se leu agora, mesmo ainda sem confirmação para abrir
        f.known += seen[i];
        let v = raw[i] || (a && b ? Math.min(a, b) : 0);
        // Vão estreito entre duas molduras conta como fechado
        if (a && b && v) v = Math.min(v, Math.max(a, b) + 0.5);
        free[i] =
          fresh || !free[i] || !v
            ? v
            : v < free[i]
              ? free[i] + (v - free[i]) * 0.7
              : free[i] + (v - free[i]) * 0.3;
        // Desnível não espera a média: vale na hora
        free[i] = Math.min(free[i], queda[i]);
      }
      if (bom && queda.some((q, i) => q < bom.free[i] - 0.05)) bom = null;
      fresh = false;
      medir();
      // Um ponto errado no caminho encurta o lugar por um ou dois segundos e traria o inimigo para cima da pessoa.
      // Profundidade já vista em três leituras só é trocada por uma bem menor depois de mais três
      if (f.perfil.limite) {
        const a = f.perfil.alcance;
        if (firme >= 3 && a < prof * 0.75 && ++raso <= 3) f.perfil = {...f.perfil, limite: 0};
        else {
          firme = raso > 3 || a < prof * 0.75 ? 1 : firme + 1;
          prof = firme < 3 ? a : Math.max(a, prof * 0.96);
          raso = 0;
        }
      }
      // Uma leitura ruim no mesmo lugar não apaga o espaço que estava bom há poucos segundos
      if (f.perfil.limite) bom = {free: free.slice(), cabe: cabe.slice(), perfil: f.perfil, cx, cz, q: 0};
      else if (bom && ++bom.q <= 9 && Math.hypot(cx - bom.cx, cz - bom.cz) < 1) {
        free.set(bom.free);
        cabe.set(bom.cabe);
        f.perfil = bom.perfil;
        [cx, cz] = [bom.cx, bom.cz];
      }
    },
    // Há um desnível entre a pessoa e este ponto?
    cai(x, z) {
      const k = Math.floor(((Math.atan2(x - cx, -(z - cz)) + TAU) % TAU) / W) % N;
      return Math.hypot(x - cx, z - cz) > queda[k] + 0.05;
    },
    // Um pé cabe aqui? Além da mesa, só com chão visto
    pisa(x, z) {
      const k = Math.floor(((Math.atan2(x - cx, -(z - cz)) + TAU) % TAU) / W) % N;
      return Math.hypot(x - cx, z - cz) < depois[k] + 0.1 || provado(x, z);
    },
    // Espaço livre na direção do ponto, considerando a largura do corpo
    at(x, z, corpo = 0.3) {
      const d = Math.hypot(x - cx, z - cz) || 0.01,
        a = Math.atan2(x - cx, -(z - cz)) + TAU,
        h = Math.atan(corpo / d);
      let v = Infinity;
      for (let i = Math.floor((a - h) / W); i <= Math.floor((a + h) / W); i++) v = Math.min(v, free[i % N]);
      return v;
    },
    // Lugares onde um inimigo cabe inteiro, em coordenadas do mundo, do mais perto ao mais longe. Sem lugar, a lista volta vazia
    places() {
      const o = [],
        p = f.perfil.perto;
      for (let k = 0; k < 2 * N; k++) {
        const r = cabe[k];
        if (r < p) continue;
        const n = Math.ceil((r - p) / (f.mesa ? 0.6 : 1.3)),
          a = (k * W) / 2;
        for (let i = 0; i <= n; i++) {
          const d = n ? p + ((r - p) * i) / n : r;
          const x = cx + Math.sin(a) * d,
            z = cz - Math.cos(a) * d;
          if ((!f.ocupado || !f.ocupado(x, z)) && f.pisa(x, z)) o.push([x, z]);
        }
      }
      return o;
    },
  };
  // Atrás de móvel baixo o inimigo só pode ficar com prova de que ali é o mesmo cômodo. Na dúvida, o móvel vale como parede:
  // guarda-corpo de varanda também é baixo, e um inimigo do lado de fora atrairia a pessoa para a borda
  // Só com uma mesa reconhecida na frente da pessoa. Sem ela, todo móvel baixo é parede: visto de cima da mureta, o prédio do lado parece chão
  // Atrás da mesa, ele só pisa onde a câmera viu chão naquele ponto: nada de deduzir pelo que há dos lados
  const depois = new Float32Array(N).fill(Infinity),
    chaoVisto = new Map(),
    casa = (x, z) => Math.floor(x / 0.3) * 4096 + Math.floor(z / 0.3);
  function mapeia(pts) {
    depois.fill(Infinity);
    chaoVisto.clear();
    if (!f.mesa) return;
    for (const p of pts) {
      if (p.y > 1.6) continue;
      const k = casa(p.x, p.z),
        c = chaoVisto.get(k) || {n: 0, pe: 0, vao: 0};
      if (p.y < -0.5) c.vao++;
      else if (Math.abs(p.y) < 0.2) c.n++;
      else if (p.y > 0.3) c.pe++;
      chaoVisto.set(k, c);
    }
  }
  function provado(x, z) {
    let n = 0;
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++) {
        const c = chaoVisto.get(casa(x + i * 0.3, z + j * 0.3));
        if (!c) continue;
        if (c.vao > 1) return false;
        if (c.pe < 2) n += c.n; // ponto baixo em parede não é chão
      }
    return n >= 3;
  }
  function passar(raw, borda, baixos, piso, vala, meia, s) {
    if (!f.mesa) return;
    const livre = k => baixos[k] && !vala[k] && !vala[(k + 1) % N] && !vala[(k + N - 1) % N],
      // Pessoa sentada do outro lado não é barreira. Pessoa na frente de um guarda-corpo é: ele continua dos lados dela
      deGente = k => f.gente && f.gente((k + 0.5) * W),
      continua = k => {
        const lado = s => {
          for (let i = 1; i < 5; i++) {
            const q = (k + s * i + N) % N;
            if (!deGente(q)) return meia[q] && Math.abs(meia[q] - meia[k]) < 0.5;
          }
          return false;
        };
        return lado(1) || lado(-1);
      },
      alta = k => meia[k] && !(deGente(k) && !continua(k)),
      // Acima de 0,95 m só gente, que é estreita ou foi reconhecida pela câmera. Coisa comprida dessa altura é guarda-corpo ou meia parede,
      // mesmo com falhas na leitura no meio dela
      grade = new Set(),
      abre = [];
    for (let k = 0; k < N; k++) {
      if (!alta(k)) continue;
      const run = [k];
      for (let i = 1, falha = 0; i < N && falha < 3; i++) {
        const q = (k + i) % N;
        if (alta(q)) {
          run.push(i);
          falha = 0;
        } else falha++;
      }
      const n = run.length > 1 ? run.at(-1) + 1 : 1;
      if (2 * meia[k] * Math.sin(Math.min(Math.PI, n * W) / 2) > 1) for (let i = -1; i <= n; i++) grade.add((k + i + N) % N);
    }
    for (let k = 0; k < N; k++) {
      if (!livre(k)) continue;
      const b = baixos[k];
      if (b.frente > 1.3) continue; // só a mesa em que a pessoa está
      if (grade.has(k)) continue;
      // Chão do outro lado, visto nesta mesma direção. O tampo esconde o que está logo atrás dele: a prova aparece mais adiante
      const c = piso[k].filter(d => d > b.fim + 0.15 && provado(cx + Math.sin((k + 0.5) * W) * d, cz - Math.cos((k + 0.5) * W) * d)).sort((p, q) => p - q);
      if (c.length < 3) continue;
      b.chao = c[Math.floor((c.length - 1) * 0.9)];
      abre.push(k);
    }
    const passa = new Set(abre);
    for (const k of abre) {
      // Linha reta entre as paredes dos dois lados: porta de vidro larga e varanda acabam nela
      const acha = s => {
        for (let i = 1; i < N / 2; i++) {
          const q = (k + s * i + N) % N;
          // Outro pedaço da mesma mesa, sem prova de chão, não é parede: só não ganha espaço
          if (borda[q] && !passa.has(q) && !(livre(q) && !grade.has(q) && baixos[q].frente <= 1.3 && baixos[q].alto < 0.95)) return {q, i};
        }
        return null;
      };
      const e = acha(-1),
        d = acha(1),
        b = baixos[k];
      let lim = Math.min(b.alem - 0.3, b.chao);
      // Mesa bem na frente ocupa quase toda a vista, e aí não há linha entre paredes: vale até a primeira coisa vista atrás dela
      const largo = !e || !d || e.i + d.i > N / 2 - 4,
        p = largo ? null : borda[e.q],
        q = largo ? null : borda[d.q];
      for (const g of largo ? [] : [k, k + 0.5, k + 1]) {
        const ux = Math.sin(g * W),
          uz = -Math.cos(g * W),
          ex = q[1] - p[1],
          ez = q[2] - p[2],
          det = ux * ez - uz * ex;
        if (Math.abs(det) < 1e-6) continue;
        const t = (p[1] * ez - p[2] * ex) / det;
        lim = t > 0 ? Math.min(lim, t - 0.3) : 0;
      }
      // Porta de vidro larga com a mesa na frente: a moldura aparece dos dois lados, e o que se vê entre elas está bem mais longe
      const altos = s.map(a => a.find(q => q[3] > BAIXO + 0.05)),
        // Até onde a coisa alta continua sem falha: parede lateral vai até o canto, moldura acaba logo
        acaba = altos.map((q, i) => {
          if (!q) return 0;
          let d = q[0];
          for (const t of s[i]) if (t[3] > BAIXO + 0.05 && t[0] > d && t[0] - d < 0.6) d = t[0];
          return d;
        }),
        depoisDe = q => (altos[q] ? altos[q][0] : baixos[q] ? baixos[q].alem : 0);
      for (let i = 1; i < N / 2; i++)
        for (let j = 1; i + j < N / 2; j++) {
          const A = (k - i + N) % N,
            B = (k + j) % N,
            a = altos[A],
            c = altos[B];
          if (!a || !c || Math.hypot(a[1] - c[1], a[2] - c[2]) > 7) continue;
          const dA = depoisDe((A + 1) % N),
            dB = depoisDe((B - 1 + N) % N);
          if (!dA || !dB || dA - acaba[A] < 0.8 || dB - acaba[B] < 0.8) continue;
          for (const g of [k, k + 0.5, k + 1]) {
            const ux = Math.sin(g * W),
              uz = -Math.cos(g * W),
              ex = c[1] - a[1],
              ez = c[2] - a[2],
              det = ux * ez - uz * ex;
            if (Math.abs(det) < 1e-6) continue;
            const t = (a[1] * ez - a[2] * ex) / det;
            if (t > 0) lim = Math.min(lim, t - 0.3);
          }
        }
      if (lim > b.fim + 0.35) {
        raw[k] = Math.min(lim, LONGE);
        depois[k] = b.fim;
      }
    }
  }
  // Perfil do ambiente: até onde um corpo inteiro cabe em 48 direções decide distância mínima, distância máxima e quantos inimigos por vez
  const cabe = new Float32Array(2 * N);
  function medir() {
    // Primeiro, só direções com folga dos dois lados. Um ponto visto pela porta de outro lugar da sala pode sobrar atrás da parede, e a folga evita cair nele
    const terceiro = () => [...cabe].sort((a, b) => b - a)[2];
    for (let k = 0; k < 2 * N; k++) {
      const i = k >> 1,
        r = Math.min(free[i], free[(i + 1) % N], free[(i - 1 + N) % N]);
      cabe[k] = k % 2 ? r : 0;
    }
    // Lugar pequeno não tem essa folga: vale o corpo caber, e sempre perto
    if (terceiro() < 2.4)
      for (let k = 0; k < 2 * N; k++) {
        const s = Math.sin((k * W) / 2),
          c = -Math.cos((k * W) / 2);
        let d = Math.min(4, Math.max(free[(k >> 1) % N], free[((k >> 1) + N - 1) % N]));
        // Quarto com cama: o corpo cabe perto da parede, a partir de 1,35 m
        while (d >= COLADO && f.at(cx + s * d, cz + c * d, 0.22) < d) d -= 0.1;
        cabe[k] = d < COLADO ? 0 : d;
      }
    // O terceiro maior valor, para um ponto solto não fazer um quarto parecer quintal
    const alcance = terceiro(),
      amplos = cabe.filter(d => d >= (f.perfil.tipo === 'aberto' ? 4.4 : 5)).length,
      // Menos de 1,7 m só onde não cabe de outro jeito, como em um quarto com cama
      // O ponto mais fundo em que duas direções vizinhas concordam. Em lugar pequeno é ali que o inimigo fica: a 1,4 m, ele não cabe na tela
      fundo = Math.max(...cabe.map((d, k) => Math.min(d, Math.max(cabe[(k + 1) % (2 * N)], cabe[(k + 2 * N - 1) % (2 * N)], cabe[(k + 2) % (2 * N)], cabe[(k + 2 * N - 2) % (2 * N)])))),
      apertado = alcance < 3.3,
      ate = apertado ? fundo : alcance,
      perto = ate < 2 ? Math.max(COLADO, ate - 0.2) : apertado ? clamp(ate * 0.8, 1.8, f.vista) : clamp(ate * 0.72, 1.8, f.vista);
    const tipo = ate < perto ? 'fechado' : amplos >= 4 ? 'aberto' : apertado ? 'pequeno' : 'médio';
    f.perfil = {
      tipo,
      alcance: ate,
      perto,
      limite: {fechado: 0, pequeno: 1, médio: 2, aberto: 3}[tipo],
      lido: f.known >= 6,
    };
  }
  return f;
}
