# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Ergaenzt FIGUR_modell.blend um Horn, Hufe, Augen, Naeten, Maehne und die Spielbewegungen als Actions.
Aufruf: blender -b -P komplett.py -- FIGUR ORDNER   (ORDNER enthaelt FIGUR_modell.blend und FIGUR_daten.json)"""
import bpy, sys, json, os
from mathutils import Matrix, Quaternion, Vector
ID, D = (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])[:2]
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(f'{D}/{ID}_modell.blend')); d = json.load(open(f'{D}/{ID}_daten.json')); sc = bpy.context.scene; rig = bpy.data.objects['Rig']; body = next(o for o in bpy.data.objects if o.type == 'MESH')
S = lambda p: (p[0], -p[2], p[1]); mats = {}
def mat(c, r, m, e):
    k = tuple(round(x, 3) for x in (*c, r, m, *e))
    if k not in mats: M = bpy.data.materials.new('Teil'); M.use_nodes = True; b = M.node_tree.nodes['Principled BSDF'].inputs; b['Base Color'].default_value = (*c, 1); b['Roughness'].default_value = r; b['Metallic'].default_value = m; M.diffuse_color = (*c, 1); mats[k] = M
    return mats[k]
def obj(name, P, I, groups):
    me = bpy.data.meshes.new(name); me.from_pydata([S(P[i:i + 3]) for i in range(0, len(P), 3)], [], [I[i:i + 3] for i in range(0, len(I), 3)]); me.shade_smooth(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    for b, ix in groups: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add(ix, 1, 'REPLACE')
    o.parent = rig; o.modifiers.new('Rig', 'ARMATURE').object = rig; return o
by = {}
for p in d['parts']: by.setdefault(p['bone'], []).append(p)
for b, L in by.items():
    P, I, F, G = [], [], [], []
    for p in L: o0 = len(P) // 3; P += p['p']; I += [i + o0 for i in p['i']]; F += [p] * (len(p['i']) // 3)
    o = obj('Teile ' + b, P, I, [(b, list(range(len(P) // 3)))]); slot = {}
    for f, p in zip(o.data.polygons, F):
        m = mat(p['c'], p['r'] or .5, p['m'] or 0, p['e'])
        if m.name not in slot: slot[m.name] = len(o.data.materials); o.data.materials.append(m)
        f.material_index = slot[m.name]
h = d['hair']; o = obj('Maehne und Schweif', h['p'], h['i'], [(b, list(range(i * h['N'], (i + 1) * h['N']))) for i, b in enumerate(h['bone'])]); ca = o.data.color_attributes.new('Farbe', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', [x for i in range(0, len(h['c']), 3) for x in (*h['c'][i:i + 3], 1)])
M = bpy.data.materials.new('Haar'); M.use_nodes = True; nt = M.node_tree; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Farbe'; nt.links.new(a.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color']); o.data.materials.append(M)
# Bewegungen
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); Ci = C.inverted(); bones = rig.data.bones; rest = {b.name: b.matrix_local.copy() for b in bones}; keys = body.data.shape_keys; order = [b.name for b in bones]; order.sort(key=lambda n: len(bones[n].parent_recursive))
rig.animation_data_create(); keys.animation_data_create()
for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
for name, F in d['acts'].items():
    A = bpy.data.actions.new(name); A.use_fake_user = True; rig.animation_data.action = A; K = bpy.data.actions.new('Mimik ' + name); K.use_fake_user = True; keys.animation_data.action = K; last = {}
    for t, (pose, morph) in enumerate(F):
        P = {}
        for n, v in zip(d['names'], pose): b = d['bind'][n]; P[n] = C @ (Matrix.Translation(v[:3]) @ Quaternion((v[6], v[3], v[4], v[5])).to_matrix().to_4x4() @ Matrix.Translation([-x for x in b])) @ Ci @ rest[n]
        for n in order:
            pa = bones[n].parent; B = (rest[pa.name].inverted() @ rest[n]).inverted() @ (P[pa.name].inverted() @ P[n]) if pa else rest[n].inverted() @ P[n]; pb = rig.pose.bones[n]; l, q, _ = B.decompose()
            if n in last and last[n].dot(q) < 0: q.negate()
            last[n] = q; pb.location = l; pb.rotation_quaternion = q; pb.keyframe_insert('location', frame=t + 1); pb.keyframe_insert('rotation_quaternion', frame=t + 1)
        for k, v in morph.items(): keys.key_blocks[k].value = v; keys.key_blocks[k].keyframe_insert('value', frame=t + 1)
rig.animation_data.action = bpy.data.actions['Tritt 1']; keys.animation_data.action = bpy.data.actions['Mimik Tritt 1']; sc.frame_start = 1; sc.frame_end = 32
# Buehne zum Anschauen
cam = bpy.data.objects.new('Kamera', bpy.data.cameras.new('Kamera')); cam.location = (1.6, -5.2, 1.5); cam.rotation_euler = (1.53, 0, .30); cam.data.lens = 55; sc.collection.objects.link(cam); sc.camera = cam
for n, l, e, c, z in (('Hauptlicht', (3, -4, 4), 450, (1, .95, .9), 2), ('Kante rot', (-3, 3, 3), 600, (1, .15, .2), 2), ('Aufheller', (-3, -4, 1.5), 120, (.5, .6, 1), 3)): L = bpy.data.lights.new(n, 'AREA'); L.energy = e; L.color = c; L.size = z; q = bpy.data.objects.new(n, L); q.location = l; q.rotation_euler = (Vector((0, 0, 1.2)) - Vector(l)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(q)
w = bpy.data.worlds.new('Welt'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.03, .015, .05, 1)
os.makedirs(f'{D}/blend', exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f'{D}/blend/{body.name}.blend'), compress=True)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.use_denoising = False; sc.render.resolution_x = 560; sc.render.resolution_y = 640; sc.frame_set(11); sc.render.filepath = os.path.abspath(f'{D}/vorschau_{ID}.png'); bpy.ops.render.render(write_still=True)
print('FERTIG', len(d['acts']), 'Actions,', os.path.getsize(f'{D}/blend/{body.name}.blend') // 1024, 'KB')
