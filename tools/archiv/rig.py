# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import bpy,json,time
bpy.ops.wm.read_factory_settings(use_empty=True);j=json.load(open('/tmp/body.json'));P=j['p'];I=j['i'];B=j['bind'];S=lambda v:(v[0],-v[2],v[1])
me=bpy.data.meshes.new('b');me.from_pydata([S(P[k:k+3]) for k in range(0,len(P),3)],[],[I[k:k+3] for k in range(0,len(I),3)]);ob=bpy.data.objects.new('Einhorn',me);bpy.context.collection.objects.link(ob)
arm=bpy.data.armatures.new('rig');ao=bpy.data.objects.new('Rig',arm);bpy.context.collection.objects.link(ao);bpy.context.view_layer.objects.active=ao;bpy.ops.object.mode_set(mode='EDIT')
E={};par=[('hips',None,'spine'),('spine','hips','chest'),('chest','spine','neck'),('neck','chest','head'),('head','neck',(.40,1.81,0)),('jaw','head',(.40,1.755,0))]
for s in 'RL':
    z=1 if s=='R' else -1;par+=[('clav'+s,'chest','ua'+s),('ua'+s,'clav'+s,'fa'+s),('fa'+s,'ua'+s,'hn'+s),('hn'+s,'fa'+s,(.035,.96,.63*z)),('th'+s,'hips','sh'+s),('sh'+s,'th'+s,'ft'+s),('ft'+s,'sh'+s,(0,.06,.165*z))]
B.update(clavR=[0,1.56,.05],clavL=[0,1.56,-.05])
for n,p,t in par:
    b=arm.edit_bones.new(n);b.head=S(B[n]);b.tail=S(B[t] if isinstance(t,str) else t);b.parent=E.get(p);E[n]=b
bpy.ops.object.mode_set(mode='OBJECT');t=time.time();ob.select_set(True);ao.select_set(True);bpy.context.view_layer.objects.active=ao;bpy.ops.object.parent_set(type='ARMATURE_AUTO')
z=sum(1 for v in me.vertices if not v.groups);print('Blender',bpy.app.version_string,'Knochen',len(arm.bones),'Vertices',len(me.vertices),'ohne Gewicht',z,'Sek',round(time.time()-t,1))
bpy.ops.export_scene.gltf(filepath='/tmp/einhorn.glb',export_format='GLB');import os;print('GLB KB',os.path.getsize('/tmp/einhorn.glb')//1024)
