"""Shared shapes for the nature and dressing props: welded sweeps, face-weighted bevels, chunky rocks, leaf crowns, flowers.
Everything goes through Prop.mesh with custom normals, so big planes stay flat and only the edges catch light."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from propkit import *

# ---- house palette ----
OAK_BARK, DARK_BARK, PALE_BARK, HOLLOW = 'plain_8B7059', 'plain_5F4638', 'plain_EDE6D8', 'plain_3A2B2C'
WOOD, WOOD_D, WOOD_L = 'plain_A8835C', 'plain_785B46', 'plain_CBA678'
STONE, STONE_D, STONE_L = 'plain_B9AE9C', 'plain_968B80', 'plain_CFC5B2'
IRON, IRON_L, BRASS = 'plain_39424F', 'plain_66727F', 'plain_D9A441'
CHALK, CREAM, INK = 'plain_F6F1E4', 'plain_FBF3E0', 'plain_2C2F42'
CLARET, AMBER, TEAL, NAVY = 'plain_B3264A', 'plain_FFB627', 'plain_1FA3A3', 'plain_2B3A67'
STRAW, STRAW_D, ROPE, TURF, MOSS = 'plain_E8C35F', 'plain_C99A3E', 'plain_D8BC86', 'plain_7CBF45', 'plain_86AE48'
LEAF = lambda c: 'leafcard#' + c
CELL = dict(round=(0, 0), needle=(1, 0), willow=(2, 0), blossom=(3, 0), small=(0, 1), airy=(1, 1), blade=(2, 1), solid=(3, 1))
TAU = 2 * math.pi

class Prop(Prop):
    """Prop whose save() also bakes soft occlusion into COLOR_0 (leaf cards and glow excepted)."""
    def save(s, ao=.85, dist=None, rays=14, ground=True, ink=(.50, .44, .62)):
        from mathutils.bvhtree import BVHTree
        from mathutils import Vector
        allV, allF, o = [], [], 0
        for (nm, mt), L in s.geo.items():
            if mt.startswith('leafcard'): continue
            for g in L: allV += g[0].tolist(); allF += [tuple(i + o for i in f) for f in g[1]]; o += len(g[0])
        A = np.array(allV) if allV else np.zeros((1, 3)); ext = np.linalg.norm(A.max(0) - A.min(0)); dist = dist or min(1.6, max(.05, ext * .16))
        if ground: allV += [(-300, 0, -300), (-300, 0, 300), (300, 0, 300), (300, 0, -300)]; allF.append((o, o + 1, o + 2, o + 3))
        bvh = BVHTree.FromPolygons(allV, allF); u = (np.arange(rays) + .5) / rays; ph = np.arange(rays) * 2.399963; dirs = np.c_[np.sqrt(u) * np.cos(ph), np.sqrt(u) * np.sin(ph), np.sqrt(1 - u)]; memo = {}; ink = V(*ink); q = 3 if ext < 3 else 2
        def occ(P, n):
            k = tuple(np.round(P, q)) + tuple(np.round(n, 1))
            if k not in memo:
                t = norm(np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0))); b = np.cross(n, t); D = dirs @ np.array([t, b, n]); c = Vector(P + n * dist * .02); a = 0
                for d in D.tolist():
                    h = bvh.ray_cast(c, d, dist)[3]
                    if h is not None: a += (1 - h / dist) ** .8
                memo[k] = a / rays
            return memo[k]
        T = 0; root = bpy.data.objects.new(s.name, None); bpy.context.scene.collection.objects.link(root); G2B = lambda P: np.c_[P[:, 0], -P[:, 2], P[:, 1]]
        for nm in dict.fromkeys(k[0] for k in s.geo):
            mats = [k[1] for k in s.geo if k[0] == nm]; VV, FF, FM, FS, UV, NN, CO, base = [], [], [], [], [], [], [], 0
            for mi, mt in enumerate(mats):
                bake = ao and not mt.startswith(('leafcard', 'glow'))
                for g in s.geo[(nm, mt)]:
                    P, faces, smooth, uv = g[:4]; tn = g[4] if len(g) > 4 else None; VV.append(G2B(P - s.piv[nm])); fn = []
                    for f in faces:
                        n = np.zeros(3); r = P[list(f)]
                        for i in range(1, len(f) - 1): n += np.cross(r[i] - r[0], r[i + 1] - r[0])
                        fn.append(n)
                    if isinstance(smooth, tuple): vn = smooth[1]
                    elif smooth:
                        vn = np.zeros_like(P)
                        for f, n in zip(faces, fn): vn[list(f)] += n
                        vn = norm(vn)
                    else: vn = None
                    for f, n in zip(faces, fn):
                        n = norm(n); a = np.abs(n).argmax(); r = P[list(f)]; ct = r.mean(0); FF.append(tuple(i + base for i in f)); FM.append(mi); FS.append(True)
                        UV += [uv[i] for i in f] if uv else [((-c[2] if n[0] > 0 else c[2], c[1]) if a == 0 else (c[0], -c[2]) if a == 1 else (c[0] if n[2] > 0 else -c[0], c[1])) for c in r]
                        for i, c in zip(f, r): m = vn[i] if vn is not None else n; NN.append(tuple(G2B(np.asarray(m)[None])[0])); k = min(1, occ(c + (ct - c) * min(.06, dist * .05 / (np.linalg.norm(ct - c) + 1e-9)), m) * ao * 1.25) if bake else 0; CO += [*((1 - k + ink * k) * (1 if tn is None else tn[i])), 1]
                    base += len(P)
            me = bpy.data.meshes.new(nm); me.from_pydata(np.vstack(VV).tolist(), [], FF)
            for mt in mats: me.materials.append(bpy.data.materials.get(mt) or bpy.data.materials.new(mt))
            me.polygons.foreach_set('material_index', FM); me.polygons.foreach_set('use_smooth', FS); me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array(UV, float).reshape(-1)); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); ca.data.foreach_set('color', np.array(CO, float)); me.color_attributes.active_color = ca; me.update(); me.normals_split_custom_set(NN)
            ob = bpy.data.objects.new(nm if nm != 'static' else s.name + '_static', me); bpy.context.scene.collection.objects.link(ob); ob.parent = root; ob.location = G2B(s.piv[nm][None])[0]; T += sum(len(f) - 2 for f in FF)
        out = os.path.join(ROOT, 'public', 'models', s.group, s.name + '.glb'); os.makedirs(os.path.dirname(out), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_animations=False, export_materials='EXPORT', export_image_format='NONE', export_apply=False, export_vertex_color='ACTIVE'); print(f'[propkit] {s.name}: {T} tris, {os.path.getsize(out) // 1024} KB')

def mix(a, b, t): return a + (b - a) * np.clip(t, 0, 1)[:, None]
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---- low level ----
def put(p, mat, P, F, N=None, uv=None, smooth=True, tint=None):
    """Prop.mesh, with normals given in local space. tint = linear rgb per vertex (use mat 'plain_FFFFFF')."""
    if tint is not None: p.geo.setdefault((p.cur, mat), []).append((p._x(P), [tuple(f) for f in F], ('n', p._r(np.asarray(N, float))), uv, np.asarray(tint, float))); return p
    return p.mesh(mat, P, F, ('n', p._r(np.asarray(N, float))) if N is not None else smooth, uv)
def weighted(P, F):
    """Area-weighted vertex normals: large faces win, so bevels shade as a soft edge round a flat plane."""
    P = np.asarray(P, float); N = np.zeros_like(P)
    for f in F:
        q = P[list(f)]; n = np.zeros(3)
        for i in range(1, len(f) - 1): n += np.cross(q[i] - q[0], q[i + 1] - q[0])
        a = np.linalg.norm(n); N[list(f)] += n * a
    return norm(N)
def bm_put(p, mat, bm, N=True):
    bm.verts.ensure_lookup_table(); bm.verts.index_update(); P = np.array([tuple(v.co) for v in bm.verts]); F = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); return put(p, mat, P, F, weighted(P, F) if N else None, smooth=False)
def slab(p, mat, c, half, bevel=.02, rot=(0, 0, 0), taper=1.0, seg=1, warp=0.0, seed=0):
    """Bevelled block with soft edges (44 tris). warp nudges the corners so hand-cut stone and timber never look machined."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); r = np.random.default_rng(seed)
    for v in bm.verts: k = taper if v.co.y > 0 else 1; o = (r.random(3) - .5) * 2 * warp; v.co = (v.co.x * half[0] * k + o[0], v.co.y * half[1] + o[1], v.co.z * half[2] * k + o[2])
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(half) * .8), segments=seg, affect='EDGES', profile=.7)
    with p.at(c, rot): bm_put(p, mat, bm)
    return p
def beam(p, mat, a, b, w, h=None, bevel=.012, up=(0, 1, 0), warp=0.0, seed=0):
    """Squared timber from a to b, w across and h along `up`."""
    a, b = V(*a), V(*b); L = np.linalg.norm(b - a); z = (b - a) / L; u = V(*up); u = norm(u - z * (u @ z)) if abs(u @ z) < .98 else norm(np.cross(z, V(1, 0, 0))); x = np.cross(u, z); h = h or w
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); r = np.random.default_rng(seed); M = np.stack([x, u, z], 1); c = (a + b) / 2
    for v in bm.verts: o = (r.random(3) - .5) * 2 * warp; q = V(v.co.x * w / 2 + o[0], v.co.y * h / 2 + o[1], v.co.z * L / 2); v.co = tuple(M @ q + c)
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, w * .4, h * .4), segments=1, affect='EDGES')
    return bm_put(p, mat, bm)
def frames(C, up=None):
    T = np.gradient(C, axis=0); T = norm(T); u = V(*up) if up is not None else (V(1, 0, 0) if abs(T[0][1]) > .7 else V(0, 1, 0)); U = []
    for t in T: u = norm(u - t * (u @ t)); U.append(u)
    U = np.array(U); return T, U, np.cross(T, U)
def sweep(p, mat, pts, radii, n=10, seg=8, prof=None, cap=(True, True), squash=1.0, up=None, uv=None, curve=True):
    """One welded tube along a smooth curve. prof(theta, t) scales the radius (flutes, root flare); squash flattens across `up`."""
    C = catmull(pts, n) if curve else np.array(pts, float); n = len(C); r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(radii)), radii); T, U, W = frames(C, up); A = np.linspace(0, TAU, seg, endpoint=False); P = []
    for i in range(n):
        for a in A: k = r[i] * (prof(a, i / (n - 1)) if prof else 1); P.append(C[i] + U[i] * math.cos(a) * k * squash + W[i] * math.sin(a) * k)
    F = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)]
    for end, on in ((0, cap[0]), (n - 1, cap[1])):
        if on: k = len(P); P.append(C[end] + T[end] * (r[end] * .35 * (1 if end else -1))); b = end * seg; F += [(b + (j + 1) % seg, b + j, k) if end == 0 else (b + j, b + (j + 1) % seg, k) for j in range(seg)]
    return put(p, mat, P, F, uv=[uv] * len(P) if uv else None)
def lathe(p, mat, c, prof, seg=16, squash=(1, 1), crisp=True):
    """Turned shape; repeats of a point in prof make a hard edge."""
    with p.at(c):
        runs, cur = [], [prof[0]]
        for a, b in zip(prof, prof[1:]):
            if a == b: runs.append(cur); cur = [b]
            else: cur.append(b)
        runs.append(cur)
        for q in runs:
            P = [(r * math.sin(t) * squash[0], y, r * math.cos(t) * squash[1]) for r, y in q for t in np.linspace(0, TAU, seg, endpoint=False)]
            put(p, mat, P, [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(len(q) - 1) for j in range(seg)])
    return p
def orb(p, mat, c, r, seg=10, rings=6, uv=None, rot=(0, 0, 0)):
    """Low-poly ellipsoid."""
    r = V(*([r] * 3 if np.isscalar(r) else r)); P = [(0, -r[1], 0)] + [(math.sin(t) * math.sin(f) * r[0], -math.cos(f) * r[1], math.cos(t) * math.sin(f) * r[2]) for f in np.linspace(0, math.pi, rings + 1)[1:-1] for t in np.linspace(0, TAU, seg, endpoint=False)] + [(0, r[1], 0)]; k = len(P) - 1; P = np.array(P)
    F = [(0, 1 + (j + 1) % seg, 1 + j) for j in range(seg)] + [(1 + i * seg + j, 1 + i * seg + (j + 1) % seg, 1 + (i + 1) * seg + (j + 1) % seg, 1 + (i + 1) * seg + j) for i in range(rings - 2) for j in range(seg)] + [(1 + (rings - 2) * seg + j, 1 + (rings - 2) * seg + (j + 1) % seg, k) for j in range(seg)]
    with p.at(c, rot): put(p, mat, P, F, norm(P / (r * r)), uv)
    return p
def ring(p, mat, c, R, r, seg=20, tube=6, rot=(0, 0, 0), squash=1.0):
    """Torus lying flat (axis y) before rot."""
    A = np.linspace(0, TAU, seg, endpoint=False); B = np.linspace(0, TAU, tube, endpoint=False); P = [((R + r * math.cos(b)) * math.sin(a), r * squash * math.sin(b), (R + r * math.cos(b)) * math.cos(a)) for a in A for b in B]
    with p.at(c, rot): put(p, mat, P, [(i * tube + j, ((i + 1) % seg) * tube + j, ((i + 1) % seg) * tube + (j + 1) % tube, i * tube + (j + 1) % tube) for i in range(seg) for j in range(tube)])
    return p
def disc(p, mat, c, r, rot=(0, 0, 0), seg=16):
    """Flat disc facing +y before rot."""
    with p.at(c, rot): p.mesh(mat, [(r * math.sin(t), 0, r * math.cos(t)) for t in np.linspace(0, TAU, seg, endpoint=False)], [tuple(range(seg))])
    return p
def ribbon(p, mat, pts, widths, n=10, side=(1, 0, 0), thick=.0, both=True, curve=True, twist=0.0):
    """Flat strip along a curve; both=True adds the back faces. side = the width direction at the start."""
    C = catmull(pts, n) if curve else np.array(pts, float); n = len(C); w = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(widths)), widths); T = norm(np.gradient(C, axis=0)); P, N = [], []
    for i in range(n):
        s = V(*side); s = norm(s - T[i] * (s @ T[i])); q = np.cross(T[i], s); a = math.radians(twist) * i / (n - 1); s, q = s * math.cos(a) + q * math.sin(a), q * math.cos(a) - s * math.sin(a); P += [C[i] - s * w[i] / 2, C[i] + s * w[i] / 2]; N += [q, q]
    P, N = np.array(P), np.array(N); F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)]; fn = np.cross(P[1] - P[0], P[2] - P[0]); 
    if fn @ N[0] < 0: F = [f[::-1] for f in F]
    put(p, mat, P + N * thick / 2, F, N)
    if both: put(p, mat, P - N * thick / 2, [f[::-1] for f in F], -N)
    return p

# ---- sculpted lumps ----
def sculpt(p, mat, prims, cuts=(), k=.1, res=None, tris=900, disp=None, paint=None, floor=None, tint=None):
    """Smooth-union SDF mesh with true gradient normals. cuts carve; disp(P) pushes the surface out; paint = [(mat, region)] recolours faces where region(centres) or region(centres, normals) < 0; floor drops faces below that height; tint(P, N) → linear rgb per vertex for soft painted blends."""
    import openvdb as vdb
    def f(Q):
        d = None
        for g in prims: v = g(Q); d = v if d is None else smin(d, v, k)
        if disp is not None: d = d - disp(Q)
        for g in cuts: d = np.maximum(d, -g(Q)) if not isinstance(g, tuple) else -smin(-d, g[0](Q), g[1])
        return d
    lo = np.min([g.lo for g in prims], 0); hi = np.max([g.hi for g in prims], 0); h = res or (hi - lo).max() / 44; lo = lo - 4 * h; n = np.ceil((hi + 4 * h - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]
    YZ = np.stack(np.meshgrid(ax[1], ax[2], indexing='ij'), -1).reshape(-1, 2); vol = np.stack([f(np.c_[np.full(len(YZ), x), YZ]).reshape(n[1], n[2]) for x in ax[0]]).astype(np.float32)
    g = vdb.FloatGrid(); g.background = float(3 * h); g.copyFromArray(np.clip(vol, -3 * h, 3 * h)); pts, tr, qd = g.convertToPolygons(isovalue=0.0, adaptivity=0.0); pts = np.asarray(pts, float) * h + lo
    me = bpy.data.meshes.new('b'); me.from_pydata(pts.tolist(), [], [tuple(int(v) for v in q) for q in qd] + [tuple(int(v) for v in t) for t in tr]); ob = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(ob); md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, tris / (2 * len(qd) + len(tr) + 1)); m2 = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m2.calc_loop_triangles()
    P = np.array([tuple(v.co) for v in m2.vertices]); F = np.array([tuple(t.vertices) for t in m2.loop_triangles]); bpy.data.objects.remove(ob); N = np.zeros_like(P); e = h * .35
    for i in range(3): o = np.zeros(3); o[i] = e; N[:, i] = f(P + o) - f(P - o)
    N = norm(N); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if (np.einsum('ij,ij->i', fn, N[F[:, 0]]) < 0).mean() > .5: F = F[:, ::-1]
    c = P[F].mean(1)
    if floor is not None: keep = P[F][:, :, 1].max(1) > floor; F, c = F[keep], c[keep]
    idx = np.zeros(len(F), int)
    for i, (_, reg) in enumerate(paint or [], 1): idx[(reg(c, norm(N[F].sum(1))) if reg.__code__.co_argcount == 2 else reg(c)) < 0] = i
    for i, m in enumerate([mat] + [q[0] for q in paint or []]):
        G = F[idx == i]
        if len(G): u, inv_ = np.unique(G, return_inverse=True); put(p, m, P[u], inv_.reshape(-1, 3).tolist(), N[u], tint=None if tint is None or i else tint(P[u], N[u]))
    return p
def rock(p, col, c, r, seed=1, n=18, bevel=.10, rot=(0, 0, 0), moss=None, dark=None, lift=.72):
    """Chunky faceted boulder standing on the ground: convex hull of a few scattered points, soft bevels, moss blended on top, grime below."""
    rg = np.random.default_rng(seed); r = V(*([r] * 3 if np.isscalar(r) else r)); d = norm(rg.normal(size=(n * 4, 3))); pick = [d[0]]
    for q in d[1:]:
        if len(pick) < n and min(np.linalg.norm(q - o) for o in pick) > 1.75 / math.sqrt(n): pick.append(q)
    P = np.array(pick) * (.84 + .26 * rg.random((len(pick), 1))) * r; P = P @ rotm(*rot).T + V(*c); P[:, 1] = np.where(P[:, 1] < 0, -.08, P[:, 1]); low = P[P[:, 1] < 0]; bm = bmesh.new()
    for q in P: bm.verts.new(tuple(q))
    def hull_(deg): bmesh.ops.convex_hull(bm, input=bm.verts[:]); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(deg), verts=bm.verts[:], edges=bm.edges[:])
    hull_(8); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel * r.min(), segments=1, affect='EDGES', clamp_overlap=True); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=r.min() * .05); bmesh.ops.delete(bm, geom=bm.faces[:], context='FACES_ONLY')
    for e in bm.edges[:]: bm.edges.remove(e)
    hull_(2); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < -.045], context='FACES_ONLY'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.verts.ensure_lookup_table(); bm.verts.index_update(); bm.normal_update(); Q = np.array([tuple(v.co) for v in bm.verts]); F = [[v.index for v in f.verts] for f in bm.faces]
    if sum(np.array(f.normal) @ (np.array(f.calc_center_median()) - V(*c)) for f in bm.faces) < 0: F = [f[::-1] for f in F]
    bm.free(); N = weighted(Q, F); k = hexlin(col); T = np.tile(k, (len(Q), 1)); top = Q[:, 1].max(); T = mix(T, k * V(.62, .60, .70), sstep(top * .45, 0, Q[:, 1]) * .7)
    if moss: T = mix(T, hexlin(moss), sstep(.62, .92, N[:, 1]) * sstep(top * .35, top * .7, Q[:, 1]))
    return put(p, 'plain_FFFFFF', Q, F, N, tint=T)
def face_z(f, x, y, s=1, z0=2.0):
    """Surface depth of an SDF along z, coming from side s."""
    z = np.full(len(x), s * z0)
    for _ in range(60): z = z - s * np.clip(f(np.c_[x, y, z]), -.2, .2) * .9
    return z

# ---- foliage ----
def _cell(cell, u, v, inset=.012): a, b = CELL[cell] if isinstance(cell, str) else cell; k = lambda t: inset + t * (1 - 2 * inset); return (a + k(u), b + k(v))
def solid_uv(tone): return _cell('solid', .5, tone, .04)
def cards(p, mat, C, NRM, SH, sizes, cell='round', rng=None, roll=None, aspect=1.0, ao=None):
    """Leaf cards at C, facing NRM, shaded with normals SH. roll=None spins each one freely, else the card's v axis points along roll[i]."""
    rng = rng or np.random.default_rng(1); P, N, UV, F = [], [], [], []
    for i in range(len(C)):
        n = norm(NRM[i]); w = norm(np.cross(rng.normal(size=3), n)) if roll is None else norm(roll[i] - n * (roll[i] @ n)); u = np.cross(w, n); z = sizes[i] / 2; b = len(P)
        P += [C[i] - u * z * aspect - w * z, C[i] + u * z * aspect - w * z, C[i] + u * z * aspect + w * z, C[i] - u * z * aspect + w * z]; N += [SH[i]] * 4; F.append((b, b + 1, b + 2, b + 3)); o = 0 if ao is None else 2 * int(ao[i]); UV += [(a, b_ + o) for a, b_ in (_cell(cell, 0, 0), _cell(cell, 1, 0), _cell(cell, 1, 1), _cell(cell, 0, 1))]
    return put(p, mat, P, F, N, UV)
def fib(n, rng):
    i = np.arange(n) + .5; f = np.arccos(1 - 2 * i / n); t = math.pi * (1 + 5 ** .5) * i + rng.random() * 6; return np.c_[np.cos(t) * np.sin(f), np.cos(f), np.sin(t) * np.sin(f)]
def crown(p, col, clumps, n=420, size=1.3, seed=1, cell='round', blob=.80, tone=.30, seg=(9, 6), fins=.07, tilt=.36, ground=0.0, soft=.45, bury=.80, under=1.0, out=(.90, 1.05), centre=None, blobs=True, blossom=None):
    """A tree crown: overlapping ellipsoid clumps [(centre, radii)]. Each has a solid dark inner shape and a coat of leaf cards; normals mix clump and whole-crown roundness so light falls in one soft split.
    blossom=(colour, share, cell, size) swaps a share of the outer cards for flowers. under < 1 thins the shaded underside."""
    rng = np.random.default_rng(seed); K = [(V(*c), V(*([r] * 3 if np.isscalar(r) else r))) for c, r in clumps]; lo = np.min([c - r for c, r in K], 0); hi = np.max([c + r for c, r in K], 0); mid = V(*centre) if centre is not None else (lo + hi) / 2 - V(0, (hi - lo)[1] * .12, 0); R = (hi - lo) / 2; mat = LEAF(col)
    inside = lambda Q, i: np.any([np.linalg.norm((Q - c) / r, axis=1) < bury for j, (c, r) in enumerate(K) if j != i] or [np.zeros(len(Q), bool)], axis=0)
    if blobs:
        for c, r in K: orb(p, mat, c, r * blob, *seg, uv=[solid_uv(tone)] * (2 + seg[0] * (seg[1] - 1)), rot=(0, rng.random() * 90, 0))
    D = fib(400, rng); ex = [((~inside(c + D * r, i)).mean(), r) for i, (c, r) in enumerate(K)]; area = np.array([e * (r[0] * r[1] + r[1] * r[2] + r[0] * r[2]) for e, r in ex]); area /= area.sum(); C, NR, SH, AO = [], [], [], []
    for i, (c, r) in enumerate(K):
        d = fib(max(6, int(n * area[i] / max(ex[i][0], .05))), rng); Q = c + d * r * (out[0] + (out[1] - out[0]) * rng.random((len(d), 1))); ok = (Q[:, 1] > ground) & ~inside(Q, i) & (rng.random(len(d)) < np.where(d[:, 1] < -.35, under, 1)); d, Q = d[ok], Q[ok]
        nn = norm(d / r); s = norm(nn * (1 - soft) + norm((Q - mid) / R) * soft + V(0, .10, 0)); g = norm(nn + rng.normal(size=nn.shape) * tilt); fin = rng.random(len(d)) < fins; g[fin] = norm(np.cross(nn[fin], rng.normal(size=(fin.sum(), 3)))) if fin.any() else g[fin]; C.append(Q); NR.append(g); SH.append(s)
        near = np.min([np.linalg.norm((Q - c2) / r2, axis=1) for j, (c2, r2) in enumerate(K) if j != i] or [np.full(len(Q), 9.)], axis=0); AO.append(np.clip((1.22 - near) / .40, 0, 1) * 3.2 + np.clip(-s[:, 1] - .1, 0, 1) * 2.4 + rng.random(len(Q)) * .8)
    C, NR, SH, AO = np.vstack(C), np.vstack(NR), np.vstack(SH), np.clip(np.concatenate(AO), 0, 6).astype(int); Z = size * (.78 + .44 * rng.random(len(C)))
    if blossom:
        bc, share, bcell, bs = blossom; b = (rng.random(len(C)) < share * np.clip(1.1 + SH[:, 1], .15, 1.6)); cards(p, LEAF(bc), C[b] + SH[b] * size * .10, norm(SH[b] + NR[b] * .5), SH[b], Z[b] / size * bs, bcell, rng); C, NR, SH, Z, AO = C[~b], NR[~b], SH[~b], Z[~b], AO[~b]
    return cards(p, mat, C, NR, SH, Z, cell, rng, ao=AO)
def trunk(p, mat, pts, radii, seg=10, n=8, flare=.9, lobes=5, ph=.6, flute=.05, hgt=.22):
    """Tree stem with buttress roots: lobes swell towards the ground, soft flutes run up."""
    return sweep(p, mat, pts, radii, n, seg, lambda a, t: 1 + flare * max(0, 1 - t / hgt) ** 2.0 * (.55 + .45 * math.cos(lobes * a + ph)) + flute * math.cos(3 * a + ph * 2 + t * 3), cap=(False, True))
def tuft(p, col, c, size, n=3, seed=0, spread=.12, cell='blade', squat=1.0):
    """Crossed grass cards standing on the ground."""
    r = np.random.default_rng(seed); C, N, S = [], [], []; 
    for i in range(n): a = math.pi * (i + r.random() * .4) / n; C.append(V(*c) + V((r.random() - .5) * spread, size / 2 * squat, (r.random() - .5) * spread)); N.append(V(math.sin(a), 0, math.cos(a))); S.append(norm(V(math.sin(a) * .2, 1, math.cos(a) * .2)))
    return cards(p, LEAF(col), C, N, S, [size] * n, cell, r, [V(0, 1, 0)] * n)
def daisy(p, petal, eye, c, r, n=6, tilt=(0, 0, 0), cup=.25, seg=1):
    """Low flower: n petals (2 tris each) and a domed eye."""
    P, F, N = [], [], []
    for i in range(n): a = TAU * i / n; w = math.pi / n * .92; b = len(P); P += [(0, 0, 0), (math.sin(a - w) * r * .66, r * cup * .7, math.cos(a - w) * r * .66), (math.sin(a) * r, r * cup, math.cos(a) * r), (math.sin(a + w) * r * .66, r * cup * .7, math.cos(a + w) * r * .66)]; F.append((b, b + 1, b + 2, b + 3)); N += [norm(V(math.sin(a) * .25, 1, math.cos(a) * .25))] * 4
    with p.at(c, tilt): put(p, petal, P, F, N); put(p, petal, P, [f[::-1] for f in F], N); orb(p, eye, (0, r * .10, 0), (r * .27, r * .16, r * .27), 6, 3)
    return p
def spiral(p, mat, c, R, w, turns=2.2, rot=(0, 0, 0), n=26, thick=.02, gap=None):
    """Carved spiral line facing +z before rot."""
    A = np.linspace(.35, turns * TAU, n); P, F = [], []
    for a in A: r = R * a / (turns * TAU); k = w * (.55 + .45 * min(1, r / R * 1.6)) / 2; P += [((r - k) * math.cos(a), (r - k) * math.sin(a), thick), ((r + k) * math.cos(a), (r + k) * math.sin(a), thick)]
    F = [(2 * i + 1, 2 * i + 3, 2 * i + 2, 2 * i) for i in range(n - 1)]
    with p.at(c, rot): put(p, mat, P, F, [(0, 0, 1)] * len(P))
    return p

# ---- trees ----
def boughs(p, mat, L, seg=5, n=5):
    for a, b, c, r in L: sweep(p, mat, [a, b, c], [r, r * .74, r * .42], n, seg, cap=(False, False))
def strip(p, mat, pts, w, normal, cell, ao=0):
    """Bent leaf card along pts (root to tip) with widths w; v runs 0 → 1 from pts[0]."""
    n = len(pts); P, UV, N = [], [], []; pts = [V(*q) for q in pts]; side = norm(np.cross(pts[-1] - pts[0], normal))
    for i, q in enumerate(pts): P += [q - side * w[i] / 2, q + side * w[i] / 2]; N += [normal] * 2; UV += [_cell(cell, 0, i / (n - 1)), _cell(cell, 1, i / (n - 1))]
    return put(p, mat, P, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)], N, [(u, v + 2 * ao) for u, v in UV])
def conifer(p, H=8.6, R0=2.2, col='2F7D5B', tiers=7, seed=1, snow=None, bark=DARK_BARK, y0=1.75, lean=.0):
    """Tiered fir: each tier is a dark solid skirt under two rows of drooping boughs."""
    rng = np.random.default_rng(seed); mat = LEAF(col); trunk(p, bark, [(0, -.12, 0), (0, H * .3, 0), (lean, H * .62, 0), (lean, H * .93, 0)], [R0 * .15, R0 * .115, R0 * .075, .03], 8, 7, flare=.8, lobes=4)
    for i in range(tiers):
        t = i / (tiers - 1); y = y0 + (H - y0 - 1.35) * t ** .93; R = R0 * (1 - t) ** .82 + .52; x = lean * min(1, y / H / .62); drop = R * .40; a0 = rng.random() * 6; m = 9 if t < .6 else 7
        A = np.linspace(0, TAU, 10, endpoint=False) + a0; P = [(x, y + R * .62, 0)] + [(x + math.sin(a) * R * .74, y - drop * .60 + (.06 if j % 2 else -.08) * R, math.cos(a) * R * .74) for j, a in enumerate(A)]
        put(p, mat, P, [(0, 1 + j, 1 + (j + 1) % 10) for j in range(10)], [(0, 1, 0)] + [norm(V(math.sin(a), .35, math.cos(a))) for a in A], [solid_uv(.26)] + [solid_uv(.14)] * 10)
        for row, (k, up, off, ao) in enumerate([(1.0, 0.0, 0, 1), (.80, .24, .5, 0)]):
            for j in range(m):
                a = a0 + TAU * (j + off + (rng.random() - .5) * .35) / m; d = V(math.sin(a), 0, math.cos(a)); r = R * k * (.92 + .2 * rng.random()); b = V(x, y + R * up, 0); w = r * (.95 if m == 9 else 1.15); nn = norm(d * .80 + V(0, .62, 0)); q = [b + d * r * .10 + V(0, r * .34, 0), b + d * r * .62 + V(0, r * .02, 0), b + d * r * 1.06 - V(0, drop * k * 1.05, 0)]
                strip(p, mat, q, [w * .9, w, w * .9], nn, 'needle', ao=ao + (1 if row == 0 and t < .5 else 0))
                if snow and (row == 1 or j % 2 == 0): u = V(0, .085 * R0 / 2.2 + .03, 0) + d * .03; strip(p, LEAF(snow), [q[0] + u * 1.2, q[1] * .97 + q[0] * .03 + u, q[1] * .30 + q[2] * .70 + u * .7], [w * .78, w * .80, w * .66], norm(nn + V(0, .5, 0)), 'needle')
    for j in range(3): a = math.pi * j / 3; d = V(math.sin(a), 0, math.cos(a)); strip(p, LEAF(snow) if snow and j == 0 else mat, [V(lean, H - 1.95, 0), V(lean, H + .15, 0)], [1.25, 1.05], norm(d + V(0, .4, 0)), 'needle')
    return p
HEDGE = '4F9340'
def hedge_run(p, L=2.0, H=1.42, D=.50, col=HEDGE, seed=2, n=118):
    rng = np.random.default_rng(seed); mat = LEAF(col); A = np.linspace(0, math.pi, 7); prof = [(D * .86, 0), (D * .92, H * .45)] + [(D * .90 * math.cos(a), H * .74 + H * .20 * math.sin(a)) for a in A] + [(-D * .92, H * .45), (-D * .86, 0)]; m = len(prof); P, N, UV = [], [], []
    for x in (-L / 2, L / 2):
        for i, (z, y) in enumerate(prof): P.append((x, y, z)); N.append(norm(V(0, .25 + 1.3 * max(0, y / H - .55), z / D))); UV.append(solid_uv(.16 + .22 * y / H))
    put(p, mat, P, [(i, i + m, i + m + 1, i + 1) for i in range(m - 1)] + [tuple(range(m)), tuple(range(2 * m - 1, m - 1, -1))], N, UV); C, G, S, AO = [], [], [], []
    for i in range(n):
        t = (i + .5) / n; per = 2 * H * .78 + 2.2 * D; s = ((t * 1.618 * 7) % 1) * per; x = -L / 2 + L * t; h = H * .78
        if s < h: z, y, nn = D, s, V(0, .12, 1)
        elif s < h + 2.2 * D: a = math.pi * (s - h) / (2.2 * D); z, y, nn = D * math.cos(a), h + H * .20 * math.sin(a), V(0, math.sin(a) + .1, math.cos(a))
        else: z, y, nn = -D, per - s, V(0, .12, -1)
        y = max(.20, y); q = V(x, y, z) + V(0, 0, 0) + norm(nn) * (rng.random() - .35) * .09; C.append(q); G.append(norm(norm(nn) + rng.normal(size=3) * .33)); S.append(norm(nn + V(0, .35 * y / H, 0) + rng.normal(size=3) * .06)); AO.append(int(np.clip((1 - y / H * 1.8) * 3.4 + rng.random(), 0, 5)))
    return cards(p, mat, C, G, S, .60 * (.8 + .4 * rng.random(n)), 'small', rng, ao=AO)
def hedge_pier(p, H=1.66, R=.60, col=HEDGE, seed=5):
    crown(p, col, [((0, H * .40, 0), (R * 1.02, H * .56, R * 1.02)), ((0, H * .60, 0), (R * 1.02, H * .42, R * 1.02))], n=170, size=.42, seed=seed, cell='small', centre=(0, H * .35, 0), blob=.86, tilt=.12, fins=.0, bury=.86, tone=.28, ground=.12); return p

# ---- joinery, metalwork, masonry ----
def extrude(p, mat, poly, t, bevel=0.0, c=(0, 0, 0), rot=(0, 0, 0)):
    """Outline in x,y (counter-clockwise seen from +z), t thick along z, centred on z=0."""
    bm = bmesh.new(); A = [bm.verts.new((x, y, t / 2)) for x, y in poly]; B = [bm.verts.new((x, y, -t / 2)) for x, y in poly]; n = len(poly); bm.faces.new(A); bm.faces.new(B[::-1])
    for i in range(n): bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
    if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6], offset=bevel, segments=1, affect='EDGES')
    with p.at(c, rot):
        if bevel: bm_put(p, mat, bm)
        else: p._bm(mat, bm, False)
    return p
def bar(p, mat, a, b, w, h=None, up=(0, 1, 0)):
    """Plain square bar, 12 tris."""
    return beam(p, mat, a, b, w, h, 0, up)
def rod(p, mat, a, b, r, seg=6, rb=None, cap=False):
    return sweep(p, mat, [a, b], [r, r if rb is None else rb], 2, seg, cap=(cap, cap), curve=False)
def monolith(p, mat, h, w, d, seed=1, lean=0.0, rings=6, topw=.62, rough=.10, tint=None):
    """Tall sarsen: eight-sided, waisted and worn; the +z side stays flat enough to carve."""
    rg = np.random.default_rng(seed); base = [(-1, -.72), (-.70, -1), (.70, -1), (1, -.72), (1, .70), (.72, 1), (-.72, 1), (-1, .70)]; P = []
    for i in range(rings):
        t = i / (rings - 1); k = 1 + (topw - 1) * t ** 1.4 + .06 * math.sin(t * 5 + seed); y = -.25 + (h + .25) * t
        for x, z in base: j = rg.random(3) - .5; P.append((x * w / 2 * k + lean * t * t + j[0] * rough * w * .5, y + (j[1] * rough * h * .10 if 0 < i < rings - 1 else (abs(x + .25) * -.16 * h * .35 if i else 0)), z * d / 2 * (1 + (topw - 1) * .5 * t) + (0 if z > .9 else j[2] * rough * d * .6)))
    P.append((lean, h * 1.012, 0)); F = [(i * 8 + (j + 1) % 8, i * 8 + j, (i + 1) * 8 + j, (i + 1) * 8 + (j + 1) % 8) for i in range(rings - 1) for j in range(8)] + [((rings - 1) * 8 + (j + 1) % 8, (rings - 1) * 8 + j, rings * 8) for j in range(8)]
    P = np.array(P); return put(p, mat, P, F, weighted(P, F), tint=None if tint is None else tint(P))
EMBERS = [(0, '#7A3A1E'), (.30, '#B8661F'), (.58, '#E8A03A'), (.80, '#FFD27A'), (1, '#FFF4D2')]
def _ember(t): ts = [q for q, _ in EMBERS]; cs = np.array([hexlin(h) for _, h in EMBERS]); return np.array([np.interp(t, ts, cs[:, i]) for i in range(3)]) / 1.25   # the glow material multiplies by 1.5: only the lit edges may bloom
def crystal(p, c, h, r, rot=(0, 0, 0), seed=0, seg=6):
    """Cut point of glowing chalk-gold: uneven six-sided shaft, sheared tip, each facet its own tone (dark at the root, hot at the tip) and a bright line along the edges that face the lamp."""
    g = np.random.default_rng(seed); A = np.linspace(0, TAU, seg, endpoint=False) + g.uniform(-.16, .16, seg); r0, r1 = r * g.uniform(.74, .88, seg), r * g.uniform(.90, 1.10, seg); y1 = h * g.uniform(.54, .78, seg); top = V(r * g.uniform(-.25, .25), h, r * g.uniform(-.25, .25)); ring = lambda R, y: [V(math.sin(t) * q, yy, math.cos(t) * q) for t, q, yy in zip(A, R, y)]
    lo, hi = ring(r0, [-.06] * seg), ring(r1, y1); P, F, C = [], [], []
    def face(pts, tones): b = len(P); P.extend(pts); F.append(tuple(range(b, b + len(pts)))); C.extend(_ember(np.clip(t, 0, 1)) for t in tones)
    for j in range(seg):
        k = (j + 1) % seg; am = A[j] + math.pi / seg; lit = .5 + .5 * math.cos(am - .55); u = .12 + .50 * lit + g.uniform(-.05, .05); mid = [q * .42 + w * .58 for q, w in ((lo[j], hi[j]), (lo[k], hi[k]))]
        face([lo[j], lo[k], mid[1], mid[0]], [u * .35, u * .35, u * .80, u * .80]); face([mid[0], mid[1], hi[k], hi[j]], [u * .80, u * .80, u + .08, u + .08]); face([hi[j], hi[k], top], [u + .24, u + .16, u + .40])
        if math.cos(A[j] - .55) > -.25:   # lit edges
            n = V(math.sin(A[j]), 0, math.cos(A[j])); s_ = V(math.cos(A[j]), 0, -math.sin(A[j])) * r * .075; e = n * r * .03; m0 = lo[j] * .75 + hi[j] * .25; face([m0 + e, m0 + e + s_ * .4, hi[j] + e + s_, hi[j] + e - s_], [.55, .55, 1, 1]); face([hi[j] + e - s_, hi[j] + e + s_, top + e], [1, 1, 1])
    with p.at(c, rot): put(p, 'glow_FFFFFF', P, F, weighted(P, F), tint=C)
    return p
def crystal_cluster(p, c, h, r, lean=(0, 0), seed=0, kids=3, base=True):
    """One tall point with smaller ones splaying out of a broken stone foot. lean: degrees (x, z) of the tall one."""
    g = np.random.default_rng(seed); crystal(p, c, h, r, (lean[0], 0, lean[1]), seed); a0 = g.random() * TAU
    for i in range(kids): a = a0 + TAU * i / kids + g.uniform(-.3, .3); d = r * g.uniform(1.1, 1.5); t = g.uniform(20, 36); q = h * g.uniform(.36, .62); crystal(p, (c[0] + math.sin(a) * d, c[1], c[2] + math.cos(a) * d), q, r * g.uniform(.50, .70), (t * math.cos(a) + lean[0] * .5, 0, -t * math.sin(a) + lean[1] * .5), seed * 7 + i + 1)
    if base: rock(p, '#A99B8C', (c[0], c[1], c[2]), (r * 2.3, r * 1.1, r * 2.0), seed + 3, 9, .16)
    return p
def cartwheel(p, c, R, w=.07, spokes=8, rim=WOOD_D, spoke=WOOD, hub=IRON, tyre=IRON, seg=20):
    """Spoked wooden wheel on the x axis."""
    with p.at(c, (0, 0, 90)):
        for m, r0, r1, h in ((tyre, R * .955, R, w * .5), (rim, R * .82, R * .955, w * .42)):
            A = np.linspace(0, TAU, seg, endpoint=False); pr = [(r0, -h), (r1, -h), (r1, h), (r0, h)]
            for i in range(4): (ra, ya), (rb_, yb) = pr[i], pr[(i + 1) % 4]; p.mesh(m, [(math.sin(a) * ra, ya, math.cos(a) * ra) for a in A] + [(math.sin(a) * rb_, yb, math.cos(a) * rb_) for a in A], [(j, (j + 1) % seg, seg + (j + 1) % seg, seg + j) for j in range(seg)], i in (1, 3))
        for i in range(spokes): a = TAU * i / spokes; d = V(math.sin(a), 0, math.cos(a)); bar(p, spoke, d * R * .12, d * R * .84, w * .55, w * .42)
        lathe(p, hub, (0, 0, 0), [(0, -w * .95), (R * .09, -w * .95), (R * .09, -w * .95), (R * .15, -w * .5), (R * .15, w * .5), (R * .09, w * .95), (R * .09, w * .95), (0, w * .95)], 10)
    return p
def loft(p, mat, rows, close=False, flip=False, both=False):
    """Skin through rows of equal-length point lists."""
    P = np.array([q for r in rows for q in r], float); m = len(rows[0]); F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(len(rows) - 1) for j in range(m if close else m - 1)]
    if flip: F = [f[::-1] for f in F]
    put(p, mat, P, F, weighted(P, F)); 
    if both: put(p, mat, P, [f[::-1] for f in F], -weighted(P, F))
    return p
def hull(p, L, B, D, sheer=.16, draft=.18, n=11, skin=CREAM, strake=TEAL, inside=WOOD, rail=WOOD_D, transom=.72, top=.22, floor=.16, t=.035, deck=None, zoff=0.0):
    """Clinker hull along z, bow at +z, waterline y=0. skin below, strake = the top plank, rail = gunwale. deck=(material, height) covers it over instead of leaving it open."""
    Z = np.linspace(-1, 1, n); S = np.array([(0, -1), (.42, -.93), (.76, -.58), (.94, -.10), (1.0, .42), (1.03, 1 - top), (1.05, 1.0)])
    def row(z, k=1.0, lift=0.0):
        b = B / 2 * (transom + (1 - transom) * math.sin((z + 1) * math.pi / 2)) if z < 0 else B / 2 * max(.018, 1 - z ** 2.3) ** .72; y0 = -draft + (max(0, z) ** 3) * (draft + D * .22); y1 = D - draft + sheer * (z ** 2 * (1.35 if z > 0 else .5)); zz = z * L / 2 + zoff + max(0, z) ** 4 * .10 * L * 0; R = []
        for x, y in S: Y = y0 + (y1 - y0) * (y + 1) / 2; R.append((x * b * k, max(Y, -draft + lift) if lift else Y, zz + (y + 1) * .05 * L * max(0, z) ** 3))
        return R, y1
    outer = [row(z)[0] for z in Z]
    for sx in (1, -1):
        f = lambda rows, a, b: [[(sx * x, y, z) for x, y, z in r[a:b]] for r in rows]; loft(p, skin, f(outer, 0, 6), flip=sx < 0); loft(p, strake, f(outer, 5, 7), flip=sx < 0)
        inner = [[(max(0, x - t), max(y, -draft + floor), z) for x, y, z in r] for r in outer]
        if not deck: loft(p, inside, f(inner, 0, 7), flip=sx > 0)
        rl = [[(sx * (r[6][0] + .030), r[6][1] - .02, r[6][2]), (sx * (r[6][0] + .030), r[6][1] + .025, r[6][2]), (sx * max(0, r[6][0] - t - .02), r[6][1] + .025, r[6][2]), (sx * max(0, r[6][0] - t - .02), r[6][1] - .02, r[6][2])] for r in outer]; loft(p, rail, rl, close=True, flip=sx < 0)
    tr = outer[0]; P = [(x, y, z) for x, y, z in tr] + [(-x, y, z) for x, y, z in tr[::-1]]; p.mesh(strake, P, [tuple(range(len(P)))[::-1]]); 
    if not deck: p.mesh(inside, [(x * .97, max(y, -draft + floor), z + t) for x, y, z in P], [tuple(range(len(P)))])
    if deck: m, h = deck; loft(p, m, [[(-r[6][0], r[6][1] - h, r[6][2]), (0, r[6][1] - h + .05, r[6][2]), (r[6][0], r[6][1] - h, r[6][2])] for r in outer], flip=True)
    return outer

# ---- tether orbs ----
def strap(p, mat, dirs, w, c, r0, r1):
    """Raised metal strip laid along unit directions on a globe centred at c."""
    D = norm(np.array(dirs, float)); T = norm(np.gradient(D, axis=0)); S = norm(np.cross(T, D)); w = np.interp(np.linspace(0, 1, len(D)), np.linspace(0, 1, len(np.atleast_1d(w))), np.atleast_1d(w))[:, None] / 2; c = V(*c); P = np.stack([c + D * r0 - S * w, c + D * r1 - S * w * .72, c + D * r1 + S * w * .72, c + D * r0 + S * w], 1).reshape(-1, 3); N = np.stack([norm(-S + D * .1), norm(D * 1.2 - S * .5), norm(D * 1.2 + S * .5), norm(S + D * .1)], 1).reshape(-1, 3)
    F = [(4 * i + j, 4 * i + j + 1, 4 * i + j + 5, 4 * i + j + 4) for i in range(len(D) - 1) for j in range(3)]; q = P[list(F[1])]
    if np.cross(q[1] - q[0], q[2] - q[0]) @ D[0] < 0: F = [f[::-1] for f in F]
    return put(p, mat, P, F, N)
def tether_orb(name, metal, trim, low, mid, high, pattern, crown_):
    """Lantern globe: glowing amber heart in 'base', openwork 'lid' hinged at the back (rotate.x negative opens it). Centre (0, .11, 0)."""
    p = Prop(name); R, C, ys = .110, V(0, .110, 0), .044; hz = -math.sqrt(R * R - ys * ys); lat0 = math.asin(ys / R); m, t = 'plain_' + metal, 'plain_' + trim
    at = lambda lon, lat: (math.sin(lon) * math.cos(lat), math.sin(lat), math.cos(lon) * math.cos(lat)); rim = lambda y, r: math.sqrt(max(0, r * r - y * y))
    def path(fn, a, b, n): return [at(fn(l), l) for l in np.linspace(a, b, n)]
    with p.node('base', tuple(C)):
        seg, rings = 13, 8; L, M, H = hexlin(low), hexlin(mid), hexlin(high); r = .0925; Q = [(0, -1, 0)] + [(math.sin(f) * math.sin(a), -math.cos(f), math.sin(f) * math.cos(a)) for f in np.linspace(0, math.pi, rings + 1)[1:-1] for a in np.linspace(0, TAU, seg, endpoint=False)] + [(0, 1, 0)]; Q = np.array(Q); k = len(Q) - 1
        F = [(0, 1 + (j + 1) % seg, 1 + j) for j in range(seg)] + [(1 + i * seg + j, 1 + i * seg + (j + 1) % seg, 1 + (i + 1) * seg + (j + 1) % seg, 1 + (i + 1) * seg + j) for i in range(rings - 2) for j in range(seg)] + [(1 + (rings - 2) * seg + j, 1 + (rings - 2) * seg + (j + 1) % seg, k) for j in range(seg)]
        put(p, 'glow_FFFFFF', Q * r + C, F, Q, tint=mix(mix(np.tile(L, (len(Q), 1)), M, sstep(-.95, -.1, Q[:, 1])), H, sstep(-.05, .80, Q[:, 1])))
        lathe(p, m, tuple(C), [(rim(ys - .011, .096), ys - .011), (rim(ys - .011, R) + .001, ys - .011), (rim(ys, R) + .002, ys - .001), (rim(ys, R) + .002, ys - .001), (.080, ys - .001)], 18)
        lathe(p, t, (0, 0, 0), [(0, .002), (.036, .0), (.046, .006), (.046, .006), (.044, .014), (.030, .020)], 9); pattern(p, m, t, path, strap, C, R, -math.pi / 2 + .36, lat0 - .08, 'base')
        rod(p, t, (-.020, .110 + ys, hz - .006), (.020, .110 + ys, hz - .006), .0085, 6, cap=True)
    with p.node('lid', (0, .110 + ys, hz - .006)):
        lathe(p, m, tuple(C), [(.080, ys + .001), (rim(ys, R) + .002, ys + .001), (rim(ys, R) + .002, ys + .001), (rim(ys + .010, R) + .001, ys + .010), (rim(ys + .010, .096), ys + .010)], 18); pattern(p, m, t, path, strap, C, R, lat0 + .07, math.pi / 2 - .30, 'lid')
        lathe(p, t, (0, .110, 0), [(.034, .100), (.036, .108), (.036, .108), (.022, .114), (.013, .122), (.016, .128), (0, .131)], 10); crown_(p, m, t); beam(p, t, (0, .110 + ys + .004, hz - .006), (0, .110 + ys + .024, hz + .004), .026, .008, .002, up=(0, 0, -1))
    p.save(ground=False, ao=.55, dist=.03); return p
def loop_(p, mat, y, r=.018, t=.0042, rot=0): ring(p, mat, (0, y, 0), r, t, 12, 4, (90, rot, 0))
