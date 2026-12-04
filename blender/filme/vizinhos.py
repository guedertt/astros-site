"""Os vizinhos do prédio do quarto, de verdade (2026-12-02): os mesmos 17 prédios de src/sites/centro.ts (posição,
andares, frente, varandas, cor), com o módulo do prédio do quarto (vão 3,44 m, andar 2,9 m, janela de correr com
cortina, 15% acesas, faixa de pastilha nas lajes, térreo de pastilha com portaria acesa) e materiais com textura.
Coordenadas da cidade do filme: x leste, y norte (= -z do site), z para cima.
"""
import math
import random

import bpy

import base
from base import Acumulador, emissivo, liso, pbr

FH, FE = 2.9, 0.04
# (x0, x1, z0, z1, andares, frente, varandas, paleta, faixa), z do site (sul = +)
TORRES = [
    (114, 138, -147, -128, 16, 'S', True, 1, 0),
    (52, 77, -145, -129, 11, 'S', False, 2, 1),
    (150, 173, -146, -129, 9, 'S', False, 3, 2),
    (22, 44, -146, -130, 13, 'S', True, 4, 0),
    (82, 108, -157, -146, 18, 'N', True, 3, 3),
    (116, 142, -158, -150, 14, 'N', False, 0, 1),
    (48, 74, -158, -149, 20, 'N', True, 5, 0),
    (150, 174, -158, -150, 10, 'N', False, 2, 2),
    (22, 42, -158, -150, 16, 'N', False, 1, 3),
    (40, 64, -182, -166, 15, 'S', True, 0, 2),
    (74, 100, -184, -166, 22, 'S', True, 1, 0),
    (110, 134, -180, -166, 12, 'S', False, 4, 1),
    (144, 168, -182, -166, 17, 'S', True, 5, 3),
    (56, 80, -196, -186, 19, 'N', False, 3, 0),
    (120, 146, -197, -187, 13, 'N', True, 2, 2),
    (110, 136, -226, -208, 21, 'S', True, 0, 1),
    (146, 170, -228, -210, 14, 'S', False, 4, 3),
]
PALETAS = [(0.74, 0.68, 0.58), (0.72, 0.72, 0.70), (0.72, 0.48, 0.38), (0.86, 0.85, 0.82), (0.56, 0.62, 0.58), (0.54, 0.58, 0.66)]
FAIXAS = [(0.40, 0.46, 0.60), (0.48, 0.48, 0.48), (0.50, 0.30, 0.28), (0.85, 0.85, 0.82)]
CORTINAS = [(0.55, 0.52, 0.46), (0.62, 0.62, 0.60), (0.35, 0.36, 0.40), (0.50, 0.44, 0.36)]


class Face:
    def __init__(self, eixo, p, s):
        self.eixo, self.p, self.s = eixo, p, s

    def m(self, u, z, w):
        q = self.p + self.s * w
        return (u, q, z) if self.eixo == 'y' else (q, u, z)

    def caixa(self, ac, u0, u1, z0, z1, w0, w1, mat):
        ac.caixa(self.m(u0, z0, w0), self.m(u1, z1, w1), mat)

    def quad(self, ac, u0, u1, z0, z1, w, mat):
        a, b, c, d = self.m(u0, z0, w), self.m(u1, z0, w), self.m(u1, z1, w), self.m(u0, z1, w)
        ac.quad((a, b, c, d) if (self.s > 0) == (self.eixo == 'x') else (b, a, d, c), mat)


def montar(colecao=None):
    rnd = random.Random(31)
    comum = {
        'concreto': pbr('V Concreto', 'concrete_wall_008', 0.5, matiz=(0.6, 0.6, 0.6), normal=0.6),
        'granito': pbr('V Granito', 'granite_tile', 2.0, matiz=(0.42, 0.42, 0.44), rug_mult=0.5, normal=0.3),
        'aluminio': liso('V Aluminio', (0.78, 0.78, 0.76), 0.3, 0.3),
        'escuro': liso('V Aluminio escuro', (0.09, 0.09, 0.10), 0.35, 0.7),
        'vidro': liso('V Vidro', (0.95, 0.97, 1.0), 0.03, transm=1.0),
        'manta': pbr('V Manta', 'asphalt_02', 0.6, matiz=(0.28, 0.28, 0.3), normal=0.5),
        'condensador': liso('V Condensador', (0.62, 0.62, 0.60), 0.45),
        'grade': liso('V Grade', (0.05, 0.05, 0.05), 0.6),
        'portaria': emissivo('V Portaria', (1.0, 0.78, 0.52), 2.2),
        'vermelha': emissivo('V Luz vermelha', (1.0, 0.04, 0.02), 30.0),
    }
    apagadas = [liso(f'V Cortina {i}', tuple(c * 0.22 for c in cor), 0.9) for i, cor in enumerate(CORTINAS)]
    acesas = []
    for i, cor in enumerate(CORTINAS):
        m = liso(f'V Cortina acesa {i}', cor, 0.9, emissao=(0.55 + 0.25 * cor[0], 0.66 + 0.2 * cor[1], 1.0), forca=1.1)
        acesas.append(m)
    # duas acesas com luz quente (abajur), o resto com a luz fria de tela
    for i, cor in enumerate(CORTINAS[:1]):
        m = liso(f'V Cortina quente {i}', cor, 0.9, emissao=(1.0, 0.72, 0.45), forca=0.9)
        acesas.append(m)
    rebocos = [pbr(f'V Reboco {i}', 'white_stucco', 0.45, matiz=p, contraste=0.85, sujeira=0.25, normal=0.8) for i, p in enumerate(PALETAS)]
    faixas = [pbr(f'V Pastilha {i}', 'rectangular_facade_tiles', 1.0, matiz=f, rug_mult=0.6, normal=0.9) for i, f in enumerate(FAIXAS)]
    objs = []
    for n, (x0, x1, z0, z1, andares, frente, varandas, paleta, faixa) in enumerate(TORRES):
        ac = Acumulador(f'V{n:02d}')
        reb, pst = rebocos[paleta], faixas[faixa]
        Y0, Y1 = -z1, -z0
        H = andares * FH
        faces = [
            (Face('y', Y0, -1), x0, x1, 'S'),
            (Face('y', Y1, +1), x0, x1, 'N'),
            (Face('x', x0, -1), Y0 + FE, Y1 - FE, 'L'),
            (Face('x', x1, +1), Y0 + FE, Y1 - FE, 'L'),
        ]
        for f, a0, a1, lado in faces:
            tipo = 'frente' if lado == frente else ('lado' if lado == 'L' else 'fundos')
            L = a1 - a0
            if tipo == 'lado':
                passo = 4.33
            else:
                passo = 3.44
            nb = max(1, int(L // passo))
            bw = L / nb
            for k in range(andares):
                zb = k * FH
                for b in range(nb):
                    u0, u1 = a0 + b * bw, a0 + (b + 1) * bw
                    cx = (u0 + u1) / 2
                    if k == 0:
                        if tipo == 'frente' and b == nb // 2:
                            ou0, ou1, oz0, oz1 = cx - 1.4, cx + 1.4, zb, zb + 2.6
                            for (p0, p1, q0, q1) in ((u0, u1, oz1, zb + FH), (u0, ou0, zb, oz1), (ou1, u1, zb, oz1)):
                                f.caixa(ac, p0, p1, q0, q1, -FE, 0, pst)
                            f.caixa(ac, ou0, ou1, oz0, oz1, -1.6, -1.55, comum['portaria'])
                            f.caixa(ac, ou0, ou1, oz0, oz1, -0.10, -0.094, comum['vidro'])
                            for (p0, p1, q0, q1) in ((ou0, ou1, oz1 - 0.05, oz1), (ou0, ou0 + 0.05, oz0, oz1), (ou1 - 0.05, ou1, oz0, oz1), (cx - 0.02, cx + 0.02, oz0, oz1)):
                                f.caixa(ac, p0, p1, q0, q1, -0.13, -0.06, comum['escuro'])
                        elif tipo == 'frente' and b == (nb // 2 + 2) % nb:
                            ou0, ou1 = cx - 1.35, cx + 1.35
                            for (p0, p1, q0, q1) in ((u0, u1, zb + 2.4, zb + FH), (u0, ou0, zb, zb + 2.4), (ou1, u1, zb, zb + 2.4)):
                                f.caixa(ac, p0, p1, q0, q1, -FE, 0, pst)
                            f.caixa(ac, ou0, ou1, zb, zb + 2.4, -0.25, -0.20, comum['grade'])
                        else:
                            f.caixa(ac, u0, u1, zb, zb + FH, -FE, 0, pst)
                        continue
                    sala = tipo == 'frente' and varandas and b % 3 == 1
                    if tipo == 'frente':
                        ou0, ou1, oz0, oz1 = (cx - 1.2, cx + 1.2, zb, zb + 2.2) if sala else (cx - 0.8, cx + 0.8, zb + 0.95, zb + 2.15)
                    elif tipo == 'lado':
                        ou0, ou1, oz0, oz1 = (cx - 0.6, cx + 0.6, zb + 0.95, zb + 2.15) if b % 2 == 0 else (cx - 0.3, cx + 0.3, zb + 1.75, zb + 2.25)
                    else:
                        ou0, ou1, oz0, oz1 = (cx - 0.6, cx + 0.6, zb + 1.1, zb + 2.1) if b % 2 == 0 else (cx - 0.3, cx + 0.3, zb + 1.75, zb + 2.25)
                    # a parede do vão, recortada pela abertura
                    for (p0, p1, q0, q1) in ((u0, u1, zb, oz0), (u0, u1, oz1, zb + FH), (u0, ou0, oz0, oz1), (ou1, u1, oz0, oz1)):
                        f.caixa(ac, p0, p1, q0, q1, -FE, 0, reb)
                    fundo = -0.16
                    for (p0, p1, q0, q1) in ((ou0, ou1, oz0, oz0 + 0.01), (ou0, ou1, oz1 - 0.01, oz1), (ou0, ou0 + 0.01, oz0, oz1), (ou1 - 0.01, ou1, oz0, oz1)):
                        f.caixa(ac, p0, p1, q0, q1, fundo, 0, reb)
                    P = 0.045
                    for (p0, p1, q0, q1) in ((ou0, ou1, oz0, oz0 + P), (ou0, ou1, oz1 - P, oz1), (ou0, ou0 + P, oz0, oz1), (ou1 - P, ou1, oz0, oz1)):
                        f.caixa(ac, p0, p1, q0, q1, -0.135, -0.065, comum['aluminio'])
                    f.caixa(ac, cx - 0.0175, cx + 0.0175, oz0 + P, oz1 - P, -0.115, -0.085, comum['aluminio'])
                    if not sala:
                        f.caixa(ac, ou0 - 0.05, ou1 + 0.05, oz0 - 0.028, oz0 - 0.003, -0.06, 0.06, comum['granito'])
                    f.quad(ac, ou0 + P, ou1 - P, oz0 + P, oz1 - P, -0.10, comum['vidro'])
                    acesa = rnd.random() < 0.15
                    mat = rnd.choice(acesas) if acesa else rnd.choice(apagadas)
                    f.quad(ac, ou0 - 0.05, ou1 + 0.05, oz0 - 0.03, oz1 + 0.03, -0.27, mat)
                    if sala:
                        f.caixa(ac, u0 + 0.15, u1 - 0.15, zb - 0.16, zb, 0.0, 1.2, comum['concreto'])
                        for (p0, p1, w0, w1) in ((u0 + 0.17, u1 - 0.17, 1.17, 1.19),):
                            f.quad(ac, p0, p1, zb + 0.05, zb + 1.05, 1.18, comum['vidro'])
                        f.caixa(ac, u0 + 0.15, u1 - 0.15, zb + 1.05, zb + 1.09, 1.155, 1.205, comum['escuro'])
                        f.caixa(ac, u0 + 0.155, u0 + 0.205, zb + 1.05, zb + 1.09, 0.0, 1.2, comum['escuro'])
                        f.caixa(ac, u1 - 0.205, u1 - 0.155, zb + 1.05, zb + 1.09, 0.0, 1.2, comum['escuro'])
                    elif tipo == 'frente' and rnd.random() < 0.35:
                        ux = cx + rnd.choice((-1, 1)) * 1.15
                        f.caixa(ac, ux - 0.39, ux + 0.39, zb + 0.28, zb + 0.83, 0.02, 0.32, comum['condensador'])
                        f.caixa(ac, ux - 0.3, ux + 0.1, zb + 0.35, zb + 0.75, 0.32, 0.33, comum['grade'])
                # a faixa de pastilha na laje
                if k >= 1:
                    f.caixa(ac, a0, a1, zb - 0.31, zb + 0.05, 0.0, 0.02, pst)
            # platibanda por fora
            f.caixa(ac, a0, a1, H, H + 1.1, -0.15, 0.0, reb)
        # cobertura: laje, manta, platibanda por dentro, casa de máquinas, caixa d'água, antena com a luz vermelha
        ac.caixa((x0, Y0, H - 0.3), (x1, Y1, H), comum['concreto'])
        ac.caixa((x0 + 0.15, Y0 + 0.15, H), (x1 - 0.15, Y1 - 0.15, H + 0.02), comum['manta'])
        ac.caixa((x0, Y0, H + 1.1), (x1, Y1, H + 1.13), comum['escuro'], faces=[1])
        cmx = x0 + 3 + rnd.random() * (x1 - x0 - 10)
        cmy = (Y0 + Y1) / 2 + (rnd.random() - 0.5) * (Y1 - Y0 - 6)
        ac.caixa((cmx, cmy - 1.8, H), (cmx + 4, cmy + 1.8, H + 2.8), reb)
        ac.caixa((cmx + 0.2, cmy - 1.5, H + 2.8), (cmx + 3.8, cmy + 1.5, H + 4.1), comum['concreto'])
        if andares >= 12:
            ac.caixa((cmx + 3.5, cmy, H + 4.1), (cmx + 3.56, cmy + 0.06, H + 6.1), comum['escuro'])
            ac.caixa((cmx + 3.45, cmy - 0.05, H + 6.1), (cmx + 3.61, cmy + 0.11, H + 6.26), comum['vermelha'])
        objs += ac.fechar(colecao)
    return objs
