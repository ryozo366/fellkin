import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _base import *; import _base; _base.DROP = .028   # a shorter neck than the default
SKIN, HAIR, HAIRD, HAIRL, OLIVE, OLIVED, CORD, CREAM, RED, REDD, TWEED, CHALK, BRASS = '#F2C8AC', '#C4C8D8', '#878BA6', '#EEF0F7', '#76803F', '#57602E', '#5B4028', '#FBF1DC', '#CB3630', '#8E2230', '#6B5344', '#FFFFFA', '#FFD66B'
m = person('penhallow', 1.60, skin=SKIN, iris='#3B8096', brow='#9599B0', eye=.0285, mouth='open', lid=.20, sh=.130, head=.95, jaw=.96, cheek=1.12, chin=.007, nose=1.5, tall=1.06, blush=.50, brow_kw=dict(th=.0110, arch=.010, y=1.374, tilt=-.16), eye_kw=dict(iris_r=.85)); S, k = m.S, m.k
m.face.tris = 1700; m.face.cut(field(lambda x, y, z: np.maximum(z / k + .035, 1.285 - y / k)), .02)   # no triangles wasted under the hair
ln = blend(SKIN, m.shade, .75)
for sx in (1, -1):   # a face that has laughed a lot: cheek creases and two crow's feet
    stroke(m, 'head', m.face, (.047 * sx, 1.240, .115), (.35 * sx, 0, 1), [(-.017 * sx, .017), (-.002 * sx, .003), (-.001 * sx, -.013)], [.0012, .0046, .0012], ln, .0016, 9)
    for dy, dx in ((.002, 0), (-.013, -.004)): stroke(m, 'head', m.face, (.106 * sx, 1.292, .075), (1.2 * sx, 0, 1), [(dx * sx, dy), ((.009 + dx) * sx, dy + (.002 if dy > 0 else -.003)), ((.019 + dx) * sx, dy + (.007 if dy > 0 else -.008))], [.0012, .0042, .0012], ln, .0016, 7)
hands(m, tips=CHALK, fist='R').tris = 900; m.cube('handR', mx(m.A(.462, .046, -.026)), [.0065 * k, .0065 * k, .034 * k], CHALK, (0, 0, -46), .002)
legs(m, TWEED, w=.055, to=.28, tris=460); wellies(m, RED, sole='#33262B', top=.325, rim=REDD, shine='#F2685A', tris=860)
# shirt, tweed waistcoat
j = trunk(m, 'shirt', CREAM, [(.70, .118, .118, -.002), (.82, .108, .098, 0), (.97, .108, .096, 0), (1.04, .096, .084, -.002), (1.090, .062, .062, -.004)], tris=360); j.paint(TWEED, field(lambda x, y, z: y / k - 1.0 + 1.2 * np.abs(x / k))); w0 = lambda y: .02
for y in (.94, .87, .80): stud(m, j, (0, y, .13), (0, 0, 1), .0065, BRASS, .006)
# red neckerchief, knotted at the throat
sweep(m, [(math.sin(a) * .062, 1.106 - .020 * (1 + math.cos(a)) / 2, -.006 + math.cos(a) * .062) for a in np.linspace(.0, 2 * math.pi, 13)], [.0135, .0155, .0150, .0155, .0135], [.0125], RED, 'chest', 16, OVAL8, centre=(0, 1.02, -.006)); sweep(m, [(-.014, 1.086, .066), (0, 1.084, .073), (.014, 1.082, .067)], [.011, .0145, .010], [.011, .0135, .010], REDD, 'chest', 5, OVAL8)
for sx, dy in ((1, -.062), (-1, -.050)): m.leaf('chest', S(.004 * sx, 1.082, .072), S(.034 * sx, 1.082 + dy, .098), .036 * k, RED, thick=.0055, up=(0, .2, 1), n=6, shape=.68)
# long wax coat, worn open; the skirt follows the thighs
rows = [(.405, .214, .182, -.006), (.55, .188, .158, -.004), (.70, .170, .142, -.004), (.82, .158, .128, -.002), (.95, .152, .114, -.004), (1.03, .142, .102, -.006), (1.078, .104, .084, -.008), (1.108, .072, .070, -.008)]
def coat(name, reg=True):
    c = trunk(m, name, OLIVE, rows, tris=1380, r=.010); sleeves(c, m, .045, puff=.005, cuff=.006); skirt(m, c, .70, .44, .75)
    if not reg: m.shells.remove(c)
    return c
hull = coat('hull', False); c = coat('coat'); open_ = lambda y: .036 + .55 * np.clip(y - .99, 0, 1) + .20 * np.clip(.86 - y, 0, 1)
c.cut(field(lambda x, y, z: np.maximum(np.abs(x) / k - open_(y / k), .02 - z)), .006); c.cut(limb(S(0, 1.05, -.004), S(0, 1.3, -.004), .068 * k, .072 * k), .006); c.paint2(CORD, pipe(m.A(.334, .008), m.A(.39, .010), .07, .07))
for sx in (1, -1):
    band(m, hull, [(sx * (open_(y) + .012), y, .13) for y in np.linspace(.99, .43, 8)], .022, .006, OLIVED, 12)
    patch(m, hull, (sx * .124, .665, .10), (.6 * sx, 0, 1), rrect(.044, .052, .18, 14), .007, OLIVE); patch(m, hull, (sx * .124, .704, .10), (.6 * sx, 0, 1), rrect(.050, .022, .22, 14), .014, OLIVED); stud(m, hull, (sx * .124, .692, .10), (.6 * sx, 0, 1), .0065, BRASS, .019)
band(m, hull, [(math.sin(a) * .19, .430, math.cos(a) * .16) for a in np.linspace(.78, 2 * math.pi - .78, 13)], .026, .005, OLIVED, 20)
collar(m, CORD, y=1.096, rx=.071, rz=.069, cz=-.006, stand=.036, fall=.058, point=.034, spread=.040, gap=.62, dip=.034, th=.013, on=hull)
fingermarks(m, hull, (.122, .652, .10), (.6, 0, 1), blend(OLIVE, CHALK, .72), .0125); fingermarks(m, hull, (-.150, .560, .10), (-.7, 0, 1), blend(OLIVE, CHALK, .6), .002, -.3, 1.15)   # chalky hand-wipes
def combed(base, C, G, n, amp, lo=.25):
    """Comb a smooth hair volume: n strands run as ridges from the brow to the gather point G, fading out at both ends. Returns (field, 0..1 ridge height)."""
    C, G = V(*C) * k, V(*G) * k; u = norm(G - C); a = norm(np.cross(u, V(1, 0, 0))); b = np.cross(u, a)
    def ridge(P): q = norm(P - C); c = q @ u; ph = np.arctan2(q @ b, q @ a) + .35 * c; return np.abs(np.sin(ph * n / 2)) ** .9, 1 - ss(.80, .96, np.abs(c))
    def f(P): r, w = ridge(P); return base(P) + amp * k * (1 - r) * w
    f.lo, f.hi = base.lo, base.hi; return f, lambda x, y, z: (lambda r, w: 1 - (1 - lo) * .5 * (1 - r) * w)(*ridge(np.c_[x, y, z]))
# silver hair in a soft roll off the brow, every strand combed round to where the long plait begins
E1, E2, E3 = ball(S(0, 1.350, -.018), [.151 * k, .150 * k, .152 * k]), ball(S(.004, 1.286, -.060), [.122 * k, .078 * k, .098 * k]), ball(S(0, 1.436, .048), [.112 * k, .054 * k, .076 * k], (-14, 0, 0)); base = lambda P: smin(smin(E1(P), E2(P), .03 * k), E3(P), .03 * k); base.lo, base.hi = np.minimum(E1.lo, E2.lo), np.maximum(E1.hi, E3.hi)
hf, tint = combed(base, (0, 1.350, -.010), (.034, 1.262, -.150), 18, .013, .1); h = m.shell('hair', HAIRL, k=.01 * k, tris=1300, ao=.28, bone='head', res=.0055 * k); h.add(hf, 'head'); h.shade(tint)
edge = lambda y: np.interp(y, [1.20, 1.285, 1.318, 1.345, 1.44], [-.055, -.040, -.012, .034, .082]); h.cut(field(lambda x, y, z: np.maximum(edge(y / k) - z / k, y / k - (1.424 - .9 * (x / k) ** 2))), .012 * k); h.cut(plane(S(0, 1.226, -.05), (0, 1, .42)), .012 * k)
G = [(0, HAIRD), (.16, HAIR), (.42, HAIRL), (.70, HAIR), (1, HAIRD)]; px = -.032   # a soft side parting: fat waves roll off the brow and back over the ears
for x0, z0, x1, az, y2, w in ((-.020, .108, .046, 50, 1.418, .026), (-.016, .098, .062, 62, 1.420, .030), (-.012, .080, .076, 74, 1.424, .031), (-.010, .056, .080, 86, 1.430, .031), (-.036, .106, -.082, -52, 1.416, .027), (-.042, .086, -.092, -66, 1.420, .030), (-.046, .060, -.098, -80, 1.428, .031)):
    sg = 1 if az > 0 else -1; lock(m, [(x0, 1.446 - 1.2 * x0 * x0, z0), (x1, 1.476 - .7 * abs(x1), z0 + .026), hp(az * 1.10, y2, 1.11), hp(sg * (104 + abs(az) * .1), y2 - .058, 1.11), hp(sg * 142, y2 - .120, 1.02)], w, G, n=10, wide=.5, tip=2.4, root=.35, th=.62)
for sx in (1, -1): lock(m, [hp(58 * sx, 1.392, 1.02), hp(63 * sx, 1.350, 1.05), hp(69 * sx, 1.312, 1.02), hp(62 * sx, 1.272, 1.05)], .0165, [(0, HAIR), (1, HAIRL)], n=8, th=.6)   # loose wisps
# the plait lies on the coat and moves with it: sprung bones would blow it back through her chest as she walks
PL = catmull([(.022, 1.262, -.150), (.062, 1.208, -.128), (.108, 1.150, -.070), (.126, 1.112, .010), (.116, 1.050, .090), (.102, .960, .134), (.092, .870, .148), (.088, .800, .152)], 40); Tn, Nn, Bn = frames(PL, (0, 1.05, -.02)); nL = 18
def wt(t): names, W = chainw([('head', 0), ('chest', .36), ('spine', .84)], np.array([t])); return {b: float(w) for b, w in zip(names, W[0]) if w > .01}
for i in range(nL):   # the plait: fat strands crossing left over right
    t = (i + .5) / nL; q = int(t * 39); s_ = 1 if i % 2 else -1; r = .0225 * (1.02 - .22 * t); p, T1, N1, B1 = PL[q], Tn[q], Nn[q], Bn[q]
    r *= 1.24; sweep(m, [p + B1 * s_ * r * 1.0 - T1 * r * 1.7, p + B1 * s_ * r * .92 + N1 * r * .40 - T1 * r * .5, p + B1 * s_ * r * .35 + N1 * r * .42 + T1 * r * .8, p - B1 * s_ * r * .40 + T1 * r * 1.8], [r * .45, r * .88, r * .86, r * .35], [r * .45, r * .72, r * .70, r * .35], [(0, HAIRD), (.3, HAIR), (.55, HAIRL), (1, HAIR)], wt(t), 5, OVAL8, up=tuple(N1))
e = PL[-1]; sweep(m, [e + V(0, .020, -.002), e + V(0, .004, 0), e - V(0, .012, 0)], [.021, .0275, .021], [.021, .0275, .021], RED, 'spine', 4, OVAL8, up=(0, 0, 1))
for a in (-1, 0, 1): lock(m, [e, e + V(a * .012, -.030, .004), e + V(a * .016, -.062, .0), e + V(a * .008, -.092, -.006)], .015, [(0, HAIRD), (.4, HAIRL), (1, HAIR)], .8, 'spine', 6, (.09, .75, 0))
sweep(m, [(.128, 1.332, .055), (.144, 1.322, -.045)], .0065, .0065, CHALK, 'head', 2, OVAL8[::2])   # spare chalk behind the ear
# big round glasses
for sx in (1, -1):
    c0 = V(.0580 * sx, 1.2915, .1475); n_ = norm(V(.26 * sx, .02, 1)); u = norm(np.cross(V(0, 1, 0), n_)); v = np.cross(n_, u); sweep(m, [c0 + (u * math.cos(a) + v * math.sin(a)) * .0475 for a in np.linspace(0, 2 * math.pi, 21)], .0046, .0052, RED, 'head', 21, ROUND[:6], centre=tuple(c0), raw=True, mat='eye')
    sweep(m, [c0 + u * .0475 * sx + v * .010, (.135 * sx, 1.306, .070), (.143 * sx, 1.304, .002)], .0042, .0042, RED, 'head', 5, OVAL8[::2], mat='eye')
sweep(m, [(-.0125, 1.300, .157), (0, 1.306, .160), (.0125, 1.300, .157)], .0044, .0044, RED, 'head', 4, OVAL8, mat='eye')
m.save('humans')
