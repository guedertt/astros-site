"""Os caminhos da câmera do filme (2026-12-02), sem Blender (só contas): a página e o render usam as mesmas poses.

Regras (Guilherme: "quadrado de mais", "tem que ser mais leve e suave e smooth como na passagem pelo tunel"; e as
regras da sessão do site): velocidade contínua em posição e no olhar, sem quina.

- Automático (quadros 0..A, 1,5 s): sai da tela cheia (a tela de 0,597 x 0,336 m enche o quadro 16:9 com 40° na
  vertical: 0,4615 m) já andando a ~0,35 m/s, e para com o monitor centralizado ocupando ~68% da largura (0,68 m).
- Depois (scroll): A sai pela janela; B sobe atravessando o teto e os andares de cima e sai pela cobertura. Trechos de
  Hermite cúbico (posição e alvo do olhar com velocidade contínua); os dois chegam em J com a mesma pose e velocidade.
- De J em diante (comum): coordenadas esféricas em volta de um alvo (o prédio, depois o meio do miolo de prédios):
  distância D, inclinação p e rumo ψ. ln D cresce com uma taxa suave: rápida até a cidade de cima, quase parada na
  parada (deriva: sobe ~10% e gira ~6°), e de novo rápida (exponencial) até as nuvens; p vai a ~78° (a Terra começa
  olhando a 84°). Do quadro Q em diante: branco de nuvem.

Coordenadas do Blender (x leste, y norte, z para cima). A página recebe em three.js: (x, z, -y).
"""
import math

FPS = 24
ORIGEM = (96.0, 129.16, 23.2)            # o (0,0,0) do quarto na cidade
TELA = (0.5, 3.1925, 1.024)              # o meio da tela (no quarto)
TW, TH = 0.597, 0.336
D0 = 0.4615                              # a tela enche o quadro
D1 = 0.68                                # o monitor centralizado, ~68% da largura
T_AUTO = 1.5
FOV0 = 40.0
PREDIO = (96.0, 135.5, 19.0)             # o meio do prédio do quarto (alvo ao sair)
MIOLO = (96.0, 152.0, 0.0)               # o meio do miolo de prédios (alvo de cima)


def add(a, b, s=1.0):
    return tuple(x + s * y for x, y in zip(a, b))


def sub(a, b):
    return tuple(x - y for x, y in zip(a, b))


def mul(a, s):
    return tuple(x * s for x in a)


def norma(a):
    return math.sqrt(sum(x * x for x in a))


def mundo(p):
    return add(p, ORIGEM)


def suave5(x):
    x = min(1.0, max(0.0, x))
    return x * x * x * (x * (x * 6 - 15) + 10)


def hermite(p0, v0, p1, v1, t0, t1, t):
    h = t1 - t0
    s = (t - t0) / h
    s2, s3 = s * s, s * s * s
    a = 2 * s3 - 3 * s2 + 1
    b = s3 - 2 * s2 + s
    c = -2 * s3 + 3 * s2
    d = s3 - s2
    return tuple(a * x0 + b * h * u0 + c * x1 + d * h * u1 for x0, u0, x1, u1 in zip(p0, v0, p1, v1))


class Trilho:
    """Spline cúbica com tempo em cada ponto e a velocidade dada nas duas pontas (início e fim): contínua até a
    aceleração (C2). A velocidade e o giro do olhar não dão salto ao passar um ponto do caminho (com Hermite de
    velocidade só contínua, o giro do olhar dava um tranco perto da janela)."""

    def __init__(self, nos):
        self.t = [n[0] for n in nos]
        self.p = [n[1] for n in nos]
        v0 = nos[0][2] if len(nos[0]) > 2 and nos[0][2] is not None else (0.0, 0.0, 0.0)
        v1 = nos[-1][2] if len(nos[-1]) > 2 and nos[-1][2] is not None else (0.0, 0.0, 0.0)
        n = len(nos)
        h = [self.t[i + 1] - self.t[i] for i in range(n - 1)]
        vs = []
        for ax in range(3):
            y = [p[ax] for p in self.p]
            # spline cúbica presa (derivadas nas pontas): resolve as derivadas nos pontos (sistema tridiagonal)
            a = [0.0] * n; b = [0.0] * n; c = [0.0] * n; d = [0.0] * n
            b[0] = 1.0; d[0] = v0[ax]
            b[n - 1] = 1.0; d[n - 1] = v1[ax]
            for i in range(1, n - 1):
                a[i] = 1.0 / h[i - 1]
                b[i] = 2.0 / h[i - 1] + 2.0 / h[i]
                c[i] = 1.0 / h[i]
                d[i] = 3.0 * ((y[i] - y[i - 1]) / h[i - 1] ** 2 + (y[i + 1] - y[i]) / h[i] ** 2)
            for i in range(1, n):
                w = a[i] / b[i - 1]
                b[i] -= w * c[i - 1]
                d[i] -= w * d[i - 1]
            m = [0.0] * n
            m[n - 1] = d[n - 1] / b[n - 1]
            for i in range(n - 2, -1, -1):
                m[i] = (d[i] - c[i] * m[i + 1]) / b[i]
            vs.append(m)
        self.v = [tuple(vs[ax][i] for ax in range(3)) for i in range(n)]

    def em(self, t):
        if t <= self.t[0]:
            return self.p[0]
        if t >= self.t[-1]:
            return self.p[-1]
        i = 0
        while t > self.t[i + 1]:
            i += 1
        return hermite(self.p[i], self.v[i], self.p[i + 1], self.v[i + 1], self.t[i], self.t[i + 1], t)


# ---------------------------------------------------------------- o trecho comum (de J em diante), em esferas
# (2026-12-02, noite; Guilherme: "quando a cidade está sendo vista de cima, pór algum motivo ele gira verticalmente,
# ele nao precisa girar, é pra ele ir subindo mesmo"; antes: "pode ser linear") a parada virou só uma desaceleração
# curta (0,8 s, a subida nunca para) e, chegando na vista de cima, a inclinação e o rumo ficam fixos: dali em diante a
# câmera só sobe recuando, com o miolo no meio. Antes: parada de 2,8 s quase sem andar, com a inclinação subindo de 68°
# a 78° e o rumo girando 6°.
T_PARADA0, T_PARADA1 = 2.55, 3.35         # a desaceleração na vista de cima
RAMPA = 0.7
RAMPA_ENTRADA = 1.2                        # a chegada na parada: freia em 1,2 s
RAMPA_SUBIDA = 1.1                         # a saída da parada: acelera em 1,1 s (com 0,7 s dava 40% de um quadro para outro)
K_J, K_SAIDA, K_PARADA, K_SUBIDA = 0.55, 1.05, 0.30, 1.25   # taxa de ln D por segundo
D_J = None


def _taxa(t):
    """d(ln D)/dt no trecho comum: rápida, rampa até a parada, parada, rampa até a subida exponencial."""
    if t < 0.9:
        # em J ela sai a ~28 m/s (o que A e B trazem) e acelera
        return K_J + (K_SAIDA - K_J) * suave5(t / 0.9)
    if t < T_PARADA0 - RAMPA_ENTRADA:
        return K_SAIDA
    if t < T_PARADA0:
        u = suave5((t - (T_PARADA0 - RAMPA_ENTRADA)) / RAMPA_ENTRADA)
        return K_SAIDA + (K_PARADA - K_SAIDA) * u
    if t < T_PARADA1:
        return K_PARADA
    if t < T_PARADA1 + RAMPA_SUBIDA:
        u = suave5((t - T_PARADA1) / RAMPA_SUBIDA)
        return K_PARADA + (K_SUBIDA - K_PARADA) * u
    return K_SUBIDA


def _ln_d(t, ln0, passo=1 / 480):
    # integral numérica da taxa (exata o bastante: passo de 2 ms)
    s, x = ln0, 0.0
    while x + passo <= t:
        s += _taxa(x + passo / 2) * passo
        x += passo
    return s + _taxa((x + t) / 2) * (t - x)


J = (96.0, 101.0, 58.0)                    # o encontro dos dois caminhos (na cidade)
_relJ = sub(J, PREDIO)
D_J = norma(_relJ)
P_J = math.degrees(math.atan2(_relJ[2], -_relJ[1]))   # inclinação (para baixo) olhando o prédio de J
PARADA_P = 68.0
FIM_P = 78.0


def comum(t):
    """Pose do trecho comum t segundos depois de J: (posição, alvo, fov)."""
    a = suave5(t / 2.2)                                  # o alvo vai do prédio ao meio do miolo
    alvo = add(PREDIO, sub(MIOLO, PREDIO), a)
    lnD = _ln_d(t, math.log(D_J))
    D = math.exp(lnD)
    # inclinação: de P_J (olhando o prédio) a 68° até a vista de cima, e fica; rumo fixo
    p = P_J + (PARADA_P - P_J) * suave5(t / T_PARADA0)
    psi = 0.0
    pr, sr = math.radians(p), math.radians(psi)
    rel = (D * math.cos(pr) * math.sin(-sr), -D * math.cos(pr) * math.cos(sr), D * math.sin(pr))
    # a correção do alvo deslocado: ao sair de J o alvo ainda é o prédio, então a posição em J bate com J
    pos = add(alvo, rel)
    fov = FOV0 + 6.0 * suave5(t / 2.5)
    return pos, alvo, fov


def _vel_comum0():
    e = 1e-3
    return mul(sub(comum(e)[0], comum(0.0)[0]), 1.0 / e)


# ---------------------------------------------------------------- os trechos do começo (A e B)
def automatico(t):
    """t de 0 a T_AUTO: da tela cheia ao monitor centralizado (velocidade inicial ~0,35 m/s, final zero)."""
    u = min(1.0, max(0.0, t / T_AUTO))
    n = 0.35 * T_AUTO / (D1 - D0)         # inclinação inicial que dá 0,35 m/s
    d = D0 + (D1 - D0) * (1 - (1 - u) ** n)
    pos = mundo((TELA[0], TELA[1] - d, TELA[2]))
    return pos, mundo(TELA), FOV0


def _trilho_a():
    vj = _vel_comum0()
    q = lambda x, y, z: mundo((x, y, z))
    nos = [
        (0.0, q(TELA[0], TELA[1] - D1, TELA[2]), (0.0, 0.0, 0.0)),
        (1.0, q(0.46, 1.55, 1.20)),
        (1.8, q(0.40, 0.45, 1.42)),
        (2.35, q(0.36, -0.60, 1.62)),
        (3.05, q(0.22, -4.6, 4.5)),
        (4.5, J, vj),
    ]
    return Trilho(nos), 4.5


def _trilho_b():
    vj = _vel_comum0()
    q = lambda x, y, z: mundo((x, y, z))
    y0 = TELA[1] - D1
    nos = [
        (0.0, q(TELA[0], y0, TELA[2]), (0.0, 0.0, 0.0)),
        (0.7, q(TELA[0], y0 - 0.03, 1.80)),
        (1.15, q(TELA[0], y0 - 0.05, 2.75)),          # dentro da laje (escuro)
        (1.55, q(TELA[0], y0 - 0.06, 2.9 + 1.02)),    # o apartamento de cima (a mesma mesa, o monitor apagado)
        (1.95, q(TELA[0], y0 - 0.07, 5.8 + 1.02)),
        (2.35, q(TELA[0], y0 - 0.08, 8.7 + 1.02)),
        (2.75, q(TELA[0], y0 - 0.09, 11.6 + 1.02)),
        (3.30, q(0.45, 2.1, 17.6)),                    # acima da cobertura
        (4.05, q(0.25, -6.0, 27.5)),
        (4.8333, J, vj),
    ]
    return Trilho(nos), 4.8333


def _alvo_a(t, cam):
    """A: olha a tela até passar da janela; depois o alvo vai para o meio do prédio (chega lá parado, em J)."""
    s = suave5((t - 2.0) / 2.5)
    return add(mundo(TELA), sub(PREDIO, mundo(TELA)), s)


def _alvo_b(t, cam):
    """B: olha reto para o norte (as mesas dos andares de cima) até sair pela cobertura; depois o olhar só desce,
    sem voltar (do horizontal aos 48,5° com que J olha o prédio), e chega em J parado na direção do prédio."""
    tj = 4.8333
    th = math.radians(P_J) * suave5((t - 2.4) / (tj - 2.4))
    return add(cam, (0.0, 20.0 * math.cos(th), -20.0 * math.sin(th)))


def poses(variante):
    """Lista de (posição, alvo, fov) por quadro (24 por segundo), e os marcos (A, P0, P1, Q)."""
    trilho, tj = _trilho_a() if variante == 'a' else _trilho_b()
    alvo_f = _alvo_a if variante == 'a' else _alvo_b
    out = []
    n_auto = int(round(T_AUTO * FPS))
    for f in range(n_auto + 1):
        out.append(automatico(f / FPS))
    A = n_auto
    n_ini = int(round(tj * FPS))
    for f in range(1, n_ini + 1):
        t = f / FPS
        cam = trilho.em(t)
        out.append((cam, alvo_f(t, cam), FOV0))
    j = len(out) - 1
    # o comum: até 0,6 s depois de ficar branco de nuvem
    t = 0.0
    q = None
    f = 0
    while True:
        f += 1
        t = f / FPS
        pos, alvo, fov = comum(t)
        out.append((pos, alvo, fov))
        if q is None and pos[2] > 2050:
            q = len(out) - 1
        if q is not None and len(out) - 1 >= q + int(0.6 * FPS):
            break
    p0 = j + int(round(T_PARADA0 * FPS))
    p1 = j + int(round(T_PARADA1 * FPS))
    return out, {'auto': [0, A], 'parada': [p0, p1], 'nuvem': q, 'j': j}


def nuvem_no(pos_z):
    """Quanto o cartão de nuvem cobre (0..1) na altura z da câmera."""
    return suave5((pos_z - 1650.0) / 400.0)


if __name__ == '__main__':
    for v in ('a', 'b'):
        ps, marcos = poses(v)
        print(v, len(ps), marcos)
        for f in (0, marcos['auto'][1], marcos['j'], marcos['parada'][0], marcos['parada'][1], marcos['nuvem'], len(ps) - 1):
            p, a, fov = ps[f]
            print('  ', f, tuple(round(x, 2) for x in p), tuple(round(x, 1) for x in a), round(fov, 1))
        # velocidade quadro a quadro: o maior salto relativo (procura quinas)
        vel = [norma(sub(ps[i + 1][0], ps[i][0])) * FPS for i in range(len(ps) - 1)]
        pior = max(range(1, len(vel)), key=lambda i: abs(vel[i] - vel[i - 1]) / max(vel[i], vel[i - 1], 1e-3))
        print('   maior troca de velocidade entre quadros: quadro', pior, round(vel[pior - 1], 3), '->', round(vel[pior], 3))
