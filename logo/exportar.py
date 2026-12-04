"""PNGs da logo e icone da aba do navegador (favicon), a partir dos SVGs em final/.

- PNG: o Chrome desenha cada SVG num canvas no tamanho pedido (sem instalar biblioteca de imagem).
- Favicon: versao simplificada do simbolo para 16-48 px (180-512 px usam o simbolo completo). Anel mais grosso e estrela maior, porque no simbolo
  completo a estrela some e o anel fino vira borrao. Em 16 px a estrela sai (nao cabe nem 1 pixel dela).

Rodar: python exportar.py  (depois de vetorizar.py)  ->  final/png/*.png e final/favicon/*
Precisa: Google Chrome ou Microsoft Edge instalado.
"""
import base64
import json
import math
import re
import shutil
import struct
import subprocess
import tempfile
from pathlib import Path

from estrela_luz import svg as svg_simbolo
from estrela_variacoes import ANG, CORES
from vetorizar import corpo_simbolo

AQUI = Path(__file__).parent
FINAL = AQUI / "final"
PNG = FINAL / "png"
FAV = FINAL / "favicon"

NAVEGADORES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    "google-chrome", "chromium", "msedge",
]

# (arquivo svg em final/, larguras em px)
PEDIDOS = [
    *[(f"astros-simbolo-{t}.svg", [512, 1080]) for t in ("escuro", "claro")],
    *[(f"astros-simbolo-{t}-sem-fundo.svg", [512, 1080]) for t in ("escuro", "claro")],
    *[(f"astros-logotipo-{t}.svg", [1200, 3000]) for t in ("escuro", "claro")],
    *[(f"astros-logotipo-{t}-sem-fundo.svg", [1200, 3000]) for t in ("escuro", "claro")],
    *[(f"astros-simbolo-1cor-{c}.svg", [1080]) for c in ("tinta", "papel")],
    *[(f"astros-logotipo-1cor-{c}.svg", [3000]) for c in ("tinta", "papel")],
]


# ---------- favicon: simbolo simplificado ----------

def favicon_svg(com_estrela=True):
    c = CORES["escuro"]
    cx = cy = 100
    # Mesma construcao do simbolo (anel quase fechado, abre numa fresta em ANG), so mais grosso.
    # Cuidado: abrir demais vira lua crescente + estrela, que le como outro simbolo (bandeira/religiao) e generico.
    R, Ri, desloc = 74, 58, 19          # lado grosso = 35 (simbolo: 26 de 80); fresta de 3 unidades
    bx, by = cx + desloc * math.cos(ANG), cy + desloc * math.sin(ANG)
    # estrela dentro da fresta, sobre a linha do anel, bracos longos ao longo do anel (como no simbolo)
    meio = (R + Ri + desloc) / 2
    sx, sy = cx + meio * math.cos(ANG), cy + meio * math.sin(ANG)
    longo, curto, k = 34, 13, 5.5
    pts = []
    for i in range(8):
        a = ANG + i * math.pi / 4
        r = (curto if i % 4 == 0 else longo) if i % 2 == 0 else k
        pts.append(f"{sx + r * math.cos(a):.1f},{sy + r * math.sin(a):.1f}")
    estrela = f'<polygon points="{" ".join(pts)}" fill="{c["estrela"]}"/>' if com_estrela else ""
    paradas = "".join(f'<stop offset="{o}" stop-color="{cor}"/>' for o, cor in c["paradas"])
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><title>Astros</title>'
            f'<defs><linearGradient id="g" x1="0.85" y1="0.1" x2="0.15" y2="0.9">{paradas}</linearGradient>'
            f'<mask id="m"><rect width="200" height="200" fill="#000"/><circle cx="{cx}" cy="{cy}" r="{R}" fill="#fff"/>'
            f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="{Ri}" fill="#000"/></mask></defs>'
            f'<rect width="200" height="200" rx="44" fill="{c["fundo"]}"/>'
            f'<rect width="200" height="200" fill="url(#g)" mask="url(#m)"/>{estrela}</svg>\n')


def icone_grande():
    """180-512 px (celular, atalho, PWA): ai o simbolo completo ja se le, entao vai ele mesmo, sem simplificar."""
    defs, corpo = corpo_simbolo(svg_simbolo("p3", "escuro", False))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><title>Astros</title><defs>{defs}</defs>'
            f'<rect width="200" height="200" rx="44" fill="{CORES["escuro"]["fundo"]}"/>'
            f'<g transform="translate(16 16) scale(0.84)">{corpo}</g></svg>\n')


# ---------- SVG -> PNG pelo Chrome ----------

def navegador():
    for n in NAVEGADORES:
        if Path(n).exists() or shutil.which(n):
            return n
    raise SystemExit("Chrome ou Edge nao encontrado")


def proporcao(svg_txt):
    vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', svg_txt).group(1).split()]
    return vb[3] / vb[2]


def rasteriza(trabalhos):
    """trabalhos: [(svg_txt, largura, altura, destino)]. Desenha todos numa pagina so e le os PNGs do DOM."""
    itens = [{"src": "data:image/svg+xml;base64," + base64.b64encode(s.encode()).decode(), "w": w, "h": h}
             for s, w, h, _ in trabalhos]
    pagina = """<!doctype html><meta charset="utf-8"><body><pre id="o"></pre><script>
const itens = %s;
Promise.all(itens.map(it => new Promise(ok => { const im = new Image(); im.onload = () => {
  const c = document.createElement('canvas'); c.width = it.w; c.height = it.h;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, it.w, it.h);
  ok(c.toDataURL('image/png')); }; im.onerror = () => ok('ERRO'); im.src = it.src; })))
.then(r => { document.getElementById('o').textContent = 'INICIO' + JSON.stringify(r) + 'FIM'; });
</script>""" % json.dumps(itens)
    with tempfile.TemporaryDirectory() as tmp:
        arq = Path(tmp) / "r.html"
        arq.write_text(pagina, encoding="utf-8")
        saida = subprocess.run([navegador(), "--headless=new", "--disable-gpu", "--virtual-time-budget=20000",
                                "--dump-dom", arq.as_uri()], capture_output=True, text=True, timeout=180).stdout
    m = re.search(r'<pre id="o">INICIO(.*?)FIM</pre>', saida, re.S)
    if not m:
        raise SystemExit("o navegador nao devolveu as imagens")
    for (_, w, h, destino), url in zip(trabalhos, json.loads(m.group(1).replace("&quot;", '"'))):
        if not url.startswith("data:image/png"):
            raise SystemExit(f"falhou: {destino.name}")
        destino.write_bytes(base64.b64decode(url.split(",", 1)[1]))


def ico(pngs, destino):
    """Arquivo .ico com PNGs dentro (formato aceito por todos os navegadores e pelo Windows desde o Vista)."""
    cab = struct.pack("<HHH", 0, 1, len(pngs))
    corpo, pos = b"", 6 + 16 * len(pngs)
    for tam, dados in pngs:
        cab += struct.pack("<BBBBHHII", tam % 256, tam % 256, 0, 0, 1, 32, len(dados), pos + len(corpo))
        corpo += dados
    destino.write_bytes(cab + corpo)


def main():
    PNG.mkdir(exist_ok=True)
    FAV.mkdir(exist_ok=True)
    trabalhos = []
    for nome, larguras in PEDIDOS:
        s = (FINAL / nome).read_text(encoding="utf-8")
        for w in larguras:
            trabalhos.append((s, w, round(w * proporcao(s)), PNG / f"{nome[:-4]}-{w}.png"))

    fav, fav16 = favicon_svg(), favicon_svg(com_estrela=False)
    (FAV / "favicon.svg").write_text(fav, encoding="utf-8")
    grande = icone_grande()
    for tam, s in [(16, fav16), (32, fav), (48, fav), (180, grande), (192, grande), (512, grande)]:
        trabalhos.append((s, tam, tam, FAV / f"icone-{tam}.png"))

    rasteriza(trabalhos)
    ico([(t, (FAV / f"icone-{t}.png").read_bytes()) for t in (16, 32, 48)], FAV / "favicon.ico")
    (FAV / "icone-180.png").replace(FAV / "apple-touch-icon.png")
    for t in (16, 32, 48):
        (FAV / f"icone-{t}.png").unlink()
    print("ok", len(list(PNG.glob("*.png"))), "png,", len(list(FAV.iterdir())), "arquivos de favicon")


if __name__ == "__main__":
    main()
