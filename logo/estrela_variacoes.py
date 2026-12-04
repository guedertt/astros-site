"""Logotipo com anel grosso (Fresta) e cores puxadas para azul-escuro e roxo apagado.
A estrela varia; anel e cor ficam iguais (Guilherme, 2026-11-11: "ainda da pra mudar algo na estrela, so nao sei o que").

V0  Atual       quatro pontas, duas longas na tangente
V1  Agulha      quase so um fio de luz ao longo do anel
V2  Seis pontas o desenho de estrela das fotos do James Webb (6 longas + 2 curtas)
V3  Escapou     a estrela saiu do anel e ficou um pouco para fora da fresta

Rodar: python estrela_variacoes.py  ->  svg/var-*.svg e estrela-variacoes.html
"""
import math
from pathlib import Path

from logotipo import mistura, f

AQUI = Path(__file__).parent

AZUL, PAPEL, TINTA = "#0B1230", "#F4F1EA", "#0B0F1A"
BRASA, BRASA_PAPEL, BRASA_CLARA = "#F0A04B", "#D9822B", "#FFD9A0"

# 0 = na fresta, 1 = parte grossa
CORES = {
    # anel: so branco e roxo. Amarelo/laranja e da estrela, nunca do anel (senao vira o degrade do Instagram)
    "escuro": dict(fundo=AZUL, texto="#E6E1D6", estrela="#FFC861",
                   paradas=[(0, "#5B47A8"), (0.3, "#8A7BCB"), (0.7, "#E4E0F3"), (1, "#F7F5FB")]),
    "claro": dict(fundo=PAPEL, texto=TINTA, estrela="#E08A1E",
                  paradas=[(0, "#6B57B8"), (0.35, "#3E3180"), (0.75, "#1A1F45"), (1, "#141836")]),
}

R, D, FOLGA, ANG = 80, 13.5, 0.955, math.radians(-48)


def anel(uid, paradas, fatias=240):
    cx = cy = 100
    bx, by = cx + D * math.cos(ANG), cy + D * math.sin(ANG)
    Rb = R - D * FOLGA
    defs = (f'<mask id="m{uid}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">'
            f'<rect width="200" height="200" fill="#000"/><circle cx="{cx}" cy="{cy}" r="{R}" fill="#fff"/>'
            f'<circle cx="{f(bx)}" cy="{f(by)}" r="{f(Rb)}" fill="#000"/></mask>')
    fat, Rf = "", R + 4
    for i in range(fatias):
        t0 = ANG + math.tau * i / fatias
        t1 = ANG + math.tau * (i + 1.6) / fatias
        u = 1 - abs(((i + 0.5) / fatias) * 2 - 1)
        p0 = (cx + Rf * math.cos(t0), cy + Rf * math.sin(t0))
        p1 = (cx + Rf * math.cos(t1), cy + Rf * math.sin(t1))
        fat += f'<path d="M{cx},{cy} L{f(p0[0])},{f(p0[1])} L{f(p1[0])},{f(p1[1])} Z" fill="{mistura(paradas, u)}"/>'
    return defs, f'<g mask="url(#m{uid})">{fat}</g>'


def raios(cx, cy, bracos, giro, k):
    """Estrela de pontas retas com qualquer numero de bracos: [(angulo_graus, comprimento), ...].
    Angulo 0 = para fora do anel; 90 = ao longo do anel. k = grossura no meio."""
    bracos = sorted(bracos)
    pts = []
    for i, (a, L) in enumerate(bracos):
        a2 = bracos[(i + 1) % len(bracos)][0] + (360 if i == len(bracos) - 1 else 0)
        am = math.radians((a + a2) / 2)
        a = math.radians(a)
        pts.append((L * math.cos(a), L * math.sin(a)))
        pts.append((k * math.cos(am), k * math.sin(am)))
    c, s = math.cos(giro), math.sin(giro)
    P = [(cx + x * c - y * s, cy + x * s + y * c) for x, y in pts]
    return "M" + " L".join(f"{f(x)},{f(y)}" for x, y in P) + " Z"


def no_anel(recuo):
    return 100 + (R - recuo) * math.cos(ANG), 100 + (R - recuo) * math.sin(ANG)


def estrela(vid, cor):
    if vid == "v0":
        x, y = no_anel(0.3)
        return f'<path d="{raios(x, y, [(0, 6.5), (90, 20), (180, 6.5), (270, 20)], ANG, 1.5)}" fill="{cor}"/>'
    if vid == "v1":
        x, y = no_anel(0.6)
        return f'<path d="{raios(x, y, [(0, 3.2), (90, 30), (180, 2.2), (270, 26)], ANG, 0.8)}" fill="{cor}"/>'
    if vid == "v2":
        x, y = no_anel(0.3)
        # padrao do Webb: seis pontas a cada 60 graus + duas curtas na horizontal da imagem
        b = [(a, 17) for a in (0, 60, 120, 180, 240, 300)] + [(90, 8), (270, 8)]
        return f'<path d="{raios(x, y, b, ANG + math.radians(15), 1.3)}" fill="{cor}"/>'
    if vid == "v3":
        x, y = no_anel(-15)  # para fora do anel, na direcao da fresta
        return f'<path d="{raios(x, y, [(0, 5.5), (90, 14), (180, 5.5), (270, 14)], ANG + math.radians(20), 1.2)}" fill="{cor}"/>'


def svg(vid, tom, fundo=True):
    c = CORES[tom]
    uid = f"{vid}{tom}{'f' if fundo else 't'}"
    defs, corpo = anel(uid, c["paradas"])
    bg = f'<rect width="200" height="200" fill="{c["fundo"]}"/>' if fundo else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>{defs}</defs>'
            f'{bg}{corpo}{estrela(vid, c["estrela"])}</svg>\n')


VERSOES = [
    ("v0", "Atual", "Quatro pontas, as duas longas acompanhando o anel."),
    ("v1", "Agulha", "Quase só um fio de luz ao longo do anel. A estrela fica discreta, como um reflexo."),
    ("v2", "Seis pontas", "O desenho que as estrelas têm nas fotos do telescópio James Webb: seis pontas e duas curtas. Quem conhece reconhece."),
    ("v3", "Escapou", "A estrela saiu do eclipse e ficou um pouco para fora da fresta. O que escapa tem forma própria."),
]

PAGINA = """<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Astros: a estrela</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500&display=swap" rel="stylesheet">
<style>
  * { box-sizing:border-box; margin:0; }
  html, body { overflow-x:hidden; }
  body { background:#05070D; color:#E6E1D6; font-family:Jost, sans-serif; }
  main { max-width:1320px; margin:0 auto; padding:48px 32px 96px; display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:32px; }
  article { min-width:0; display:flex; flex-direction:column; gap:12px; }
  article > img { width:100%; display:block; }
  h2 { font-weight:300; font-size:26px; }
  p { font-size:14px; line-height:1.6; color:#cfcabf; }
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
    <img src="svg/var-__ID__-escuro.svg" alt="__NOME__">
    <h2>__NOME__</h2>
    <p>__TXT__</p>
    <div class="nome" style="background:#0B1230">ASTR<img src="svg/var-__ID__-escuro-transparente.svg" alt="O">S</div>
    <div class="nome" style="background:#F4F1EA;color:#0B0F1A">ASTR<img src="svg/var-__ID__-claro-transparente.svg" alt="O">S</div>
    <img src="svg/var-__ID__-claro.svg" alt="">
    <div class="avs">
      <div class="av" style="width:86px;height:86px"><img src="svg/var-__ID__-escuro.svg" alt=""></div>
      <div class="av" style="width:40px;height:40px"><img src="svg/var-__ID__-escuro.svg" alt=""></div>
      <div class="av" style="width:24px;height:24px"><img src="svg/var-__ID__-escuro.svg" alt=""></div>
    </div>
  </article>"""


def main():
    (AQUI / "svg").mkdir(exist_ok=True)
    itens = []
    for vid, nome, txt in VERSOES:
        for tom in ("escuro", "claro"):
            (AQUI / "svg" / f"var-{vid}-{tom}.svg").write_text(svg(vid, tom, True), encoding="utf-8")
            (AQUI / "svg" / f"var-{vid}-{tom}-transparente.svg").write_text(svg(vid, tom, False), encoding="utf-8")
        itens.append(ITEM.replace("__ID__", vid).replace("__NOME__", nome).replace("__TXT__", txt))
    (AQUI / "estrela-variacoes.html").write_text(PAGINA.replace("__ITENS__", "\n".join(itens)), encoding="utf-8")
    print("ok")


if __name__ == "__main__":
    main()
