"""Shared stylised human: about 5 heads tall, 1.5 m. person() builds skeleton, head and face; the caller dresses it.
Sizes are written for a 1.5 m figure and scaled by m.k. Garments are SDF shells; details (plackets, pockets, straps, studs)
are draped on a shell and borrow its skin weights, so they move with the cloth. Hair is swept locks over a scalp cap."""
from fellkit import *
ARM = 38   # arms are SCULPTED held out by this many degrees; at runtime they hang down
def A(d, z=0, out=0, sh=.128):
    """Point d metres (unscaled) down the left arm from the shoulder; out = offset away from the body."""
    a = math.radians(ARM + 8); return (sh + math.sin(a) * d + math.cos(a) * out, 1.062 - math.cos(a) * d + math.sin(a) * out, z)
def blend(a, b, t): A, B = [int(a[i:i + 2], 16) for i in (1, 3, 5)], [int(b[i:i + 2], 16) for i in (1, 3, 5)]; return '#%02X%02X%02X' % tuple(round(x + (y - x) * t) for x, y in zip(A, B))
def ramp(stops, t):
    """[(t, hex), ...] → linear rgb at t."""
    if isinstance(stops, str): return stops
    ts = [s[0] for s in stops]; cs = np.array([hexlin(s[1]) for s in stops]); return tuple(float(np.interp(t, ts, cs[:, i])) for i in range(3))
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def loop(pts, n):
    """Closed smooth outline through points."""
    P = np.array(pts, float); K = len(P); out = []
    for t in np.linspace(0, K, n, endpoint=False):
        i = int(t); u = t - i; a, b, c, d = P[(i - 1) % K], P[i % K], P[(i + 1) % K], P[(i + 2) % K]; out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)
DROP = .016   # heads sit this much lower than sculpted: shorter, sturdier necks
class Human(Model):
    """Model whose head size and leg length can differ from the 1.5 m sculpt: vertices and joints are warped together on the way out."""
    hs, leg, dx, cur = 1.0, 1.0, 0.0, None
    def _head(m, b):
        while b and b != 'head': b = m.bones[b][1]
        return b == 'head'
    def _warp(m, P, w):
        k = m.k; P = np.array(P, float); P = P + (w * (m.hs - 1))[:, None] * (P - V(0, 1.17 * k, 0)); P[:, 1] += (np.clip(P[:, 1], .11 * k, .71 * k) - .11 * k) * (m.leg - 1) - w * DROP * k; return P
    def emit(m, mat, P, N, F, colors, mul, bones, W):
        W = np.asarray(W, float)
        if m.cur is not None and hasattr(m.cur, 'wfix'): bones, W = m.cur.wfix(P, bones, W)
        super().emit(mat, m._warp(P, W[:, [m._head(b) for b in bones]].sum(1)), N, F, colors, mul, bones, W)
    def save(m, group):
        m.bones = {b: (m._warp(V(*p)[None], np.array([float(m._head(b))]))[0], par) for b, (p, par) in m.bones.items()}
        for s in m.shells:
            def mesh(s=s, go=s.mesh): m.cur = s; go(); m.cur = None
            s.mesh = mesh
        super().save(group)
# ---------- shapes ----------
def loft(rows, r=.012, p=2.0, k=1.0):
    """Smooth column from (y, cx, cz, half-width x, half-depth z) rows: torsos, sleeves of cloth, legs, boot shafts. p > 2 is boxier."""
    R = np.array(sorted(rows), float) * k; y = R[:, 0]; T = np.linspace(y[0], y[-1], 90); tab = []
    for c in range(1, 5):
        v = R[:, c]; g = np.gradient(v, y) if len(y) > 2 else np.full(len(y), (v[-1] - v[0]) / (y[-1] - y[0])); i = np.clip(np.searchsorted(y, T, 'right') - 1, 0, len(y) - 2); h = y[i + 1] - y[i]; u = (T - y[i]) / h
        tab.append((2 * u ** 3 - 3 * u ** 2 + 1) * v[i] + (u ** 3 - 2 * u ** 2 + u) * h * g[i] + (3 * u ** 2 - 2 * u ** 3) * v[i + 1] + (u ** 3 - u ** 2) * h * g[i + 1])
    def f(P):
        Y = P[:, 1]; cx, cz, a, b = (np.interp(Y, T, t) for t in tab); X, Z = np.abs(P[:, 0] - cx) / a, np.abs(P[:, 2] - cz) / b
        k0 = np.maximum((X ** p + Z ** p) ** (1 / p), 1e-3); k1 = np.maximum(np.hypot(X / a, Z / b), 1e-3 / np.maximum(a, b)); return smax(k0 * (k0 - 1) / k1, np.maximum(Y - y[-1], y[0] - Y), r * k)
    f.lo = V((R[:, 1] - R[:, 3]).min(), y[0], (R[:, 2] - R[:, 4]).min()); f.hi = V((R[:, 1] + R[:, 3]).max(), y[-1], (R[:, 2] + R[:, 4]).max()); return f
def pipe(a, b, ra, rb, r=.004):
    """Flat-ended tapering cylinder: cuffs, sleeve ends, rims."""
    a, b = V(*a), V(*b); L = np.linalg.norm(b - a); d = (b - a) / L
    def f(P): q = P - a; y = q @ d; return smax(np.linalg.norm(q - y[:, None] * d, axis=1) - (ra + (rb - ra) * np.clip(y / L, 0, 1)), np.maximum(-y, y - L), r)
    m_ = max(ra, rb); f.lo, f.hi = np.minimum(a, b) - m_, np.maximum(a, b) + m_; return f
def cluster(tubes, k=.006, far=.05):
    """Many small curved tubes as one field (curls, twists): each limb is only evaluated near itself. tubes: [(points, radii), ...]."""
    L = [(V(*p[i]), V(*p[i + 1]), r[i], r[i + 1]) for p, r in tubes for i in range(len(p) - 1)]; box = [(np.minimum(a, b) - max(q, w) - far, np.maximum(a, b) + max(q, w) + far) for a, b, q, w in L]
    def f(P):
        D = np.full(len(P), far * 1.0); lo, hi = P.min(0), P.max(0)
        for (a, b, ra, rb), (l, h) in zip(L, box):
            if (l > hi).any() or (h < lo).any(): continue
            i = np.nonzero(((P > l) & (P < h)).all(1))[0]
            if len(i): q = P[i] - a; ba = b - a; t = np.clip(q @ ba / (ba @ ba), 0, 1); D[i] = smin(D[i], np.linalg.norm(q - t[:, None] * ba, axis=1) - (ra + (rb - ra) * t), k)
        return D
    f.lo = np.min([l for l, _ in box], 0) + far; f.hi = np.max([h for _, h in box], 0) - far; return f
def fib(n):
    """Evenly spread unit directions."""
    i = np.arange(n) + .5; y = 1 - 2 * i / n; a = i * 2.399963; r = np.sqrt(1 - y * y); return np.c_[r * np.sin(a), y, r * np.cos(a)]
def flip(f): g = lambda P: f(P * [-1, 1, 1]); g.lo, g.hi = V(-f.hi[0], *f.lo[1:]), V(-f.lo[0], *f.hi[1:]); return g
def add2(s, bone, f, k=None): s.add(f, bone, k); return s.add(flip(f), mirror_name(bone), k)
# ---------- skinned polygon parts ----------
def skinw(s, P):
    """The skin weights shell s would give points P (same rule as the kit)."""
    names, W = [], []
    for g, b, _ in s.prims:
        d = np.maximum(g(P), 0)
        if b not in names: names.append(b); W.append(d)
        else: i = names.index(b); W[i] = np.minimum(W[i], d)
    D = np.array(W).T; W = np.exp(-(D - D.min(1, keepdims=True)) / (0.022 * max(0.35, s.m.height) ** 0.8)); adj = np.array([[s.m.near(a, b) for b in names] for a in names]); W = W * adj[D.argmin(1)]; W[W < .02] = 0
    W = W / (W.sum(1, keepdims=True) + 1e-12); return s.wfix(P, names, W) if hasattr(s, 'wfix') else (names, W)
def skirt(m, s, top, hem, amount=.7, split=.05):
    """Let the lower part of garment s follow the thighs, so knees never come through a long coat."""
    def fix(P, names, W):
        t = ss(top, hem, P[:, 1] / m.k) * amount; L = ss(-split, split, P[:, 0] / m.k); names = list(names)
        for b in ('legL1', 'legR1'):
            if b not in names: names.append(b); W = np.c_[W, np.zeros(len(P))]
        W = W * (1 - t)[:, None]; W[:, names.index('legL1')] += t * L; W[:, names.index('legR1')] += t * (1 - L); return names, W
    s.wfix = fix; return s
def chainw(bones, t):
    """Weights down a bone chain. bones: 'name', [(name, start t), ...] or {name: fixed weight}."""
    if isinstance(bones, str): return [bones], np.ones((len(t), 1))
    if isinstance(bones, dict): return list(bones), np.tile(np.array(list(bones.values()), float), (len(t), 1))
    c = [np.ones(len(t))] + [ss(s - .10, s + .10, t) for _, s in bones[1:]] + [np.zeros(len(t))]; return [b for b, _ in bones], np.array([c[i] - c[i + 1] for i in range(len(bones))]).clip(0).T
def solid(m, P, F, col, names, W, mat='skin', angle=60, ref=None, mul=None):
    """Emit polygons with weights and split normals. col: hex or one colour per vertex. ref: outward normals for open sheets."""
    P = np.asarray(P, float); T = np.array([(f[0], f[j], f[j + 1]) for f in F for j in range(1, len(f) - 1)]); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); good = np.linalg.norm(fn, axis=1) > 1e-13; T, fn = T[good], fn[good]
    sgn = np.einsum('ij,ij->', fn, P[T[:, 0]] - P.mean(0)) if ref is None else np.einsum('ij,ij->', fn, np.asarray(ref)[T[:, 0]])
    if sgn < 0: T, fn = T[:, ::-1], -fn
    un = norm(fn); key = [tuple(q) for q in np.round(P / 1e-5).astype(np.int64)]; at = {}
    for i, t in enumerate(T):
        for v in t: at.setdefault(key[v], []).append(i)
    cosA = math.cos(math.radians(angle)); seen = {}; vi, vn, vf = [], [], []
    for i, t in enumerate(T):
        q = []
        for v in t:
            nb = at[key[v]]; nb = [x for x in nb if un[x] @ un[i] > cosA]; n = norm(fn[nb].sum(0)); k = (v, tuple(np.round(n, 2)))
            if k not in seen: seen[k] = len(vi); vi.append(v); vn.append(n)
            q.append(seen[k])
        vf.append(q)
    vi = np.array(vi); m.emit(mat, P[vi], np.array(vn), np.array(vf), [col] * len(vi) if isinstance(col, str) else [col[v] for v in vi], np.ones(len(vi)) if mul is None else np.asarray(mul)[vi], names, np.asarray(W)[vi]); return m
def frames(C, centre=None, up=(0, 1, 0)):
    T = norm(np.gradient(C, axis=0)); N = np.zeros_like(C)
    if centre is not None: N = C - V(*centre)
    else:
        n = V(*up)
        for i in range(len(C)): n = n - T[i] * (n @ T[i]); n = norm(n); N[i] = n
    N = norm(N - T * np.einsum('ij,ij->i', N, T)[:, None]); return T, N, np.cross(T, N)
SLAB = [(-1, -.5), (-1, .5), (-.8, 1), (.8, 1), (1, .5), (1, -.5), (.8, -1), (-.8, -1)]; LENS = [(-1, 0), (-.62, .62), (0, .95), (.62, .62), (1, 0), (0, -.55)]; ROUND = [(math.cos(t), math.sin(t)) for t in np.linspace(0, 2 * math.pi, 7, endpoint=False)]; OVAL8 = [(math.cos(t), math.sin(t)) for t in np.linspace(0, 2 * math.pi, 8, endpoint=False)]
def sweep(m, pts, w, h, col, bones='head', n=9, sec=ROUND, centre=None, up=(0, 1, 0), twist=0, mat='skin', angle=70, raw=False, mul=None):
    """Sweep a section along a smooth curve. w, h: number, list, or function of t (half sizes). col: hex, [(t, hex)] gradient, or function(segment) → hex for hard stripes."""
    k = m.k; C = np.array(pts, float) if raw else catmull(pts, n); C = C * k; n = len(C); t = np.linspace(0, 1, n); T, N, B = frames(C, None if centre is None else np.array(centre) * k, up)
    g = lambda q: np.array([q(x) for x in t]) if callable(q) else np.interp(t, np.linspace(0, 1, len(q)), q) if hasattr(q, '__len__') else np.full(n, q); w, h = g(w) * k, g(h) * k; K = len(sec); P = []
    for i in range(n):
        a = math.radians(twist) * t[i]; ca, sa = math.cos(a), math.sin(a); P += [C[i] + (B[i] * (x * ca - y * sa * (1 if not twist else 1)) * w[i] + N[i] * (x * sa + y * ca) * h[i]) for x, y in sec]
    if callable(col):   # one colour per segment: double the rings so the stripes stay crisp
        R = [P[i * K:(i + 1) * K] for i in range(n)]; P = [q for i in range(n - 1) for q in R[i] + R[i + 1]] + [C[0], C[-1]]; c = [col(i) for i in range(n - 1) for _ in range(2 * K)] + [col(0), col(n - 2)]; tt = np.r_[np.repeat([x for i in range(n - 1) for x in (t[i], t[i + 1])], K), 0, 1]
        F = [(b + j, b + (j + 1) % K, b + K + (j + 1) % K, b + K + j) for i in range(n - 1) for b in (2 * K * i,) for j in range(K)] + [(len(P) - 2, j, (j + 1) % K) for j in range(K)] + [(len(P) - 1, len(P) - 2 - K + j, len(P) - 2 - K + (j + 1) % K) for j in range(K)]; names, W = chainw(bones, tt); return solid(m, P, F, c, names, W, mat, angle)
    F = [(i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j) for i in range(n - 1) for j in range(K)]
    for e in (0, n - 1): P.append(C[e]); F += [(len(P) - 1, e * K + j, e * K + (j + 1) % K) for j in range(K)]
    tt = np.r_[np.repeat(t, K), 0, 1]; names, W = chainw(bones, tt); return solid(m, P, F, [ramp(col, x) for x in tt], names, W, mat, angle, mul=None if mul is None else np.array([mul(x) for x in tt]))
def lockw(W, root=.5, wide=.38, tip=1.7): return lambda t: W * (root + (1 - root) * math.sin(min(1, t / wide) * math.pi / 2) if t < wide else max(.02, 1 - ((t - wide) / (1 - wide)) ** tip))
def lock(m, pts, w, col, th=.42, bones='head', n=9, centre=(0, 1.34, -.02), root=.5, wide=.38, tip=1.7, **k):
    """One clump of hair: a ribbon with a rounded back that swells, then tapers to a point."""
    f = lockw(w, root, wide, tip); return sweep(m, pts, f, lambda t: f(t) * th + .0015, col, bones, n, LENS, centre, **k)
def sheet(m, G, th, col, w='chest', back=None, angle=55, mat='skin'):
    """Cloth panel from a grid of points G[nu][nv]: collars, scarf falls, capes, flaps. w: bone, or function(P) → (names, weights)."""
    G = np.array(G, float) * m.k; nu, nv = G.shape[:2]; N = norm(np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1))); e = np.ones((nu, nv)); e[0] = e[-1] = .55; e[:, 0] = .55; e[:, -1] = .55; h = (N * (th * m.k / 2) * e[..., None]); top, bot = (G + h).reshape(-1, 3), (G - h).reshape(-1, 3)
    P = np.vstack([top, bot]); I = lambda i, j, s=0: i * nv + j + s * nu * nv; F = []
    for i in range(nu - 1):
        for j in range(nv - 1): F += [(I(i, j), I(i + 1, j), I(i + 1, j + 1), I(i, j + 1)), (I(i, j, 1), I(i, j + 1, 1), I(i + 1, j + 1, 1), I(i + 1, j, 1))]
    for i in range(nu - 1): F += [(I(i, 0), I(i, 0, 1), I(i + 1, 0, 1), I(i + 1, 0)), (I(i, nv - 1), I(i + 1, nv - 1), I(i + 1, nv - 1, 1), I(i, nv - 1, 1))]
    for j in range(nv - 1): F += [(I(0, j), I(0, j + 1), I(0, j + 1, 1), I(0, j, 1)), (I(nu - 1, j), I(nu - 1, j, 1), I(nu - 1, j + 1, 1), I(nu - 1, j + 1))]
    names, W = chainw(w, np.zeros(len(P))) if isinstance(w, str) else w(P); c = (lambda i: col) if isinstance(col, str) else (lambda i: col[i // nv][i % nv]); H = nu * nv
    ref = np.vstack([N.reshape(-1, 3), -N.reshape(-1, 3)]); return solid(m, P, F, [c(i) for i in range(H)] + [back or c(i) for i in range(H)], names, W, mat, angle, ref=ref)
def onto(s, P, it=3):
    for _ in range(it): P = s.project(P)
    return P
def band(m, s, pts, w, th, col, n=20, closed=False, weights=None, mat='skin'):
    """Raised strip draped along a path on shell s: plackets, hems, straps, belts, seams, stripes."""
    k = m.k; C = (loop(pts, n) if closed else catmull(pts, n)) * k; C = onto(s, C); N = s.grad(C); T = norm(np.roll(C, -1, 0) - np.roll(C, 1, 0)) if closed else norm(np.gradient(C, axis=0)); B = norm(np.cross(N, T)); rows = []
    ww = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(w)), w) if hasattr(w, '__len__') else np.full(n, w); ww = ww[:, None] * k; ref = []
    for u, h in ((-.5, -.5), (-.5, .7), (-.36, 1), (0, 1.06), (.36, 1), (.5, .7), (.5, -.5)): Q = onto(s, C + B * u * ww, 2); g = s.grad(Q); rows.append(Q + g * h * th * k); ref.append(g)
    P = np.stack(rows, 1); K = P.shape[1]; e = n if closed else n - 1; F = [(i * K + j, ((i + 1) % n) * K + j, ((i + 1) % n) * K + j + 1, i * K + j + 1) for i in range(e) for j in range(K - 1)]
    if not closed: F += [tuple(range(K)), tuple((n - 1) * K + j for j in range(K))]
    P = P.reshape(-1, 3); cols = col if isinstance(col, str) else [ramp(col, i // K / (n - 1)) for i in range(len(P))]; names, W = weights(P) if weights else skinw(s, P); return solid(m, P, F, cols, names, W, mat, 50, ref=np.stack(ref, 1).reshape(-1, 3))
def patch(m, s, c, nrm, outline, th, col, rings=2, up=(0, 1, 0), bone=None, mat='skin'):
    """Raised patch with a crisp edge draped on shell s: pocket flaps, badges, knee patches."""
    k = m.k; O = np.array(outline, float); ctr = O.mean(0); K = len(O); Q = [ctr] + [q for r in range(1, rings + 1) for q in ctr + (O - ctr) * r / rings]; P = drape(m, s, c, nrm, Q, up); g = s.grad(P); top = P + g * th * k; top[-K:] -= g[-K:] * th * k * .25; P = np.vstack([top, P[-K:] - g[-K:] * .004]); ref = np.vstack([g, g[-K:]])
    F = [(0, 1 + j, 1 + (j + 1) % K) for j in range(K)] + [(1 + r * K + j, 1 + (r + 1) * K + j, 1 + (r + 1) * K + (j + 1) % K, 1 + r * K + (j + 1) % K) for r in range(rings) for j in range(K)]
    names, W = chainw(bone, np.zeros(len(P))) if bone else skinw(s, P); return solid(m, P, F, col, names, W, mat, 48, ref=ref)
def stud(m, s, c, nrm, r, col, th=.005, seg=8): return patch(m, s, c, nrm, [(math.cos(t) * r, math.sin(t) * r) for t in np.linspace(0, 6.2832, seg, endpoint=False)], th, col, 1)
def rrect(w, h, r=.3, n=16):
    """Rounded rectangle outline, half sizes w, h."""
    t = np.linspace(0, 2 * math.pi, n, endpoint=False) + .01; p = 1 / max(.12, r); c, s = np.cos(t), np.sin(t); q = (np.abs(c) ** (2 * p) + np.abs(s) ** (2 * p)) ** (-1 / (2 * p)); return np.c_[c * q * w, s * q * h]
# ---------- face art ----------
def drape(m, s, c, n, Q, up=(0, 1, 0)):
    """Project flat (u, v) art onto shell s. +u = the viewer's right."""
    n = norm(V(*n)); U = norm(np.cross(V(*up), n)); W = np.cross(n, U); Q = np.array(Q, float) * m.k; P = V(*c) * m.k + Q[:, :1] * U + Q[:, 1:] * W + n * .12 * m.k
    far = P - n * .26 * m.k
    for _ in range(50): P = P - n * np.clip(s.f(P), 0, None)[:, None] * .85
    lost = (far - P) @ n > 0; P[lost] = far[lost]; return P
def ink(m, bone, s, c, n, Q, F, col, lift, mat='eye', soft=None):
    P = drape(m, s, c, n, Q); N = s.grad(P); nn = norm(V(*n)); F = np.array(F); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if (fn @ nn).mean() < 0: F = F[:, ::-1]
    P = P + nn * lift * m.k * .5 + N * lift * m.k * .6; m.emit(mat, P, N if mat == 'skin' else norm(N * .3 + nn * .7), F, col if isinstance(col, list) else [col] * len(P), np.ones(len(P)), [bone], np.ones((len(P), 1)))
def blob(m, bone, s, c, n, O, col, lift, rings=2, mat='eye'):
    """Filled star-shaped outline. col: hex, or function(u, v, r) → colour (r = 0 centre .. 1 rim)."""
    O = np.array(O, float); ctr = O.mean(0); K = len(O); Q = [ctr]; R = [0]
    for r in range(1, rings + 1): Q += list(ctr + (O - ctr) * r / rings); R += [r / rings] * K
    F = [(0, 1 + j, 1 + (j + 1) % K) for j in range(K)] + [t for r in range(rings - 1) for j in range(K) for a, b, j2 in [(1 + r * K, 1 + (r + 1) * K, (j + 1) % K)] for t in ((a + j, b + j, b + j2), (a + j, b + j2, a + j2))]
    return ink(m, bone, s, c, n, Q, F, [col(q[0], q[1], r) for q, r in zip(Q, R)] if callable(col) else col, lift, mat)
def stroke(m, bone, s, c, n, pts, w, col, lift, k=12, mat='eye'):
    """Tapered brush stroke through (u, v) points; w = list of widths along it."""
    C = catmull([(p[0], p[1], 0) for p in pts], k)[:, :2]; T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; N = np.c_[-T[:, 1], T[:, 0]]; h = np.interp(np.linspace(0, 1, k), np.linspace(0, 1, len(w)), w)[:, None] / 2
    Q = np.vstack([C + N * h, C - N * h]); F = [t for i in range(k - 1) for t in ((i, i + 1, k + i + 1), (i, k + i + 1, k + i))]; return ink(m, bone, s, c, n, Q, F, col, lift, mat)
EYE = [(-.95, -.10), (-.80, .44), (-.36, .86), (.20, .96), (.72, .70), (.98, .16), (.84, -.44), (.40, -.85), (-.16, -.92), (-.68, -.62)]
def clip_to(O, poly, c):
    """Shrink outline O (star-shaped about c) so it stays inside poly."""
    out = []
    for q in O:
        d = q - c; best = 1.0
        for a, b in zip(poly, np.roll(poly, -1, 0)):
            e = b - a; den = d[0] * e[1] - d[1] * e[0]
            if abs(den) > 1e-12:
                t = ((a[0] - c[0]) * e[1] - (a[1] - c[1]) * e[0]) / den; u = ((a[0] - c[0]) * d[1] - (a[1] - c[1]) * d[0]) / den
                if t > 0 and -1e-6 <= u <= 1 + 1e-6: best = min(best, t)
        out.append(c + d * best)
    return np.array(out)
def human_eyes(m, s, c, n, size, iris, tall=1.18, lid=.10, tilt=0, line='#2B1B24', lash=1, flick=0, iris_r=.82, crease='#C98B6E', look=0, white='#FFFDF8', bright=None):
    """Large warm eyes: iris tucked under a thick upper lash. lid lowers the upper lid (0 wide .. .5 sleepy); tilt raises the outer corner; flick = number of lashes."""
    h = size * tall; bright = bright or blend(iris, '#FFE9B0', .55); deep = blend(iris, '#1A0F1E', .62); st = .0005
    for sd, sx in (('L', 1), ('R', -1)):
        cc = (c[0] * sx, c[1], c[2]); nn = (n[0] * sx, n[1], n[2]); eb, lb = 'eye' + sd, 'lid' + sd; m.bone(eb, tuple(v * m.k for v in cc), 'head').bone(lb, tuple(v * m.k for v in cc), 'head'); mir = V(sx, 1)
        E = loop(EYE, 32) * [size, h]; E[:, 1] = np.where(E[:, 1] > 0, E[:, 1] * (1 - lid), E[:, 1]) + E[:, 0] * tilt; Lb = lambda b, O, col, z, rg=2: blob(m, b, s, cc, nn, np.array(O) * mir, col, .0012 + st * z, rg)
        top = E[:, 1].max(); Lb(eb, E * 1.0, lambda u, v, r: ramp([(0, white), (.5, white), (1, '#BDB4D2')], (v + h) / (top + h)), 0, 3)
        ic = V(look * size * sx - .05 * size, -.02 * h); T = np.linspace(0, 2 * math.pi, 22, endpoint=False); el = lambda rx, ry, o=(0, 0): clip_to(np.c_[np.cos(T) * rx, np.sin(T) * ry] + ic + o, E * .985, ic + o)
        ir, iv = size * iris_r, h * iris_r * 1.12; Lb(eb, el(ir, iv), deep, 1); Lb(eb, el(ir * .88, iv * .90), lambda u, v, r: ramp([(0, bright), (.42, iris), (1, blend(iris, '#1A0F1E', .5))], (v - ic[1]) / (2 * iv) + .5), 2, 3)
        Lb(eb, el(ir * .44, iv * .46), '#170F1A', 3); hl = np.array([(math.cos(a), math.sin(a)) for a in T[::2]]); dot = lambda x, y, a, b: blob(m, eb, s, cc, nn, hl * [size * a, h * b] + [size * x + ic[0] * sx, h * y], '#FFFFFF', .0012 + st * 4, 1); dot(-.30, .34, .25, .24); dot(.30, -.38, .12, .11)
        up_ = E[np.r_[0:17]]; up_ = up_[(up_[:, 1] > -.2 * h)]; q = np.linspace(0, 1, len(up_)); g = np.gradient(up_, axis=0); g /= np.linalg.norm(g, axis=1, keepdims=True); nm = np.c_[-g[:, 1], g[:, 0]]; nm *= np.sign((nm * (up_ - ic)).sum(1))[:, None]; tk = size * np.interp(q, [0, .25, .6, .85, 1], [.07, .20, .27, .28, .10]) * lash
        out = up_ + nm * tk[:, None]; inn = up_ - nm * (size * .05); w = V(size * 1.26, up_[-1][1] + .30 * h); out = np.vstack([out[:-1], w]); Q = np.vstack([out, inn]) * mir; K = len(up_); ink(m, eb, s, cc, nn, Q, [t for i in range(K - 1) for t in ((i, i + 1, K + i + 1), (i, K + i + 1, K + i))], line, .0012 + st * 5)
        lo = E[np.r_[16:26]]; stroke(m, eb, s, cc, nn, [tuple(p) for p in lo[::3] * mir * 1.03], [size * .11, size * .08, size * .02], line, .0012 + st * 4, 10)
        for i in range(flick): x = size * (1.02 - .20 * i); y = up_[-1][1] + h * (.28 + .22 * i); stroke(m, eb, s, cc, nn, [(x * sx * .92, y - h * .06), (x * sx * 1.16, y + h * .05), ((x * 1.16 + size * .18) * sx, y + h * .22)], [size * .15, size * .12, size * .01], line, .0012 + st * 5, 6)
        if crease: C = up_[5:-3:3] + [0, h * .27]; stroke(m, 'head', s, cc, nn, [tuple(p) for p in C * mir], [size * .02, size * .07, size * .02], crease, .0012, 10)
        x = np.linspace(-1, 1, 7); stroke(m, lb, s, cc, nn, [(a * size * 1.05 * sx, h * (-.30 + .26 * a * a) + a * size * tilt) for a in x] + [(size * 1.24 * sx, h * (-.02) + size * tilt)], [size * .07, size * .22, size * .26, size * .22, size * .03], line, .0014, 14)
def brows(m, s, col, y=1.366, x=.057, w=.034, th=.0095, arch=.006, tilt=0, tiltR=None, dyR=0):
    """tilt > 0 lifts the outer end (stern when large); a different right brow makes a cocky look."""
    for sx in (1, -1):
        a = (tiltR if tiltR is not None and sx < 0 else tilt); dy = dyR if sx < 0 else 0; stroke(m, 'head', s, (x * sx, y + dy, .12), (.34 * sx, .12, 1), [(-w * sx, -a * w - arch * .5), (-w * .3 * sx, arch * .7 - a * w * .3), (w * .4 * sx, arch + a * w * .4), (w * 1.05 * sx, -arch * .5 + a * w)], [th * .75, th, th * .8, th * .12], col, .003, 12)
def mouths(m, s, kind='smile', y=1.2245, w=.024, line='#7A2E33', lip='#D98A78', dx=0):
    """smile: closed curve · open: talking smile with teeth · grin: wide toothy · smirk: one side up · calm."""
    c, n = (dx, y, .115), (0, -.04, 1); T = np.linspace(-1, 1, 11)
    if kind in ('smile', 'calm', 'smirk'):
        cv = .0075 if kind == 'smile' else .004; sk = .0055 if kind == 'smirk' else 0; stroke(m, 'mouth', s, c, n, [(w * t, cv * (t * t - .45) + sk * t * abs(t)) for t in T[::2]], [.0014, .0036, .0042, .0036, .0014], line, .0016, 14)
        if kind == 'smirk': stroke(m, 'head', s, c, n, [(w * 1.18, .0005 + cv * .6 + sk), (w * 1.32, .006 + cv * .6 + sk), (w * 1.24, .011 + cv * .6 + sk)], [.001, .0026, .001], line, .0014, 6)
        if lip: stroke(m, 'head', s, (dx, y - .0125, .115), n, [(-w * .36, .0012), (0, -.0008), (w * .36, .0012)], [.0008, .0028, .0008], lip, .0014, 6)
    else:
        d = .013 if kind == 'open' else .015; up_ = [(w * t, .0062 * (t * t - .5)) for t in T]; O = up_ + [(w * t * .99, .0062 * (t * t - .5) - d * (1 - t * t) ** .75) for t in T[::-1][1:-1]]; blob(m, 'mouth', s, c, n, O, '#6E2230', .0016, 2)
        z = .40 if kind == 'open' else .62; ink(m, 'mouth', s, c, n, [(w * t * .9, .0062 * (t * t * .8 - .5) - .0006) for t in T] + [(w * t * .9, .0062 * (t * t * .8 - .5) - .0008 - d * z * (1 - t * t) ** .6) for t in T], [q for i in range(10) for q in ((i, i + 1, 12 + i), (i, 12 + i, 11 + i))], '#FFF8EE', .0024)
        if kind == 'open': blob(m, 'mouth', s, c, n, [(math.cos(t) * w * .46, -.0132 + math.sin(t) * .0028) for t in np.linspace(0, 6.2832, 12, endpoint=False)], '#D9626A', .0026, 1)
        stroke(m, 'mouth', s, c, n, [(w * 1.10, .0052), (w, .0034), (w * .5, -.0014), (0, -.0030), (-w * .5, -.0014), (-w, .0034), (-w * 1.10, .0052)], [.001, .003, .0036, .003, .001], line, .0030, 14)
def flush(m, s, skin, c=(.082, 1.250, .1), r=(.026, .017), col='#F0735C', amt=.42):
    """Soft blush that fades into the skin."""
    hot = hexlin(blend(skin, col, amt)); base = hexlin(skin)
    for sx in (1, -1): blob(m, 'head', s, (c[0] * sx, c[1], c[2]), (.75 * sx, 0, 1), [(math.cos(t) * r[0], math.sin(t) * r[1]) for t in np.linspace(0, 6.2832, 16, endpoint=False)], lambda u, v, q: tuple(base + (hot - base) * (1 - q) ** 1.2), .0008, 4, 'skin')
def freckles(m, s, skin, pts=((.052, 1.262), (.066, 1.254), (.080, 1.264), (.071, 1.243), (.094, 1.253)), r=.0026, col='#9A4A2A', amt=.5):
    for sx in (1, -1):
        for x, y in pts: blob(m, 'head', s, (x * sx, y, .1), (.6 * sx, 0, 1), [(math.cos(t) * r * 1.15, math.sin(t) * r) for t in np.linspace(0, 6.2832, 7, endpoint=False)], blend(skin, col, amt), .0018, 1)
# ---------- the person ----------
def person(id, h=1.5, skin='#F3C9A5', iris='#7A4A24', brow='#5A3420', eye=.031, lashes=False, age=0, gait='human', sh=.128, jaw=1.0, cheek=1.0, chin=0, nose=1.0, nose_up=0, lid=None, tilt=0, tall=1.18, mouth='smile', brow_kw=None, eye_kw=None, blush=.42, lipcol=None, neck=1.0, ear=True, head=1.0, leg=1.0, stance=0, **rig):
    """head: head size; leg: leg length (both 1 for the young heroes, head < 1 reads as adult). stance: extra half-distance between the feet. jaw/cheek/neck: width factors. chin: extra length (m). age 0..1 draws laugh lines and lowers the lids."""
    m = Human(id, h, gait=gait, radius=.32, **rig); k = h / (1.17 + .33 * head + .60 * (leg - 1) - DROP); m.k = k; m.hs, m.leg, m.dx = head, leg, stance; m.skin = skin; m.sh = sh
    S = lambda *p: tuple(v * k for v in p); m.S = S; m.A = lambda d, z=0, out=0: S(*A(d, z, out, sh)); m.shade = blend(skin, '#A0452F', .42)
    m.bone('hips', S(0, .74, 0)).bone('spine', S(0, .84, 0), 'hips').bone('chest', S(0, .95, 0), 'spine').bone('neck', S(0, 1.115, -.005), 'chest').bone('head', S(0, 1.17, 0), 'neck').bone('jaw', S(0, 1.22, .06), 'head').bone('mouth', S(0, 1.2245, .115), 'head')
    m.bone2('armL1', m.A(0), 'chest', posed=(0, 0, ARM)).bone2('armL2', m.A(.195), 'armL1').bone2('handL', m.A(.375, .012), 'armL2')
    m.bone2('legL1', S(.07 + stance * .8, .71, 0), 'hips').bone2('legL2', S(.075 + stance, .39, .005), 'legL1').bone2('footL', S(.077 + stance, .075, -.005), 'legL2')
    f = m.shell('face', skin, k=.03 * k, tris=1500, ao=.2, bone='head'); m.face = f; R = lambda *r: [x * k for x in r]
    f.ball('head', S(0, 1.343, -.006), R(.133, .136, .134)).ball('head', S(0, 1.272, .034), R(.099 * jaw, .084, .090), k=.06 * k).ball2('head', S(.050 * cheek, 1.246, .058), R(.042, .036, .046), k=.045 * k)
    f.ball('head', S(0, 1.207 - chin, .076), R(.034 * jaw, .025, .032), k=.05 * k).ball('head', S(0, 1.226, .098), R(.030, .018, .018), k=.03 * k)
    f.limb('head', S(0, 1.292, .1225), S(0, 1.2675 + nose_up, .1275 + .005 * nose), .005 * k * nose, .0082 * k * nose, k=.022 * k)
    if ear: f.ball2('head', S(.134, 1.284, -.010), R(.0125, .032, .024), rot=(0, 22, -8), k=.010 * k); f.paint2(m.shade, ball(S(.146, 1.286, -.003), R(.012, .019, .012), (0, 22, -8)))
    f.limb('neck', S(0, 1.06, -.012), S(0, 1.2, -.004), .046 * k * neck, .042 * k * neck)
    lid = (.12 + .18 * age) if lid is None else lid; human_eyes(m, f, (.0565, 1.2935, .125), (.30, 0, 1), eye, iris, tall=tall, lid=lid, tilt=tilt, **{'flick': 2 if lashes else 0, 'crease': m.shade, **(eye_kw or {})})
    brows(m, f, brow, **(brow_kw or {})); mouths(m, f, mouth, lip=lipcol or m.shade)
    if blush: flush(m, f, skin, amt=blush)
    if age:
        ln = blend(skin, m.shade, .45 + .55 * age)
        for sx in (1, -1):
            stroke(m, 'head', f, (.050 * sx, 1.246, .115), (.35 * sx, 0, 1), [(-.020 * sx, .014), (-.008 * sx, .002), (-.003 * sx, -.014)], [.001, .0040 * age, .001], ln, .0016, 8)
            for dy in (0, -.011): stroke(m, 'head', f, (.098 * sx, 1.290 + dy, .09), (.9 * sx, 0, 1), [(0, 0), (.011 * sx, .002 + dy * .35), (.021 * sx, .001 + dy * .7)], [.001, .0036 * age, .001], ln, .0016, 6)
            stroke(m, 'head', f, (.056 * sx, 1.2445 + .006, .118), (.35 * sx, 0, 1), [(-.020 * sx, .003), (0, -.003), (.020 * sx, .004)], [.001, .0034 * age, .001], ln, .0014, 8)
    return m
# ---------- body and clothes ----------
def hands(m, color=None, tips=None, wrist=True, size=1.0, fist=''):
    """Relaxed hands: palm, four softly curled fingers, thumb. tips = colour for the fingertips; fist = 'L', 'R' or 'LR' closes that hand round a handle at A(.450, z, -.018)."""
    A_, k = m.A, m.k; g = m.shell('hands', color or m.skin, k=.008 * k, tris=1000, ao=.22, bone='handL', res=.0034 * k); r = (0, 0, ARM + 8); z0 = size
    if wrist: g.limb2('armL2', A_(.30, .006), A_(.378, .010), .027 * k * z0, .0225 * k * z0, k=.02 * k)
    g.box2('handL', A_(.414, .008, .001), [.0155 * k * z0, .036 * k * z0, .032 * k * z0], .0145 * k * z0, r, k=.016 * k).ball2('handL', A_(.402, .030, -.004), [.014 * k * z0, .024 * k * z0, .014 * k * z0], rot=r, k=.014 * k)
    for sd in 'LR':
        M, b = (lambda p: p) if sd == 'L' else mx, 'hand' + sd
        for z, L in ((.0315, .046), (.0140, .053), (-.0035, .049), (-.0195, .038)):
            z = .006 + (z - .006) * z0; L *= z0; r1, r2, r3 = .0092 * k * z0, .0088 * k * z0, .0074 * k * z0
            pts = [A_(.440, z, .002), A_(.440 + L * .55, z * 1.04, -.001), A_(.440 + L, z * 1.02, -.013)] if sd not in fist else [A_(.440, z, .004), A_(.440 + L * .62, z, -.004), A_(.440 + L * .60, z, -.032), A_(.440 + L * .10, z, -.036)]
            for i, (p, q) in enumerate(zip(pts[:-1], pts[1:])): g.limb(b, M(p), M(q), (r1, r2, r3)[i], (r2, r3, r3)[i], k=.006 * k)
        T_ = [A_(.400, .034, -.005), A_(.428, .053, -.010), A_(.449, .056, -.017)] if sd not in fist else [A_(.400, .032, -.008), A_(.426, .046, -.022), A_(.446, .034, -.040)]
        g.limb(b, M(T_[0]), M(T_[1]), .0125 * k * z0, .0108 * k * z0, k=.012 * k).limb(b, M(T_[1]), M(T_[2]), .0108 * k * z0, .0086 * k * z0, k=.006 * k)
    if tips: g.paint(tips, union(plane(A_(.462), (-.72, .69, 0)), plane(mx(A_(.462)), (.72, .69, 0))))
    return g
def legs(m, color, w=.062, name='legs', to=.10, flare=0, tris=850, hip=.122):
    k, q = m.k, m.dx; g = m.shell(name, color, k=.02 * k, tris=tris, ao=.3, bone='hips'); w2 = w + .002; e = w - .012 + flare
    g.ball('hips', m.S(0, .745, 0), [hip * k, .085 * k, (.092 + q * .5) * k])
    add2(g, 'legL1', loft([(.375, .0745 + q, .008, w * .90, w * .95), (.46, .0735 + q, .010, w, w * 1.06), (.60, .071 + q * .9, .004, w + .010, w * 1.16), (.735, .066 + q * .8, -.002, w + .012, w * 1.25)], .012, k=k), k=.03 * k)
    add2(g, 'legL2', loft([(to, .077 + q, -.004, e, e * 1.06), (.20, .077 + q, -.008, max(e, w * .78), max(e * 1.04, w * .92)), (.30, .0765 + q, -.006, w * .94, w * 1.04), (.405, .0745 + q, .008, w * .92, w * .97)], .010, k=k), k=.016 * k); return g
def torso(m, color, name='top', length=.70, puff=.0, k_=.04, tris=1500, flare=.0):
    """Jacket/top body with a flat hem at height `length`."""
    S, k = m.S, m.k; g = m.shell(name, color, k=k_ * k, tris=tris, ao=.3, bone='chest'); p = puff + (m.sh - .128) * .8
    g.ball('chest', S(0, 1.015, 0), [(.142 + p) * k, .105 * k, (.095 + p) * k]).ball('spine', S(0, .89, 0), [(.128 + p) * k, .12 * k, (.092 + p) * k]).ball('hips', S(0, .745, 0), [(.138 + p + flare) * k, .12 * k, (.104 + p + flare) * k]); g.cut(plane(S(0, length, 0), (0, 1, 0)), .012 * k); return g
def trunk(m, name, color, rows, p=2.25, tris=1800, k_=.03, r=.014, split=(.80, .95), ao=.3, **kw):
    """Garment body from (y, half-width, half-depth, cz) rows, hem to shoulder line, split over hips / spine / chest bones."""
    g = m.shell(name, color, k=k_ * m.k, tris=tris, ao=ao, bone='chest', **kw); R = sorted(rows); y = [q[0] for q in R]; at = lambda t: (t, 0, float(np.interp(t, y, [q[3] for q in R])), float(np.interp(t, y, [q[1] for q in R])), float(np.interp(t, y, [q[2] for q in R])))
    full = [(q[0], 0, q[3], q[1], q[2]) for q in R]; cuts = [y[0], *split, y[-1]]
    for b, lo, hi in zip(('hips', 'spine', 'chest'), cuts[:-1], cuts[1:]):
        if hi > y[0] and hi > lo: lo = max(lo, y[0]); L, H = max(y[0], lo - .012), min(y[-1], hi + .012); g.add(loft([at(L)] + [q for q in full if L + .006 < q[0] < H - .006] + [at(H)], r if L == y[0] or H == y[-1] else .004, p, m.k), b, .008 * m.k)
    return g
def sleeves(g, m, w=.044, to='wrist', puff=0, cuff=0, end=.368):
    """Sleeves with a shoulder cap and an elbow that reads. cuff > 0 adds a turned-back cuff of that thickness."""
    A_, k = m.A, m.k; g.limb2('armL1', A_(.016), A_(.10), (w + .002 + puff) * k, (w + .005 + puff) * k).limb2('armL1', A_(.10), A_(.195), (w + .005 + puff) * k, (w + puff) * k, k=.01 * k)
    if to == 'elbow': return g
    g.limb2('armL2', A_(.195), A_(.29, .006), (w + puff) * k, (w - .002 + puff) * k, k=.012 * k); add2(g, 'armL2', pipe(A_(.28, .005), A_(end, .009), (w - .002 + puff) * k, (w - .006 + puff) * k), k=.01 * k)
    if cuff: add2(g, 'armL2', pipe(A_(end - .036, .008), A_(end + .004, .010), (w - .003 + puff + cuff) * k, (w - .001 + puff + cuff) * k), k=.002 * k)
    return g
def hoops(s, g, edges):
    """Crisp stripes: g(x, y, z) grows along the cloth; from each (edge, colour) on, that colour applies. One straight cut per edge, so no torn paint."""
    for e, c in edges: s.paint(c, field(lambda x, y, z, e=e: e - g(x, y, z)))
    return s
def along_arm(m):
    """Distance down either sleeve from the shoulder joint, for hoops()."""
    a = math.radians(ARM + 8); return lambda x, y, z: (np.abs(x) / m.k - m.sh) * math.sin(a) - (y / m.k - 1.062) * math.cos(a)
def foot_place(yaw=7, dx=0):
    """Left-foot frame → figure space (toes turned out a little)."""
    a = math.radians(yaw); return lambda x, y, z: (.077 + dx + x * math.cos(a) + z * math.sin(a), y, -.004 - x * math.sin(a) + z * math.cos(a))
SOLE = [(-.034, -.044), (-.021, -.063), (0, -.068), (.022, -.063), (.036, -.044), (.038, .0), (.046, .05), (.050, .09), (.038, .121), (.009, .134), (-.022, .128), (-.040, .104), (-.043, .066), (-.036, .015)]
def soles(m, color, h=.024, grow=0, heel=None):
    F = foot_place(dx=m.dx); O = loop(SOLE, 26)
    for sx, b in ((1, 'footL'), (-1, 'footR')):
        P = []; rows = ((0, .96), (.004, 1.0), (h - .003, 1.0), (h, .98))
        for y, q in rows: P += [V(*F(x * q * .94 * (1 + grow), y + (math.exp(-((z - .002) / .017) ** 2) * .0095 if y < .01 else 0), .030 + (z - .030) * q * .96 * (1 + grow * .6))) * [sx, 1, 1] * m.k for x, z in O]   # raised under the arch, so the heel reads
        n = len(O); FF = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(3) for j in range(n)] + [tuple(range(n)), tuple(range(3 * n, 4 * n))]; col = [color] * (4 * n) if not heel else [color] * (2 * n) + [heel] * (2 * n); solid(m, P, FF, col, [b], np.ones((len(P), 1)), angle=50)
def boots(m, color, sole='#3A2E2A', top=.15, chunky=0, laces=None, cuff=None, cap=None, soft=.018, tris=850):
    """Walking boots: shaped shaft, heel, instep and toe on a separate welted sole. laces, cuff, cap: optional accent colours."""
    S, k, c = m.S, m.k, chunky; q0 = m.dx; F = foot_place(dx=q0); Q = lambda x, y, z: S(*F(x, y, z)); g = m.shell('boots', color, k=soft * k, tris=tris, ao=.25, bone='footL', res=.0055 * k)
    add2(g, 'legL2', loft([(.085, .077 + q0, -.004, .043 + c, .049 + c), (.115, .077 + q0, -.006, .041 + c, .046 + c), (top, .077 + q0, -.006, .046 + c, .051 + c)], .010, k=k)); g.ball2('footL', Q(0, .054, -.016), [(.038 + c) * k, .046 * k, (.043 + c) * k]).limb2('footL', Q(0, .088, .004), Q(.002, .050, .072), (.040 + c) * k, (.035 + c * .7) * k).ball2('footL', Q(.004, .043, .084), [(.045 + c) * k, .035 * k, (.046 + c * .6) * k]); g.cut(plane(S(0, .012, 0), (0, 1, 0)), .004)
    if cap: g.paint2(cap, inter(plane(Q(.004, .05, .083), (-.12, .25, -1)), plane(S(0, .075, 0), (0, 1, 0))))
    if cuff: g.paint(cuff, plane(S(0, top - .026, 0), (0, -1, 0)))
    soles(m, sole, grow=c * 5)
    if laces:
        for i, (y, z) in enumerate(((.073, .060), (.088, .044), (.106, .037))):
            for sx in (1, -1): pts = [F(x, y - abs(x) * .12, z + .06) for x in (-.021, 0, .021)]; q = onto(g, np.array([(a * sx, b, d) for a, b, d in pts]) * k) / k; sweep(m, [tuple(v) for v in q], .0042, .0036, laces, 'footL' if sx > 0 else 'footR', 4, OVAL8[::2])
    return g
def wellies(m, color, sole='#3A2E2A', top=.335, rim=None, shine=None, w=.054, tris=1000):
    """Wellington boots: loose shaft with a rolled rim and a painted highlight."""
    S, k = m.S, m.k; q0 = m.dx; F = foot_place(dx=q0); Q = lambda x, y, z: S(*F(x, y, z)); g = m.shell('wellies', color, k=.02 * k, tris=tris, ao=.25, bone='footL', res=.006 * k)
    add2(g, 'legL2', loft([(.085, .077 + q0, -.004, w - .008, w - .002), (.15, .077 + q0, -.008, w - .009, w - .003), (.25, .077 + q0, -.008, w, w + .006), (top, .0765 + q0, -.004, w + .004, w + .008)], .006, k=k)); add2(g, 'legL2', loft([(top - .020, .0765 + q0, -.004, w + .009, w + .013), (top + .002, .0765 + q0, -.004, w + .010, w + .014)], .005, k=k), k=.002 * k)
    g.ball2('footL', Q(0, .056, -.014), [.044 * k, .048 * k, .049 * k]).limb2('footL', Q(0, .092, .004), Q(.002, .054, .072), .045 * k, .040 * k).ball2('footL', Q(.004, .046, .088), [.049 * k, .038 * k, .046 * k]); g.cut(plane(S(0, .012, 0), (0, 1, 0)), .004); g.paint(rim or blend(color, '#2A1020', .35), plane(S(0, top - .0215, 0), (0, -1, 0)))
    if shine:   # painted gloss: one long and one short stroke on the lit side of each shaft, a dab on the toe
        for sx in (1, -1):
            c = ((.077 + q0) * sx + .030, .22, .03); n_ = (.55, 0, 1)
            for dx, y0, y1, w_ in ((.0, .055, -.045, .013), (.0175, .030, -.010, .007)): stroke(m, 'legL2' if sx > 0 else 'legR2', g, c, n_, [(dx, y0), (dx + .001, (y0 + y1) / 2), (dx, y1)], [w_ * .3, w_, w_ * .3], shine, .0015, 8, 'skin')
            t = F(0, .06, .100); stroke(m, 'footL' if sx > 0 else 'footR', g, (t[0] * sx, .07, .096), (0, .8, 1), [(-.018, .004), (0, .010), (.018, .004)], [.003, .010, .003], shine, .0015, 7, 'skin')
    soles(m, sole, h=.026, grow=.08); return g
def hair_shell(m, color, k_=.02, tris=2200): return m.shell('hair', color, k=k_ * m.k, tris=tris, ao=.35, bone='head')
# ---------- hair ----------
HC, HR = (0, 1.348, -.014), (.146, .146, .150)   # scalp ellipsoid that locks lie on
def hp(az, y, r=1.0):
    """Point on the scalp at azimuth az (0 = front, + = its left) and height y; below the ears hair hangs straight down."""
    s = math.sqrt(max(0, 1 - min(1, abs(y - HC[1]) / HR[1]) ** 2)) if y > HC[1] else 1.0; a = math.radians(az); return (HC[0] + HR[0] * s * r * math.sin(a), y + (HR[1] * (r - 1) if y > HC[1] else 0) * (1 - s), HC[2] + HR[2] * s * r * math.cos(a))
def ht(x, z, r=1.0):
    """Point on top of the scalp above (x, z)."""
    q = (x / HR[0]) ** 2 + ((z - HC[2]) / HR[2]) ** 2; return (x, HC[1] + HR[1] * math.sqrt(max(0, 1 - q)) * r + (HR[1] * (r - 1)) * .2, z)
def scalp(m, color, drop=1.235, tris=1000, grow=0, brow_y=1.405, temple=0, arc=2.2):
    """Snug cap under the locks: covers the skull, leaves the face open. temple: how far (m) it creeps forward beside the forehead; arc: how fast the hairline falls away sideways."""
    S, k = m.S, m.k; g = m.shell('scalp', color, k=.02 * k, tris=tris, ao=.3, bone='head'); g.ball('head', S(*HC), [(r - .004 + grow) * k for r in HR]).ball('head', S(0, 1.30, -.050), [(.128 + grow) * k, .11 * k, (.098 + grow) * k], k=.04 * k)
    g.cut(field(lambda x, y, z: np.maximum(-(z / k - .012 - temple * ss(1.295, 1.36, y / k) - .20 * np.clip(y / k - 1.33, 0, 1)), y / k - (brow_y - arc * (x / k) ** 2))), .012 * k); g.cut(plane(S(0, drop, 0), (0, 1, .25)), .02 * k); return g
def fingermarks(m, s, c, nrm, col, lift, tilt=.35, size=1.0):
    """Four dusty finger wipes."""
    for i, L in enumerate((.020, .026, .024, .017)): x = (i - 1.5) * .0125 * size; stroke(m, 'hips', s, c, nrm, [(x - tilt * L * size, L * size * .8), (x, 0), (x + tilt * L * size, -L * size)], [.0075 * size, .0095 * size, .003 * size], col, lift, 6, 'skin')
def collar(m, color, y=1.092, rx=.068, rz=.064, cz=-.004, stand=.030, fall=.046, point=.030, spread=.030, gap=.42, dip=.030, th=.010, bone='chest', back=None, n=17, on=None):
    """Turned-down collar with front points. gap = opening half-angle (radians); dip = how much lower the front sits; point = extra length of the tips; on = shell it must lie on."""
    G = []
    for u in np.linspace(-1, 1, n):
        a = math.pi + u * (math.pi - gap); s, c = math.sin(a), math.cos(a); f = (1 + c) / 2; tip = ss(.55, 1.0, abs(u)); y0 = y - dip * f ** 1.5; rr = 1 + .10 * f
        G.append([(rx * rr * .98 * s, y0 - .010, cz + rz * rr * .98 * c), (rx * rr * s, y0 + stand * (1 - .35 * f), cz + rz * rr * c), ((rx + .013) * rr * s, y0 + stand * (1 - .35 * f) - .002, cz + (rz + .013) * rr * c), ((rx + .020 + spread * .6) * s, y0 + stand * (1 - .35 * f) - fall * .55, cz + (rz + .018 + spread * .55) * c), ((rx + .022 + spread) * s * (1 + .10 * tip), y0 + stand * (1 - .35 * f) - fall - point * tip, cz + (rz + .020 + spread) * c + .004 * tip)])
    if on is not None:
        G = np.array(G); H = G.reshape(-1, 3) * m.k; lift = np.tile([-.02, -.004, .012, .013, .013], len(G)) * m.k
        for _ in range(4): H = H + on.grad(H) * np.clip(lift - on.f(H), 0, .03)[:, None]
        G = (H / m.k).reshape(G.shape)
    return sheet(m, G, th, color, bone, back=back)
