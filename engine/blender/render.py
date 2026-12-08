# Render one frame exported by engine/blender/export.ts in Blender (Cycles or EEVEE).
#   blender -b -P engine/blender/render.py -- <shot@t.glb> [out.png] [--engine cycles|eevee] [--samples 64] [--scale 1]
#           [--gpu] [--view AgX] [--world-k 0.318] [--sun-k 1] [--spot-k 1] [--no-fog]
#   a whole shot (export.ts --anim):  render.py <shot>.anim.glb [frames-dir] [--frames 0-53] [--blur] [--png] [--blend f.blend]
#           every frame to <frames-dir>/0000.exr ... (default <shot>.anim.frames/); frames already there are kept, so an
#           interrupted render picks up where it stopped; --blur turns on motion blur where the engine blurs (fast moves)
#   or, with Blender's Python module (pip bpy):  python engine/blender/render.py <shot@t.glb> ...
# An .exr output is linear light for engine/blender/composite.ts (the engine's own glow, grade, grain and vignette);
# a .png output is a finished picture through Blender's view transform.
# The .json sidecar next to the .glb (same name) carries what glTF cannot: the hemisphere/ambient light (made the
# world light), the flat sky card (what the camera sees behind the set), linear fog (mixed into every material by
# camera distance, as three.js does), the exposure and the lens. The engine posed everything; this only renders it.
import json
import math
import os
import re
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
pos, opt = [], {}
i = 0
while i < len(argv):
    a = argv[i]
    if a.startswith('--'):
        k = a[2:]
        if k in ('gpu', 'no-fog', 'blur', 'png', 'force'):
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
side = json.load(open(glb[:-4] + '.json'))
anim = side.get('anim')
out = os.path.abspath(pos[1]) if len(pos) > 1 else glb[:-4] + ('.frames' if anim else f'.{engine}.png')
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
    if l.get('nid') is not None:
        ob['bl'] = l['nid']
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
        if not m.use_nodes or re.sub(r'\.\d{3}$', '', m.name).endswith('__nofog'):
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


def set_format(path):
    if path.lower().endswith('.exr'):  # linear light, no view transform: the engine's post finishes it (composite.ts)
        scene.render.image_settings.file_format = 'OPEN_EXR'
        scene.render.image_settings.color_depth = '16'
        scene.render.image_settings.exr_codec = 'ZIP'
        scene.render.image_settings.color_mode = 'RGB'
    else:
        scene.render.image_settings.file_format = 'PNG'


if not anim:
    set_format(out)
    scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print(f'  ok   {os.path.basename(out)}  ({scene.render.engine}, {scene.render.resolution_x}x{scene.render.resolution_y})')
    for n in notes:
        print(f'  note {n}')
    sys.exit(0)

# ---- a whole shot: key what the engine moved, frame by frame (the engine's frame i is Blender's frame i + 1)
import time
import mathutils

Cm = mathutils.Matrix.Rotation(math.pi / 2, 4, 'X')  # three.js Y-up -> Blender Z-up, as the importer converts
Ci = Cm.inverted()
by = {}
for o in scene.objects:
    if 'bl' in o.keys():
        by.setdefault(int(o['bl']), o)
for o in [o for o in scene.objects if o.get('bl') == -1]:  # material proxies: keep the face decals they carried
    for sl in o.material_slots:
        if sl.material:
            sl.material.use_fake_user = True
    bpy.data.objects.remove(o, do_unlink=True)
mats = {}
for m in bpy.data.materials:
    mm = re.match(r'm(\d+)\|', m.name)
    if mm:
        mats[int(mm.group(1))] = m
F = anim['frames']
scene.render.fps = int(round(anim['fps']))
scene.frame_start, scene.frame_end = 1, F
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'


def M(e):  # three.js column-major 4x4
    return mathutils.Matrix(((e[0], e[4], e[8], e[12]), (e[1], e[5], e[9], e[13]), (e[2], e[6], e[10], e[14]), (e[3], e[7], e[11], e[15])))


# everything that moves, and everything under it, is taken out of its parent where it stands and keyed in world space
moving = {int(k): v for k, v in anim.get('nodes', {}).items()}
loose = set()
for k in moving:
    if k in by:
        loose.add(by[k])
        loose.update(by[k].children_recursive)
for o in loose:
    mw = o.matrix_world.copy()
    o.parent = None
    o.matrix_world = mw
t_key = time.time()
for k, track in moving.items():
    o = by.get(k)
    if o is None:
        notes.append(f'node {k} moves but is not in the file')
        continue
    o.rotation_mode = 'QUATERNION'
    camlike = o.type in ('CAMERA', 'LIGHT')  # their own axes are not converted, only where they are
    prev = None
    for f, e in enumerate(track):
        W = Cm @ M(e) if camlike else Cm @ M(e) @ Ci
        loc, rot, sc = W.decompose()
        if prev is not None:
            rot.make_compatible(prev)
        prev = rot
        o.location, o.rotation_quaternion, o.scale = loc, rot, sc
        for dp in ('location', 'rotation_quaternion', 'scale'):
            o.keyframe_insert(dp, frame=f + 1)
for k, v in anim.get('vis', {}).items():
    o = by.get(int(k))
    for f, x in enumerate(v):
        if o is not None and (f == 0 or x != v[f - 1]):
            o.hide_render = not x
            o.keyframe_insert('hide_render', frame=f + 1)
# lights: strength and colour per frame, at the same conversion the frame-0 light got
hemi_nid = hemi.get('nid') if hemi else None
for k, tr in anim.get('lights', {}).items():
    k = int(k)
    if k == hemi_nid:
        sock = light_bg.inputs['Strength']
        for f, (inten, col, gcol) in enumerate(tr):
            sock.default_value = K_WORLD * inten
            sock.keyframe_insert('default_value', frame=f + 1)
        continue
    o = by.get(k)
    if o is None or o.type != 'LIGHT':
        continue
    L = o.data
    i0 = tr[0][0]
    if i0 > 1e-9:
        fac = L.energy / i0
    elif L.type == 'SUN':
        fac = K_SUN
    elif L.type == 'AREA':
        fac = L.size * L.size_y * math.pi * K_SPOT
    else:
        fac = 4 * math.pi * K_SPOT
    for f, (inten, col, gcol) in enumerate(tr):
        L.energy = inten * fac
        L.keyframe_insert('energy', frame=f + 1)
        if col:
            L.color = lin(col)
            L.keyframe_insert('color', frame=f + 1)
if anim.get('fov'):
    for f, fov in enumerate(anim['fov']):
        cam.data.angle_y = math.radians(fov)
        cam.data.keyframe_insert('lens', frame=f + 1)
# materials whose colour, glow or opacity changes (a flickering lamp): 'color|emissive|emissiveIntensity|opacity|visible'
for j, sigs in anim.get('matprops', {}).items():
    m = mats.get(int(j))
    bsdf = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m and m.use_nodes else None
    if bsdf is None:
        notes.append(f'material {j} changes but has no Principled BSDF: kept as frame 0')
        continue
    ec, es, bc, al = bsdf.inputs['Emission Color'], bsdf.inputs['Emission Strength'], bsdf.inputs['Base Color'], bsdf.inputs['Alpha']
    s0 = next((x for x in sigs if x), None).split('|')
    ei0, es0 = float(s0[2]) if s0[2] not in ('', 'null') else None, es.default_value
    for f, sg in enumerate(sigs):
        if not sg:
            continue
        col, emi, ei, op, _vis = sg.split('|')
        if emi and ei not in ('', 'null'):
            if not ec.is_linked:
                ec.default_value = (*lin(emi), 1)
                ec.keyframe_insert('default_value', frame=f + 1)
                es.default_value = float(ei)
            elif ei0:
                es.default_value = es0 * float(ei) / ei0
            es.keyframe_insert('default_value', frame=f + 1)
        if col and not bc.is_linked:
            bc.default_value = (*lin(col), 1)
            bc.keyframe_insert('default_value', frame=f + 1)
        if op not in ('', 'null') and not al.is_linked:
            al.default_value = float(op)
            al.keyframe_insert('default_value', frame=f + 1)
# face-decal swaps (expressions, blinks): set per frame on the object, not the shared mesh
swaps = {int(k): v for k, v in anim.get('swaps', {}).items() if int(k) in by}
for k in swaps:
    for sl in by[k].material_slots:
        sl.link = 'OBJECT'


def apply_swaps(f):
    for k, keys in swaps.items():
        idx = [int(x) for x in keys[f].split(',')]
        for j, sl in enumerate(by[k].material_slots):
            if j < len(idx) and idx[j] in mats:
                sl.material = mats[idx[j]]


# point sprites (dust motes, embers): rendered as tiny glowing spheres (a point cloud) the size three draws them
pts = {}
for k, P in anim.get('points', {}).items():
    o = by.get(int(k))
    if o is None or o.type != 'MESH':
        continue
    r = 0.5 * P['size'] * math.tan(math.radians(side['camera']['fov']) / 2) if P.get('atten', True) else 0.01
    em = bpy.data.materials.new(f'sprite{k}')
    em.use_nodes = True
    nt2 = em.node_tree
    nt2.nodes.clear()
    at, emn, mo = nt2.nodes.new('ShaderNodeAttribute'), nt2.nodes.new('ShaderNodeEmission'), nt2.nodes.new('ShaderNodeOutputMaterial')
    at.attribute_type, at.attribute_name = 'GEOMETRY', 'Color'
    if o.data.attributes.get('Color') is not None:
        nt2.links.new(at.outputs['Color'], emn.inputs['Color'])
    nt2.links.new(emn.outputs['Emission'], mo.inputs['Surface'])
    g = bpy.data.node_groups.new(f'sprites{k}', 'GeometryNodeTree')
    g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    gi, go = g.nodes.new('NodeGroupInput'), g.nodes.new('NodeGroupOutput')
    m2p, sm = g.nodes.new('GeometryNodeMeshToPoints'), g.nodes.new('GeometryNodeSetMaterial')
    m2p.inputs['Radius'].default_value = r
    sm.inputs['Material'].default_value = em
    g.links.new(gi.outputs[0], m2p.inputs['Mesh'])
    g.links.new(m2p.outputs['Points'], sm.inputs['Geometry'])
    g.links.new(sm.outputs['Geometry'], go.inputs[0])
    o.modifiers.new('sprites', 'NODES').node_group = g
    o.visible_shadow = False
    pts[o] = P


def apply_points(f):
    for o, P in pts.items():
        if 'pos' in P:
            p = P['pos'][f]
            co = [0.0] * len(p)
            co[0::3], co[1::3], co[2::3] = p[0::3], [-z for z in p[2::3]], p[1::3]
            o.data.vertices.foreach_set('co', co)
        if 'col' in P and o.data.attributes.get('Color') is not None:
            c = P['col'][f]
            rgba = []
            for q in range(0, len(c), 3):
                rgba += [c[q], c[q + 1], c[q + 2], 1.0]
            a = o.data.attributes['Color']
            a.data.foreach_set('color', rgba[:4 * len(a.data)])
        o.data.update()


print(f'  keys {len(moving)} moving, {len(anim.get("vis", {}))} shown/hidden, {len(anim.get("lights", {}))} lights, '
      f'{len(anim.get("matprops", {}))} materials, {len(swaps)} decal swaps, {len(pts)} sprite sets ({time.time() - t_key:.1f} s)')
if opt.get('blend'):
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(opt['blend']))
    print(f'  saved {opt["blend"]} (decal swaps and drifting sprites are applied by this script per frame, not stored in it)')

a, b = 0, F - 1
if opt.get('frames'):
    lo, _, hi = opt['frames'].partition('-')
    a, b = max(0, int(lo)), min(F - 1, int(hi or lo))
os.makedirs(out, exist_ok=True)
ext = '.png' if opt.get('png') else '.exr'
set_format('x' + ext)
scene.render.use_persistent_data = True
blur = bool(opt.get('blur'))
scene.render.motion_blur_shutter = 0.5
sub = anim.get('subframes') or [1] * F
t_all, done = time.time(), 0
for f in range(a, b + 1):
    path = os.path.join(out, f'{f:04d}{ext}')
    if os.path.exists(path) and not opt.get('force'):
        continue
    scene.frame_set(f + 1)
    apply_swaps(f)
    apply_points(f)
    scene.render.use_motion_blur = blur and sub[f] > 1
    scene.render.filepath = path
    t1 = time.time()
    bpy.ops.render.render(write_still=True)
    done += 1
    print(f'  frame {f:4d}/{F - 1}  {time.time() - t1:5.1f} s', flush=True)
print(f'  ok   {done} frames in {time.time() - t_all:.0f} s -> {out}  ({scene.render.engine}, {scene.render.resolution_x}x{scene.render.resolution_y})')
for n in notes:
    print(f'  note {n}')
