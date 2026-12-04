"""Prepara, fora do navegador, as imagens e o catalogo da regua (public/ativos/regua/).

Principio aceito pelo Gabriel: dado real onde existe coisa real; o que e pesado e nao responde ao visitante e
preparado antes, por script. Aqui o dado real e cortado, limpo e guardado no menor formato que ainda fica bonito.
Nada e inventado: cada saida vem de um original publico (fonte e licenca em public/ativos/CREDITOS.md).

Os originais sao grandes e NAO ficam no projeto. Para refazer:
  1. Baixe para uma pasta qualquer (ex.: C:/Temp/astros-regua):
     terra/BlackMarble_2016_B1.jpg, terra/BlackMarble_2016_B2.jpg
         https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144898/
     terra/world.topo.bathy.200412.3x21600x10800.jpg
         https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/december/
     terra/world.topo.bathy.200412.3x21600x21600.B2.jpg (o mesmo Blue Marble em azulejo de 500 m: 90 O a 0, 0 a 90 S)
         https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/december/
     terra/viirs_2023-07-02_o.jpg e terra/viirs_2023-07-02_l.jpg (as duas metades, oeste e leste, 4096x5291 cada)
         https://wvs.earthdata.nasa.gov/api/v1/snapshot?REQUEST=GetSnapshot&TIME=2023-07-02&CRS=EPSG:4326
           &LAYERS=VIIRS_SNPP_CorrectedReflectance_TrueColor&WRAP=day&FORMAT=image/jpeg&WIDTH=4096&HEIGHT=5291
           &BBOX=-52,-96,10,-48   (oeste)      &BBOX=-52,-48,10,0   (leste)
     terra/viirs_2023-07-02_sp.jpg (o recorte de perto, em volta de Sao Paulo)
         mesmo endereco, com BBOX=-32.083333,-55.163333,-15.016667,-38.096667 e WIDTH=HEIGHT=4096
     relevo/sp.tif (2048x2048) e relevo/regiao.tif (2048x1322): altura do terreno, em metros (inteiro de 16 bits)
         https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_global_mosaic/ImageServer/exportImage
           ?bboxSR=4326&imageSR=4326&format=tiff&pixelType=S16&interpolation=RSP_BilinearInterpolation&f=image
           &bbox=-55.163333,-32.083333,-38.096667,-15.016667&size=2048,2048      (sp)
           &bbox=-96,-52,0,10&size=2048,1322                                     (regiao)
     ceu/milkyway_2020_8k_gal.exr e ceu/hiptyc_2020_4k_gal.exr
         https://svs.gsfc.nasa.gov/vis/a000000/a004800/a004851/
  2. node scripts/exr-para-bin.mjs <pasta>/ceu/milkyway_2020_8k_gal.exr <pasta>/ceu/milkyway_8k_gal.bin
     node scripts/exr-para-bin.mjs <pasta>/ceu/hiptyc_2020_4k_gal.exr <pasta>/ceu/hiptyc_4k_gal.bin
  3. C:/Users/gabri/Workspace/ClaudeCode/venv/Scripts/python.exe -I scripts/regua/preparar-regua.py <pasta> public/ativos/regua

A regiao e as curvas de gravacao abaixo tem par no codigo: src/regua/regiao.ts. Mudou aqui, mude la.
"""
import os
import struct
import sys
from pathlib import Path

os.environ["OPENCV_IO_MAX_IMAGE_PIXELS"] = str(2**40)  # o Blue Marble inteiro passa do limite padrao do OpenCV
import cv2  # noqa: E402
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

# A parte do planeta que aparece da orbita neste enquadramento, com folga (graus).
LON0, LON1 = -96.0, 0.0
LAT0, LAT1 = -52.0, 10.0
L4, A4 = 4096, 2645  # 42,7 pontos por grau
L8, A8 = 8192, 5291  # 85,3 pontos por grau (so no nivel alto)

# O recorte de perto: o filme comeca na altura de uma estacao espacial, olhando para baixo, em cima de Sao Paulo.
# La um ponto do mapa da regiao teria 6 pixels de tela; este recorte guarda as luzes no tamanho do original.
SP_LAT, SP_LON = -23.55, -46.63
SP_GRAUS = 4096 / 240  # lado do recorte: 4096 pontos a 500 m

# Curva de gravacao do ceu: v = (1 - exp(-x * CEU_K)) ^ (1 / CEU_GAMA). O shader desfaz (src/regua/ceu.ts).
CEU_K, CEU_GAMA = 8.0, 2.4
FAIXA_GRAUS = 30.0  # a Via Lactea em alta resolucao vai de -30 a +30 graus de latitude galactica
FAIXA_LON_GRAUS = 100.0  # e de -100 a +100 graus de longitude, a partir do centro (o que este trecho mostra)


def salvar(img: Image.Image, destino: Path, **opcoes) -> None:
    img.save(destino, **opcoes)
    print(f"  {destino.name:28s} {img.size[0]}x{img.size[1]} {img.mode:5s} {destino.stat().st_size / 1e6:6.2f} MB")


def cinza(v: np.ndarray) -> Image.Image:
    return Image.fromarray((np.clip(v, 0, 1) * 255 + 0.5).astype(np.uint8), "L")


def reduzir_luz(v: np.ndarray, largura: int, altura: int) -> np.ndarray:
    """Reduz um mapa de luzes sem apagar as cidades pequenas: a media sozinha dilui um ponto de luz ate sumir,
    entao parte do valor vem do ponto mais claro de cada bloco."""
    media = cv2.resize(v, (largura, altura), interpolation=cv2.INTER_AREA)
    k = max(1, round(v.shape[1] / largura))
    pico = cv2.resize(cv2.dilate(v, np.ones((k, k), np.uint8)), (largura, altura), interpolation=cv2.INTER_AREA)
    return 0.55 * media + 0.45 * pico


# ---------------------------------------------------------------------------------------------- Terra: luzes

def agua_do_relevo(origem: Path, arquivo: str, tamanho: tuple[int, int]) -> np.ndarray:
    """Mascara de agua (1 = mar) a partir do relevo: o mesmo arquivo traz o fundo do mar como altura negativa."""
    h = cv2.imread(str(origem / "relevo" / arquivo), cv2.IMREAD_UNCHANGED).astype(np.float32)
    m = np.clip(-h / 12.0, 0.0, 1.0)  # de 0 m (terra) a -12 m (mar): a beira sai macia
    return cv2.resize(m, tamanho, interpolation=cv2.INTER_AREA)


def brilho(rgb: np.ndarray) -> np.ndarray:
    """Separa a luz das cidades do fundo azul-escuro do Black Marble. Devolve 0..1 (linear no valor do mapa)."""
    r = rgb[..., 0].astype(np.float32)
    g = rgb[..., 1].astype(np.float32)
    luz = 0.6 * r + 0.4 * g  # as luzes sao amarelas (R e G altos); o fundo e azul
    pequeno = cv2.erode(luz, np.ones((9, 9), np.uint8))
    pequeno = cv2.resize(pequeno, (luz.shape[1] // 8, luz.shape[0] // 8), interpolation=cv2.INTER_AREA)
    pequeno = cv2.medianBlur(np.clip(pequeno, 0, 255).astype(np.uint8), 31).astype(np.float32)
    pequeno = np.minimum(pequeno, 36.0)  # cidade grande nao pode virar "fundo"
    fundo = cv2.resize(pequeno, (luz.shape[1], luz.shape[0]), interpolation=cv2.INTER_LINEAR)
    return np.clip((luz - fundo - 2.5) / (250.0 - fundo), 0.0, 1.0)


def luzes(origem: Path, destino: Path) -> None:
    print("luzes das cidades (Black Marble 2016, 500 m por ponto)")
    ppg = 240  # pontos por grau nos azulejos de 500 m; B1 = 90O..0, 90N..0; B2 = 90O..0, 0..90S
    norte = Image.open(origem / "terra" / "BlackMarble_2016_B1.jpg").convert("RGB")
    norte = norte.crop((0, round((90 - LAT1) * ppg), 21600, 21600))
    sul = Image.open(origem / "terra" / "BlackMarble_2016_B2.jpg").convert("RGB")
    sul = sul.crop((0, 0, 21600, round(-LAT0 * ppg)))
    partes = [brilho(np.asarray(norte)), brilho(np.asarray(sul))]
    del norte, sul
    v = np.concatenate(partes, axis=0)
    del partes
    # a oeste de 90 O (Pacifico aberto) nao ha azulejo baixado: fica escuro, como e de fato
    falta = round((-90 - LON0) * ppg)
    v = np.concatenate([np.zeros((v.shape[0], falta), np.float32), v], axis=1)
    # o produto tem "degraus" de 2 pontos (o sensor mede a cada ~750 m): alisa de leve antes de reduzir
    v = cv2.GaussianBlur(v, (0, 0), 0.9)
    for nome, (w, h) in (("luzes-8k.webp", (L8, A8)), ("luzes-4k.webp", (L4, A4))):
        r = reduzir_luz(v, w, h)
        # grava a raiz: guarda as luzes fracas (estrada, vila) com mais degraus; o shader eleva ao quadrado.
        # WebP: metade do peso do JPEG neste mapa quase todo escuro
        salvar(cinza(np.sqrt(r)), destino / nome, quality=80, method=6)


def brilho_global(projeto: Path, destino: Path) -> None:
    """Mapa pequeno do planeta inteiro, borrado: e o que o ar "enxerga" de longe (o clarao no ceu) e o que
    aparece fora da regiao de alta resolucao."""
    print("brilho global (derivado de public/ativos/terra-luzes-4k.jpg)")
    v = np.asarray(Image.open(projeto / "public" / "ativos" / "terra-luzes-4k.jpg").convert("L"), np.float32) / 255
    v = cv2.resize(v, (1024, 512), interpolation=cv2.INTER_AREA)
    v = cv2.GaussianBlur(v, (0, 0), 1.0)
    salvar(cinza(np.sqrt(v * 4.0)), destino / "brilho-global.jpg", quality=88, optimize=True)


# ------------------------------------------------------------------------------------- Terra: chao e nuvens

def chao_e_nuvens(origem: Path, destino: Path) -> None:
    print("chao (Blue Marble) e nuvens (VIIRS, 2 de julho de 2023)")
    ppg = 60  # 21600 pontos para 360 graus
    mundo = cv2.imread(str(origem / "terra" / "world.topo.bathy.200412.3x21600x10800.jpg"), cv2.IMREAD_COLOR)
    x0, y0 = round((LON0 + 180) * ppg), round((90 - LAT1) * ppg)
    x1, y1 = round((LON1 + 180) * ppg), round((90 - LAT0) * ppg)
    chao = cv2.cvtColor(mundo[y0:y1, x0:x1], cv2.COLOR_BGR2RGB)
    del mundo

    mascara = agua_do_relevo(origem, "regiao.tif", (2048, 1322))

    cor = cv2.resize(chao, (2048, 1322), interpolation=cv2.INTER_AREA)
    alfa = mascara
    rgba = np.dstack([cor, (alfa * 255 + 0.5).astype(np.uint8)])
    # exact: sem isto o WebP joga fora a cor onde o alfa e zero (os continentes viravam listras)
    salvar(Image.fromarray(rgba, "RGBA"), destino / "chao-2k.webp", quality=88, method=6, exact=True)

    oeste = Image.open(origem / "terra" / "viirs_2023-07-02_o.jpg").convert("RGB")
    leste = Image.open(origem / "terra" / "viirs_2023-07-02_l.jpg").convert("RGB")
    dia = np.concatenate([np.asarray(oeste), np.asarray(leste)], axis=1).astype(np.float32) / 255
    del oeste, leste
    # nuvem = o que e claro e sem cor na foto do dia, alem do que o chao limpo ja teria de claro ali
    branco = dia.min(axis=2)
    cor_ = dia.max(axis=2) - branco
    del dia
    limpo = cv2.resize(chao, (L8, A8), interpolation=cv2.INTER_LINEAR).astype(np.float32).min(axis=2) / 255
    limpo = cv2.GaussianBlur(limpo, (0, 0), 5)
    terra = 1.0 - cv2.GaussianBlur(cv2.resize(mascara, (L8, A8), interpolation=cv2.INTER_LINEAR), (0, 0), 3)
    # no mar qualquer claro e nuvem; em terra o chao tambem e claro (solo, sal, neve): o piso sobe
    piso = 0.07 + terra * (0.11 + 0.9 * limpo)
    n = np.clip((branco - piso) / np.maximum(0.82 - piso, 0.2), 0, 1) * np.clip(1.25 - cor_ * 4.0, 0, 1)
    n = n ** 0.85
    salvar(cinza(cv2.resize(n, (L4, A4), interpolation=cv2.INTER_AREA)), destino / "nuvens-4k.webp", quality=56, method=6)
    salvar(cinza(cv2.resize(n, (2048, 1322), interpolation=cv2.INTER_AREA)), destino / "nuvens-2k.webp", quality=58, method=6)


def perto(origem: Path, destino: Path) -> None:
    print("recorte de perto, em volta de Sao Paulo (luzes a 500 m por ponto; nuvens do mesmo dia)")
    ppg = 240
    sul = Image.open(origem / "terra" / "BlackMarble_2016_B2.jpg").convert("RGB")
    cx, cy = round((SP_LON + 90) * ppg), round(-SP_LAT * ppg)  # o azulejo B2 comeca em 90 O, 0 N
    v = brilho(np.asarray(sul.crop((cx - 2048, cy - 2048, cx + 2048, cy + 2048))))
    del sul
    # o produto tem "degraus" de 2 pontos (o sensor mede a cada ~750 m): alisa para nao pixelar de perto
    v = cv2.GaussianBlur(v, (0, 0), 1.2)
    salvar(cinza(np.sqrt(v)), destino / "luzes-sp-4k.webp", quality=84, method=6)
    # o nivel baixo (tela de celular) usa a metade: ainda sobra ponto de mapa por pixel de tela
    salvar(cinza(np.sqrt(reduzir_luz(v, 2048, 2048))), destino / "luzes-sp-2k.webp", quality=84, method=6)

    # a cor do chao de perto (mata, campo, serra, rio): o Blue Marble no tamanho do original, 500 m por ponto.
    # No canal alfa, a mascara de agua (do relevo).
    azulejo = cv2.imread(str(origem / "terra" / "world.topo.bathy.200412.3x21600x21600.B2.jpg"), cv2.IMREAD_COLOR)
    chao = cv2.cvtColor(azulejo[cy - 2048:cy + 2048, cx - 2048:cx + 2048], cv2.COLOR_BGR2RGB)
    del azulejo
    for nome, lado, q in (("chao-sp-2k.webp", 2048, 78), ("chao-sp-1k.webp", 1024, 80)):
        cor = cv2.resize(chao, (lado, lado), interpolation=cv2.INTER_AREA)
        alfa = (agua_do_relevo(origem, "sp.tif", (lado, lado)) * 255 + 0.5).astype(np.uint8)
        salvar(Image.fromarray(np.dstack([cor, alfa]), "RGBA"), destino / nome, quality=q, method=6, exact=True)
    del chao

    dia = np.asarray(Image.open(origem / "terra" / "viirs_2023-07-02_sp.jpg").convert("RGB"), np.float32) / 255
    branco = dia.min(axis=2)
    cor_ = dia.max(axis=2) - branco
    del dia
    mundo = cv2.imread(str(origem / "terra" / "world.topo.bathy.200412.3x21600x10800.jpg"), cv2.IMREAD_COLOR)
    m = SP_GRAUS / 2
    x0, x1 = round((SP_LON - m + 180) * 60), round((SP_LON + m + 180) * 60)
    y0, y1 = round((90 - SP_LAT - m) * 60), round((90 - SP_LAT + m) * 60)
    limpo = cv2.resize(mundo[y0:y1, x0:x1], (4096, 4096), interpolation=cv2.INTER_LINEAR).astype(np.float32).min(axis=2) / 255
    del mundo
    limpo = cv2.GaussianBlur(limpo, (0, 0), 12)
    terra = 1.0 - cv2.GaussianBlur(cv2.resize(agua_do_relevo(origem, "sp.tif", (2048, 2048)), (4096, 4096), interpolation=cv2.INTER_LINEAR), (0, 0), 6)
    piso = 0.07 + terra * (0.11 + 0.9 * limpo)
    n = np.clip((branco - piso) / np.maximum(0.82 - piso, 0.2), 0, 1) * np.clip(1.25 - cor_ * 4.0, 0, 1)
    n = n ** 0.85
    salvar(cinza(cv2.resize(n, (2048, 2048), interpolation=cv2.INTER_AREA)), destino / "nuvens-sp-2k.webp", quality=60, method=6)


# Curva de gravacao do relevo: v = raiz(altura / RELEVO_TETO). O shader desfaz (src/regua/planeta.ts).
RELEVO_TETO = 6400.0


def relevo(origem: Path, destino: Path) -> None:
    """Altura do terreno (so terra firme; o mar fica em zero). A raiz guarda melhor as serras baixas, e o
    ruido antes de arredondar troca os "degraus" de 8 bits por grao fino (sem ele a luz rasante desenharia
    curvas de nivel nos planaltos)."""
    print("relevo (NOAA NCEI, mosaico global de altura do terreno)")
    rng = np.random.default_rng(2022)
    for entrada, saida in (("sp.tif", "relevo-sp-2k.webp"), ("regiao.tif", "relevo-2k.webp")):
        h = cv2.imread(str(origem / "relevo" / entrada), cv2.IMREAD_UNCHANGED).astype(np.float32)
        h = cv2.GaussianBlur(np.clip(h, 0, RELEVO_TETO), (0, 0), 0.8)
        v = np.sqrt(h / RELEVO_TETO) * 255.0 + rng.random(h.shape, dtype=np.float32) - 0.5
        print(f"  {entrada}: altura maxima {h.max():.0f} m, media {h.mean():.0f} m")
        salvar(Image.fromarray(np.clip(v + 0.5, 0, 255).astype(np.uint8), "L"), destino / saida, quality=90, method=6)


# -------------------------------------------------------------------------------------------------------- ceu

def gravar_ceu(x: np.ndarray, rng: np.random.Generator) -> Image.Image:
    v = np.clip(1.0 - np.exp(-x * CEU_K), 0.0, 1.0) ** (1.0 / CEU_GAMA)
    # ruido antes de arredondar para 8 bits: troca as faixas do degrade escuro por grao fino, que o filme ja tem
    v = v * 255.0 + rng.random(v.shape, dtype=np.float32) - 0.5
    return Image.fromarray(np.clip(v + 0.5, 0, 255).astype(np.uint8), "RGB")


def ceu(origem: Path, destino: Path) -> None:
    print("ceu (NASA SVS Deep Star Maps 2020, camada da Via Lactea sem as estrelas brilhantes)")
    cru = np.memmap(origem / "ceu" / "milkyway_8k_gal.bin", dtype=np.float32, mode="r", shape=(4096, 8192, 3))
    cru = np.asarray(cru[::-1])  # o EXR vem de baixo para cima; depois disto, norte galactico em cima
    rng = np.random.default_rng(4851)
    a = round(4096 * (90 - FAIXA_GRAUS) / 180)
    b = round(4096 * (90 + FAIXA_GRAUS) / 180)
    c0 = round(8192 * (0.5 - FAIXA_LON_GRAUS / 360))
    c1 = round(8192 * (0.5 + FAIXA_LON_GRAUS / 360))
    faixa = cru[a:b, c0:c1]
    salvar(gravar_ceu(faixa, rng), destino / "via-lactea-8k.webp", quality=75, method=6)
    meia = cv2.resize(faixa, ((c1 - c0) // 2, (b - a) // 2), interpolation=cv2.INTER_AREA)
    salvar(gravar_ceu(meia, rng), destino / "via-lactea-4k.webp", quality=76, method=6)
    fundo = cv2.resize(cru, (1024, 512), interpolation=cv2.INTER_AREA)
    salvar(gravar_ceu(fundo, rng), destino / "ceu-fundo-1k.webp", quality=88, method=6)


def cor_para_bv() -> tuple[np.ndarray, np.ndarray]:
    """Tabela para ir da cor de uma estrela (vermelho / azul) ao indice B-V que o site guarda.
    Mesma conta de src/regua/estrelas.ts (temperatura de Ballesteros, cor de corpo negro de Tanner Helland)."""
    bv = np.linspace(-0.4, 2.0, 121)
    t = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)) / 100
    r = np.where(t <= 66, 255.0, 329.698727446 * np.power(np.maximum(t - 60, 1e-3), -0.1332047592))
    b = np.where(t >= 66, 255.0, np.where(t <= 19, 0.0, 138.5177312231 * np.log(np.maximum(t - 10, 1e-3)) - 305.0447927307))
    razao = np.log10(np.clip(r, 1, 255) / np.clip(b, 1, 255))
    return razao, bv


def estrelas(origem: Path, destino: Path) -> None:
    """As estrelas brilhantes, uma a uma, tiradas da camada de estrelas do Deep Star Maps 2020 da NASA
    (a mesma obra do mapa da Via Lactea): cada pico de luz da imagem vira uma estrela com direcao, brilho e
    cor. 8 bytes por estrela: direcao (3 x int16, coordenadas galacticas), magnitude e cor. Da mais brilhante
    para a mais fraca, em dois arquivos, para cada nivel baixar so o que desenha."""
    print("estrelas (NASA SVS Deep Star Maps 2020, camada de estrelas)")
    H, W = 2048, 4096
    cru = np.fromfile(origem / "ceu" / "hiptyc_4k_gal.bin", dtype=np.float32).reshape(H, W, 3)[::-1].copy()
    lum = cv2.GaussianBlur(cru.sum(axis=2), (0, 0), 0.7)  # as mais fortes sao manchas chapadas: acha o meio
    pico = (lum >= cv2.dilate(lum, np.ones((5, 5), np.uint8))) & (lum > 0)
    pico[:3] = pico[-3:] = False
    pico[:, :3] = pico[:, -3:] = False
    ys, xs = np.nonzero(pico)
    fluxo = cv2.boxFilter(cru.sum(axis=2), -1, (5, 5), normalize=False)[ys, xs]
    ordem = np.argsort(-fluxo)[:60000]
    ys, xs, fluxo = ys[ordem], xs[ordem], fluxo[ordem]
    # magnitude pela posicao na fila: a mais forte do ceu tem -1,44 e ha cerca de 15.500 ate a magnitude 7
    # (contagens conhecidas do ceu); entre as duas, a escala e a do logaritmo do brilho medido na imagem
    lf = np.log10(fluxo)
    a = (7.0 + 1.44) / (lf[15500] - lf[0])
    mag = -1.44 + a * (lf - lf[0])
    cores = np.stack([cv2.boxFilter(cru[..., c], -1, (3, 3), normalize=False)[ys, xs] for c in range(3)], axis=1)
    razao, tabela = cor_para_bv()
    bv = np.interp(np.log10(np.maximum(cores[:, 0], 1e-6) / np.maximum(cores[:, 2], 1e-6)), razao, tabela)
    lon = (0.5 - (xs + 0.5) / W) * 2 * np.pi  # o centro da imagem e o centro da galaxia; a longitude cresce para a esquerda
    lat = (0.5 - (ys + 0.5) / H) * np.pi
    xyz = np.stack([np.cos(lat) * np.cos(lon), np.sin(lat), -np.cos(lat) * np.sin(lon)], axis=1)
    q = np.round(xyz * 32767).astype(np.int16)
    m8 = np.clip(np.round((mag + 2.0) * 20.0), 0, 255).astype(np.uint8)   # -2 .. 10,75, passo 0,05
    c8 = np.clip(np.round((bv + 0.5) * 100.0), 0, 255).astype(np.uint8)   # B-V de -0,5 a 2,05
    for nome, m0, m1 in (("estrelas-a.bin", -9.0, 7.0), ("estrelas-b.bin", 7.0, 8.0)):
        quais = np.nonzero((mag > m0) & (mag <= m1))[0]
        with open(destino / nome, "wb") as f:
            for i in quais:
                f.write(struct.pack("<hhhBB", int(q[i, 0]), int(q[i, 1]), int(q[i, 2]), int(m8[i]), int(c8[i])))
        print(f"  {nome:28s} {len(quais)} estrelas {(destino / nome).stat().st_size / 1e6:6.2f} MB")


if __name__ == "__main__":
    origem, destino = Path(sys.argv[1]), Path(sys.argv[2])
    destino.mkdir(parents=True, exist_ok=True)
    projeto = Path(__file__).resolve().parents[2]
    quais = sys.argv[3:] or ["luzes", "brilho", "chao", "perto", "relevo", "ceu", "estrelas"]
    if "luzes" in quais:
        luzes(origem, destino)
    if "brilho" in quais:
        brilho_global(projeto, destino)
    if "chao" in quais:
        chao_e_nuvens(origem, destino)
    if "perto" in quais:
        perto(origem, destino)
    if "relevo" in quais:
        relevo(origem, destino)
    if "ceu" in quais:
        ceu(origem, destino)
    if "estrelas" in quais:
        estrelas(origem, destino)
