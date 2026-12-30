"""Wagfinch, plus the feather/ribbon helpers its cousins import (the model itself only builds when run as a script)."""
from fellkit import *
import fellkit
from fellkit import cut_paint as _cut

def _refine(s, P, F, cid, reg, only, L):
    """Split triangles on a paint border until their edges are shorter than L, so borders come out as smooth curves."""
    for _ in range(2):
        G = reg(P)[F] < 0; k = G.sum(1); hot = (k > 0) & (k < 3)
        if only is not None: hot &= only(P[F].mean(1)) < .5 * L
        E = np.stack([F, np.roll(F, -1, 1)], 2); E.sort(axis=2); key = E[..., 0].astype(np.int64) * (len(P) + 1) + E[..., 1]
        ln = np.linalg.norm(P[E[..., 0]] - P[E[..., 1]], axis=2); need = np.unique(key[hot[:, None] & (ln > L)])
        if not len(need): break
        ix = np.searchsorted(need, key).clip(0, len(need) - 1); hit = need[ix] == key; M = np.where(hit, len(P) + ix, -1); n = hit.sum(1)
        P = np.vstack([P, s.project((P[need // (len(P) + 1)] + P[need % (len(P) + 1)]) / 2)]); nf, nc = [F[n == 0]], [cid[n == 0]]
        for t in np.nonzero(n)[0]:
            a, b, c = F[t]; ab, bc, ca = M[t]
            if n[t] == 1:
                while ab < 0: a, b, c, ab, bc, ca = b, c, a, bc, ca, ab
                q = [(a, ab, c), (ab, b, c)]
            elif n[t] == 2:
                while ca >= 0: a, b, c, ab, bc, ca = b, c, a, bc, ca, ab
                q = [(ab, b, bc), (a, ab, bc), (a, bc, c)]
            else: q = [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
            nf.append(np.array(q)); nc.append(np.full(len(q), cid[t]))
        F = np.vstack(nf); cid = np.concatenate(nc)
    return P, F, cid
class Fine(Shell):
    """Shell whose paint borders are refined first; `edge` = target edge length there."""
    edge = None
    def mesh(s):
        L = s.edge or .030 * s.m.height
        def cut(s, P, F, cid, reg, only, ci): return _cut(s, *_refine(s, P, F, cid, reg, only, L), reg, only, ci)
        fellkit.cut_paint = cut
        try: super().mesh()
        finally: fellkit.cut_paint = _cut
def fine(m, name, color, edge=None, **kw):
    m.near = lambda a, b: a == b or a in kin(m, b) or b in kin(m, a)   # blend across a joint that owns no flesh (chest-neck-head)
    s = Fine(m, name, color, **kw); s.edge = edge; m.shells.append(s); return s
def kin(m, b): p = m.bones[b][1]; return (p, m.bones[p][1] if p else None)
def mirror(g): f = lambda P: g(P * [-1, 1, 1]); f.lo, f.hi = V(-g.hi[0], *g.lo[1:]), V(-g.lo[0], *g.hi[1:]); return f
def span(g, a, n):
    """The part of g behind the plane through a with normal n."""
    f = inter(g, plane(a, n)); f.lo, f.hi = g.lo, g.hi; return f
def sheet(outline, curve, side, th, r=None, cup=0.0):
    """Rounded plate cut to `outline` [(x, s)] and laid along `curve`: x runs along `side`, s is the distance along the curve. f.uv(P) -> x, s."""
    O = np.array(outline, float); C = np.array(curve, float); D = np.diff(C, axis=0); L = np.linalg.norm(D, axis=1); T = D / L[:, None]; A = np.r_[0, np.cumsum(L)]; X = norm(V(*side)); Nn = norm(np.cross(X, T)); r = th * .9 if r is None else r
    def uvn(P):
        best = np.full(len(P), 1e9); S = np.zeros(len(P)); H = np.zeros(len(P)); x = (P - C[0]) @ X
        for i in range(len(L)):
            q = P - C[i]; t = np.clip(q @ T[i], -9 if i == 0 else 0, 9 if i == len(L) - 1 else L[i]); w = q - t[:, None] * T[i]; w = w - (w @ X)[:, None] * X; d = (w * w).sum(1); b = d < best; best[b] = d[b]; S[b] = A[i] + t[b]; H[b] = w[b] @ Nn[i]
        return x, S, H - cup * x * x
    def f(P):
        x, S, n = uvn(P); v = np.c_[x, S]; d2 = np.full(len(P), 1e9); sg = np.ones(len(P))
        for i in range(len(O)):
            a, b = O[i - 1], O[i]; e = b - a; w = v - a; c = w - e * np.clip(w @ e / (e @ e + 1e-15), 0, 1)[:, None]; d2 = np.minimum(d2, (c * c).sum(1)); c1, c2, c3 = v[:, 1] >= a[1], v[:, 1] < b[1], e[0] * w[:, 1] > e[1] * w[:, 0]; sg[(c1 & c2 & c3) | (~c1 & ~c2 & ~c3)] *= -1
        a, b = sg * np.sqrt(d2) + r, np.abs(n) - th + r; return np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - r
    pad = np.abs(O[:, 0]).max() + th + abs(cup) * (O[:, 0] ** 2).max(); f.lo, f.hi = C.min(0) - pad, C.max(0) + pad; f.uv = lambda P: uvn(P)[:2]; f.len = A[-1]; return f
def ribbon(m, bones, pts, side, width, color, back=None, th=.004, n=20, fork=0.0, mat='skin'):
    """Cloth strip along a smooth curve, skinned smoothly over `bones` (made by chain). side: one vector, or a list spread along the length. fork: swallowtail depth in widths."""
    C = catmull(pts, n); T = norm(np.gradient(C, axis=0)); t = np.linspace(0, 1, n); sd = np.atleast_2d(np.array(side, float)); k = np.linspace(0, 1, len(sd)); S = np.stack([np.interp(t, k, sd[:, i]) for i in range(3)], 1) if len(sd) > 1 else np.repeat(sd, n, 0)
    S = norm(S - (S * T).sum(1)[:, None] * T); N = np.cross(T, S); wd = np.interp(t, np.linspace(0, 1, len(np.atleast_1d(width))), np.atleast_1d(width)) / 2; U = [(-1, 0), (-.72, 1), (0, 1), (.72, 1), (1, 0), (.72, -1), (0, -1), (-.72, -1)]; P, NN, W, col = [], [], [], []
    for i in range(n):
        x = np.clip(t[i] * len(bones) - .5, 0, len(bones) - 1); j = int(x); w = np.zeros(len(bones)); w[j] = 1 - (x - j)
        if x > j: w[j + 1] = x - j
        for u, v in U: e = -fork * wd[i] * 2 * (1 - abs(u)) * max(0, (t[i] - .8) / .2); P.append(C[i] + S[i] * u * wd[i] + N[i] * v * th / 2 + T[i] * e); NN.append(norm(N[i] * v * 1.2 + S[i] * (u if v == 0 else .25 * u))); W.append(w); col.append(back if back and v < 0 else color)
    F = [f for i in range(n - 1) for j in range(8) for a, b, c, d in [(i * 8 + j, i * 8 + (j + 1) % 8, i * 8 + 8 + (j + 1) % 8, i * 8 + 8 + j)] for f in ((a, b, c), (a, c, d))]
    for o in (0, (n - 1) * 8): q = [(o + 0, o + 1, o + 7), (o + 1, o + 2, o + 6), (o + 1, o + 6, o + 7), (o + 2, o + 3, o + 5), (o + 2, o + 5, o + 6), (o + 3, o + 4, o + 5)]; F += q if o else [f[::-1] for f in q]
    P, NN, F = np.array(P), np.array(NN), np.array(F); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if np.einsum('ij,ij->i', fn, NN[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    m.emit(mat, P, NN, F, col, np.ones(len(P)), list(bones), np.array(W)); return C
def petal(m, bones, outline, curve, side, th, rim, inner=None, inset=.72, cup=0.0, back=None, split=(.45, .3), both=True, mul=None):
    """Smooth thin blade (wing, feather, leaf, petal) with an exact outline [(x, s)], star-shaped about its middle, laid along `curve` like sheet().
    inner: second colour inside the outline scaled by `inset`. Two bones share it round s = split[0] of its length. both: also makes the mirrored twin."""
    O = np.array(outline, float); ctr = (O.max(0) + O.min(0)) / 2; C = catmull(curve, 40); D = np.diff(C, axis=0); A = np.r_[0, np.cumsum(np.linalg.norm(D, axis=1))]; X = norm(V(*side)); K = len(O); bones = [bones] if isinstance(bones, str) else bones; Tn = norm(np.gradient(C, axis=0)); smax_ = O[:, 1].max()
    def at(q):
        s = q[:, 1]; T = norm(np.stack([np.interp(s, A, Tn[:, i]) for i in range(3)], 1)); p = np.stack([np.interp(s, A, C[:, i]) for i in range(3)], 1) + T * (np.minimum(s, 0) + np.maximum(s - A[-1], 0))[:, None]
        X_ = norm(X - (T @ X)[:, None] * T); n = np.cross(X_, T); x = q[:, :1]; return p + X_ * x + n * cup * x * x, norm(n - X_ * 2 * cup * x), X_, T
    out = norm(np.roll(O, -1, 0) - np.roll(O, 1, 0)); out = np.c_[out[:, 1], -out[:, 0]]; out *= np.sign(((O - ctr) * out).sum())
    w = lambda q: np.clip((q[:, 1] / smax_ - split[0]) / split[1] + .5, 0, 1); P, N, W, col, F = [], [], [], [], []; nv = 0
    def ring(q, h, nz, sg, c):
        nonlocal nv
        p, n, X_, T = at(q); o = out if len(q) == K else np.zeros((1, 2)); P.append(p + n * h * sg); N.append(norm(n * nz * sg + (X_ * o[:, :1] + T * o[:, 1:]) * (1 - abs(nz)))); W.append(w(q)); col.extend([c] * len(q)); nv += len(q); return nv - len(q)
    for sg in (1, -1):
        c1, c2 = (rim, inner or rim) if sg > 0 or not back else (back, back); mid = ctr + (O - ctr) * inset; st = [ring(O, 0, 0, sg, c1), ring(ctr + (O - ctr) * .93, th / 2, .8, sg, c1), ring(mid, th / 2, 1, sg, c1)]; i2 = ring(mid, th / 2, 1, sg, c2); c0 = ring(ctr[None], th / 2, 1, sg, c2)
        for a, b in zip(st, st[1:]): F += [t for j in range(K) for t in ((a + j, a + (j + 1) % K, b + (j + 1) % K), (a + j, b + (j + 1) % K, b + j))]
        F += [(i2 + j, i2 + (j + 1) % K, c0) for j in range(K)]
    P, N, F, w = np.vstack(P), np.vstack(N), np.array(F), np.concatenate(W); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); bad = np.einsum('ij,ij->i', fn, N[F].sum(1)) < 0; F[bad] = F[bad][:, ::-1]
    W = np.c_[1 - w, w] if len(bones) > 1 else np.ones((len(P), 1)); mu = np.ones(len(P)) if mul is None else np.full(len(P), mul); m.emit('skin', P, N, F, col, mu, list(bones), W)
    if both: m.emit('skin', P * [-1, 1, 1], N * [-1, 1, 1], F[:, ::-1], col, mu, [mirror_name(b) for b in bones], W)
def blade(w, l, n=22, shape=.5, base=.25, tip=0.0):
    """Feather/petal outline: widest at `shape`, base width fraction `base`."""
    t = np.linspace(0, 1, n // 2); e = math.log(.5) / math.log(shape); h = np.maximum(np.sin(math.pi * t ** e) ** .75, np.maximum(base * (1 - t / shape), tip * (t - .7) / .3)) * w / 2; return [(a, b * l) for a, b in zip(h, t)] + [(-a, b * l) for a, b in zip(h[::-1], t[::-1])]
def chain(m, names, pts, parent):
    """Bones spread evenly along the same curve ribbon() follows."""
    C = catmull(pts, 61)
    for i, b in enumerate(names): m.bone(b, C[round(60 * i / len(names))], names[i - 1] if i else parent)
    return names
def thrifty(m, hug=.55):
    """Two-ring eye stickers instead of three (700 triangles saved), hugging the skin so the far eye never pokes past the head's outline."""
    d = m.decal; m.decal = lambda b, sh, c, n, o, col, lift=.004, rings=2, **k: d(b, sh, c, n, o, col, lift * hug, rings=rings, **k)
def stroke(m, bone, sh, c, n, pts, w, color, lift=.002, seg=10, ends=.15, mat='eye'):
    """Tapered brush mark laid on shell sh; pts are (u, v) metres from c, +u = the viewer's right."""
    n = norm(V(*n)); U = norm(np.cross(V(0, 1, 0), n)); W = np.cross(n, U); Q = catmull([(*p, 0) for p in pts], seg)[:, :2]; T = norm(np.gradient(Q, axis=0)); h = w * .5 * (ends + (1 - ends) * np.sin(np.linspace(0, np.pi, seg)))[:, None]
    O = np.c_[-T[:, 1], T[:, 0]] * h; Q = np.vstack([Q + O, Q - O]); P = V(*c) + Q[:, :1] * U + Q[:, 1:] * W + n * .25 * m.height
    for _ in range(60): P = P - n * np.clip(sh.f(P), 0, None)[:, None] * .85
    F = np.array([t for i in range(seg - 1) for t in ((i, i + seg, i + seg + 1), (i, i + seg + 1, i + 1))]); m.emit(mat, P + n * lift, sh.grad(P), F, [color] * (2 * seg), np.ones(2 * seg), [bone], np.ones((2 * seg, 1)))
def chops(m, b, skin, chin, tongue, inside='#8C3247', pink='#F08A8E'):
    """A working lower jaw let into shell b: `chin` and `tongue` are balls. It drops open with the jaw bone, mouth inside."""
    grow = lambda f, e: lambda P: f(P) - e; j = m.shell('jaw', skin, k=.012, tris=200, ao=.15, bone='jaw'); j.add(chin, 'jaw').add(tongue, 'jaw', .004); j.paint(inside, grow(b.f, -.0035)).paint(pink, grow(tongue, .002)); b.paint(inside, grow(chin, -.004)); return j
def coil(m, bones, pts, radii, wire, turns, color, seg=10, sides=5):
    """Wire wound round a curved axis, skinned over bones spread along it."""
    n = int(turns * seg) + 1; A = catmull(pts, n); T = norm(np.gradient(A, axis=0)); U = norm(np.cross(T, V(0, 0, 1))); Wv = np.cross(T, U); t = np.linspace(0, 1, n); a = t * turns * 2 * math.pi; R = np.interp(t, np.linspace(0, 1, len(radii)), radii)[:, None]
    O = U * np.cos(a)[:, None] + Wv * np.sin(a)[:, None]; C = A + O * R; Tc = norm(np.gradient(C, axis=0)); B = norm(np.cross(Tc, O)); P, N, F, W = [], [], [], []
    for i in range(n):
        x = np.clip(t[i] * len(bones) - .5, 0, len(bones) - 1); j = int(x); w = np.zeros(len(bones)); w[j] = 1 - (x - j)
        if x > j: w[j + 1] = x - j
        for k in range(sides): q = 2 * math.pi * k / sides; d = O[i] * math.cos(q) + B[i] * math.sin(q); P.append(C[i] + d * wire); N.append(d); W.append(w)
        if i: F += [f for k in range(sides) for f in ((i * sides + k, i * sides + (k + 1) % sides, (i - 1) * sides + (k + 1) % sides), (i * sides + k, (i - 1) * sides + (k + 1) % sides, (i - 1) * sides + k))]
    for o in (0, (n - 1) * sides): F += [(o, o + k, o + k + 1) for k in range(1, sides - 1)]
    P, N, F = np.array(P), np.array(N), np.array(F); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); bad = np.einsum('ij,ij->i', fn, N[F].sum(1)) < 0; F[bad] = F[bad][:, ::-1]; m.emit('skin', P, N, F, [color] * len(P), np.ones(len(P)), list(bones), np.array(W))
def closed(pts, n): return [tuple(p) for p in catmull(list(pts) + [pts[0]], n)[:-1]]
def sym(half): return list(half) + [(-x, s) for x, s in half[::-1]]

if __name__ == '__main__':
    SLATE, DEEP, LEMON, WHITE, INK = '#6B7A99', '#434F6E', '#FFD93B', '#FFFDF4', '#2E3550'
    m = Model('wagfinch', .35, gait='bird', bounce=1.5, stride=.8, tailWag=1.7, gilded={SLATE: '#C9563C', DEEP: '#8E2F3A', LEMON: '#FFE3A0', WHITE: '#FFF7E2', INK: '#4A2233'})
    m.bone('hips', (0, .150, -.020)).bone('chest', (0, .155, .015), 'hips').bone('neck', (0, .195, .032), 'chest').bone('head', (0, .215, .040), 'neck').bone('jaw', (0, .2195, .112), 'head').bone('crest', (0, .300, .010), 'head')
    TC = catmull([(0, .166, -.105), (0, .176, -.175), (0, .206, -.243), (0, .262, -.300), (0, .342, -.334)], 25)   # one long feather that ends in an arrowhead
    for i, k in enumerate((0, 6, 12, 18), 1): m.bone(f'tail{i}', TC[k], 'hips' if i == 1 else f'tail{i - 1}')
    m.bone2('wingL1', (.080, .190, .030), 'chest').bone2('wingL2', (.100, .150, -.030), 'wingL1').bone2('legL1', (.036, .085, .000), 'hips').bone2('legL2', (.040, .050, -.008), 'legL1').bone2('legL3', (.040, .014, .0), 'legL2')
    b = fine(m, 'body', SLATE, k=.040, tris=2050, ao=.26, edge=.014)
    b.ball('hips', (0, .136, -.030), (.086, .076, .104), rot=(-8, 0, 0)).ball('chest', (0, .148, .022), (.092, .084, .086)).ball('neck', (0, .196, .034), (.074, .050, .072)).ball('head', (0, .242, .046), (.082, .073, .077))
    b.limb('hips', (0, .150, -.085), (0, .172, -.150), .050, .019, k=.05).ball2('legL1', (.036, .084, -.002), (.024, .022, .028), k=.045)
    b.tube('crest', [(0, .292, .030), (0, .322, -.008), (0, .327, -.046)], [.026, .016, .003], n=6, k=.024)
    b.paint(DEEP, ball((0, .196, .078), (.070, .030, .080)))   # the wagtail's dark bib
    b.paint(LEMON, field(lambda x, y, z: y - (.152 + .24 * z - 2.6 * x * x)))
    b.paint(WHITE, lambda P: smin(ball((.046, .240, .092), (.054, .044, .082))(np.c_[np.abs(P[:, 0]), P[:, 1:]]), ball((0, .222, .110), (.050, .024, .05))(P), .016))
    wl = closed([(-.006, -.014), (.026, -.010), (.043, .020), (.048, .060), (.046, .096), (.034, .114), (.021, .106), (.012, .138), (-.001, .148), (-.010, .126), (-.022, .128), (-.033, .112), (-.041, .074), (-.040, .036), (-.028, .004)], 42); wc = [(.078, .206, .044), (.107, .168, .000), (.110, .134, -.048), (.100, .104, -.112)]
    petal(m, ['wingL1', 'wingL2'], wl, wc, (0, .8, -.6), .014, WHITE, DEEP, inset=.84, cup=4.0)
    petal(m, 'wingL1', closed([(-.006, -.020), (.028, -.016), (.046, .014), (.044, .050), (.026, .066), (.008, .054), (-.010, .066), (-.030, .054), (-.040, .026), (-.030, -.004)], 26), [(x + .005, y, z) for x, y, z in wc], (0, .8, -.6), .015, SLATE, SLATE, inset=.7, cup=4.0)   # shoulder coverts
    L = np.linalg.norm(np.diff(TC, axis=0), axis=1).sum(); t = fine(m, 'tail', SLATE, k=1e-6, tris=700, ao=.10, bone='tail1', edge=.014)
    g2 = sheet(sym([(.020, -.03), (.0245, .04), (.0205, .11), (.0170, L - .112), (.050, L - .142), (.0625, L - .144), (.0640, L - .130), (.044, L - .072), (.022, L - .024), (.007, L + .004)]), TC, (1, 0, 0), .0110, .0075); dr = [norm(TC[min(k + 1, 24)] - TC[max(k - 1, 0)]) for k in (0, 6, 12, 18)]
    for i in range(4):
        f = g2 if i == 0 else span(g2, TC[6 * i], -dr[i]); t.add(f if i == 3 else span(f, TC[6 * i + 6], dr[i + 1]), f'tail{i + 1}')
    def point(P): x, s = g2.uv(P); return np.minimum(L - .100 - s - .5 * np.abs(x), np.maximum(.0250 - np.abs(x), L - .17 - s))
    def band(P): x, s = g2.uv(P); return np.maximum(L - .128 - s - .5 * np.abs(x), np.abs(x) - .025)
    t.paint(WHITE, band).paint(LEMON, point)
    bk = m.shell('beak', INK, k=.006, tris=180, ao=0, bone='head'); bk.limb('head', (0, .2255, .112), (0, .2200, .166), .0165, .003); bk.cut(plane((0, .2175, 0), (0, 1, .02)), .001)
    jw = m.shell('jaw', INK, k=.006, tris=140, ao=0, bone='jaw'); jw.limb('jaw', (0, .2140, .106), (0, .2145, .144), .0145, .0025)
    f = m.shell('feet', INK, k=.006, tris=600, ao=0, bone='legL2'); f.limb2('legL1', (.038, .070, -.004), (.040, .050, -.008), .0080, .0072).limb2('legL2', (.040, .050, -.008), (.040, .014, -.003), .0072, .0066)
    for a, l in ((-28, .034), (0, .041), (28, .034), (180, .026)): r = math.radians(a); f.limb2('legL3', (.040, .010, -.002), (.040 + math.sin(r) * l, .0062, -.002 + math.cos(r) * l), .0076, .0056)
    thrifty(m); m.eyes(b, (.047, .246, .112), (.46, .05, 1), .0215, iris='#8A5A24', style='round', tall=1.2, iris_scale=.88, look=(-.02, -.02))
    m.save('creatures')
