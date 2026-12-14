"""Builds the RoofRay prototype models and exports one GLB each.

    blender --background --factory-startup --python-exit-code 1 --python assets/blender/build_assets.py

Axes: Blender X = scene X (East), Blender Z = scene Y (up), Blender -Y = scene +Z (South).
Metres; origin at the centre of the base; each model fills the box in manifest.ts.
"""
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public', 'models')

PALETTE = {  # name: (sRGB hex, roughness, metalness)
    'wall': ('#8a8f98', 0.8, 0.05),
    'glass': ('#4a6b94', 0.25, 0.15),
    'trim': ('#c9ced6', 0.6, 0.1),
    'accent': ('#b5653f', 0.7, 0.05),
    'steel': ('#8593a6', 0.4, 0.65),
    'dark': ('#2d3748', 0.5, 0.7),
    'tank': ('#cfdbec', 0.25, 0.65),
    'bark': ('#4a3326', 0.95, 0.0),
    'leaf': ('#2f6b45', 0.85, 0.0),
    'leaf_light': ('#4b8a55', 0.85, 0.0),
    'concrete': ('#66768c', 0.75, 0.1),
}


def material(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    hexa, rough, metal = PALETTE[name]
    rgb = [int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = True  # closed solids: one side is enough
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*linear, 1)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    return m


def finish(obj, name):
    obj.data.materials.clear()
    obj.data.materials.append(material(name))
    obj.data.transform(obj.matrix_world)
    obj.matrix_world = Matrix.Identity(4)
    return obj


def box(mat, x, y, z, w, d, h):
    """Box centred on (x, y), from height z up to z + h."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), scale=(w, d, h))
    bpy.context.view_layer.update()
    return finish(bpy.context.object, mat)


def cylinder(mat, x, y, z, radius, h, sides=16, top=None):
    bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=radius, radius2=radius if top is None else top, depth=h, location=(x, y, z + h / 2))
    bpy.context.view_layer.update()
    return finish(bpy.context.object, mat)


def blob(mat, x, y, z, rx, rz, turn, detail=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=1, location=(x, y, z), rotation=(0, 0, turn), scale=(rx, rx, rz))
    bpy.context.view_layer.update()
    return finish(bpy.context.object, mat)


def building():
    w, d, h = 12.0, 10.0, 10.0
    inset = 0.15  # walls sit back so glazing and trim stay inside the footprint
    box('wall', 0, 0, 0, w - 2 * inset, d - 2 * inset, 9.3)
    faces = [(0, -1, w, d), (0, 1, w, d), (-1, 0, d, w), (1, 0, d, w)]
    for nx, ny, along, depth in faces:
        out = depth / 2 - inset + 0.03

        def panel(mat, u, z, pw, ph, thick=0.06, off=0.0):
            cx = u if ny else nx * (out + off)
            cy = ny * (out + off) if ny else u
            box(mat, cx, cy, z, pw if ny else thick, thick if ny else pw, ph)

        panel('glass', 0, 0.25, along - 1.2, 2.3)  # ground-floor shopfronts
        for i in range(1, 4):
            panel('trim', -along / 2 + 0.6 + i * (along - 1.2) / 4, 0.25, 0.12, 2.3, 0.08)
        panel('accent', 0, 2.75, along - 0.6, 0.3, 0.2, 0.02)  # awning band
        cols = 4 if along >= 12 else 3
        for floor in (3.6, 5.6, 7.6):
            for c in range(cols):
                u = -along / 2 + (c + 0.5) * along / cols
                panel('glass', u, floor, along / cols - 1.0, 1.3)
            panel('trim', 0, floor - 0.12, along - 0.8, 0.12, 0.1, 0.02)  # one sill band per floor
    # Flat roof with a parapet; the parapet top defines the height.
    box('trim', 0, -d / 2 + 0.125, 9.3, w, 0.25, 0.7)
    box('trim', 0, d / 2 - 0.125, 9.3, w, 0.25, 0.7)
    box('trim', -w / 2 + 0.125, 0, 9.3, 0.25, d - 0.5, 0.7)
    box('trim', w / 2 - 0.125, 0, 9.3, 0.25, d - 0.5, 0.7)


def tree():
    cylinder('bark', 0, 0, 0, 0.23, 2.4, sides=6, top=0.14)  # stays under 0.26 m after fit()
    blob('leaf', 0, 0, 3.0, 1.5, 1.35, 0.3, detail=2)
    blob('leaf', -0.55, 0.35, 2.7, 0.95, 0.85, 1.1)
    blob('leaf_light', 0.35, -0.25, 3.85, 1.0, 0.9, 0.7)


def tree_tall():
    cylinder('bark', 0, 0, 0, 0.21, 2.0, sides=6, top=0.14)
    blob('leaf', 0, 0, 2.7, 1.0, 1.3, 0.5, detail=2)
    blob('leaf', 0.1, -0.05, 3.9, 0.85, 1.15, 1.3)
    blob('leaf_light', -0.05, 0.05, 5.0, 0.55, 0.85, 0.2)


def tree_small():
    cylinder('bark', 0, 0, 0, 0.19, 1.5, sides=6, top=0.12)
    blob('leaf_light', 0, 0, 2.2, 1.15, 0.95, 0.9, detail=2)
    blob('leaf', 0.45, 0.2, 1.9, 0.7, 0.6, 0.4)


def hvac():
    w, d, h = 2.2, 2.0, 1.5
    for x in (-0.8, 0.8):
        box('dark', x, 0, 0, 0.25, d, 0.15)  # skids
    box('steel', 0, 0, 0.15, w - 0.08, d - 0.08, 1.25)
    for side in (-1, 1):
        for k in range(5):
            box('dark', 0, side * (d / 2 - 0.03), 0.35 + k * 0.18, w - 0.5, 0.06, 0.08)  # louvres
        box('trim', side * (w / 2 - 0.02), 0, 0.3, 0.04, 0.9, 0.9)  # service doors
    for x in (-0.55, 0.55):
        cylinder('dark', x, 0, 1.4, 0.45, h - 1.4)


def water_tank():
    w, h = 1.8, 2.2
    for x in (-0.65, 0.65):
        for y in (-0.65, 0.65):
            box('dark', x, y, 0, 0.14, 0.14, 0.6)
    box('dark', 0, 0, 0.55, 1.6, 1.6, 0.1)
    cylinder('tank', 0, 0, 0.65, w / 2 - 0.02, 1.35, sides=20)  # inside the bands
    for z in (0.95, 1.6):
        cylinder('steel', 0, 0, z, w / 2, 0.06, sides=20)
    cylinder('tank', 0, 0, 2.0, w / 2 - 0.02, 0.14, sides=20, top=0.3)
    cylinder('dark', 0, 0, 2.14, 0.22, h - 2.14, sides=12)


def utility_room():
    w, d, h = 3.5, 4.0, 2.8
    box('concrete', 0, 0, 0, w - 0.2, d - 0.2, h - 0.14)
    box('steel', 0, 0, h - 0.14, w, d, 0.14)  # roof coping, out to the footprint
    south = -(d / 2 - 0.1)  # Blender -Y is the scene's south face
    box('trim', 0, south - 0.02, 0, 1.15, 0.04, 2.05)  # door frame
    box('dark', 0, south - 0.05, 0, 0.95, 0.04, 1.95)  # door
    box('steel', 0.3, south - 0.08, 0.95, 0.08, 0.04, 0.16)  # handle
    for k in range(3):
        box('dark', w / 2 - 0.08, 0.6, 1.5 + k * 0.2, 0.06, 1.2, 0.09)  # east vent


def fit(objects, size):
    """Joins the parts and trims rounding so the bounds equal the manifest box. More than 2% off is a modelling error."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    points = [v.co for v in obj.data.vertices]
    lo = Vector(min(p[i] for p in points) for i in range(3))
    hi = Vector(max(p[i] for p in points) for i in range(3))
    target_lo = Vector((-size[0] / 2, -size[1] / 2, 0))
    stretch = [size[i] / (hi[i] - lo[i]) for i in range(3)]
    if any(abs(s - 1) > 0.02 for s in stretch):
        raise ValueError(f'natural size {[round(hi[i] - lo[i], 3) for i in range(3)]} does not match {size}')
    for v in obj.data.vertices:
        v.co = Vector(target_lo[i] + (v.co[i] - lo[i]) * size[i] / (hi[i] - lo[i]) for i in range(3))
    return obj, stretch


# name: (builder, size in Blender axes: x, y (depth), z (height))
MODELS = {
    'bldg_context_midrise': (building, (12, 10, 10)),
    'tree_street': (tree, (3.0, 2.87, 4.75)),
    'tree_tall': (tree_tall, (1.96, 1.98, 5.85)),
    'tree_small': (tree_small, (2.3, 2.22, 3.15)),
    'roof_hvac': (hvac, (2.2, 2.0, 1.5)),
    'roof_water_tank': (water_tank, (1.8, 1.8, 2.2)),
    'roof_utility_room': (utility_room, (3.5, 4.0, 2.8)),
}

os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
built = []
for name, (builder, size) in MODELS.items():
    before = set(bpy.data.objects)
    builder()
    obj, stretch = fit([o for o in bpy.data.objects if o not in before], size)
    obj.name = obj.data.name = name
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT, name + '.glb'),
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=False,
        export_animations=False,
        export_materials='EXPORT',
    )
    print(f'BUILT {name} stretch={[round(s, 3) for s in stretch]}', file=sys.stderr)
    built.append(obj)

# Lay the models side by side in the saved source file.
for i, obj in enumerate(built):
    obj.location.x = (0, 9, 13, 16, 20, 24, 28)[i]
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'roofray_assets.blend'), compress=True)
