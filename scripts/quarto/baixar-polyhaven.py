"""Baixa do Poly Haven (polyhaven.com, licença CC0) os modelos e texturas do quarto da abertura nova.

O quarto (Guilherme, 2026-11-26, VEREDITOS.md): quarto comum à noite, iluminado só pelo monitor, num andar alto de um
prédio; a janela fica atrás de quem olha a tela. Modelos de bancos gratuitos de qualidade; o que não existe lá
(monitor, teclado, mouse, mesa de MDF, cama) é modelado no Blender (blender/quarto/montar.py).

Saída: blender/quarto/polyhaven/<id>/ (modelos em glTF 2k com as texturas; texturas como mapas jpg 2k).
Uso: python -I scripts/quarto/baixar-polyhaven.py      (pula o que já foi baixado)
"""
import json
import pathlib
import sys
import urllib.request

RAIZ = pathlib.Path(__file__).resolve().parents[2]
SAIDA = RAIZ / 'blender' / 'quarto' / 'polyhaven'
API = 'https://api.polyhaven.com/files/'
AGENTE = {'User-Agent': 'astros-site'}

MODELOS = [
    'desk_lamp_arm_01',            # luminária de braço na mesa (apagada)
    'throw_pillows_01',            # almofadas na cama
    'calathea_orbifolia_01',       # planta no canto da mesa
    # (decorative_book_set_01 saiu: 199 MB só em .blend; os livros são modelados)
    'steel_frame_shelves_03',      # estante
    'modular_urban_apartments_facade',  # a fachada do prédio, vista de fora
    # (2026-12-02) o filme pré-renderizado (blender/filme/): o quarto com realismo de maquete e a rua
    'side_table_01',               # criado-mudo de carvalho claro
    'potted_plant_02',             # planta grande no vaso de barro, no canto
    'hanging_picture_frame_01',    # quadro acima da mesa
    'ceiling_fan',                 # ventilador de teto (quarto brasileiro)
    'wicker_basket_02',            # cesto de roupa
    'standing_picture_frame_01',   # porta-retrato no criado-mudo
    'tree_small_02',               # árvores da calçada
    'island_tree_01',
]
TEXTURAS = {
    'plastered_wall_04': ['Diffuse', 'nor_gl', 'Rough'],    # parede pintada
    'laminate_floor_02': ['Diffuse', 'nor_gl', 'Rough'],    # piso laminado
    'ceiling_interior': ['Diffuse', 'nor_gl', 'Rough'],     # teto
    'waffle_pique_cotton': ['Diffuse', 'nor_gl', 'Rough'],  # roupa de cama
    'cotton_jersey': ['Diffuse', 'nor_gl', 'Rough'],        # lençol
    'knitted_fleece': ['Diffuse', 'nor_gl', 'Rough'],       # manta
    'fabric_leather_02': ['Diffuse', 'nor_gl', 'Rough'],    # cadeira
    # (2026-12-02) o filme pré-renderizado
    'plank_flooring_02': ['Diffuse', 'nor_gl', 'Rough'],    # piso de tábuas de madeira
    'painted_plaster_wall': ['Diffuse', 'nor_gl', 'Rough'], # parede pintada (dentro e fora)
    'oak_veneer_01': ['Diffuse', 'nor_gl', 'Rough'],        # tampo da mesa, cama
    'ribbed_corduroy': ['Diffuse', 'nor_gl', 'Rough'],      # cabeceira estofada
    'fabric_pattern_07': ['Diffuse', 'nor_gl', 'Rough'],    # capa do edredom
    'poly_wool_herringbone': ['Diffuse', 'nor_gl', 'Rough'],# tapete
    'jersey_melange': ['Diffuse', 'nor_gl', 'Rough'],       # cadeira de escritório, moletom
    'crepe_satin': ['Diffuse', 'nor_gl', 'Rough'],          # cortina
    'concrete_pavers_02': ['Diffuse', 'nor_gl', 'Rough'],   # calçada
    'asphalt_02': ['Diffuse', 'nor_gl', 'Rough'],           # rua
    'clay_roof_tiles_02': ['Diffuse', 'nor_gl', 'Rough'],   # telhado das casas
    'plastered_wall_05': ['Diffuse', 'nor_gl', 'Rough'],    # reboco de fora
    'rectangular_facade_tiles': ['Diffuse', 'nor_gl', 'Rough'],  # pastilha
    'bitumen': ['Diffuse', 'nor_gl', 'Rough'],              # manta da cobertura
    'brushed_concrete': ['Diffuse', 'nor_gl', 'Rough'],     # lajes, varandas
    'leafy_grass': ['Diffuse', 'nor_gl', 'Rough'],          # gramado
}


def json_de(url: str) -> dict:
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENTE), timeout=60) as r:
        return json.load(r)


def baixar(url: str, destino: pathlib.Path) -> None:
    if destino.exists() and destino.stat().st_size > 0:
        return
    destino.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENTE), timeout=300) as r:
        dados = r.read()
    destino.write_bytes(dados)
    print(f'  {destino.relative_to(RAIZ)} ({len(dados) // 1024} KB)')


def main() -> None:
    for ident in MODELOS:
        print(ident)
        d = json_de(API + ident)
        # alguns modelos só existem em .blend (o Blender abre os dois)
        g = d['gltf']['2k']['gltf'] if 'gltf' in d else d['blend']['2k']['blend']
        pasta = SAIDA / ident
        baixar(g['url'], pasta / pathlib.Path(g['url']).name)
        for rel, info in g.get('include', {}).items():
            baixar(info['url'], pasta / rel)
    for ident, mapas in TEXTURAS.items():
        print(ident)
        d = json_de(API + ident)
        for m in mapas:
            # (os nomes dos mapas variam: 'Diffuse' ou 'diff_png'..., 'Rough' ou 'rough'; vale o primeiro que existir)
            chave = next((k for k in (m, m.lower(), {'Diffuse': 'diff', 'Rough': 'rough'}.get(m, m), 'col_1' if m == 'Diffuse' else m) if k in d), None)
            if chave is None:
                print('  (sem', m, ':', ', '.join(d.keys()), ')')
                continue
            url = d[chave]['2k']['jpg']['url']
            baixar(url, SAIDA / ident / pathlib.Path(url).name)


if __name__ == '__main__':
    sys.exit(main())
