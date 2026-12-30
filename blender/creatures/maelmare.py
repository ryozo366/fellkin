"""Maelmare (boss): storm water-horse. A great breaker climbs its neck and curls over its brow; the tail is a second one. Lightning runs through both."""
from fellkit import *
TEAL, DEEP, SEA, FOAM, BOLT, HOOF, DARK = '#1B6078', '#113E58', '#27A0AC', '#F0FCF8', '#FFC21E', '#22304E', '#0B1E30'
m = Model('maelmare', 2.4, gait='quad', bounce=.8, stride=1.3, radius=.95, gilded={TEAL: '#7A2B4E', DEEP: '#551C40', SEA: '#D2603F', FOAM: '#FFE9B8', BOLT: '#58C8FF', HOOF: '#4A1C36', DARK: '#2A0E22', '#FFC83A': '#58C8FF'})
m.bone('hips', (0, .72, -.30)).bone('chest', (0, 1.25, .15), 'hips').bone('neck', (0, 1.48, .48), 'chest').bone('head', (0, 2.02, .80), 'neck').bone('jaw', (0, 1.90, .97), 'head').bone2('earL1', (.12, 2.20, .86), 'head').bone('crest', (0, 1.98, .50), 'neck')
m.bone2('legFL1', (.175, 1.10, .36), 'chest').bone2('legFL2', (.195, .66, .33), 'legFL1').bone2('legFL3', (.200, .24, .34), 'legFL2')
m.bone2('legBL1', (.175, 1.14, -.46), 'hips').bone2('legBL2', (.205, .74, -.36), 'legBL1').bone2('legBL3', (.210, .46, -.62), 'legBL2')
# ---------- helpers ----------
emit0, SKIN = m.emit, []
def emit(mat, P, N, F, colors, mul, bones, W):
    if SKIN: bones, W = SKIN[-1][0], SKIN[-1][1](P)
    emit0(mat, P, N, F, colors, mul, bones, W)
m.emit = emit
def skin(sh, bones, fn):
    """Give a whole shell its own smooth weights: fn(P) -> one column per bone."""
    go = sh.mesh
    def mesh(): SKIN.append((bones, fn)); go(); SKIN.pop()
    sh.mesh = mesh; sh.weights = (bones, fn); return sh
sstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def loop(pts, n=90):
    k = len(pts); return catmull(pts[-1:] + pts + pts[:2], (k + 2) * 12 + 1)[12:-12, :2] if n else None
def sdpoly(Q, A, B):
    """Signed distance from (a,b) samples to a closed outline."""
    d = np.full(len(A), 1e9); ins = np.zeros(len(A), bool)
    for (x0, y0), (x1, y1) in zip(Q, np.roll(Q, -1, axis=0)):
        ex, ey = x1 - x0, y1 - y0; wx, wy = A - x0, B - y0; t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12), 0, 1); d = np.minimum(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        c = (y0 > B) != (y1 > B)
        if ey: ins ^= c & (A < ex * wy / ey + x0)
    return np.sqrt(d) * np.where(ins, -1, 1)
def dcurve(pts, radii, n=26):
    """2-D brush stroke: distance to a smooth curve minus its running radius."""
    C = catmull([(*p, 0) for p in pts], n)[:, :2]; r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(radii)), radii)
    def f(A, B):
        d = np.full(len(A), 9.)
        for i in range(n - 1): e = C[i + 1] - C[i]; t = np.clip(((A - C[i, 0]) * e[0] + (B - C[i, 1]) * e[1]) / (e @ e + 1e-12), 0, 1); d = np.minimum(d, np.hypot(A - C[i, 0] - e[0] * t, B - C[i, 1] - e[1] * t) - (r[i] + (r[i + 1] - r[i]) * t))
        return d
    return f
class Slab:
    """A wave standing in a plane: O + a*U + b*V, a fat lens in the third direction. thick(a, b) = half thickness."""
    def __init__(s, O, U, V_, pts, thick, k, edge=.30, deep=.30): s.edge, s.deep = edge, deep; s.O, s.U, s.V, s.N, s.Q, s.thick, s.k = V(*O), norm(V(*U)), norm(V(*V_)), None, loop(pts), thick, k; s.N = np.cross(s.U, s.V)
    def ab(s, P): q = P - s.O; return q @ s.U, q @ s.V, q @ s.N
    def sdf(s, mir=False):
        def f(P):
            if mir: P = P * V(-1, 1, 1)
            a, b_, c = s.ab(P); d = sdpoly(s.Q, a, b_); return smax(d, np.abs(c) - s.thick(a, b_) * (s.edge + (1 - s.edge) * np.sin(np.clip(-d / s.deep, 0, 1) * np.pi / 2)), s.k)
        W_ = np.array([s.O + s.U * x + s.V * y for x, y in s.Q]); W_ = np.vstack([W_ - s.N * .25, W_ + s.N * .25]); W_ = W_ * V(-1, 1, 1) if mir else W_; f.lo, f.hi = W_.min(0), W_.max(0); return f
    def region(s, g, side=0):
        """Paint region from a 2-D brush; side=+1/-1 keeps to one half in x, 0 = both."""
        def f(P): q = np.c_[np.abs(P[:, 0]), P[:, 1:]] if side else P; a, b_, _ = s.ab(q); return g(a, b_)
        return f
def ribbon(P, N, w, bones, W, mat='glow', color=BOLT, seg=4):
    T = norm(np.gradient(P, axis=0)); S = norm(np.cross(N, T)); A = np.linspace(0, 2 * math.pi, seg, endpoint=False); n = len(P); Q = np.array([P[i] + S[i] * math.cos(a) * w[i] + N[i] * math.sin(a) * w[i] * .5 for i in range(n) for a in A]); NN = np.array([norm(S[i] * math.cos(a) + N[i] * 2 * math.sin(a)) for i in range(n) for a in A])
    F = np.array([t for i in range(n - 1) for j in range(seg) for k in [(j + 1) % seg] for t in ((i * seg + j, i * seg + k, (i + 1) * seg + k), (i * seg + j, (i + 1) * seg + k, (i + 1) * seg + j))]); fn = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]])
    if np.einsum('ij,ij->i', fn, NN[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    emit0(mat, Q, NN, F, [color] * len(Q), np.ones(len(Q)), bones, np.repeat(W, seg, axis=0))
def zig(pts, k=3): return [tuple(V(*p) + (V(*q) - V(*p)) * t) for p, q in zip(pts, pts[1:]) for t in np.linspace(0, 1, k, endpoint=False)] + [pts[-1]]
def cast(sh, P, D):
    for _ in range(70): P = P - D * np.clip(sh.f(P), 0, None)[:, None] * .8
    return P
def skinw(sh, P):
    if hasattr(sh, 'weights'): return sh.weights[0], sh.weights[1](P)
    D = {}
    for g, bn, _ in sh.prims: d = np.maximum(g(P), 0); D[bn] = np.minimum(D[bn], d) if bn in D else d
    n = list(D); A = np.array([D[x] for x in n]).T; W = np.exp(-(A - A.min(1, keepdims=True)) / .05); adj = np.array([[m.near(a, c) for c in n] for a in n]); W = W * adj[A.argmin(1)]; W[W < .02] = 0; return n, W / W.sum(1, keepdims=True)
def bolt(sh, P, D, r=.018, taper=(.35, 1, .12)):
    """Lightning laid on a surface: points P thrown along -D."""
    P = cast(sh, np.array(P, float), D := np.broadcast_to(norm(V(*D)), (len(P), 3))); N = sh.grad(P); w = r * np.interp(np.linspace(0, 1, len(P)), [0, .15, 1], taper); n, W = skinw(sh, P); ribbon(P + N * .003, N, w, n, W)
def bolt2(sh, zy, r=.018):
    for sx in (1, -1): bolt(sh, [(.75 * sx, y, z) for z, y in zig(zy)], (sx, 0, 0), r)

# ---------- horse ----------
b = m.shell('body', TEAL, k=.13, tris=3600, res=.0195, ao=.26)
b.ball('chest', (0, 1.22, .33), (.335, .36, .36)).ball('hips', (0, 1.19, -.08), (.300, .275, .42)).ball('hips', (0, 1.25, -.48), (.325, .310, .32))
b.tube('neck', [(0, 1.36, .44), (0, 1.72, .66), (0, 2.02, .79)], [.300, .210, .165], n=8)
b.ball('head', (0, 2.075, .93), (.200, .185, .215), k=.07).limb('head', (0, 2.01, 1.05), (0, 1.735, 1.350), .150, .104, k=.08).ball('head', (0, 1.715, 1.380), (.124, .100, .108), k=.05).ball2('head', (.092, 1.945, .955), (.100, .150, .145), k=.05).limb('jaw', (0, 1.86, 1.07), (0, 1.655, 1.285), .092, .068, k=.03)
b.limb2('head', (.095, 2.142, 1.150), (.200, 2.172, .985), .034, .030, k=.075)                                  # brow ridge
b.tube2('earL1', [(.125, 2.19, .87), (.225, 2.33, .83), (.285, 2.50, .74)], [.055, .058, .006], n=7, k=.03)
b.ball2('legFL1', (.195, 1.12, .34), (.150, .250, .195)).limb2('legFL1', (.205, .96, .34), (.215, .67, .33), .132, .092, k=.09).limb2('legFL2', (.215, .67, .33), (.218, .25, .335), .088, .066, k=.06).limb2('legFL3', (.218, .25, .335), (.220, .12, .37), .070, .092, k=.05)
b.ball2('legBL1', (.195, 1.14, -.47), (.160, .285, .250)).limb2('legBL1', (.205, .98, -.44), (.222, .75, -.37), .160, .110, k=.09).limb2('legBL2', (.222, .75, -.37), (.226, .47, -.60), .100, .070, k=.06).limb2('legBL3', (.226, .47, -.60), (.228, .12, -.51), .068, .092, k=.05)
b.cut(plane((0, .105, 0), (0, 1, 0)), .015)
for s in (1, -1): b.cut(ball((.070 * s, 1.738, 1.478), (.026, .036, .036), rot=(0, 25 * s, 20 * s)), .010).cut(ball((.262 * s, 2.345, .888), (.034, .105, .034), rot=(-8, 0, -24 * s)), .012)
# the sea climbs its legs and belly in pointed crests, and runs up the throat
def ang(x, z): return np.arctan2(np.abs(x) - .2, z - np.where(z > -.1, .34, -.50))
def cusp(p): p = p % 1; return np.where(p < .72, (p / .72) ** 2.0, ((1 - p) / .28) ** 1.3)
def bib(x, y, z):
    w = np.interp(y, [.80, 1.0, 1.25, 1.55, 1.80, 1.95], [.30, .27, .215, .135, .085, 0]) + .022 * np.sin(y * 21); return np.maximum.reduce([np.abs(x) - w, np.interp(y, [.9, 1.3, 1.8], [.42, .50, .84]) - z, z - .985])   # stops at the throat, clear of the face
b.paint(SEA, field(lambda x, y, z: y - (.60 + .20 * cusp(ang(x, z) / 6.283 * 3 + .30)))); b.paint2(SEA, ball((0, .90, -.05), (.24, .115, .52))).paint(SEA, field(bib))
b.paint(DEEP, field(lambda x, y, z: (.355 - (z - 1.0) * .80 + (y - 1.95) * .60) + .016 * np.cos(x * 36)), only=field(lambda x, y, z: 1.45 - y))   # dark muzzle
b.paint2(DEEP, ball((.268, 2.345, .890), (.044, .120, .050), rot=(-8, 0, -24)), only=field(lambda x, y, z: .845 - z - (y - 2.33) * .45))
# hooves, and foam boiling up round each one
hf = m.shell('hooves', HOOF, k=.01, tris=380, ao=.1, bone='legFL3')
for bn, x, z in (('legFL3', .221, .390), ('legBL3', .229, -.490)): hf.limb2(bn, (x, .115, z - .010), (x, .034, z + .014), .092, .122, k=.01)
hf.cut(plane((0, .004, 0), (0, 1, 0)), .012)
fm = m.shell('foam', FOAM, k=.030, tris=1100, res=.0135, ao=.35, bone='legFL3')
for bn, x, z in (('legFL3', .220, .350), ('legBL3', .228, -.525)):
    for i, (a, r, y) in enumerate(((0, .058, .200), (52, .066, .175), (104, .070, .205), (155, .068, .185), (-52, .066, .175), (-104, .070, .205), (-155, .068, .185))): fm.ball2(bn, (x + math.sin(math.radians(a)) * .088, y, z + math.cos(math.radians(a)) * .088), r)
    fm.tube2(bn, [(x, .215, z - .08), (x + .01, .165, z - .19), (x + .02, .205, z - .30), (x + .02, .300, z - .325)], [.075, .062, .040, .006], n=7).ball2(bn, (x, .270, z), (.080, .050, .085))

# ---------- the breaker on its neck: rises from the withers, curls over the brow ----------
MANE = [(-.02, 1.36), (-.22, 1.45), (-.40, 1.60), (-.47, 1.78), (-.42, 1.93), (-.40, 1.95), (-.53, 2.10), (-.56, 2.28), (-.47, 2.42), (-.39, 2.465), (-.38, 2.60), (-.22, 2.75), (.04, 2.83), (.36, 2.84), (.76, 2.76), (1.10, 2.58), (1.27, 2.33), (1.255, 2.235), (1.16, 2.33), (1.02, 2.44), (.86, 2.45), (.76, 2.34), (.72, 2.16), (.62, 1.92), (.44, 1.62), (.22, 1.40)]
mt = lambda a, c: np.interp(a, [-.45, -.1, .4, .8, 1.25], [.150, .225, .240, .200, .100])
M1 = Slab((0, 0, 0), (0, 0, 1), (0, 1, 0), MANE, mt, .10, edge=.26, deep=.40)
mn = m.shell('mane', SEA, k=.05, tris=1700, res=.0175, ao=.22, bone='crest'); mn.add(M1.sdf(), 'crest')
for z, y, x, r in ((1.235, 2.300, .0, .060), (1.16, 2.415, .085, .062), (1.16, 2.415, -.085, .062), (1.02, 2.500, .125, .060), (1.02, 2.500, -.125, .060), (1.10, 2.36, 0, .055)): mn.ball('crest', (x, y, z), r, k=.045)
for x, z, y in ((0, 1.225, 2.29), (.095, 1.13, 2.385), (-.095, 1.13, 2.385)): mn.tube('crest', [(x, y + .03, z), (x * 1.25, y - .075, z + .022), (x * 1.35, y - .135, z - .035)], [.046, .032, .004], n=5, k=.03)   # claws of spray
back = lambda a, b_: np.minimum(back1(a, b_), back2(a, b_)); back1 = dcurve([(.02, 1.28), (-.44, 1.56), (-.54, 1.80), (-.40, 1.97), (-.20, 2.02), (-.02, 1.96)], [.10, .11, .11, .055, .034, 0]); back2 = dcurve([(-.52, 1.98), (-.66, 2.24), (-.54, 2.46), (-.28, 2.50), (-.02, 2.42)], [.10, .15, .12, .045, 0]); back3 = dcurve([(-.44, 2.50), (-.40, 2.70), (-.18, 2.86), (.14, 2.92), (.60, 2.96)], [.08, .11, .11, .10, 0]); spray = dcurve([(1.30, 2.28), (1.15, 2.63), (.80, 2.835), (.45, 2.90), (.10, 2.89), (-.16, 2.83)], [.13, .135, .140, .125, .085, 0]); flow = dcurve([(.06, 2.05), (.04, 2.28), (.24, 2.48), (.54, 2.55), (.82, 2.52)], [0, .030, .040, .034, 0]); lip = dcurve([(.70, 2.18), (.80, 2.38), (.96, 2.47), (1.12, 2.40), (1.27, 2.27)], [.012, .046, .088, .125, .150])

mn.paint(TEAL, M1.region(back)).paint(TEAL, M1.region(back3)).paint(TEAL, M1.region(flow)).paint(FOAM, M1.region(lambda a, b_: lip(a, b_) + .012 * np.sin(a * 60)), M1.region(spray))
def mw(P): c = sstep(1.72, 2.28, P[:, 1] + .12 * P[:, 2]); q = (1 - c) * (1 - sstep(1.45, 1.80, P[:, 1] + .35 * P[:, 2])); return np.c_[q, 1 - c - q, c]
skin(mn, ['chest', 'neck', 'crest'], mw)
MV = [(.00, 1.66), (-.20, 1.80), (-.12, 1.96), (-.28, 2.12), (-.10, 2.26), (-.13, 2.42), (.12, 2.45), (.20, 2.60), (.46, 2.57), (.60, 2.67), (.84, 2.58)]
for sx in (1, -1): bolt(mn, [(.5 * sx, y, z) for z, y in zig(MV, 3)], (sx, 0, 0), .021)
# two flank breakers per side, falling away from the neck and curling up at the tip
def breaker(name, O, yaw, sc, par, tris):
    pts = [(-.05, -.16), (.10, .08), (.36, .22), (.66, .17), (.86, -.04), (.885, -.27), (.78, -.40), (.655, -.36), (.700, -.27), (.705, -.17), (.62, -.10), (.47, -.13), (.30, -.27), (.12, -.38)]
    y = math.radians(yaw); S = Slab(O, (math.sin(y), 0, -math.cos(y)), (0, 1, 0), [(a * sc, c * sc) for a, c in pts], lambda a, c: np.interp(a / sc, [0, .35, .7, .9], [.100, .125, .100, .060]) * sc, .07 * sc, .30, .20 * sc)
    bn = [f'dyn_{name}La', f'dyn_{name}Lb', f'dyn_{name}Ra', f'dyn_{name}Rb']
    for sx, k in ((1, 0), (-1, 2)): p0, p1 = V(*O), S.O + S.U * .42 * sc; m.bone(bn[k], p0 * V(sx, 1, 1), par); m.bone(bn[k + 1], p1 * V(sx, 1, 1), bn[k])
    sh = m.shell(name, SEA, k=.03, tris=tris, res=.0155, ao=.22, bone=bn[0]); sh.add(S.sdf(), bn[0]).add(S.sdf(True), bn[2])
    rim = dcurve([(-.04 * sc, -.06 * sc), (.12 * sc, .15 * sc), (.36 * sc, .27 * sc), (.68 * sc, .22 * sc), (.90 * sc, -.02 * sc)], [.02, .055 * sc, .070 * sc, .060 * sc, 0]); foam = dcurve([(.28 * sc, -.31 * sc), (.46 * sc, -.17 * sc), (.63 * sc, -.12 * sc), (.77 * sc, -.24 * sc), (.72 * sc, -.41 * sc)], [.008, .034 * sc, .050 * sc, .075 * sc, .090 * sc])
    sh.paint(TEAL, S.region(rim, 1)).paint(FOAM, S.region(foam, 1))
    def w(P): a, _, _ = S.ab(np.c_[np.abs(P[:, 0]), P[:, 1:]]); r = 1 - sstep(-.02 * sc, .16 * sc, a); t = sstep(.26 * sc, .60 * sc, a); L = (P[:, 0] > 0).astype(float); q = 1 - r - t * (1 - r); return np.c_[r, q * L, t * (1 - r) * L, q * (1 - L), t * (1 - r) * (1 - L)]
    skin(sh, [par] + bn, w); VZ = [(.10, -.14), (.24, .03), (.27, -.07), (.44, .10), (.50, -.01), (.66, .05), (.80, -.12)]
    for sx in (1, -1): D = S.N if S.N[0] > 0 else -S.N; bolt(sh, [(S.O + S.U * a * sc + S.V * c * sc + D * .3) * V(sx, 1, 1) for a, c in zig(VZ, 2)], D * V(sx, 1, 1), .017)
breaker('wa', (.10, 2.10, .66), 52, .74, 'neck', 760); breaker('wb', (.14, 1.72, .46), 46, .80, 'neck', 760)

# ---------- the tail: one tall comber with a hooked tip ----------
TAIL = [(-.58, 1.40), (-.86, 1.66), (-1.20, 1.76), (-1.56, 1.62), (-1.80, 1.28), (-1.84, .90), (-1.68, .60), (-1.42, .47), (-1.24, .52), (-1.18, .66), (-1.32, .66), (-1.44, .76), (-1.47, .94), (-1.38, 1.14), (-1.18, 1.24), (-.92, 1.18), (-.66, 1.08)]
T1 = Slab((0, 0, 0), (0, 0, 1), (0, 1, 0), TAIL, lambda a, c: np.interp(-a, [.5, .8, 1.2, 1.7, 1.9], [.110, .180, .240, .210, .15]) * np.interp(c, [.45, .9], [.6, 1]), .09, .30, .26); TT = [(0, 1.28, -.66), (0, 1.50, -1.02), (0, 1.36, -1.50), (0, .92, -1.66), (0, .56, -1.40)]
for i in range(1, 5): m.bone(f'tail{i}', TT[i - 1], f'tail{i-1}' if i > 1 else 'hips')
tl = m.shell('tail', SEA, k=.04, tris=1300, res=.018, ao=.22, bone='tail1'); tl.add(T1.sdf(), 'tail1')
for z, y, x, r in ((-1.27, .58, 0, .070), (-1.38, .56, .07, .068), (-1.38, .56, -.07, .068), (-1.52, .60, .09, .065), (-1.52, .60, -.09, .065)): tl.ball('tail1', (x, y, z), r, k=.045)
for x in (0, .09, -.09): tl.tube('tail1', [(x, .60, -1.26), (x * 1.25, .66, -1.14), (x * 1.3, .76, -1.125)], [.050, .034, .004], n=5, k=.03)
tl.paint(TEAL, T1.region(dcurve([(-.56, 1.46), (-.86, 1.73), (-1.22, 1.85), (-1.62, 1.70), (-1.90, 1.32), (-1.95, .88), (-1.80, .60)], [.05, .10, .12, .14, .15, .12, 0]))).paint(FOAM, T1.region(dcurve([(-.74, 1.08), (-1.00, 1.17), (-1.28, 1.17), (-1.44, 1.00), (-1.42, .80), (-1.38, .56), (-1.14, .66)], [.008, .035, .055, .066, .075, .150, .110])))
TC = catmull(TT, 60); ta = np.r_[0, np.cumsum(np.linalg.norm(np.diff(TC, axis=0), axis=1))]; tp = [ta[np.argmin(((TC - V(*p)) ** 2).sum(1))] for p in TT[1:4]]
def tw(P):
    s = ta[np.argmin(((P[:, None] * V(0, 1, 1) - TC[None]) ** 2).sum(2), axis=1)]; c = [np.ones(len(P))] + [sstep(q - .20, q + .20, s) for q in tp]; return np.c_[c[0] - c[1], c[1] * (1 - c[2]), c[1] * c[2] * (1 - c[3]), c[1] * c[2] * c[3]]
skin(tl, ['tail1', 'tail2', 'tail3', 'tail4'], tw)
for sx in (1, -1): bolt(tl, [(.5 * sx, y, z) for z, y in zig([(-.72, 1.34), (-.92, 1.52), (-1.00, 1.38), (-1.24, 1.58), (-1.32, 1.40), (-1.56, 1.42), (-1.50, 1.24), (-1.68, 1.14), (-1.58, .96), (-1.64, .80)], 4)], (sx, 0, 0), .021)

# ---------- face ----------
A = np.linspace(-1.9, 1.9, 27); P = np.array([(math.sin(a) * .9, 1.705 + .040 * abs(a) ** 1.3, 1.22 + math.cos(a) * .9) for a in A]); D = norm(P - np.c_[np.zeros(len(P)), P[:, 1], np.full(len(P), 1.22)]); P = cast(b, P, D); N = b.grad(P)
ribbon(P, N, .0105 * np.interp(np.abs(A), [0, 1.5, 1.9], [1, 1, .2]), ['head'], np.ones((len(P), 1)), 'eye', DARK)
def eye(c, n, w, h):
    """Storm-lamp eye: almond with a stern slanted lid, glowing from rim to core."""
    for s, sx in (('L', 1), ('R', -1)):
        cc, nn, eb, lb = (c[0] * sx, *c[1:]), (n[0] * sx, *n[1:]), 'eye' + s, 'lid' + s; m.bone(eb, cc, 'head').bone(lb, cc, 'head'); t = np.linspace(0, 2 * math.pi, 30, endpoint=False)
        def shp(k, dy=0): u, v = np.cos(t) * w * k, np.sin(t) * h * k; return np.c_[u, np.minimum(v, h * k * .55 + .52 * u * sx) + dy]
        m.decal(eb, b, cc, nn, shp(1.30), DARK, .004); m.decal(eb, b, cc, nn, shp(1.0, -.002), '#FFC83A', .009, mat='glow'); m.decal(eb, b, cc, nn, shp(.50, -.004), '#FFFFFF', .013, mat='glow')
        x = np.linspace(-1, 1, 12) * w * 1.15; v = -.10 * h - .30 * h * (x / w) ** 2 * -1; m.decal(lb, b, cc, nn, np.r_[np.c_[x, v + .011], np.c_[x[::-1], v[::-1] - .011]], DARK, .005, rings=1)
eye((.150, 2.065, 1.095), (.88, .10, 1), .078, .070)
FZ = [(.0, 2.200), (.040, 2.085), (-.026, 2.045), (.036, 1.945), (-.022, 1.905), (.012, 1.800)]; bolt(b, [(x, y, 1.95) for x, y in zig([(*p,) for p in FZ], 2)], (0, 0, 1), .027, (.4, 1, .15))
bolt2(b, [(.40, 1.50), (.30, 1.36), (.40, 1.30), (.28, 1.13), (.37, 1.08), (.32, .90)]); bolt2(b, [(.40, 1.30), (.52, 1.20), (.47, 1.13), (.56, 1.03)], .012)
bolt2(b, [(-.38, 1.47), (-.52, 1.34), (-.42, 1.27), (-.56, 1.10), (-.46, 1.04), (-.52, .86)]); bolt2(b, [(-.42, 1.27), (-.29, 1.20), (-.35, 1.13), (-.25, 1.05)], .012)
m.save('creatures')
