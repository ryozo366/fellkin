"""Sootlet: noodle-long pine-marten kit, low to the ground, whose tail is a sweep's round chimney brush: black bristles with glowing tips."""
from fellkit import *
RUSSET, CREAM, SOOT, EMBER, MOUTH, TONGUE, INK = '#C1623A', '#FFEBC4', '#3D3549', '#FF7A2E', '#8C3247', '#F08A8E', '#262031'
m = Model('sootlet', .5, gait='quad', bounce=1.35, stride=.85, energy=1.3, radius=.23, gilded={RUSSET: '#F2C14E', CREAM: '#FFF7E3', SOOT: '#53307A', EMBER: '#6FE3FF'})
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
        ring = lambda s, x, y: [c + d * L * s + p * x, c + d * L * s + q * y, c + d * L * s - p * x, c + d * L * s - q * y]; wb = R * root * math.tan(math.pi / n) * 1.35; A.append(ring(root, wb, R * .085) + ring(.70, R * .070, R * .060)); B.append(ring(.67, R * .086, R * .074) + [c + d * L])
    m.part(bone, [v for r in A for v in r], [(8 * i + j, 8 * i + (j + 1) % 4, 8 * i + 4 + (j + 1) % 4, 8 * i + 4 + j) for i in range(n) for j in range(4)], dark, 'skin', 60)
    m.part(bone, [v for r in B for v in r], [(5 * i + j, 5 * i + (j + 1) % 4, 5 * i + 4) for i in range(n) for j in range(4)], tip, 'glow', 60)

m.bone('hips', (0, .195, -.190)).bone('chest', (0, .180, -.030), 'hips').bone('neck', (0, .185, .100), 'chest').bone('head', (0, .240, .140), 'neck').bone('jaw', (0, .258, .190), 'head').bone2('earL1', (.088, .358, .125), 'head').bone('crest', (0, .388, .15), 'head')
m.bone2('legFL1', (.050, .112, .070), 'chest').bone2('legFL2', (.058, .060, .075), 'legFL1').bone2('legBL1', (.054, .118, -.232), 'hips').bone2('legBL2', (.066, .060, -.252), 'legBL1')
TAIL = [(0, .148, -.290), (0, .138, -.365), (0, .168, -.430), (0, .240, -.458), (0, .318, -.440), (0, .392, -.398)]
for i in range(5): m.bone(f'tail{i + 1}', TAIL[i], 'hips' if i == 0 else f'tail{i}')
b = m.shell('body', RUSSET, k=.030, tris=3200, res=.0044)
b.tube(['hips', 'hips', 'chest', 'chest'], [(0, .132, -.285), (0, .160, -.225), (0, .186, -.140), (0, .180, -.045), (0, .152, .040), (0, .148, .090)], [.050, .066, .057, .055, .062, .058], n=17)
b.limb('neck', (0, .155, .090), (0, .245, .135), .056, .062); b.ball('head', (0, .302, .158), (.126, .096, .102)).ball('head', (0, .266, .242), (.046, .032, .048), k=.036).ball2('head', (.064, .270, .180), (.054, .041, .052), k=.03).limb2('head', (.098, .272, .155), (.156, .246, .115), .028, .004, k=.022)
ear = ball((.098, .384, .118), (.045, .050, .019), (0, 0, -28)); b.add(ear, 'earL1', .012).add(ball((-.098, .384, .118), (.045, .050, .019), (0, 0, 28)), 'earR1', .012)
b.ball2('legFL1', (.050, .104, .070), (.035, .046, .043)).limb2('legFL2', (.057, .072, .075), (.061, .032, .080), .031, .030).ball2('legFL2', (.064, .024, .098), (.035, .024, .041), k=.014)
b.ball2('legBL1', (.056, .112, -.232), (.043, .056, .060)).limb2('legBL2', (.065, .072, -.254), (.069, .032, -.250), .033, .031).ball2('legBL2', (.071, .024, -.230), (.035, .024, .044), k=.014)
for d in (-.021, 0, .021): b.ball2('legFL2', (.064 + d, .018, .132 - abs(d) * .4), (.0125, .0165, .0135), k=.006).ball2('legBL2', (.071 + d, .018, -.193 - abs(d) * .4), (.0125, .0165, .0135), k=.006)
b.tube([f'tail{i}' for i in range(1, 6)], TAIL, [.040, .032, .028, .025, .023, .021], n=16, k=.02)
b.cut(plane((0, .002, 0), (0, 1, 0)), .007)
b.paint(CREAM, ball((0, .240, .250), (.074, .044, .088)), ball((0, .182, .165), (.050, .080, .055)), ball((0, .108, -.10), (.042, .040, .26))).paint2(CREAM, ball((.076, .252, .180), (.074, .034, .072))).paint2(CREAM, limb((.098, .272, .155), (.156, .246, .115), .029, .014))
b.paint2(CREAM, ball((.099, .380, .143), (.027, .032, .025), (0, 0, -28)))
b.paint(SOOT, field(lambda x, y, z: y - .056 - .009 * np.sin(3 * np.arctan2(np.abs(x) - .062, np.where(z > -.08, z - .080, z + .250)))), lambda P: np.minimum(limb(TAIL[3], TAIL[4], .045, .045)(P), limb(TAIL[4], TAIL[5], .045, .045)(P)))
mouth(b, .2545, .300, [(0, .011), (.003, .000), (.015, -.004), (.031, .004), (.040, .016)], .0056, .045, ball((0, .247, .268), (.020, .026, .022)), chin=.045)
nose = m.shell('nose', INK, k=.008, tris=130, ao=0, bone='head'); nose.ball('head', (0, .286, .283), (.0215, .015, .014)).ball('head', (0, .279, .285), (.012, .011, .010))
m.decal('head', nose, (0, .292, .30), (0, .5, 1), [(math.cos(t) * .0075 - .004, math.sin(t) * .003) for t in np.linspace(0, 6.283, 10, endpoint=False)], '#A79DB8', rings=1, lift=.003)
m.spike('head', (-.0190, .2530, .281), (-.0200, .2385, .283), .0056, '#FFFFFF', seg=5)
eyes(b, (.068, .310, .245), (.46, .07, 1), .0325, '#E8902C', tall=1.24)
for s in (1, -1): stroke('head', b, (.064 * s, .3690, .21), (.40 * s, .6, 1), [(-.020 * s, -.010), (0, .003), (.019 * s, .003)], .0125, SOOT, lift=.003, seg=8, ends=.45)
t = m.shell('tuft', SOOT, k=.007, tris=220, res=.0033, ao=.1, bone='crest')
for x, L, y in ((0, .058, .032), (.017, .046, .020), (-.017, .046, .020)): t.tube('crest', [(x * .7, .384, .190), (x * 1.2, .398 + y * .5, .170), (x * 1.9, .400 + y, .160 - L * .5), (x * 2.2, .394 + y, .158 - L)], [.010, .012, .008, .0015], n=7)
c, ax = (0, .408, -.390), (0, .87, .49); s = m.shell('core', SOOT, k=.01, tris=140, ao=0, bone='tail5'); s.ball('tail5', c, .040)
for n, tilt, R, off in ((18, 0, .134, 0), (17, 24, .126, .5), (17, -24, .126, .5), (11, 50, .100, 0), (11, -50, .096, 0), (6, 76, .086, .5)): brush('tail5', c, ax, R, n, tilt, off)
# a rumpled coat: russet locks in courses down the back, and a stripe of soot along the spine where it has been up the flue
back = lambda P: np.c_[P[:, 0] * 9, np.full(len(P), -.10), np.full(len(P), -1.0)]
m.coat(b, [((0, .235, .10), (0, .75, -1), 62, 4, .085, .050), ((0, .172, .025), (0, 1, 0), 84, 5, .085, .052), ((0, .176, -.045), (0, 1, 0), 88, 5, .085, .052), ((0, .172, -.115), (0, 1, 0), 88, 5, .085, .052), ((0, .152, -.190), (0, 1, -.1), 88, 5, .082, .052)], back, RUSSET, tip='#E08A55', root='#8E3F26', far=.2, seed=2, lift=.24, sink=.10)
m.coat(b, [((0, .270, .12), (0, .8, -1), 0, 1, .085, .046)] + [((0, .172, z), (0, 1, 0), 0, 1, .090, .048) for z in (.055, .000, -.055, -.110, -.165, -.215)], (0, .12, -1), SOOT, tip='#6B5C86', root='#241D30', far=.2, seed=11, lift=.34, sink=.05)
m.save('creatures')
