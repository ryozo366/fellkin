"""Chimneral: a long, high-stepping marten under a mantle of soot. A chimney pot sits between its ears, a stack of them climbs its spine, all venting flame, and two great flue-brush tails rise behind it like candelabra."""
from fellkit import *
RUSSET, CREAM, SOOT, SOOTL, LINING, EMBER, FLAME, CORE, CLAY, BAND, MOUTH, TONGUE, INK = '#A34E2D', '#FFEBC4', '#3A3247', '#5B4E72', '#C9432E', '#FF7A2E', '#FF5A1C', '#FFB03A', '#D97C50', '#F2B27E', '#8C3247', '#F08A8E', '#262031'
m = Model('chimneral', 1.8, gait='quad', bounce=.7, stride=1.05, energy=.8, radius=.78, tailWag=.6, gilded={RUSSET: '#F2C14E', CREAM: '#FFF7E3', SOOT: '#45286B', SOOTL: '#7650AE', LINING: '#2E8FB8', EMBER: '#6FE3FF', FLAME: '#3FB4FF', CORE: '#D6F6FF', CLAY: '#A9A3C9', BAND: '#E4DDF5'})
grow = lambda f, e: lambda P: f(P) - e
def stroke(bone, sh, c, n, pts, w, color, up=(0, 1, 0), lift=.004, seg=12, ends=.35):
    """Tapered ink line projected onto a shell; pts are (u, v) metres, +u = the viewer's right."""
    n = norm(V(*n)); U = norm(np.cross(V(*up), n)); W = np.cross(n, U); Q = catmull([(*p, 0) for p in pts], seg)[:, :2]; T = norm(np.gradient(Q, axis=0)); h = w * .5 * (ends + (1 - ends) * np.sin(np.linspace(0, np.pi, seg)))[:, None]
    O = np.c_[-T[:, 1], T[:, 0]] * h; Q = np.vstack([Q + O, Q - O]); P = V(*c) + Q[:, :1] * U + Q[:, 1:] * W + n * .25 * m.height
    for _ in range(60): P = P - n * np.clip(sh.f(P), 0, None)[:, None] * .85
    F = np.array([t for i in range(seg - 1) for t in ((i, i + seg, i + seg + 1), (i, i + seg + 1, i + 1))]); m.emit('eye', P + n * lift, np.tile(n, (2 * seg, 1)), F, [color] * (2 * seg), np.ones(2 * seg), [bone], np.ones((2 * seg, 1)))
def eyes(sh, c, n, size, iris, tall=1.22, at=1.3, droop=0., look=(-.02, -.02), e=.0013, shut=INK):
    """Bright eyes whose own shape is trimmed by the upper lid, so nothing floats off the head. at: lid height; droop > 0 sinks outwards (gentle), < 0 inwards (keen)."""
    h, IR, T, K = size * tall, size * .8, np.linspace(0, math.tau, 26, endpoint=False), np.linspace(0, math.tau, 12, endpoint=False)
    for s, sx in (('L', 1), ('R', -1)):
        cc, nn, eb = (c[0] * sx, *c[1:]), (n[0] * sx, *n[1:]), 'eye' + s; m.bone(eb, cc, 'head').bone('lid' + s, cc, 'head'); ix, iy = look[0] * size * 6 * sx, look[1] * size
        low = lambda u: at * h - droop * u * sx - .16 * u * u / size; el = lambda rx, ry, x=0, y=0, up=0: [(u, min(v, low(u) + up)) for u, v in zip(np.cos(T) * rx + x, np.sin(T) * ry + y)]; dot = lambda r, x, y: [(math.cos(t) * r + x, math.sin(t) * r * 1.15 + y) for t in K]
        D = lambda o, color, k, **kw: m.decal(eb, sh, cc, nn, o, color, e * k, **kw); D(el(size * 1.17, h * 1.13, 0, .085 * h, size * .08), INK, 1); D(el(size, h), '#FFFFFF', 2.2); D(el(IR, h * .85, ix, iy), iris, 3.4, mul=lambda q: .62 + .38 * np.clip((iy - q[1]) / (h * .7) + .5, 0, 1))
        D(el(IR * .52, h * .48, ix, iy), '#14111E', 4.6, rings=2); D(dot(IR * .36, ix - IR * .34, iy + h * .28), '#FFFFFF', 6, rings=1); D(dot(IR * .17, ix + IR * .36, iy - h * .3), '#FFFFFF', 6, rings=1)
        if at < 1.1: stroke(eb, sh, cc, nn, [(u, low(u)) for u in np.linspace(-1.12, 1.12, 9) * size], size * .22, INK, lift=e * 5, seg=10, ends=.5)
        x = np.linspace(-1, 1, 14); v = lambda x: -.22 * h - .42 * h * x * x; m.decal('lid' + s, sh, cc, nn, np.r_[np.c_[x * size * 1.12, v(x) + size * .13], np.c_[x[::-1] * size * 1.12, v(x[::-1]) - size * .13]], shut, e * 2, rings=1)
class Skin:
    """The body as it is before the mouth is cut out of it."""
    def __init__(s, sh): s.prims = list(sh.prims)
    def f(s, P):
        d = None
        for g, _, k in s.prims: v = g(P); d = v if d is None else smin(d, v, k)
        return d
def mouth(b, y, z, pts, w, under, tongue, color=CREAM, tris=230, chin=99.):
    """Carve a hinged lower jaw out of the muzzle, so a closed mouth is only a smile line. pts: that line for x > 0, relative to height y; z: just in front of the lips; under: depth of the chin; chin: its half-width, for faces too broad to swing whole."""
    e, whole, (X, Y) = .0022 * m.height, Skin(b), zip(*pts); q = np.array([[X[-1], y + Y[-1], z]])
    while whole.f(q)[0] > 0: q[0, 2] -= e * .5
    yc, zc = q[0, 1:]; lo, hi = V(-2.2 * X[-1], y - under, zc - under * 1.6), V(2.2 * X[-1], yc + under * .2, z + under * .2); top = lambda x: y + np.interp(np.abs(x), X[2:], Y[2:]) + w * .05 - 1.2 * np.maximum(0, np.abs(x) - X[-1])
    J = lambda P: smax(smax((P[:, 1] - top(P[:, 0])) * .8, (zc - e - 1.3 * (yc - P[:, 1]) - P[:, 2]) * .61, e), np.maximum(lo[1] - P[:, 1], (np.hypot(P[:, 0] / chin, np.minimum(P[:, 1] - yc, 0) / under) - 1) * min(chin, under)), e); f = lambda P: smax(whole.f(P) - e * 1.4, J(P), e); f.lo, f.hi = lo, hi
    def ao(*p):   # the same soft occlusion as the face around it, so the seam stays invisible
        P = np.c_[p]; N = norm(np.stack([whole.f(P + o) - whole.f(P - o) for o in np.eye(3) * 1e-4], 1)); d = .055 * m.height ** .7; return 1 - b.ao * np.clip(sum(np.clip((d * k - whole.f(P + N * d * k)) / (d * k), 0, 1) for k in (1, 2.2)) * .675, 0, 1)
    j = m.shell('jaw', color, k=0, tris=tris, res=(hi - lo).max() / 40, ao=0, bone='jaw').shade(ao); j.add(f, 'jaw'); inside = lambda P: whole.f(P) + e * 2.2
    j.paint(MOUTH, inside).paint(TONGUE, lambda P: np.maximum(tongue(P), inside(P) + e)); b.cut(grow(J, -e * 2.6), e); b.paint(MOUTH, lambda P: np.maximum(J(P), whole.f(P) + e * 1.5))   # the jaw laps over the rim, so no gap shows
    for s in (1, -1): stroke('head', whole, (0, y, z), (0, -.1, 1), [(u * s, v) for u, v in pts], w, INK, lift=e * 2.4, ends=.55)
def brush(bone, c, axis, R, n, tilt, off=0., dark=SOOT, tip=EMBER, root=.24):
    """One star of a flue brush: n tapering bristles that merge at the root and end in glowing points, tilted towards the axis by `tilt` degrees."""
    c, ax = V(*c), norm(V(*axis)); u = norm(np.cross(ax, V(1, .01, 0))); w = np.cross(ax, u); t = math.radians(tilt); A, B = [], []
    for i in range(n):
        a = (i + off) * math.tau / n; d = (u * math.cos(a) + w * math.sin(a)) * math.cos(t) + ax * math.sin(t); p = norm(np.cross(d, ax) + 1e-6); q = np.cross(d, p); L = R * (1 if i % 2 else .93)
        ring = lambda s, x, y: [c + d * L * s + p * x, c + d * L * s + q * y, c + d * L * s - p * x, c + d * L * s - q * y]; wb = R * root * math.tan(math.pi / n) * 1.35; A.append(ring(root, wb * 1.12, R * .105) + ring(.70, R * .076, R * .066)); B.append(ring(.64, R * .092, R * .080) + [c + d * L])
    m.part(bone, [v for r in A for v in r], [(8 * i + j, 8 * i + (j + 1) % 4, 8 * i + 4 + (j + 1) % 4, 8 * i + 4 + j) for i in range(n) for j in range(4)], dark, 'skin', 60)
    m.part(bone, [v for r in B for v in r], [(5 * i + j, 5 * i + (j + 1) % 4, 5 * i + 4) for i in range(n) for j in range(4)], tip, 'glow', 60)
def pot(bone, c, R, r, h, clay, band, dark, K=16, crown=6, lip=.09):
    """Terracotta chimney pot standing on local y: footed base, waisted barrel, moulded band, notched crown and a sooty throat."""
    rows = ((.98, 0, clay), (1.0, .10, band), (.90, .15, clay), (.86, .52, clay), (.97, .58, band), (.97, .69, clay), (.88, .74, clay), (1.02, .92, clay), (1.08, 1.0, band), (.88, .98, dark), (.74, .45, dark)); VV, FF, CC = [], [], []
    for i, (q, y, _) in enumerate(rows): VV += [V(*c) + R @ V(math.sin(a) * r * q, (y + (lip * (1 if math.cos(a * crown) > 0 else -.35) if i in (8, 9) else 0)) * h, math.cos(a) * r * q) for a in np.linspace(0, math.tau, K, endpoint=False)]
    for i in range(len(rows) - 1): FF += [(i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j) for j in range(K)]; CC += [rows[i][2]] * K
    return m.part(bone, VV, FF, CC, 'skin', 42)

PROF = np.array([(0, .62), (.25, .86), (.55, 1), (.80, .72), (.93, .34), (1, 0)])
def blade(bone, base, tip, width, color, back=None, up=(0, 1, 0), curl=0., fold=.22, thick=.010, n=7, prof=PROF, mat='skin'):
    """Thick panel with a folded midrib; curl > 0 arches it towards `up`."""
    a, d = V(*base), V(*tip) - V(*base); L = np.linalg.norm(d); d = d / L; s = norm(np.cross(d, V(*up)) + 1e-9); q = norm(np.cross(s, d)); VV, FF, CC = [], [], []
    for t in np.linspace(0, 1, n):
        w = width * .5 * max(np.interp(t, prof[:, 0], prof[:, 1]), .015); c = a + d * L * t + q * curl * L * 4 * t * (1 - t); th = thick * (1 - .6 * t); VV += [c - s * w + q * fold * w, c + q * th, c + s * w + q * fold * w, c - q * th]
    for i in range(n - 1):
        for j in range(4): k = (j + 1) % 4; FF.append((i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + k, i * 4 + k)); CC.append(back if back and j in (2, 3) else color)
    return m.part(bone, VV, FF, CC, mat, 60)
def flame(bone, c, h, r, lean=.35, K=8, sway=.32):
    """Rounded tongue of fire, golden at the root, whose tip curls."""
    rows = ((.50, 0), (1.0, .11), (1.18, .27), (1.04, .45), (.68, .63), (.34, .80), (.13, .93)); mid = lambda y: V(c[0] + sway * r * math.sin(y * 5.2), c[1] + y * h, c[2] - lean * h * y * y + r * .30 * math.sin(y * 5.5)); n = len(rows) - 1
    VV = [mid(y) + V(math.sin(a) * r * q, 0, math.cos(a) * r * q) for q, y in rows for a in np.linspace(0, math.tau, K, endpoint=False)] + [mid(1.05)]
    FF = [(i * K + q, i * K + (q + 1) % K, (i + 1) * K + (q + 1) % K, (i + 1) * K + q) for i in range(n) for q in range(K)] + [(n * K + q, n * K + (q + 1) % K, (n + 1) * K) for q in range(K)]; m.part(bone, VV, FF, [CORE] * 2 * K + [FLAME] * (n - 1) * K, 'glow', 80)

Q_, HC = 1.20, V(0, 1.365, .52)   # the head is modelled round its own centre, then set on the raised neck
H = lambda *p: tuple(HC + (V(*p) - V(0, 1.388, .075)) * Q_); q_ = lambda *r: tuple(v * Q_ for v in r) if len(r) > 1 else r[0] * Q_
m.bone('hips', (0, .86, -.46)).bone('chest', (0, .90, .14), 'hips').bone('neck', (0, 1.04, .32), 'chest').bone('head', H(0, 1.300, .045), 'neck').bone('jaw', H(0, 1.330, .145), 'head').bone('crest', H(0, 1.505, .04), 'head').bone2('earL1', H(.120, 1.470, .04), 'head')
m.bone2('legFL1', (.165, .80, .20), 'chest').bone2('legFL2', (.186, .47, .165), 'legFL1').bone2('legFL3', (.190, .165, .195), 'legFL2').bone2('legBL1', (.155, .80, -.48), 'hips').bone2('legBL2', (.200, .49, -.36), 'legBL1').bone2('legBL3', (.198, .235, -.60), 'legBL2')
tail = lambda s: [(.035 * s, .90, -.70), (.130 * s, .93, -.90), (.270 * s, 1.03, -1.06), (.400 * s, 1.23, -1.13), (.465 * s, 1.50, -1.09), (.455 * s, 1.78, -.97)]
for i in range(5): m.bone(f'tail{i + 1}', tail(1)[i], 'hips' if i == 0 else f'tail{i}')
for i in range(5): m.bone(f'tailB{i + 1}', tail(-1)[i], 'hips' if i == 0 else f'tailB{i}')
b = m.shell('body', RUSSET, k=.07, tris=2060, res=.0145)
b.tube(['hips', 'hips', 'chest', 'chest'], [(0, .84, -.68), (0, .93, -.42), (0, .985, -.10), (0, .93, .16), (0, .92, .27)], [.14, .200, .178, .225, .205], n=13).ball('chest', (0, .890, .24), (.232, .262, .205)); torso = list(b.prims)
b.limb('neck', (0, 1.00, .29), H(0, 1.330, .055), .178, .132)
b.ball('head', H(0, 1.388, .075), q_(.190, .146, .162)).ball('head', H(0, 1.327, .245), q_(.058, .040, .092), k=.07).ball2('head', H(.090, 1.338, .130), q_(.074, .058, .082), k=.06)
b.limb2('head', H(.136, 1.350, .075), H(.290, 1.300, -.050), q_(.050), .006, k=.035).limb2('head', H(.118, 1.306, .066), H(.232, 1.204, -.025), q_(.046), .006, k=.035)   # mutton-chop cheeks
ear = lambda s, r=(.060, .086, .026), y=1.515, z=.030: ball(H(.142 * s, y, z), q_(*r), (0, 0, -32 * s)); b.add(ear(1), 'earL1', .02).add(ear(-1), 'earR1', .02)
b.ball2('legFL1', (.165, .77, .19), (.118, .180, .145)).limb2('legFL1', (.178, .68, .185), (.189, .47, .165), .102, .074).limb2('legFL2', (.189, .47, .165), (.192, .165, .192), .071, .064).ball2('legFL3', (.194, .072, .235), (.096, .072, .124), k=.03)
b.ball2('legBL1', (.158, .74, -.47), (.134, .220, .190)).limb2('legBL1', (.184, .62, -.42), (.202, .49, -.36), .118, .090).limb2('legBL2', (.202, .49, -.36), (.200, .235, -.60), .084, .060).limb2('legBL3', (.200, .235, -.60), (.200, .085, -.555), .060, .059).ball2('legBL3', (.201, .066, -.500), (.092, .066, .122), k=.03)
for z, n, x in ((.330, 'legFL3', .194), (-.410, 'legBL3', .201)):
    for d in (-.058, 0, .058): b.ball2(n, (x + d, .046, z - abs(d) * .45), (.034, .042, .040), k=.010)
for s, n in ((1, 'tail'), (-1, 'tailB')): b.tube([f'{n}{i}' for i in range(1, 6)], tail(s), [.080, .066, .062, .058, .052, .036], n=16, k=.035)
# the mantle: the torso and neck grown outwards into soot, open over the shirt front, with a ragged, still-burning hem
memo = [None, None]; rag = lambda a, n: np.abs((a * n / math.pi) % 2 - 1); throat = limb((0, 1.00, .29), H(0, 1.300, .045), .170, .128)
def coat(P):
    if memo[0] is not P:
        d = None
        for g, _, k in torso: v = g(P); d = v if d is None else smin(d, v, k)
        d = smin(d, throat(P), .07); x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; hem = np.interp(z, [-.74, -.55, -.30, .0, .22, .40], [.90, .800, .845, .800, .770, .90]) + .055 * rag(z * 9.5, 3)
        memo[:] = [P, smax(d - .024, np.max([(hem - y) * .85, (z - .335 + .55 * (y - .92) * 0) * .9 - 1.1 * np.maximum(0, x - .085), (y - 1.215 - .35 * (.40 - z)) * .9], axis=0), .016)]
    return memo[1]
for bone, cell in (('neck', lambda z, y: 1.04 - y), ('chest', lambda z, y: np.maximum(y - 1.04, -.16 - z)), ('hips', lambda z, y: np.maximum(z + .16, y - 1.04))): g = (lambda c: lambda P: np.maximum(coat(P), c(P[:, 2], P[:, 1])))(cell); g.lo, g.hi = V(-.32, .6, -.9), V(.32, 1.4, .55); b.add(g, bone, 0)
b.cut(plane((0, .008, 0), (0, 1, 0)), .02)
for x, y0, L, w in ((0, 1.185, .25, .070), (.066, 1.165, .19, .056), (-.066, 1.165, .19, .056), (0, 1.02, .24, .068)): b.limb('neck' if y0 > 1.1 else 'chest', (x, y0, .455 if y0 > 1.1 else .400), (x * 1.5, y0 - L, .470), w, .008, k=.026)   # throat ruff, worn like a cravat
HP = lambda c, r, **k: ball(H(*c), q_(*r), **k)
b.paint(CREAM, HP((0, 1.293, .265), (.120, .056, .175)), ball((0, 1.05, .46), (.115, .23, .12)), ball((0, .80, .38), (.105, .21, .16))).paint2(CREAM, HP((.108, 1.304, .135), (.120, .046, .120))).paint2(CREAM, lambda P: np.minimum(limb(H(.136, 1.350, .075), H(.290, 1.300, -.050), .060, .028)(P), limb(H(.118, 1.306, .066), H(.232, 1.204, -.025), .060, .028)(P)))
b.paint2(CREAM, ball(H(.144, 1.510, .064), q_(.036, .056, .034), (0, 0, -32)))
b.paint2(SOOT, lambda P: smin(limb(H(.090, 1.398, .240), H(.140, 1.412, .180), .070, .070)(P), limb(H(.140, 1.412, .180), H(.222, 1.470, .055), .070, .008)(P), .02))
b.paint2(SOOT, lambda P: P[:, 1] - .40 - .055 * np.sin(5 * np.arctan2(P[:, 0] - .19, P[:, 2] - np.where(P[:, 2] > -.1, .18, -.48))), only=lambda P: P[:, 1] - .60); b.paint(SOOT, lambda P: np.min([limb(tail(s)[i], tail(s)[i + 1], .095, .095)(P) for i in (2, 3, 4) for s in (1, -1)], axis=0)); b.paint(SOOT, lambda P: coat(P) - .005)
mouth(b, H(0, 1.313, 0)[1], H(0, 0, .360)[2], [(u * Q_, v * Q_) for u, v in ((0, .016), (.005, .001), (.021, -.005), (.040, .003), (.053, .019))], .0114, .083, ball(H(0, 1.302, .298), q_(.030, .034, .034)))
nose = m.shell('nose', INK, k=.015, tris=110, ao=0, bone='head'); nose.ball('head', H(0, 1.353, .331), q_(.032, .023, .021)).ball('head', H(0, 1.341, .335), q_(.018, .016, .015))
m.decal('head', nose, H(0, 1.363, .35), (0, .5, 1), [(math.cos(t) * .012 - .007, math.sin(t) * .005) for t in np.linspace(0, 6.283, 10, endpoint=False)], '#A79DB8', rings=1, lift=.007)
eyes(b, H(.104, 1.394, .212), (.50, .08, 1), .0605, '#FFA83C', tall=1.12, at=.70, droop=-.16, e=.0018, shut=CREAM)
# shaggy locks of soot lie over the mantle in courses; the last course is still alight at the tips
back = lambda P: np.c_[P[:, 0] * 2.2, -.35 - 2.6 * np.abs(P[:, 0]), np.full(len(P), -1.0)]
for i, (z, y0, span, n, hem_) in enumerate(((.24, .94, 86, 6, 0), (.03, .92, 114, 8, 0), (-.21, .92, 112, 7, 0), (-.45, .89, 104, 6, 0))):
    a = np.radians(np.linspace(-span, span, n)); lowest = np.abs(a) > math.radians(span * .75); P = b.hit([(0, y0, z)] * n, np.c_[np.sin(a), np.cos(a), np.zeros(n)], .5)
    for sel, tip, L in ((~lowest, SOOTL, .27), (lowest, EMBER, .30)): m.tufts(b, P[sel], back, L, .150, SOOT, tip=tip, root='#2B2438', lift=.20, sink=.10, seed=3 + i, prof=((0, .55), (.35, 1), (.70, .62), (1, .03)))
# a high collar of soot plumes lined in ember red
for a in np.radians(np.linspace(52, 308, 9)):
    s_, c_ = math.sin(a), math.cos(a); up_ = .5 - .5 * c_; r0 = V(s_ * .150, 1.075 + .035 * up_, .345 + c_ * .135); blade('neck', r0, r0 + V(s_ * .185, .135 + .125 * up_, c_ * .150 - .070), .150, LINING, back=SOOT, up=(-s_, .5, -c_), curl=.10, fold=.20, thick=.014, n=6)
for s in (1, -1):   # ember freckles on the haunch
    for y, z, r in ((.790, -.555, .020), (.715, -.600, .016), (.700, -.505, .022), (.625, -.555, .015)): m.decal('legBL1' if s > 0 else 'legBR1', b, (.28 * s, y, z), (1 * s, 0, 0), [(math.cos(t) * r, math.sin(t) * r) for t in np.linspace(0, math.tau, 9, endpoint=False)], EMBER, lift=.005, mat='glow', rings=1)
# chimney pots: the hat, then a stack climbing the spine, each venting a flame that sways on its own bone
c = V(*H(0, 1.496, .042)); R = rotm(-5, 0, 0); pot('crest', tuple(c), R, .122, .245, CLAY, BAND, SOOT, K=15, crown=5); top = c + R @ V(0, .222, 0); m.bone('dyn_fire0', tuple(top), 'crest'); flame('dyn_fire0', top, .270, .084, lean=.35)
for s in (1, -1): flame('dyn_fire0', top + V(.054 * s, 0, -.014), .150, .044, lean=.3, K=6, sway=.8 * s)
for i, (z, r, h, tilt) in enumerate(((.045, .112, .400, -12), (-.215, .100, .345, -22), (-.455, .086, .285, -34))):
    y = 1.6
    while b.f(np.array([[0, y, z]]))[0] > 0: y -= .004
    R = rotm(tilt, 0, 0); c = V(0, y - .045, z); host = 'chest' if z > -.16 else 'hips'; pot(host, tuple(c), R, r, h, CLAY, BAND, SOOT, K=10, crown=5); top = c + R @ V(0, h * .88, 0); m.bone(f'dyn_fire{i + 1}', tuple(top), host); flame(f'dyn_fire{i + 1}', top, h * .95, r * .80, lean=.45, K=7, sway=.32 * (-1) ** i)
for s, n in ((1, 'tail'), (-1, 'tailB')):
    Q = catmull(tail(s), 41); T = norm(np.gradient(Q, axis=0))
    for k, (i, c, Rb, tilt) in enumerate(((16, 7, .150, 14), (18, 8, .215, 14), (21, 9, .262, 15), (24, 9, .290, 16), (27, 9, .300, 18), (30, 9, .295, 21), (33, 9, .270, 25), (36, 7, .235, 32), (39, 7, .200, 44), (40, 5, .180, 70))): brush(f'{n}{3 if i < 24 else 4 if i < 33 else 5}', tuple(Q[i]), tuple(T[i]), Rb, c, tilt, .5 * (k % 2))
m.save('creatures')
