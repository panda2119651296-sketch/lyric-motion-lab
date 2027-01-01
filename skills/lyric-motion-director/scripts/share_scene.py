"""Build the silent SHARE teaching scene, including real fork and tomato geometry.
Run with Blender in background factory mode. All paths come from explicit arguments.
"""
import argparse
import csv
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

pi = math.pi
sin, cos = math.sin, math.cos


def arguments():
    if not bpy.app.background or '--factory-startup' not in sys.argv or '--' not in sys.argv:
        raise RuntimeError('Run this lesson in a new background process with --factory-startup.')
    ap = argparse.ArgumentParser()
    ap.add_argument('project', type=Path)
    ap.add_argument('out', type=Path)
    ap.add_argument('--delay', type=int, default=7, choices=range(25), metavar='0..24')
    ap.add_argument('--size', type=int, default=360)
    ap.add_argument('--samples', type=int, default=8)
    ap.add_argument('--render', help='0:240 for all frames, or comma-separated frame numbers')
    ap.add_argument('--clean', action='store_true', help='Hide the headline in the rendered take')
    args = ap.parse_args(sys.argv[sys.argv.index('--') + 1:])
    args.project = args.project.resolve()
    args.out = args.out.resolve()
    if not 128 <= args.size <= 4096 or not 1 <= args.samples <= 128:
        ap.error('Use a size between 128 and 4096 and 1–128 samples.')
    if args.out.exists():
        ap.error('Use a fresh output directory.')
    meta = json.loads((args.project / 'project.json').read_text('utf-8'))
    if (meta.get('exercise'), meta['frames'], meta['fps'], meta['audio']) != ('share-v1', 240, '60', None):
        ap.error('This scene belongs to the silent four-second SHARE exercise.')
    seq = []
    if args.render:
        if ':' in args.render:
            start, end = map(int, args.render.split(':'))
            seq = list(range(start, end))
        else:
            seq = list(map(int, args.render.split(',')))
        if not seq or sorted(set(seq)) != seq or seq[0] < 0 or seq[-1] >= 240:
            ap.error('Use ascending frames within [0,240).')
    return args, seq


def table(name):
    with (args.project / (name + '.csv')).open(encoding='utf-8-sig', newline='') as h:
        return list(csv.DictReader(h))


def linear(code):
    def convert(v):
        v = v / 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return [convert(int(code[i:i+2], 16)) for i in (0, 2, 4)] + [1.0]


def material(name, code, shadow=None):
    """Colour managed spot inks. A face's normal selects the side ink."""
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = linear(code)
    if mat.node_tree is None:
        mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    def node(kind, x, y):
        n = tree.nodes.new('ShaderNode' + kind)
        n.location = (x, y)
        return n
    def link(a, b):
        tree.links.new(a, b)
    out = node('OutputMaterial', 350, 0)
    emit = node('Emission', 100, 0)
    emit.name = 'Ink'
    emit.inputs[0].default_value = linear(code)
    link(emit.outputs[0], out.inputs[0])
    if shadow:
        geo = node('NewGeometry', -770, 0)
        light = node('VectorMath', -560, 0)
        light.operation = 'DOT_PRODUCT'
        light.inputs[1].default_value = (-0.42, 0.42, 0.8)
        link(geo.outputs['Normal'], light.inputs[0])
        ramp = node('ValToRGB', -280, 0)
        ramp.color_ramp.interpolation = 'EASE'
        for e, pos, ink in zip(ramp.color_ramp.elements, [0.02, 0.66], [shadow, code]):
            e.position, e.color = pos, linear(ink)
        link(light.outputs['Value'], ramp.inputs[0])
        link(ramp.outputs[0], emit.inputs[0])
    if name in {'Red', 'Burgundy', 'Bottle green'}:
        # Screen coordinates keep the paper grain and screen pitch fixed.
        uv = node('TexCoord', -1300, -460)
        mix = node('MixRGB', -160, -420)
        mix.blend_type = 'MULTIPLY'
        socket = emit.inputs[0]
        if socket.links:
            old = socket.links[0].from_socket
            link(old, mix.inputs[1])
        else:
            mix.inputs[1].default_value = linear(code)
        if name == 'Bottle green':
            grain = node('TexNoise', -790, -450)
            grain.noise_dimensions = '2D'
            grain.inputs['Scale'].default_value = 174
            grain.inputs['Detail'].default_value = 1.0
            link(uv.outputs['Window'], grain.inputs['Vector'])
            link(grain.outputs['Fac'], mix.inputs[2])
            mix.inputs[0].default_value = .133
        else:
            scale = node('VectorMath', -1050, -450)
            scale.operation = 'MULTIPLY'
            scale.inputs[1].default_value = (73, 73, 0)
            link(uv.outputs['Window'], scale.inputs[0])
            grid = node('VectorMath', -830, -450)
            grid.operation = 'FRACTION'
            link(scale.outputs[0], grid.inputs[0])
            radius = node('VectorMath', -620, -450)
            radius.operation = 'DISTANCE'
            radius.inputs[1].default_value = (.5, .5, 0)
            link(grid.outputs[0], radius.inputs[0])
            dot = node('Math', -410, -450)
            dot.operation = 'LESS_THAN'
            dot.inputs[1].default_value = .22
            link(radius.outputs['Value'], dot.inputs[0])
            link(dot.outputs[0], mix.inputs[0])
            mix.inputs[2].default_value = (.70,.51,.51,1.)
        link(mix.outputs[0], socket)
    return mat


def group(name, parent=None):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = 'PLAIN_AXES'
    obj.empty_display_size = 0.22
    obj.parent = parent
    scene.collection.objects.link(obj)
    return obj


def mesh(name, points, faces, mat, parent=None, bevel=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata(points, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new('Rolled edge', 'BEVEL')
        mod.width, mod.segments = bevel, 3
    return obj


def prism(name, outline, z, height, mat, parent=None, bevel=0):
    n = len(outline)
    area = sum(x * outline[(i+1) % n][1] - y * outline[(i+1) % n][0]
               for i, (x, y) in enumerate(outline))
    if area < 0:
        outline = outline[::-1]
    vertices = [(x, y, z + dz) for dz in [0, height] for x, y in outline]
    faces = [list(reversed(range(n))), list(range(n, n*2))]
    for i in range(n):
        j = (i+1) % n
        faces.append((i, j, j+n, i+n))
    return mesh(name, vertices, faces, mat, parent, bevel)


def circle(r, n=96):
    return [(r*cos(i*2*pi/n), r*sin(i*2*pi/n)) for i in range(n)]


def arc(name, r, start, span, weight, z, mat, parent):
    count = max(12, int(32 * span))
    verts = []
    for i in range(count+1):
        a = start + span*i/count
        for d in (r-weight/2, r+weight/2):
            verts.append((d*cos(a), d*sin(a), z))
    return mesh(name, verts, [(i, i+1, i+3, i+2) for i in range(0, count*2, 2)], mat, parent)


def point(r, angle):
    return (r*cos(angle), r*sin(angle))


def oval(x, y, rx, ry, angle, n=24):
    return [(x+rx*u*cos(angle)-ry*v*sin(angle), y+rx*u*sin(angle)+ry*v*cos(angle))
            for u, v in circle(1, n)]


def make_fork(body, side):
    # Four tines lie under the fruit. Both use the same support plane at z=0.
    support = group('Fork', body)
    support.rotation_euler.z = 0 if side < 0 else pi
    outline = [(-5.4, -.28), (-3.07, -.17), (-2.85, -.25), (-2.63, -.53),
               (-2.48, -.59), (-2.26, -.59), (-2.26, .59), (-2.48, .59),
               (-2.63, .53), (-2.85, .25), (-3.07, .17), (-5.4, .28)]
    prism('Handle', outline, -.17, .16, pearl, support, .056)
    for y in [-.48, -.16, .16, .48]:
        tine = [(-2.33, y-.105), (.28, y-.085), (.55, y), (.28, y+.085), (-2.33, y+.105)]
        prism('Tine', tine, -.136, .136, pearl, support, .032)
    prism('Inlay', [(-5.1, .02), (-2.85, .02), (-3, .07), (-5.1, .12)],
          -.01, .012, ochre, support)


def make_slice(root, side):
    fruit = group('Slice', root)
    # Lathed profile, with a flat support point and a rounded skin.
    n = 96
    profile = [(.45, 0), (.91, .06), (1.26, .18), (1.52, .37),
               (1.63, .54), (1.67, .70), (1.65, .795), (1.59, .82)]
    verts = [(x, y, z) for r,z in profile for x,y in circle(r, n)]
    faces = []
    for j in range(len(profile)-1):
        for i in range(n):
            k, l = j*n+i, j*n+(i+1)%n
            faces.append((k, l, l+n, k+n))
    faces += [list(reversed(range(n))), list(range(len(verts)-n, len(verts)))]
    mesh('Tomato skin', verts, faces, skin, fruit)
    prism('Cut plane', circle(1.593), .817, .024, pulp, fruit, .009)
    arc('Gloss', 1.608, 1.8, .91, .031, .851, pearl, fruit)
    arc('Rind', 1.49, 0, 2*pi, .046, .85, gold, fruit)
    prism('Flesh', circle(1.427), .843, .025, coral, fruit)
    count = 7
    for i in range(count):
        a = 2*pi*i/count + side*.14
        # Build a rounded triangular seed pocket along each radius.
        edge = [point(r, a+t) for r,t in [
            (.37, -.01), (.43,-.135), (.84,-.27), (1.07,-.32), (1.19,-.30),
            (1.265,-.2), (1.29,0), (1.265,.2), (1.19,.30), (1.07,.32),
            (.84,.27), (.43,.135), (.37,.01)]]
        prism('Seed chamber', edge, .867, .009, burgundy, fruit, .004)
        for j in [-1, 0, 1]:
            ang = a + j*.174
            x, y = point(.98 + (.11 if j == 0 else -.035) + .05*sin(i*17+j), ang)
            prism('Pip', oval(x,y,.119,.054,ang+j*.33), .877, .034, gold, fruit, .013)
        x, y = point(.605, a+.028)
        prism('Pip', oval(x,y,.062,.036,a-.3), .877, .019, honey, fruit, .007)
        for rr in [.87,1.09,1.31]:
            x, y = point(rr, a+pi/count)
            prism('Screen dot', oval(x,y,.024,.024,0,8), .869, .004, pulp, fruit)
        arc('Outer ink', 1.355, a-.25, .45, .018, .877, pulp, fruit)
    star = [point(.22 if j % 2 else .49, (j+.9)*pi/count+side*.14) for j in range(count*2)]
    prism('Core', star, .877, .018, pulp, fruit, .007)
    prism('Centre', circle(.123,32), .896, .01, honey, fruit)
    if side < 0:
        for a in [1.5, 1.94, 2.5, 2.96]:
            tip = [(-.72 + r*cos(a), 1.11 + r*sin(a)) for r in [0,.98]]
            pt = (-.72+.48*cos(a), 1.11+.48*sin(a))
            b = [tip[0],(pt[0]-.17*sin(a),pt[1]+.17*cos(a)),tip[1],
                 (pt[0]+.14*sin(a),pt[1]-.14*cos(a))]
            prism('Calyx', b, .31, .124, leaf, fruit, .024)
    for j in range(3):
        start = .25 if side>0 else pi+.35
        for t in [0,pi]:
            arc('Record groove', 1.76+j*.067, start+t, 1.01-j*.088, .019,
                .755, honey if j==0 else gold, fruit)
    return fruit

# Hand-cut capitals on a 64 by 100 grid. Alternate contours cut counters.
LETTER = {
    'O': '0,13 13,0 51,0 64,13 64,87 51,100 13,100 0,87 / 23,20 23,80 41,80 41,20',
    'N': '0,0 23,0 21,52 43,0 64,0 64,100 41,100 43,48 21,100 0,100',
    'E': '0,0 63,0 63,21 24,21 24,39 57,39 57,60 24,60 24,79 63,79 63,100 0,100',
    'A': '0,0 16,100 48,100 64,0 41,0 39,18 25,18 23,0 / 27,36 37,36 32,78',
    'C': '0,13 13,0 51,0 64,13 64,39 40,39 40,21 24,21 24,79 40,79 40,61 64,61 64,88 51,100 13,100 0,87',
    'H': '0,0 24,0 24,40 40,40 40,0 64,0 64,100 40,100 40,61 24,61 24,100 0,100',
    'Y': '20,0 44,0 44,35 66,100 41,100 32,59 23,100 -2,100 20,35',
    'U': '0,13 13,0 51,0 64,13 64,100 40,100 40,21 24,21 24,100 0,100',
    'R': '0,0 23,0 23,37 29,37 41,0 65,0 51,42 63,54 63,88 51,100 0,100 / 23,58 23,80 40,80 40,58',
    'T': '20,0 44,0 44,79 65,79 65,100 -1,100 -1,79 20,79',
    'S': '0,13 13,0 51,0 64,13 64,50 53,61 24,61 24,80 40,80 40,69 63,69 63,88 51,100 13,100 0,87 0,53 12,41 40,41 40,20 24,20 24,32 0,32',
}


def add_title(line, words):
    text = line['text']
    first, end = int(line['in_f']), int(line['out_f'])
    assert ' '.join(w['token'] for w in words) == text
    width = sum(72 if c != ' ' else 29 for c in text) - 8
    scale = min(.0175, 8.32 / width)
    x = -width/2
    for w in words:
        tag = w['word_id']
        mat = material('Ink '+tag, '85b79b')
        socket = mat.node_tree.nodes['Ink'].inputs['Color']
        at = int(w['ink_f'])
        for f, code in [(at-1,'85b79b'), (at,'fff1c5')]:
            socket.default_value = linear(code)
            socket.keyframe_insert(data_path='default_value', frame=f)
        data = bpy.data.curves.new(tag, 'CURVE')
        data.dimensions = '2D'
        data.fill_mode = 'BOTH'
        data.extrude = .035
        for ch in w['token']:
            for path in LETTER[ch].split('/'):
                pairs = [tuple(map(int,v.split(','))) for v in path.split()]
                contour = data.splines.new('POLY')
                contour.points.add(len(pairs)-1)
                for pt, (a,b) in zip(contour.points, pairs):
                    pt.co = ((x+a)*scale, 3.36+(b-50)*scale, 0, 1)
                contour.use_cyclic_u = True
            x += 72
        x += 29
        obj = bpy.data.objects.new(tag+' '+w['token'], data)
        scene.collection.objects.link(obj)
        data.materials.append(mat)
        obj['ink_frame'] = at
        states = [(first-1,True), (first,False), (end-1,False), (end,True)]
        for f, hidden in states:
            obj.hide_render = hidden or args.clean
            obj.hide_viewport = hidden or args.clean
            obj.keyframe_insert(data_path='hide_render', frame=f)
            obj.keyframe_insert(data_path='hide_viewport', frame=f)


def ease(f, a, b):
    u = min(1.,max(0., (f-a)/(b-a)))
    return u**3 * (10-15*u+6*u*u)


def animate(body, side, wait):
    for f in range(240):
        pull = ease(f,24,84)
        answer = ease(f,117+wait,178+.4*wait)
        give = ease(f,164+.4*wait,184+.4*wait) - ease(f,185+.4*wait,218+.4*wait)
        spread = pull - answer - .037*give
        wrist = .13*spread + .095*sin(pi*answer)
        body.location = (side*(1.609+.9*spread), -.89-side*(.50-.22*spread),
                         .105+.11*spread+.16*sin(pi*answer))
        body.rotation_euler = (.045+spread*.04, side*(.205+wrist*.35), -.215-side*wrist)
        body.keyframe_insert(data_path='location', frame=f)
        body.keyframe_insert(data_path='rotation_euler', frame=f)


def build():
    global scene, pearl, skin, pulp, coral, honey, gold, burgundy, leaf, ochre
    scene = bpy.context.scene
    scene.name = 'SHARE / right delay %02d' % args.delay
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = args.samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 0
    scene.cycles.use_adaptive_sampling = False
    for prop in scene.render.bl_rna.properties:
        if prop.identifier.startswith('use_stamp') and prop.type == 'BOOLEAN':
            setattr(scene.render, prop.identifier, False)
    scene.cycles.seed = 84
    scene.cycles.use_animated_seed = False
    scene.render.use_persistent_data = True
    scene.view_settings.view_transform = 'Standard'
    scene.render.resolution_x = scene.render.resolution_y = args.size
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.fps = 60
    scene.frame_start, scene.frame_end = 0, 239
    scene.render.filepath = '//frames/####'
    camera = bpy.data.cameras.new('Tabletop lens')
    camera.lens = 79.2
    scene.camera = bpy.data.objects.new('Overhead', camera)
    scene.collection.objects.link(scene.camera)
    scene.camera.location = (0,-22*sin(.16),22*cos(.16))
    scene.camera.rotation_euler = (.16,0,0)
    bg = material('Bottle green','003f35')
    prism('Table', [(-8,-8),(8,-8),(8,8),(-8,8)], -4.0, .1, bg)
    pearl = material('Cream','fff2c5','b68946')
    skin = material('Skin','fd301a','991727')
    coral = material('Red','ec311d','ad0818')
    pulp = material('Apricot','ff7632','ee3415')
    honey = material('Honey','fff1a0')
    gold = material('Gold','ffcc42','d04a1c')
    burgundy = material('Burgundy','af0c21','7d1520')
    leaf = material('Green','acc723','4b7827')
    ochre = material('Ochre','eda433')
    for side in [-1,1]:
        obj = group('Left / Lead' if side<0 else 'Right / Answer')
        wait = args.delay if side>0 else 0
        obj['delay_frames'] = wait
        make_fork(obj,side)
        make_slice(obj,side)
        animate(obj,side,wait)
    words = table('words')
    for line in table('lines'):
        add_title(line, [w for w in words if w['line_id']==line['line_id']])
    for e in table('events'):
        scene.timeline_markers.new(e['event_id']+' / '+e['kind'],frame=int(e['frame']))
    scene.timeline_markers.new('Right starts',frame=117+args.delay)
    scene.frame_set(0)


if __name__ == '__main__':
    args, frames = arguments()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    args.out.mkdir(parents=True, exist_ok=False)
    (args.out/'frames').mkdir()
    bpy.ops.wm.save_as_mainfile(filepath=str(args.out/'share.blend'), compress=True)
    # This log is a scene evaluation, not a measurement of screen legibility.
    with (args.out/'motion.csv').open('w', newline='', encoding='utf-8') as h:
        log = csv.writer(h)
        log.writerow(['frame','left_x','right_x','visible_words','ink_words'])
        titles = [obj for obj in scene.objects if 'ink_frame' in obj]
        for f in range(240):
            scene.frame_set(f)
            visible = [obj for obj in titles if not obj.hide_render]
            drawn = [obj for obj in visible if obj.data.materials[0].node_tree.nodes[
                'Ink'].inputs['Color'].default_value[0] > .9]
            ids = lambda items: ' '.join(sorted(obj.name.split()[0] for obj in items))
            log.writerow([f, scene.objects['Left / Lead'].location.x,
                         scene.objects['Right / Answer'].location.x, ids(visible), ids(drawn)])
    print('Saved', scene.name, len(scene.objects), 'objects', flush=True)
    if frames and frames == list(range(frames[0], frames[-1]+1)):
        scene.frame_start, scene.frame_end = frames[0], frames[-1]
        bpy.ops.render.render(animation=True)
    else:
        for f in frames:
            scene.frame_set(f)
            scene.render.filepath = str(args.out/'frames'/('%04d.png' % f))
            bpy.ops.render.render(write_still=True)
    if any(not (args.out/'frames'/('%04d.png' % f)).exists() for f in frames):
        raise RuntimeError('Rendering did not produce every requested frame.')
