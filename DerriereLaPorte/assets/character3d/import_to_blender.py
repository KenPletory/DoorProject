# Blender (Scripting) : importe le GLB et l'enregistre en .blend. NON TESTE (Blender indisponible ici).
import bpy, os
here = os.path.dirname(bpy.data.filepath) or os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(here, "character_la_porte.glb"))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here, "character_la_porte.blend"))
