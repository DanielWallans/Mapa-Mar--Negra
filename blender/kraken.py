"""Kraken da Divisão Inteira. blender -b -P blender/kraken.py -- public/models/kraken.glb
Emerge do mar: manto acima da água e oito tentáculos subindo em volta."""
import bpy, sys, os, math
sys.path.append(os.path.dirname(__file__))
from lib import *
from mathutils import Vector, Quaternion, Euler

OUT = sys.argv[-1]
reset()
N, SEG = 8, 7

# manto (cabeça bulbosa inclinada para trás)
V, E, R = [], [], []
def add(p, r, l=None):
    V.append(p); R.append(r if isinstance(r, tuple) else (r, r)); i = len(V) - 1
    if l is not None: E.append((l, i))
    return i
m = add((0, 0, -.6), 1.5)
m = add((0, .2, .9), (1.75, 1.6), m)
m = add((0, .7, 2.4), (1.6, 1.5), m)
m = add((0, 1.3, 3.6), (1.1, 1.05), m)
add((0, 1.7, 4.3), .45, m)
manto = skin_mesh("manto", V, E, R, subdiv=3)
displace(manto, .06, .35, "CLOUDS")

# tentáculos: sobem e curvam a ponta para fora
tent_pts = []
tents = []
for i in range(N):
    a = i / N * math.tau + .2
    d = Vector((math.cos(a), math.sin(a), 0))
    V, E, R = [], [], []
    pts = []
    for k in range(SEG + 1):
        t = k / SEG
        rr = 1.7 + t * 1.2 + math.sin(t * 2.2) * .6
        z = -.9 + t * 7.2 - (t ** 3) * 1.4
        p = d * rr + Vector((0, 0, z))
        p += Vector((-d.y, d.x, 0)) * math.sin(t * 3 + i) * .4
        if k == SEG: p += d * .7
        pts.append(p)
        V.append(tuple(p)); R.append((.5 * (1 - t) ** 1.1 + .04,) * 2)
        if k: E.append((k - 1, k))
    tent_pts.append(pts)
    tm = skin_mesh(f"tent{i}", V, E, R, subdiv=2)
    tents.append(tm)
    # ventosas: anéis no lado de dentro
    for k in range(1, 22):
        t = k / 22
        seg = t * SEG; j = min(SEG - 1, int(seg)); f = seg - j
        p = pts[j].lerp(pts[j + 1], f)
        rad = .5 * (1 - t) ** 1.1 + .04
        inward = (-d).normalized()
        for s in (-1, 1):
            side = Vector((-d.y, d.x, 0)) * s * rad * .35
            pos = p + inward * rad * .92 + side
            bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=rad * .28, depth=rad * .14, location=pos)
            c = bpy.context.object
            c.rotation_mode = "QUATERNION"; c.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(inward)
            tents.append(c)
ventosas = [o for o in tents if o.name.startswith("Cylinder")]
corpo = join([manto] + [o for o in tents if not o.name.startswith("Cylinder")], "kraken")
vent = join(ventosas, "ventosas")
select_only(vent); bpy.ops.object.transform_apply(rotation=True)

olhos = []
for s in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=.42, location=(s * 1.05, -1.25, 1.9))
    olhos.append(bpy.context.object)
olho = join(olhos, "olhos")
pup = []
for s in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=.2, location=(s * 1.12, -1.6, 1.9))
    o = bpy.context.object; o.scale = (.35, .4, 1.25); pup.append(o)
pupila = join(pup, "pupilas")
bpy.ops.object.transform_apply(scale=True)

def pele(nt, co):
    N_ = nt.nodes; L = nt.links.new
    nz = N_.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 1.6; nz.inputs["Detail"].default_value = 6; L(co, nz.inputs["Vector"])
    vo = N_.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 7; L(co, vo.inputs["Vector"])
    spot = N_.new("ShaderNodeMapRange"); spot.inputs[1].default_value = .12; spot.inputs[2].default_value = .2
    L(vo.outputs["Distance"], spot.inputs[0])
    ramp = N_.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
    cr.elements[0].color = (.06, .01, .03, 1); cr.elements[1].color = (.28, .045, .1, 1)
    L(nz.outputs["Fac"], ramp.inputs[0])
    mix = N_.new("ShaderNodeMix"); mix.data_type = "RGBA"; L(spot.outputs[0], mix.inputs["Factor"])
    mix.inputs[6].default_value = (.4, .14, .16, 1); L(ramp.outputs[0], mix.inputs[7])
    fine = N_.new("ShaderNodeTexNoise"); fine.inputs["Scale"].default_value = 40; L(co, fine.inputs["Vector"])
    h = N_.new("ShaderNodeMath"); h.operation = "ADD"; L(fine.outputs["Fac"], h.inputs[0]); L(spot.outputs[0], h.inputs[1])
    return mix.outputs[2], h.outputs[0]

bake_material([corpo], "pele", pele, size=2048, rough=.32)
set_mat(vent, flat_material("ventosa", (.75, .5, .45), .4))
set_mat(olho, flat_material("olho", (.9, .55, .05), .15, emit=((1, .45, .02), 1.2)))
set_mat(pupila, flat_material("pupila", (.01, .01, .01), .1))

# esqueleto: manto + 6 ossos por tentáculo
B = [("manto", (0, 0, -.6), (0, .7, 2.4), None), ("topo", (0, .7, 2.4), (0, 1.7, 4.3), "manto")]
for i, pts in enumerate(tent_pts):
    for k in range(SEG):
        B.append((f"t{i}_{k}", tuple(pts[k]), tuple(pts[k + 1]), "manto" if k == 0 else f"t{i}_{k-1}"))
arm = rig("Kraken", B, [corpo, vent, olho, pupila], falloff=3)

def pose(rots):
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
    for f in range(0, length + 1, 3):
        q = pose(fn(f / length * math.tau))
        for pb in arm.pose.bones:
            pb.rotation_quaternion = q[pb.name]; pb.keyframe_insert("rotation_quaternion", frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act)
    arm.animation_data.action = None

def ondular(a, amp=1.):
    r = {"manto": (3 * math.sin(a), 0, 2 * math.sin(a * 2)), "topo": (5 * math.sin(a - .6), 0, 0)}
    for i in range(N):
        ang = i / N * math.tau + .2
        for k in range(SEG):
            w = (k + 1) / SEG
            s1 = math.sin(a * 2 - k * .7 + i * 1.3) * 14 * w * amp
            s2 = math.cos(a * 2 - k * .6 + i * .9) * 10 * w * amp
            # gira em torno de eixos tangentes ao tentáculo
            r[f"t{i}_{k}"] = (s1 * -math.sin(ang) + s2 * math.cos(ang) * .3, s1 * math.cos(ang), s2)
    return r

gravar("Nadar", 120, ondular)
gravar("Furia", 40, lambda a: ondular(a, 2.2))
export(OUT)
