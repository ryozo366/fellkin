import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _base import *; import _base; _base.DROP = .022
def grin(m, s, kind, lip=None, w=.031, skew=.0050):
    """Wide lopsided grin: the corner on his left climbs, with a dimple."""
    c, n = (.004, 1.2235, .115), (0, -.04, 1); T = np.linspace(-1, 1, 13); up = lambda t: .0090 * (t * t - .5) + skew * t; dp = lambda t, d: d * max(0, 1 - t * t) ** .62
    blob(m, 'mouth', s, c, n, [(w * t, up(t)) for t in T] + [(w * t * .99, up(t) - dp(t, .0185)) for t in T[::-1][1:-1]], '#5A1A26', .0016, 2)
    ink(m, 'mouth', s, c, n, [(w * t * .93, up(t * .93) - .0004) for t in T] + [(w * t * .93, up(t * .93) - .0006 - dp(t, .0125)) for t in T], [q for i in range(12) for q in ((i, i + 1, 14 + i), (i, 14 + i, 13 + i))], '#FFF8EE', .0024)
    stroke(m, 'mouth', s, c, n, [(w * t * 1.05, up(t * 1.05)) for t in np.linspace(1, -1, 7)], [.0014, .0040, .0044, .0040, .0014], '#2A0F14', .0030, 16)
    stroke(m, 'head', s, c, n, [(w * 1.20, up(1.1) - .003), (w * 1.34, up(1.1) + .005), (w * 1.24, up(1.1) + .013)], [.001, .0034, .001], '#3A1C15', .0014, 7)
_base.mouths = grin
SKIN, HAIR, COP, NAVY, NAVYD, NAVYL, ORANGE, CREAM, SOLE = '#6A412E', '#261C22', '#D8712F', '#2B3A70', '#1D2850', '#43549A', '#F0762A', '#FFF3DC', '#FFFDF6'
m = person('jory', 1.70, skin=SKIN, iris='#6A3A16', brow='#1A1014', eye=.0305, mouth='grin', lid=.27, tilt=.09, sh=.126, jaw=1.0, chin=.004, head=.87, leg=1.16, tall=1.08, lipcol='#4A2A20', blush=.22, nose=1.12, brow_kw=dict(th=.0125, arch=.006, tilt=.03, tiltR=-.04, dyR=.013), eye_kw=dict(line='#150C12', crease='#4A2B1F', iris_r=.86)); S, k = m.S, m.k; _base.mouths = mouths
m.face.tris = 1500
hands(m).tris = 760
# tracksuit bottoms, tapered, with a side stripe
g = legs(m, NAVY, w=.056, to=.082, flare=.013, tris=560, hip=.118); g.paint(NAVYD, plane(S(0, .106, 0), (0, 1, 0)))
for sx in (1, -1): band(m, g, [(.15 * sx, y, .0) for y in (.70, .60, .50, .40, .30, .20, .112)], .019, .0022, CREAM, 11)
# zip top
rows = [(.690, .126, .104, -.002), (.735, .134, .110, -.002), (.82, .130, .102, -.002), (.95, .140, .102, -.004), (1.03, .132, .094, -.006), (1.078, .098, .078, -.008), (1.110, .066, .064, -.008)]
c = trunk(m, 'top', NAVY, rows, tris=850, r=.010); hull = trunk(m, 'hull', NAVY, rows); m.shells.remove(hull); c.add(loft([(1.075, 0, -.008, .066, .064), (1.125, 0, -.006, .062, .062)], .008, k=k), 'chest', .008)

chev = lambda y, n=16: [(math.sin(a) * .2, y + .040 * abs(math.sin(a)), math.cos(a) * .15) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]
band(m, hull, chev(.975), .044, .0035, ORANGE, 18, closed=True); band(m, hull, chev(.940), .013, .0035, CREAM, 18, closed=True)
sl = m.shell('sleeves', NAVY, k=.02 * k, tris=560, bone='armL1'); sleeves(sl, m, .040, puff=.002, end=.362); add2(sl, 'armL2', pipe(m.A(.338, .008), m.A(.368, .010), .040 * k, .040 * k), k=.002)
sl.paint2(NAVYD, pipe(m.A(.336, .008), m.A(.40, .010), .07, .07))
for sx in (1, -1): band(m, sl, [tuple(V(*A(d, z, .07)) * [sx, 1, 1]) for d, z in ((-.012, 0), (.05, 0), (.12, 0), (.19, .002), (.26, .005), (.330, .008))], .020, .0022, CREAM, 10)
band(m, hull, [(math.sin(a) * .2, .711, math.cos(a) * .15) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)], .036, .005, NAVYD, 20, closed=True)
band(m, hull, [(0, y, .13) for y in np.linspace(1.078, .700, 7)], .012, .006, CREAM, 10)
# trainers
boots(m, SOLE, sole=SOLE, top=.092, laces=ORANGE, tris=620); soles(m, NAVY, h=.010, grow=.03)
bt = m.shells[-1]; F_ = foot_place(dx=m.dx)
for sx in (1, -1):
    for z in (.022, .046): band(m, bt, [(F_(x, y, z + (y - .03) * -.5)[0] * sx, y, F_(x, y, z + (y - .03) * -.5)[2]) for x, y in ((.055, .032), (.050, .055), (.030, .078))], .012, .002, NAVY if z < .03 else ORANGE, 4)
# club scarf: a fat loop and two long tails
stripe = lambda i: ORANGE if (i // 1) % 2 == 0 else CREAM; N_ = 16
ring = lambda y, rx, rz, tilt: [(math.sin(a) * rx, y + tilt * math.cos(a), -.004 + math.cos(a) * rz) for a in np.linspace(-.25, 2 * math.pi + .25, 15)]
sweep(m, ring(1.112, .090, .086, -.020), .031, .026, stripe, 'chest', N_, OVAL8, centre=(0, 1.118, 0)); sweep(m, ring(1.142, .073, .071, .004), .026, .023, stripe, 'chest', N_, OVAL8, centre=(0, 1.146, 0))
m.bone('dyn_b1', S(-.050, 1.095, -.100), 'chest').bone('dyn_b2', S(-.060, .985, -.128), 'dyn_b1').bone('dyn_b3', S(-.064, .875, -.132), 'dyn_b2')
def tail(pts, chain, n, face):
    sweep(m, pts, [.030, .036, .038, .039], [.012, .010, .008, .007], stripe, chain, n, SLAB, up=(0, 0, face)); a, b = V(*pts[-1]), norm(V(*pts[-1]) - V(*pts[-2]))
    for q in (-.030, -.010, .010, .030): p = a + V(q, 0, 0); sweep(m, [tuple(p - b * .004), tuple(p + b * .026), tuple(p + b * .046 + V(q * .12, 0, 0))], [.0085, .0075, .004], [.006, .006, .004], CREAM, chain[-1][0], 3, OVAL8[::2], up=(0, 0, face))
tail([(.046, 1.110, .098), (.056, 1.040, .121), (.062, .955, .126), (.066, .835, .129), (.068, .745, .131)], [('chest', 0), ('spine', .44), ('hips', .80)], 13, 1)   # rides on the jacket: a sprung front tail blows straight through the chest when he runs
tail([(-.040, 1.125, -.088), (-.052, 1.060, -.120), (-.060, .985, -.129), (-.064, .875, -.134), (-.066, .800, -.137)], [('dyn_b1', 0), ('dyn_b2', .38), ('dyn_b3', .70)], 12, -1)
# keeper gloves clipped to the right hip
GL = (0, 48, 0); gl = m.shell('gloves', ORANGE, k=.007 * k, tris=320, ao=.25, bone='hips', res=.0045 * k); m.cube('hips', S(-.112, .722, .088), [.007 * k, .014 * k, .016 * k], CREAM, (0, 48, 0), .003)
for dz, dy, dx in ((.028, 0, .010), (-.026, -.012, -.010)):
    O = lambda x, y, z, dx=dx, dy=dy, dz=dz: S(-.128 + (x + dx) * .669 + (z + dz) * .743, .655 + y + dy, .104 - (x + dx) * .743 + (z + dz) * .669); gl.box('hips', O(0, 0, 0), [.015 * k, .032 * k, .029 * k], .012 * k, GL); gl.box('hips', O(0, .044, 0), [.014 * k, .020 * k, .025 * k], .008 * k, GL, k=.003)
    for i, z in enumerate((-.021, -.007, .007, .021)): gl.limb('hips', O(0, -.025, z), O(-.004, -.068 + abs(z) * .5, z * 1.15), .0095 * k, .0085 * k, k=.003)
gl.paint(CREAM, field(lambda x, y, z: .684 - y / k))
# hair: a dense crop of rope twists tumbling over to his left, dipped in copper, above a soft fade
h = m.shell('fade', blend(HAIR, SKIN, .62), k=.02 * k, tris=520, ao=.15, bone='head'); h.ball('head', S(0, 1.346, -.014), [.141 * k, .142 * k, .143 * k]).ball('head', S(0, 1.290, -.045), [.123 * k, .085 * k, .098 * k], k=.03)
h.cut(field(lambda x, y, z: np.maximum(-(z / k - .034 - .16 * np.clip(y / k - 1.33, 0, 1)), y / k - (1.418 - 1.0 * (x / k) ** 2))), .010); h.cut(plane(S(0, 1.247, 0), (0, 1, .30)), .012)
h.shade(lambda x, y, z: 1 - .80 * ss(1.262, 1.352, (y + .18 * z) / k))
C0 = V(*HC); rng = np.random.default_rng(9); ROOTS, TIPS = [], []; FLOW = V(.62, -.30, .30)
def twist(d, L, flow=FLOW, w=.0150, dip=.66):
    """One short rope twist: springs off the scalp, then flops the way the whole crop falls. The last third is its own field, so the copper edge is crisp."""
    d = norm(d); t1 = norm(np.cross(d, V(.3, .2, 1))); t2 = np.cross(d, t1); ph = rng.uniform(0, 6.28); q = np.linspace(0, 1, 10); an = ph + q * 11
    p = C0 + d * .126 + d * (L * (q - .42 * q * q))[:, None] + np.asarray(flow) * (L * .80 * q * q)[:, None] + (t1 * np.cos(an)[:, None] + t2 * np.sin(an)[:, None]) * .0040; r = w * (1.10 - .30 * q); c = int(dip * 9)
    ROOTS.append(([v * k for v in p[:c + 1]], list(r[:c + 1] * k))); TIPS.append(([v * k for v in p[c:]], list(r[c:] * k)))
for d in fib(104):
    az = math.degrees(math.atan2(d[0], d[2]))
    if d[1] < (.78 if abs(az) < 60 else .40): continue
    up = ss(.40, .95, d[1]); side = V(.10 * np.sign(d[0]), -.55, .05); twist(d + rng.uniform(-.03, .03, 3), (.072 + .040 * up) * rng.uniform(.92, 1.10), FLOW * up + side * (1 - up))
for x, L in ((-.50, .076), (-.25, .088), (.0, .098), (.25, .102), (.50, .090)): twist(V(x, .74 - .3 * x * x, .68), L, (.26, -1.05, .30))   # the front row tips over the brow
tw = m.shell('twists', HAIR, k=.008 * k, tris=2350, ao=.42, bone='head', res=.0040 * k); rf, tf = cluster(ROOTS, .003 * k), cluster(TIPS, .003 * k); tw.add(rf, 'head').add(tf, 'head', .002 * k).ball('head', S(0, 1.374, -.010), [.126 * k, .114 * k, .124 * k]); tw.paint(COP, lambda P: tf(P) - rf(P) + .0004)
m.save('humans')
