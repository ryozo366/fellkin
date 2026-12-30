import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Dot: retired postmistress and birdwatcher. A cloud of white curls, teal bush hat with one long tail feather, giant binoculars, pocketed gilet, stripy socks.
SKIN, CURL, HAT, HATD, HEATH, HEATHD, KHAKI, KHAKID, BREEK, MUST, PLUM, BOOT, INK = '#99664A', '#FAF6F2', '#2E8790', '#236E77', '#A987C4', '#8A69A8', '#E0C083', '#BE9958', '#6A6E45', '#EDB53F', '#7A3E6C', '#75472F', '#2C2A3C'
m = cast('dot', 1.50, SKIN, iris='#5A3522', brow=CURL, eye=.0290, tall=1.10, lid=.10, tilt=-.07, lash=1, mouth='open', mouth_w=.030, blush=.40, age=.75, kh=1.07, girth=1.20, sh=.126, hang=14, lx=.078, jaw=1.06, cheek=1.24, nose=1.20, nose_w=1.0, ears=False, tris=820, brow_kw=dict(th=.0110, w=.033, arch=.013, tilt=-.14, y=1.355)); S, H, R, k, h = m.S, m.H, m.R, m.kb, m.h
paws(m, tris=500); shoe(m, BOOT, sole='#3A2B2A', top=.125, fat=.06, lace=MUST, tris=380)
for q, b in ((1, 'legL2'), (-1, 'legR2')): m.lathe(b, S((m.lx + .004) * q, .115, -.003), [(w * k, y * k) for w, y in ((.046, 0), (.0495, .036), (.052, .072), (.0545, .108), (.056, .144), (.057, .180), (.057, .216), (.054, .240))], [MUST, PLUM], seg=12, smooth_angle=70)
g = legs(m, BREEK, r=(.078, .072, .066), to=.36, tris=420); g.cut(plane(S(0, .335, 0), (0, 1, 0)), .012)
for q, b in ((1, 'legL2'), (-1, 'legR2')): loop(m, b, S((m.lx + .004) * q, .345, .004), (.062 * k, .062 * k), (.010 * k, .017 * k), (0, 0, 0), '#565A36', seg=12, ts=5)
P = fat([(.60, .156, .124), (.70, .152, .120)] + grow(FEM[2:], .008), .036, .020, at=.80); t = top(m, HEATH, P, y0=.69, tris=700); sleeves(t, m, (.054, .051, .046), to=.325); cuff(t, m, .304, .342, .050, HEATHD); loop(m, 'chest', S(0, 1.106, -.002), (.062 * k, .060 * k), (.019 * k, .025 * k), (10, 0, 0), HEATHD, seg=16, ts=6)
slit = lambda y: .010 + .34 * np.clip(y - .915, 0, 1); v = layer(m, t, KHAKI, .012, .655, arm=(.104, .072), front=lambda x, y, z: np.where(z > 0, slit(y) - np.abs(x), -1.), neck=(1.05, .080, .070), tris=560); v.paint(KHAKID, m.bf(lambda x, y, z: y - .680))
for s in (1, -1):
    B.band(m, v, [(s * (slit(y) + .008), y, .16) for y in np.linspace(1.062, .664, 8)], .016, .0035, KHAKID, 10)
    pocket(m, v, S(.084 * s, .748, .16), (.042 * k, .042 * k), KHAKID, n=(.42 * s, 0, 1), t=.009); pocket(m, v, S(.084 * s, .783, .16), (.046 * k, .013 * k), '#A98549', n=(.42 * s, 0, 1), t=.015); button(m, v, S(.084 * s, .778, .17), (.42 * s, 0, 1), .0065 * k, MUST, t=.018)
z0 = .165   # binoculars
for s in (1, -1): m.lathe('chest', S(.046 * s, .922, z0 - .022), [(0, 0), (.022 * k, 0), (.026 * k, .006), (.026 * k, .030 * k), (.033 * k, .046 * k), (.034 * k, .076 * k), (.044 * k, .092 * k), (.044 * k, .118 * k), (.037 * k, .118 * k), (.037 * k, .108 * k), (0, .110 * k)], [INK, INK, INK, INK, INK, INK, MUST, INK, INK, '#8FD3E8'], seg=14, rot=(74, 0, 0))
m.cube('chest', S(0, .925, z0 + .012), (.026 * k, .013 * k, .028 * k), INK, rot=(-16, 0, 0), bevel=.003)
strap(m, Puff(t, .012), [S(.054, .945, .15), S(.064, 1.00, .13), S(.066, 1.06, .09), S(.066, 1.09, .0), S(0, 1.085, -.08), S(-.066, 1.09, 0), S(-.066, 1.06, .09), S(-.064, 1.00, .13), S(-.054, .945, .15)], .0085 * k, .006 * k, INK, n=23)
# curls: a cloud round the face, resting on the ears
D = [d for d in fib(74) if 1.325 + .118 * d[1] < 1.362 + .27 * (.150 * d[2] - .018) and not (d[2] > .36 and -.95 < d[1] < .42 and abs(d[0]) < .80)]; C = V(0, 1.325, -.018)
fr = [((x, 1.408 + dy - 1.2 * x * x, .126 - 2.8 * x * x), q) for x, dy, q in ((-.108, -.006, .80), (-.076, .010, .84), (-.040, -.006, .86), (-.002, .012, .84), (.036, -.008, .88), (.074, .008, .84), (.108, -.008, .80))] + [((x, 1.436, .100 - 2.6 * x * x), .9) for x in (-.06, 0, .06)] + [((s * x, y, z), .95) for s in (1, -1) for x, y, z in ((.132, 1.392, .070), (.142, 1.368, .036), (.140, 1.408, .020))]
curls(m, CURL, [((0, 1.345, -.030), (.143, .130, .136)), ((0, 1.270, -.070), (.118, .066, .084)), ((0, 1.436, .036), (.118, .044, .088))], [(C + d * V(.158, .118, .150), .92 + .16 * ((i * 7) % 5) / 4) for i, d in enumerate(D)] + fr, .0330, 1150, lift=.34).cut(field(lambda x, y, z: np.maximum(np.maximum(np.abs(x) - .118, y - 1.366), .030 - z)), .010)
at = hat(m, .246, [(.152, -.008), (.153, .028), (.138, .094), (.106, .112)], (.212, .016, .055), HAT, tilt=-15, band=MUST, under=HATD)
a = np.array(at(math.radians(80), .152, .012)); q = m.kh; m.leaf('head', a, a + V(.105, .215, -.200) * q, .058 * q, '#C4622D', thick=.008, up=(1, 0, .35), shape=.62, n=10, bend=.12, back='#8A3F22'); m.leaf('head', a + V(.016, .034, -.032) * q, a + V(.074, .150, -.140) * q, .022 * q, '#FFE9C2', thick=.0125, up=(1, 0, .35), shape=.6, n=6, bend=.08); blob(m, 'head', a, .015 * q, PLUM, seg=7, rows=5)
m.save('humans')
