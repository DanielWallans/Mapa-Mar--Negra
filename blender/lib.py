"""Utilidades compartilhadas pelos modelos da Maré Negra (Blender 5.x, modo -b).

- reset(): cena vazia
- skin_mesh(): corpo orgânico a partir de um esqueleto de vértices (Skin + Subsurf)
- bake_material(): pinta um material procedural em imagens (cor + normal) para o glTF
- rig(): cria armature e pesa os vértices pela distância aos ossos
- anim(): grava uma action (animação) com poses por quadro
- export(): GLB com todas as actions
"""
import bpy, bmesh, math, os, tempfile
from mathutils import Vector, Euler

TMP = tempfile.mkdtemp(prefix="mare_")


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 4
    sc.render.fps = 30


def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def select_only(*objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


def apply_mods(o):
    select_only(o)
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def skin_mesh(name, verts, edges, radii, subdiv=2, smooth=True, root=0):
    """verts: [(x,y,z)], edges: [(i,j)], radii: [(rx,ry)] por vértice."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, edges, [])
    o = link(bpy.data.objects.new(name, me))
    sk = o.modifiers.new("skin", "SKIN")
    sk.use_smooth_shade = smooth
    sk.branch_smoothing = .6
    for i, r in enumerate(radii):
        me.skin_vertices[0].data[i].radius = r
        me.skin_vertices[0].data[i].use_root = i == root
    if subdiv:
        sd = o.modifiers.new("sub", "SUBSURF")
        sd.levels = subdiv
    apply_mods(o)
    return o


def displace(o, strength=.05, size=.3, kind="VORONOI"):
    t = bpy.data.textures.new(o.name + "_tex", kind)
    if kind == "VORONOI":
        t.noise_scale = size
    else:
        t.noise_scale = size
    d = o.modifiers.new("disp", "DISPLACE")
    d.texture = t
    d.strength = strength
    d.texture_coords = "OBJECT"
    apply_mods(o)


def smart_uv(o, margin=.02):
    select_only(o)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=margin)
    bpy.ops.object.mode_set(mode="OBJECT")


def _img(name, size, non_color=False):
    im = bpy.data.images.new(name, size, size, alpha=False)
    if non_color:
        im.colorspace_settings.name = "Non-Color"
    return im


def bake_material(objs, name, build, size=1024, rough=.6, metal=0., emit=None, alpha=None):
    """build(nt, coord) -> (color_socket, height_socket|None). Coordenadas = Object.
    Assa cor (via emissão) e normal (via bump) para cada objeto da lista, que
    compartilham UV atlas apenas se forem unidos antes; aqui cada um ganha sua imagem."""
    sc = bpy.context.scene
    out_mats = []
    for o in objs:
        smart_uv(o)
        col_img = _img(f"{name}_{o.name}_col", size)
        nrm_img = _img(f"{name}_{o.name}_nrm", size, True)
        m = bpy.data.materials.new(f"{name}_{o.name}_bake")
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        tc = nt.nodes.new("ShaderNodeTexCoord")
        color, height = build(nt, tc.outputs["Object"])
        outp = nt.nodes.new("ShaderNodeOutputMaterial")
        em = nt.nodes.new("ShaderNodeEmission")
        nt.links.new(color, em.inputs["Color"])
        nt.links.new(em.outputs[0], outp.inputs["Surface"])
        tgt = nt.nodes.new("ShaderNodeTexImage")
        tgt.image = col_img
        nt.nodes.active = tgt
        o.data.materials.clear()
        o.data.materials.append(m)
        select_only(o)
        sc.cycles.bake_type = "EMIT"
        bpy.ops.object.bake(type="EMIT", margin=6)
        # normal
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        if height is not None:
            bump = nt.nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = 1.
            bump.inputs["Distance"].default_value = .05
            nt.links.new(height, bump.inputs["Height"])
            nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
        nt.links.new(bsdf.outputs[0], outp.inputs["Surface"])
        tgt.image = nrm_img
        nt.nodes.active = tgt
        bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", margin=6)
        for im in (col_img, nrm_img):
            im.filepath_raw = os.path.join(TMP, im.name + ".png")
            im.file_format = "PNG"
            im.save()
            im.pack()
        # material final
        fm = bpy.data.materials.new(f"{name}_{o.name}")
        fm.use_nodes = True
        ft = fm.node_tree
        p = ft.nodes["Principled BSDF"]
        ci = ft.nodes.new("ShaderNodeTexImage"); ci.image = col_img
        ni = ft.nodes.new("ShaderNodeTexImage"); ni.image = nrm_img
        nm = ft.nodes.new("ShaderNodeNormalMap")
        ft.links.new(ci.outputs["Color"], p.inputs["Base Color"])
        ft.links.new(ni.outputs["Color"], nm.inputs["Color"])
        ft.links.new(nm.outputs["Normal"], p.inputs["Normal"])
        p.inputs["Roughness"].default_value = rough
        p.inputs["Metallic"].default_value = metal
        if emit is not None:
            p.inputs["Emission Color"].default_value = (*emit[0], 1)
            p.inputs["Emission Strength"].default_value = emit[1]
        if alpha is not None:
            p.inputs["Alpha"].default_value = alpha
            fm.blend_method = "BLEND" if hasattr(fm, "blend_method") else None
        o.data.materials.clear()
        o.data.materials.append(fm)
        out_mats.append(fm)
    return out_mats


def flat_material(name, color, rough=.5, metal=0., emit=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if emit:
        p.inputs["Emission Color"].default_value = (*emit[0], 1)
        p.inputs["Emission Strength"].default_value = emit[1]
    return m


def set_mat(o, m):
    o.data.materials.clear()
    o.data.materials.append(m)


def join(objs, name):
    select_only(*objs)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    return o


def rig(name, bones, meshes, falloff=2.5):
    """bones: [(nome, cabeça, cauda, pai|None)]. Pesa cada vértice pelos 2 ossos mais próximos."""
    ad = bpy.data.armatures.new(name)
    arm = link(bpy.data.objects.new(name, ad))
    select_only(arm)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = {}
    for n, h, t, par in bones:
        b = ad.edit_bones.new(n)
        b.head, b.tail = Vector(h), Vector(t)
        if par:
            b.parent = eb[par]
            b.use_connect = (eb[par].tail - b.head).length < 1e-4
        eb[n] = b
    bpy.ops.object.mode_set(mode="OBJECT")
    segs = [(n, Vector(h), Vector(t)) for n, h, t, _ in bones]

    def dist(p, a, b):
        ab = b - a
        k = max(0, min(1, (p - a).dot(ab) / max(ab.length_squared, 1e-9)))
        return (a + ab * k - p).length

    for me in meshes:
        groups = {n: me.vertex_groups.new(name=n) for n, *_ in segs}
        for v in me.data.vertices:
            p = me.matrix_world @ v.co
            ds = sorted(((dist(p, a, b), n) for n, a, b in segs))[:3]
            ws = [1 / max(d, 1e-3) ** falloff for d, _ in ds]
            tot = sum(ws)
            for (d, n), w in zip(ds, ws):
                groups[n].add([v.index], w / tot, "REPLACE")
        mod = me.modifiers.new("arm", "ARMATURE")
        mod.object = arm
        me.parent = arm
    return arm


def anim(arm, name, frames, length):
    """frames: {quadro: {osso: (rx, ry, rz) em graus}}. Loop: repete o quadro 0 no fim."""
    arm.animation_data_create()
    act = bpy.data.actions.new(name)
    arm.animation_data.action = act
    for pb in arm.pose.bones:
        pb.rotation_mode = "XYZ"
    keys = dict(frames)
    if length not in keys:
        keys[length] = frames[0]
    for f, pose in sorted(keys.items()):
        for pb in arm.pose.bones:
            r = pose.get(pb.name, (0, 0, 0))
            pb.rotation_euler = Euler([math.radians(a) for a in r], "XYZ")
            pb.keyframe_insert("rotation_euler", frame=f)
    tr = arm.animation_data.nla_tracks.new()
    tr.name = name
    st = tr.strips.new(name, 1, act)
    st.mute = False
    arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.rotation_euler = (0, 0, 0)
    return act


def export(path):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", export_animations=True,
        export_animation_mode="NLA_TRACKS", export_image_format="WEBP" if hasattr(bpy.types, "ShaderNodeTexImage") else "AUTO",
        export_yup=True, export_apply=False,
    )
    print("EXPORTADO", path, os.path.getsize(path))
