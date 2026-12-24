// Fita métrica: descobre quantos metros vale uma unidade do rastreio.
// A câmera sabe o formato do lugar, não o tamanho. O sensor de movimento sabe o tamanho: mede a aceleração em metros por segundo ao quadrado.
// Os dois sentem o mesmo balanço da mão. A razão entre eles é a escala. Nada disso sai do aparelho.
const DT = 0.025,
  JANELA = 5, // segundos de balanço comparados por vez
  S = 0.11, // largura do filtro: fica com o balanço da mão e joga fora o tremor e o desvio lento
  M = Math.ceil((3.5 * S) / DT),
  G0 = [],
  G2 = [];
for (let i = -M; i <= M; i++) {
  const t = i * DT,
    g = (Math.exp((-t * t) / (2 * S * S)) / (S * Math.sqrt(2 * Math.PI))) * DT;
  G0.push(g);
  G2.push(g * ((t * t) / S ** 4 - 1 / S ** 2));
}
const gira = (q, x, y, z) => {
  const a = 2 * (q.y * z - q.z * y),
    b = 2 * (q.z * x - q.x * z),
    c = 2 * (q.x * y - q.y * x);
  return [x + q.w * a + q.y * c - q.z * b, y + q.w * b + q.z * a - q.x * c, z + q.w * c + q.x * b - q.y * a];
};
export function createFita() {
  let sensor = [],
    camera = [],
    notas = [],
    ultima = 0;
  const f = {
    metro: 0, // metros por unidade do rastreio; 0 enquanto não há medida confiável
    notas: 0,
    viva: false, // o aparelho está mandando o balanço
    reset() {
      sensor = [];
      camera = [];
      notas = [];
      ultima = 0;
      f.metro = f.notas = 0;
      f.viva = false;
    },
    // a: aceleração sem a gravidade; g: com a gravidade; giro: ângulo da tela em graus
    sente(t, a, g, giro = 0) {
      if (!a || !g || a.x === null || a.x === undefined || g.x === null || g.x === undefined) return;
      const c = Math.cos((giro * Math.PI) / 180),
        s = Math.sin((giro * Math.PI) / 180),
        r = v => [v.x * c - v.y * s, v.x * s + v.y * c, v.z];
      sensor.push([t / 1000, r(a), r({x: g.x - a.x, y: g.y - a.y, z: g.z - a.z})]);
      f.viva = sensor.length > 20;
      if (sensor.length > 900) sensor.splice(0, 300);
    },
    // Posição e giro crus do rastreio, antes de qualquer acerto de escala
    olha(t, p, q) {
      camera.push([t / 1000, [p.x, p.y, p.z], {x: q.x, y: q.y, z: q.z, w: q.w}]);
      if (camera.length > 900) camera.splice(0, 300);
    },
    le() {
      const fim = Math.min(sensor.length ? sensor.at(-1)[0] : 0, camera.length ? camera.at(-1)[0] - 0.16 : 0);
      if (f.notas >= 8 || fim - ultima < 1.2) return f.metro;
      const ini = Math.max(fim - JANELA, sensor.length ? sensor[0][0] : fim, camera.length ? camera[0][0] : fim),
        n = Math.floor((fim - ini) / DT);
      if (n * DT < 2.5) return f.metro;
      ultima = fim;
      const nota = compara(ini, n);
      if (nota) notas.push(nota);
      if (notas.length > 14) notas.shift();
      f.notas = notas.length;
      if (notas.length < 2) return f.metro;
      const o = notas.map(q => q[0]).sort((a, b) => a - b),
        meio = (o[(o.length - 1) >> 1] + o[o.length >> 1]) / 2,
        junto = o.filter(v => Math.abs(v - meio) < 0.35).length;
      // As medidas têm de concordar entre si. Se discordam, é melhor não saber
      f.metro = junto >= 2 && junto > o.length * 0.6 ? Math.exp(meio) : 0;
      return f.metro;
    },
  };
  function busca(l, t, i) {
    while (i + 1 < l.length && l[i + 1][0] < t) i++;
    return i;
  }
  function compara(ini, n) {
    let melhor = null;
    // A imagem chega um pouco depois do sensor. O atraso muda de aparelho para aparelho: vale o que encaixa melhor
    for (let atraso = -0.02; atraso <= 0.16; atraso += 0.03) {
      const A = [[], [], []],
        P = [[], [], []];
      let is = 0,
        ic = 0,
        lado = 0,
        falha = 0;
      for (let i = 0; i < n; i++) {
        const t = ini + i * DT;
        is = busca(sensor, t, is);
        ic = busca(camera, t + atraso, ic);
        const s = sensor[is],
          a = camera[ic],
          b = camera[Math.min(ic + 1, camera.length - 1)],
          u = b[0] > a[0] ? Math.max(0, Math.min(1, (t + atraso - a[0]) / (b[0] - a[0]))) : 0;
        if (t - s[0] > 0.12 || b[0] - a[0] > 0.25) falha++;
        const v = gira(a[2], ...s[1]);
        lado += gira(a[2], ...s[2])[1] / (Math.hypot(...s[2]) || 1);
        for (let k = 0; k < 3; k++) {
          A[k].push(v[k]);
          P[k].push(a[1][k] + (b[1][k] - a[1][k]) * u);
        }
      }
      lado /= n;
      // A gravidade do sensor tem de apontar na vertical da câmera. iPhone e Android usam sinais opostos: o sinal sai daqui
      if (falha > n * 0.08 || Math.abs(lado) < 0.8) continue;
      let xy = 0,
        xx = 0,
        yy = 0;
      for (let k = 0; k < 3; k++) {
        const x = [],
          y = [];
        for (let i = M; i < n - M; i += 2) {
          let p = 0,
            q = 0;
          for (let j = -M; j <= M; j++) {
            p += (P[k][i + j] - P[k][i]) * G2[j + M];
            q += A[k][i + j] * G0[j + M];
          }
          x.push(p);
          y.push(q * Math.sign(lado));
        }
        const mx = x.reduce((s, v) => s + v, 0) / x.length,
          my = y.reduce((s, v) => s + v, 0) / y.length;
        for (let i = 0; i < x.length; i++) {
          xy += (x[i] - mx) * (y[i] - my);
          xx += (x[i] - mx) ** 2;
          yy += (y[i] - my) ** 2;
        }
      }
      const c = xy / Math.sqrt(xx * yy || 1),
        forca = Math.sqrt(yy / Math.max(1, (n - 2 * M) / 2));
      if (!melhor || c > melhor[1]) melhor = [Math.log(Math.sqrt(yy / (xx || 1))), c, forca];
    }
    // Parado demais, ou os dois não contam a mesma história: não serve
    return melhor && melhor[1] > 0.7 && melhor[2] > 0.035 ? melhor : null;
  }
  return f;
}
