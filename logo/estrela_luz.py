"""A estrela como parte do eclipse (grilling com o Guilherme, 2026-11-11).
Combinado: anel manda; estrela e detalhe, do tamanho de hoje, amarelo/laranja; deixar de parecer icone colado.

          com pontas   so luz
vao (b)      P1          P2      a luz aparece no vao da fresta, como passando por uma porta
atras (c)    P3          P4      a luz esta atras do anel e da Lua; vaza pela fresta e pelas bordas

Brilho so na estrela, nunca no anel.
Rodar: python estrela_luz.py  ->  svg/luz-*.svg e estrela-luz.html
"""
import math
from pathlib import Path

from logotipo import f
from estrela_variacoes import CORES, R, D, FOLGA, ANG, anel, raios

AQUI = Path(__file__).parent
QUENTE = {"escuro": ("#FFF3D1", "#FFC861", "#F0A04B"), "claro": ("#F6B23C", "#E08A1E", "#D9822B")}


def ponto(raio, desvio_graus=0.0):
    a = ANG + math.radians(desvio_graus)
    return 100 + raio * math.cos(a), 100 + raio * math.sin(a)


def brilho(uid, x, y, tom, rx, ry, giro_graus, forca=0.7):
    nucleo, meio, borda = QUENTE[tom]
    defs = (f'<radialGradient id="b{uid}" cx=".5" cy=".5" r=".5">'
            f'<stop offset="0" stop-color="{meio}" stop-opacity="{forca}"/>'
            f'<stop offset=".45" stop-color="{borda}" stop-opacity="{forca * 0.35:.2f}"/>'
            f'<stop offset="1" stop-color="{borda}" stop-opacity="0"/></radialGradient>')
    el = (f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{rx}" ry="{ry}" fill="url(#b{uid})" '
          f'transform="rotate({giro_graus:.1f} {f(x)} {f(y)})"/>')
    return defs, el


def svg(vid, tom, fundo=True):
    c = CORES[tom]
    uid = f"{vid}{tom}{'f' if fundo else 't'}"
    defs, corpo_anel = anel(uid, c["paradas"])
    nucleo, meio, borda = QUENTE[tom]
    tang = math.degrees(ANG) + 90  # direcao ao longo do anel
    bx, by = 100 + D * math.cos(ANG), 100 + D * math.sin(ANG)
    lua = f'<circle cx="{f(bx)}" cy="{f(by)}" r="{f(R - D * FOLGA)}" fill="{c["fundo"]}"/>'
    atras, frente = "", ""

    if vid == "p1":    # no vao, com pontas
        x, y = ponto(R - 4)
        frente = f'<path d="{raios(x, y, [(0, 7), (90, 20), (180, 7), (270, 20)], ANG, 1.5)}" fill="{c["estrela"]}"/>'
    elif vid == "p2":  # no vao, so luz: um fio de luz esticado na fresta
        x, y = ponto(R - 4)
        d1, e1 = brilho(uid + "a", x, y, tom, 24, 7, tang, 0.75)
        d2, e2 = brilho(uid + "b", x, y, tom, 9, 9, 0, 0.9)
        defs += d1 + d2
        frente = e1 + e2 + f'<circle cx="{f(x)}" cy="{f(y)}" r="3.4" fill="{nucleo}"/>'
    elif vid == "p3":  # atras, com pontas: a ponta do anel e a Lua cobrem parte da estrela
        x, y = ponto(R + 5, 4)
        atras = f'<path d="{raios(x, y, [(0, 8), (90, 22), (180, 8), (270, 22)], ANG + math.radians(4), 1.7)}" fill="{c["estrela"]}"/>'
    elif vid == "p4":  # atras, so luz: a luz vaza pela fresta e contorna as pontas do anel
        x, y = ponto(R + 2)
        d1, e1 = brilho(uid + "a", x, y, tom, 30, 18, tang, 0.8)
        d2, e2 = brilho(uid + "b", x, y, tom, 11, 11, 0, 0.95)
        defs += d1 + d2
        atras = e1 + e2 + f'<circle cx="{f(x)}" cy="{f(y)}" r="3.6" fill="{nucleo}"/>'

    bg = f'<rect width="200" height="200" fill="{c["fundo"]}"/>' if fundo else ""
    # ordem: fundo, o que esta atras, a Lua (tapa o que esta atras), o anel, o que esta na frente
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>{defs}</defs>'
            f'{bg}{atras}{lua}{corpo_anel}{frente}</svg>\n')


VERSOES = [
    ("p1", "No vão, com pontas", "A estrela está dentro da fresta, entre as duas pontas do anel."),
    ("p2", "No vão, só luz", "Sem desenho de estrela: um ponto de luz que se espalha ao longo da fresta, como luz passando por uma porta."),
    ("p3", "Atrás, com pontas", "A estrela está atrás do anel. A ponta do anel e a Lua cobrem um pedaço dela."),
    ("p4", "Atrás, só luz", "Algo muito brilhante está atrás da Lua. A luz vaza pela fresta e contorna as pontas do anel."),
]

PAGINA = """<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Astros: a estrela no eclipse</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500&display=swap" rel="stylesheet">
<style>
  * { box-sizing:border-box; margin:0; }
  html, body { overflow-x:hidden; }
  body { background:#05070D; color:#E6E1D6; font-family:Jost, sans-serif; }
  main { max-width:1320px; margin:0 auto; padding:48px 32px 96px; display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:32px; }
  article { min-width:0; display:flex; flex-direction:column; gap:12px; }
  article > img { width:100%; display:block; }
  .zoom { aspect-ratio:1; overflow:hidden; position:relative; }
  .zoom img { position:absolute; width:300%; left:-185%; top:-25%; }
  h2 { font-weight:300; font-size:24px; }
  p { font-size:14px; line-height:1.6; color:#cfcabf; }
  .rotulo { font-size:12px; font-weight:500; letter-spacing:0.08em; color:#7D838C; }
  .nome { font-weight:400; letter-spacing:0.32em; white-space:nowrap; font-size:26px; padding:20px 16px; }
  .nome img { display:inline-block; height:.925em; width:.925em; vertical-align:-.1em; margin:0 .29em 0 -.05em; }
  .avs { display:flex; gap:12px; align-items:center; }
  .av { border-radius:50%; overflow:hidden; flex:none; box-shadow:0 0 0 1px #1c2230; }
  .av img { width:100%; height:100%; display:block; transform:scale(1.08); }
  @media (max-width:900px) { main { grid-template-columns:1fr 1fr; padding:32px 16px; } }
</style>
</head>
<body>
<main>
__ITENS__
</main>
</body>
</html>
"""

ITEM = """  <article>
    <h2>__NOME__</h2>
    <p>__TXT__</p>
    <img src="svg/luz-__ID__-escuro.svg" alt="__NOME__">
    <div class="rotulo">de perto</div>
    <div class="zoom"><img src="svg/luz-__ID__-escuro.svg" alt=""></div>
    <div class="nome" style="background:#0B1230">ASTR<img src="svg/luz-__ID__-escuro-transparente.svg" alt="O">S</div>
    <div class="nome" style="background:#F4F1EA;color:#0B0F1A">ASTR<img src="svg/luz-__ID__-claro-transparente.svg" alt="O">S</div>
    <img src="svg/luz-__ID__-claro.svg" alt="">
    <div class="avs">
      <div class="av" style="width:86px;height:86px"><img src="svg/luz-__ID__-escuro.svg" alt=""></div>
      <div class="av" style="width:40px;height:40px"><img src="svg/luz-__ID__-escuro.svg" alt=""></div>
    </div>
  </article>"""


def main():
    (AQUI / "svg").mkdir(exist_ok=True)
    itens = []
    for vid, nome, txt in VERSOES:
        for tom in ("escuro", "claro"):
            (AQUI / "svg" / f"luz-{vid}-{tom}.svg").write_text(svg(vid, tom, True), encoding="utf-8")
            (AQUI / "svg" / f"luz-{vid}-{tom}-transparente.svg").write_text(svg(vid, tom, False), encoding="utf-8")
        itens.append(ITEM.replace("__ID__", vid).replace("__NOME__", nome).replace("__TXT__", txt))
    (AQUI / "estrela-luz.html").write_text(PAGINA.replace("__ITENS__", "\n".join(itens)), encoding="utf-8")
    print("ok")


if __name__ == "__main__":
    main()
