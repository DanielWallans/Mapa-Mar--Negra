"""Dragão NullPointer. Rodar:
blender -b -P blender/dragao.py -- public/models/dragao.glb
Coordenadas do Blender: Z para cima, frente = -Y (vira +Z no glTF)."""
import bpy, sys, os, math
sys.path.append(os.path.dirname(__file__))
from lib import *
from mathutils import Vector, Quaternion, Euler

OUT = sys.argv[-1]
reset()

# ---------------- corpo: esqueleto de vértices -> Skin ----------------
V, E, R = [], [], []
def add(p, r, link_to=None):
    V.append(p); R.append(r if isinstance(r, tuple) else (r, r))
    i = len(V) - 1
    if link_to is not None: E.append((link_to, i))
    return i

# cauda (ponta) -> quadril -> peito -> pescoço -> cabeça
spine = [((0, 8.4, .5), .03), ((0, 7.4, .45), .08), ((0, 6.2, .5), .14), ((0, 5.0, .62), .22), ((0, 3.8, .76), .32),
         ((0, 2.7, .9), .45), ((0, 1.6, 1.0), (.62, .58)), ((0, .4, 1.08), (.82, .74)), ((0, -.8, 1.15), (.86, .8)),
         ((0, -1.8, 1.4), (.62, .6)), ((0, -2.6, 1.85), (.42, .42)), ((0, -3.3, 2.35), (.36, .36)), ((0, -3.9, 2.7), (.33, .33)),
         ((0, -4.4, 2.9), (.52, .44)), ((0, -5.1, 2.85), (.4, .3)), ((0, -5.85, 2.72), (.27, .19))]
idx, prev = {}, None
for k, (p, r) in enumerate(spine):
    prev = add(p, r, prev); idx[k] = prev
HIP, CHEST, HEADB, SNOUT = idx[6], idx[8], idx[13], idx[15]

# mandíbula
jw = add((0, -4.5, 2.6), (.36, .22), HEADB)
jw = add((0, -5.2, 2.48), (.27, .14), jw)
add((0, -5.8, 2.45), (.17, .09), jw)
for s in (-1, 1):
    b_ = add((s * .38, -4.75, 3.2), .1, HEADB); add((s * .3, -5.25, 3.05), .05, b_)   # sobrancelhas
    add((s * .14, -5.95, 2.86), .07, SNOUT)                                            # narinas
    c_ = add((s * .45, -4.4, 2.85), .08, HEADB); add((s * .9, -4.0, 2.9), .015, c_)     # babados da bochecha

# chifres e cristas
for s in (-1, 1):
    h = add((s * .3, -4.2, 3.25), .16, HEADB)
    h = add((s * .5, -3.6, 3.6), .1, h)
    add((s * .65, -2.9, 3.75), .03, h)
    c = add((s * .3, -4.5, 2.95), .06, HEADB)
    add((s * .55, -4.1, 3.0), .015, c)

# patas (traseiras no quadril, dianteiras no peito)
for s in (-1, 1):
    a = add((s * .55, 1.6, .75), .34, HIP); a = add((s * .78, 1.1, .1), .22, a)
    a = add((s * .7, 1.6, -.4), .14, a); a = add((s * .74, 1.15, -.62), .1, a)
    for dx in (-.14, 0, .14): add((s * .74 + dx, .85, -.68), .03, a)
    b = add((s * .6, -.9, .8), .3, CHEST); b = add((s * .78, -.7, .05), .18, b)
    b = add((s * .7, -1.1, -.45), .12, b); b = add((s * .72, -1.4, -.62), .09, b)
    for dx in (-.12, 0, .12): add((s * .72 + dx, -1.68, -.66), .028, b)

body = skin_mesh("corpo", V, E, R, subdiv=2)
displace(body, .025, .12, "VORONOI")

# espinhos do dorso (cones curvados)
spikes = []
for k in range(15):
    t = k / 14
    y = -3.6 + t * 10.5
    zz = {True: 0}[True]
    z = 2.55 - t * 2.1 if y < -1.8 else (1.62 if y < 1.4 else 1.5 - (y - 1.4) * .16)
    h = .55 * (1 - abs(t - .35) * 1.2) + .12
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=.12 * (h / .5 + .3), depth=h, location=(0, y, z + h * .35), rotation=(math.radians(-35), 0, 0))
    spikes.append(bpy.context.object)
dentes = []
for s in (-1, 1):
    for k in range(5):
        bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=.05, depth=.2, location=(s * .21, -5.0 - k * .17, 2.62), rotation=(math.pi, 0, 0))
        dentes.append(bpy.context.object)
osso = join(spikes + dentes, "chifres")

# olhos
olhos = []
for s in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=.09, location=(s * .37, -4.95, 3.02))
    o = bpy.context.object; o.scale = (1, 1.4, .7); olhos.append(o)
olho = join(olhos, "olhos")
bpy.ops.object.transform_apply(scale=True)

# ---------------- asas: braço (Skin) + membrana ----------------
def asa(s):
    sh, el, wr = (s * .7, -1.0, 1.6), (s * 2.6, -.1, 2.3), (s * 4.6, -1.0, 2.5)
    tips = [(s * 8.4, .7, 1.7), (s * 7.2, 2.7, 1.3), (s * 5.3, 3.8, 1.05), (s * 3.2, 3.6, 1.0)]
    v, e, r = [sh, el, wr], [(0, 1), (1, 2)], [(.2, .2), (.13, .13), (.1, .1)]
    for t in tips:
        v.append(t); e.append((2, len(v) - 1)); r.append((.035, .035))
    v.append((s * 5.1, -1.35, 2.55)); e.append((2, len(v) - 1)); r.append((.02, .02))  # garra do polegar
    braco = skin_mesh(f"braco{s}", v, e, r, subdiv=1)
    # membrana recortada entre os dedos
    pts = [Vector(sh), Vector(el), Vector(wr)]
    root = Vector((s * .45, 2.3, 1.0))
    ring = [Vector(tips[0])]
    for a, b in zip(tips, tips[1:] + [tuple(root)]):
        a, b = Vector(a), Vector(b)
        mid = (a + b) / 2
        mid += (Vector(wr) - mid).normalized() * (a - b).length * .12  # festão
        ring += [a.lerp(mid, .5), mid, mid.lerp(b, .5), b]
    vs = [Vector(sh), Vector(el), Vector(wr)] + ring[:-1]
    import bmesh
    me = bpy.data.meshes.new(f"membrana{s}")
    bm = bmesh.new()
    bv = [bm.verts.new(p) for p in vs]
    # leque a partir do punho + faixa do braço até a raiz
    w = bv[2]
    for i in range(3, len(bv) - 1):
        bm.faces.new((w, bv[i], bv[i + 1]))
    bm.faces.new((bv[0], bv[1], w, bv[-1]))
    # comba a membrana para baixo (vela cheia)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True)
    for v_ in bm.verts:
        d = min((v_.co - Vector(p)).length for p in [sh, el, wr] + tips)
        v_.co.z -= min(.35, d * .1)
    bm.normal_update()
    bm.to_mesh(me); bm.free()
    mem = link(bpy.data.objects.new(f"membrana{s}", me))
    sol = mem.modifiers.new("sol", "SOLIDIFY"); sol.thickness = .03
    apply_mods(mem)
    return braco, mem

bracoL, memL = asa(-1)
bracoR, memR = asa(1)
braco = join([bracoL, bracoR], "bracos")
membrana = join([memL, memR], "membranas")
corpo = join([body, braco], "dragao")

# ---------------- texturas procedurais assadas ----------------
def escamas(nt, co):
    N = nt.nodes; L = nt.links.new
    mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1, 1); L(co, mp.inputs[0])
    vo = N.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 26; vo.feature = "F1"
    try: vo.inputs["Randomness"].default_value = .8
    except Exception: pass
    L(mp.outputs[0], vo.inputs["Vector"])
    vd = N.new("ShaderNodeTexVoronoi"); vd.inputs["Scale"].default_value = 26; vd.feature = "DISTANCE_TO_EDGE"
    L(mp.outputs[0], vd.inputs["Vector"])
    edge = N.new("ShaderNodeMapRange"); edge.inputs[1].default_value = 0; edge.inputs[2].default_value = .08
    L(vd.outputs["Distance"], edge.inputs[0])
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 3; L(mp.outputs[0], nz.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
    cr.elements[0].color = (.05, .008, .006, 1); cr.elements[1].color = (.32, .045, .025, 1)
    L(nz.outputs["Fac"], ramp.inputs[0])
    # barriga mais clara (Z baixo do corpo)
    geo = N.new("ShaderNodeNewGeometry"); sep = N.new("ShaderNodeSeparateXYZ"); L(geo.outputs["Normal"], sep.inputs[0])
    bel = N.new("ShaderNodeMapRange"); bel.inputs[1].default_value = -.15; bel.inputs[2].default_value = -.75
    bel.inputs[3].default_value = 0; bel.inputs[4].default_value = 1; L(sep.outputs["Z"], bel.inputs[0])
    mixb = N.new("ShaderNodeMix"); mixb.data_type = "RGBA"
    L(bel.outputs[0], mixb.inputs["Factor"]); L(ramp.outputs[0], mixb.inputs[6]); mixb.inputs[7].default_value = (.3, .14, .06, 1)
    # bordas das escamas: ocre escuro
    mixe = N.new("ShaderNodeMix"); mixe.data_type = "RGBA"
    inv = N.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; L(edge.outputs[0], inv.inputs[1])
    gm = N.new("ShaderNodeMath"); gm.operation = "MULTIPLY"; gm.inputs[1].default_value = .55; L(inv.outputs[0], gm.inputs[0])
    L(gm.outputs[0], mixe.inputs["Factor"]); L(mixb.outputs[2], mixe.inputs[6]); mixe.inputs[7].default_value = (.02, .005, .004, 1)
    h = N.new("ShaderNodeMath"); h.operation = "MULTIPLY"; h.inputs[1].default_value = 1.
    L(edge.outputs[0], h.inputs[0])
    return mixe.outputs[2], h.outputs[0]

def couro(nt, co):
    N = nt.nodes; L = nt.links.new
    w = N.new("ShaderNodeTexVoronoi"); w.feature = "DISTANCE_TO_EDGE"; w.inputs["Scale"].default_value = 4.5; L(co, w.inputs["Vector"])
    vein = N.new("ShaderNodeMapRange"); vein.inputs[1].default_value = 0; vein.inputs[2].default_value = .025
    L(w.outputs["Distance"], vein.inputs[0])
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 18; nz.inputs["Detail"].default_value = 8; L(co, nz.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
    cr.elements[0].color = (.09, .012, .01, 1); cr.elements[1].color = (.26, .04, .025, 1)
    L(nz.outputs["Fac"], ramp.inputs[0])
    mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"; L(vein.outputs[0], mix.inputs["Factor"])
    mix.inputs[6].default_value = (.03, .004, .004, 1); L(ramp.outputs[0], mix.inputs[7])
    hh = N.new("ShaderNodeMath"); hh.operation = "ADD"; L(vein.outputs[0], hh.inputs[0]); L(nz.outputs["Fac"], hh.inputs[1])
    return mix.outputs[2], hh.outputs[0]

def chifre(nt, co):
    N = nt.nodes; L = nt.links.new
    wv = N.new("ShaderNodeTexWave"); wv.inputs["Scale"].default_value = 9; wv.inputs["Distortion"].default_value = 4; L(co, wv.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
    cr.elements[0].color = (.12, .09, .06, 1); cr.elements[1].color = (.5, .42, .3, 1)
    L(wv.outputs["Fac"], ramp.inputs[0])
    return ramp.outputs[0], wv.outputs["Fac"]

bake_material([corpo], "escamas", escamas, size=2048, rough=.42, metal=.15)
bake_material([membrana], "couro", couro, size=1024, rough=.75)
set_mat(osso, flat_material("chifre", (.32, .26, .18), .45))
set_mat(olho, flat_material("olho", (1, .5, .03), .15, emit=((1, .42, .02), 2.5)))
pup = []
for s in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=.05, location=(s * .44, -4.97, 3.02))
    o = bpy.context.object; o.scale = (.35, .35, 1.4); pup.append(o)
pupila = join(pup, "pupilas"); select_only(pupila); bpy.ops.object.transform_apply(scale=True)
set_mat(pupila, flat_material("pupila", (.01, .005, .005), .2))

# ---------------- esqueleto ----------------
B = []
def b(n, h, t, p=None): B.append((n, h, t, p))
b("corpo", (0, 1.6, 1.0), (0, -.8, 1.15))
b("peito", (0, -.8, 1.15), (0, -1.8, 1.4), "corpo")
b("pescoco1", (0, -1.8, 1.4), (0, -2.6, 1.85), "peito")
b("pescoco2", (0, -2.6, 1.85), (0, -3.3, 2.35), "pescoco1")
b("pescoco3", (0, -3.3, 2.35), (0, -4.0, 2.75), "pescoco2")
b("cabeca", (0, -4.0, 2.75), (0, -5.95, 2.72), "pescoco3")
b("mandibula", (0, -4.35, 2.58), (0, -5.85, 2.45), "cabeca")
cauda = [(0, 1.6, 1.0), (0, 2.7, .9), (0, 3.8, .76), (0, 5.0, .62), (0, 6.2, .5), (0, 7.4, .45), (0, 8.5, .5)]
for i in range(6): b(f"cauda{i+1}", cauda[i], cauda[i + 1], "corpo" if i == 0 else f"cauda{i}")
for s, sn in ((-1, "L"), (1, "R")):
    b(f"asa1{sn}", (s * .7, -1.0, 1.6), (s * 2.6, -.1, 2.3), "peito")
    b(f"asa2{sn}", (s * 2.6, -.1, 2.3), (s * 4.6, -1.0, 2.5), f"asa1{sn}")
    b(f"asa3{sn}", (s * 4.6, -1.0, 2.5), (s * 7.4, 2.4, 1.4), f"asa2{sn}")
    b(f"coxa{sn}", (s * .55, 1.6, .75), (s * .78, 1.1, .1), "corpo")
    b(f"canela{sn}", (s * .78, 1.1, .1), (s * .74, 1.15, -.62), f"coxa{sn}")
    b(f"braco{sn}", (s * .6, -.9, .8), (s * .78, -.7, .05), "peito")
    b(f"antebraco{sn}", (s * .78, -.7, .05), (s * .72, -1.4, -.62), f"braco{sn}")
arm = rig("Dragao", B, [corpo, membrana, osso, olho, pupila], falloff=3)

# ---------------- animações (rotações em eixos do armature) ----------------
def pose(arm, rots):
    """rots: {osso: (rx, ry, rz) graus em eixos do armature} -> quaternions locais."""
    out = {}
    for pb in arm.pose.bones:
        r = rots.get(pb.name)
        if not r: out[pb.name] = Quaternion(); continue
        qa = Euler([math.radians(a) for a in r], "XYZ").to_quaternion()
        bm = pb.bone.matrix_local.to_quaternion()
        out[pb.name] = bm.inverted() @ qa @ bm
    return out

def gravar(name, length, fn):
    arm.animation_data_create()
    act = bpy.data.actions.new(name); arm.animation_data.action = act
    for pb in arm.pose.bones: pb.rotation_mode = "QUATERNION"
    for f in range(0, length + 1, 2):
        q = pose(arm, fn(f / length * 2 * math.pi))
        for pb in arm.pose.bones:
            pb.rotation_quaternion = q[pb.name]; pb.keyframe_insert("rotation_quaternion", frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act)
    arm.animation_data.action = None

def S(a): return math.sin(a)

def voo(a):
    f = S(a); g = S(a - .9); r = {}
    for s, sn in ((-1, "L"), (1, "R")):
        r[f"asa1{sn}"] = (0, s * 42 * f, s * 4 * S(a + 1))
        r[f"asa2{sn}"] = (0, s * 22 * g, 0)
        r[f"asa3{sn}"] = (0, s * 14 * S(a - 1.6), 0)
        r[f"coxa{sn}"] = (-70, 0, 0); r[f"canela{sn}"] = (-40, 0, 0)
        r[f"braco{sn}"] = (-55, 0, 0); r[f"antebraco{sn}"] = (-50, 0, 0)
    for i in range(1, 7): r[f"cauda{i}"] = (3 * S(a - i * .6), 0, 7 * S(a - i * .7))
    r["corpo"] = (2 * S(a + 1.5), 0, 0)
    r["pescoco1"] = (-6 + 3 * S(a + .5), 0, 0); r["pescoco2"] = (-4, 0, 0); r["pescoco3"] = (6, 0, 0)
    return r

def dobrada(r):
    for s, sn in ((-1, "L"), (1, "R")):
        r[f"asa1{sn}"] = (0, s * -38, s * 28)
        r[f"asa2{sn}"] = (0, s * -10, s * 55)
        r[f"asa3{sn}"] = (0, s * 15, s * -25)
    return r

def pouso(a):
    r = dobrada({})
    r["peito"] = (2 * S(a), 0, 0)
    for i in range(1, 7): r[f"cauda{i}"] = (-4 if i == 1 else 2, 0, 9 * S(a - i * .5))
    r["pescoco1"] = (-10, 0, 0); r["pescoco2"] = (-3 + 2 * S(a), 0, 3 * S(a * .5)); r["pescoco3"] = (8, 0, 0)
    return r

def fogo(a):
    r = pouso(a)
    r["pescoco1"] = (18, 0, 0); r["pescoco2"] = (22, 0, 0); r["pescoco3"] = (18, 0, 0)
    r["cabeca"] = (6 + 2 * S(a * 3), 0, 0)
    r["mandibula"] = (32 + 4 * S(a * 6), 0, 0)
    r["peito"] = (6, 0, 0)
    return r

gravar("Voo", 36, voo)
gravar("Pouso", 90, pouso)
gravar("Fogo", 60, fogo)

export(OUT)
