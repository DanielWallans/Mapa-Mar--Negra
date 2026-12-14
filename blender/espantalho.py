"""Espantalho do Índice Zero. blender -b -P blender/espantalho.py -- public/models/espantalho.glb
Costurado com velas de navios afundados, foice de âncora e coração de alga."""
import bpy, bmesh, sys, os, math, random
sys.path.append(os.path.dirname(__file__))
from lib import *
from mathutils import Vector, Quaternion, Euler

OUT = sys.argv[-1]
reset()
random.seed(7)

# ---------- madeira: estaca e travessa ----------
bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=.16, depth=7.2, location=(0, 0, 2.6))
estaca = bpy.context.object
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=.11, depth=4.8, location=(0, 0, 4.55), rotation=(0, math.pi / 2, 0))
travessa = bpy.context.object
madeira = join([estaca, travessa], "madeira")
displace(madeira, .03, .2, "CLOUDS")

# ---------- casaco de velas: cone aberto, barra rasgada ----------
bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=1.55, radius2=.72, depth=3.0, end_fill_type="NOTHING", location=(0, 0, 3.4))
casaco = bpy.context.object
select_only(casaco)
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.subdivide(number_cuts=6); bpy.ops.object.mode_set(mode="OBJECT")
for v in casaco.data.vertices:
    a = math.atan2(v.co.y, v.co.x)
    if v.co.z < -1.2:  # barra em tiras
        v.co.z -= (math.sin(a * 11) * .5 + .5) ** 2 * .7 + random.random() * .1
        v.co.x *= 1 + math.sin(a * 7) * .06; v.co.y *= 1 + math.cos(a * 5) * .06
    v.co.x += math.sin(v.co.z * 4 + a * 3) * .04
sol = casaco.modifiers.new("sol", "SOLIDIFY"); sol.thickness = .05
sub = casaco.modifiers.new("sub", "SUBSURF"); sub.levels = 1
apply_mods(casaco)

# mangas
mangas = []
for s in (-1, 1):
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=.5, radius2=.36, depth=1.9, end_fill_type="NOTHING",
                                    location=(s * 1.45, 0, 4.5), rotation=(0, s * math.pi / 2, 0))
    m = bpy.context.object
    s_ = m.modifiers.new("sol", "SOLIDIFY"); s_.thickness = .04
    apply_mods(m); mangas.append(m)
roupa = join([casaco] + mangas, "roupa")

# ---------- cabeça de saco ----------
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=.85, location=(0, 0, 5.55))
cabeca = bpy.context.object
cabeca.scale = (.95, .9, 1.05)
bpy.ops.object.transform_apply(scale=True)
for v in cabeca.data.vertices:  # amarrado no pescoço
    if v.co.z < -.55:
        k = (-.55 - v.co.z) / .4; v.co.x *= 1 - k * .55; v.co.y *= 1 - k * .55
displace(cabeca, .05, .25, "CLOUDS")

# chapéu de palha com ponta torta
bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=1.6, depth=.06, location=(0, 0, 6.15))
aba = bpy.context.object
for v in aba.data.vertices:
    r = math.hypot(v.co.x, v.co.y); v.co.z -= (r / 1.6) ** 2 * .22 + math.sin(math.atan2(v.co.y, v.co.x) * 3) * .05 * r
bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=.95, radius2=.05, depth=1.5, location=(0, 0, 6.85))
copa = bpy.context.object
for v in copa.data.vertices:
    h = max(0, (v.co.z + .75) / 1.5); v.co.x += h ** 2.5 * .55; v.co.z -= h ** 3 * .15
chapeu = join([aba, copa], "chapeu")
sb = chapeu.modifiers.new("sub", "SUBSURF"); sb.levels = 1; apply_mods(chapeu)

# palha saindo das mangas, do pescoço e da barra
palhas = []
def palha(p, d, n, L=.7):
    for _ in range(n):
        dd = (Vector(d) + Vector((random.uniform(-.4, .4), random.uniform(-.4, .4), random.uniform(-.4, .4)))).normalized()
        l = L * random.uniform(.6, 1.2)
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.03, radius2=.005, depth=l, location=Vector(p) + dd * l / 2)
        c = bpy.context.object; c.rotation_mode = "QUATERNION"; c.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(dd)
        palhas.append(c)
for s in (-1, 1): palha((s * 2.35, 0, 4.5), (s, 0, -.2), 22)
palha((0, 0, 4.85), (0, -.3, -.2), 14, .45)
for k in range(10):
    a = k / 10 * math.tau; palha((math.cos(a) * 1.45, math.sin(a) * 1.45, 1.6), (math.cos(a) * .3, math.sin(a) * .3, -1), 3, .6)
palha_o = join(palhas, "palha")
select_only(palha_o); bpy.ops.object.transform_apply(rotation=True)

# ---------- foice de âncora ----------
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=.07, depth=6.2, location=(2.45, .3, 3.3))
cabo = bpy.context.object
bpy.ops.mesh.primitive_torus_add(major_radius=.28, minor_radius=.06, location=(2.45, .3, 6.55), rotation=(math.pi / 2, 0, 0))
anel = bpy.context.object
# lâmina curva (âncora): arco grosso com ponta
bm = bmesh.new()
pts = []
for k in range(25):
    t = k / 24; a = math.pi * (.05 + t * .85)
    r = 1.25; w = .26 * (1 - t) ** .6 + .02
    c = Vector((2.45 - math.cos(a) * r * 1.1, .3, 6.0 - math.sin(a) * r * .55 + .55))
    pts.append((c, w))
vs = []
for c, w in pts:
    vs.append((bm.verts.new(c + Vector((0, 0, w))), bm.verts.new(c - Vector((0, 0, w * .3)))))
for (a1, b1), (a2, b2) in zip(vs, vs[1:]):
    bm.faces.new((a1, b1, b2, a2))
me = bpy.data.meshes.new("lamina"); bm.to_mesh(me); bm.free()
lamina = link(bpy.data.objects.new("lamina", me))
s_ = lamina.modifiers.new("sol", "SOLIDIFY"); s_.thickness = .08; s_.offset = 0
apply_mods(lamina)
ferro = join([anel, lamina], "ferro")

# ---------- coração de alga e olhos ----------
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=.3, location=(.25, -.95, 4.1))
coracao = bpy.context.object
displace(coracao, .12, .15, "CLOUDS")
olhos = []
for s in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=.11, location=(s * .3, -.78, 5.7))
    olhos.append(bpy.context.object)
olho = join(olhos, "olhos")

# ---------- texturas ----------
def lona(nt, co):  # remendos de velas velhas com costura
    N = nt.nodes; L = nt.links.new
    mp = N.new("ShaderNodeMapping"); L(co, mp.inputs[0])
    vo = N.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = .9; vo.feature = "F1"; L(mp.outputs[0], vo.inputs["Vector"])
    ed = N.new("ShaderNodeTexVoronoi"); ed.inputs["Scale"].default_value = .9; ed.feature = "DISTANCE_TO_EDGE"; L(mp.outputs[0], ed.inputs["Vector"])
    seam = N.new("ShaderNodeMapRange"); seam.inputs[1].default_value = .0; seam.inputs[2].default_value = .03; L(ed.outputs["Distance"], seam.inputs[0])
    ramp = N.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
    cr.elements[0].color = (.22, .18, .12, 1); cr.elements[1].color = (.6, .52, .38, 1)
    e = cr.elements.new(.5); e.color = (.45, .2, .12, 1)
    L(vo.outputs["Color"], ramp.inputs[0])
    weave = N.new("ShaderNodeTexWave"); weave.inputs["Scale"].default_value = 60; L(mp.outputs[0], weave.inputs["Vector"])
    dirt = N.new("ShaderNodeTexNoise"); dirt.inputs["Scale"].default_value = 3; dirt.inputs["Detail"].default_value = 8; L(mp.outputs[0], dirt.inputs["Vector"])
    m1 = N.new("ShaderNodeMix"); m1.data_type = "RGBA"; m1.blend_type = "MULTIPLY"; m1.inputs["Factor"].default_value = .6
    L(ramp.outputs[0], m1.inputs[6]); L(dirt.outputs["Color"], m1.inputs[7])
    m2 = N.new("ShaderNodeMix"); m2.data_type = "RGBA"; L(seam.outputs[0], m2.inputs["Factor"])
    m2.inputs[6].default_value = (.08, .05, .03, 1); L(m1.outputs[2], m2.inputs[7])
    h = N.new("ShaderNodeMath"); h.operation = "MULTIPLY"; L(weave.outputs["Fac"], h.inputs[0]); L(seam.outputs[0], h.inputs[1])
    return m2.outputs[2], h.outputs[0]

def juta(nt, co):  # saco de juta trançado
    N = nt.nodes; L = nt.links.new
    w1 = N.new("ShaderNodeTexWave"); w1.inputs["Scale"].default_value = 45; L(co, w1.inputs["Vector"])
    w2 = N.new("ShaderNodeTexWave"); w2.wave_type = "BANDS"; w2.bands_direction = "Y"; w2.inputs["Scale"].default_value = 45; L(co, w2.inputs["Vector"])
    h = N.new("ShaderNodeMath"); h.operation = "MULTIPLY"; L(w1.outputs["Fac"], h.inputs[0]); L(w2.outputs["Fac"], h.inputs[1])
    ramp = N.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
    cr.elements[0].color = (.25, .17, .08, 1); cr.elements[1].color = (.62, .47, .27, 1)
    L(h.outputs[0], ramp.inputs[0])
    return ramp.outputs[0], h.outputs[0]

def lenho(nt, co):
    N = nt.nodes; L = nt.links.new
    mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (6, 6, .5); L(co, mp.inputs[0])
    wv = N.new("ShaderNodeTexWave"); wv.inputs["Scale"].default_value = 3; wv.inputs["Distortion"].default_value = 8; wv.inputs["Detail"].default_value = 6
    L(mp.outputs[0], wv.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
    cr.elements[0].color = (.09, .05, .03, 1); cr.elements[1].color = (.33, .21, .12, 1)
    L(wv.outputs["Fac"], ramp.inputs[0])
    return ramp.outputs[0], wv.outputs["Fac"]

def palhaC(nt, co):
    N = nt.nodes; L = nt.links.new
    wv = N.new("ShaderNodeTexWave"); wv.inputs["Scale"].default_value = 30; wv.inputs["Distortion"].default_value = 3; L(co, wv.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
    cr.elements[0].color = (.36, .25, .08, 1); cr.elements[1].color = (.8, .64, .3, 1)
    L(wv.outputs["Fac"], ramp.inputs[0])
    return ramp.outputs[0], wv.outputs["Fac"]

bake_material([roupa], "lona", lona, size=1024, rough=.95)
bake_material([cabeca], "juta", juta, size=1024, rough=1)
bake_material([madeira], "lenho", lenho, size=512, rough=.85)
bake_material([chapeu], "palha", palhaC, size=512, rough=.9)
set_mat(palha_o, flat_material("palha_fio", (.68, .52, .22), .9))
set_mat(ferro, flat_material("ferro", (.16, .16, .18), .35, .85))
set_mat(cabo, flat_material("cabo", (.2, .12, .06), .8))
set_mat(coracao, flat_material("alga", (.1, .45, .2), .4, emit=((.1, .9, .35), 1.1)))
set_mat(olho, flat_material("olho", (1, .45, .05), .2, emit=((1, .35, .02), 2.2)))

# costura da boca (pontos na frente do saco)
pontos = []
for k in range(7):
    x = -.33 + k * .11
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.018, depth=.2, location=(x, -.8, 5.3 + (.03 if k % 2 else -.02)))
    pontos.append(bpy.context.object)
bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.015, depth=.8, location=(0, -.8, 5.31), rotation=(0, math.pi / 2, 0))
pontos.append(bpy.context.object)
linha = join(pontos, "costura"); set_mat(linha, flat_material("linha", (.05, .03, .02), .9))

# ---------- esqueleto e animação ----------
B = [("base", (0, 0, -1), (0, 0, 3.2), None),
     ("tronco", (0, 0, 3.2), (0, 0, 4.9), "base"),
     ("cabeca", (0, 0, 4.9), (0, 0, 7.6), "tronco"),
     ("barra", (0, 0, 3.2), (0, 0, 1.4), "base"),
     ("bracoL", (0, 0, 4.55), (-2.4, 0, 4.55), "tronco"),
     ("bracoR", (0, 0, 4.55), (2.4, 0, 4.55), "tronco"),
     ("foice", (2.45, .3, .2), (2.45, .3, 6.6), "bracoR")]
meshes = [madeira, roupa, cabeca, chapeu, palha_o, ferro, cabo, coracao, olho, linha]
arm = rig("Espantalho", B, meshes, falloff=4)
# partes rígidas: peso total num osso só
def rigido(o, bone):
    for g in list(o.vertex_groups): o.vertex_groups.remove(g)
    g = o.vertex_groups.new(name=bone); g.add([v.index for v in o.data.vertices], 1, "REPLACE")
for o, b in ((cabeca, "cabeca"), (chapeu, "cabeca"), (olho, "cabeca"), (linha, "cabeca"), (ferro, "foice"), (cabo, "foice"), (coracao, "tronco")):
    rigido(o, b)
rigido(madeira, "base")

def pose(rots):
    out = {}
    for pb in arm.pose.bones:
        r = rots.get(pb.name)
        if not r: out[pb.name] = Quaternion(); continue
        qa = Euler([math.radians(a) for a in r], "XYZ").to_quaternion()
        bm_ = pb.bone.matrix_local.to_quaternion()
        out[pb.name] = bm_.inverted() @ qa @ bm_
    return out

def gravar(name, length, fn):
    arm.animation_data_create()
    act = bpy.data.actions.new(name); arm.animation_data.action = act
    for pb in arm.pose.bones: pb.rotation_mode = "QUATERNION"
    for f in range(0, length + 1, 3):
        q = pose(fn(f / length * math.tau))
        for pb in arm.pose.bones:
            pb.rotation_quaternion = q[pb.name]; pb.keyframe_insert("rotation_quaternion", frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act)
    arm.animation_data.action = None

S = math.sin
gravar("Vento", 150, lambda a: {
    "tronco": (2 * S(a), 0, 4 * S(a + .5)), "cabeca": (6 * S(a * 2 + 1), 8 * S(a), 10 * S(a + 1.2)),
    "barra": (10 * S(a * 3), 0, 8 * S(a * 2 + .4)),
    "bracoL": (6 * S(a * 2), 0, -4 * S(a * 2 + 1)), "bracoR": (5 * S(a * 2 + 2), 0, 3 * S(a * 2)),
    "foice": (3 * S(a), 0, 0)})
export(OUT)
