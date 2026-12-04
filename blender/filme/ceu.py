"""O céu, a névoa de distância e as nuvens do filme (2026-12-02).

- O céu de noite de cidade: quase preto em cima, um brilho morno de poluição luminosa no horizonte.
- A névoa (passe de distância, 'mist'): o que está longe vai para o azul-acinzentado da noite (composição).
- As nuvens: três camadas finas a 1,75-2,25 km (ruído recortado, acesas por baixo pela cidade) e um cartão de nuvem
  preso na frente da câmera, que a cobre aos poucos quando ela entra na camada: o fim do filme é branco de nuvem
  (a Terra, src/regua, sai dali com o véu dela).
"""
import bpy

import base

COR_NUVEM = (0.150, 0.138, 0.142)   # linear: nuvem de noite acesa por baixo pela cidade


def mundo(cena):
    w = cena.world or bpy.data.worlds.new('Noite')
    cena.world = w
    w.use_nodes = True
    t = w.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    tc = base.no(t, 'ShaderNodeTexCoord', -900, 0)
    sep = base.no(t, 'ShaderNodeSeparateXYZ', -700, 0)
    t.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
    rp = base.no(t, 'ShaderNodeValToRGB', -450, 0)
    els = rp.color_ramp.elements
    els[0].position = 0.42
    els[0].color = (0.018, 0.016, 0.016, 1)       # embaixo do horizonte (a névoa da cidade)
    els[1].position = 0.62
    els[1].color = (0.0022, 0.0030, 0.0075, 1)    # alto: quase preto azulado
    e = els.new(0.505)
    e.color = (0.040, 0.033, 0.030, 1)            # o horizonte: o brilho morno da cidade
    mp = base.no(t, 'ShaderNodeMapRange', -600, 0)
    mp.inputs['From Min'].default_value = -1.0
    mp.inputs['From Max'].default_value = 1.0
    t.links.new(sep.outputs['Z'], mp.inputs['Value'])
    t.links.new(mp.outputs['Result'], rp.inputs['Fac'])
    bg = base.no(t, 'ShaderNodeBackground', -150, 0)
    bg.inputs['Strength'].default_value = 1.0
    t.links.new(rp.outputs['Color'], bg.inputs['Color'])
    out = base.no(t, 'ShaderNodeOutputWorld', 100, 0)
    t.links.new(bg.outputs['Background'], out.inputs['Surface'])
    w.mist_settings.start = 180.0
    w.mist_settings.depth = 4200.0
    w.mist_settings.falloff = 'QUADRATIC'
    cena.view_layers[0].use_pass_mist = True


def composicao(cena):
    """A névoa (mist) com a cor da noite e um brilho leve nas luzes fortes (Blender 5: a composição é um grupo de nós
    da cena, com os nós de conta e mistura do shader)."""
    g = bpy.data.node_groups.new('Composicao filme', 'CompositorNodeTree')
    cena.compositing_node_group = g
    t = g
    t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    rl = base.no(t, 'CompositorNodeRLayers', -900, 0)
    rl.scene = cena
    cor = base.no(t, 'CompositorNodeRGB', -900, -300)
    cor.outputs[0].default_value = (0.030, 0.032, 0.042, 1)
    fator = base.no(t, 'ShaderNodeMath', -650, -150)
    fator.operation = 'MULTIPLY'
    fator.inputs[1].default_value = 0.8
    t.links.new(rl.outputs['Mist'], fator.inputs[0])
    mix = base.no(t, 'ShaderNodeMix', -400, 0)
    mix.data_type = 'RGBA'
    t.links.new(fator.outputs[0], mix.inputs['Factor'])
    t.links.new(rl.outputs['Image'], mix.inputs[6])
    t.links.new(cor.outputs[0], mix.inputs[7])
    gl = base.no(t, 'CompositorNodeGlare', -150, 0)
    for nome, v in (('Type', 'Bloom'), ('Threshold', 1.2), ('Strength', 0.25), ('Size', 0.6), ('Quality', 'High')):
        try:
            gl.inputs[nome].default_value = v
        except Exception as e:
            print('glare', nome, e)
    t.links.new(mix.outputs[2], gl.inputs['Image'])
    sai = base.no(t, 'NodeGroupOutput', 150, 0)
    t.links.new(gl.outputs['Image'], sai.inputs[0])


def nuvens(colecao_destino):
    m = bpy.data.materials.new('N Nuvem camada')
    m.use_nodes = True
    t = m.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    geo = base.no(t, 'ShaderNodeNewGeometry', -900, 0)
    ns = base.no(t, 'ShaderNodeTexNoise', -700, 0)
    ns.inputs['Scale'].default_value = 0.0009
    ns.inputs['Detail'].default_value = 8
    ns.inputs['Roughness'].default_value = 0.62
    t.links.new(geo.outputs['Position'], ns.inputs['Vector'])
    rp = base.no(t, 'ShaderNodeMapRange', -500, 0)
    rp.inputs['From Min'].default_value = 0.47
    rp.inputs['From Max'].default_value = 0.70
    t.links.new(ns.outputs['Fac'], rp.inputs['Value'])
    em = base.no(t, 'ShaderNodeEmission', -300, 100)
    em.inputs['Color'].default_value = (*COR_NUVEM, 1)
    em.inputs['Strength'].default_value = 1.0
    tr = base.no(t, 'ShaderNodeBsdfTransparent', -300, -100)
    mx = base.no(t, 'ShaderNodeMixShader', -100, 0)
    t.links.new(rp.outputs['Result'], mx.inputs[0])
    t.links.new(tr.outputs[0], mx.inputs[1])
    t.links.new(em.outputs[0], mx.inputs[2])
    out = base.no(t, 'ShaderNodeOutputMaterial', 100, 0)
    t.links.new(mx.outputs[0], out.inputs['Surface'])
    m.cycles.emission_sampling = 'NONE'
    for z in (1750.0, 1980.0, 2240.0):
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 800, z))
        o = bpy.context.object
        o.name = f'N Nuvem {int(z)}'
        o.scale = (30000, 30000, 1)
        o.rotation_euler = (0, 0, z * 0.001)
        for c in list(o.users_collection):
            c.objects.unlink(o)
        colecao_destino.objects.link(o)
        o.data.materials.append(m)
        o.visible_shadow = False
        o.visible_diffuse = False


def cartao(camera, colecao_destino):
    """O cartão de nuvem na frente da câmera: o valor 'Nuvem' (0..1) do material diz quanto ele cobre."""
    m = bpy.data.materials.new('N Cartao')
    m.use_nodes = True
    t = m.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    tc = base.no(t, 'ShaderNodeTexCoord', -900, 0)
    ns = base.no(t, 'ShaderNodeTexNoise', -700, 0)
    ns.inputs['Scale'].default_value = 3.0
    ns.inputs['Detail'].default_value = 6
    t.links.new(tc.outputs['Object'], ns.inputs['Vector'])
    val = base.no(t, 'ShaderNodeValue', -900, -300)
    val.name = 'Nuvem'
    val.label = 'Nuvem'
    val.outputs[0].default_value = 0.0
    # cobertura: o valor, com o ruído deixando a borda irregular (nuvem que chega em fiapos)
    soma = base.no(t, 'ShaderNodeMath', -500, -150)
    soma.operation = 'ADD'
    t.links.new(val.outputs[0], soma.inputs[0])
    sub = base.no(t, 'ShaderNodeMath', -650, -250)
    sub.operation = 'MULTIPLY_ADD'
    sub.inputs[1].default_value = 0.6
    sub.inputs[2].default_value = -0.3
    t.links.new(ns.outputs['Fac'], sub.inputs[0])
    mul = base.no(t, 'ShaderNodeMath', -500, -300)
    mul.operation = 'MULTIPLY'
    t.links.new(sub.outputs[0], mul.inputs[0])
    um_menos = base.no(t, 'ShaderNodeMath', -700, -400)
    um_menos.operation = 'PINGPONG'
    um_menos.inputs[1].default_value = 0.5
    t.links.new(val.outputs[0], um_menos.inputs[0])
    t.links.new(um_menos.outputs[0], mul.inputs[1])
    t.links.new(mul.outputs[0], soma.inputs[1])
    cl = base.no(t, 'ShaderNodeClamp', -350, -150)
    t.links.new(soma.outputs[0], cl.inputs['Value'])
    em = base.no(t, 'ShaderNodeEmission', -300, 100)
    em.inputs['Color'].default_value = (*COR_NUVEM, 1)
    # o miolo da nuvem um pouco mais claro que a borda
    br = base.no(t, 'ShaderNodeMath', -500, 200)
    br.operation = 'MULTIPLY_ADD'
    br.inputs[1].default_value = 0.35
    br.inputs[2].default_value = 0.85
    t.links.new(ns.outputs['Fac'], br.inputs[0])
    t.links.new(br.outputs[0], em.inputs['Strength'])
    tr = base.no(t, 'ShaderNodeBsdfTransparent', -300, -50)
    mx = base.no(t, 'ShaderNodeMixShader', -100, 0)
    t.links.new(cl.outputs[0], mx.inputs[0])
    t.links.new(tr.outputs[0], mx.inputs[1])
    t.links.new(em.outputs[0], mx.inputs[2])
    out = base.no(t, 'ShaderNodeOutputMaterial', 100, 0)
    t.links.new(mx.outputs[0], out.inputs['Surface'])
    bpy.ops.mesh.primitive_plane_add(size=1)
    o = bpy.context.object
    o.name = 'N Cartao'
    for c in list(o.users_collection):
        c.objects.unlink(o)
    colecao_destino.objects.link(o)
    o.data.materials.append(m)
    o.parent = camera
    o.location = (0, 0, -0.06)
    o.scale = (0.2, 0.12, 1)
    o.visible_shadow = False
    o.visible_diffuse = False
    o.visible_glossy = False
    o.visible_transmission = False
    m.cycles.emission_sampling = 'NONE'
    return val
