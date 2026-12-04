"""Baixa do Poly Haven (polyhaven.com, CC0) o material do filme pré-renderizado da abertura (2026-12-02).

O quarto comum com o acabamento da referência (piso de madeira, tecidos, luz boa), o prédio por fora com materiais de
verdade e a rua (poste, ar-condicionado, árvores). Saída: blender/quarto/polyhaven/<id>/ (a mesma pasta do quarto;
ignorada no git). Uso: python -I scripts/filme/baixar.py   (pula o que já existe)
"""
import json
import pathlib
import sys
import urllib.request

RAIZ = pathlib.Path(__file__).resolve().parents[2]
SAIDA = RAIZ / 'blender' / 'quarto' / 'polyhaven'
API = 'https://api.polyhaven.com/files/'
AGENTE = {'User-Agent': 'astros-site'}

MODELOS = {
    'modern_arm_chair_01': '2k',      # a cadeira da mesa
    'side_table_01': '2k',            # criado-mudo
    'modern_ceiling_lamp_01': '2k',   # luminária de teto (apagada)
    'hanging_picture_frame_02': '2k', # quadro na parede
    'potted_plant_02': '2k',          # planta no chão
    'alarm_clock_01': '1k',           # despertador no criado-mudo
    'throw_pillows_01': '2k',         # almofadas
    'street_lamp_01': '1k',           # poste da rua
    'exterior_aircon_unit': '1k',     # condensador do ar
    'jacaranda_tree': '1k',           # árvore da calçada
    'island_tree_02': '1k',           # árvore de quintal
    'shrub_02': '1k',                 # arbusto
}
TEXTURAS = {
    'wood_floor': ['Diffuse', 'nor_gl', 'Rough'],               # piso do quarto
    'painted_plaster_wall': ['Diffuse', 'nor_gl', 'Rough'],     # parede pintada
    'white_plaster_02': ['Diffuse', 'nor_gl', 'Rough'],         # teto
    'fine_grained_wood': ['Diffuse', 'nor_gl', 'Rough'],        # tampo da mesa, armário
    'lacquered_cherry_wood': ['Diffuse', 'nor_gl', 'Rough'],    # cama
    'wool_boucle': ['Diffuse', 'nor_gl', 'Rough'],              # cabeceira estofada
    'rough_linen': ['Diffuse', 'nor_gl', 'Rough'],              # cortina, roupa de cama
    'poly_wool_herringbone': ['Diffuse', 'nor_gl', 'Rough'],    # tapete
    'white_stucco': ['Diffuse', 'nor_gl', 'Rough'],             # reboco da fachada
    'rectangular_facade_tiles': ['Diffuse', 'nor_gl', 'Rough'], # pastilha da fachada
    'concrete_wall_008': ['Diffuse', 'nor_gl', 'Rough'],        # concreto (lajes, cobertura)
    'granite_tile': ['Diffuse', 'nor_gl', 'Rough'],             # peitoris
    'asphalt_02': ['Diffuse', 'nor_gl', 'Rough'],               # rua
    'concrete_pavement': ['Diffuse', 'nor_gl', 'Rough'],        # calçada
    'clay_roof_tiles': ['Diffuse', 'nor_gl', 'Rough'],          # telha das casas
}


def json_de(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENTE), timeout=60) as r:
        return json.load(r)


def baixar(url, destino):
    if destino.exists() and destino.stat().st_size > 0:
        return
    destino.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENTE), timeout=600) as r:
        dados = r.read()
    destino.write_bytes(dados)
    print(f'  {destino.relative_to(RAIZ)} ({len(dados) // 1024} KB)', flush=True)


def main():
    falhas = []
    for ident, res in MODELOS.items():
        print(ident, flush=True)
        try:
            d = json_de(API + ident)
            fam = d['gltf'] if 'gltf' in d else d['blend']
            r = res if res in fam else sorted(fam)[0]
            g = fam[r]['gltf'] if 'gltf' in d else fam[r]['blend']
            pasta = SAIDA / ident
            baixar(g['url'], pasta / pathlib.Path(g['url']).name)
            for rel, info in g.get('include', {}).items():
                baixar(info['url'], pasta / rel)
        except Exception as e:
            falhas.append((ident, str(e)))
            print('  FALHOU', e, flush=True)
    for ident, mapas in TEXTURAS.items():
        print(ident, flush=True)
        try:
            d = json_de(API + ident)
            for m in mapas:
                url = d[m]['2k']['jpg']['url']
                baixar(url, SAIDA / ident / pathlib.Path(url).name)
        except Exception as e:
            falhas.append((ident, str(e)))
            print('  FALHOU', e, flush=True)
    print('FALHAS', falhas)


if __name__ == '__main__':
    sys.exit(main())
