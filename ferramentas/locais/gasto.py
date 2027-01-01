# Textura de desgaste das paredes do portal, que se repete sem emenda. Vermelho: manchas grandes. Verde: grão fino. Azul: trincas
# python3 ferramentas/locais/gasto.py portal/locais/gasto.jpg
import sys
import numpy as np
from PIL import Image
N = 512; r = np.random.RandomState(4)
def ruido(beta, lo=0, hi=1e9):
    f = np.fft.fftfreq(N) * N; k = np.hypot(*np.meshgrid(f, f)); k[0, 0] = 1
    a = np.fft.fft2(r.randn(N, N)) * k ** -beta * (k >= lo) * (k <= hi); x = np.fft.ifft2(a).real
    return (np.argsort(np.argsort(x.ravel())) / (N * N - 1)).reshape(N, N) # espalha por igual de 0 a 1
mancha = ruido(1.75, 2); grao = ruido(.55, 24)
# Trincas: beiras de células tortas, só em parte do desenho
P = r.rand(26, 2) * N; y, x = np.mgrid[0:N, 0:N].astype(float); w1, w2 = (ruido(1.6, 3) - .5) * 70, (ruido(1.6, 3) - .5) * 70; x2, y2 = x + w1, y + w2
D = np.stack([np.hypot((x2 - a + N / 2) % N - N / 2, (y2 - b + N / 2) % N - N / 2) for a, b in P]); D.sort(0)
tr = np.clip(1 - (D[1] - D[0]) / 2.6, 0, 1) * np.clip((ruido(1.8, 2) - .45) * 5, 0, 1)
Image.fromarray((np.stack([mancha, grao, tr], 2) * 255).astype(np.uint8)).save(sys.argv[1], quality=86, subsampling=0)
