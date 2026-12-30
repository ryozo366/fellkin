"""Rimehart: slender pale stag. Each antler grows into the tracery of a frosted lancet window, glazed with thin coloured ice; its beard is a cluster of icicles."""
from fellkit import *
ICE, ICED, SNOW, LILAC, HOOF, PANE, NOSE = '#A9D3F0', '#6FA3DB', '#F6FBFF', '#C3B2F0', '#4A5E9C', '#C4ECFF', '#39406F'
m = Model('rimehart', 1.8, gait='quad', bounce=1.0, stride=1.25, radius=.6, gilded={ICE: '#7F6CCB', ICED: '#E8963A', SNOW: '#FFF2D8', LILAC: '#FFC04A', HOOF: '#3D2F66', PANE: '#FFE39A', NOSE: '#2C2150', '#6C5BD0': '#D98A2B'})
m.bone('hips', (0, .50, -.20)).bone('chest', (0, .90, .10), 'hips').bone('neck', (0, 1.00, .25), 'chest').bone('head', (0, 1.30, .385), 'neck').bone('jaw', (0, 1.275, .50), 'head').bone2('earL1', (.080, 1.390, .375), 'head')
m.bone('tail1', (0, .95, -.42), 'hips').bone('tail2', (0, .99, -.50), 'tail1')
m.bone2('legFL1', (.090, .84, .20), 'chest').bone2('legFL2', (.106, .50, .175), 'legFL1').bone2('legFL3', (.108, .17, .19), 'legFL2')
m.bone2('legBL1', (.088, .86, -.27), 'hips').bone2('legBL2', (.110, .575, -.185), 'legBL1').bone2('legBL3', (.112, .345, -.385), 'legBL2')
grow = lambda f, e: lambda P: f(P) - e
b = m.shell('body', ICE, k=.06, tris=2700, res=.0112, ao=.28)
b.ball('chest', (0, .885, .165), (.142, .178, .190)).ball('hips', (0, .895, -.05), (.116, .118, .21)).ball('hips', (0, .915, -.27), (.132, .138, .155))
b.tube('neck', [(0, .95, .20), (0, 1.10, .310), (0, 1.23, .350), (0, 1.35, .375)], [.118, .084, .066, .064], n=9)
b.ball('head', (0, 1.385, .415), (.104, .098, .112), k=.04).limb('head', (0, 1.350, .490), (0, 1.298, .640), .070, .040, k=.05).ball('head', (0, 1.297, .652), (.043, .036, .036), k=.02).ball2('head', (.052, 1.330, .455), (.046, .050, .060), k=.03)
# frosted ruff: three overlapping falls of fur down the throat and breast
RUFF = [('neck', limb((0, 1.225, .395), (0, 1.030, .500), .066, .006)), ('neck', limb((.052, 1.170, .355), (.104, .985, .420), .054, .005)), ('neck', limb((-.052, 1.170, .355), (-.104, .985, .420), .054, .005)),
        ('chest', limb((0, 1.075, .330), (0, .800, .455), .098, .007)), ('chest', limb((.075, 1.010, .270), (.132, .775, .345), .074, .006)), ('chest', limb((-.075, 1.010, .270), (-.132, .775, .345), .074, .006)), ('chest', limb((0, .905, .285), (0, .640, .355), .090, .007))]
for bn, f in RUFF: b.add(f, bn, .016)
b.tube2('earL1', [(.074, 1.405, .375), (.165, 1.445, .345), (.275, 1.425, .305)], [.024, .050, .005], n=9, k=.016)
for s in (1, -1): b.cut(ball((.170 * s, 1.440, .392), (.072, .027, .022), rot=(0, 16 * s, 2 * s)), .006)
b.tube(['tail1', 'tail2'], [(0, .955, -.40), (0, 1.030, -.485), (0, 1.045, -.60)], [.046, .066, .006], n=8, k=.03)
# legs: strong at the shoulder and haunch, fine as reeds below the knee
b.ball2('legFL1', (.092, .845, .190), (.060, .135, .092)).limb2('legFL1', (.098, .735, .185), (.106, .51, .175), .056, .033, k=.05).ball2('legFL2', (.106, .505, .180), (.036, .044, .038), k=.03).limb2('legFL2', (.106, .49, .175), (.108, .18, .190), .029, .0225, k=.03).limb2('legFL3', (.108, .18, .190), (.110, .09, .215), .026, .033, k=.03)
b.ball2('legBL1', (.088, .875, -.27), (.068, .150, .122)).limb2('legBL1', (.098, .765, -.255), (.110, .585, -.190), .072, .043, k=.05).limb2('legBL2', (.110, .575, -.190), (.112, .355, -.380), .039, .027, k=.035).limb2('legBL3', (.112, .355, -.385), (.113, .10, -.330), .026, .031, k=.025)
for bn, x, z in (('legFL3', .109, .175), ('legBL3', .113, -.350)): b.limb2(bn, (x, .130, z + .010), (x + .004, .205, z - .062), .025, .003, k=.014)
b.cut(plane((0, .062, 0), (0, 1, 0)), .008)
def sock(x, y, z): a = np.arctan2(np.abs(x) - .11, z - np.where(z > -.02, .185, -.355)); return y - (.300 + .045 * np.cos(a * 3))
b.paint(SNOW, *[grow(f, .0035) for _, f in RUFF]).paint(SNOW, field(lambda x, y, z: np.maximum(np.maximum(y - .85, np.abs(x) - .062 + .8 * (z + .04) ** 2), np.abs(z + .04) - .26)), field(sock), ball((0, 1.03, -.52), (.10, .10, .115)))
b.paint(SNOW, field(lambda x, y, z: np.maximum(y - (1.306 + .34 * (.640 - z) - .10 * np.abs(x)), .500 - z)))                       # pale chin and lips
b.paint2(LILAC, ball((.172, 1.440, .392), (.078, .031, .026), rot=(0, 16, 2)), only=field(lambda x, y, z: .345 - z - .32 * (np.abs(x) - .165)))
h = m.shell('hooves', HOOF, k=.012, tris=520, ao=.1, bone='legFL3')
for bn, x, z in (('legFL3', .110, .225), ('legBL3', .113, -.320)):
    for dx in (-.017, .017): h.limb2(bn, (x + dx, .082, z - .005), (x + dx * 1.2, .028, z + .022), .026, .031, k=.008)
h.cut(plane((0, .003, 0), (0, 1, 0)), .006)
nose = m.shell('nose', NOSE, k=.008, tris=140, ao=0, bone='head'); nose.ball('head', (0, 1.316, .682), (.027, .019, .015)).ball('head', (0, 1.306, .682), (.014, .014, .012))
# face: a calm smile, big clear eyes with a single upswept lash
def line(c, n, pts, w, color, lift=.0035, seg=10, bone='head'):
    n = norm(V(*n)); U = norm(np.cross(V(0, 1, 0), n)); W = np.cross(n, U); Q = catmull([(*p, 0) for p in pts], seg)[:, :2]; T = norm(np.gradient(Q, axis=0)); h_ = w * .5 * (.3 + .7 * np.sin(np.linspace(0, np.pi, seg)))[:, None]; O_ = np.c_[-T[:, 1], T[:, 0]] * h_; Q = np.vstack([Q + O_, Q - O_]); P = V(*c) + Q[:, :1] * U + Q[:, 1:] * W + n * .3
    for _ in range(60): P = P - n * np.clip(b.f(P), 0, None)[:, None] * .85
    m.emit('eye', P + n * lift, np.tile(n, (2 * seg, 1)), np.array([t for i in range(seg - 1) for t in ((i, i + seg, i + seg + 1), (i, i + seg + 1, i + 1))]), [color] * (2 * seg), np.ones(2 * seg), [bone], np.ones((2 * seg, 1)))
for s in (1, -1): line((.030 * s, 1.285, .640), (.8 * s, -.15, 1), [(-s * .028, .004), (0, -.002), (s * .032, .003), (s * .056, .018)], .0062, NOSE)
m.height, H_ = 0.75, m.height; m.eyes(b, (.070, 1.392, .500), (.74, .06, 1), .0370, iris='#6C5BD0', style='round', tall=1.20, line='#2D2F5C', look=(-.03, -.02)); m.height = H_   # eye layers sit at a lift that suits the size of this head
for s in (1, -1): m.decal('head', b, (.070 * s, 1.392, .500), (.74 * s, .06, 1), [(s * .028, .031), (s * .046, .041), (s * .066, .047), (s * .056, .034), (s * .040, .018)], '#2D2F5C', rings=1, lift=.0025)
for y, z, r in ((1.000, .010, .020), (1.008, -.090, .024), (1.014, -.200, .026), (1.012, -.310, .022), (.944, -.045, .017), (.950, -.145, .021), (.952, -.255, .021), (.938, -.355, .016)):   # snow dapples
    for s in (1, -1): x = .075 if y > .98 else .110; m.decal('hips' if z < -.05 else 'chest', b, (x * s, y, z), (s * (.75 if y > .98 else 1), 1 if y > .98 else .35, 0), [(math.cos(q) * r * 1.25, math.sin(q) * r) for q in np.linspace(0, 2 * math.pi, 10, endpoint=False)], SNOW, rings=1, lift=.0035, mat='skin')
# icicle beard: one cluster hanging from the chin
for x, z, L, r, dx in ((0, .628, .215, .0215, 0), (.021, .606, .160, .0175, .010), (-.021, .606, .160, .0175, -.010), (.013, .575, .120, .0155, .008), (-.013, .575, .120, .0155, -.008), (.030, .572, .085, .0130, .012), (-.030, .572, .085, .0130, -.012)): m.spike('jaw', (x, 1.284 + (.628 - z) * .10, z), (x + dx, 1.284 - L, z - .020), r, PANE if abs(x) != .013 else ICE, seg=6)
# lancet antlers: outer beam and inner mullion meet at a point; below, two small lights and a rose
O = V(0, 1.462, .385); tilt = -.14
def at(u, v): return (u, O[1] + v, O[2] + tilt * v - .40 * u + .30 * v * v)
a = m.shell('antlers', SNOW, k=.010, tris=1700, ao=.15, bone='head', res=.0062)
def bar(pts, r, n=14): a.tube('head', [at(*p) for p in pts], r, n=n, k=.007); a.tube('head', [mx(at(*p)) for p in pts], r, n=n, k=.007)
OUT = [(.044, -.030), (.110, .035), (.222, .105), (.292, .215), (.300, .340), (.248, .470), (.150, .590)]; INN = [(.098, .025), (.056, .110), (.042, .250), (.052, .385), (.090, .495), (.150, .590)]
bar(OUT, [.029, .027, .024, .022, .019, .016, .011], 20); bar(INN, [.020, .017, .0155, .0145, .013, .011], 15)
bar([(.150, .060), (.166, .160), (.168, .262)], [.0145, .0125, .0125], 7)
bar([(.044, .205), (.066, .268), (.104, .312), (.144, .290), (.168, .240)], [.011] * 5, 10); bar([(.168, .240), (.192, .290), (.232, .314), (.272, .275), (.296, .205)], [.011] * 5, 10)
C0, R0 = (.170, .403), .066; bar([(C0[0] + R0 * math.cos(t), C0[1] + R0 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 13)], [.0125, .0125], 22)
bar([(.150, .590), (.158, .640), (.150, .690)], [.012, .010, .003], 6)
for p, q in (((.245, .125), (.385, .130)), ((.297, .240), (.425, .290)), ((.290, .375), (.400, .465)), ((.225, .505), (.300, .610))): bar([p, ((p[0] + q[0]) / 2 + .016, (p[1] + q[1]) / 2 - .016), q], [.019, .015, .003], 7)
def pane(pts, col):
    for s in (1, -1):
        P = [V(*at(*p)) * V(s, 1, 1) for p in pts]; n = len(P); m.part('head', [p + V(0, 0, .004) for p in P] + [p - V(0, 0, .004) for p in P], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], col, mat='eye')
circ = lambda r, k, a0=0: [(C0[0] + r * math.cos(t + a0), C0[1] + r * math.sin(t + a0)) for t in np.linspace(0, 2 * math.pi, k, endpoint=False)]
pane(circ(R0, 16), LILAC)
pane([(.080, .070), (.152, .062), (.166, .150), (.168, .240), (.144, .290), (.104, .312), (.066, .268), (.044, .205), (.050, .140)], PANE); pane([(.156, .062), (.222, .105), (.275, .175), (.297, .215), (.272, .275), (.232, .314), (.192, .290), (.168, .240), (.166, .150)], ICED)
# a winter mantle: hoar-frosted fur from the crest of the neck over the shoulders, and feathering at the hocks
back = lambda P: np.c_[P[:, 0] * 5, np.full(len(P), -.9), np.full(len(P), -.75)]; fur = ((0, .58), (.36, 1), (.70, .60), (1, .03))
def course(y, z, n, span, L, W, seed, tilt=0., tip=SNOW):
    q = np.radians(np.linspace(-span, span, n)); m.tufts(b, b.hit([(0, y, z)] * n, np.c_[np.sin(q), np.cos(q) + tilt, -.35 * np.cos(q)], .4), back, L, W, ICE, tip=tip, root=ICED, lift=.20, sink=.10, prof=fur, seed=seed)
course(1.22, .345, 5, 100, .19, .085, 1); course(1.10, .300, 6, 108, .22, .100, 2); course(.96, .205, 7, 112, .25, .118, 3); course(.90, .075, 6, 100, .25, .120, 4)
for bn, x, z in (('legFL2', .107, .185), ('legBL3', .113, -.360)):
    for s in (1, -1): name = bn if s > 0 else mirror_name(bn); a_ = np.radians([120, 180, 240]); m.tufts(b, b.hit([(x * s, .285, z)] * 3, np.c_[np.sin(a_), 0 * a_, np.cos(a_)], .1), (0, -1, -.25), .115, .062, SNOW, root=ICE, lift=.32, prof=fur, seed=7, bone=name)
m.swell('chest', (1.30, 1.12, 1.12)).swell('neck', (1.42, 1.0, 1.22)).swell('hips', (1.22, 1.08, 1.04), pivot=(0, .90, -.15)).swell('head', 1.10, whole=True)
for bn, f in (('legFL1', 1.24), ('legFL2', 1.34), ('legFL3', 1.30), ('legBL1', 1.22), ('legBL2', 1.30), ('legBL3', 1.34)): m.swell2(bn, (f, 1, f))
m.save('creatures')
