"""Logotipo ASTR(eclipse)S: cor e abstracao sem elemento novo (Guilherme, 2026-11-11:
"mantendo a 3 logo que se junta com o nome", "gosto do gradiente", "nao precisamos adicionar elementos,
mexer nos que ja tem pra deixar menos simples").

So tres coisas existem: o anel, o degrade, a estrela. Cada versao mexe nelas.

T1  A luz da a volta   degrade que segue o anel: frio na parte grossa, brasa na fresta
T2  Fresta             anel mais dramatico, fresta mais aberta; poeira -> rosa-nebulosa -> brasa
T3  Chama              a ponta do anel vira a ponta longa da estrela; sobre azul-tinta

Rodar: python logotipo.py  ->  svg/logotipo-*.svg e logotipo.html
"""
import math
from pathlib import Path

AQUI = Path(__file__).parent

FUNDO_ESCURO, FUNDO_AZUL, PAPEL = "#05070D", "#0B1230", "#F4F1EA"
POEIRA, TINTA, BRASA, BRASA_PAPEL = "#E6E1D6", "#0B0F1A", "#F0A04B", "#D9822B"
FRIO, ROSA = "#CFE0FF", "#B85C74"


def f(x):
    return f"{x:.2f}"


def hexrgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def mistura(paradas, u):
    """paradas: [(pos, '#hex'), ...] ordenadas; u em 0..1"""
    for (p0, c0), (p1, c1) in zip(paradas, paradas[1:]):
        if u <= p1:
            t = 0 if p1 == p0 else (u - p0) / (p1 - p0)
            a, b = hexrgb(c0), hexrgb(c1)
            return "#%02x%02x%02x" % tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
    return paradas[-1][1]


def estrela(cx, cy, bracos, giro, k):
    """Estrela de pontas retas. bracos = (frente, fora, tras, dentro): frente/tras na tangente do anel."""
    fr, fo, tr, de = bracos
    c, s = math.cos(giro), math.sin(giro)
    R = lambda x, y: (cx + x * c - y * s, cy + x * s + y * c)
    pts = [(fo, 0), (k, k), (0, fr), (-k, k), (-de, 0), (-k, -k), (0, -tr), (k, -k)]
    return "M" + " L".join(f"{f(R(x, y)[0])},{f(R(x, y)[1])}" for x, y in pts) + " Z"


def eclipse(uid, paradas, cor_estrela, fundo=None, R=80, d=9.6, folga=0.985, ang_graus=-48,
            bracos=(23, 7.5, 23, 7.5), k=1.6, recuo=0.3, fatias=240):
    """Anel do eclipse pintado com degrade que segue o anel (fatias de angulo)."""
    cx = cy = 100
    ang = math.radians(ang_graus)
    bx, by = cx + d * math.cos(ang), cy + d * math.sin(ang)
    Rb = R - d * folga
    defs = (f'<mask id="m{uid}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">'
            f'<rect width="200" height="200" fill="#000"/><circle cx="{cx}" cy="{cy}" r="{R}" fill="#fff"/>'
            f'<circle cx="{f(bx)}" cy="{f(by)}" r="{f(Rb)}" fill="#000"/></mask>')
    fat = ""
    Rf = R + 4
    for i in range(fatias):
        t0 = ang + math.tau * i / fatias
        t1 = ang + math.tau * (i + 1.6) / fatias  # sobrepoe um pouco: sem fresta entre fatias
        meio = (i + 0.5) / fatias
        u = 1 - abs(meio * 2 - 1)  # 0 na fresta, 1 do lado oposto (parte grossa)
        cor = mistura(paradas, u)
        p0 = (cx + Rf * math.cos(t0), cy + Rf * math.sin(t0))
        p1 = (cx + Rf * math.cos(t1), cy + Rf * math.sin(t1))
        fat += f'<path d="M{cx},{cy} L{f(p0[0])},{f(p0[1])} L{f(p1[0])},{f(p1[1])} Z" fill="{cor}"/>'
    sx, sy = cx + (R - recuo) * math.cos(ang), cy + (R - recuo) * math.sin(ang)
    # giro da estrela: eixo y local na tangente do anel (sentido horario), eixo x para fora
    est = estrela(sx, sy, bracos, ang, k)
    bg = f'<rect width="200" height="200" fill="{fundo}"/>' if fundo else ""
    corpo = f'{bg}<g mask="url(#m{uid})">{fat}</g><path d="{est}" fill="{cor_estrela}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>{defs}</defs>{corpo}</svg>\n'


# paradas: posicao 0 = na fresta (brasa), 1 = parte grossa do lado oposto
VERSOES = {
    "t1": dict(
        nome="A luz dá a volta",
        txt="O degradê segue o anel: branco-azulado frio na parte grossa, poeira no meio, brasa na fresta. É o frio do espaço virando calor exatamente onde a estrela aparece.",
        escuro=dict(paradas=[(0, BRASA), (0.32, POEIRA), (1, FRIO)], estrela=BRASA),
        claro=dict(paradas=[(0, BRASA_PAPEL), (0.35, TINTA), (1, "#1B2A4A")], estrela=BRASA_PAPEL),
        forma={},
    ),
    "t2": dict(
        nome="Fresta",
        txt="O anel fica mais dramático: a barriga engrossa e a fresta abre um pouco mais. A cor passa da poeira para o rosa da nebulosa antes de virar brasa.",
        escuro=dict(paradas=[(0, BRASA), (0.22, ROSA), (0.6, POEIRA), (1, POEIRA)], estrela=BRASA),
        claro=dict(paradas=[(0, BRASA_PAPEL), (0.22, ROSA), (0.6, TINTA), (1, TINTA)], estrela=BRASA_PAPEL),
        forma=dict(d=13.5, folga=0.955, bracos=(20, 6.5, 20, 6.5), k=1.5),
    ),
    "t3": dict(
        nome="Chama",
        txt="A ponta do anel e a estrela viram uma coisa só: o fio de luz se estica e vira o braço longo da estrela, como um clarão. Testada sobre o azul-tinta.",
        escuro=dict(paradas=[(0, "#FFD9A0"), (0.18, BRASA), (0.55, POEIRA), (1, POEIRA)], estrela="#FFD9A0",
                    fundo=FUNDO_AZUL),
        claro=dict(paradas=[(0, BRASA_PAPEL), (0.2, BRASA_PAPEL), (0.55, TINTA), (1, TINTA)], estrela=BRASA_PAPEL),
        forma=dict(d=10.5, folga=0.99, bracos=(9, 6, 40, 3), k=1.3, recuo=1.0),
    ),
}

PAGINA = """<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Astros: logotipo</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500&display=swap" rel="stylesheet">
<style>
  :root { --vazio:#05070D; --poeira:#E6E1D6; --neblina:#7D838C; --papel:#F4F1EA; }
  * { box-sizing:border-box; margin:0; }
  html, body { overflow-x:hidden; }
  body { background:var(--vazio); color:var(--poeira); font-family:Jost, sans-serif; }
  main { max-width:1320px; margin:0 auto; padding:48px 32px 96px; }
  section { display:grid; grid-template-columns:minmax(0,320px) minmax(0,1fr); gap:40px; padding:48px 0; border-top:1px solid #151a24; }
  section:first-child { border-top:0; }
  .marca > img { width:100%; display:block; }
  h2 { font-weight:300; font-size:32px; margin-top:16px; }
  .marca p { font-size:15px; line-height:1.6; color:#cfcabf; margin-top:8px; }
  .nome { font-weight:400; letter-spacing:0.32em; white-space:nowrap; }
  .nome img { display:inline-block; height:.925em; width:.925em; vertical-align:-.1em; margin:0 .29em 0 -.05em; }
  .placa { padding:40px 36px; }
  .placa .nome { font-size:52px; }
  .usos { display:flex; flex-direction:column; gap:16px; min-width:0; }
  .linha2 { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:16px; }
  .rotulo { font-size:13px; font-weight:500; letter-spacing:0.08em; color:var(--neblina); margin-bottom:8px; }
  .pdf { background:var(--papel); color:#0B0F1A; padding:22px 26px; display:flex; align-items:center; border:1px solid #d9d4c8; }
  .pdf .nome { font-size:15px; }
  .pdf small { margin-left:auto; font-size:12px; color:#6b6f78; }
  .insta { display:flex; align-items:center; gap:16px; }
  .av { border-radius:50%; overflow:hidden; flex:none; box-shadow:0 0 0 1px #1c2230; }
  .av img { width:100%; height:100%; display:block; transform:scale(1.08); }
  @media (max-width:900px) { section, .linha2 { grid-template-columns:1fr; } main { padding:32px 16px; } .placa .nome { font-size:32px; } }
</style>
</head>
<body>
<main>
__ITENS__
</main>
</body>
</html>
"""


def nome(vid, tom):
    return f'<span class="nome">ASTR<img src="svg/logotipo-{vid}-{tom}-transparente.svg" alt="O">S</span>'


def item(vid, v):
    fundo_escuro = v["escuro"].get("fundo", FUNDO_ESCURO)
    cor_texto_escuro = POEIRA
    return f"""<section>
  <div class="marca">
    <img src="svg/logotipo-{vid}-escuro.svg" alt="{v['nome']}">
    <h2>{v['nome']}</h2>
    <p>{v['txt']}</p>
  </div>
  <div class="usos">
    <div class="placa" style="background:{fundo_escuro};color:{cor_texto_escuro};border:1px solid #1c2230">{nome(vid, 'escuro')}</div>
    <div class="placa" style="background:{PAPEL};color:{TINTA}">{nome(vid, 'claro')}</div>
    <div class="linha2">
      <div><div class="rotulo">cabeçalho do orçamento</div>
        <div class="pdf">{nome(vid, 'claro')}<small>proposta 014 · 11 nov 2026</small></div></div>
      <div><div class="rotulo">instagram</div>
        <div class="insta">
          <div class="av" style="width:86px;height:86px"><img src="svg/logotipo-{vid}-escuro.svg" alt=""></div>
          <div class="av" style="width:40px;height:40px"><img src="svg/logotipo-{vid}-escuro.svg" alt=""></div>
          <div class="av" style="width:24px;height:24px"><img src="svg/logotipo-{vid}-escuro.svg" alt=""></div>
        </div></div>
    </div>
  </div>
</section>"""


def main():
    (AQUI / "svg").mkdir(exist_ok=True)
    itens = []
    for vid, v in VERSOES.items():
        for tom in ("escuro", "claro"):
            cfg = v[tom]
            fundo = cfg.get("fundo", FUNDO_ESCURO if tom == "escuro" else PAPEL)
            for sufixo, bg in (("", fundo), ("-transparente", None)):
                svg = eclipse(f"{vid}{tom}{sufixo[:2]}", cfg["paradas"], cfg["estrela"], bg, **v["forma"])
                (AQUI / "svg" / f"logotipo-{vid}-{tom}{sufixo}.svg").write_text(svg, encoding="utf-8")
        itens.append(item(vid, v))
    (AQUI / "logotipo.html").write_text(PAGINA.replace("__ITENS__", "\n".join(itens)), encoding="utf-8")
    print("ok")


if __name__ == "__main__":
    main()
