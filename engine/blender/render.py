# Render one frame exported by engine/blender/export.ts in Blender (Cycles or EEVEE).
#   blender -b -P engine/blender/render.py -- <shot@t.glb> [out.png] [--engine cycles|eevee] [--samples 64] [--scale 1]
#           [--gpu] [--view AgX] [--world-k 0.318] [--sun-k 1] [--spot-k 1] [--no-fog]
#   or, with Blender's Python module (pip bpy):  python engine/blender/render.py <shot@t.glb> ...
# An .exr output is linear light for engine/blender/composite.ts (the engine's own glow, grade, grain and vignette);
# a .png output is a finished picture through Blender's view transform.
# The .json sidecar next to the .glb (same name) carries what glTF cannot: the hemisphere/ambient light (made the
# world light), the flat sky card (what the camera sees behind the set), linear fog (mixed into every material by
# camera distance, as three.js does), the exposure and the lens. The engine posed everything; this only renders it.
import json
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
pos, opt = [], {}
i = 0
while i < len(argv):
    a = argv[i]
    if a.startswith('--'):
        k = a[2:]
        if k in ('gpu', 'no-fog'):
            opt[k] = True
        else:
            opt[k] = argv[i + 1]; i += 1
    else:
        pos.append(a)
    i += 1
if not pos:
    sys.exit('usage: render.py <shot@t.glb> [out.png] [--engine cycles|eevee] [--samples N] [--scale S] [--gpu]')
glb = os.path.abspath(pos[0])
engine = opt.get('engine', 'cycles').lower()
out = os.path.abspath(pos[1]) if len(pos) > 1 else glb[:-4] + f'.{engine}.png'
side = json.load(open(glb[:-4] + '.json'))
# three.js lights a Lambert surface with irradiance/pi: a hemisphere light of intensity I equals a Blender world of I/pi
K_WORLD, K_SUN, K_SPOT = float(opt.get('world-k', 1 / math.pi)), float(opt.get('sun-k', 1.0)), float(opt.get('spot-k', 1.0))
notes = []


def lin(hexstr):  # '#rrggbb' (sRGB) -> linear RGB
    h = hexstr.lstrip('#')
    c = [int(h[j:j + 2], 16) / 255 for j in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


# ---- a clean scene with the frame in it
bpy.ops.wm.read_factory_settings(use_empty=True)
try:
    bpy.ops.import_scene.gltf(filepath=glb, export_import_convert_lighting_mode='RAW')
except TypeError:
    bpy.ops.import_scene.gltf(filepath=glb)
    notes.append('importer has no lighting-mode option: light strengths may need --sun-k/--spot-k')
scene = bpy.context.scene

# ---- camera: the shot's lens, vertical fit (9:16)
cams = [o for o in scene.objects if o.type == 'CAMERA']
cam = next((o for o in cams if 'SHOT_CAMERA' in o.name or 'SHOT_CAMERA' in o.data.name), cams[0] if cams else None)
if cam is None:
    sys.exit('no camera in the file')
scene.camera = cam
cam.data.sensor_fit = 'VERTICAL'
cam.data.angle_y = math.radians(side['camera']['fov'])
cam.data.clip_start, cam.data.clip_end = side['camera'].get('near', 0.1), max(1000.0, side['camera'].get('far', 400))
scale = float(opt.get('scale', 1))
scene.render.resolution_x, scene.render.resolution_y = int(side['w'] * scale), int(side['h'] * scale)
scene.render.resolution_percentage = 100

# ---- lights: three.js units -> Blender (sun lux ~ W/m2 at this scale; point/spot candela -> watts x 4 pi)
for o in scene.objects:
    if o.type != 'LIGHT':
        continue
    L = o.data
    if L.type == 'SUN':
        L.energy *= K_SUN
        L.angle = math.radians(1.5)
    elif L.type in ('SPOT', 'POINT'):
        L.energy *= 4 * math.pi * K_SPOT
        L.shadow_soft_size = 0.15
for k, l in enumerate(x for x in side.get('lights', []) if x['type'] == 'area'):
    d = bpy.data.lights.new(f'area{k}', 'AREA')
    d.shape, d.size, d.size_y = 'RECTANGLE', l['width'], l['height']
    d.color = lin(l['color'])
    d.energy = l['intensity'] * l['width'] * l['height'] * math.pi * K_SPOT
    ob = bpy.data.objects.new(f'area{k}', d)
    x, y, z = l['pos']
    ob.location = (x, -z, y)
    import mathutils
    qx, qy, qz, qw = l['quat']
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = mathutils.Quaternion((math.cos(math.pi / 4), math.sin(math.pi / 4), 0, 0)) @ mathutils.Quaternion((qw, qx, qy, qz))
    scene.collection.objects.link(ob)

# ---- world: the hemisphere light as a sky/ground gradient; the camera sees the sky card
world = bpy.data.worlds.new('shot')
scene.world = world
world.use_nodes = True
nt = world.node_tree
nt.nodes.clear()
N = nt.nodes.new
hemi = next((x for x in side.get('lights', []) if x['type'] == 'hemi'), None)
amb = next((x for x in side.get('lights', []) if x['type'] == 'ambient'), None)
tc, sep, rng, ramp, light_bg = N('ShaderNodeTexCoord'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeMapRange'), N('ShaderNodeValToRGB'), N('ShaderNodeBackground')
nt.links.new(tc.outputs['Generated'], sep.inputs[0])
nt.links.new(sep.outputs['Z'], rng.inputs['Value'])
rng.inputs['From Min'].default_value, rng.inputs['From Max'].default_value = -1.0, 1.0
nt.links.new(rng.outputs['Result'], ramp.inputs['Fac'])
sky, ground = (lin(hemi['sky']), lin(hemi['ground'])) if hemi else ((lin(amb['color']),) * 2 if amb else ([0.3, 0.3, 0.3],) * 2)
e = ramp.color_ramp.elements
e[0].position, e[0].color = 0.45, (*ground, 1)
e[1].position, e[1].color = 0.55, (*sky, 1)
nt.links.new(ramp.outputs['Color'], light_bg.inputs['Color'])
light_bg.inputs['Strength'].default_value = K_WORLD * (hemi['intensity'] if hemi else amb['intensity'] if amb else 0.5)
outn = N('ShaderNodeOutputWorld')
sky_png = side.get('backgroundImage')
if sky_png and os.path.exists(os.path.join(os.path.dirname(glb), sky_png)):
    img = N('ShaderNodeTexImage')
    img.image = bpy.data.images.load(os.path.join(os.path.dirname(glb), sky_png))
    img.extension = 'EXTEND'
    cam_bg, path, mix = N('ShaderNodeBackground'), N('ShaderNodeLightPath'), N('ShaderNodeMixShader')
    nt.links.new(tc.outputs['Window'], img.inputs['Vector'])
    nt.links.new(img.outputs['Color'], cam_bg.inputs['Color'])
    nt.links.new(path.outputs['Is Camera Ray'], mix.inputs['Fac'])
    nt.links.new(light_bg.outputs['Background'], mix.inputs[1])
    nt.links.new(cam_bg.outputs['Background'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], outn.inputs['Surface'])
elif side.get('background') and side['background'] != 'texture':  # a flat colour behind the set (night)
    cam_bg, path, mix = N('ShaderNodeBackground'), N('ShaderNodeLightPath'), N('ShaderNodeMixShader')
    cam_bg.inputs['Color'].default_value = (*lin(side['background']), 1)
    nt.links.new(path.outputs['Is Camera Ray'], mix.inputs['Fac'])
    nt.links.new(light_bg.outputs['Background'], mix.inputs[1])
    nt.links.new(cam_bg.outputs['Background'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], outn.inputs['Surface'])
else:
    nt.links.new(light_bg.outputs['Background'], outn.inputs['Surface'])

# ---- fog: three.js fog (linear, or exp2 = 1 - e^-(density d)^2), mixed into each material by its distance from the
# camera, as three.js does (not on no-fog materials)
fog = side.get('fog')
if fog and not opt.get('no-fog'):
    fc = lin(fog['color'])
    for m in bpy.data.materials:
        if not m.use_nodes or m.name.split('.')[0].endswith('__nofog'):
            continue
        t = m.node_tree
        mo = next((n for n in t.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None)
        if mo is None or not mo.inputs['Surface'].is_linked:
            continue
        src = mo.inputs['Surface'].links[0].from_socket
        cd, em, mx = t.nodes.new('ShaderNodeCameraData'), t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeMixShader')
        if 'near' in fog:
            fac = t.nodes.new('ShaderNodeMapRange')
            t.links.new(cd.outputs['View Distance'], fac.inputs['Value'])
            fac.inputs['From Min'].default_value, fac.inputs['From Max'].default_value = fog['near'], fog['far']
            fac.clamp = True
            fac_out = fac.outputs['Result']
        else:
            def op(kind, a, b=None):
                n = t.nodes.new('ShaderNodeMath'); n.operation = kind
                for j, v in enumerate((a, b)):
                    if v is None:
                        continue
                    if isinstance(v, (int, float)):
                        n.inputs[j].default_value = v
                    else:
                        t.links.new(v, n.inputs[j])
                return n.outputs[0]
            x = op('MULTIPLY', cd.outputs['View Distance'], fog['density'])
            fac_out = op('SUBTRACT', 1.0, op('EXPONENT', op('MULTIPLY', op('MULTIPLY', x, x), -1.0)))
        em.inputs['Color'].default_value = (*fc, 1)
        t.links.new(fac_out, mx.inputs['Fac'])
        t.links.new(src, mx.inputs[1])
        t.links.new(em.outputs['Emission'], mx.inputs[2])
        t.links.new(mx.outputs['Shader'], mo.inputs['Surface'])

# ---- colour: exposure as the engine's, a filmic view transform
for v in (opt.get('view', 'AgX'), 'AgX', 'Filmic', 'Standard'):  # the list is dynamic: try in order
    try:
        scene.view_settings.view_transform = v
        break
    except TypeError:
        notes.append(f'view transform {v} not available')
scene.view_settings.look = 'None'
scene.view_settings.exposure = math.log2(side.get('exposure', 1.0))
if side.get('grade'):
    notes.append(f"the engine's colour grade '{side['grade']}' is not applied here")

# ---- engine
ids = [x.identifier for x in scene.render.bl_rna.properties['engine'].enum_items]
if engine == 'eevee':
    scene.render.engine = next(x for x in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE') if x in ids)
    ev = scene.eevee
    for k, v in (('taa_render_samples', int(opt.get('samples', 64))), ('use_raytracing', True), ('use_gtao', True), ('use_soft_shadows', True), ('use_shadows', True)):
        if hasattr(ev, k):
            setattr(ev, k, v)
else:
    scene.render.engine = 'CYCLES'
    cy = scene.cycles
    cy.samples = int(opt.get('samples', 64))
    cy.use_adaptive_sampling = True
    cy.use_denoising = True
    cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces, cy.transparent_max_bounces = 8, 3, 3, 16
    cy.caustics_reflective = cy.caustics_refractive = False
    cy.device = 'CPU'
    if opt.get('gpu'):
        prefs = bpy.context.preferences.addons['cycles'].preferences
        for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
            try:
                prefs.compute_device_type = kind
                prefs.get_devices()
                devs = [d for d in prefs.devices if d.type == kind]
                if devs:
                    for d in devs:
                        d.use = True
                    cy.device = 'GPU'
                    break
            except Exception:
                continue
        if cy.device != 'GPU':
            notes.append('no GPU found: rendered on the CPU')

scene.render.film_transparent = False
if out.lower().endswith('.exr'):  # linear light, no view transform: the engine's post finishes it (composite.ts)
    scene.render.image_settings.file_format = 'OPEN_EXR'
    scene.render.image_settings.color_depth = '16'
    scene.render.image_settings.exr_codec = 'ZIP'
    scene.render.image_settings.color_mode = 'RGB'
else:
    scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print(f'  ok   {os.path.basename(out)}  ({scene.render.engine}, {scene.render.resolution_x}x{scene.render.resolution_y})')
for n in notes:
    print(f'  note {n}')
