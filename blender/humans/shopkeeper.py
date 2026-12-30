import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Provisions shopkeeper: broad and beaming, polished crown with silver tufts, a big silver beard, brick-and-cream striped apron, round brass specs, pencil behind the ear.
SKIN, SILV, SKY, SKYD, BRICK, BRICKD, CREAM, CHAR, SHOE, BRASS = '#8A5638', '#E6E3EC', '#9CC6E3', '#7FAED0', '#C6503E', '#96342A', '#FFF1D6', '#4C4A6E', '#4A3030', '#F0BE4C'
m = cast('shopkeeper', 1.70, SKIN, iris='#5A331E', brow=SILV, eye=.0275, tall=1.10, lid=.10, tilt=-.06, mouth=None, blush=.34, kh=1.10, girth=1.20, sh=.142, lx=.081, hang=17, jaw=1.12, cheek=1.20, nose=1.55, nose_w=1.35, bald=True, tris=900, brow_kw=dict(th=.0150, w=.036, arch=.010, tilt=-.08, y=1.374)); S, H, k, h = m.S, m.H, m.kb, m.h
paws(m, fore=.18, size=1.06, tris=560); shoe(m, SHOE); trews(m, CHAR, .074, .060, .056, .056, tris=480, turn='#3A3858')
P = fat(MASC, .112, .034, at=.82, sp=.145); t = top(m, SKY, P, y0=.70, tris=820); sleeves(t, m, (.058, .058, .052), to=.225); cuff(t, m, .196, .232, .058, SKYD); collar(m, t, '#FFFFFF', r=(.050, .058, .086), y=(1.098, 1.136, 1.082), gap=12, point=.026); bowtie(m, t, BRICK, BRICKD, (0, 1.066, .1), .046)
AP = [(.30, .176, .120, .012), (.50, .174, .130, .018), (.66, .168, .146, .030)] + [p for p in P if p[0] > .73]; st = lambda i, j: BRICK if i % 2 else CREAM
panel(m, AP, .385, .835, (.176, .164), 13, 7, lambda i, j: BRICK if j == 0 else st(i, j), d=.012); panel(m, AP, .82, 1.005, (.098, .082), 7, 4, lambda i, j: BRICK if j == 3 else st(i, j), d=.012, wfn=shell_w(t)); belt(m, P, .806, .844, BRICK, d=.014)
panel(m, AP, .575, .665, (.070, .074), 4, 3, lambda i, j: BRICKD if j == 2 else BRICK, d=.021)
strap(m, Puff(t, .006), [S(.074, .990, .13), S(.078, 1.05, .10), S(.078, 1.088, .02), S(.040, 1.085, -.075), S(-.040, 1.085, -.075), S(-.078, 1.088, .02), S(-.078, 1.05, .10), S(-.074, .990, .13)], .012 * k, .005 * k, BRICK, n=23)
tied(m, around(m, P, .826, 180, .016 * k), .092, BRICK, BRICKD)
# beard, then the smile laid over it
bd = chinbeard(m, SILV, drop=.034, wide=.104, full=.006, tache=.0150, curl=.006, tris=700); B.mouths(h, bd, 'open', y=1.2205, w=.0285, lip=None)
# silver tufts brushed back above the ears and round the nape
L = comb(m, shades(SILV, .32, .0)); u = h.shell('fringe', blend(SILV, '#6A6384', .22), k=.02, tris=260, ao=.2); u.ball('head', (0, 1.326, -.010), (.1405, .140, .1415)); u.cut(field(lambda x, y, z: np.maximum(np.maximum(y - 1.338, 1.236 - y), z - .012) * -1), .010)
for s in (1, -1):
    for a0, y0, a1, y1, a2, y2, r2, w in ((72, 1.352, 90, 1.352, 112, 1.334, 1.17, .019), (74, 1.330, 98, 1.322, 124, 1.300, 1.19, .021), (100, 1.352, 122, 1.346, 146, 1.322, 1.13, .021), (106, 1.312, 128, 1.292, 150, 1.262, 1.13, .023), (134, 1.350, 154, 1.336, 176, 1.300, 1.09, .023), (142, 1.300, 160, 1.272, 176, 1.240, 1.06, .024)): L([hp(a0 * s, y0, .97), hp(a1 * s, y1, 1.05), hp((a1 + a2) / 2 * s, (y1 + y2) / 2, r2), hp(a2 * s, y2, r2 * .97)], w, wide=.5, tip=2.0, th=.55, n=7, root=.12)
for s in (1, -1): c = H(.0585 * s, .1185, .1515); ring(m, 'head', c, (.28 * s, .03, 1), .0405 * m.kh, .0034 * m.kh, BRASS, seg=18, ts=5); pipe(m, 'head', [H(.0965 * s, .124, .137), H(.128 * s, .134, .078), H(.147 * s, .140, -.004)], .0030 * m.kh, BRASS, n=5, ts=4)
pipe(m, 'head', [H(-.0185, .124, .1615), H(0, .129, .1645), H(.0185, .124, .1615)], .0032 * m.kh, BRASS, n=5, ts=4)
pipe(m, 'head', [H(.1530, .150, -.075), H(.1500, .170, .060)], .0072 * m.kh, '#F4C542', n=2, smooth=False); pipe(m, 'head', [H(.1500, .170, .060), H(.1495, .1735, .083)], [.0072 * m.kh, .001], '#F3D9B0', n=2, smooth=False); blob(m, 'head', H(.1531, .149, -.081), .0078 * m.kh, '#E77F86', seg=6, rows=4)
m.save('humans')
