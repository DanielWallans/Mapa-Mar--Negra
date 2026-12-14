"""Castelo do Reino dos Objetos + o chefe, o Rei sem Construtor.
blender -b -P blender/castelo.py -- public/models/castelo.glb public/models/rei.glb"""
import bpy, bmesh, sys, os, math, random
sys.path.append(os.path.dirname(__file__))
from lib import *
from mathutils import Vector

OUT_CASTELO, OUT_REI = sys.argv[-2], sys.argv[-1]
random.seed(3)

def box(loc, size):
    bpy.ops.mesh.primitive_cube_add(location=loc); o = bpy.context.object
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2); bpy.ops.object.transform_apply(scale=True); return o

def cyl(loc, r, h, v=20, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=h, location=loc)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r2, depth=h, location=loc)
    return bpy.context.object

def ameias_reta(a, b, z, esp=.5, h=.4, t=.55):
    out = []; a, b = Vector(a), Vector(b); L = (b - a).length; n = int(L / esp)
    d = (b - a).normalized()
    for k in range(0, n, 2):
        p = a + d * (k + .5) * esp
        o = box((p.x, p.y, z + h / 2), (esp if abs(d.x) > .5 else t, esp if abs(d.y) > .5 else t, h)); out.append(o)
    return out

def ameias_circ(c, r, z, n=12, h=.35):
    out = []
    for k in range(n):
        a = k / n * math.tau
        o = box((c[0] + math.cos(a) * r, c[1] + math.sin(a) * r, z + h / 2), (.3, .3, h))
        o.rotation_euler.z = a; out.append(o)
    return out

# ============================ CASTELO ============================
reset()
pedra, telhado, janelas, madeira = [], [], [], []
S = 3.2
# muralhas
for a, b in (((-S, -S), (S, -S)), ((S, -S), (S, S)), ((S, S), (-S, S)), ((-S, S), (-S, -S))):
    c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    horiz = abs(a[1] - b[1]) < 1e-6
    pedra.append(box((c[0], c[1], 1.25), (2 * S if horiz else .6, .6 if horiz else 2 * S, 2.5)))
    pedra += ameias_reta((a[0], a[1]), (b[0], b[1]), 2.5)
# torres dos cantos
for x in (-S, S):
    for y in (-S, S):
        pedra.append(cyl((x, y, 2.2), .95, 4.4, 24))
        pedra.append(cyl((x, y, 4.55), 1.12, .5, 24))
        pedra += ameias_circ((x, y), 1.05, 4.8, 12)
        telhado.append(cyl((x, y, 6.2), 1.18, 2.6, 24, .02))
        for k in range(3):
            a = math.atan2(-y, -x) + (k - 1) * 1.2
            janelas.append((x + math.cos(a) * .96, y + math.sin(a) * .96, 2.9, a))
# torre de menagem
pedra.append(box((0, .8, 2.9), (3.0, 3.0, 5.8)))
pedra += ameias_reta((-1.5, -.7), (1.5, -.7), 5.8, .45, .35, .4)
telhado.append(cyl((0, .8, 7.3), 2.35, 3.0, 4, .02)); telhado[-1].rotation_euler.z = math.pi / 4
pedra.append(cyl((1.0, 1.6, 7.0), .55, 3.4, 16))
telhado.append(cyl((1.0, 1.6, 9.7), .7, 2.0, 16, .02))
for k, z in enumerate((2.0, 3.4, 4.8)):
    for x in (-.8, 0, .8):
        janelas.append((x, -.72, z, -math.pi / 2))
# portão com duas torrezinhas
for x in (-1.1, 1.1):
    pedra.append(cyl((x, -S - .1, 1.7), .6, 3.4, 16))
    pedra += ameias_circ((x, -S - .1), .62, 3.4, 8, .3)
    telhado.append(cyl((x, -S - .1, 4.25), .72, 1.6, 16, .02))
arco = box((0, -S - .32, 1.0), (1.3, .1, 2.0))
bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.65, depth=.1, location=(0, -S - .32, 2.0), rotation=(math.pi / 2, 0, 0))
arco = join([arco, bpy.context.object], "porta")
grade = []
for k in range(6):
    grade.append(box((-.5 + k * .2, -S - .4, 1.3), (.05, .05, 2.4)))
for z in (.5, 1.1, 1.7, 2.3):
    grade.append(box((0, -S - .4, z), (1.2, .05, .05)))
grade_o = join(grade, "grade")
# pátio
patio = box((0, 0, .02), (2 * S, 2 * S, .1))
# mastro e bandeira (a bandeira tremula no three.js)
madeira.append(cyl((1.0, 1.6, 11.0), .04, 1.6, 6))

castelo = join(pedra + [patio], "pedra")
telha = join(telhado, "telhado")
jan = []
for x, y, z, a in janelas:
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x + math.cos(a) * .03, y + math.sin(a) * .03, z))
    p = bpy.context.object; p.scale = (.22, .42, 1)
    p.rotation_euler = (math.pi / 2, 0, a + math.pi / 2); jan.append(p)
janela = join(jan, "janelas"); select_only(janela); bpy.ops.object.transform_apply(scale=True, rotation=True)
mastro = join(madeira, "mastro")

def coords_parede(nt, co):  # (x+y, z): tijolos certos nas duas direções de parede
    N = nt.nodes; L = nt.links.new
    sp = N.new("ShaderNodeSeparateXYZ"); L(co, sp.inputs[0])
    ad = N.new("ShaderNodeMath"); ad.operation = "ADD"; L(sp.outputs["X"], ad.inputs[0]); L(sp.outputs["Y"], ad.inputs[1])
    cb = N.new("ShaderNodeCombineXYZ"); L(ad.outputs[0], cb.inputs["X"]); L(sp.outputs["Z"], cb.inputs["Y"])
    return cb.outputs[0]

def pedraC(nt, co):
    N = nt.nodes; L = nt.links.new
    v = coords_parede(nt, co)
    br = N.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 3.2
    br.inputs["Mortar Size"].default_value = .025; br.inputs["Brick Width"].default_value = .7; br.inputs["Row Height"].default_value = .3
    br.inputs["Color1"].default_value = (.5, .47, .52, 1); br.inputs["Color2"].default_value = (.36, .33, .4, 1)
    br.inputs["Mortar"].default_value = (.12, .11, .12, 1)
    L(v, br.inputs["Vector"])
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 2; nz.inputs["Detail"].default_value = 8; L(co, nz.inputs["Vector"])
    mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs["Factor"].default_value = .55
    L(br.outputs["Color"], mix.inputs[6]); L(nz.outputs["Color"], mix.inputs[7])
    # musgo na base
    sp = N.new("ShaderNodeSeparateXYZ"); L(co, sp.inputs[0])
    mg = N.new("ShaderNodeMapRange"); mg.inputs[1].default_value = 1.2; mg.inputs[2].default_value = 0; L(sp.outputs["Z"], mg.inputs[0])
    mn = N.new("ShaderNodeMath"); mn.operation = "MULTIPLY"; L(mg.outputs[0], mn.inputs[0]); L(nz.outputs["Fac"], mn.inputs[1])
    m2 = N.new("ShaderNodeMix"); m2.data_type = "RGBA"; L(mn.outputs[0], m2.inputs["Factor"]); L(mix.outputs[2], m2.inputs[6]); m2.inputs[7].default_value = (.12, .2, .07, 1)
    inv = N.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; L(br.outputs["Fac"], inv.inputs[1])
    return m2.outputs[2], inv.outputs[0]

def telhaC(nt, co):
    N = nt.nodes; L = nt.links.new
    v = coords_parede(nt, co)
    br = N.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 6
    br.inputs["Mortar Size"].default_value = .03; br.inputs["Brick Width"].default_value = .4; br.inputs["Row Height"].default_value = .25
    br.inputs["Color1"].default_value = (.22, .12, .3, 1); br.inputs["Color2"].default_value = (.15, .08, .22, 1)
    br.inputs["Mortar"].default_value = (.04, .02, .05, 1); L(v, br.inputs["Vector"])
    inv = N.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; L(br.outputs["Fac"], inv.inputs[1])
    return br.outputs["Color"], inv.outputs[0]

bake_material([castelo], "pedra", pedraC, size=2048, rough=.9)
bake_material([telha], "telha", telhaC, size=1024, rough=.55)
set_mat(janela, flat_material("janela", (1, .6, .25), .5, emit=((1, .5, .15), 2.2)))
set_mat(arco, flat_material("porta", (.05, .03, .02), .9, emit=((1, .45, .15), .6)))
set_mat(grade_o, flat_material("grade", (.08, .08, .09), .4, .9))
set_mat(mastro, flat_material("mastro", (.25, .15, .08), .8))
export(OUT_CASTELO)

# ============================ O REI SEM CONSTRUTOR ============================
reset()
# manto real: cone aberto com barra rasgada
bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=1.35, radius2=.55, depth=2.8, end_fill_type="NOTHING", location=(0, 0, 1.6))
manto = bpy.context.object
select_only(manto); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.subdivide(number_cuts=6); bpy.ops.object.mode_set(mode="OBJECT")
for v in manto.data.vertices:
    a = math.atan2(v.co.y, v.co.x)
    if v.co.z < -1.0:
        v.co.z -= (math.sin(a * 9) * .5 + .5) ** 3 * .6
    v.co.x *= 1 + math.sin(a * 6 + v.co.z * 2) * .05; v.co.y *= 1 + math.cos(a * 6 + v.co.z * 2) * .05
manto.modifiers.new("sol", "SOLIDIFY").thickness = .05
manto.modifiers.new("sub", "SUBSURF").levels = 1
apply_mods(manto)
# capa
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, .75, 2.0))
capa = bpy.context.object; capa.scale = (2.0, 1, 3.4); capa.rotation_euler.x = math.pi / 2 + .12
bpy.ops.object.transform_apply(scale=True, rotation=True)
select_only(capa); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.subdivide(number_cuts=14); bpy.ops.object.mode_set(mode="OBJECT")
for v in capa.data.vertices:
    v.co.y += math.sin(v.co.x * 2.4) * .15 + (3.4 - v.co.z) * .05
    if v.co.z < .5: v.co.z -= (math.sin(v.co.x * 9) * .5 + .5) * .3
capa.modifiers.new("sol", "SOLIDIFY").thickness = .04
apply_mods(capa)
# armadura: peitoral, ombreiras, gola
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1, location=(0, 0, 3.15))
peito = bpy.context.object; peito.scale = (.66, .45, .72)
bpy.ops.object.transform_apply(scale=True)
omb = []
for s in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=.42, location=(s * .72, 0, 3.55))
    o = bpy.context.object; o.scale = (1.1, 1, .75); omb.append(o)
bpy.ops.mesh.primitive_torus_add(major_radius=.4, minor_radius=.1, location=(0, 0, 3.85))
gola = bpy.context.object
armadura = join([peito, gola] + omb, "armadura"); select_only(armadura); bpy.ops.object.transform_apply(scale=True)
# o vazio: sem cabeça, só uma chama violeta onde deveria haver alguém
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=.3, location=(0, 0, 4.05))
vazio = bpy.context.object; vazio.name = "vazio"
# coroa flutuante
bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=.46, depth=.28, end_fill_type="NOTHING", location=(0, 0, 4.75))
aro = bpy.context.object; aro.modifiers.new("sol", "SOLIDIFY").thickness = .06; apply_mods(aro)
pontas, gemas = [], []
for k in range(8):
    a = k / 8 * math.tau
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=.09, depth=.32 if k % 2 else .48, location=(math.cos(a) * .46, math.sin(a) * .46, 5.05 + (0 if k % 2 else .08)))
    pontas.append(bpy.context.object)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.06, location=(math.cos(a) * .5, math.sin(a) * .5, 4.75))
    gemas.append(bpy.context.object)
coroa = join([aro] + pontas, "coroa")
gema = join(gemas, "gemas")
# manoplas e cetro
maos = {}
for s, n in ((-1, "maoL"), (1, "maoR")):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=.26, location=(s * 1.35, -.35, 2.75))
    f = bpy.context.object; f.scale = (1, 1.2, .9)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=.24, depth=.6, location=(s * 1.3, -.2, 3.15)); pun = bpy.context.object
    parts = [f, pun]
    if s == 1:
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=.05, depth=3.2, location=(1.35, -.4, 2.9)); parts.append(bpy.context.object)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=.2, location=(1.35, -.4, 4.55)); parts.append(bpy.context.object)
    m = join(parts, n); select_only(m); bpy.ops.object.transform_apply(scale=True); maos[n] = m

for o in [armadura, maos["maoL"], maos["maoR"], coroa]:
    select_only(o); bpy.ops.object.shade_smooth()

def veludo(nt, co):
    N = nt.nodes; L = nt.links.new
    sp = N.new("ShaderNodeSeparateXYZ"); L(co, sp.inputs[0])
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 6; nz.inputs["Detail"].default_value = 10; L(co, nz.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
    cr.elements[0].color = (.07, .01, .12, 1); cr.elements[1].color = (.24, .04, .36, 1); L(nz.outputs["Fac"], ramp.inputs[0])
    # faixas douradas (barra e bordado)
    band = N.new("ShaderNodeMath"); band.operation = "SINE"; mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 9
    L(sp.outputs["Z"], mul.inputs[0]); L(mul.outputs[0], band.inputs[0])
    st = N.new("ShaderNodeMapRange"); st.inputs[1].default_value = .93; st.inputs[2].default_value = .97; L(band.outputs[0], st.inputs[0])
    low = N.new("ShaderNodeMapRange"); low.inputs[1].default_value = -1.05; low.inputs[2].default_value = -1.15; L(sp.outputs["Z"], low.inputs[0])
    mx = N.new("ShaderNodeMath"); mx.operation = "MAXIMUM"; L(st.outputs[0], mx.inputs[0]); L(low.outputs[0], mx.inputs[1])
    mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"; L(mx.outputs[0], mix.inputs["Factor"]); L(ramp.outputs[0], mix.inputs[6]); mix.inputs[7].default_value = (.7, .48, .12, 1)
    return mix.outputs[2], mx.outputs[0]

def metal(nt, co):
    N = nt.nodes; L = nt.links.new
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 30; nz.inputs["Detail"].default_value = 4; L(co, nz.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
    cr.elements[0].color = (.38, .35, .32, 1); cr.elements[1].color = (.72, .68, .6, 1); L(nz.outputs["Fac"], ramp.inputs[0])
    hh = N.new("ShaderNodeMath"); hh.operation = "MULTIPLY"; hh.inputs[1].default_value = .15; L(nz.outputs["Fac"], hh.inputs[0])
    return ramp.outputs[0], hh.outputs[0]

bake_material([manto, capa], "veludo", veludo, size=1024, rough=.8)
bake_material([armadura, maos["maoL"], maos["maoR"]], "metal", metal, size=512, rough=.3, metal=.9)
set_mat(coroa, flat_material("ouro", (1, .72, .25), .25, 1))
set_mat(gema, flat_material("gema", (.9, .05, .1), .1, emit=((1, .05, .1), 1.2)))
set_mat(vazio, flat_material("vazio", (.35, .1, .8), .2, emit=((.45, .1, 1), 2.2)))
corpo = join([manto, capa, armadura], "corpo")
export(OUT_REI)
