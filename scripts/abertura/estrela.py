"""A estrela da tela de carregamento da abertura (2026-12-02, Guilherme: "pode ser uma especie de estrela e quando
carregar a pessoa tem que clicar nela e ela explode [...] essa estrela tem que seguir o padrão do site de ser algo
mais realista").

Uma estrela vista de perto, feita de física e não de enfeite (regra do projeto: nada de raios, coroa ou anel
decorativos em volta da estrela): uma esfera de plasma com escurecimento de borda (a lei quadrática das estrelas do
tipo do Sol), granulação (as células de convecção, um ruído celular 3D na superfície da esfera: perto da borda elas
encolhem sozinhas, como numa esfera de verdade), duas manchas pequenas e a cor do corpo negro, do branco quente no
centro ao laranja da borda. O brilho em volta (o que a luz forte faz no olho e na lente) é do CSS.

Duas texturas com granulação diferente: a página troca uma pela outra devagar e a superfície "ferve".
Saída: public/ativos/abertura/estrela-1.webp e estrela-2.webp (PNG intermediário em %TEMP%).
Uso: python scripts/abertura/estrela.py
"""
import os
import pathlib
import struct
import subprocess
import tempfile
import zlib

import numpy as np

RAIZ = pathlib.Path(__file__).resolve().parents[2]
SAIDA = RAIZ / 'public' / 'ativos' / 'abertura'
TAM = 640
R = 0.99                      # raio do disco no quadro (-1 a 1): o disco enche o círculo (senão sobrava uma faixa escura entre ele e o brilho)


def ffmpeg():
    base = pathlib.Path(os.environ.get('LOCALAPPDATA', '')) / 'Microsoft' / 'WinGet' / 'Packages'
    for exe in base.glob('Gyan.FFmpeg*/**/bin/ffmpeg.exe'):
        return str(exe)
    return 'ffmpeg'


def png(caminho, rgba):
    h, w, _ = rgba.shape
    cru = b''.join(b'\x00' + rgba[y].tobytes() for y in range(h))
    def bloco(tipo, dados):
        return struct.pack('>I', len(dados)) + tipo + dados + struct.pack('>I', zlib.crc32(tipo + dados) & 0xffffffff)
    with open(caminho, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + bloco(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
                + bloco(b'IDAT', zlib.compress(cru, 9)) + bloco(b'IEND', b''))


def worley(p, escala, semente):
    """F1 e F2 (distâncias ao 1º e 2º ponto mais perto) de um ruído celular 3D, em pontos p (N x 3)."""
    rng = np.random.default_rng(semente)
    tab = rng.random((64, 64, 64, 3))
    q = p * escala
    base = np.floor(q).astype(np.int64)
    f1 = np.full(len(p), 9.0)
    f2 = np.full(len(p), 9.0)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                c = base + np.array([dx, dy, dz])
                j = tab[c[:, 0] % 64, c[:, 1] % 64, c[:, 2] % 64]
                d = np.linalg.norm(c + j - q, axis=1)
                f2 = np.where(d < f1, f1, np.minimum(f2, d))
                f1 = np.minimum(f1, d)
    return f1, f2


def estrela(semente):
    y, x = np.mgrid[0:TAM, 0:TAM]
    u = (x + 0.5) / TAM * 2 - 1
    v = 1 - (y + 0.5) / TAM * 2
    r = np.sqrt(u * u + v * v) / R
    dentro = r < 1.0
    mu = np.sqrt(np.clip(1 - r * r, 0, 1))                                        # cosseno do ângulo de visada
    # o ponto na superfície da esfera (para o ruído: as células encolhem perto da borda, como numa esfera)
    p = np.stack([u / R, v / R, mu], axis=-1).reshape(-1, 3)
    f1, f2 = worley(p, 26.0, semente)
    # a célula: clara no meio, escurecendo para a beira; a faixa entre células, escura e macia (plasma subindo no
    # meio e descendo nas beiras, não um mosaico de linhas)
    centro = np.clip(1 - (f1 / 0.62) ** 2, 0, 1)
    faixa = np.clip((f2 - f1) / 0.38, 0, 1)
    faixa = faixa * faixa * (3 - 2 * faixa)
    cel = (0.74 + 0.16 * centro + 0.10 * faixa).reshape(TAM, TAM)
    f1b, f2b = worley(p * 1.0 + 3.7, 9.0, semente + 7)
    meso = (0.94 + 0.06 * np.clip((f2b - f1b) / 0.45, 0, 1)).reshape(TAM, TAM)     # a malha maior, mais suave
    gran = cel * meso
    # fáculas: manchas claras perto da borda (é onde elas aparecem nas fotos do Sol)
    f1c, _ = worley(p + 11.3, 5.0, semente + 13)
    facula = np.clip(1 - f1c.reshape(TAM, TAM) / 0.45, 0, 1) ** 2
    gran = gran * (1 + 0.22 * facula * np.clip((1 - mu) * 2.2, 0, 1))
    # duas manchas pequenas (umbra e penumbra), longe do centro
    for (cx, cy, rr) in ((0.32, -0.18, 0.045), (-0.41, 0.27, 0.03)):
        d = np.sqrt((u / R - cx) ** 2 + (v / R - cy) ** 2) / rr
        gran = gran * (1 - 0.55 * np.exp(-d * d * 1.6) - 0.25 * np.exp(-d * d * 0.35))
    # escurecimento de borda (lei quadrática, coeficientes de uma estrela do tipo do Sol no visível)
    # (com o brilho em volta, a beira de uma estrela clara nunca chega ao escuro: o mu efetivo para em 0,35, senão
    # a beira virava um contorno escuro)
    mue = 0.35 + 0.65 * mu
    borda = 1 - 0.56 * (1 - mue) - 0.20 * (1 - mue) ** 2
    lum = borda * gran
    # cor do corpo negro: o centro mais quente (quase branco), a borda mais fria (laranja)
    quente = np.array([1.0, 0.95, 0.86])
    fria = np.array([1.0, 0.50, 0.16])
    t = (1 - mu)[..., None] ** 0.8
    cor = (quente * (1 - t) + fria * t) * lum[..., None]
    cor = np.clip(cor * 1.42, 0, 1)        # é uma fonte de luz: o centro estoura quase no branco
    # a beira do disco: um pixel e meio de transição (sem serrilhado)
    px = 2.0 / TAM / R
    alfa = np.clip((1 - r) / (1.5 * px), 0, 1) * dentro
    # a franja (pixels de borda e o lado de fora): a cor de dentro, para a compressão não puxar escuro para a beira
    fora = r >= 1 - 3 * px
    cor_beira = (fria * 0.9)[None, None, :]
    cor = np.where(fora[..., None], cor_beira, cor)
    rgba = np.concatenate([cor, alfa[..., None]], axis=-1)
    return (np.clip(rgba, 0, 1) * 255 + 0.5).astype(np.uint8)


if __name__ == '__main__':
    SAIDA.mkdir(parents=True, exist_ok=True)
    ff = ffmpeg()
    for i, semente in ((1, 11), (2, 29)):
        tmp = pathlib.Path(tempfile.gettempdir()) / f'estrela-{i}.png'
        png(tmp, estrela(semente))
        destino = SAIDA / f'estrela-{i}.webp'
        subprocess.run([ff, '-y', '-loglevel', 'error', '-i', str(tmp), '-c:v', 'libwebp', '-quality', '90', '-pix_fmt', 'yuva420p', str(destino)], check=True)
        print(destino, destino.stat().st_size // 1024, 'KB')
