"""fellkit: sculpt seamless, skinned, vertex-painted toon models from smooth SDF shapes, headless in Blender.

Run:  blender -b --factory-startup --python blender/build.py -- creatures/clovub
Coordinates are GAME space: +x = the model's LEFT, +y = up, +z = FORWARD (it faces +z), metres, feet on y=0.
Bones have identity rest rotation, so only their positions matter. Mirror helpers write both sides at once.
"""
import bpy, bmesh, json, math, os, struct
import numpy as np
import openvdb as vdb

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = lambda *a: np.array(a, dtype=np.float64)

def hexlin(h):
    """'#RRGGBB' → linear rgb"""
    if not isinstance(h, str): return np.array(h, float)
    c = np.array([int(h.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def rotm(rx=0, ry=0, rz=0):
    """Euler degrees, applied x then y then z."""
    a, b, c = np.radians([rx, ry, rz]); ca, sa, cb, sb, cc, sc = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c)
    X = np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]]); Y = np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]); Z = np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]])
    return Z @ Y @ X

def norm(v): v = np.asarray(v, float); return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / max(k, 1e-9); return np.minimum(a, b) - h * h * h * k / 6
def smax(a, b, k): return -smin(-a, -b, k)

# ---------- signed distance primitives: each returns f(P[N,3]) -> [N] ----------
def ball(c, r, rot=None):
    c = V(*c); r = np.array([r] * 3 if np.isscalar(r) else r, float); R = rotm(*rot).T if rot else None
    def f(P):
        q = P - c
        if R is not None: q = q @ R.T
        k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1); return k0 * (k0 - 1) / (k1 + 1e-9)
    f.lo, f.hi = c - r.max(), c + r.max(); return f
def limb(a, b, ra, rb):
    a, b = V(*a), V(*b); ba = b - a; l2 = ba @ ba
    def f(P):
        t = np.clip((P - a) @ ba / l2, 0, 1); return np.linalg.norm(P - a - t[:, None] * ba, axis=1) - (ra + (rb - ra) * t)
    m = max(ra, rb); f.lo, f.hi = np.minimum(a, b) - m, np.maximum(a, b) + m; return f
def rbox(c, half, r=0.02, rot=None):
    c, h = V(*c), V(*half) - r; R = rotm(*rot).T if rot else None
    def f(P):
        q = P - c
        if R is not None: q = q @ R.T
        q = np.abs(q) - h; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - r
    m = np.linalg.norm(V(*half)); f.lo, f.hi = c - m, c + m; return f
def torus(c, R0, r0, rot=None, squash=1.0):
    c = V(*c); R = rotm(*rot).T if rot else None
    def f(P):
        q = P - c
        if R is not None: q = q @ R.T
        return np.hypot(np.hypot(q[:, 0], q[:, 2]) - R0, q[:, 1] / squash) - r0
    m = R0 + r0 * max(1, squash); f.lo, f.hi = c - m, c + m; return f
def plane(p, n):
    """Half-space for paint/cuts: negative on the side OPPOSITE to n."""
    p, n = V(*p), norm(V(*n)); f = lambda P: (P - p) @ n; f.lo, f.hi = V(-9, -9, -9), V(9, 9, 9); return f
def field(fn):
    """Wrap any numpy function of (x,y,z) arrays: field(lambda x,y,z: y-0.2+0.02*np.sin(x*40))."""
    f = lambda P: fn(P[:, 0], P[:, 1], P[:, 2]); f.lo, f.hi = V(-9, -9, -9), V(9, 9, 9); return f
def union(*fs):
    f = lambda P: np.min([g(P) for g in fs], axis=0); f.lo, f.hi = V(-9, -9, -9), V(9, 9, 9); return f
def inter(*fs):
    f = lambda P: np.max([g(P) for g in fs], axis=0); f.lo, f.hi = V(-9, -9, -9), V(9, 9, 9); return f
def inv(g): f = lambda P: -g(P); f.lo, f.hi = V(-9, -9, -9), V(9, 9, 9); return f
def mx(p): return (-p[0],) + tuple(p[1:])
def catmull(pts, n):
    """Smooth curve through points: returns n samples."""
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for t in np.linspace(0, len(pts) - 1 - 1e-9, n):
        i = int(t); u = t - i; a, b, c, d = P[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)

FUR, MOSS = ((0, .60), (.38, 1.0), (.72, .62), (1, .04)), ((0, .62), (.36, 1.0), (.74, .92), (1, .42))   # clump outlines for Model.tufts
class Shell:
    """One seamless skin. Primitives blend with radius k; paint() regions are cut crisply into the surface."""
    def __init__(s, model, name, color, k=0.03, res=None, tris=5000, ao=0.35, mat='skin', bone='hips'):
        s.m, s.name, s.color, s.k, s.res, s.tris, s.ao, s.mat, s.bone = model, name, color, k, res, tris, ao, mat, bone
        s.prims = []; s.cuts = []; s.paints = []; s.tint = None
    # --- shapes ---
    def add(s, f, bone=None, k=None): s.prims.append((f, bone or s.bone, s.k if k is None else k)); return s
    def ball(s, bone, c, r, rot=None, k=None): return s.add(ball(c, r, rot), bone, k)
    def limb(s, bone, a, b, ra, rb, k=None): return s.add(limb(a, b, ra, rb), bone, k)
    def box(s, bone, c, half, r=0.02, rot=None, k=None): return s.add(rbox(c, half, r, rot), bone, k)
    def torus(s, bone, c, R, r, rot=None, squash=1.0, k=None): return s.add(torus(c, R, r, rot, squash), bone, k)
    def tube(s, bones, pts, radii, n=14, k=None):
        """Curved tapering limb. bones: one name, or a list spread along the length."""
        C = catmull(pts, n); r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(radii)), radii); bl = [bones] if isinstance(bones, str) else bones
        for i in range(n - 1): s.limb(bl[min(len(bl) - 1, int((i + 0.5) / (n - 1) * len(bl)))], C[i], C[i + 1], r[i], r[i + 1], k)
        return s
    def ball2(s, bone, c, r, rot=None, k=None):
        """Mirrored pair; bone 'legFL1' pairs with 'legFR1', 'armL1' with 'armR1', 'eyeL' with 'eyeR'; centre bones stay."""
        s.ball(bone, c, r, rot, k); return s.ball(mirror_name(bone), mx(c), r, (rot[0], -rot[1], -rot[2]) if rot else None, k)
    def limb2(s, bone, a, b, ra, rb, k=None): s.limb(bone, a, b, ra, rb, k); return s.limb(mirror_name(bone), mx(a), mx(b), ra, rb, k)
    def box2(s, bone, c, half, r=0.02, rot=None, k=None): s.box(bone, c, half, r, rot, k); return s.box(mirror_name(bone), mx(c), half, r, (rot[0], -rot[1], -rot[2]) if rot else None, k)
    def tube2(s, bones, pts, radii, n=14, k=None):
        s.tube(bones, pts, radii, n, k); return s.tube(mirror_name(bones) if isinstance(bones, str) else [mirror_name(b) for b in bones], [mx(p) for p in pts], radii, n, k)
    def cut(s, f, k=0.01): s.cuts.append((f, k)); return s
    # --- colour ---
    def paint(s, color, *regions, only=None):
        """Colour the surface where ANY region < 0 (and `only` < 0). Later paints win. Edges are razor crisp."""
        s.paints.append((color, union(*regions) if len(regions) > 1 else regions[0], only)); return s
    def paint2(s, color, make, only=None):
        """Mirrored paint: region evaluated on |x| (author it on the +x side)."""
        g = make; f = lambda P: g(np.c_[np.abs(P[:, 0]), P[:, 1:]]); s.paints.append((color, f, only)); return s
    def shade(s, fn): s.tint = fn; return s                       # fn(x,y,z) -> multiplier array
    # --- evaluation ---
    def f(s, P):
        d = None
        for g, _, k in s.prims: v = g(P); d = v if d is None else smin(d, v, k)
        for g, k in s.cuts: d = smax(d, -g(P), k)
        return d
    def grad(s, P, e=1e-4):
        g = np.zeros_like(P)
        for i in range(3): o = np.zeros(3); o[i] = e; g[:, i] = s.f(P + o) - s.f(P - o)
        return norm(g)
    def project(s, P, it=5):
        for _ in range(it): d = s.f(P); P = P - np.clip(d, -.05, .05)[:, None] * s.grad(P) * 0.9
        return P
    def mesh(s):
        lo = np.min([g.lo for g, _, _ in s.prims], axis=0); hi = np.max([g.hi for g, _, _ in s.prims], axis=0); ext = (hi - lo).max()
        h = s.res or ext / 110; pad = 3 * h; lo = lo - pad; n = np.ceil((hi + pad - lo) / h).astype(int) + 1
        ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]; XY = np.stack(np.meshgrid(ax[1], ax[2], indexing='ij'), -1).reshape(-1, 2)
        vol = np.empty(n, np.float32)
        for i, x in enumerate(ax[0]): vol[i] = s.f(np.c_[np.full(len(XY), x), XY]).reshape(n[1], n[2])
        g = vdb.FloatGrid(); g.background = float(3 * h); g.copyFromArray(np.clip(vol, -3 * h, 3 * h)); pts, tris, quads = g.convertToPolygons(isovalue=0.0, adaptivity=0.0)
        pts = np.asarray(pts, float) * h + lo; faces = [tuple(int(v) for v in q) for q in quads] + [tuple(int(v) for v in t) for t in tris]
        me = bpy.data.meshes.new(s.name); me.from_pydata(pts.tolist(), [], faces); ob = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(ob)
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:]); cnt = len(bm.faces); bm.to_mesh(me); bm.free()
        if cnt > s.tris: md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = s.tris / cnt
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m2 = ev.to_mesh(); m2.calc_loop_triangles()
        P = np.empty(len(m2.vertices) * 3); m2.vertices.foreach_get('co', P); P = P.reshape(-1, 3); F = np.empty(len(m2.loop_triangles) * 3, np.int32); m2.loop_triangles.foreach_get('vertices', F); F = F.reshape(-1, 3)
        ev.to_mesh_clear(); bpy.data.objects.remove(ob); P = s.project(P)
        N = s.grad(P); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        if (np.einsum('ij,ij->i', fn, N[F[:, 0]]) < 0).mean() > 0.5: F = F[:, ::-1]
        cid = np.zeros(len(F), int)
        for ci, (_, reg, only) in enumerate(s.paints, 1): P, F, cid = cut_paint(s, P, F, cid, reg, only, ci)
        pal = [s.color] + [c for c, _, _ in s.paints]; key = F.reshape(-1).astype(np.int64) * 64 + np.repeat(cid, 3); uq, ix, inv_ = np.unique(key, return_index=True, return_inverse=True)
        vi = F.reshape(-1)[ix]; vc = np.repeat(cid, 3)[ix]; P2 = P[vi]; F2 = inv_.reshape(-1, 3); N = s.grad(P2); mul = np.ones(len(P2))
        if s.ao: # cheap ambient occlusion from the distance field itself
            d = 0.055 * s.m.height ** 0.7; occ = sum(np.clip((d * j - s.f(P2 + N * d * j)) / (d * j), 0, 1) * w for j, w in ((1, .5), (2.2, .5))); mul *= 1 - s.ao * np.clip(occ * 1.35, 0, 1)
        if s.tint: mul *= s.tint(P2[:, 0], P2[:, 1], P2[:, 2])
        names, W = s.weights(P2)
        s.m.emit(s.mat, P2, N, F2, [pal[c] for c in vc], mul, names, W)
    def weights(s, P):
        """The skin weights this shell gives to points: (bone names, one column each)."""
        names, W = [], []
        for g, b, _ in s.prims:
            d = np.maximum(g(P), 0)
            if b not in names: names.append(b); W.append(d)
            else: i = names.index(b); W[i] = np.minimum(W[i], d)
        D = np.array(W).T; W = np.exp(-(D - D.min(1, keepdims=True)) / (0.022 * max(0.35, s.m.height) ** 0.8)); adj = np.array([[s.m.near(a, b) for b in names] for a in names])
        W = W * adj[D.argmin(1)]; W[W < .02] = 0; W /= W.sum(1, keepdims=True) + 1e-12; return names, W   # only parent/child bones may share a vertex
    def hit(s, o, d, far=1.0):
        """Points where rays from o + d * far, looking back along -d, first meet the skin. o, d: [N,3]."""
        d = norm(np.asarray(d, float)); P = np.asarray(o, float) + d * far
        for _ in range(70): P = P - d * np.clip(s.f(P), -.02, None)[:, None] * .8
        return P

def cut_paint(s, P, F, cid, reg, only, ci):
    g = reg(P); g = np.where(np.abs(g) < 1e-5, 1e-5, g); E = {}; newP = []; out = []; oc = []
    ok = np.ones(len(F), bool)
    if only is not None: ok = only(P[F].mean(1)) < 0
    G = g[F]; neg = G < 0; k = neg.sum(1); keep = (k == 0) | (k == 3) | ~ok
    out.append(F[keep]); oc.append(np.where((k[keep] == 3) & ok[keep], ci, cid[keep])); nv = len(P)
    def mid(a, b):
        e = (a, b) if a < b else (b, a)
        if e not in E: t = g[e[0]] / (g[e[0]] - g[e[1]]); E[e] = nv + len(newP); newP.append(P[e[0]] + (P[e[1]] - P[e[0]]) * min(max(t, .02), .98))
        return E[e]
    nf, nc = [], []
    for ti in np.nonzero(~keep)[0]:
        a, b, c = F[ti]; na, nb, ncg = neg[ti]
        while not ((na != nb) and (na != ncg)): a, b, c, na, nb, ncg = b, c, a, nb, ncg, na   # a is the odd one out
        ab, ac = mid(a, b), mid(a, c); inn, outc = (ci, cid[ti]) if na else (cid[ti], ci); nf += [(a, ab, ac), (ab, b, c), (ab, c, ac)]; nc += [inn, outc, outc]
    if newP: P = np.vstack([P, np.array(newP)])
    if nf: out.append(np.array(nf)); oc.append(np.array(nc))
    return P, np.vstack(out).astype(int), np.concatenate(oc).astype(int)

def mirror_name(b):
    import re
    for pat, a, z in ((r'^(leg|leg[FB]|arm|wing|ear|eye|lid|hand|foot|claw|fin|ant|stalk|seg|tail)(L)(\d*)$', 'L', 'R'), (r'^(legF|legB)(L)(\d*)$', 'L', 'R')):
        m = re.match(pat, b)
        if m: return m.group(1) + 'R' + m.group(3)
    return b[:-2] + 'R' + b[-1] if len(b) > 2 and b[-2] == 'L' and b[-1].isdigit() else (b[:-1] + 'R' if b.endswith('L') and b.startswith('dyn_') else b)

class Model:
    """m = Model('clovub', height=.5, gait='quad', gilded={'#old':'#new'}); add bones, shells, parts, eyes; m.save('creatures')."""
    def __init__(m, id, height, gait='quad', gilded=None, radius=None, **rig):
        bpy.ops.wm.read_factory_settings(use_empty=True); m.id, m.height = id, height; m.bones = {}; m.pose = {}; m.order = []; m.shells = []; m.buf = {}; m.swells = []; m.gild = {k.upper(): v for k, v in (gilded or {}).items()}
        m.extras = {'id': id, 'height': height, 'radius': radius or height * .42, 'rig': {'gait': gait, **rig}}
    def bone(m, name, pos, parent=None, posed=None):
        """posed=(rx,ry,rz) degrees: how far this limb is rotated IN THE SCULPT away from its neutral pose. The game removes it.
        Sculpt left arms/wings held out at 40 degrees and pass posed=(0,0,40): at rest they hang down, and never fuse to the body."""
        m.bones[name] = (V(*pos), parent); m.order.append(name)
        if posed: m.pose[name] = rotm(*posed)
        return m
    def bone2(m, name, pos, parent=None, posed=None):
        """Mirrored pair of bones; a side-specific parent is mirrored too."""
        m.bone(name, pos, parent, posed); return m.bone(mirror_name(name), mx(pos), mirror_name(parent) if parent else None, (posed[0], -posed[1], -posed[2]) if posed else None)
    def near(m, a, b):
        pa, pb = m.bones[a][1], m.bones[b][1]; return a == b or pa == b or pb == a
    def shell(m, name, color, **kw): s = Shell(m, name, color, **kw); m.shells.append(s); return s
    def emit(m, mat, P, N, F, colors, mul, bones, W):
        b = m.buf.setdefault(mat, dict(P=[], N=[], F=[], C=[], G=[], J=[], W=[], n=0)); W = np.asarray(W, float); top = np.argsort(-W, axis=1)[:, :4]
        if top.shape[1] < 4: top = np.pad(top, ((0, 0), (0, 4 - top.shape[1])))
        ww = np.take_along_axis(W, top, 1); 
        if W.shape[1] < 4: ww[:, W.shape[1]:] = 0
        ww /= ww.sum(1, keepdims=True); ids = np.array([m.order.index(x) for x in bones]); cache = {}
        def lin(c, g):
            k = (c if isinstance(c, str) else tuple(c), g)
            if k not in cache: cache[k] = hexlin(m.gild.get(c.upper(), c) if g and isinstance(c, str) else c)
            return cache[k]
        mul = np.asarray(mul)[:, None]; cool = np.array([1.0, 1.0, 1.0]) - (1 - mul) * np.array([1.0, 1.05, 0.72])   # occlusion leans violet
        b['P'].append(P); b['N'].append(N); b['F'].append(F + b['n']); b['C'].append(np.array([lin(c, 0) for c in colors]) * cool); b['G'].append(np.array([lin(c, 1) for c in colors]) * cool); b['J'].append(ids[top]); b['W'].append(ww); b['n'] += len(P)
    # --- hard-surface / thin parts (direct polygons) ---
    def part(m, bone, verts, faces, color, mat='skin', smooth_angle=40, mul=None):
        """Any polygon mesh rigid to one bone. color: one hex or one per face. Normals split above smooth_angle degrees."""
        P = np.array(verts, float); T = []; TC = []
        for i, f in enumerate(faces):
            c = color if isinstance(color, str) else color[i]
            for j in range(1, len(f) - 1): T.append((f[0], f[j], f[j + 1])); TC.append(c)
        T = np.array(T); ctr = P.mean(0)
        if np.einsum('ij,ij->i', P[T[:, 0]] - ctr, np.cross(P[T[:, 1]] - ctr, P[T[:, 2]] - ctr)).sum() < 0: T = T[:, ::-1]
        fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); area = np.linalg.norm(fn, axis=1); good = area > 1e-12; T = T[good]; TC = [c for c, k in zip(TC, good) if k]; fn = fn[good]; un = norm(fn)
        at = {}; pk = np.round(P / 1e-5).astype(np.int64); keyof = [tuple(k) for k in pk]
        for ti, t in enumerate(T):
            for v in t: at.setdefault(keyof[v], []).append(ti)
        cosA = math.cos(math.radians(smooth_angle)); VP, VN, VC, VF = [], [], [], []; seen = {}
        for ti, t in enumerate(T):
            idx = []
            for v in t:
                nb = [x for x in at[keyof[v]] if un[x] @ un[ti] > cosA]; n = norm(fn[nb].sum(0)); k = (keyof[v], tuple(np.round(n, 3)), TC[ti])
                if k not in seen: seen[k] = len(VP); VP.append(P[v]); VN.append(n); VC.append(TC[ti])
                idx.append(seen[k])
            VF.append(idx)
        m.emit(mat, np.array(VP), np.array(VN), np.array(VF), VC, np.ones(len(VP)) if mul is None else np.full(len(VP), mul), [bone], np.ones((len(VP), 1))); return m
    def lathe(m, bone, c, profile, color, seg=20, rot=None, mat='skin', smooth_angle=50, squash=(1, 1)):
        """Spin (radius, height) points round the local y axis: pots, bells, kettles, horns, lanterns. color may be a list per band."""
        R = rotm(*rot) if rot else np.eye(3); VV = []; FF = []; CC = []; n = len(profile)
        for r, y in profile: VV += [R @ V(r * math.sin(a) * squash[0], y, r * math.cos(a) * squash[1]) + V(*c) for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
        for i in range(n - 1):
            for j in range(seg): k = (j + 1) % seg; FF.append((i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j)); CC.append(color if isinstance(color, str) else color[i % len(color)])
        return m.part(bone, VV, FF, CC, mat, smooth_angle)
    def leaf(m, bone, base, tip, width, color, thick=0.012, bend=0.0, up=(0, 1, 0), n=8, shape=0.45, mat='skin', back=None):
        """Lens-shaped solid blade: leaves, feathers, petals, fins, ribbons. shape = where the widest point sits (0 base..1 tip)."""
        a, b = V(*base), V(*tip); d = b - a; L = np.linalg.norm(d); d = d / L; s_ = norm(np.cross(d, V(*up)) + 1e-9); nrm = norm(np.cross(s_, d)); VV = []; FF = []; CC = []; ts = np.linspace(0, 1, n)
        for t in ts:
            w = width * .5 * (math.sin(math.pi * t ** (math.log(.5) / math.log(shape))) ** .8 if 0 < t < 1 else 0.02); c = a + d * L * t + nrm * bend * L * (4 * t * (1 - t)) ; th = thick * (1 - t * .5); VV += [c - s_ * w, c + nrm * th, c + s_ * w, c - nrm * th]
        for i in range(n - 1):
            for j in range(4): k = (j + 1) % 4; FF.append((i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + k, i * 4 + k)); CC.append(back if back and j in (2, 3) else color)
        return m.part(bone, VV, FF, CC, mat, 60)
    def tufts(m, s, P, flow, L, W, color, tip=None, root=None, lift=.30, sink=.12, prof=FUR, seed=1, jitter=.12, bone=None, mat='skin'):
        """Overlapping clumps of fur, moss, feather or leaf lying on shell s: they give a plain back rhythm for about 14 triangles each and move with the skin.
        P: [N,3] roots on the surface (see Shell.hit). flow: vector or function(P) → directions; L, W: length and width, numbers or one per clump.
        color / tip / root: hex or list per clump, blended along its length. lift: how far the tip stands off, as a share of L. prof: (t, half-width) rows; FUR is pointed, MOSS is rounded."""
        P = np.asarray(P, float); n = len(P); r = np.random.default_rng(seed); N = s.grad(P); T = np.asarray(flow(P) if callable(flow) else np.tile(V(*flow), (n, 1)), float); T = T + r.normal(size=(n, 3)) * jitter; T = norm(T - N * np.einsum('ij,ij->i', T, N)[:, None]); B = np.cross(N, T)
        L = np.broadcast_to(np.asarray(L, float), n) * (1 + r.uniform(-.12, .12, n)); W = np.broadcast_to(np.asarray(W, float), n) * .5; pick = lambda c, i: hexlin(c if isinstance(c, str) else c[i % len(c)]); g = lambda c, i, gild: pick(c if not gild else [m.gild.get(q.upper(), q) for q in ([c] if isinstance(c, str) else c)], i)
        VV, NN, FF, C, G = [], [], [], [], []; K = len(prof)
        for i in range(n):
            b0 = len(VV); C0 = [None, None]
            for t, w in prof:
                c = P[i] + T[i] * L[i] * t; c = c - N[i] * s.f(c[None])[0] if t < .95 else c - N[i] * min(0, s.f(c[None])[0]); up = N[i] * L[i] * (lift * t ** 1.4 - sink * (1 - t)); side = B[i] * W[i] * w; hump = N[i] * L[i] * .16 * math.sin(math.pi * min(1, .25 + t * .75))
                VV += [c - side + up * .72, c + up + hump, c + side + up * .72]; e = T[i] * (t ** 2) * .55; NN += [norm(N[i] - B[i] * .85 + e), norm(N[i] + e), norm(N[i] + B[i] * .85 + e)]
                for gild, out in ((0, C), (1, G)):
                    a, z, o = g(color, i, gild), g(tip or color, i, gild), g(root or color, i, gild); k = o + (a - o) * min(1, t / .4) if t < .4 else a + (z - a) * ((t - .4) / .6) ** 1.3; out += [tuple(k * .90), tuple(k), tuple(k * .90)]
            for q in range(K - 1):
                a, z = b0 + 3 * q, b0 + 3 * q + 3; FF += [(a, a + 1, z + 1), (a, z + 1, z), (a + 1, a + 2, z + 2), (a + 1, z + 2, z + 1), (a, z, z + 2), (a, z + 2, a + 2)]
            z = b0 + 3 * (K - 1); FF.append((z, z + 1, z + 2))
        VV, NN, FF = np.array(VV), np.array(NN), np.array(FF); fn = np.cross(VV[FF[:, 1]] - VV[FF[:, 0]], VV[FF[:, 2]] - VV[FF[:, 0]]); FF = FF[np.linalg.norm(fn, axis=1) > 1e-10]
        if bone: names, w = [bone], np.ones((len(VV), 1))
        else: names, w = s.weights(np.repeat(P, 3 * K, 0))   # a clump moves as one piece, with the skin under its root
        flat = m.gild; m.gild = {}; m.emit(mat, VV, NN, FF, C, np.ones(len(VV)), names, w); m.gild = flat; m.buf[mat]['G'][-1] = np.array(G); return m
    def coat(m, s, rows, flow, color, far=.5, seed=1, axis=(0, 0, 1), **k):
        """Courses of tufts(), each row a fan of rays from inside the body, so locks land evenly on any curve. rows: (origin, middle direction, half angle in degrees, count, length, width). axis: what the fan turns about."""
        for i, (o, d, span, n, L, W) in enumerate(rows):
            d = norm(V(*d)); ax = norm(V(*axis)); ax = norm(ax - d * (ax @ d)); side = np.cross(ax, d); q = np.radians(np.linspace(-span, span, n) if n > 1 else [0]); m.tufts(s, s.hit([o] * n, np.cos(q)[:, None] * d + np.sin(q)[:, None] * side, far), flow, L, W, color, seed=seed + i, **k)
        return m
    def leaf2(m, bone, base, tip, width, color, **k): m.leaf(bone, base, tip, width, color, **k); return m.leaf(mirror_name(bone), mx(base), mx(tip), width, color, **k)
    def spike(m, bone, base, tip, r, color, seg=8, mat='skin'):
        a, b = V(*base), V(*tip); d = norm(b - a); u = norm(np.cross(d, V(.3, .9, .2))); w = np.cross(d, u); A = np.linspace(0, 2 * math.pi, seg, endpoint=False)
        return m.part(bone, [a + (u * math.cos(t) + w * math.sin(t)) * r for t in A] + [b], [(i, (i + 1) % seg, seg) for i in range(seg)], color, mat, 70)
    def cube(m, bone, c, half, color, rot=None, bevel=0.0, mat='skin'):
        """Box, optionally chamfered."""
        R = rotm(*rot) if rot else np.eye(3); h = V(*half); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
        for v in bm.verts: v.co = [v.co[i] * h[i] for i in range(3)]
        if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES', profile=.6)
        bm.verts.ensure_lookup_table(); VV = [R @ np.array(v.co) + V(*c) for v in bm.verts]; FF = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); return m.part(bone, VV, FF, color, mat, 35)
    # --- faces ---
    def decal(m, bone, shell, c, n, outline, color, lift=0.004, mat='eye', rings=3, up=(0, 1, 0), mul=None):
        """Curved sticker projected onto a shell. outline: list of (u,v) metres; +u = the viewer's right when facing it."""
        n = norm(V(*n)); U = norm(np.cross(V(*up), n)); W = np.cross(n, U); c = V(*c); O = np.array(outline, float); ctr = O.mean(0); K = len(O); pts = [ctr]
        for r in range(1, rings + 1): pts += list(ctr + (O - ctr) * r / rings)
        Q = np.array(pts); P = c + Q[:, :1] * U + Q[:, 1:] * W + n * (0.25 * m.height)
        for _ in range(60): P = P - n * np.clip(shell.f(P), 0, None)[:, None] * .85
        N = shell.grad(P); P = P + n * lift + N * lift * .35; F = [(0, 1 + j, 1 + (j + 1) % K) for j in range(K)]
        for r in range(rings - 1):
            a, b = 1 + r * K, 1 + (r + 1) * K; F += [t for j in range(K) for t in ((a + j, b + j, b + (j + 1) % K), (a + j, b + (j + 1) % K, a + (j + 1) % K))]
        F = np.array(F); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        if (fn @ n).mean() < 0: F = F[:, ::-1]
        N = norm(N * .3 + n * .7); m.emit(mat, P, N, F, [color] * len(P), np.ones(len(P)) if mul is None else np.array([mul(q) for q in Q]), [bone], np.ones((len(P), 1)))
    def eyes(m, shell, c, n, size, iris='#6B3E1E', style='round', parent='head', white='#FFFFFF', line='#1B1826', pupil='#14111E', tall=1.25, iris_scale=.8, look=(-.03, 0), glow=None):
        """Anime eye pair on `shell`. c,n: left eye centre (just off the surface) and outward normal. size = half width.
        style: round | soft (sleepy top) | fierce (angled lid) | bead (all dark) | lantern (glowing, no pupil)."""
        for s, sx in (('L', 1), ('R', -1)):
            cc = (c[0] * sx, c[1], c[2]); nn = (n[0] * sx, n[1], n[2]); eb, lb = 'eye' + s, 'lid' + s; m.bone(eb, cc, parent); m.bone(lb, cc, parent); T = np.linspace(0, 2 * math.pi, 26, endpoint=False)
            def shp(rx, ry, du=0, dv=0, top=None):
                P = np.c_[np.cos(T) * rx + du, np.sin(T) * ry + dv]
                if style in ('soft', 'fierce') and top is not False:
                    a = (-.16 if style == 'soft' else .55) * sx; lim = size * tall * (.66 if style == 'soft' else .5) + a * P[:, 0]; P[:, 1] = np.minimum(P[:, 1], lim)
                return P
            h = size * tall; e = .0022 * max(.5, m.height)
            if style == 'bead': m.decal(eb, shell, cc, nn, shp(size, h), line, e); m.decal(eb, shell, cc, nn, shp(size * .34, size * .4, -.28 * size, .42 * h, False), '#FFFFFF', e * 3); m.decal(eb, shell, cc, nn, shp(size * .16, size * .16, .3 * size, -.35 * h, False), '#FFFFFF', e * 3)
            elif style == 'lantern': m.decal(eb, shell, cc, nn, shp(size * 1.18, h * 1.16), line, e); m.decal(eb, shell, cc, nn, shp(size, h), glow or iris, e * 2.4, mat='glow'); m.decal(eb, shell, cc, nn, shp(size * .5, h * .5, 0, 0), '#FFFFFF', e * 3.6, mat='glow')
            else:
                ix = look[0] * size * 6 * sx; iy = look[1] * size
                m.decal(eb, shell, cc, nn, shp(size * 1.17, h * 1.13, 0, .085 * h), line, e); m.decal(eb, shell, cc, nn, shp(size, h), white, e * 2.2); IR = size * iris_scale
                m.decal(eb, shell, cc, nn, shp(IR, h * iris_scale * 1.06, ix, iy), iris, e * 3.4, mul=lambda q, iy=iy: .62 + .38 * np.clip((iy - q[1]) / (h * .7) + .5, 0, 1)); m.decal(eb, shell, cc, nn, shp(IR * .52, h * iris_scale * .6, ix, iy), pupil, e * 4.6)
                m.decal(eb, shell, cc, nn, shp(IR * .36, IR * .42, ix - IR * .34, iy + h * .3, False), '#FFFFFF', e * 6); m.decal(eb, shell, cc, nn, shp(IR * .17, IR * .17, ix + IR * .36, iy - h * .3, False), '#FFFFFF', e * 6)
            w = size * 1.12; x = np.linspace(-1, 1, 14); th = size * .13; dn = -.34 * h; crv = lambda x: dn + .42 * h * (x * x) * -1 + .12 * h; m.decal(lb, shell, cc, nn, np.r_[np.c_[x * w, crv(x) + th], np.c_[x[::-1] * w, crv(x[::-1]) - th]], line, e * 2, rings=1)
    # --- output ---
    def swell(m, bone, f, whole=False, pivot=None):
        """Change proportions after sculpting: scale what follows `bone` by f (number or x, y, z) about its joint, fading out with the skin weights. whole=True takes its children along (a bigger head keeps its horns)."""
        m.swells.append((bone, V(*([f] * 3 if np.isscalar(f) else f)), whole, pivot)); return m
    def swell2(m, bone, f, **k): return m.swell(bone, f, **k).swell(mirror_name(bone), f, **k)
    def _swell(m):
        for bone, f, whole, pivot in m.swells:
            c = V(*(pivot or m.bones[bone][0])); under = lambda b: b is not None and (b == bone or (whole and under(m.bones[b][1]))); set_ = {b for b in m.order if under(b)}; ids = [m.order.index(b) for b in set_]
            for q in m.buf.values():
                for i, P in enumerate(q['P']): w = (q['W'][i] * np.isin(q['J'][i], ids)).sum(1)[:, None]; q['P'][i] = P + w * (f - 1) * (P - c); q['N'][i] = norm(q['N'][i] / (1 + w * (f - 1)))
            for b in set_: m.bones[b] = (c + (m.bones[b][0] - c) * f, m.bones[b][1])
    def save(m, group):
        for s in m.shells: s.mesh()
        m._swell()
        out = os.path.join(ROOT, 'public', 'models', group, m.id + '.glb'); os.makedirs(os.path.dirname(out), exist_ok=True); write_glb(m, out)
        t = sum(sum(len(f) for f in b['F']) for b in m.buf.values()); print(f'[fellkit] {group}/{m.id}: {t} tris, {len(m.order)} bones, {os.path.getsize(out) // 1024} KB -> {out}')

def write_glb(m, path):
    bl = bytearray(); views, acc = [], []
    def put(a, typ, comp, target=None, mm=False, normd=False):
        while len(bl) % 4: bl.append(0)
        views.append({'buffer': 0, 'byteOffset': len(bl), 'byteLength': a.nbytes, **({'target': target} if target else {})}); bl.extend(a.tobytes())
        acc.append({'bufferView': len(views) - 1, 'componentType': comp, 'count': len(a), 'type': typ, **({'normalized': True} if normd else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})}); return len(acc) - 1
    nodes = [{'name': b, 'children': []} for b in m.order]; roots = []
    Rw = {}
    def world(b):
        if b not in Rw: par = m.bones[b][1]; Rw[b] = (world(par) if par else np.eye(3)) @ m.pose.get(b, np.eye(3))
        return Rw[b]
    for i, b in enumerate(m.order):
        p, par = m.bones[b]
        if par: assert par in m.order, f'{b}: unknown parent {par}'; nodes[m.order.index(par)]['children'].append(i); p = world(par).T @ (p - m.bones[par][0])
        else: roots.append(i)
        nodes[i]['translation'] = [float(x) for x in p]
        if b in m.pose: import mathutils; q = mathutils.Matrix(m.pose[b].tolist()).to_quaternion(); nodes[i]['rotation'] = [q.x, q.y, q.z, q.w]
    for n in nodes:
        if not n['children']: del n['children']
    ibm = np.tile(np.eye(4), (len(m.order), 1, 1)); 
    for i, b in enumerate(m.order): R = world(b).T; ibm[i, :3, :3] = R.T; ibm[i, 3, :3] = -(R @ m.bones[b][0])   # column-major
    skin = {'joints': list(range(len(m.order))), 'inverseBindMatrices': put(ibm.astype('<f4').reshape(-1, 16), 'MAT4', 5126), 'skeleton': roots[0]}; prims, mats = [], []
    for mat, b in m.buf.items():
        P, N, F, C, G, J, W = [np.concatenate(b[k]) for k in 'PNFCGJW']; u16 = lambda a: np.round(np.clip(a, 0, 1) * 65535).astype('<u2'); rgba = lambda a: np.c_[u16(a), np.full(len(a), 65535, '<u2')].astype('<u2')
        big = len(P) > 65535; prims.append({'attributes': {'POSITION': put(P.astype('<f4'), 'VEC3', 5126, 34962, mm=True), 'NORMAL': put(N.astype('<f4'), 'VEC3', 5126, 34962), 'COLOR_0': put(rgba(C), 'VEC4', 5123, 34962, normd=True), 'COLOR_1': put(rgba(G), 'VEC4', 5123, 34962, normd=True), 'JOINTS_0': put(J.astype('u1'), 'VEC4', 5121, 34962), 'WEIGHTS_0': put(W.astype('<f4'), 'VEC4', 5126, 34962)}, 'indices': put(F.reshape(-1).astype('<u4' if big else '<u2'), 'SCALAR', 5125 if big else 5123, 34963), 'material': len(mats)}); mats.append({'name': mat, 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0, 'roughnessFactor': 1}})
    nodes.append({'name': m.id, 'mesh': 0, 'skin': 0}); nodes.append({'name': 'root', 'children': roots + [len(nodes) - 1], 'extras': m.extras})
    j = {'asset': {'version': '2.0', 'generator': 'fellkit'}, 'scene': 0, 'scenes': [{'nodes': [len(nodes) - 1]}], 'nodes': nodes, 'meshes': [{'name': m.id, 'primitives': prims}], 'skins': [skin], 'materials': mats, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(bl)}]}
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); bl += b'\0' * (-len(bl) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bl)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bl), 0x004E4942) + bytes(bl))
