"""Os planos de alinhamento do filme da abertura (2026-12-03).

O site mistura os dois quadros vizinhos do filme quando o scroll para entre eles (src/abertura/filme.ts). Onde a
câmera anda muito de um quadro para o outro (a saída pela janela, a fachada, a subida sobre a cidade) a mistura
simples virava imagem dupla: cada janela e cada campo aparecia duas vezes (achado em 03/12, prints no HANDOFF).

Este script escolhe, para cada par de quadros (i, i+1), o plano da cena que melhor alinha os dois: o chão (y = h),
a fachada do prédio (z = c) ou um plano de frente para a câmera a uma distância. A página usa o plano assim: cada
pixel da câmera do meio vira um raio, o raio bate no plano, e o ponto é lido no quadro i e no i+1 (cada um com a sua
câmera, do camera.json). Se o alinhamento não ganha da mistura simples (o quarto por dentro), o par fica sem plano.

A escolha é medida, não suposta: para cada candidato, a diferença média entre os dois quadros alinhados (0-255).
Saída: public/ativos/filme/<caminho>/planos.json  {"planos": [[nx, ny, nz, d] ou null, ...]}  (n . X = d, coordenadas
do three, um por par: N-1 no total).

Uso: python scripts/filme/planos.py [a] [de ate]   (lê o camera.json e o forte.mp4 do caminho; precisa do ffmpeg)
Rodar de novo sempre que o vídeo ou o camera.json mudar (depois do scripts/abertura/filme-video.mjs). O inteiro leva
~20 min; com "de ate" (pares, ex. 262 277) refaz só esses e mantém os outros do planos.json que já existe.
"""
import json
import os
import pathlib
import shutil
import subprocess
import sys

import numpy as np

RAIZ = pathlib.Path(__file__).resolve().parents[2]
caminho = sys.argv[1] if len(sys.argv) > 1 else 'a'
PASTA = RAIZ / 'public' / 'ativos' / 'filme' / caminho
W, H = 320, 180          # o tamanho da conta (a escolha do plano não depende da resolução)
GANHO = 0.85             # o plano só entra se deixar a diferença abaixo de 85% da mistura simples
VALIDO = 0.6             # e se cobrir pelo menos 60% da imagem


def achar_ffmpeg():
    if os.environ.get('FFMPEG'):
        return os.environ['FFMPEG']
    if shutil.which('ffmpeg'):
        return 'ffmpeg'
    base = pathlib.Path(os.environ.get('LOCALAPPDATA', '')) / 'Microsoft' / 'WinGet' / 'Packages'
    for exe in base.glob('*FFmpeg*/*/bin/ffmpeg.exe'):
        return str(exe)
    sys.exit('ffmpeg não encontrado (winget install Gyan.FFmpeg, ou FFMPEG=caminho)')


dados = json.loads((PASTA / 'camera.json').read_text(encoding='utf-8'))
cam = dados['cam']
bruto = subprocess.run([achar_ffmpeg(), '-v', 'error', '-i', str(PASTA / 'forte.mp4'), '-vf', f'scale={W}:{H}:flags=area',
                        '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
Q = np.frombuffer(bruto, np.uint8).reshape(-1, H, W, 3).astype(np.float32)
assert len(Q) == len(cam), f'o vídeo tem {len(Q)} quadros e o camera.json {len(cam)}'


def rot(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def slerp(a, b, t):
    a, b = np.array(a, float), np.array(b, float)
    d = np.dot(a, b)
    if d < 0:
        b, d = -b, -d
    if d > 0.9995:
        r = a + t * (b - a)
        return r / np.linalg.norm(r)
    th = np.arccos(d)
    return (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.sin(th)


# a direção de cada pixel na câmera (o quadro é 16:9 e o campo de 40° é o vertical, como no site)
tanY = np.tan(np.radians(cam[0][7]) / 2)
tanX = tanY * 16 / 9
v, u = np.mgrid[0:H, 0:W].astype(np.float64)
u = (u + .5) / W
v = (v + .5) / H
LOCAL = np.stack([(2 * u - 1) * tanX, (1 - 2 * v) * tanY, -np.ones_like(u)], -1)


def ler(img, uu, vv):
    """bilinear; fora da imagem (ou atrás da câmera) = NaN"""
    x = uu * W - .5
    y = vv * H - .5
    fora = np.isnan(x) | np.isnan(y)
    x = np.nan_to_num(x, nan=-9.)
    y = np.nan_to_num(y, nan=-9.)
    fora |= (x < 0) | (y < 0) | (x > W - 1) | (y > H - 1)
    x = np.clip(x, 0, W - 1.001)
    y = np.clip(y, 0, H - 1.001)
    x0 = x.astype(int)
    y0 = y.astype(int)
    fx = (x - x0)[..., None]
    fy = (y - y0)[..., None]
    c = (img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy)
         + img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy)
    c[fora] = np.nan
    return c


def projetar(X, c):
    p = np.array(c[:3])
    l = (X - p) @ rot(c[3:7])      # o ponto na câmera (R^T (X - p), linha a linha)
    z = -l[..., 2]
    with np.errstate(divide='ignore', invalid='ignore'):
        uu = (l[..., 0] / z / tanX + 1) / 2
        vv = (1 - l[..., 1] / z / tanY) / 2
    uu[z <= 1e-6] = np.nan
    return uu, vv


def diferenca(i, n, d):
    """a diferença média entre o quadro i e o i+1 lidos através do plano n.X = d, vistos da câmera do meio"""
    a, b = cam[i], cam[i + 1]
    pm = (np.array(a[:3]) + np.array(b[:3])) / 2
    dirs = LOCAL @ rot(slerp(a[3:7], b[3:7], .5)).T
    den = dirs @ n
    with np.errstate(divide='ignore', invalid='ignore'):
        t = (d - pm @ n) / den
    t[~np.isfinite(t)] = -1
    X = pm + dirs * t[..., None]
    X[t <= 0] = np.nan
    dif = np.abs(ler(Q[i], *projetar(X, a)) - ler(Q[i + 1], *projetar(X, b))).mean(-1)
    ok = ~np.isnan(dif)
    return (float(dif[ok].mean()) if ok.mean() >= VALIDO else 1e9), float(ok.mean())


def candidatos(i):
    a, b = cam[i], cam[i + 1]
    pm = (np.array(a[:3]) + np.array(b[:3])) / 2
    frente = rot(slerp(a[3:7], b[3:7], .5)) @ np.array([0., 0., -1.])
    for h in [0, 2, 4, 6, 8, 11, 15, 20, 25, 32, 40, 50]:
        yield f'chão y={h}', np.array([0., 1., 0.]), float(h)
    for z in np.arange(-136, -119.9, .5):
        yield f'fachada z={z:g}', np.array([0., 0., 1.]), float(z)
    for dist in np.geomspace(.6, 6000, 30):
        yield f'de frente a {dist:.3g} m', frente, float(frente @ (pm + frente * dist))


planos, linhas = [], []
de, ate = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, len(cam) - 2)
antigos = json.loads((PASTA / 'planos.json').read_text(encoding='utf-8'))['planos'] if (de, ate) != (0, len(cam) - 2) else []
for i in range(len(cam) - 1):
    if not de <= i <= ate:
        planos.append(antigos[i] if i < len(antigos) else None)
        continue
    simples = float(np.abs(Q[i] - Q[i + 1]).mean())
    melhor = (1e9, None, None, None)
    for nome, n, d in candidatos(i):
        e, _ = diferenca(i, n, d)
        if e < melhor[0]:
            melhor = (e, nome, n, d)
    e, nome, n, d = melhor
    usa = nome is not None and e < GANHO * simples
    planos.append([round(float(x), 5) for x in n] + [round(d, 4)] if usa else None)
    linhas.append((i, simples, e if usa else simples, nome if usa else '(mistura simples)'))
    print(f'par {i:3d}-{i + 1:3d}: simples {simples:5.1f}  ->  {linhas[-1][2]:5.1f}  {linhas[-1][3]}', flush=True)

(PASTA / 'planos.json').write_text(json.dumps({'planos': planos}, separators=(',', ':')), encoding='utf-8')
com = [x for x in linhas if x[3] != '(mistura simples)']
print(f'\n{len(com)} de {len(linhas)} pares refeitos com plano; diferença média nesses pares: '
      f'{np.mean([x[1] for x in com]):.1f} -> {np.mean([x[2] for x in com]):.1f}')
print(f'salvo em {PASTA / "planos.json"}')
