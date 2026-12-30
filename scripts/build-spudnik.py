"""Generate the original Spudnik geometry for GLB and Spline import with Blender."""
import argparse
from math import atan2, cos, pi, sin, sqrt
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
import numpy as np

parser = argparse.ArgumentParser()
parser.add_argument('--glb', required=True)
parser.add_argument('--blend')
parser.add_argument('--fbx')
parser.add_argument('--crust', default='public/tot-body.webp')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
rng = Random(987214)
bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name, color, roughness=.56, emission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    if emission:
        shader.inputs['Emission Color'].default_value = (*color, 1)
        shader.inputs['Emission Strength'].default_value = emission
    return mat

def mesh(name, verts, faces, mats, indexes=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    for mat in mats:
        data.materials.append(mat)
    for i, polygon in enumerate(data.polygons):
        polygon.use_smooth = True
        if indexes:
            polygon.material_index = indexes[i]
    return obj

def crust_surface():
    image = bpy.data.images.load(str(Path(args.crust).resolve()))
    columns, rows = image.size
    source = np.empty(columns * rows * 4, dtype=np.float32)
    image.pixels.foreach_get(source)
    source = source.reshape(rows, columns, 4)
    side = 512
    canvas = np.ones((side, side, 4), dtype=np.float32)
    horizontal = np.arange(side) / side
    # Keep the actual fried shreds from the original texture on the front,
    # continuing the same grain around the sides without a visible seam.
    sample = .50 + np.sin((horizontal - .50) * 2*pi)*.37
    for row in range(side):
        v = row/(side-1)
        u = np.clip(sample + .019*sin(5*pi*v), .10, .90)
        color_row = min(rows-1, round((.035 + .92*v)*(rows-1)))
        pixels = source[color_row, (u*(columns-1)).astype(int)]
        for _ in range(6):
            uncovered = pixels[:,3] < .96
            if not uncovered.any():
                break
            u[uncovered] = .50 + (u[uncovered]-.50)*.77
            pixels = source[color_row, (u*(columns-1)).astype(int)]
        canvas[row,:,:3] = pixels[:,:3]
    image = bpy.data.images.new('Crispy shredded-potato color map', width=side, height=side, alpha=False)
    image.pixels.foreach_set(canvas.ravel())
    image.pack()
    mat = material('Golden fried potato', (.55, .18, .041), .76)
    nodes = mat.node_tree.nodes
    texture = nodes.new('ShaderNodeTexImage')
    texture.image = image
    mat.node_tree.links.new(texture.outputs['Color'], nodes.get('Principled BSDF').inputs['Base Color'])
    return mat

def cylindrical_uv(obj):
    data = obj.data
    uv = data.uv_layers.new(name='Crisp crust')
    for polygon in data.polygons:
        points = [data.vertices[data.loops[i].vertex_index].co for i in polygon.loop_indices]
        u = [((atan2(pt.y, pt.x) + 1.5*pi)/(2*pi))%1 for pt in points]
        if max(u)-min(u) > .5:
            u = [value + (1 if value < .5 else 0) for value in u]
        for i, value, point in zip(polygon.loop_indices, u, points):
            uv.data[i].uv = (value, max(.012, min(.988, (point.z+1)/2)))

def oval(name, pos, size, mat, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=pos)
    obj = bpy.context.object
    obj.name = name
    obj.scale = size
    if parent:
        obj.parent = parent
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj

def tube(name, points, width, mat):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    spline = curve.splines.new('BEZIER')
    spline.bezier_points.add(len(points)-1)
    for point, value in zip(spline.bezier_points, points):
        point.co = value
        point.handle_left_type = point.handle_right_type = 'AUTO'
    curve.bevel_depth = width
    curve.resolution_u = 7
    curve.bevel_resolution = 2
    curve.resolution_u = 8
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj

# Radius and height of the rounded outer crust, from the low flat end up.
profile = [(0.02, -.99), (.36, -1.00), (.55, -.99), (.65, -.95), (.73, -.88), (.77, -.76),
           (.80, -.60), (.81, -.35), (.81, -.05), (.79, .25), (.78, .51), (.77, .68),
           (.72, .83), (.64, .91), (.54, .95), (.36, .97), (.02, .97)]

def outline(angle, z):
    return 1 + .021*sin(angle*7+z*4) + .025*sin(angle*3-z*2) + .010*cos(angle*13-z*7)

def shell(angle, radius, z):
    scaled = radius * outline(angle, z)
    return Vector((scaled*cos(angle)*.96, scaled*sin(angle)*.94, z+.025*sin(angle*4+z*3)*radius))

crust = crust_surface()
verts, faces = [], []
sides = 68
for radius, z in profile:
    verts.extend(tuple(shell(2*pi*i/sides, radius, z)) for i in range(sides))
for j in range(len(profile)-1):
    for i in range(sides):
        a, b = j*sides+i, j*sides+(i+1)%sides
        faces.append((a,b,b+sides,a+sides))
faces += [tuple(reversed(range(sides))), tuple(range(len(verts)-sides,len(verts)))]
cylindrical_uv(mesh('Rounded tater tot core', verts, faces, [crust]))

verts, faces = [], []
def shred(point, normal, tangent, length, width, depth):
    start = len(verts)
    bend = rng.uniform(-.36,.36)
    rings, sides = 5, 6
    for j in range(rings):
        a = j/(rings-1)
        taper = max(.10, sin(pi*a)**.62)
        center = point + tangent*(length*(a-.5)) + normal*(sin(pi*a)*depth*.2)
        across = normal.cross(tangent).normalized()
        center += across*(length*bend*sin(pi*a))
        for k in range(sides):
            phase = k*2*pi/sides
            noise = rng.uniform(.87,1.13)
            verts.append(tuple(center + (across*(cos(phase)*width) + normal*(sin(phase)*depth))*taper*noise))
    for j in range(rings-1):
        for k in range(sides):
            a, b = start+j*sides+k, start+j*sides+(k+1)%sides
            faces.append((a,b,b+sides,a+sides))
    faces.extend([tuple(reversed(range(start,start+sides))), tuple(range(len(verts)-sides,len(verts)))])

def radius_at(z):
    for (ra,za),(rb,zb) in zip(profile, profile[1:]):
        if za <= z <= zb:
            t = (z-za)/(zb-za)
            return ra*(1-t)+rb*t
    return .65

for lane in range(38):
    phase = 2*pi*lane/38
    for stack in range(13):
        z = -.90 + (stack+.5)*1.79/13 + rng.uniform(-.073,.073)
        angle = phase + (stack%2)*pi/38 + rng.uniform(-.058,.058)
        r = radius_at(z) - rng.uniform(.008,.039)
        point = shell(angle,r,z)
        normal = Vector((cos(angle),sin(angle),max(0,abs(z)-.67)*2.8*(1 if z>0 else -1))).normalized()
        side = Vector((-sin(angle),cos(angle),0))
        incline = rng.uniform(-1.03,1.03)
        tangent = (side*cos(incline)+normal.cross(side)*sin(incline)).normalized()
        shred(point,normal,tangent,rng.uniform(.11,.28),rng.uniform(.028,.069),rng.uniform(.023,.059))
for sign in [-1,1]:
    for i in range(88):
        r = sqrt(rng.random())*.66
        a = rng.uniform(0,2*pi)
        point = Vector((r*cos(a)*.96,r*sin(a),sign*(.958-.055*(r/.66)**4)))
        b = rng.uniform(0,2*pi)
        shred(point,Vector((0,0,sign)),Vector((cos(b),sin(b),0)),rng.uniform(.10,.23),
              rng.uniform(.022,.049),rng.uniform(.023,.054))
shreds = mesh('Hundreds of irregular toasted potato shreds', verts, faces, [crust])
cylindrical_uv(shreds)
bpy.context.view_layer.objects.active = shreds
bpy.ops.object.select_all(action='DESELECT')
shreds.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode='OBJECT')

ink = material('Dark toasted ink', (.060,.017,.030), .54)
white = material('Warm ivory', (.96,.86,.68), .28)
pupil = material('Plum iris', (.048,.014,.042), .29)
glint = material('Eye highlight', (1,.92,.78), .23, .12)
cheek = material('Blush', (.65,.167,.123), .64)
tongue = material('Rose tongue', (.72,.181,.250), .46)
antenna = material('Antenna brushed bronze', (.18,.083,.13), .36)
light = material('Violet antenna signal', (.48,.102,.91), .25, .75)

def front(x,z,depth):
    return -(sqrt(max(.01,(radius_at(z)*.97)**2 - x*x))*.94 + depth)

for side,label in [(-1,'Left'),(1,'Right')]:
    x, z = side*.235, .03
    y = front(x,z,.083)
    eye = bpy.data.objects.new(label+' eye',None)
    bpy.context.collection.objects.link(eye)
    eye.location=(x,y,z)
    oval(label+' eyeliner',(0,0,-.011),(.141,.039,.183),ink,eye)
    oval(label+' sclera',(0,-.021,0),(.121,.040,.161),white,eye)
    eye_gaze = bpy.data.objects.new(label+' gaze',None)
    bpy.context.collection.objects.link(eye_gaze)
    eye_gaze.parent=eye
    eye_gaze.location=(-.020,-.053,.036)
    oval(label+' iris',(0,0,0),(.063,.031,.097),pupil,eye_gaze)
    oval(label+' shine',(-.020,-.025,.038),(.025,.013,.031),glint,eye_gaze)
    brow_z=.278
    brow_coords=[(x-.087,front(x-.087,brow_z,.092),brow_z-.015),
                 (x,front(x,brow_z,.101),brow_z+.043),
                 (x+.079,front(x+.079,brow_z,.092),brow_z+.002)]
    tube(label+' eyebrow',brow_coords,.019,ink)
    cx=side*.46
    oval(label+' cheek',(cx,front(cx,-.16,.073),-.16),(.090,.028,.036),cheek)

z=-.333
y=front(0,z,.068)
oval('Surprised open mouth',(0,y,z),(.109,.054,.124),ink)
oval('Tongue',(.006,y-.045,z-.043),(.057,.021,.029),tongue)

tube('Antenna',[(.13,-.20,.93),(.19,-.21,1.10),(.24,-.22,1.27)],.024,antenna)
oval('Antenna signal',(.245,-.22,1.285),(.090,.087,.090),light)
oval('Antenna reflection',(.225,-.292,1.31),(.036,.018,.031),glint)

# Add an orthographic camera and lights to the editable Blender scene.
def aim(obj, target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def area(name,pos,energy,color,size):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=energy
    data.color=color
    data.shape='DISK'
    data.size=size
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    obj.location=pos
    aim(obj,(0,0,0))
area('Warm key',(-3,-4,5),550,(1,.76,.54),3)
area('Violet rim',(3,1,2),430,(.59,.28,1),2.6)
area('Cool fill',(2,-5,-1),180,(.75,.74,1),3)
camera_data=bpy.data.cameras.new('Spudnik camera')
camera=bpy.data.objects.new('Spudnik camera',camera_data)
bpy.context.collection.objects.link(camera)
camera.location=(1.4,-7,2.2)
aim(camera,(0,0,.13))
camera_data.type='ORTHO'
camera_data.ortho_scale=3.25
scene=bpy.context.scene
scene.camera=camera
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=800
scene.render.resolution_percentage=100

mascot = bpy.data.objects.new('Spudnik hover rig', None)
bpy.context.collection.objects.link(mascot)
for obj in tuple(scene.objects):
    if obj != mascot and obj.type not in {'CAMERA', 'LIGHT'} and obj.parent is None:
        obj.parent = mascot
scene.render.fps = 24
scene.frame_start = 1
scene.frame_end = 145
for frame, z, angle in [(1, 0, 0), (34, .055, .08), (67, .002, -.04),
                         (107, -.063, -.09), (145, 0, 0)]:
    mascot.location.z = z
    mascot.rotation_euler.z = angle
    mascot.keyframe_insert(data_path='location', frame=frame)
    mascot.keyframe_insert(data_path='rotation_euler', frame=frame)
for name in ('Left eye', 'Right eye'):
    obj = bpy.data.objects[name]
    offset = 0 if name == 'Left eye' else 1
    for frame, height in [(1, 1), (38+offset, 1), (40+offset, .075), (43+offset, 1),
                          (101+offset, 1), (103+offset, .075), (106+offset, 1), (145, 1)]:
        obj.scale.z = height
        obj.keyframe_insert(data_path='scale', frame=frame)
scene.frame_set(1)

if args.blend:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(args.blend).resolve()))
bpy.ops.export_scene.gltf(filepath=str(Path(args.glb).resolve()), export_format='GLB',
                         export_cameras=False, export_lights=False, export_animations=False)
if args.fbx:
    bpy.ops.object.select_all(action='DESELECT')
    for obj in scene.objects:
        if obj.type not in {'CAMERA', 'LIGHT'}:
            obj.select_set(True)
    bpy.ops.export_scene.fbx(filepath=str(Path(args.fbx).resolve()), use_selection=True,
                            path_mode='COPY', embed_textures=True, bake_anim=True,
                            bake_anim_use_all_actions=False, bake_anim_use_nla_strips=False)
