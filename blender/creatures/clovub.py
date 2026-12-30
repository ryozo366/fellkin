"""Clovub: round badger cub under a blanket of moss, with an oversized clover on its brow."""
from fellkit import *
CREAM, CHAR, MOSS, MOSSD, MOSSL, CLOV, CLOVL, MOUTH, TONGUE, INK = '#FFF3DC', '#4B435C', '#4FA64C', '#2C7543', '#A9DC5E', '#35994B', '#B4E886', '#8C3247', '#F08A8E', '#262031'
m = Model('clovub', .5, gait='quad', bounce=1.3, stride=.8, radius=.2, gilded={MOSS: '#F0B43C', MOSSD: '#C97B2A', MOSSL: '#FFE28A', CLOV: '#E2703A', CLOVL: '#FFE08A', CHAR: '#6B3350', CREAM: '#FFF6E6'})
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
def place(f, c, R, r):
    """Move a shape authored round the origin to c with rotation R; r = its radius."""
    c = V(*c); g = lambda P: f((P - c) @ R); g.lo, g.hi = c - r, c + r; return g

m.bone('hips', (0, .235, -.06)).bone('chest', (0, .19, .02), 'hips').bone('neck', (0, .225, .07), 'chest').bone('head', (0, .25, .10), 'neck').bone('crest', (0, .405, .095), 'head').bone('jaw', (0, .222, .165), 'head')
m.bone2('earL1', (.112, .36, .075), 'head').bone('tail1', (0, .18, -.17), 'hips').bone('tail2', (0, .20, -.215), 'tail1')
m.bone2('legFL1', (.076, .14, .05), 'chest').bone2('legFL2', (.082, .075, .055), 'legFL1').bone2('legBL1', (.082, .14, -.10), 'hips').bone2('legBL2', (.09, .075, -.11), 'legBL1')
b = m.shell('body', CHAR, k=.04, tris=2880, res=.0040)
hipsB, chestB, headB = ball((0, .172, -.075), (.122, .112, .122)), ball((0, .175, .02), (.112, .106, .105)), ball((0, .288, .118), (.158, .130, .126))
b.add(hipsB, 'hips').add(chestB, 'chest').add(headB, 'head').ball('neck', (0, .215, .07), (.09, .075, .07))
b.ball('head', (0, .243, .222), (.060, .040, .052), k=.045).ball2('head', (.092, .245, .150), (.062, .050, .058), k=.035).limb2('head', (.130, .246, .125), (.172, .218, .108), .034, .010, k=.025)
ear = ball((.122, .388, .078), (.042, .048, .024), (0, 0, -20)); b.add(ear, 'earL1', .014).add(ball((-.122, .388, .078), (.042, .048, .024), (0, 0, 20)), 'earR1', .014)
b.ball2('legFL1', (.078, .125, .05), (.046, .058, .050)).limb2('legFL2', (.084, .085, .055), (.088, .040, .062), .041, .040).ball2('legFL2', (.090, .030, .078), (.043, .030, .048), k=.02)
b.ball2('legBL1', (.086, .130, -.10), (.054, .066, .066)).limb2('legBL2', (.092, .085, -.112), (.094, .040, -.105), .042, .040).ball2('legBL2', (.096, .030, -.088), (.044, .030, .052), k=.02)
for z, x0 in ((.112, .090), (-.052, .096)):
    for dx in (-.024, 0, .024): b.ball2('legFL2' if z > 0 else 'legBL2', (x0 + dx, .021, z + (.006 if dx == 0 else 0)), (.0145, .017, .018), k=.007)
# cushion moss: plump domes in staggered rows from the crown to the rump, dark in the creases and pale where the light would catch each one
CUSH = []
for z, y0, tilt, span, n, r in ((-.146, .190, .62, 58, 4, .041), (-.104, .180, .22, 82, 6, .040), (-.056, .180, .05, 92, 7, .039), (-.008, .182, -.02, 86, 6, .037)):
    a = np.radians(np.linspace(-span, span, n)); P = b.hit([(0, y0, z)] * n, np.c_[np.sin(a), np.cos(a), np.full(n, -tilt)], .22); CUSH += [('chest' if z > -.03 else 'hips', q, r * (1.12 - .16 * abs(math.sin(t)))) for q, t in zip(P, a)]
for lat, span, n, r in ((1.32, 116, 4, .036), (.86, 112, 7, .038), (.44, 84, 6, .034)):
    a = np.radians(np.linspace(-span, span, n)); P = b.hit([(0, .285, .085)] * n, np.c_[np.sin(a) * math.cos(lat), np.cos(a) * math.cos(lat) + .06, np.full(n, -math.sin(lat))], .22); CUSH += [('head', q, r) for q in P if q[1] > .19]
for y, z, r in ((.196, -.196, .040), (.214, -.232, .030)): CUSH.append(('tail1' if r > .035 else 'tail2', V(0, y, z), r))
out = b.grad(np.array([q for _, q, _ in CUSH])); dome = [ball(q + g * r * .08, r) for (_, q, r), g in zip(CUSH, out)]
skirt = field(lambda x, y, z: .158 + 1.05 * np.maximum(0, z - .0) - .020 * np.abs(np.sin(np.arctan2(z + .03, x) * 4)) - y); cowl = field(lambda x, y, z: z - .052)
moss = [('hips', lambda P: smax(grow(hipsB, .013)(P), skirt(P), .012)), ('chest', lambda P: smax(grow(chestB, .013)(P), skirt(P), .012)), ('head', lambda P: smax(grow(headB, .008)(P), cowl(P), .012))]
for bone, f in moss: f.lo, f.hi = V(-.2, 0, -.3), V(.2, .45, .2); b.add(f, bone, .012)
for (bone, _, _), f in zip(CUSH, dome): b.add(f, bone, .0045)
b.cut(plane((0, .003, 0), (0, 1, 0)), .010)
b.paint(CREAM, ball((0, .275, .150), (.215, .165, .150)), ball((0, .150, .115), (.066, .085, .075)))
b.paint2(CHAR, field(lambda x, y, z: (lambda P: np.minimum.reduce([smin(smin(limb((.044, .262, .268), (.083, .294, .236), .008, .045)(P), limb((.083, .294, .236), (.095, .365, .165), .045, .044)(P), .02), limb((.094, .365, .165), (.098, .36, .02), .043, .05)(P), .02), ear(P) - .008]))(np.c_[x, y, z])))
b.paint2(CREAM, ball((.150, .438, .080), (.040, .034, .05)))
b.paint(MOSSD, lambda P: np.maximum(skirt(P) - .002, np.minimum(hipsB(P), chestB(P)) - .030), lambda P: np.maximum(cowl(P) - .002, headB(P) - .026), *[grow(f, .003) for f in dome])
b.paint(MOSS, *[ball(q + g * r * .30 + V(0, r * .10, 0), r * .92) for (_, q, r), g in zip(CUSH, out)]).paint(MOSSL, *[ball(q + g * r * .86 + V(0, r * .46, 0), (r * .60, r * .40, r * .60)) for (_, q, r), g in zip(CUSH, out)])
for i, k in ((12, .0125), (8, .0115), (21, .0115)):   # white clover in flower
    host, q, r = CUSH[i]; g = norm(out[i] + V(0, .5, 0)); o = q + g * (r * 1.08 + k * .75); u = norm(np.cross(g, V(.2, 0, 1))); w = np.cross(g, u); ring = lambda e, j: [o + (g * math.sin(e) + (u * math.cos(a) + w * math.sin(a)) * math.cos(e)) * k * (1.12 if (t + j) % 2 else .92) for t, a in enumerate(np.linspace(0, math.tau, 8, endpoint=False))]
    m.part(host, ring(-.9, 0) + ring(0, 1) + ring(.75, 0) + [o + g * k], [(8 * i + j, 8 * i + (j + 1) % 8, 8 * i + 8 + (j + 1) % 8, 8 * i + 8 + j) for i in range(2) for j in range(8)] + [(16 + j, 16 + (j + 1) % 8, 24) for j in range(8)], ['#F0A9C4'] * 8 + ['#FFF4FA'] * 16, 'skin', 30)
mouth(b, .236, .290, [(0, .012), (.003, .001), (.016, -.004), (.032, .003), (.043, .016)], .0058, .037, ball((0, .226, .250), (.021, .028, .024)), chin=.046)
nose = m.shell('nose', INK, k=.01, tris=140, ao=0, bone='head'); nose.ball('head', (0, .267, .270), (.027, .019, .016)).ball('head', (0, .258, .272), (.015, .014, .012))
m.decal('head', nose, (0, .275, .29), (0, .5, 1), [(math.cos(t) * .009 - .006, math.sin(t) * .0035) for t in np.linspace(0, 6.283, 10, endpoint=False)], '#A79DB8', rings=1, lift=.003)
eyes(b, (.082, .292, .238), (.46, .05, 1), .0355, '#B06A2C', tall=1.24, at=.84, droop=.10, look=(-.02, -.06))
# the clover: three heart-shaped leaflets, each with the pale crescent of a real one
leaflet = lambda P: smin(smin(ball((.021, .064, 0), (.031, .047, .0125), (0, 0, -24))(P), ball((-.021, .064, 0), (.031, .047, .0125), (0, 0, 24))(P), .006), ball((0, .034, 0), (.021, .036, .011))(P), .016)
c = m.shell('clover', CLOV, k=.010, tris=960, res=.003, ao=.2, bone='crest'); c.tube('crest', [(0, .400, .100), (0, .425, .094), (0, .440, .096)], [.013, .010, .012], n=5)
leaves = [((0, .437, .095), rotm(-14, 0, 0))] + [((0, .437, .095), rotm(0, 30 * g, -74 * g)) for g in (1, -1)]
for O, R in leaves: c.add(place(leaflet, O, R, .12), 'crest', .006)
for O, R in leaves: stroke('crest', c, V(*O) + R @ V(0, .062, 0), R @ V(0, 0, 1), [(-.031, -.010), (-.018, .004), (0, .010), (.018, .004), (.031, -.010)], .013, CLOVL, up=R @ V(0, 1, 0), lift=.002, ends=.2)
m.save('creatures')
