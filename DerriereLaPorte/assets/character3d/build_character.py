"""Génère character_la_porte.glb (modèle procédural low-poly, axe Y, regarde +Z, pieds à Y=0).
Dépendance unique : numpy. Unités finales : mètres (personnage ~1.70 m)."""
import numpy as np, json, struct, sys

HEIGHT_M = 1.70
S = HEIGHT_M / 1160.0          # px de l'image de référence -> mètres
FEET = 1285.0                   # y_img des semelles dans l'image de référence

def P(x, y_img, z):             # coords image (x relatif, y vers le bas) -> coords "px, Y haut"
    return np.array([x, FEET - y_img, z], float)

# ---------- maillage ----------
def grid_faces(R, C):
    f = []
    for r in range(R - 1):
        for c in range(C):
            c2 = (c + 1) % C
            a, b, d, e = r*C + c, (r+1)*C + c, (r+1)*C + c2, r*C + c2
            f += [[a, b, d], [a, d, e]]
    return np.array(f)

def weld(V, F):
    key = np.round(V, 3)
    u, inv = np.unique(key, axis=0, return_inverse=True)
    inv = inv.reshape(-1)
    F2 = inv[F]
    ok = (F2[:,0]!=F2[:,1]) & (F2[:,1]!=F2[:,2]) & (F2[:,0]!=F2[:,2])
    return u, F2[ok]

def normals(V, F):
    fn = np.cross(V[F[:,1]]-V[F[:,0]], V[F[:,2]]-V[F[:,0]])
    N = np.zeros_like(V)
    for i in range(3): np.add.at(N, F[:,i], fn)
    l = np.linalg.norm(N, axis=1, keepdims=True); l[l==0] = 1
    return N / l

def finish(V, F, ref=None):
    V, F = weld(V, F)
    N = normals(V, F)
    ref = V.mean(0) if ref is None else ref
    if np.mean(np.sum(N * (V - ref), axis=1)) < 0:
        F = F[:, [0, 2, 1]]; N = normals(V, F)
    return V, F, N

def ellipsoid(c, r, lat=14, lon=24, rotz=0.0, deform=None):
    ph = np.linspace(0, np.pi, lat+1)[:, None]; th = np.linspace(0, 2*np.pi, lon, endpoint=False)[None, :]
    x = r[0]*np.sin(ph)*np.cos(th); y = r[1]*np.cos(ph)*np.ones_like(th); z = r[2]*np.sin(ph)*np.sin(th)
    G = np.stack([x, y, z], -1)
    if rotz:
        ca, sa = np.cos(rotz), np.sin(rotz)
        G = np.stack([G[...,0]*ca - G[...,1]*sa, G[...,0]*sa + G[...,1]*ca, G[...,2]], -1)
    G = G + np.asarray(c)
    if deform: G = deform(G)
    return G.reshape(-1, 3), grid_faces(lat+1, lon)

def tube(pts, radii, segs=18, cap0='dome', cap1='dome', smooth=0):
    pts = np.asarray(pts, float); radii = np.asarray(radii, float)
    if smooth and len(pts) > 2:
        from scipy.interpolate import CubicSpline
        t = np.linspace(0, 1, len(pts)); tt = np.linspace(0, 1, smooth)
        pts = CubicSpline(t, pts)(tt); radii = CubicSpline(t, radii)(tt)
    N = len(pts)
    d = np.gradient(pts, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True)
    rings = []
    def ring(p, dv, ru, rv):
        u = np.cross(dv, [0, 0, 1.0]); 
        if np.linalg.norm(u) < 1e-6: u = np.array([1.0, 0, 0])
        u /= np.linalg.norm(u); v = np.cross(u, dv); v /= np.linalg.norm(v)
        t = np.linspace(0, 2*np.pi, segs, endpoint=False)[:, None]
        return p + ru*np.cos(t)*u + rv*np.sin(t)*v
    steps = [(0.45, 0.89), (0.9, 0.62), (1.25, 0.3)]
    pre = []
    if cap0 == 'dome':
        rm = radii[0].mean()
        for ps, sc in reversed(steps):
            pre.append(ring(pts[0] - d[0]*rm*np.sin(ps)*0.9, d[0], radii[0,0]*np.cos(ps)*1.0, radii[0,1]*np.cos(ps)))
        pre.append(ring(pts[0] - d[0]*rm*0.9, d[0], 0, 0)) if False else None
        pre = [ring(pts[0] - d[0]*rm, d[0], 0, 0)] + pre
    elif cap0 == 'flat':
        pre = [ring(pts[0], d[0], 0, 0)]
    pre = [p for p in pre if p is not None]
    mid = [ring(pts[i], d[i], *radii[i]) for i in range(N)]
    post = []
    if cap1 == 'dome':
        rm = radii[-1].mean()
        for ps, sc in steps:
            post.append(ring(pts[-1] + d[-1]*rm*np.sin(ps)*0.9, d[-1], radii[-1,0]*np.cos(ps), radii[-1,1]*np.cos(ps)))
        post.append(ring(pts[-1] + d[-1]*rm, d[-1], 0, 0))
    elif cap1 == 'flat':
        post = [ring(pts[-1], d[-1], 0, 0)]
    G = np.array(pre + mid + post)
    return G.reshape(-1, 3), grid_faces(len(G), segs)

# ---------- personnage ----------
HC = (0, 218)      # centre de la tête (x, y_img)
HR = (64, 88, 70)  # rayons de la crâne
def taper(G):      # mâchoire plus étroite (style cartoon)
    y_img = FEET - G[..., 1]
    t = np.clip((y_img - HC[1]) / HR[1], 0, 1.2)
    G = G.copy(); G[..., 0] *= 1 - 0.20*t**2
    return G

def face_z(x, y):
    return HR[2]*np.sqrt(max(0.0, 1 - (x/HR[0])**2 - ((y-HC[1])/HR[1])**2))

def hair_mesh(lat=16, lon=44):
    k = 1.035; cy_up = FEET - HC[1]
    def pt(phi, th):
        p = np.array([HR[0]*np.sin(phi)*np.cos(th), HR[1]*np.cos(phi), HR[2]*np.sin(phi)*np.sin(th)])*k + [0, cy_up, 0]
        return p
    def cut(zn):  # hairline y_img selon la profondeur normalisée
        t = np.clip((zn + 0.2)/1.0, 0, 1); s = t*t*(3-2*t)
        return 246 - 56*s
    G = np.zeros((lat+1, lon, 3))
    for c in range(lon):
        th = 2*np.pi*c/lon
        phis = np.linspace(0, np.pi, 600)
        yi = np.array([FEET - pt(p, th)[1] for p in phis]); zn = np.sin(phis)*np.sin(th)
        cu = np.array([cut(z) for z in zn])
        idx = np.argmax(yi >= cu); pe = phis[idx] if idx > 0 else np.pi
        for r in range(lat+1): G[r, c] = pt(pe*r/lat, th)
    G = taper(G)
    return G.reshape(-1, 3), grid_faces(lat+1, lon)

def build():
    parts = []   # (name, material, V, F, ref, doubleSided)
    def add(name, mat, VF, ref=None, ds=False):
        V, F, N = finish(*VF, ref=ref); parts.append((name, mat, V, F, N, ds))
    def A(*l): return [P(*p) for p in l]
    # tête
    add('Head', 'MAT_Skin', ellipsoid(P(0, HC[1], 0), HR, lat=22, lon=36, deform=taper))
    add('Hair', 'MAT_Hair', hair_mesh(), ref=P(0, HC[1], 0), ds=True)
    # visage
    for nm, s in (('L', 1), ('R', -1)):
        add(f'Ear_{nm}', 'MAT_Skin', ellipsoid(P(s*67, 246, -2), (7.5, 17, 11), lat=8, lon=12, rotz=-s*0.12))
        add(f'EyeWhite_{nm}', 'MAT_Eye_White', ellipsoid(P(s*26, 235, 55), (19.5, 21.5, 11), lat=12, lon=18))
        add(f'Iris_{nm}', 'MAT_Eye_Iris', ellipsoid(P(s*26, 236, 60), (12.5, 14, 8), lat=10, lon=16))
        add(f'Pupil_{nm}', 'MAT_Eye_Pupil', ellipsoid(P(s*26, 236, 63), (6.5, 7.5, 6.5), lat=8, lon=12))
        add(f'Highlight_{nm}', 'MAT_Eye_White', ellipsoid(P(s*21, 230, 69.5), (3, 3.2, 2), lat=6, lon=8))
        bx = [s*10, s*22, s*34, s*46]; by = [207, 204, 200, 196]
        bp = [P(x, y, face_z(x, y) + 2.0) for x, y in zip(bx, by)]
        add(f'Brow_{nm}', 'MAT_Brow', tube(bp, [(3.6, 3)]*4, segs=8))
    add('Nose', 'MAT_Skin', ellipsoid(P(0, 268, 56), (6, 8, 5.5), lat=8, lon=12))
    mp = [P(x, 287, face_z(x, 287) + 0.8) for x in np.linspace(-14, 14, 5)]
    add('Mouth', 'MAT_Mouth', tube(mp, [(1.8, 1.5)]*5, segs=8))
    add('Neck', 'MAT_Skin', tube(A((0, 292, 0), (0, 320, 0), (0, 352, 0)), [(23, 21)]*3, segs=16, cap0=None, cap1='flat'))
    # haut
    torso_y = [722, 640, 520, 420, 380, 352, 340]
    torso_r = [(122, 60), (116, 58), (106, 56), (100, 54), (84, 46), (46, 34), (35, 30)]
    add('Top', 'MAT_Top', tube([P(0, y, 0) for y in torso_y], torso_r, segs=28, cap0=None, cap1='flat', smooth=14), ref=P(0, 530, 0), ds=True)
    add('Collar', 'MAT_Top', tube(A((0, 348, 0), (0, 334, 0)), [(37, 33), (36, 32)], segs=20, cap0=None, cap1=None), ds=True)
    for nm, s in (('L', 1), ('R', -1)):
        sp = [P(s*x, y, 0) for x, y in [(98, 392), (124, 470), (141, 570), (151, 650), (155, 688)]]
        add(f'Sleeve_{nm}', 'MAT_Top', tube(sp, [(40, 40), (46, 46), (52, 50), (50, 48), (44, 44)], segs=20, cap0='flat', cap1=None, smooth=12), ds=True)
        hp = [P(s*x, y, 0) for x, y in [(158, 678), (164, 730), (171, 802)]]
        add(f'Hand_{nm}', 'MAT_Skin', tube(hp, [(16, 10), (21, 9), (11, 7)], segs=14, cap0=None, cap1='dome'))
        # short
        add(f'Shorts_Leg_{nm}', 'MAT_Shorts', tube([P(s*62, 745, 0), P(s*66, 820, 0), P(s*70, 905, 0)], [(58, 57), (62, 58), (67, 58)], segs=22, cap0='flat', cap1=None, smooth=8), ds=True)
        # jambes
        lp = [P(s*x, y, 0) for x, y in [(74, 880), (78, 1000), (84, 1100), (88, 1195)]]
        add(f'Leg_{nm}', 'MAT_Skin', tube(lp, [(29, 31), (22, 24), (19, 22), (14, 15)], segs=16, cap0=None, cap1=None, smooth=12))
        # chaussures
        def shoe_def(G, s=s):
            G = G.copy(); zc = 28; top = G[..., 1] > (FEET - 1238)
            k = np.clip((G[..., 2] - zc - 10) / 70, 0, 1)
            G[..., 1] = np.where(top, (FEET-1238) + (G[..., 1]-(FEET-1238))*(1-0.55*k), G[..., 1])
            G[..., 0] = s*93 + (G[..., 0]-s*93)*(1-0.18*k)
            return G
        add(f'Shoe_{nm}', 'MAT_Shoes', ellipsoid(P(s*93, 1238, 28), (38, 46, 80), lat=18, lon=26, deform=shoe_def))
        add(f'Sole_{nm}', 'MAT_Sole', ellipsoid(P(s*93, 1273, 28), (41, 12, 84), lat=8, lon=22))
    add('Shorts_Waist', 'MAT_Shorts', tube([P(0, 700, 0), P(0, 745, 0), P(0, 800, 0)], [(116, 55), (116, 55), (118, 55.5)], segs=28, cap0='flat', cap1=None), ref=P(0, 750, 0), ds=True)
    return parts

MATS = {  # sRGB 0-255, rugosité
    'MAT_Skin': ((233, 185, 152), 0.6), 'MAT_Hair': ((112, 98, 90), 0.85), 'MAT_Brow': ((72, 52, 44), 0.8),
    'MAT_Eye_White': ((248, 246, 242), 0.3), 'MAT_Eye_Iris': ((86, 48, 32), 0.35), 'MAT_Eye_Pupil': ((18, 12, 10), 0.3),
    'MAT_Mouth': ((165, 100, 88), 0.7), 'MAT_Top': ((158, 34, 38), 0.95), 'MAT_Shorts': ((158, 34, 38), 0.95),
    'MAT_Shoes': ((165, 40, 42), 0.9), 'MAT_Sole': ((228, 220, 200), 0.7)}
RECOLOR = {'MAT_Top', 'MAT_Shorts', 'MAT_Shoes'}
def lin(c): c = np.array(c)/255.0; return [float(x) for x in np.where(c <= 0.04045, c/12.92, ((c+0.055)/1.055)**2.4)]

def write_glb(parts, path):
    mat_names = list(MATS)
    gl = {"asset": {"version": "2.0", "generator": "build_character.py (numpy)"}, "scene": 0,
          "scenes": [{"nodes": [0]}], "nodes": [{"name": "Character", "children": []}], "meshes": [], "materials": [],
          "accessors": [], "bufferViews": [], "buffers": []}
    for m in mat_names:
        col, rough = MATS[m]
        gl["materials"].append({"name": m, "doubleSided": m in ('MAT_Top', 'MAT_Shorts', 'MAT_Hair'),
            "pbrMetallicRoughness": {"baseColorFactor": lin(col) + [1.0], "metallicFactor": 0.0, "roughnessFactor": rough},
            "extras": {"recolorable": m in RECOLOR}})
    blob = bytearray()
    def push(arr, target):
        while len(blob) % 4: blob.append(0)
        off = len(blob); blob.extend(arr.tobytes())
        gl["bufferViews"].append({"buffer": 0, "byteOffset": off, "byteLength": arr.nbytes, "target": target})
        return len(gl["bufferViews"]) - 1
    tris = 0
    for name, mat, V, F, N, ds in parts:
        Vm = ((V * [S, S, S])).astype(np.float32); Nn = N.astype(np.float32)
        idx = F.astype(np.uint16 if len(V) < 65535 else np.uint32).reshape(-1)
        a_pos = len(gl["accessors"]); gl["accessors"].append({"bufferView": push(Vm, 34962), "componentType": 5126, "count": len(Vm), "type": "VEC3", "min": Vm.min(0).tolist(), "max": Vm.max(0).tolist()})
        a_nor = len(gl["accessors"]); gl["accessors"].append({"bufferView": push(Nn, 34962), "componentType": 5126, "count": len(Nn), "type": "VEC3"})
        a_idx = len(gl["accessors"]); gl["accessors"].append({"bufferView": push(idx, 34963), "componentType": 5123 if idx.dtype == np.uint16 else 5125, "count": len(idx), "type": "SCALAR"})
        gl["meshes"].append({"name": name, "primitives": [{"attributes": {"POSITION": a_pos, "NORMAL": a_nor}, "indices": a_idx, "material": mat_names.index(mat), "mode": 4}]})
        gl["nodes"].append({"name": name, "mesh": len(gl["meshes"]) - 1}); gl["nodes"][0]["children"].append(len(gl["nodes"]) - 1)
        tris += len(F)
    while len(blob) % 4: blob.append(0)
    gl["buffers"].append({"byteLength": len(blob)})
    js = json.dumps(gl, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob))
    out += struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob)
    open(path, 'wb').write(out)
    return tris, sum(len(p[2]) for p in parts)

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'character_la_porte.glb'
    t, v = write_glb(build(), out); print('triangles', t, 'vertices', v)
