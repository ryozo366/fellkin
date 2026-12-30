"""Ensemble cast kit: parametric body, face, clothes and props for villagers, fans, trainers and allies.
Units: body helpers take coordinates of a 1.5 m reference figure (m.S), head helpers are relative to the head pivot (m.H)."""
from fellkit import *
import contextlib, fellkit
SCULPT = 46                                   # arms are sculpted this far from vertical; they hang at `hang` degrees in game
def blend(a, b, t): A, B = [int(a[i:i + 2], 16) for i in (1, 3, 5)], [int(b[i:i + 2], 16) for i in (1, 3, 5)]; return '#%02X%02X%02X' % tuple(round(x + (y - x) * t) for x, y in zip(A, B))
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def bounded(f, like, pad=0):
    f.lo, f.hi = like.lo - pad, like.hi + pad; return f
def clip(f, *regions, k=.008):
    """f intersected with regions (each negative inside), keeping f's bounds."""
    def g(P):
        d = f(P)
        for r in regions: d = smax(d, r(P), k)
        return d
    return bounded(g, f)
def loft(prof, y0, y1, cap=.012, sm=.035):
    """Upright elliptical column. prof rows: (y, rx, rz[, cz]). Flat ends at y0 and y1."""
    A = np.array([tuple(p) + (0,) * (4 - len(p)) for p in prof], float); Y = np.linspace(A[0, 0] - .1, A[-1, 0] + .1, 400); dy = Y[1] - Y[0]; w = np.hanning(max(3, int(sm / dy)) + 2); w /= w.sum(); n = len(w)
    def ch(c): v = np.interp(Y, A[:, 0], A[:, c]); return np.convolve(np.pad(v, n, mode='edge'), w, 'same')[n:-n]
    RX, RZ, CZ = ch(1), ch(2), ch(3); SL = np.sqrt(1 + np.gradient((RX + RZ) / 2, dy) ** 2 * .8)
    def f(P):
        y = P[:, 1]; rx, rz, cz = np.interp(y, Y, RX), np.interp(y, Y, RZ), np.interp(y, Y, CZ); x, z = P[:, 0], P[:, 2] - cz
        k0 = np.hypot(x / rx, z / rz); k1 = np.hypot(x / rx ** 2, z / rz ** 2); d = np.where(k0 < .02, -np.minimum(rx, rz), k0 * (k0 - 1) / (k1 + 1e-9)) / np.interp(y, Y, SL)
        return smax(smax(d, y - y1, cap), y0 - y, cap)
    mx_, mz_, cz_ = A[:, 1].max(), A[:, 2].max(), np.abs(A[:, 3]).max(); f.lo, f.hi = V(-mx_, y0, -mz_ - cz_), V(mx_, y1, mz_ + cz_); return f

class EShell(Shell):
    wfn = None; bump = None
    def f(s, P): d = super().f(P); return d if s.bump is None else d - s.bump(P)
    def mesh(s):
        n0 = s.m.count(); s.m._wfn = s.wfn; super().mesh(); s.m._wfn = None
        if os.environ.get('ENS_STATS'): print(f'[fellkit]    {s.name}: {s.m.count() - n0} tris (asked {s.tris})')
class EModel(Model):
    _wfn = None
    def count(m): return sum(sum(len(f) for f in b['F']) for b in m.buf.values())
    def shell(m, name, color, **kw): s = EShell(m, name, color, **kw); m.shells.append(s); return s
    def emit(m, mat, P, N, F, colors, mul, bones, W):
        if m._wfn is not None: bones, W = m._wfn(np.asarray(P))
        super().emit(mat, P, N, F, colors, mul, bones, W)
    @contextlib.contextmanager
    def weights(m, fn): m._wfn = fn; yield; m._wfn = None
    # fields written in reference units
    armR = .066
    def armhole(m, x, y, out=0):
        """< 0 on the torso side of the sleeve seam: a tube round the arm axis plus a straight shoulder seam."""
        a = math.radians(SCULPT); s, c = math.sin(a), math.cos(a); d0 = .055 + out; px, py = np.abs(x) - m.sh - s * d0, y - m.sy + c * d0; t = np.maximum(px * s - py * c, 0); return np.maximum(m.armR * m.g ** .7 - np.hypot(px - t * s, py + t * c), np.abs(x) - (m.sh * .93 + out + .95 * np.maximum(0, .985 - y)))
    def torso(m, fn): return m.bf(lambda x, y, z: np.maximum(m.armhole(x, y), fn(x, y, z)))                         # region on the torso only, never the sleeves
    def bf(m, fn): k = m.kb; return field(lambda x, y, z: fn(x / k, y / k, z / k) * k)
    def hf(m, fn): k, (hx, hy, hz) = m.kh, m.hp; return field(lambda x, y, z: fn((x - hx) / k, (y - hy) / k, (z - hz) / k) * k)
    def body_w(m, P):
        """Weights for skirts, aprons, belts: chest/spine/hips by height (same falloff as the torso shell), legs below the seat."""
        k = m.kb; x, y = P[:, 0] / k, P[:, 1] / k; tau = .022 * max(.35, m.height) ** .8 / k
        D = np.c_[np.maximum(y - .80, 0), np.maximum(np.abs(y - .865) - .065, 0), np.maximum(.93 - y, 0)]; W = np.exp(-(D - D.min(1, keepdims=True)) / tau); W[y < .80, 2] = 0; W[y > .93, 0] = 0; W /= W.sum(1, keepdims=True)
        t = sstep(.75, .56, y); lr = sstep(-.075, .075, x); lo = sstep(.44, .30, y) * .62; h = W[:, 0]
        return ['hips', 'spine', 'chest', 'legL1', 'legR1', 'legL2', 'legR2'], np.c_[h * (1 - t), W[:, 1], W[:, 2], h * t * lr * (1 - lo), h * t * (1 - lr) * (1 - lo), h * t * lr * lo, h * t * (1 - lr) * lo]
def shell_w(s):
    """The weights the kit will give shell s, for straps, buttons and pockets that sit on it."""
    def w(P):
        names, W = [], []
        for g, b, _ in s.prims:
            d = np.maximum(g(P), 0)
            if b not in names: names.append(b); W.append(d)
            else: i = names.index(b); W[i] = np.minimum(W[i], d)
        D = np.array(W).T; W = np.exp(-(D - D.min(1, keepdims=True)) / (0.022 * max(0.35, s.m.height) ** 0.8)); adj = np.array([[s.m.near(a, b) for b in names] for a in names]); W = W * adj[D.argmin(1)]; W[W < .02] = 0; return names, W / (W.sum(1, keepdims=True) + 1e-12)
    return w

# ---------- body ----------
def person(id, h, skin='#F3C9A5', kh=1.06, girth=1.0, sh=.128, lx=.072, hang=8, sy=1.047, stoop=0, jaw=1.0, chin=1.0, nose=1.0, cheek=.42, ears=True, neck=.046, neckl=1.158, tris=1200, **rig):
    m = EModel(id, h, gait='human', radius=.30 * (h / 1.5) * max(1, girth) ** .5, **rig); m.kh = kh; m.kb = kb = (h - .325 * kh) / neckl; m.g, m.skin, m.sh, m.lx = girth, skin, sh, lx; m.hp = V(0, neckl * kb, stoop * kb); m.hang = hang; m.sy = sy
    S = m.S = lambda x, y, z=0: (x * kb, y * kb, z * kb); H = m.H = lambda x, y, z=0: (x * kh, neckl * kb + y * kh, z * kh + stoop * kb); a = math.radians(SCULPT)
    A = m.A = lambda d, z=0, out=0: S(sh + math.sin(a) * d + math.cos(a) * out, sy - math.cos(a) * d + math.sin(a) * out, z)
    m.arm_d = lambda x, y, z: (np.abs(x) - sh) * math.sin(a) - (y - sy) * math.cos(a)                        # distance down the arm (reference units)
    m.bone('hips', S(0, .74)).bone('spine', S(0, .84), 'hips').bone('chest', S(0, .95), 'spine').bone('neck', S(0, 1.115, -.005 + stoop * .6), 'chest').bone('head', S(0, neckl, stoop), 'neck').bone('jaw', H(0, .05, .06), 'head').bone('mouth', H(0, .056, .115), 'head')
    m.bone2('armL1', A(0), 'chest', posed=(0, 0, SCULPT - hang)).bone2('armL2', A(.195), 'armL1').bone2('handL', A(.375, .008), 'armL2')
    m.bone2('legL1', S(lx, .71), 'hips').bone2('legL2', S(lx + .004, .39, .005), 'legL1').bone2('footL', S(lx + .006, .075, -.005), 'legL2')
    f = m.shell('face', skin, k=.03 * kh, tris=tris, ao=.2, bone='head'); m.face = f; R = lambda *r: [v * kh for v in r]; m.R = R
    f.ball('head', H(0, .165, 0), R(.137, .142, .135)).ball('head', H(0, .098, .032), R(.106 * jaw, .083, .094), k=.06 * kh).ball('head', H(0, .044, .068), R(.046 * jaw, .032 * chin, .036), k=.055 * kh)
    if nose: f.ball('head', H(0, .100, .134), R(.0125 * nose, .0125 * nose, .017 * nose), k=.018 * kh)
    if ears: f.ball2('head', H(.137, .118, -.008), R(.016, .034, .025), rot=(0, 18, -8), k=.012 * kh)
    f.limb('neck', S(0, 1.06, -.01), H(0, .03, 0), neck * kh, neck * kh)
    if cheek:
        for s in (1, -1): disc(m, 'head', f, H(.086 * s, .076, .10), (.6 * s, 0, 1), .019 * kh, .0105 * kh, blend(skin, '#E8604F', cheek), .0012 * kh)
    return m
def hands(m, color=None, big=1.0, tris=520, to=.30):
    A, k = m.A, m.kb * m.g ** .5; g = m.shell('hands', color or m.skin, k=.014 * k, tris=tris, ao=.2, bone='handL'); b = big; r = (0, 0, SCULPT)
    g.limb2('armL2', A(to, .006), A(.378, .010), .027 * k, .025 * k).ball2('handL', A(.414, .010), [.024 * k * b, .040 * k * b, .035 * k * b], rot=r).ball2('handL', A(.448, .012, -.010), [.021 * k * b, .030 * k * b, .032 * k * b], rot=(0, 0, SCULPT - 18)).limb2('handL', A(.400, .036), A(.436, .054 * b, -.010), .0145 * k * b, .0125 * k * b); return g
def legs(m, color, r=(.074, .057, .048), to=.10, name='legs', seat=1.0, tris=900, res=None):
    S, k, x = m.S, m.kb * m.g, m.lx; g = m.shell(name, color, k=.03 * m.kb, tris=tris, ao=.28, bone='hips', res=res)
    if seat: g.ball('hips', S(0, .745, 0), [.124 * k * seat, .085 * m.kb, .096 * k * seat])
    g.limb2('legL1', S(x - .002, .70), S(x + .003, .40, .008), r[0] * k, r[1] * k); 
    if to < .39: g.limb2('legL2', S(x + .003, .40, .008), S(x + .006, to, -.004), r[1] * k, r[2] * k)
    g.cut(m.bf(lambda x, y, z: np.maximum(np.abs(x) - .0055, y - .635)), .004 * m.kb)                                # the legs never fuse below the seat
    return g
FEM = [(.60, .150, .116), (.70, .137, .106), (.77, .130, .101), (.87, .108, .086), (.96, .124, .096, .004), (1.02, .134, .092), (1.065, .118, .078), (1.095, .078, .062), (1.12, .05, .05)]
MASC = [(.60, .138, .108), (.70, .131, .102), (.78, .127, .099), (.88, .127, .095), (.97, .143, .101, .003), (1.025, .150, .095), (1.068, .130, .080), (1.098, .080, .062), (1.12, .05, .05)]
def fat(prof, b, w=0, at=.83, sp=.13):
    """Belly: pushes the front out by b, the sides by w around height `at`."""
    ys = np.linspace(prof[0][0], prof[-1][0], 24); A = np.array([tuple(p) + (0,) * (4 - len(p)) for p in prof]); out = []
    for y in ys: e = math.exp(-((y - at) / sp) ** 2); rx, rz, cz = (np.interp(y, A[:, 0], A[:, c]) for c in (1, 2, 3)); out.append((y, rx + w * e, rz + b * .62 * e, cz + b * .38 * e))
    return out
def grow(prof, d, dz=None): return [(p[0], p[1] + d, p[2] + (d if dz is None else dz)) + tuple(p[3:]) for p in prof]
def scaled(m, prof): return [(p[0] * m.kb, p[1] * m.kb * m.g, p[2] * m.kb * m.g) + tuple(c * m.kb for c in p[3:]) for p in prof]
def column(m, prof, y0, y1, cap=.010): return loft(scaled(m, prof), y0 * m.kb, y1 * m.kb, cap * m.kb)
def top(m, color, prof=MASC, y0=.70, y1=1.11, name='top', tris=2000, k=.035, ao=.28, res=None):
    """Torso garment: one smooth column split over hips, spine and chest so it bends."""
    g = m.shell(name, color, k=k * m.kb, tris=tris, ao=ao, bone='chest', res=res); P = scaled(m, prof); K = m.kb; g.prof = prof
    if y0 < .80: g.add(loft(P, y0 * K, .80 * K, .008 * K), 'hips', 1e-4)
    g.add(loft(P, max(y0, .795) * K, .935 * K, .0005), 'spine', 1e-4); g.add(loft(P, .93 * K, y1 * K, .010 * K), 'chest', 1e-4)
    return g
def sleeves(g, m, r=(.056, .047, .043), to=.335, puff=0, k=None):
    """r = shoulder, elbow, cuff radius. to < .19 gives short sleeves."""
    A, q = m.A, m.kb * m.g ** .7; k = None if k is None else k * m.kb
    if to <= .2: g.limb2('armL1', A(-.004), A(to), r[0] * q, r[2] * q, k); g.cut(m.bf(lambda x, y, z: np.where(np.abs(x) > m.sh, to - m.arm_d(x, y, z), 1)), .008 * m.kb); return g
    g.limb2('armL1', A(-.004), A(.19), (r[0] + puff) * q, (r[1] + puff) * q, k).limb2('armL2', A(.19), A(to, .006), (r[1] + puff) * q, (r[2] + puff * .7) * q, .02 * m.kb); return g
def arm_band(m, d0, d1): return m.bf(lambda x, y, z: np.maximum(np.maximum(d0 - m.arm_d(x, y, z), m.arm_d(x, y, z) - d1), -m.armhole(x, y)))
def shoes(m, color, sole='#3A2E2A', top=.15, fat=0.0, foot=1.0, toe=None, tris=720, soleh=.022, tongue=None, r=.050):
    """Boots/shoes/wellies with a crisp separate sole."""
    S, k, x = m.S, m.kb * (.55 + .45 * m.g), m.lx + .006; g = m.shell('shoes', color, k=.028 * k, tris=tris, ao=.22, bone='footL'); w = 1 + fat
    if top > .1: g.limb2('legL2', S(x, top, -.004), S(x, .085, -.005), r * k * w, (r - .003) * k * w)
    g.limb2('footL', S(x, .058, -.012), S(x + .004, .050, .040 * foot), .046 * k * w, .047 * k * w).ball2('footL', S(x + .007, .044, .076 * foot), [.049 * k * w, .037 * k, .046 * k * foot]); g.cut(plane(S(0, soleh * .7, 0), (0, 1, 0)), .004)
    if top > .1: g.cut(inv(plane(S(0, top, 0), (0, 1, 0))), .008)
    g.cut(m.bf(lambda x, y, z: np.abs(x) - .0045), .003 * k)
    if toe: g.paint2(toe, m.bf(lambda x_, y, z: .070 * foot - z + (y - .04) * .5))
    n = 18; T = np.linspace(0, 2 * math.pi, n, endpoint=False); VV = []
    for y, e in ((0, 0), (soleh, .003)): VV += [V(*S(x + .004, y, .030 * foot)) + V(math.copysign(abs(math.sin(t)) ** .8, math.sin(t)) * (.053 + .004 * math.cos(t)) * k * w + e, 0, math.copysign(abs(math.cos(t)) ** .85, math.cos(t)) * (.100 * foot) * k + (e if math.cos(t) > 0 else -e)) for t in T]
    FF = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))]
    m.part('footL', VV, FF, sole); m.part('footR', [mx(v) for v in VV], FF, sole); return g
def belt(m, prof, y0, y1, color, d=.006, t=.006, buckle=None, seg=26, wfn=None, power=1):
    """Crisp band round a profile: belts, hems, hat-band style trims."""
    P = scaled(m, prof); A = np.array([tuple(p) + (0,) * (4 - len(p)) for p in P]); K = m.kb; T = np.linspace(0, 2 * math.pi, seg, endpoint=False); VV = []
    for y, o in ((y0, -t), (y0 + (y1 - y0) * .15, t), (y1 - (y1 - y0) * .15, t), (y1, -t)): rx, rz, cz = (np.interp(y * K, A[:, 0], A[:, c]) for c in (1, 2, 3)); VV += [V(math.sin(a) * (rx + (d + o) * K), y * K, cz + math.cos(a) * (rz + (d + o) * K)) for a in T]
    with m.weights(wfn or m.body_w):
        m.part('hips', VV, [(r * seg + i, r * seg + (i + 1) % seg, (r + 1) * seg + (i + 1) % seg, (r + 1) * seg + i) for r in range(3) for i in range(seg)], color, 'skin', 50)
        if buckle: y = (y0 + y1) / 2; rz, cz = np.interp(y * K, A[:, 0], A[:, 2]), np.interp(y * K, A[:, 0], A[:, 3]); m.cube('hips', (0, y * K, cz + rz + (d + t) * K), (.020 * K, (y1 - y0) * .62 * K, .005 * K), buckle, bevel=.003 * K)
def skirt(m, color, prof, y0, y1=.86, name='skirt', tris=900, res=None):
    g = m.shell(name, color, k=.02, tris=tris, ao=.28, bone='hips', res=res); g.add(column(m, prof, y0, y1), 'hips'); g.wfn = m.body_w; return g

# ---------- stickers and thin parts ----------
def sticker(m, bone, shell, c, n, Q, F, color, lift, mat='eye', mul=None, up=(0, 1, 0), soft=.7):
    """Flat polygon patch (u = viewer's right, v = up) projected onto a shell along -n."""
    n = norm(V(*n)); U = norm(np.cross(V(*up), n)); W = np.cross(n, U); Q = np.array(Q, float); P = V(*c) + Q[:, :1] * U + Q[:, 1:] * W + n * (.12 * m.height)
    for _ in range(40): P = P - n * np.clip(shell.f(P), 0, None)[:, None] * .9
    N = shell.grad(P); P = P + n * lift * .7 + N * lift * .5; F = np.array(F); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if (fn @ n).mean() < 0: F = F[:, ::-1]
    m.emit(mat, P, norm(N * (1 - soft) + n * soft), F, [color] * len(P) if isinstance(color, str) else color, np.ones(len(P)) if mul is None else np.array([mul(q) for q in Q]), [bone], np.ones((len(P), 1)))
def fan(O, rings=2):
    O = np.array(O, float); c = O.mean(0); K = len(O); Q = [c]; F = [(0, 1 + j, 1 + (j + 1) % K) for j in range(K)]
    for r in range(1, rings + 1): Q += list(c + (O - c) * r / rings)
    for r in range(rings - 1): a, b = 1 + r * K, 1 + (r + 1) * K; F += [t for j in range(K) for t in ((a + j, b + j, b + (j + 1) % K), (a + j, b + (j + 1) % K, a + (j + 1) % K))]
    return Q, F
def poly(m, bone, shell, c, n, O, color, lift, rings=2, **k): Q, F = fan(O, rings); sticker(m, bone, shell, c, n, Q, F, color, lift, **k)
def disc(m, bone, shell, c, n, ru, rv, color, lift, K=14, rings=2, **k): poly(m, bone, shell, c, n, [(math.cos(t) * ru, math.sin(t) * rv) for t in np.linspace(0, 2 * math.pi, K, endpoint=False)], color, lift, rings, **k)
def band(m, bone, shell, c, n, top_, bot, color, lift, **k):
    """Strip between two polylines with the same number of points: lash lines, smiles, brows."""
    K = len(top_); sticker(m, bone, shell, c, n, list(top_) + list(bot), [t for i in range(K - 1) for t in ((i, i + 1, K + i + 1), (i, K + i + 1, K + i))], color, lift, **k)
def eyes(m, size=.0275, tall=1.34, iris='#5B7A3A', lid=.80, slope=-.10, lash=1.0, flick=0.0, x=.056, y=.122, line='#2A1B26', white='#FFFDF8', iw=.76, turn=.30, crease=False, shell=None):
    """Almond-round eyes: soft skin-toned rim, heavy upper lash line, tall iris that touches the lid. lid = height of the lid (1 = wide open), slope<0 = kind outer droop."""
    f = shell or m.face; k = m.kh; w = size * k; h = w * tall; e = .0011 * k; T = np.linspace(0, 2 * math.pi, 22, endpoint=False)
    for s, sx in (('L', 1), ('R', -1)):
        c = m.H(x * sx, y, .128); n = (turn * sx, 0, 1); eb, lb = 'eye' + s, 'lid' + s; m.bone(eb, c, 'head'); m.bone(lb, c, 'head'); L = lambda u: lid * h + slope * sx * u
        def shp(rx, ry, du=0, dv=0, inside=False):
            P = np.c_[np.cos(T) * rx + du, np.sin(T) * ry + dv]
            if inside: q = np.hypot(P[:, 0] / (w * .985), P[:, 1] / (h * .985)); P /= np.maximum(q, 1)[:, None]
            P[:, 1] = np.minimum(P[:, 1], L(P[:, 0])); return P
        def rim(P, a): return P * a
        ix, iy = -.05 * w * sx, -.02 * h
        poly(m, eb, f, c, n, shp(w * 1.09, h * 1.06), blend(m.skin, line, .62), e); poly(m, eb, f, c, n, shp(w, h), white, e * 2.2, mul=lambda q: .80 + .20 * sstep(L(0) * 1.0, L(0) * .35, q[1]))
        poly(m, eb, f, c, n, shp(w * iw, h * .90, ix, iy, True), iris, e * 3.4, mul=lambda q: .50 + .62 * sstep(.75 * h, -.75 * h, q[1])); poly(m, eb, f, c, n, shp(w * iw * .52, h * .52, ix, iy + .06 * h, True), '#17111F', e * 4.6, 1)
        poly(m, eb, f, c, n, np.c_[np.cos(T[::2]) * w * .25 + ix - .27 * w, np.sin(T[::2]) * h * .20 + min(.36, lid * .5) * h], '#FFFFFF', e * 5.8, 1); poly(m, eb, f, c, n, np.c_[np.cos(T[::3]) * w * .12 + ix + .28 * w, np.sin(T[::3]) * h * .10 - .42 * h], '#FFFFFF', e * 5.8, 1)
        # upper lash line: thick over the iris, tapering to the inner corner, optional outer flick
        t = np.linspace(math.radians(158), math.radians(4 if flick else 14), 13); u = np.cos(t) * w; v = np.minimum(np.sin(t) * h, L(u * sx)); q = np.linspace(0, 1, 13); th = w * .20 * lash * (.35 + .85 * np.sin(np.pi * np.clip(q * .86 + .10, 0, 1)) ** .8)
        o = np.c_[u * 1.05 * sx, v + th + .02 * h]; i = np.c_[u * .97 * sx, v - th * .25]
        if flick: o[-1] = (sx * w * (1.10 + .28 * flick), v[-1] + h * .30 * flick); o[-2] += (sx * w * .10 * flick, h * .02); i[-1] = (sx * w * 1.00, v[-1] - h * .02)
        band(m, eb, f, c, n, o, i, line, e * 7)
        if crease: q2 = np.linspace(-.8, .9, 7); a = np.c_[q2 * w * sx, L(q2 * w * sx) + h * .30 - q2 ** 2 * h * .16]; band(m, 'head', f, c, n, a + (0, w * .045), a - (0, w * .045), blend(m.skin, line, .35), e)
        q = np.linspace(-1, 1, 11); cv = -.20 * h - .26 * h * (1 - q * q); tk = w * .11 * (1.15 - q * q * .7); band(m, lb, f, c, n, np.c_[q * w * 1.08, cv + tk], np.c_[q * w * 1.08, cv - tk], line, e * 3)
def brows(m, color, w=.031, th=.0075, y=.196, x=.060, tilt=.10, arch=.008, shell=None):
    k = m.kh; q = np.linspace(-1, 1, 7)
    for s in (1, -1): cv = arch * (1 - q * q) - tilt * w * q; t_ = th * .5 * (1.05 - .55 * np.clip(q, 0, 1) ** 2 - .25 * np.clip(-q, 0, 1) ** 3); band(m, 'head', shell or m.face, m.H(x * s, y, .118), (.25 * s, .1, 1), np.c_[q * w * s, cv + t_] * k, np.c_[q * w * s, cv - t_] * k, color, .0035 * k)
def mouth(m, kind='smile', w=.026, y=.054, color=None, shell=None, z=.115, lift=.0016):
    k = m.kh; f = shell or m.face; c = m.H(0, y, z); n = (0, -.05, 1); q = np.linspace(-1, 1, 9); color = color or ('#8A3A3C' if hexlin(m.skin).mean() > .3 else '#5A1F2C')
    if kind == 'open':
        T = q; tp = np.c_[q * w, .004 + .0035 * q * q]; bt = np.c_[q * w * .96, .004 + .0035 * q * q - (.0225 * w / .03) * (1 - np.abs(q) ** 2.4)]; band(m, 'mouth', f, c, n, tp * k, bt * k, '#7B2A38', lift * k, soft=.9)
        band(m, 'mouth', f, c, n, np.c_[q * w * .90, .0036 + .0035 * q * q * .8] * k, np.c_[q * w * .84, .0036 + .0035 * q * q - .0062 * (1 - np.abs(q) ** 3)] * k, '#FFFFFF', lift * 1.9 * k, soft=.9); disc(m, 'mouth', f, m.H(0, y - .0115 * w / .03, z), n, w * .42 * k, .0052 * w / .03 * k, '#E57F83', lift * 1.8 * k, K=10, rings=1)
    else:
        side = .35 if kind == 'smirk' else 0; cv = .0068 * q * q + side * .010 * q; tk = .0021 * (1.25 - q * q * .8); band(m, 'mouth', f, c, n, np.c_[q * w, cv + tk] * k, np.c_[q * w, cv - tk] * k, color, lift * k, soft=.9)
def freckles(m, color):
    for s in (1, -1):
        for a, b in ((.066, .086), (.082, .092), (.096, .084)): disc(m, 'head', m.face, m.H(a * s, b, .11), (.5 * s, 0, 1), .0032 * m.kh, .0030 * m.kh, color, .0022 * m.kh, K=6, rings=1)
def ring(m, bone, c, n, R0, r0, color, seg=18, ts=5, up=(0, 1, 0), squash=1.0, mat='skin', arc=None):
    """Polygon torus facing n: spectacles, handles, buckles. arc=(a0,a1) degrees for an open hoop."""
    n = norm(V(*n)); U = norm(np.cross(V(*up), n)); W = np.cross(n, U); a = np.radians(np.linspace(*(arc or (0, 360)), seg, endpoint=bool(arc))); VV = []
    for t in a: d = U * math.cos(t) + W * math.sin(t) * squash; VV += [V(*c) + d * (R0 + r0 * math.cos(q)) + n * r0 * math.sin(q) for q in np.linspace(0, 2 * math.pi, ts, endpoint=False)]
    N_ = seg - 1 if arc else seg; return m.part(bone, VV, [(i * ts + j, ((i + 1) % seg) * ts + j, ((i + 1) % seg) * ts + (j + 1) % ts, i * ts + (j + 1) % ts) for i in range(N_) for j in range(ts)], color, mat, 80)
def strap(m, shell, pts, w, t, color, n=22, wfn='shell', bone='chest', sink=.4, edge=None, march=None, off=0.0):
    """Flat webbing that hugs a shell: pts are rough world points, projected onto the surface."""
    C = catmull(pts, n)
    if march is None: C = shell.project(C, 14)
    else:                                                       # slide straight along one direction, so stripes keep their spacing
        for _ in range(40): C = C + V(*march) * np.clip(shell.f(C), -.05, .05)[:, None] * .85
    N = shell.grad(C); D = norm(np.gradient(C, axis=0)); X = norm(np.cross(D, N)); N = norm(np.cross(X, D)); C = C + N * off; VV = []
    for c, x, nn in zip(C, X, N): VV += [c - x * w - nn * t * sink, c - x * w * .92 + nn * t, c + x * w * .92 + nn * t, c + x * w - nn * t * sink]
    FF = [(i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + (j + 1) % 4, i * 4 + (j + 1) % 4) for i in range(n - 1) for j in range(3)] + [(0, 1, 2, 3), (n * 4 - 4, n * 4 - 3, n * 4 - 2, n * 4 - 1)]
    if callable(color): color = [color(i) for i in range(n - 1) for j in range(3)] + [color(0), color(n - 2)]
    if edge: color = [edge if j != 1 else (color if isinstance(color, str) else color[i * 3 + j]) for i in range(n - 1) for j in range(3)] + [edge, edge]
    if wfn is None: return m.part(bone, VV, FF, color, 'skin', 50)
    with m.weights(shell_w(shell) if wfn == 'shell' else wfn): m.part(bone, VV, FF, color, 'skin', 50)
def button(m, shell, c, n, r, color, t=.004, bone='chest', K=10):
    P = shell.project(np.array([c], float), 14)[0]; nn = norm(V(*n)); U = norm(np.cross(V(0, 1, 0), nn)); W = np.cross(nn, U); T = np.linspace(0, 2 * math.pi, K, endpoint=False); a = [P + (U * math.cos(q) + W * math.sin(q)) * r - nn * t for q in T]; b = [P + (U * math.cos(q) + W * math.sin(q)) * r * .86 + nn * t for q in T]
    with m.weights(shell_w(shell)): m.part(bone, a + b, [(i, (i + 1) % K, K + (i + 1) % K, K + i) for i in range(K)] + [tuple(range(K, 2 * K))], color, 'skin', 40)
def pocket(m, shell, c, half, color, t=.007, n=(0, 0, 1), rot=0, bone='chest', flap=None, wfn=None):
    """Patch pocket / badge: a rounded rectangle projected onto the shell with real thickness."""
    n_ = norm(V(*n)); U = norm(np.cross(V(0, 1, 0), n_)); W = np.cross(n_, U); a, b = half; K = []
    for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)): rr = min(a, b) * .3; K += [(cx * (a - rr) + rr * math.cos(math.radians(a0 + d)), cy * (b - rr) + rr * math.sin(math.radians(a0 + d))) for d in (0, 45, 90)]
    grid = np.array(K); inner = grid * .5; P = []
    for Q in (grid, inner, np.zeros((1, 2))): P += [V(*c) + U * q[0] + W * q[1] + n_ * .10 for q in Q]
    P = np.array(P)
    for _ in range(40): P = P - n_ * np.clip(shell.f(P), 0, None)[:, None] * .9
    L = len(grid); low = P[:L] - n_ * .004; VV = np.vstack([low, P + n_ * t]); FF = [(i, (i + 1) % L, L + (i + 1) % L, L + i) for i in range(L)] + [(L + i, L + (i + 1) % L, 2 * L + (i + 1) % L, 2 * L + i) for i in range(L)] + [(2 * L + i, 2 * L + (i + 1) % L, 3 * L) for i in range(L)]
    with m.weights(wfn or shell_w(shell)): m.part(bone, VV, FF, color, 'skin', 45)
def specs(m, color='#3A3038', R0=.036, x=.056, y=.120, z=.158, r0=.0034, squash=1.0, bridge=True):
    k = m.kh
    for s in (1, -1): ring(m, 'head', m.H(x * s, y, z), (.26 * s, 0, 1), R0 * k, r0 * k, color, seg=16, ts=4, squash=squash); m.leaf('head', m.H((x + R0) * s, y + .004, z - .014), m.H(.142 * s, y + .010, -.01), .008 * k, color, thick=.0022 * k, up=(0, 0, 1), n=3)
    if bridge: m.leaf('head', m.H(-(x - R0) - .002, y + .006, z + .010), m.H(x - R0 + .002, y + .006, z + .010), .010 * k, color, thick=.003 * k, n=4, up=(0, 0, 1))
def hair(m, color, vol=(.020, .016, .018), opening=.104, line=None, side=.030, nape=.02, k=.02, tris=1500, name='hair', skull=True, res=None):
    """Cap of hair over the skull with a clean face opening. line(x) = hairline height above the head pivot; side = z where the opening starts."""
    g = m.shell(name, color, k=k * m.kh, tris=tris, ao=.3, bone='head', res=res); H, R = m.H, m.R; ln = line or (lambda x: .232 - 2.2 * x * x)
    if skull: g.ball('head', H(0, .172, -.010), R(.137 + vol[0], .142 + vol[1], .135 + vol[2]))
    if opening: g.cut(m.hf(lambda x, y, z: np.maximum(np.maximum(np.abs(x) - opening, y - ln(x)), side - z)), .012 * m.kh)
    if nape is not None: g.cut(m.hf(lambda x, y, z: (y - nape) + z * .0), .014 * m.kh)
    return g
def stripes(m, axis, period, duty=.5, phase=0, frame='body'):
    """Region: repeating bands along axis(x,y,z) in reference units."""
    fr = m.bf if frame == 'body' else m.hf
    return fr(lambda x, y, z: (np.abs(((axis(x, y, z) + phase) / period) % 1 - .5) - duty / 2) * period)

def quilt(m, period, amp, phase=0):
    """Puffer-jacket rolls: horizontal on the body, round the arm on the sleeves. Assign to shell.bump."""
    k = m.kb
    def b(P): x, y, z = P[:, 0] / k, P[:, 1] / k, P[:, 2] / k; arm = np.clip(m.armhole(x, y) / .02 + .5, 0, 1); q = lambda t: 1 - np.abs(np.cos(np.pi * (t + phase) / period)) ** 3.5; return amp * k * (q(y) * (1 - arm) + q(m.arm_d(x, y, z)) * arm)
    return b
def pipe(m, bone, pts, r, color, n=10, ts=6, wfn=None, smooth=True):
    """Round polygon tube along a curve; r a number or list spread along it."""
    C = catmull(pts, n) if smooth else np.array(pts, float); n = len(C); rr = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r) if not np.isscalar(r) else [r] * n; D = norm(np.gradient(C, axis=0)); VV = []; u = norm(np.cross(D[0], V(.31, .2, .93)))
    for c, d, q in zip(C, D, rr): u = norm(u - d * (u @ d)); w = np.cross(d, u); VV += [c + (u * math.cos(t) + w * math.sin(t)) * q for t in np.linspace(0, 2 * math.pi, ts, endpoint=False)]
    FF = [(i * ts + j, (i + 1) * ts + j, (i + 1) * ts + (j + 1) % ts, i * ts + (j + 1) % ts) for i in range(n - 1) for j in range(ts)] + [tuple(range(ts)), tuple(range((n - 1) * ts, n * ts))]
    if wfn:
        with m.weights(wfn): return m.part(bone, VV, FF, color, 'skin', 60)
    return m.part(bone, VV, FF, color, 'skin', 60)
def held(m, side):
    """Frame for props in a hand: returns f(x, y, z) in metres from the fist, axes as they look when the arm HANGS at rest."""
    sg = 1 if side == 'L' else -1; R = rotm(0, 0, sg * (SCULPT - m.hang)); c = V(*m.A(.428, .012)) * V(sg, 1, 1); f = lambda x, y, z=0: tuple(c + R @ V(x, y, z)); f.rot = (0, 0, sg * (SCULPT - m.hang)); return f
def collar(m, shell, color, r=(.049, .057, .086), y=(1.098, 1.136, 1.078), gap=15, point=.034, cz=-.004, t=.0055, seg=18, back=0):
    """Folded shirt collar with two points at the front; back > 0 deepens it behind (sailor/lapel shapes)."""
    k = m.kb; q = m.g ** .5; VV = []; ang = np.linspace(gap, 360 - gap, seg); O = V(0, 0, cz + m.hp[2] / k * .5)
    def lift(p, h):
        for _ in range(14): f = shell.f(p[None])[0]; p = p + shell.grad(p[None])[0] * max(0, h - f)
        return p
    for a in ang:
        e = min(a - gap, 360 - gap - a); dr = point * math.exp(-(e / 24) ** 2) + back * math.exp(-((a - 180) / 60) ** 2); a = math.radians(a); d = V(math.sin(a), 0, math.cos(a) * .94); P = lambda rr, yy: (O + d * rr * q + V(0, yy, 0)) * k
        out = P(r[2] + dr * .30, y[2] - dr); cr = P(r[1], y[1]); m1, m2, o = lift(cr * .68 + out * .32, t * k * 1.8), lift(cr * .32 + out * .68, t * k * 1.9), lift(out, t * k * 1.5); VV += [P(r[0], y[0]), P(r[0] + .002, y[1] - .006), cr, m1, m2, o, o - shell.grad(o[None])[0] * t * k * 2.2]
    K = 7; FF = [(i * K + j, (i + 1) * K + j, (i + 1) * K + (j + 1) % K, i * K + (j + 1) % K) for i in range(seg - 1) for j in range(K)] + [tuple(range(K)), tuple(range((seg - 1) * K, seg * K))]; return m.part('chest', VV, FF, color, 'skin', 48)
def bow(m, shell, c, w, color, bone='chest'):
    """Bow tie."""
    P = shell.project(np.array([c], float), 14)[0] + V(0, 0, w * .16)
    for s in (1, -1): m.leaf(bone, P + V(.001 * s, 0, 0), P + V(w * s, w * .04, -w * .12), w * .95, color, thick=w * .16, up=(0, 0, 1), shape=.68, n=6)
    m.cube(bone, P + V(0, 0, w * .06), (w * .17, w * .20, w * .16), color, bevel=w * .05)
def loop(m, bone, c, R, sec, rot, color, seg=24, ts=8):
    """Closed soft tube round an ellipse R=(rx, rz) with section sec=(radial, vertical); color may be a function of the segment."""
    M = rotm(*rot); VV = []
    for a in np.linspace(0, 2 * math.pi, seg, endpoint=False): d = V(math.sin(a), 0, math.cos(a)); VV += [V(*c) + M @ (d * V(R[0], 0, R[1]) + d * math.cos(q) * sec[0] + V(0, math.sin(q) * sec[1], 0)) for q in np.linspace(0, 2 * math.pi, ts, endpoint=False)]
    return m.part(bone, VV, [(i * ts + j, ((i + 1) % seg) * ts + j, ((i + 1) % seg) * ts + (j + 1) % ts, i * ts + (j + 1) % ts) for i in range(seg) for j in range(ts)], [color(i) if callable(color) else color for i in range(seg) for j in range(ts)], 'skin', 60)
def blob(m, bone, c, r, color, seg=12, rows=7, rot=None):
    """Cheap polygon ellipsoid."""
    r = [r] * 3 if np.isscalar(r) else r; return m.lathe(bone, c, [(max(1e-4, math.sin(t)) * r[0], -math.cos(t) * r[1]) for t in np.linspace(0, math.pi, rows)], color, seg=seg, rot=rot, smooth_angle=70, squash=(1, r[2] / r[0]))
def scarf(m, body, c1, c2, period=.034, front=(.052, .74), back=(-.045, .72), w=.038, y=1.096, fat=1.0, seg=26, off=0.0):
    """Chunky hooped football scarf: two thick loops, one end down the front, one flying behind on dyn bones. Stripes are built into the polygons."""
    k = m.kb; S = m.S; q = m.g ** .6 * m.kh / k / .9; alt = lambda i: c1 if i % 2 else c2; f = fat
    loop(m, 'chest', S(.004, y - .026, .010), (.090 * k * q, .083 * k * q), (.027 * k * f, .034 * k * f), (17, 0, 6), alt, seg); loop(m, 'chest', S(0, y + .006, -.004), (.074 * k * q, .069 * k * q), (.027 * k * f, .034 * k * f), (9, 0, -4), alt, seg)
    def end(xs, y1, zs, bones, wfn):
        n = max(4, int(round((y - .05 - y1) / period))) + 1; P = [S(xs * (1 + .12 * t), y - .045 + (y1 - y + .045) * t, zs) for t in np.linspace(0, 1, 6)]; strap(m, body, P, w * k, .011 * k, alt, n=n, wfn=wfn, sink=.2, bone=bones, march=(0, 0, -np.sign(zs)), off=off * k); C = catmull(P, 5)[-1]
        for _ in range(40): C = C + V(0, 0, -np.sign(zs)) * float(np.clip(body.f(C[None])[0], -.05, .05)) * .85
        with m.weights(wfn if callable(wfn) else shell_w(body)):
            for j in range(5): m.cube(bones, C + V((j - 2) * w * .40 * k, -.012 * k, .004 * k * np.sign(zs)), (.0055 * k, .016 * k, .004 * k), alt(0))
    end(front[0], front[1], .24 * q, 'chest', 'shell')
    if back:
        m.bone('dyn_s1', S(back[0], y - .03, -.10 * q), 'chest').bone('dyn_s2', S(back[0], (y + back[1]) / 2, -.11 * q), 'dyn_s1'); ym = (y + back[1]) / 2 * k
        def wf(P): t = sstep(ym + .05 * k, ym - .05 * k, P[:, 1]); b = sstep((y - .02) * k, (y - .07) * k, P[:, 1]); return ['chest', 'dyn_s1', 'dyn_s2'], np.c_[1 - b, b * (1 - t), b * t]
        end(back[0], back[1], -.14 * q, 'dyn_s1', wf)
def panel(m, prof, y0, y1, hw, cols, rows, color, d=.012, t=.0045, wfn=None, z=1, bone='hips'):
    """Cloth sheet lying on a body profile: aprons, bibs, tabards. hw = half width at (bottom, top) or a function of y; color(col, row) or hex, so stripes are razor crisp."""
    A = np.array([tuple(p) + (0,) * (4 - len(p)) for p in scaled(m, prof)]); k = m.kb; Y = np.linspace(y0, y1, rows + 1); W = hw if callable(hw) else (lambda y: hw[0] + (hw[1] - hw[0]) * (y - y0) / (y1 - y0)); VV = []
    for off in (d + t, d - t):
        for y in Y:
            rx, rz, cz = (np.interp(y * k, A[:, 0], A[:, c]) for c in (1, 2, 3)); rx += off * k; rz += off * k
            for j in range(cols + 1): x = W(y) * (2 * j / cols - 1) * k; u = min(abs(x) / rx, .995); VV.append(V(x, y * k, cz + z * rz * math.sqrt(1 - u * u)))
    n = cols + 1; L = (rows + 1) * n; FF = []; CC = []; cf = color if callable(color) else (lambda i, j: color)
    for r in range(rows):
        for j in range(cols): a = r * n + j; FF += [(a, a + 1, a + n + 1, a + n), (L + a, L + a + n, L + a + n + 1, L + a + 1)]; CC += [cf(j, r)] * 2
    for r in range(rows): a, b = r * n, r * n + cols; FF += [(a, a + n, L + a + n, L + a), (b, L + b, L + b + n, b + n)]; CC += [cf(0, r), cf(cols - 1, r)]
    for j in range(cols): a, b = j, rows * n + j; FF += [(a, L + a, L + a + 1, a + 1), (b, b + 1, L + b + 1, L + b)]; CC += [cf(j, 0), cf(j, rows - 1)]
    with m.weights(wfn or m.body_w): return m.part(bone, VV, FF, CC, 'skin', 45)
def long_w(s):
    """Kit weights for a garment, with everything below the seat following the thighs (long coats)."""
    base = shell_w(s)
    def w(P):
        names, W = base(P); names = list(names); i = names.index('hips'); x, y = P[:, 0] / s.m.kb, P[:, 1] / s.m.kb; t = sstep(.75, .54, y); lr = sstep(-.075, .075, x); h = W[:, i].copy(); W[:, i] = h * (1 - t); return names + ['legL1', 'legR1'], np.c_[W, h * t * lr, h * t * (1 - lr)]
    return w
def beard(m, color, tip=(.012, .070), size=(.060, .044, .054), full=.102, line=.067, side=.150, tache=.0145, tris=700, gap=(.026, .0115), jawbone=True):
    """Full beard with moustache and a clean mouth opening. The chin part rides the jaw bone, the sideburns stay on the head."""
    H, R, h = m.H, m.R, m.kh; q = m.shell('beard', color, k=.02 * h, tris=tris, bone='head', ao=.14); q.ball('head', H(0, .045, .048), R(full, .058, .087)).ball('jaw' if jawbone else 'head', H(0, *tip), R(*size)).limb2('head', H(.100, .062, .027), H(.130, side, .000), .026 * h, .014 * h)
    q.cut(m.hf(lambda x, y, z: np.maximum(np.maximum(line + 2.0 * x * x - y, np.abs(x) - .105), .040 - z)), .008)
    if tache: q.limb2('head', H(.007, .077, .131), H(.053, .064, .110), tache * h, tache * .5 * h, k=.005)
    if gap: q.cut(ball(H(0, .050, .151), R(gap[0], gap[1], .041)), .004)
    return q
def lumps(amp, freq, phase=0):
    """Soft curl texture for hair puffs, wool and bobbles: assign to shell.bump."""
    return lambda P: amp * (np.sin(P[:, 0] * freq + phase) * np.sin(P[:, 1] * freq * 1.07 + 1.3) * np.sin(P[:, 2] * freq * .94 + .6) + .45 * np.sin(P[:, 0] * freq * 1.7 + 2) * np.sin(P[:, 1] * freq * 1.6) * np.sin(P[:, 2] * freq * 1.8 + 1))
def hat(m, y, crown, brim=None, color='#EBD3A0', tilt=-10, band=None, seg=24, cz=-.010, oval=1.05, under=None, roll=0, top=None, bandh=1):
    """Polygon hat, tipped by `tilt` so the brim does not shade the face. crown: (radius, height) rows from the brim up; brim: (outer radius, dip, side curl)."""
    H = m.H; Rt = rotm(tilt, 0, roll); O = V(0, y, cz); at = lambda a, r, h: H(*(O + Rt @ V(math.sin(a) * r, h, math.cos(a) * r * oval))); T = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    VV = [at(a, r, h) for r, h in crown for a in T] + [at(0, 0, crown[-1][1])]; n = len(crown); FF = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)] + [((n - 1) * seg + j, (n - 1) * seg + (j + 1) % seg, n * seg) for j in range(seg)]
    CC = [(band if band and i < bandh else color) for i in range(n - 1) for j in range(seg)] + [top or color] * seg; m.part('head', VV, FF, CC, 'skin', 42)
    if brim:
        r1, dip, curl = brim; r0 = crown[0][0] - .004; t = .006; VV = []
        for r, dy, up in ((r0, 0, t), (r0 * .45 + r1 * .55, -dip * .36, t), (r1, -dip, t * .6), (r1, -dip, -t * .6), (r0 * .45 + r1 * .55, -dip * .36, -t), (r0, 0, -t)):
            for a in T: fr = (r - r0) / (r1 - r0); VV.append(at(a, r, dy + up + curl * abs(math.sin(a)) ** 3 * fr * fr))
        m.part('head', VV, [(i * seg + j, i * seg + (j + 1) % seg, ((i + 1) % 6) * seg + (j + 1) % seg, ((i + 1) % 6) * seg + j) for i in range(6) for j in range(seg)], [under if under and i in (3, 4) else color for i in range(6) for j in range(seg)], 'skin', 50)
    return at
def _cut_paint(s, P, F, cid, reg, only, ci):
    """Kit's cut_paint with the crossing points solved by bisection, so edges follow the painted curve exactly."""
    g = reg(P); g = np.where(np.abs(g) < 1e-5, 1e-5, g); ok = np.ones(len(F), bool) if only is None else only(P[F].mean(1)) < 0; neg = g[F] < 0; k = neg.sum(1); keep = (k == 0) | (k == 3) | ~ok
    out = [F[keep]]; oc = [np.where((k[keep] == 3) & ok[keep], ci, cid[keep])]; T = F[~keep].copy(); N_ = neg[~keep]; C = cid[~keep]
    if len(T):
        for _ in range(2): bad = ~((N_[:, 0] != N_[:, 1]) & (N_[:, 0] != N_[:, 2])); T[bad] = np.roll(T[bad], -1, 1); N_[bad] = np.roll(N_[bad], -1, 1)
        E = np.sort(np.vstack([T[:, [0, 1]], T[:, [0, 2]]]), 1); U, iv = np.unique(E, axis=0, return_inverse=True); iv = iv.reshape(-1); a, b = P[U[:, 0]], P[U[:, 1]]; lo, hi = np.zeros(len(U)), np.ones(len(U)); sa = g[U[:, 0]] < 0
        for _ in range(14): md = (lo + hi) / 2; sm = reg(a + (b - a) * md[:, None]) < 0; lo = np.where(sm == sa, md, lo); hi = np.where(sm == sa, hi, md)
        Q = a + (b - a) * np.clip((lo + hi) / 2, .02, .98)[:, None]; ab, ac = len(P) + iv[:len(T)], len(P) + iv[len(T):]; P = np.vstack([P, Q]); inn = np.where(N_[:, 0], ci, C); outc = np.where(N_[:, 0], C, ci)
        out += [np.c_[T[:, 0], ab, ac], np.c_[ab, T[:, 1], T[:, 2]], np.c_[ab, T[:, 2], ac]]; oc += [inn, outc, outc]
    return P, np.vstack(out).astype(int), np.concatenate(oc).astype(int)
fellkit.cut_paint = _cut_paint

def cape(m, x0, x1, y0, y1, z0, z1, cols, rows, color, bones=3, t=.004, curve=.10, bone='dyn_c'):
    """Cloth sheet hanging behind the shoulders on a dyn chain. (x0, y0, z0) = top half width, height, depth; (x1, y1, z1) = hem."""
    S, k = m.S, m.kb; par = 'chest'; ys = np.linspace(y0, y1, bones + 1)
    for i in range(bones): m.bone(f'{bone}{i + 1}', S(0, ys[i], z0 + (z1 - z0) * i / bones), par); par = f'{bone}{i + 1}'
    VV = []; n = cols + 1; L = (rows + 1) * n
    for off in (0, t):
        for r in range(rows + 1):
            q = r / rows; hw = x0 + (x1 - x0) * q ** .8
            for j in range(n): u = 2 * j / cols - 1; VV.append(V(*S(u * hw, y0 + (y1 - y0) * q - (1 - u * u) * .0, z0 + (z1 - z0) * q ** .75 + curve * u * u * (1 - .55 * q) + .012 * q * math.cos(u * 9))) + V(0, 0, -off * k))
    cf = color if callable(color) else (lambda i, j: color); FF = []; CC = []
    for r in range(rows):
        for j in range(cols): a = r * n + j; FF += [(a, a + n, a + n + 1, a + 1), (L + a, L + a + 1, L + a + n + 1, L + a + n)]; CC += [cf(j, r)] * 2
        a, b = r * n, r * n + cols; FF += [(a, L + a, L + a + n, a + n), (b, b + n, L + b + n, L + b)]; CC += [cf(0, r), cf(cols - 1, r)]
    for j in range(cols): a, b = j, rows * n + j; FF += [(a, a + 1, L + a + 1, L + a), (b, L + b, L + b + 1, b + 1)]; CC += [cf(j, 0), cf(j, rows - 1)]
    names = ['chest'] + [f'{bone}{i + 1}' for i in range(bones)]; span = (y0 - y1) / bones
    def w(P): y = P[:, 1] / k; e = np.clip((y0 - y) / span + .35, 0, bones); i = np.minimum(np.floor(e).astype(int), bones - 1); f = sstep(.15, .85, e - i); W = np.zeros((len(P), bones + 1)); W[np.arange(len(P)), i] = 1 - f; W[np.arange(len(P)), i + 1] = f; return names, W
    with m.weights(w): m.part('chest', VV, FF, CC, 'skin', 60)
