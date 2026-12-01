# Personnage « La Porte » - modèle 3D procédural
- character_la_porte.glb : glTF 2.0 binaire, ~11 700 triangles, aucune texture, mètres, Y haut, regarde +Z, pieds à Y=0, pivot x=z=0.
- Matériaux recolorables (baseColorFactor, extras.recolorable=true) : MAT_Top, MAT_Shorts, MAT_Shoes.
  Indépendants : MAT_Skin, MAT_Hair, MAT_Brow, MAT_Eye_White/Iris/Pupil, MAT_Mouth, MAT_Sole.
- Côté : "L" = +X (gauche du personnage), "R" = -X.
- build_character.py (numpy) régénère le GLB ; render_check.py produit les rendus de contrôle.
- Pas de .blend fourni (Blender absent) : import_to_blender.py le crée (non testé).
