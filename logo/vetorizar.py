"""Logotipo vetorizado (letras em curva) e versao de 1 cor da logo decidida em 2026-11-11 (eclipse "Atras, com pontas").

- Letras: Jost peso 400 (fonte/Jost.ttf, licenca OFL em fonte/OFL.txt), convertidas em curva com fontTools.
  O arquivo final nao depende de ter a fonte instalada.
- Medidas: tracking .16em (Jost mais junta, decidido 2026-11-12; antes .32em); o eclipse ocupa .925em, desce .1em
  abaixo da linha de base, margem -.05em antes e .13em depois.
- 1 cor: o anel vira forma chapada; a estrela atras ganha um respiro (FOLGA_1COR) para nao grudar no anel.

Rodar: python vetorizar.py  ->  final/*.svg e vetorizado.html
Precisa: pip install fonttools shapely
"""
import math
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union

from estrela_luz import svg as svg_simbolo, ponto
from estrela_variacoes import R, D, FOLGA, ANG, raios

AQUI = Path(__file__).parent
FINAL = AQUI / "final"

EM = 1000          # unidades por em da Jost
TRACK = 0.16 * EM
O_TAM, O_DESCE, O_ANTES, O_DEPOIS = 0.925 * EM, 0.1 * EM, -0.05 * EM, 0.13 * EM
MARGEM = 80        # respiro em volta do desenho, em unidades da fonte
FOLGA_1COR = 3.2   # respiro entre estrela e anel na versao 1 cor (em unidades do simbolo de 200)

TONS = {
    "escuro": dict(fundo="#0B1230", texto="#E6E1D6"),
    "claro": dict(fundo="#F4F1EA", texto="#0B0F1A"),
}
UMA_COR = {"tinta": "#0B0F1A", "papel": "#F4F1EA"}


def fonte():
    f = TTFont(AQUI / "fonte" / "Jost.ttf")
    return instantiateVariableFont(f, {"wght": 400})


def letras(font):
    """Caminho SVG de ASTR e S, ja posicionados (y para baixo, linha de base em y=0). Devolve (d, x_do_O, largura)."""
    gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font["hmtx"]
    d, x = "", 0.0

    def poe(ch):
        nonlocal d, x
        nome = cmap[ord(ch)]
        pen = SVGPathPen(gs, lambda v: f"{v:.1f}")
        gs[nome].draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
        d += pen.getCommands()
        x += hmtx[nome][0]

    for ch in "ASTR":
        poe(ch)
        x += TRACK
    x_o = x + O_ANTES
    x = x_o + O_TAM + O_DEPOIS
    poe("S")  # o tracking depois do ultimo S nao entra no desenho
    return d, x_o, x


def corpo_simbolo(svg_txt):
    """Tira a casca <svg> e devolve (defs, conteudo) para reaproveitar o simbolo dentro de outro desenho."""
    defs = svg_txt.split("<defs>", 1)[1].split("</defs>", 1)[0]
    conteudo = svg_txt.split("</defs>", 1)[1].rsplit("</svg>", 1)[0]
    return defs, conteudo


# ---------- 1 cor: geometria chapada ----------

def geometria_1cor():
    bx, by = 100 + D * math.cos(ANG), 100 + D * math.sin(ANG)
    lua = Point(bx, by).buffer(R - D * FOLGA, quad_segs=96)
    anel = Point(100, 100).buffer(R, quad_segs=96).difference(lua)
    x, y = ponto(R + 5, 4)
    d = raios(x, y, [(0, 8), (90, 22), (180, 8), (270, 22)], ANG + math.radians(4), 1.7)
    pts = [tuple(map(float, p.split(","))) for p in d[1:-2].split(" L")]
    estrela = Polygon(pts).difference(lua).difference(anel.buffer(FOLGA_1COR))
    return unary_union([anel, estrela])


def caminho(geom):
    def anelpath(coords):
        return "M" + " L".join(f"{x:.2f},{y:.2f}" for x, y in list(coords)[:-1]) + " Z"
    polys = getattr(geom, "geoms", [geom])
    return " ".join(anelpath(p.exterior.coords) + "".join(" " + anelpath(i.coords) for i in p.interiors) for p in polys)


# ---------- montagem ----------

def logotipo(d_letras, x_o, largura, defs_simb, corpo_simb, cor_texto, fundo=None):
    escala = O_TAM / 200
    topo = -700 - MARGEM                      # altura das maiusculas da Jost = 700
    base = O_DESCE + MARGEM
    vb = f"{-MARGEM} {topo:.0f} {largura + 2 * MARGEM:.0f} {base - topo:.0f}"
    y_o = O_DESCE - O_TAM
    bg = f'<rect x="{-MARGEM}" y="{topo:.0f}" width="{largura + 2 * MARGEM:.0f}" height="{base - topo:.0f}" fill="{fundo}"/>' if fundo else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"><title>ASTROS</title><defs>{defs_simb}</defs>{bg}'
            f'<path d="{d_letras}" fill="{cor_texto}"/>'
            f'<g transform="translate({x_o:.1f} {y_o:.1f}) scale({escala:.4f})">{corpo_simb}</g></svg>\n')


def simbolo_1cor(d, cor, fundo=None):
    bg = f'<rect width="200" height="200" fill="{fundo}"/>' if fundo else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><title>Astros</title>{bg}'
            f'<path d="{d}" fill="{cor}" fill-rule="evenodd"/></svg>\n')


PAGINA = """<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Astros: logo vetorizada e 1 cor</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500&display=swap" rel="stylesheet">
<style>
  * { box-sizing:border-box; margin:0; }
  html, body { overflow-x:hidden; }
  body { background:#05070D; color:#E6E1D6; font-family:Jost, sans-serif; }
  main { max-width:1200px; margin:0 auto; padding:48px 32px 96px; display:flex; flex-direction:column; gap:56px; }
  section { min-width:0; }
  h2 { font-weight:300; font-size:28px; margin-bottom:8px; }
  p { font-size:15px; line-height:1.6; color:#cfcabf; max-width:62ch; }
  .rotulo { font-size:12px; font-weight:500; letter-spacing:0.08em; color:#7D838C; margin:18px 0 8px; }
  .faixa { padding:28px; }
  .faixa img { display:block; max-width:100%; }
  .nome { font-weight:400; letter-spacing:0.16em; white-space:nowrap; font-size:118.8px; line-height:1; padding:28px 28px 28px 37.5px; }
  .nome img { display:inline-block; height:.925em; width:.925em; vertical-align:-.1em; margin:0 .13em 0 -.05em; }
  .lado { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:20px; }
  .lado > div { padding:20px; display:flex; flex-direction:column; align-items:center; gap:14px; }
  .lado img { width:100%; max-width:220px; display:block; }
  .lado small { font-size:12px; color:#7D838C; }
  .pequeno { display:flex; align-items:center; gap:18px; flex-wrap:wrap; }
  @media (max-width:800px) { main { padding:32px 16px; } .lado { grid-template-columns:1fr 1fr; } .nome { font-size:40px; padding:20px 16px 20px 19px; } }
</style>
</head>
<body>
<main>
  <section>
    <h2>Logotipo em curva</h2>
    <p>As letras viraram desenho. O arquivo abre igual em qualquer computador, gráfica ou programa, sem precisar da fonte Jost instalada.</p>
    <div class="rotulo">arquivo vetorizado</div>
    <div class="faixa" style="background:#0B1230"><img src="final/astros-logotipo-escuro.svg" alt="ASTROS" style="width:100%;max-width:640px"></div>
    <div class="rotulo">conferência: o mesmo nome escrito com a fonte (versão aprovada)</div>
    <div class="nome" style="background:#0B1230">ASTR<img src="final/astros-simbolo-escuro-sem-fundo.svg" alt="O">S</div>
    <div class="rotulo">fundo claro</div>
    <div class="faixa" style="background:#F4F1EA"><img src="final/astros-logotipo-claro.svg" alt="ASTROS" style="width:100%;max-width:640px"></div>
  </section>

  <section>
    <h2>1 cor, para impressão</h2>
    <p>Sem degradê e sem brilho: carimbo, gravação, bordado, recorte em vinil, fax, nota fiscal. O anel vira uma forma chapada e a estrela ganha um respiro fino para não grudar nele; sem esse respiro, numa cor só, os dois viram uma mancha.</p>
    <div class="rotulo">símbolo</div>
    <div class="lado">
      <div style="background:#F4F1EA"><img src="final/astros-simbolo-1cor-tinta.svg" alt=""><small style="color:#6b6f78">tinta no papel</small></div>
      <div style="background:#ffffff"><img src="final/astros-simbolo-1cor-tinta.svg" alt=""><small style="color:#6b6f78">tinta no branco</small></div>
      <div style="background:#0B1230"><img src="final/astros-simbolo-1cor-papel.svg" alt=""><small>vazado no azul</small></div>
      <div style="background:#05070D"><img src="final/astros-simbolo-1cor-papel.svg" alt=""><small>vazado no preto</small></div>
    </div>
    <div class="rotulo">logotipo</div>
    <div class="faixa" style="background:#F4F1EA"><img src="final/astros-logotipo-1cor-tinta.svg" alt="ASTROS" style="width:100%;max-width:640px"></div>
    <div class="faixa" style="background:#05070D;border:1px solid #151a24"><img src="final/astros-logotipo-1cor-papel.svg" alt="ASTROS" style="width:100%;max-width:640px"></div>
    <div class="rotulo">pequeno (carimbo, rodapé de documento)</div>
    <div class="faixa pequeno" style="background:#F4F1EA">
      <img src="final/astros-simbolo-1cor-tinta.svg" alt="" style="width:16px">
      <img src="final/astros-simbolo-1cor-tinta.svg" alt="" style="width:24px">
      <img src="final/astros-simbolo-1cor-tinta.svg" alt="" style="width:40px">
      <img src="final/astros-logotipo-1cor-tinta.svg" alt="" style="width:120px">
      <img src="final/astros-logotipo-1cor-tinta.svg" alt="" style="width:200px">
    </div>
  </section>
</main>
</body>
</html>
"""


def main():
    FINAL.mkdir(exist_ok=True)
    d_letras, x_o, largura = letras(fonte())

    for tom, c in TONS.items():
        defs, corpo = corpo_simbolo(svg_simbolo("p3", tom, False))
        (FINAL / f"astros-logotipo-{tom}-sem-fundo.svg").write_text(
            logotipo(d_letras, x_o, largura, defs, corpo, c["texto"]), encoding="utf-8")
        (FINAL / f"astros-logotipo-{tom}.svg").write_text(
            logotipo(d_letras, x_o, largura, defs, corpo, c["texto"], c["fundo"]), encoding="utf-8")

    d1 = caminho(geometria_1cor())
    for nome, cor in UMA_COR.items():
        (FINAL / f"astros-simbolo-1cor-{nome}.svg").write_text(simbolo_1cor(d1, cor), encoding="utf-8")
        corpo = f'<path d="{d1}" fill="{cor}" fill-rule="evenodd"/>'
        (FINAL / f"astros-logotipo-1cor-{nome}.svg").write_text(
            logotipo(d_letras, x_o, largura, "", corpo, cor), encoding="utf-8")

    (AQUI / "vetorizado.html").write_text(PAGINA, encoding="utf-8")
    print("ok", f"largura={largura:.0f}")


if __name__ == "__main__":
    main()
