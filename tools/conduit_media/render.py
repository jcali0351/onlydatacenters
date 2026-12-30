# Evaluated in equipment.py after building one unique original assembly.
mesh_objects=[]
for color,(verts,faces) in components.items():
    mesh=bpy.data.meshes.new(color)
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(M[color])
    mesh.update()
    ob=bpy.data.objects.new(color,mesh)
    scene.collection.objects.link(ob)
    mesh_objects.append(ob)
    ob.select_set(True)

if action in ('model','all','proof'):
    dest=out/(slug+'.glb')
    result=bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',use_selection=True,
        export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=7,
        export_draco_position_quantization=15,export_draco_normal_quantization=10,
        export_animations=False,export_cameras=False,export_lights=False,
        export_texcoords=False,export_normals=True,export_yup=True)
    if 'FINISHED' not in result:raise RuntimeError(result)
    with dest.open('rb') as glb:
        glb.seek(12)
        size,typ=struct.unpack('<II',glb.read(8))
        doc=json.loads(glb.read(size))
    assert 'KHR_draco_mesh_compression' in doc['extensionsRequired']
    print('DRACO',slug,dest.stat().st_size)
    assert dest.stat().st_size < 650000
if action=='model':
    print('MODEL READY',flush=True)
else:
    points=[v for vs,fs in components.values() for v in vs]
    lo=Vector(tuple(min(v[i] for v in points) for i in range(3)))
    hi=Vector(tuple(max(v[i] for v in points) for i in range(3)))
    center=(lo+hi)/2
    span=hi-lo
    extent=max(span)
    for ob in mesh_objects:
        ob.location=Vector((-center.x,-center.y,-lo.z))
    center=Vector((0,0,span.z/2))
    scene.render.engine='CYCLES'
    pref=bpy.context.preferences.addons['cycles'].preferences
    pref.compute_device_type='OPTIX'
    pref.refresh_devices()
    for device in pref.devices:device.use=device.type=='OPTIX'
    scene.cycles.device='GPU' if any(dev.use for dev in pref.devices) else 'CPU'
    scene.render.use_persistent_data=True
    scene.cycles.samples=24
    scene.cycles.max_bounces=5
    scene.cycles.diffuse_bounces=2
    scene.cycles.glossy_bounces=3
    scene.cycles.use_denoising=True
    scene.cycles.denoiser='OPTIX' if scene.cycles.device=='GPU' else 'OPENIMAGEDENOISE'
    scene.render.resolution_percentage=100
    scene.render.resolution_x=1280
    scene.render.resolution_y=720
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGB'
    scene.render.image_settings.compression=10
    scene.render.fps=24
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    world=bpy.data.worlds.new("Studio")
    world.use_nodes=True
    world.node_tree.nodes['Background'].inputs[0].default_value=(.27,.34,.46,1)
    world.node_tree.nodes['Background'].inputs[1].default_value=.43
    scene.world=world
    material('floor','132030',.26,.43)
    bpy.ops.mesh.primitive_plane_add(size=extent*160,location=(0,0,-.002))
    ground=bpy.context.object
    ground.data.materials.append(M['floor'])
    def light(label,xyz,power,size,color,width=0):
        lamp=bpy.data.lights.new(label,type='AREA')
        lamp.color=color
        lamp.energy=power*extent**2
        lamp.shape='RECTANGLE'
        lamp.size=size*extent
        lamp.size_y=(width or size)*extent
        ob=bpy.data.objects.new(label,lamp)
        scene.collection.objects.link(ob)
        ob.location=Vector(xyz)*extent+center
        ob.rotation_euler=(center-ob.location).to_track_quat('-Z','Y').to_euler()
    light('Key',(-1.35,-1.43,1.62),117,1.5,(1,.9,.8),.91)
    light('Rim',(-.8,1.1,.98),116,.32,(.39,.84,1),1.41)
    light('Bounce',(1.4,-.35,.45),62,.84,(.46,.67,1),1.8)
    light('Top',(.48,.68,1.82),112,1.25,(.85,.92,1),.72)
    light('Fill',(.35,-1.8,.22),24,1,(1,.94,.92),.36)
    cd=bpy.data.cameras.new("Orbit")
    cd.type='ORTHO'
    cam=bpy.data.objects.new("Orbit",cd)
    scene.collection.objects.link(cam)
    scene.camera=cam
    elev=radians(24 if span.z<extent*.6 else 16)
    diagonal=(span.x**2+span.y**2)**.5
    height=span.z*cos(elev)+diagonal*sin(elev)
    cd.ortho_scale=max(diagonal*1.16,height*16/9*1.13)
    is_tour=action in ('wide','tall')
    if is_tour:
        if action=='tall':
            scene.render.resolution_x=720
            scene.render.resolution_y=1280
        cd.type='PERSP'
        cd.lens=68
        cd.sensor_fit='VERTICAL' if action=='tall' else 'HORIZONTAL'
        cd.sensor_height=cd.sensor_width=36
        scene.cycles.samples=32
    for i in (range(192) if action in ('all','render','wide','tall') else [0,61]):
        output=out/f'{i:03}.png'
        if action in ('render','wide','tall') and output.exists() and output.stat().st_size>10000:continue
        a=radians(32)+i*2*pi/192
        cam.location=center+Vector((sin(a)*cos(elev),-cos(a)*cos(elev),sin(elev)))*(extent*4.4)
        cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
        if is_tour:
            # Move down the front of the assembly. Portrait lenses frame tall cabinets
            # and travel along long faceplates independently of the horizontal take.
            t=i/191
            t=.32*t+.68*(.5-.5*cos(pi*t))
            if slug in ('compute_rack','network_switch','liquid_cooling','battery_storage'):
                t=1-t
            tall=action=='tall'
            flat=span.z<.61*extent
            a=radians((-23+59*t) if not flat else (-12+40*t))
            e=radians((19-13*t) if not flat else (32-16*t))
            view=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
            across=Vector((cos(a),sin(a),0))
            if flat:
                width=span.x*.87+span.y*.29
                frame=width*(1.25-.42*t)
                target=center+across*(span.x*(t-.5)*.19)
                if tall:
                    frame=width*(1.63-.42*t)
                    target=center+across*(span.x*(t-.5)*.53)
            else:
                frame=max(span.z*1.09,diagonal*.83)*(1.16-.62*t)
                target=center+Vector((0,-span.y*t*.36,span.z*(.22*t-.045)))
                if not tall:frame*=16/9
                else:frame=max(frame,diagonal*(1.53-.72*t))
            cam.location=target+view*(frame*cd.lens/36+span.y*.41)
            cam.rotation_euler=(-view).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(output)
        bpy.ops.render.render(write_still=True)
    print('STAGE READY',slug,flush=True)
