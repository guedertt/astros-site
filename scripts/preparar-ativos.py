"""Gera as texturas de public/ativos/ a partir dos originais da NASA (dominio publico).

Os originais sao grandes e NAO ficam no projeto. Para refazer:
  1. Baixe para uma pasta qualquer (ex.: C:/Temp/astros-dl):
       terra/BlackMarble_2016_3km.jpg   e   terra/BlackMarble_2016_B2.jpg
         de https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144898/
       ceu/starmap_2020_8k_gal.exr
         de https://svs.gsfc.nasa.gov/vis/a000000/a004800/a004851/
  2. node scripts/exr-para-bin.mjs <pasta>/ceu/starmap_2020_8k_gal.exr <pasta>/ceu/starmap_8k_gal.bin
  3. C:/Users/gabri/Workspace/ClaudeCode/venv/Scripts/python.exe -I scripts/preparar-ativos.py <pasta> public/ativos

Saidas (origem e licenca em public/ativos/CREDITOS.md):
  terra-luzes-8k.jpg     luzes noturnas do planeta inteiro, so o brilho (cinza); terra-luzes-4k.jpg para celular
  terra-luzes-sp-4k.jpg  recorte em 500 m por pixel em volta de Sao Paulo, so o brilho (cinza)
  terra-base-2k.jpg      continentes e oceano a noite, sem as luzes
  ceu-8k.jpg, ceu-4k.jpg a Via Lactea e as estrelas em coordenadas galacticas
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

# Sao Paulo e o tamanho do recorte: o mesmo par vive em src/cena/planeta.ts (RECORTE_SP).
SP_LAT, SP_LON = -23.55, -46.63
RECORTE_PX = 4096
PX_POR_GRAU_B2 = 240  # 21600 px para 90 graus


def brilho(rgb: np.ndarray) -> np.ndarray:
    """Separa a luz das cidades do fundo azul-escuro do Black Marble. Devolve 0..1."""
    r = rgb[..., 0].astype(np.float32)
    # fundo local: o minimo em blocos, alisado (as luzes sao pequenas perto do bloco)
    pequeno = cv2.erode(r, np.ones((9, 9), np.uint8))
    pequeno = cv2.resize(pequeno, (r.shape[1] // 8, r.shape[0] // 8), interpolation=cv2.INTER_AREA)
    pequeno = cv2.medianBlur(np.clip(pequeno, 0, 255).astype(np.uint8), 31).astype(np.float32)
    pequeno = np.minimum(pequeno, 40.0)  # cidade grande nao pode virar "fundo"
    fundo = cv2.resize(pequeno, (r.shape[1], r.shape[0]), interpolation=cv2.INTER_LINEAR)
    return np.clip((r - fundo - 3.0) / (252.0 - fundo), 0.0, 1.0)


def salvar_cinza(v: np.ndarray, destino: Path, tamanho: tuple[int, int] | None, q: int = 90) -> None:
    img = Image.fromarray((np.clip(v, 0, 1) * 255 + 0.5).astype(np.uint8), "L")
    if tamanho and img.size != tamanho:
        img = img.resize(tamanho, Image.LANCZOS)
    img.save(destino, quality=q, optimize=True)
    print(destino.name, img.size, f"{destino.stat().st_size / 1e6:.1f} MB")


def terra(origem: Path, destino: Path) -> None:
    mundo = np.asarray(Image.open(origem / "terra" / "BlackMarble_2016_3km.jpg").convert("RGB"))
    luz = brilho(mundo)
    salvar_cinza(luz, destino / "terra-luzes-8k.jpg", (8192, 4096))
    salvar_cinza(luz, destino / "terra-luzes-4k.jpg", (4096, 2048))  # celular

    # base sem luzes: onde ha luz, preenche com a vizinhanca
    mascara = cv2.dilate((luz > 0.04).astype(np.uint8), np.ones((7, 7), np.uint8))
    menor = cv2.resize(mundo, (4096, 2048), interpolation=cv2.INTER_AREA)
    m2 = cv2.resize(mascara, (4096, 2048), interpolation=cv2.INTER_NEAREST)
    limpo = cv2.inpaint(cv2.cvtColor(menor, cv2.COLOR_RGB2BGR), m2, 5, cv2.INPAINT_TELEA)
    limpo = cv2.cvtColor(limpo, cv2.COLOR_BGR2RGB)
    base = Image.fromarray(limpo).resize((2048, 1024), Image.LANCZOS)
    base.save(destino / "terra-base-2k.jpg", quality=90, optimize=True)
    print("terra-base-2k.jpg", base.size)

    b2 = Image.open(origem / "terra" / "BlackMarble_2016_B2.jpg").convert("RGB")
    cx = (SP_LON + 90) * PX_POR_GRAU_B2  # o azulejo B2 comeca em 90 O, 0 N
    cy = (0 - SP_LAT) * PX_POR_GRAU_B2
    m = RECORTE_PX // 2
    recorte = np.asarray(b2.crop((round(cx) - m, round(cy) - m, round(cx) + m, round(cy) + m)))
    # o produto de 500 m tem "degraus" de 2 px (o sensor mede a cada ~750 m): alisa para nao pixelar no zoom
    liso = cv2.GaussianBlur(brilho(recorte), (0, 0), 1.25)
    salvar_cinza(liso, destino / "terra-luzes-sp-4k.jpg", None, q=92)
    print("recorte SP: graus de lado =", RECORTE_PX / PX_POR_GRAU_B2)


def ceu(origem: Path, destino: Path) -> None:
    cru = np.fromfile(origem / "ceu" / "starmap_8k_gal.bin", dtype=np.float32).reshape(4096, 8192, 3)
    cru = cru[::-1]  # o EXR vem de baixo para cima
    # revelacao: curva de filme + gama 2.2 (o shader desfaz o gama e acerta o preto)
    v = np.clip(1.0 - np.exp(-cru * 6.0), 0.0, 1.0) ** (1 / 2.2)
    img = Image.fromarray((v * 255 + 0.5).astype(np.uint8), "RGB")
    img.save(destino / "ceu-8k.jpg", quality=88, optimize=True)
    print("ceu-8k.jpg", img.size, f"{(destino / 'ceu-8k.jpg').stat().st_size / 1e6:.1f} MB")
    menor = img.resize((4096, 2048), Image.LANCZOS)
    menor.save(destino / "ceu-4k.jpg", quality=88, optimize=True)
    print("ceu-4k.jpg", menor.size, f"{(destino / 'ceu-4k.jpg').stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    origem, destino = Path(sys.argv[1]), Path(sys.argv[2])
    destino.mkdir(parents=True, exist_ok=True)
    quais = sys.argv[3:] or ["terra", "ceu"]
    if "terra" in quais:
        terra(origem, destino)
    if "ceu" in quais:
        ceu(origem, destino)
