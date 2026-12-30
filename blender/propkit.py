"""propkit: static props and buildings → public/models/props/<name>.glb
Author in GAME axes: +x right-hand side when looking at the back… simply: +x east, +y up, +z front (door side). Metres, origin at ground centre.
Material names: a tex() name ('brick', 'thatch'), optional tint 'brick#B4553D', flat colour 'plain_E3C08E', glowing 'glow_FFD98A', alpha leaf cards 'leafcard#6FB24A'.
UVs are box-projected in metres automatically, so brick courses stay the same size everywhere.
    p = Prop('cottage'); p.box('stone', (0,1.4,0), (3,1.4,2.2), bevel=.04); p.gable('thatch', (0,2.8,0), 6.8, 5.2, 2.4, over=.4); p.save()
Nodes that move at runtime (mill wheel, orb lid, bike wheels): with p.node('wheel', pivot=(2,1.2,0)): ... ; they export as separate named nodes.
"""
import bpy, bmesh, math, os, sys
import numpy as np
from contextlib import contextmanager
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fellkit import rotm, catmull, V, norm, hexlin, ROOT, limb, ball, rbox, smin
class Prop:
    def __init__(s, name, group='props'):
        bpy.ops.wm.read_factory_settings(use_empty=True); s.name, s.group = name, group; s.cur = 'static'; s.geo = {}; s.piv = {'static': V(0, 0, 0)}; s.stack = [(np.eye(3), V(0, 0, 0), 1.0)]
    @contextmanager
    def node(s, name, pivot=(0, 0, 0)): old = s.cur; s.cur = name; s.piv[name] = V(*pivot); yield; s.cur = old
    @contextmanager
    def at(s, pos=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
        """Nested local transform: place a group of parts."""
        R, t, k = s.stack[-1]; s.stack.append((R @ rotm(*rot), t + R @ (V(*pos) * k), k * scale)); yield; s.stack.pop()
    def mesh(s, mat, verts, faces, smooth=False, uv=None):
        R, t, k = s.stack[-1]; P = (np.array(verts, float) * k) @ R.T + t; s.geo.setdefault((s.cur, mat), []).append((P, [tuple(f) for f in faces], smooth, uv)); return s
    def _bm(s, mat, bm, smooth=False): bm.verts.ensure_lookup_table(); bm.verts.index_update(); s.mesh(mat, [tuple(v.co) for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], smooth); bm.free(); return s
    def box(s, mat, c, half, rot=None, bevel=0.0, seg=2, taper=1.0):
        """taper < 1 narrows the top."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
        for v in bm.verts: k = taper if v.co.y > 0 else 1; v.co = (v.co.x * half[0] * k, v.co.y * half[1], v.co.z * half[2] * k)
        if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect='EDGES', profile=.7)
        with s.at(c, rot or (0, 0, 0)): s._bm(mat, bm)
        return s
    def cyl(s, mat, a, b, ra, rb=None, seg=16, cap=True, smooth=True):
        a, b = V(*a), V(*b); rb = ra if rb is None else rb; d = norm(b - a); u = norm(np.cross(d, V(.31, .9, .22) if abs(d[1]) < .9 else V(1, 0, 0))); w = np.cross(d, u); A = np.linspace(0, 2 * math.pi, seg, endpoint=False)
        ring = lambda c, r: [c + (u * math.cos(t) + w * math.sin(t)) * r for t in A]; VV = ring(a, ra) + ring(b, rb); FF = [(i, (i + 1) % seg, seg + (i + 1) % seg, seg + i) for i in range(seg)]; s.mesh(mat, VV, FF, smooth)
        if cap:
            for c, r, fl in ((a, ra, 1), (b, rb, 0)):
                if r > 1e-4: s.mesh(mat, ring(c, r), [tuple(range(seg))[::-1] if fl else tuple(range(seg))])
        return s
    def tube(s, mat, pts, radii, n=16, seg=8): C = catmull(pts, n); r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(radii)), radii); [s.cyl(mat, C[i], C[i + 1], r[i], r[i + 1], seg, cap=i in (0, n - 2)) for i in range(n - 1)]; return s
    def lathe(s, mat, c, prof, seg=24, smooth=True, squash=(1, 1)):
        VV = [(c[0] + r * math.sin(t) * squash[0], c[1] + y, c[2] + r * math.cos(t) * squash[1]) for r, y in prof for t in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
        return s.mesh(mat, VV, [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(len(prof) - 1) for j in range(seg)], smooth)
    def gable(s, mat, c, w, d, h, over=.3, thick=.18, end=None, sag=0.0, seg=1, axis='x'):
        """Pitched roof: ridge runs along x (or axis='z'), eaves at c.y. w,d = full footprint. end = material for the gable triangles. sag bows the ridge (old thatch)."""
        with s.at(c, (0, 90, 0) if axis == 'z' else (0, 0, 0)):
            W, D = w / 2 + over, d / 2 + over; drop = h * over / (d / 2); xs = np.linspace(-W, W, seg + 1); f = lambda x: h - sag * (1 - (x / W) ** 2)
            for z in (1, -1):
                top = [(x, f(x), 0) for x in xs]; low = [(x, -drop, z * D) for x in xs]; L = math.hypot(h + drop, D); n = (0, D / L * thick, z * (h + drop) / L * thick); up = lambda q: (q[0], q[1] + n[1], q[2] + n[2]); A = top + low; B = [up(q) for q in top] + [up(q) for q in low]; m = seg + 1; VV = A + B; k = len(A)
                FF = []
                for i in range(seg): FF += [(k + i, k + m + i, k + m + i + 1, k + i + 1) if z > 0 else (k + i + 1, k + m + i + 1, k + m + i, k + i), (i + 1, m + i + 1, m + i, i) if z > 0 else (i, m + i, m + i + 1, i + 1), (m + i, m + i + 1, k + m + i + 1, k + m + i) if z > 0 else (m + i + 1, m + i, k + m + i, k + m + i + 1)]
                FF += [(0, m, k + m, k), (m - 1, k + m - 1, k + 2 * m - 1, 2 * m - 1)] if z > 0 else [(k, k + m, m, 0), (2 * m - 1, k + 2 * m - 1, k + m - 1, m - 1)]; s.mesh(mat, VV, FF)
            if end:
                for x in (w / 2, -w / 2): t = [(x, 0, d / 2), (x, 0, -d / 2), (x, h, 0)]; s.mesh(end, t, [(0, 1, 2) if x > 0 else (2, 1, 0)])
        return s
    def cards(s, mat, centre, radii, count, size, seed=1, inner=.55, up_bias=.25):
        """Fluffy foliage: alpha leaf cards over an ellipsoid with spherical normals (stored as custom normals) so a crown shades as one soft form."""
        r = np.random.default_rng(seed); c = V(*centre); R_ = V(*radii); d = norm(r.normal(size=(count, 3)) + V(0, up_bias, 0)); rad = inner + (1 - inner) * r.random((count, 1)) ** .5; P = c + d * R_ * rad
        for i in range(count):
            n = norm(d[i] + r.normal(size=3) * .55); u = norm(np.cross(n, r.normal(size=3))); w = np.cross(n, u); z = size * (.75 + .5 * r.random()) / 2; q = [P[i] - u * z - w * z, P[i] + u * z - w * z, P[i] + u * z + w * z, P[i] - u * z + w * z]; s.geo.setdefault((s.cur, mat), []).append((np.array(s._x(q)), [(0, 1, 2, 3)], ('n', np.tile(s._r(norm(d[i] / R_ * R_.max())), (4, 1))), [(0, 0), (1, 0), (1, 1), (0, 1)]))
        return s
    def _x(s, q): R, t, k = s.stack[-1]; return (np.array(q) * k) @ R.T + t
    def _r(s, n): return n @ s.stack[-1][0].T
    def blob(s, mat, prims, k=.1, res=None, tris=900):
        """Smooth-union SDF lump (boulders, bushes, snow): prims are fellkit ball/limb/rbox functions."""
        import openvdb as vdb
        lo = np.min([f.lo for f in prims], 0); hi = np.max([f.hi for f in prims], 0); h = res or (hi - lo).max() / 44; lo = lo - 3 * h; n = np.ceil((hi + 3 * h - lo) / h).astype(int) + 1; G = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * h for i in range(3)], indexing='ij'), -1).reshape(-1, 3); d = None
        for f in prims: v = f(G); d = v if d is None else smin(d, v, k)
        g = vdb.FloatGrid(); g.background = float(3 * h); g.copyFromArray(np.clip(d, -3 * h, 3 * h).reshape(n).astype(np.float32)); pts, tr, qd = g.convertToPolygons(isovalue=0.0, adaptivity=0.0); pts = np.asarray(pts, float) * h + lo
        me = bpy.data.meshes.new('b'); me.from_pydata(pts.tolist(), [], [tuple(int(v) for v in q)[::-1] for q in qd] + [tuple(int(v) for v in t)[::-1] for t in tr]); ob = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(ob); md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, tris / (2 * len(qd) + len(tr) + 1)); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); bm = bmesh.new(); bm.from_mesh(e); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); s._bm(mat, bm, True); bpy.data.objects.remove(ob); return s
    def save(s):
        T = 0; root = bpy.data.objects.new(s.name, None); bpy.context.scene.collection.objects.link(root); G2B = lambda P: np.c_[P[:, 0], -P[:, 2], P[:, 1]]
        for nm in {k[0] for k in s.geo}:
            ob = None; mats = [k[1] for k in s.geo if k[0] == nm]; VV, FF, FM, FS, UV, NN = [], [], [], [], [], []; base = 0; anyN = False
            for mi, mt in enumerate(mats):
                for P, faces, smooth, uv in s.geo[(nm, mt)]:
                    Q = P - s.piv[nm]; VV.append(G2B(Q)); custom = smooth[1] if isinstance(smooth, tuple) else None; anyN |= custom is not None
                    for f in faces:
                        FF.append(tuple(i + base for i in f)); FM.append(mi); FS.append(bool(smooth)); q = P[list(f)]; n = np.cross(q[1] - q[0], q[-1] - q[0]); a = np.abs(n).argmax(); UV += [uv[i] for i in f] if uv else [((p[2] if n[a] < 0 else -p[2], p[1]) if a == 0 else (p[0], -p[2]) if a == 1 else (p[0] if n[a] > 0 else -p[0], p[1])) for p in q]
                        NN += [tuple(G2B(custom[[i]])[0]) if custom is not None else None for i in f]
                    base += len(P)
            me = bpy.data.meshes.new(nm); me.from_pydata(np.vstack(VV).tolist(), [], FF)
            for mt in mats: m = bpy.data.materials.get(mt) or bpy.data.materials.new(mt); me.materials.append(m)
            me.polygons.foreach_set('material_index', FM); me.polygons.foreach_set('use_smooth', FS); lay = me.uv_layers.new(name='UVMap'); lay.data.foreach_set('uv', np.array(UV, float).reshape(-1))
            if anyN: me.update(); cn = np.array([tuple(c.vector) for c in me.corner_normals]); me.normals_split_custom_set([tuple(NN[i]) if NN[i] is not None else tuple(cn[i]) for i in range(len(NN))])
            ob = bpy.data.objects.new(nm if nm != 'static' else s.name + '_static', me); bpy.context.scene.collection.objects.link(ob); ob.parent = root; ob.location = G2B(s.piv[nm][None])[0]; T += sum(len(f) - 2 for f in FF)
        out = os.path.join(ROOT, 'public', 'models', s.group, s.name + '.glb'); os.makedirs(os.path.dirname(out), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_animations=False, export_materials='EXPORT', export_image_format='NONE', export_apply=False); print(f'[propkit] {s.name}: {T} tris, {os.path.getsize(out) // 1024} KB')
