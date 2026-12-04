"""Monta a cena do filme pré-renderizado (2026-12-02) e salva blender/filme/filme.blend.

Parte de blender/quarto/quarto.blend (gere antes com blender/quarto/montar.py) e põe: o quarto realista
(quarto_real.py), o prédio com materiais de verdade nas coordenadas da cidade e os apartamentos de cima
(predio_real.py), os vizinhos (vizinhos.py), a cidade (cidade.py), o céu, a névoa e as nuvens (ceu.py), a câmera.
Uso: blender -b -P blender/filme/montar_filme.py
"""
import math
import pathlib
import sys
import time

import bpy

AQUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
import base  # noqa: E402
import camera  # noqa: E402
import ceu  # noqa: E402
import cidade  # noqa: E402
import predio_real  # noqa: E402
import quarto_real  # noqa: E402
import vizinhos  # noqa: E402

t0 = time.time()
bpy.ops.wm.open_mainfile(filepath=str(AQUI.parent / 'quarto' / 'quarto.blend'))
cena = bpy.context.scene

print('quarto...', flush=True)
quarto_real.montar()
quarto_real.luz_e_tela(str(AQUI / 'tela-tunel.png'))
print('prédio...', round(time.time() - t0), flush=True)
predio_real.materiais()
raiz = predio_real.para_cidade()
sites = AQUI.parents[1] / 'public' / 'ativos' / 'sites'
predio_real.coluna_do_quarto(raiz, ligado=2, imagem_ligada=str(sites / 'site-03-pc.webp'))
print('vizinhos...', round(time.time() - t0), flush=True)
vizinhos.montar(base.colecao('Vizinhos'))
print('cidade...', round(time.time() - t0), flush=True)
cidade.montar(vizinhos.TORRES)
print('céu...', round(time.time() - t0), flush=True)
ceu.mundo(cena)
ceu.nuvens(base.colecao('Nuvens'))
try:
    ceu.composicao(cena)
except Exception as e:
    print('composição: sem', e)

# a câmera do filme: 40° na vertical, perto 2 cm (atravessa a tela e as lajes), longe 30 km
cd = bpy.data.cameras.new('Camera filme')
cd.sensor_fit = 'VERTICAL'
cd.angle = math.radians(camera.FOV0)
cd.clip_start = 0.02
cd.clip_end = 30000
cam = bpy.data.objects.new('Camera filme', cd)
cena.collection.objects.link(cam)
cena.camera = cam
ceu.cartao(cam, base.colecao('Nuvens'))

# render: Cycles na CPU, guia de caminhos (quarto aceso por fontes pequenas), árvore de luzes (milhares de postes),
# desfoque de movimento (o scroll parece contínuo), AgX
cena.render.engine = 'CYCLES'
c = cena.cycles
c.device = 'CPU'
c.samples = 64
c.use_adaptive_sampling = True
c.adaptive_threshold = 0.02
c.use_denoising = True
c.denoiser = 'OPENIMAGEDENOISE'
c.use_light_tree = True
try:
    c.use_guiding = True
    c.use_surface_guiding = True
    c.use_volume_guiding = False
except Exception as e:
    print('guiding', e)
c.max_bounces = 6
c.diffuse_bounces = 3
c.glossy_bounces = 3
c.transmission_bounces = 6
c.transparent_max_bounces = 12
c.seed = 7
c.use_animated_seed = False
cena.render.use_persistent_data = True
cena.render.use_motion_blur = True
cena.render.motion_blur_shutter = 0.5
cena.render.resolution_x, cena.render.resolution_y, cena.render.resolution_percentage = 1920, 1080, 100
cena.render.fps = camera.FPS
cena.render.film_transparent = False
cena.view_settings.view_transform = 'AgX'
try:
    cena.view_settings.look = 'AgX - Medium High Contrast'
except Exception:
    cena.view_settings.look = 'None'
cena.view_settings.exposure = 0.55
cena.render.image_settings.file_format = 'PNG'
cena.render.image_settings.color_mode = 'RGB'
cena.render.image_settings.color_depth = '8'

bpy.ops.wm.save_as_mainfile(filepath=str(AQUI / 'filme.blend'))
print('salvo filme.blend em', round(time.time() - t0), 's')
