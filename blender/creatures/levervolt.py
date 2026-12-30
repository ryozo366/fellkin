"""Levervolt: a rangy brown hare up on sprung hocks; a live arc jumps the gap between its two coil-wound aerial ears."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wagfinch import *
BROWN, CREAM, NAVY, CYAN, IRIS, INK = '#B9793F', '#FFF0D6', '#2C3A6B', '#54E3F5', '#1FA9C9', '#1E2747'
m = Model('levervolt', .9, gait='hop', bounce=1.1, stride=1.1, tailWag=1.2, radius=.30, gilded={BROWN: '#CDBBEB', CREAM: '#FFFFFF', NAVY: '#7A3FA0', CYAN: '#FFD24A', IRIS: '#C98A12', INK: '#3B1D52'})
m.bone('hips', (0, .300, -.115)).bone('chest', (0, .330, .050), 'hips').bone('neck', (0, .380, .092), 'chest').bone('head', (0, .440, .130), 'neck').bone('jaw', (0, .434, .222), 'head').bone('tail1', (0, .345, -.215), 'hips')
KNEE, ANKLE, SHO, WRI, PAW = V(.094, .205, -.010), V(.098, .066, -.172), V(.050, .315, .070), V(.053, .150, .088), V(.054, .024, .104)
m.bone2('legL1', (.070, .300, -.120), 'hips').bone2('legL2', tuple(KNEE), 'legL1').bone2('legL3', tuple(ANKLE), 'legL2').bone2('legFL1', tuple(SHO), 'chest').bone2('legFL2', tuple(WRI), 'legFL1')
EB, ED = V(.038, .535, .118), norm(V(.25, 1, -.26)); ear = lambda t, b=0: EB + ED * t + V(.10, 0, -.10) * t * t; TIP = ear(.348)
m.bone2('earL1', tuple(EB), 'head').bone2('earL2', tuple(ear(.165)), 'earL1')
b = fine(m, 'body', BROWN, k=.05, tris=2200, ao=.26, edge=.028)
b.ball('hips', (0, .318, -.125), (.092, .100, .112), rot=(14, 0, 0)).ball('hips', (0, .330, -.030), (.074, .072, .090)).ball('chest', (0, .318, .048), (.078, .092, .082)).tube(['chest', 'neck', 'neck'], [(0, .345, .066), (0, .392, .096), (0, .440, .122)], [.070, .060, .060], n=6)
b.ball('head', (0, .478, .140), (.094, .083, .094)).ball('head', (0, .444, .224), (.046, .038, .060), k=.045)
for a in (-1, 1): b.limb('head', (.070 * a, .444, .138), (.112 * a, .402, .108), .036, .008, k=.030)   # cheek ruff
for x, l in ((0, 1.0), (.034, .8), (-.034, .8)): b.limb('chest', (x, .352, .108), (x * 1.5, .352 - .078 * l, .144), .028, .004, k=.022)   # bib
b.ball2('legL1', (.082, .285, -.112), (.050, .098, .086), rot=(-34, 0, 0), k=.022).limb2('legL1', (.086, .245, -.062), tuple(KNEE + [0, .010, -.004]), .046, .032, k=.03)
b.limb2('legFL1', tuple(SHO), tuple(WRI), .036, .022, k=.04).limb2('legFL2', tuple(WRI), (.054, .050, .094), .022, .022, k=.015).ball2('legFL2', tuple(PAW + [0, 0, .008]), (.028, .025, .036), k=.015)
for dx in (-.015, 0, .015): b.ball2('legFL2', (.054 + dx, .018, .138 + (.005 if dx == 0 else 0)), (.0105, .015, .014), k=.006)
b.ball('tail1', (0, .362, -.232), (.034, .044, .032), rot=(-25, 0, 0), k=.018).cut(plane((0, .002, 0), (0, 1, 0)), .008)
rx, rz = -math.degrees(math.atan2(-ED[2], ED[1])), -math.degrees(math.asin(ED[0]))
blade_ = ball(tuple(ear(.088)), (.034, .112, .0185), (rx, -14, rz)); b.add(blade_, 'earL1', .020).add(mirror(blade_), 'earR1', .020)
b.tube2(['earL1', 'earL2', 'earL2'], [tuple(ear(t)) for t in (.14, .20, .27, .335)], [.017, .014, .012, .010], n=8, k=.02)
def under(x, y, z):   # one clean cream bib running from chin to belly; the forelegs stay brown
    lim = np.interp(z, [-.16, -.08, .02, .07, .13], [.225, .240, .262, .350, .440]); return smax(y - lim, (np.abs(x) - np.interp(y, [.20, .26, .32, .42], [.030, .034, .052, .066])) * .8, .02)
b.paint(CREAM, field(under))
b.paint2(CREAM, field(lambda x, y, z: smax(smin((np.hypot((x - .062) / .050, (y - .484) / .054) - 1) * .050, (np.hypot(x / .074, (y - .426) / .036) - 1) * .045, .02), .125 - z, .01)))
b.paint2(CREAM, lambda P: smax(ball(tuple(ear(.082) + V(0, 0, .012)), (.0215, .088, .030), (rx, -14, rz))(P), (P - ear(.082)) @ V(-.24, -.25, -.94) + .002, .004))
b.paint(CREAM, field(lambda x, y, z: np.maximum(z + .222, .300 - y)))
zig = lambda t, n: 2 * np.abs((t * n) % 2 - 1) - 1
b.paint(NAVY, field(lambda x, y, z: np.maximum(np.maximum(np.abs(x - .020 * zig(z, 17)) - .0125 * np.clip((z + .235) / .10, .35, 1), .345 - y), np.maximum(z - .075, -.215 - z))))   # a bolt of navy down the spine
b.paint2(NAVY, field(lambda x, y, z: np.maximum(np.maximum(np.abs(z + .115 - .016 * zig(y, 26)) - .010 * np.clip((y - .205) / .08, .2, 1), .070 - x), np.maximum(y - .352, .215 - y))))   # and one on each haunch
b.paint(NAVY, field(lambda x, y, z: np.maximum(y - .112 - .014 * np.cos(np.arctan2(np.abs(x) - .054, z - .09) * 3), .02 - z)))
c = fine(m, 'feet', NAVY, k=.022, tris=760, ao=.12, bone='legL3')   # knee cap, piston, and a long hare's foot
c.limb2('legL2', tuple(KNEE), tuple(ANKLE), .015, .014).ball2('legL2', tuple(KNEE + [0, -.006, -.001]), (.0415, .040, .041)).ball2('legL3', tuple(ANKLE), .030).limb2('legL3', tuple(ANKLE + [0, -.020, .006]), (.099, .034, -.050), .032, .028).ball2('legL3', (.099, .032, -.026), (.038, .031, .046))
for dx in (-.021, 0, .021): c.ball2('legL3', (.099 + dx, .022, .012 + (.008 if dx == 0 else 0)), (.0135, .019, .020), k=.007)
c.cut(plane((0, .002, 0), (0, 1, 0)), .008)
for s, q in (('L', 1), ('R', -1)):
    S = lambda p: tuple(np.asarray(p) * [q, 1, 1]); mid = lambda t: S(KNEE + (ANKLE - KNEE) * t)
    coil(m, [f'leg{s}2'], [mid(.12), mid(.32), mid(.5), mid(.68), mid(.90)], [.020, .035, .037, .034, .018], .0118, 3.6, CREAM, seg=10, sides=5)
    coil(m, [f'ear{s}1', f'ear{s}2', f'ear{s}2'], [S(ear(t)) for t in (.165, .205, .245, .285, .322)], [.006, .0280, .0260, .0225, .0170], .0092, 4.4, NAVY, seg=9, sides=5)
    d = norm(ear(.348) - ear(.32)) * [q, 1, 1]; t = V(*S(TIP)); rt = (-math.degrees(math.atan2(-d[2], d[1])), 0, -math.degrees(math.asin(d[0])))
    m.lathe(f'ear{s}2', t - d * .030, [(0, -.010), (.019, -.008), (.021, .004), (.012, .013), (0, .014)], NAVY, seg=12, rot=rt); m.lathe(f'ear{s}2', t, [(0, -.024), (.016, -.018), (.023, 0), (.016, .018), (0, .024)], CYAN, seg=12, rot=rt, mat='glow', smooth_angle=80)
def bolt(pts, w, wt, bones, depth=.006):
    """Flat zigzag of light through pts; wt(x) weights each point between two bones."""
    Q = np.array(pts, float); T = norm(np.gradient(Q, axis=0)); N = np.cross(T, V(0, 0, 1)); W = np.interp(np.linspace(0, 1, len(Q)), np.linspace(0, 1, len(w)), w)[:, None]; P = []; J = []
    for i in range(len(Q)):
        mit = N[i] / max(.55, abs(N[i] @ norm(np.cross(Q[min(i + 1, len(Q) - 1)] - Q[max(i, 1) - (i > 0) * 1 if i == len(Q) - 1 else i], V(0, 0, 1)))))
        for o in (mit * W[i], V(0, 0, depth), -mit * W[i], V(0, 0, -depth)): P.append(Q[i] + o); J.append(wt(Q[i][0]))
    F = [f for i in range(len(Q) - 1) for k in range(4) for a, b_, c_, d in [(i * 4 + k, i * 4 + (k + 1) % 4, i * 4 + 4 + (k + 1) % 4, i * 4 + 4 + k)] for f in ((a, b_, c_), (a, c_, d))]; e = 4 * (len(Q) - 1); F += [(0, 2, 1), (0, 3, 2), (e, e + 1, e + 2), (e, e + 2, e + 3)]
    P = np.array(P); F = np.array(F); C = np.repeat(Q, 4, 0); Nn = norm(P - C); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); bad = np.einsum('ij,ij->i', fn, Nn[F].sum(1)) < 0; F[bad] = F[bad][:, ::-1]; m.emit('glow', P, Nn, F, [CYAN] * len(P), np.ones(len(P)), bones, np.array(J))
X, Y, Z = TIP; two = lambda x: (lambda t: (t * t * (3 - 2 * t), 1 - t * t * (3 - 2 * t)))(np.clip((x + X) / (2 * X), 0, 1))
bolt([(X - .016, Y + .004, Z), (X * .62, Y + .030, Z), (X * .50, Y - .022, Z), (X * .10, Y + .030, Z), (-X * .10, Y - .030, Z), (-X * .50, Y + .022, Z), (-X * .62, Y - .030, Z), (-X + .016, Y - .004, Z)], [.005, .009, .010, .011, .011, .010, .009, .005], two, ['earL2', 'earR2'])   # the arc
for s, q in (('L', 1), ('R', -1)): bolt([(q * (X + .018), Y + .012, Z), (q * (X + .040), Y + .040, Z), (q * (X + .044), Y + .014, Z), (q * (X + .074), Y + .040, Z)], [.006, .009, .008, .001], lambda x: (1,), [f'ear{s}2'])
ns = m.shell('nose', INK, k=.01, tris=160, ao=0, bone='head'); ns.ball('head', (0, .461, .280), (.0180, .0135, .012)).ball('head', (0, .452, .281), (.008, .010, .008))
chops(m, b, CREAM, ball((0, .4140, .234), (.026, .0125, .031)), ball((0, .4215, .243), (.014, .005, .018)))
m.decal('head', b, (0, .432, .276), (0, -.1, 1), [(-.019, .003), (-.009, -.005), (0, .004), (.009, -.005), (.019, .003), (.009, -.010), (0, -.003), (-.009, -.010)], INK, rings=1)
thrifty(m); m.eyes(b, (.063, .486, .216), (.58, .06, .90), .0350, iris=IRIS, style='round', tall=1.2, iris_scale=.88, look=(.0, -.02))
# static has lifted its fur: a cream ruff, and a crest between the ears
ring = lambda y, z, n, lo, hi, dn: (lambda a: b.hit([(0, y, z)] * n, np.c_[np.sin(a), np.full(n, dn), np.cos(a)], .2))(np.radians(np.linspace(lo, hi, n)))
puff = ((0, .60), (.40, 1), (.72, .60), (1, .03))
m.tufts(b, ring(.372, .088, 11, -150, 150, -.1), lambda P: np.c_[P[:, 0] * 9, np.full(len(P), -.75), (P[:, 2] - .088) * 9], .086, .056, CREAM, root='#E7C9A0', lift=.42, prof=puff, seed=2)
m.tufts(b, ring(.340, .078, 9, -128, 128, -.1), lambda P: np.c_[P[:, 0] * 7, np.full(len(P), -1.0), (P[:, 2] - .078) * 7], .094, .062, CREAM, root='#E7C9A0', lift=.34, prof=puff, seed=4)
m.tufts(b, b.hit([(0, .47, .13)] * 3, [(0, 1, -.1), (.22, 1, -.45), (-.22, 1, -.45)], .2), (0, .35, -1), .078, .040, NAVY, tip=NAVY, lift=.75, prof=puff, seed=6)
m.swell('head', 1.20, whole=True).swell2('legL1', (1.22, 1.06, 1.12)).swell('hips', (1.14, 1.10, 1.06)).swell('chest', (1.20, 1.08, 1.10)).swell2('legFL2', (1.25, 1, 1.25)).swell2('earL1', (1.12, 1, 1.12))
m.save('creatures')
