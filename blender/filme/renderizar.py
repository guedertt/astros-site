"""Renderiza o filme da abertura e exporta o que a página precisa (2026-12-02; contrato com a sessão do site).

Trabalhos (cada um num processo do Blender; os quadros já feitos são pulados, dá para parar e continuar):
  auto   quadros 0..A (tela cheia -> monitor centralizado; iguais nos dois caminhos)
  a      quadros A+1..J do caminho A (sai pela janela)
  b      quadros A+1..J do caminho B (atravessa o teto)
  comum  de J em diante (iguais nos dois caminhos: rendidos uma vez)
Saída: blender/filme/quadros/<trabalho>/png/NNNN.png (numeração do caminho A; o comum, contando de J+1).

Uso:
  blender -b blender/filme/filme.blend -P blender/filme/renderizar.py -- --trabalho auto [--rascunho] [--de N --ate M]
  blender -b blender/filme/filme.blend -P blender/filme/renderizar.py -- --previa a:0,60,120 [--res 960x540]
  blender -b blender/filme/filme.blend -P blender/filme/renderizar.py -- --exportar
  (--rascunho: 640x360 e 8 amostras, em quadros/rascunho/...)
"""
import json
import math
import pathlib
import sys
import time

import bpy
from mathutils import Matrix, Quaternion, Vector, noise

RAIZ_SITE = pathlib.Path(__file__).resolve().parents[2]
AQUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
import camera  # noqa: E402
import ritmo  # noqa: E402

RAIZ = AQUI.parents[1]
PUBLICO = RAIZ / 'public' / 'ativos' / 'filme'
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(nome, padrao=None):
    return argv[argv.index(nome) + 1] if nome in argv else padrao


RASCUNHO = '--rascunho' in argv
# --saida NOME grava em quadros/NOME (medições e testes não sujam o final)
# (2026-12-03, noite) o padrão é o 1080p: o final de 720p e as prévias foram apagados (Guilherme: "pode apagar os renders
# de reserva")
QUADROS = AQUI / 'quadros' / (arg('--saida') or ('rascunho' if RASCUNHO else 'final1080'))


def quat_olhando(pos, alvo):
    d = Vector(alvo) - Vector(pos)
    return d.to_track_quat('-Z', 'Y')


def preparar(variante):
    """Põe as chaves da câmera (posição, giro, lente) e da nuvem em todos os quadros do caminho."""
    cena = bpy.context.scene
    cam = cena.camera
    cam.rotation_mode = 'QUATERNION'
    ps, marcos = camera.poses(variante)
    cam.animation_data_clear()
    cam.data.animation_data_clear()
    val = None
    cartao = bpy.data.objects.get('N Cartao')
    if cartao:
        for n in cartao.active_material.node_tree.nodes:
            if n.type == 'VALUE' and n.label == 'Nuvem':
                val = n
        cartao.active_material.node_tree.animation_data_clear()
    for f, (pos, alvo, fov) in enumerate(ps):
        cam.location = pos
        cam.rotation_quaternion = quat_olhando(pos, alvo)
        cam.keyframe_insert('location', frame=f)
        cam.keyframe_insert('rotation_quaternion', frame=f)
        cam.data.angle = math.radians(fov)
        cam.data.keyframe_insert('lens', frame=f)
        if val is not None:
            val.outputs[0].default_value = camera.nuvem_no(pos[2])
            val.outputs[0].keyframe_insert('default_value', frame=f)
    for ad in (cam.animation_data, cam.data.animation_data, cartao.active_material.node_tree.animation_data if cartao else None):
        if ad and ad.action:
            for fc in _curvas(ad.action):
                for k in fc.keyframe_points:
                    k.interpolation = 'LINEAR'
    cena.frame_start, cena.frame_end = 0, len(ps) - 1
    return ps, marcos


def _curvas(action):
    # Blender 4.4+: as curvas moram em camadas/fitas (slotted actions); antes, action.fcurves
    if hasattr(action, 'fcurves') and len(action.fcurves):
        return list(action.fcurves)
    out = []
    for camada in getattr(action, 'layers', []):
        for fita in camada.strips:
            for cb in getattr(fita, 'channelbags', []):
                out += list(cb.fcurves)
    return out


def luzes_de_cima():
    """(2026-12-02) Os apartamentos de cima (caminho B, e as janelas deles vistas de fora no A) estavam com tudo
    apagado: na exposição do nosso quarto, a subida pelos andares saía preta. Cada um ganha o brilho da cidade pela
    janela; no 1º e no 2º acima o monitor está aceso com outro site (com a luz dele); no 3º, o abajur aceso."""
    raiz = bpy.data.objects.get('Predio do quarto')
    jan, tela, abajur = (bpy.data.objects.get(n) for n in ('Luz da janela', 'Luz da tela', 'Q Luz abajur'))
    sites = RAIZ_SITE / 'public' / 'ativos' / 'sites'
    for k in (1, 2, 3, 4):
        ap = bpy.data.objects.get(f'Apartamento {k}')
        if ap is None:
            continue

        def copia(luz, energia):
            c = luz.copy()
            c.data = luz.data.copy()
            c.data.energy = energia
            bpy.context.scene.collection.objects.link(c)
            c.parent = luz.parent
            c.matrix_parent_inverse = luz.matrix_parent_inverse.copy()
            c.location = luz.location.copy()
            c.location.z += k * 2.9
            c.name = f'{luz.name} (andar +{k})'
            return c
        if jan:
            copia(jan, 7.0)
        if k in (1, 2) and tela:
            copia(tela, 12.0)
        if k == 3 and abajur:
            copia(abajur, 3.0)
        if k == 1:
            t = next((c for c in ap.children_recursive if c.name.startswith('Tela') and c.type == 'MESH'), None)
            arq = sites / 'site-06-pc.webp'
            if t is not None and arq.exists():
                t.data = t.data.copy()
                m = bpy.data.materials.new('P Tela vizinho 1')
                m.use_nodes = True
                nt = m.node_tree
                for n in list(nt.nodes):
                    nt.nodes.remove(n)
                img = nt.nodes.new('ShaderNodeTexImage')
                img.image = bpy.data.images.load(str(arq), check_existing=True)
                e = nt.nodes.new('ShaderNodeEmission')
                e.inputs['Strength'].default_value = 1.4
                nt.links.new(img.outputs['Color'], e.inputs['Color'])
                out = nt.nodes.new('ShaderNodeOutputMaterial')
                nt.links.new(e.outputs[0], out.inputs['Surface'])
                t.data.materials.clear()
                t.data.materials.append(m)
    print('luzes de cima: ok', flush=True)


def luz_pintada():
    """(2026-12-02) A luz dos postes pintada no chão, refeita para ser vista de perto e de cima: no primeiro render ela
    era uma grade de poças creme todas iguais (parecia padrão repetido, não cidade). Agora: a poça alongada ao longo da
    rua com um halo largo e fraco que emenda uma na outra (a rua inteira acesa, mais forte sob cada poste); a força
    sorteada por poste (uns 6% apagados); a cor sorteada por trecho de rua entre avenidas (sódio laranja ou LED
    branco, como na cidade do site); as avenidas também com postes; bairros mais e menos acesos. Postes nas ruas: a
    cada 32 m (x = 32k + 16), no meio-fio, a 6,2 m do eixo; ruas ao longo de x a cada 40 m; avenidas ao longo de y a
    cada 192 m (blender/filme/cidade.py)."""
    m = bpy.data.materials.get('C Chao')
    if m is None:
        return
    t = m.node_tree
    nd = t.nodes
    b = next(n for n in nd if n.type == 'BSDF_PRINCIPLED')
    sep = next(n for n in nd if n.type == 'SEPXYZ')
    X, Y = sep.outputs['X'], sep.outputs['Y']

    def mt(op, a, c=None):
        n = nd.new('ShaderNodeMath')
        n.operation = op
        for i, v in enumerate((a, c)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                t.links.new(v, n.inputs[i])
        return n.outputs[0]

    def ruido(vx, vy, vz=0.0):
        cxyz = nd.new('ShaderNodeCombineXYZ')
        for i, v in enumerate((vx, vy, vz)):
            if isinstance(v, (int, float)):
                cxyz.inputs[i].default_value = v
            else:
                t.links.new(v, cxyz.inputs[i])
        w = nd.new('ShaderNodeTexWhiteNoise')
        w.noise_dimensions = '3D'
        t.links.new(cxyz.outputs[0], w.inputs['Vector'])
        return w.outputs['Value']

    def poca(du, dv, alonga, aceso):
        # du ao longo da rua, dv atravessando; o miolo forte e o halo largo
        r2 = mt('ADD', mt('MULTIPLY', mt('DIVIDE', du, alonga), mt('DIVIDE', du, alonga)), mt('MULTIPLY', dv, dv))
        miolo = mt('EXPONENT', mt('MULTIPLY', r2, -1.0 / 22.0))
        halo = mt('MULTIPLY', mt('EXPONENT', mt('MULTIPLY', r2, -1.0 / 90.0)), 0.09)
        return mt('MULTIPLY', mt('ADD', miolo, halo), aceso)

    def aceso_de(v):
        # apagado abaixo de 0,06; dali, de 0,45 a 1,25
        return mt('MULTIPLY', mt('GREATER_THAN', v, 0.06), mt('ADD', 0.45, mt('MULTIPLY', v, 0.8)))

    # ruas (ao longo de x)
    rua_i = mt('FLOOR', mt('DIVIDE', mt('ADD', Y, 20.0), 40.0))
    no_lado = mt('GREATER_THAN', mt('FLOORED_MODULO', mt('ADD', Y, 20.0), 40.0), 20.0)
    dy = mt('ABSOLUTE', mt('SUBTRACT', mt('FLOORED_MODULO', mt('ADD', Y, 20.0), 40.0), 20.0))
    poste_i = mt('FLOOR', mt('DIVIDE', X, 32.0))
    v_rua = ruido(poste_i, mt('ADD', mt('MULTIPLY', rua_i, 2.0), no_lado), 3.7)
    du = mt('SUBTRACT', mt('FLOORED_MODULO', X, 32.0), 16.0)
    dv = mt('SUBTRACT', dy, 6.2)
    luz_rua = poca(du, dv, 1.8, aceso_de(v_rua))
    # avenidas (ao longo de y), postes a cada 32 m nos dois lados, a 8,5 m do eixo
    dx = mt('ABSOLUTE', mt('SUBTRACT', mt('FLOORED_MODULO', mt('ADD', X, 96.0), 192.0), 96.0))
    av_i = mt('FLOOR', mt('DIVIDE', mt('ADD', X, 96.0), 192.0))
    v_av = ruido(av_i, mt('FLOOR', mt('DIVIDE', Y, 32.0)), 9.1)
    luz_av = poca(mt('SUBTRACT', mt('FLOORED_MODULO', Y, 32.0), 16.0), mt('SUBTRACT', dx, 8.5), 1.8, aceso_de(v_av))
    luz = mt('MAXIMUM', luz_rua, mt('MULTIPLY', luz_av, 1.15))
    # bairros mais e menos acesos (escala de quarteirões) e a força geral
    nb = nd.new('ShaderNodeTexNoise')
    nb.inputs['Scale'].default_value = 0.0035
    nb.inputs['Detail'].default_value = 3
    geo = next(n for n in nd if n.type == 'NEW_GEOMETRY')
    t.links.new(geo.outputs['Position'], nb.inputs['Vector'])
    bairro = mt('ADD', 0.55, mt('MULTIPLY', nb.outputs['Fac'], 0.9))
    forca = mt('MULTIPLY', mt('MULTIPLY', luz, bairro), 0.34)
    t.links.new(forca, b.inputs['Emission Strength'])
    # a cor por trecho de rua (entre duas avenidas): ~40% LED branco frio, o resto sódio
    v_trecho = ruido(av_i, rua_i, 5.3)
    led = nd.new('ShaderNodeRGB'); led.outputs[0].default_value = (0.78, 0.86, 1.0, 1)
    sodio = nd.new('ShaderNodeRGB'); sodio.outputs[0].default_value = (1.0, 0.58, 0.26, 1)
    mx = nd.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    t.links.new(mt('GREATER_THAN', v_trecho, 0.6), mx.inputs['Factor'])
    t.links.new(sodio.outputs[0], mx.inputs[6])
    t.links.new(led.outputs[0], mx.inputs[7])
    t.links.new(mx.outputs[2], b.inputs['Emission Color'])
    print('luz pintada: nova', flush=True)


def cidade_fora():
    """(2026-12-03) A cidade do Blender sai da cena aberta (não só do render): casas, árvores, carros, postes, o
    ginásio e as luzes deles. Escondidas, as ~108 mil cópias ainda eram montadas ao abrir o arquivo, e o PC ficava sem
    memória (o Claude Code parou o render duas vezes). Fica só o chão ('C Chao'), que ilumina os prédios por baixo.
    Só nesta execução: o filme.blend em disco não muda."""
    cid = bpy.data.collections.get('Cidade')
    tirados = 0
    for o in [x for x in (list(cid.all_objects) if cid else []) if x is not None]:
        if o.name == 'C Chao' or o.type not in ('MESH', 'LIGHT'):
            continue
        bpy.data.objects.remove(o, do_unlink=True)
        tirados += 1
    print(f'cidade fora da cena: {tirados} objetos', flush=True)


def placas():
    """(2026-12-02, noite; Guilherme: "a cidade é pra voltar como era antes em sentido de elementos e distruibuição
    das coisas", referência referencias/cidade-2026-11-25/8-subindo-t29.5.png) a cidade do filme passa a ser a do
    site, desenhada pelo próprio site da câmera de cada quadro (scripts/filme/placas.mjs, as "placas"). Aqui o Blender
    faz só o quarto, o prédio e os vizinhos, com fundo transparente (também através do vidro); a cidade dele continua
    na cena, invisível para a câmera, iluminando os prédios por baixo como antes. scripts/abertura/filme-video.mjs
    põe este quadro por cima da placa."""
    cena = bpy.context.scene
    cena.render.film_transparent = True
    cena.cycles.film_transparent_glass = True
    cena.cycles.film_transparent_roughness = 0.12
    cena.render.image_settings.color_mode = 'RGBA'
    # (2026-12-03) texturas no máximo em 2K: daqui em diante só a fachada e os prédios de fora, em 1080p (4K não
    # aparece) e o render cabe na memória do PC
    cena.render.use_simplify = True
    cena.cycles.texture_limit_render = '2048'
    # a cidade do Blender não aparece mais na imagem: sai da cena (cidade_fora); o chão fica, invisível para a câmera
    if '--placas-cidade' not in argv:
        cidade_fora()
    chao = bpy.data.objects.get('C Chao')
    if chao:
        chao.visible_camera = False
    g = cena.compositing_node_group
    if g is None:
        return
    nd = g.nodes
    rl = next(n for n in nd if n.bl_idname == 'CompositorNodeRLayers')
    mix = next(n for n in nd if n.bl_idname == 'ShaderNodeMix')
    gl = next(n for n in nd if n.bl_idname == 'CompositorNodeGlare')
    sai = next(n for n in nd if n.bl_idname == 'NodeGroupOutput')
    # a névoa só onde há prédio: no fundo transparente ela tingiria a borda recortada
    fl = next(l for l in g.links if l.to_node == mix and l.to_socket.name == 'Factor')
    mul = nd.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    g.links.new(fl.from_socket, mul.inputs[0])
    g.links.new(rl.outputs['Alpha'], mul.inputs[1])
    g.links.new(mul.outputs[0], fl.to_socket)
    # a transparência do render atravessa a composição até o arquivo
    sa = nd.new('CompositorNodeSetAlpha')
    try:
        sa.mode = 'REPLACE_ALPHA'
    except Exception:
        for i in sa.inputs:
            if i.name.lower().startswith('type') or i.name.lower().startswith('mode'):
                try:
                    i.default_value = 'Replace Alpha'
                except Exception as e:
                    print('setalpha', e)
    g.links.new(gl.outputs['Image'], sa.inputs['Image'])
    g.links.new(rl.outputs['Alpha'], sa.inputs['Alpha'])
    g.links.new(sa.outputs['Image'], sai.inputs[0])
    # a mesma luz que a cidade do site usa (src/sites/objetos.ts, LUZ_AQUI: ambiente azul e lua fria): sem ela os
    # prédios ficavam quase pretos contra a cidade da placa
    lua_forca = float(arg('--lua', '0.45'))
    amb = float(arg('--ambiente', '6'))
    if lua_forca > 0:
        dl = bpy.data.lights.new('Lua', 'SUN')
        dl.energy = lua_forca
        dl.color = (0.62, 0.74, 1.0)
        dl.angle = math.radians(1.2)
        lua = bpy.data.objects.new('Lua', dl)
        cena.collection.objects.link(lua)
        # alta, vinda do sudeste: ilumina as fachadas de frente para a câmera (que sobe olhando para o norte)
        lua.rotation_euler = (math.radians(42), 0.0, math.radians(35))
    w = cena.world
    if w and w.node_tree:
        for n in w.node_tree.nodes:
            if n.type == 'BACKGROUND':
                n.inputs['Strength'].default_value *= amb
    print(f'placas: lua {lua_forca}, ambiente x{amb}', flush=True)
    print('placas: cidade invisível para a câmera, fundo transparente', flush=True)


def arvores_leves():
    """(2026-12-02) Troca o jacarandá do Poly Haven (3,86 milhões de faces, folhas recortadas por transparência) por
    uma árvore leve e opaca: tronco afinando e uma copa de 5 bolhas irregulares com textura de folhagem. Medido a
    640x360, 16 amostras: o quadro da cidade foi de 37-50 s para ~12 s e o do quarto de 50 s para ~8 s (as folhas
    transparentes eram atravessadas folha a folha por cada raio de sombra das ~1.900 luzes da rua). De noite, de longe
    e de cima, a árvore é uma massa escura acesa por baixo pelos postes: a copa opaca mostra isso igual."""
    import bmesh, random
    col = bpy.data.collections.get('C Modelo arvore')
    if not col:
        return
    for o in col.objects:
        if o.type != 'MESH' or len(o.data.polygons) < 100000:
            continue
        # o tamanho do original (no espaço do objeto)
        xs = [v[0] for v in o.bound_box]; ys = [v[1] for v in o.bound_box]; zs = [v[2] for v in o.bound_box]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        z0, z1 = min(zs), max(zs)
        raio = max(max(xs) - min(xs), max(ys) - min(ys)) / 2 * 0.85
        altura = z1 - z0
        rnd = random.Random(4)
        bm = bmesh.new()
        # tronco
        bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=altura * 0.035, radius2=altura * 0.018, depth=altura * 0.45,
                              matrix=Matrix.Translation((cx, cy, z0 + altura * 0.225)))
        n_tronco = len(bm.faces)
        # copa: bolhas sobrepostas, achatadas, com o contorno quebrado por ruído
        for k in range(5):
            r = raio * rnd.uniform(0.45, 0.62)
            ang = rnd.uniform(0, 6.28); dist = raio * (0.0 if k == 0 else rnd.uniform(0.3, 0.55))
            c = Vector((cx + dist * math.cos(ang), cy + dist * math.sin(ang), z0 + altura * rnd.uniform(0.62, 0.78)))
            res = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r, matrix=Matrix.Translation(c))
            for v in res['verts']:
                d = v.co - c
                ruido = noise.noise(v.co * (2.2 / max(r, 0.1))) * 0.22 + noise.noise(v.co * (6.0 / max(r, 0.1))) * 0.08
                v.co = c + Vector((d.x, d.y, d.z * 0.72)) * (1.0 + ruido)
        me = bpy.data.meshes.new('arvore leve')
        bm.to_mesh(me)
        bm.free()
        for i, p in enumerate(me.polygons):
            p.use_smooth = True
            p.material_index = 0 if i < n_tronco else 1
        casca = bpy.data.materials.new('Arvore casca')
        casca.use_nodes = True
        casca.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.05, 0.04, 0.03, 1)
        casca.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
        folha = bpy.data.materials.new('Arvore folhagem')
        folha.use_nodes = True
        t = folha.node_tree
        b = t.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value = 0.75
        b.inputs['Subsurface Weight'].default_value = 0.15
        tc = t.nodes.new('ShaderNodeTexCoord')
        vor = t.nodes.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 9.0
        t.links.new(tc.outputs['Object'], vor.inputs['Vector'])
        rampa = t.nodes.new('ShaderNodeValToRGB')
        rampa.color_ramp.elements[0].color = (0.012, 0.03, 0.012, 1)
        rampa.color_ramp.elements[1].color = (0.05, 0.10, 0.035, 1)
        t.links.new(vor.outputs['Distance'], rampa.inputs['Fac'])
        t.links.new(rampa.outputs['Color'], b.inputs['Base Color'])
        bump = t.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.6
        t.links.new(vor.outputs['Distance'], bump.inputs['Height'])
        t.links.new(bump.outputs['Normal'], b.inputs['Normal'])
        # um leve brilho quente de baixo (a luz da rua rebatida na copa): sem isso, de cima, cada árvore era um buraco preto
        b.inputs['Emission Color'].default_value = (0.42, 0.30, 0.16, 1)
        b.inputs['Emission Strength'].default_value = 0.035
        folha.cycles.emission_sampling = 'NONE'
        me.materials.append(casca)
        me.materials.append(folha)
        o.data = me
        print('arvore leve', o.name, len(me.polygons), 'faces', round(altura, 1), 'm', flush=True)


def ajustar(res=None, amostras=None):
    cena = bpy.context.scene
    # (2026-12-02) a cena (108 mil casas, 1.884 postes) fica montada entre um quadro e o próximo: sem isso, cada quadro
    # refazia a preparação inteira (minutos) antes de começar a renderizar
    cena.render.use_persistent_data = True
    if '--semruas' in argv:
        # dentro do quarto as ~1.900 luzes da rua não iluminam nada que se veja (o brilho da cidade entra pela luz da
        # janela), mas cada amostra gastava raios de sombra com elas
        bpy.data.collections['C Luzes'].hide_render = True
        # e as poças de luz dos postes passam a ser pintadas no chão também perto do prédio (antes só longe, além de
        # 560 m do centro: o nó que subtrai 560 da distância passa a subtrair um número negativo enorme)
        luz_pintada()
    if '--semarvores' in argv:
        for o in bpy.data.collections['C Modelo arvore'].objects:
            o.scale = (1e-4, 1e-4, 1e-4)
    elif '--rapido' in argv:
        arvores_leves()
    # (2026-12-02) a luz de enchimento da janela (o brilho da cidade) ficava 30 cm do lado de fora do vidro e acendia
    # os batentes por fora: de fora, a janela do quarto (e as dos andares de cima, que copiam essa luz) ganhava um halo
    # claro. Dentro do quarto, a 10 cm do vidro, ela ilumina o mesmo e não aparece lá fora.
    jl = bpy.data.objects.get('Luz da janela')
    if jl is not None and not jl.get('movida'):
        jl.location.y += 0.40
        jl['movida'] = True
    luzes_de_cima()
    # (2026-12-02, tarde; Guilherme: "a qualidade do quarto e da cidade ta bem estranha, parece que ta com um blur")
    # o filme é tocado pelo scroll e para em qualquer quadro: cada quadro tem que ser nítido sozinho. Sem borrão de
    # movimento (estava ligado, meio quadro de obturador: com a câmera andando, o quarto parado no scroll ficava
    # borrado) e com o filtro de pixel mais fechado (1,5 -> 1,15 px).
    cena = bpy.context.scene
    cena.render.use_motion_blur = False
    cena.cycles.filter_width = 1.15
    # (2026-12-02) a nuvem do fim do filme passou a ser desenhada pela página, por cima do vídeo, com o mesmo véu da
    # Terra (src/regua/glsl.ts, GLSL_VEU): o cartão preso na câmera cobria a tela em 4 quadros (o "corte" que o
    # Guilherme viu) e as camadas planas não casavam com o véu. O render termina com a cidade limpa lá embaixo.
    for o in bpy.data.objects:
        if o.name == 'N Cartao' or o.name.startswith('N Nuvem '):
            o.hide_render = True
    if '--placas' in argv:
        placas()
    elif '--leve' in argv:
        # (2026-12-03) o quarto por dentro, sem a janela à vista: a cidade do Blender não aparece na imagem e sai do
        # render (fica só o chão, que ilumina por baixo). Menos memória e mais rápido; o quadro sai igual (conferido
        # no quadro 65, comparado com o de cidade inteira)
        cidade_fora()
    if '--rapido' in argv:
        # (2026-12-02) o render final media ~6 min por quadro a 720p nesta CPU (i7-1255U): sem o guia de caminhos (o
        # treino dele custa caro), menos rebotes (a noite tem pouca luz rebatida que se veja), sem cáusticas, e a
        # amostragem para cedo onde a imagem já está limpa. O denoiser (OIDN) fecha o resto.
        c = cena.cycles
        c.use_guiding = False
        c.max_bounces = 4
        c.diffuse_bounces = 2
        c.glossy_bounces = 2
        c.transmission_bounces = 4
        c.transparent_max_bounces = 6
        c.volume_bounces = 0
        c.caustics_reflective = False
        c.caustics_refractive = False
        c.blur_glossy = 1.0
        c.sample_clamp_indirect = 10.0
        c.use_adaptive_sampling = True
        c.adaptive_threshold = 0.05
    if RASCUNHO:
        cena.render.resolution_x, cena.render.resolution_y = 640, 360
        cena.cycles.samples = 8
        cena.cycles.adaptive_threshold = 0.1
    if res:
        w, h = res.split('x')
        cena.render.resolution_x, cena.render.resolution_y = int(w), int(h)
    if amostras:
        cena.cycles.samples = int(amostras)


def faixa(trabalho, marcos_a, marcos_b, n_a):
    A = marcos_a['auto'][1]
    if trabalho == 'auto':
        return 'a', list(range(0, A + 1))
    if trabalho == 'a':
        return 'a', list(range(A + 1, marcos_a['j'] + 1))
    if trabalho == 'b':
        return 'b', list(range(A + 1, marcos_b['j'] + 1))
    if trabalho == 'comum':
        return 'a', list(range(marcos_a['j'] + 1, n_a))
    raise SystemExit(f'trabalho desconhecido: {trabalho}')


def renderizar(trabalho):
    _, ma = camera.poses('a')
    _, mb = camera.poses('b')
    n_a = len(camera.poses('a')[0])
    variante, quadros = faixa(trabalho, ma, mb, n_a)
    de, ate = arg('--de'), arg('--ate')
    if de is not None:
        quadros = [f for f in quadros if f >= int(de)]
    if ate is not None:
        quadros = [f for f in quadros if f <= int(ate)]
    ajustar(arg('--res'), arg('--amostras'))
    preparar(variante)
    pasta = QUADROS / trabalho / 'png'
    pasta.mkdir(parents=True, exist_ok=True)
    cena = bpy.context.scene
    base0 = ma['j'] + 1 if trabalho == 'comum' else 0
    t0 = time.time()
    feitos = 0
    for f in quadros:
        alvo = pasta / f'{f - base0:04d}.png'
        if quadro_inteiro(alvo):
            continue
        cena.frame_set(f)
        cena.render.filepath = str(alvo)
        t = time.time()
        bpy.ops.render.render(write_still=True)
        feitos += 1
        print(f'QUADRO {trabalho} {f} ({time.time() - t:.1f} s; média {(time.time() - t0) / feitos:.1f} s)', flush=True)
    print(f'FIM {trabalho}: {feitos} quadros em {time.time() - t0:.0f} s', flush=True)


def quadro_inteiro(png):
    """(2026-12-03) Um quadro só conta como feito se o PNG terminar no bloco IEND. O Blender parado no meio da gravação
    (o PC sem memória) deixava um arquivo cortado, que era pulado na volta e quebrava o vídeo (aconteceu no a 89)."""
    try:
        if png.stat().st_size < 64:
            return False
        with open(png, 'rb') as fh:
            fh.seek(-12, 2)
            return fh.read(12) == b'\x00\x00\x00\x00IEND\xaeB`\x82'
    except OSError:
        return False


def previa(espec):
    variante, lista = espec.split(':')
    ajustar(arg('--res', '960x540'), arg('--amostras', '24'))
    ps, marcos = preparar(variante)
    pasta = AQUI / 'previas'
    pasta.mkdir(exist_ok=True)
    cena = bpy.context.scene
    for f in [int(x) for x in lista.split(',')]:
        cena.frame_set(f)
        cena.render.filepath = str(pasta / f'{variante}_{f:04d}.png')
        t = time.time()
        bpy.ops.render.render(write_still=True)
        print(f'PREVIA {variante} {f} ({time.time() - t:.1f} s)', flush=True)


# ---------------------------------------------------------------- exportar (o contrato)
def three(v):
    return [round(v[0], 5), round(v[2], 5), round(-v[1], 5)]


def quat_three(pos, alvo):
    """A orientação da câmera em three.js (olha para -Z, cima +Y): construída direto nas coordenadas do three."""
    p = Vector(three(pos))
    a = Vector(three(alvo))
    f = (a - p).normalized()
    cima = Vector((0, 1, 0))
    dir_ = f.cross(cima)
    if dir_.length < 1e-6:
        dir_ = Vector((1, 0, 0))
    dir_.normalize()
    up = dir_.cross(f).normalized()
    m = Matrix((dir_, up, -f)).transposed()   # colunas: direita, cima, trás
    q = m.to_quaternion()
    return [round(q.x, 6), round(q.y, 6), round(q.z, 6), round(q.w, 6)]


def cor_media(png):
    import subprocess
    ff = next(pathlib.Path(r'C:\Users\gu3de\AppData\Local\Microsoft\WinGet\Packages').glob('Gyan.FFmpeg*/**/bin/ffmpeg.exe'), None)
    if ff is None or not png.exists():
        return None
    r = subprocess.run([str(ff), '-v', 'error', '-i', str(png), '-vf', 'scale=1:1:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True)
    return list(r.stdout[:3]) if len(r.stdout) >= 3 else None


def exportar():
    PUBLICO.mkdir(parents=True, exist_ok=True)
    for v in ('a', 'b'):
        ps, m = camera.poses(v)
        cam = []
        for pos, alvo, fov in ps:
            cam.append(three(pos) + quat_three(pos, alvo) + [round(fov, 4)])
        ultimo = QUADROS / 'comum' / 'png'
        ult = sorted(ultimo.glob('*.png'))[-1] if ultimo.exists() and list(ultimo.glob('*.png')) else None
        cor = cor_media(ult) if ult else None
        dado = {'fps': camera.FPS, 'quadros': len(ps), 'auto': m['auto'], 'parada': m['parada'], 'nuvem': m['nuvem'],
                'j': m['j'], 'cam': cam, 'corNuvem': cor or [92, 86, 90], 'ritmo': ritmo.ritmo(ps)}
        (PUBLICO / v).mkdir(exist_ok=True)
        (PUBLICO / v / 'camera.json').write_text(json.dumps(dado, separators=(',', ':')), encoding='utf8')
        print('camera.json', v, len(ps), m, 'corNuvem', dado['corNuvem'])
    # os cantos da imagem do monitor (o plano 'Tela'), na ordem esq-baixo, dir-baixo, dir-cima, esq-cima
    tela = bpy.data.objects['Tela']
    bpy.context.view_layer.update()
    pts = [tela.matrix_world @ vv.co for vv in tela.data.vertices]
    pts.sort(key=lambda p: (round(p.z, 3), p.x))
    baixo = sorted(pts[:2], key=lambda p: p.x)
    cima = sorted(pts[2:], key=lambda p: p.x)
    cantos = [three(baixo[0]), three(baixo[1]), three(cima[1]), three(cima[0])]
    (PUBLICO / 'tela.json').write_text(json.dumps({'cantos': cantos, 'ordem': 'esq-baixo, dir-baixo, dir-cima, esq-cima',
                                                   'largura': 0.597, 'altura': 0.336}), encoding='utf8')
    print('tela.json', cantos)
    # os oclusores: o que pode tapar a tela, perto do quarto (inclusive os apartamentos de cima), sem vidro nem luz
    raiz = bpy.data.objects['Predio do quarto']
    inv = raiz.matrix_world.inverted()
    bpy.ops.object.select_all(action='DESELECT')
    escolhidos = []
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.name.startswith('Tela') or 'Vidro' in o.name or 'Cortina acesa' in o.name:
            continue
        if not (o.parent is raiz or raiz in o.parent_recursive if hasattr(o, 'parent_recursive') else o.parent is not None):
            pass
        bb = [inv @ (o.matrix_world @ Vector(c)) for c in o.bound_box]
        cx = sum(p.x for p in bb) / 8
        cy = sum(p.y for p in bb) / 8
        cz = sum(p.z for p in bb) / 8
        # (2026-12-02) só o que é grande o bastante para tapar a tela (teclas, livros, canecas ficam de fora) e com a malha
        # simplificada: o arquivo vai para o site e só serve de profundidade (era 9,8 MB)
        diag = (Vector((max(p.x for p in bb), max(p.y for p in bb), max(p.z for p in bb))) - Vector((min(p.x for p in bb), min(p.y for p in bb), min(p.z for p in bb)))).length
        if -2.6 < cx < 2.6 and -1.2 < cy < 3.8 and -0.6 < cz < 3.3 and diag >= 0.12:   # (o andar do quarto e a laje de cima: mais alto, a laje já esconde a tela)
            o.select_set(True)
            escolhidos.append(o)
            n = len(o.data.polygons)
            if n > 300:
                d = o.modifiers.new('simplificar', 'DECIMATE')
                d.ratio = max(0.02, 300 / n)
    print('oclusores', len(escolhidos))
    bpy.ops.export_scene.gltf(
        filepath=str(PUBLICO / 'oclusores.glb'), export_format='GLB', use_selection=True, export_apply=True,
        export_yup=True, export_texcoords=False, export_normals=False, export_materials='NONE',
        export_cameras=False, export_lights=False, export_animations=False,
    )


if '--testar' in argv:
    # conferência sem render: aplica os ajustes e lista o que mudou
    ajustar()
    print('TESTE', [o.name for o in bpy.data.objects if '(andar +' in o.name], flush=True)
elif '--exportar' in argv:
    exportar()
elif arg('--previa'):
    previa(arg('--previa'))
elif arg('--trabalho'):
    renderizar(arg('--trabalho'))
