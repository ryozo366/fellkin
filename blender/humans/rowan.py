import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _base import *; import _base; _base.DROP = .032   # a shorter neck than the default
SKIN, HAIR, HAIRD, HAIRL, TEAL, TEALD, CORD, CREAM, CHARC, CHARD, BOOT, BRASS, CANVAS, STRAP = '#9C6440', '#4A302F', '#1F151D', '#6B443A', '#1C8684', '#135F64', '#8E5230', '#FBF1DC', '#4B4858', '#353242', '#B3753F', '#FFD66B', '#CDA268', '#6E452B'
m = person('rowan', 1.54, skin=SKIN, iris='#6E3A18', brow='#24161C', eye=.0315, mouth='smile', lid=.20, sh=.126, jaw=1.06, tall=1.10, lipcol='#7E4634', blush=.30, brow_kw=dict(th=.0125, arch=.007, tilt=-.13), eye_kw=dict(line='#1C1018', iris_r=.86)); S, k = m.S, m.k
m.face.tris = 1260; m.face.cut(field(lambda x, y, z: np.maximum(z / k + .035, 1.275 - y / k)), .02)   # no triangles wasted under the hair
hands(m).tris = 640
# trousers with rolled cuffs
g = legs(m, CHARC, w=.060, to=.13, flare=.010, tris=520, hip=.126); add2(g, 'legL2', loft([(.128, .077, -.005, .062, .066), (.176, .077, -.006, .063, .067)], .006, k=k), k=.002); g.paint(blend(CHARC, CREAM, .42), plane(S(0, .1775, 0), (0, 1, 0)))
# cream jumper: a V of knit and a rolled neck
j = trunk(m, 'jumper', CREAM, [(.90, .090, .098, .0), (1.00, .100, .098, .0), (1.05, .090, .084, -.002), (1.090, .062, .062, -.004)], tris=230, split=(.80, .95)); j.add(loft([(1.070, 0, -.006, .061, .061), (1.108, 0, -.005, .064, .064), (1.140, 0, -.001, .058, .058)], .013, k=k), 'chest', .010)
# waxed jacket, done up to the chest
rows = [(.592, .172, .142, -.004), (.70, .160, .130, -.004), (.82, .150, .118, -.004), (.95, .153, .114, -.004), (1.03, .140, .100, -.006), (1.078, .102, .082, -.008), (1.108, .070, .068, -.008)]
def coat(name, reg=True):
    c = trunk(m, name, TEAL, rows, tris=1120, r=.012); sleeves(c, m, .045, puff=.004, cuff=.005); skirt(m, c, .72, .59, .45)
    if not reg: m.shells.remove(c)
    return c
yoke = lambda x: .990 - .22 * np.abs(x)   # a straight-cut yoke, highest at the spine
hull = coat('hull', False); c = coat('coat'); vee = lambda y: .010 + .36 * np.clip(y / k - .935, 0, .16)
c.cut(field(lambda x, y, z: np.maximum(np.maximum(np.abs(x) / k - vee(y), .02 - z), .935 - y / k)), .006); c.cut(limb(S(0, 1.070, .008), S(0, 1.3, .008), .080 * k, .076 * k), .006); VENT = .735
c.paint(blend(TEAL, TEALD, .55), field(lambda x, y, z: np.maximum(np.maximum(yoke(x / k) - y / k, z + .004), np.abs(x) - .134 * k))).paint2(CORD, pipe(m.A(.336, .008), m.A(.39, .010), .07, .07))
c.cut(field(lambda x, y, z: np.maximum(np.maximum(np.abs(x) / k - .004 - .20 * np.clip(VENT - y / k, 0, 1), z + .05), y / k - VENT - .008)), .004)   # back vent
vy = [(vee(y * k) + .012, y, .13) for y in (1.090, 1.060, 1.025, .990, .960)]; band(m, hull, [(-x, y, z) for x, y, z in vy] + [(0, .930, .13), (0, .90, .13)], .026, .007, TEALD, 12); band(m, hull, vy + [(0, y, .13) for y in (.925, .86, .78, .69, .600)], [.026, .026, .027, .030, .034, .034, .034, .034], .0075, TEALD, 14)
for y in (.905, .820, .735, .650): stud(m, hull, (0, y, .16), (0, 0, 1), .0072, BRASS, .013)
for sx in (1, -1):   # hem, vent edge, yoke seam
    band(m, hull, [(sx * math.sin(a) * .17, .616, math.cos(a) * .14) for a in np.linspace(.12, math.pi - .165, 7)], .024, .005, TEALD, 10); band(m, hull, [(sx * (.0135 + .20 * max(0, VENT - y)), y, -.15) for y in (VENT, .69, .645, .606)], .012, .005, TEALD, 5)
    band(m, hull, [(sx * x, yoke(x) - .002, -.12 + .5 * max(0, x - .05)) for x in (.001, .05, .09, .130)], .011, .005, CORD, 6)
band(m, hull, [(0, y, -.15) for y in (.978, .90, .82, VENT)], .008, .004, TEALD, 7)   # centre seam
band(m, hull, [(math.sin(a) * .17, .826, math.cos(a) * .14) for a in np.linspace(-2.05, 2.05, 9)], .016, .004, TEALD, 14)
band(m, hull, [(math.sin(a) * .16, .830, math.cos(a) * .13) for a in np.linspace(math.pi - 1.0, math.pi + 1.0, 7)], [.020, .036, .038, .038, .038, .036, .020], .0085, CORD, 12)   # half belt, two buttons
for a in (-.64, .64): stud(m, hull, (math.sin(math.pi + a) * .16, .831, math.cos(math.pi + a) * .13), (math.sin(math.pi + a), 0, math.cos(math.pi + a)), .0100, BRASS, .0145)
patch(m, hull, (-.137, .708, -.075), (-.95, 0, -.62), rrect(.041, .046, .18, 10), .007, blend(TEAL, TEALD, .4)); patch(m, hull, (-.137, .746, -.075), (-.95, 0, -.62), rrect(.046, .020, .22, 10), .013, TEALD); stud(m, hull, (-.137, .736, -.075), (-.95, 0, -.62), .0065, BRASS, .018)   # hip pocket
for sx in (1, -1):
    for (x, y, w, h, n) in ((.088, .905, .032, .030, .45), (.104, .690, .040, .044, .55)):
        if sx > 0 and y > .8: continue   # the satchel strap crosses here
        patch(m, hull, (sx * x, y, .10), (n * sx, 0, 1), rrect(w + .001, h, .18, 10), .007, blend(TEAL, TEALD, .4)); patch(m, hull, (sx * x, y + h * .62, .10), (n * sx, 0, 1), rrect(w + .005, h * .42, .22, 10), .013, TEALD); stud(m, hull, (sx * x, y + h * .42, .10), (n * sx, 0, 1), .0058, BRASS, .018)
collar(m, CORD, y=1.098, rx=.069, rz=.067, cz=-.006, stand=.050, fall=.060, point=.034, spread=.034, gap=.55, dip=.036, th=.013, on=hull)
boots(m, BOOT, sole='#33262B', top=.15, tris=640, laces='#F4E3C0', cap=blend(BOOT, '#4A2418', .4))
# satchel on the back of the left hip: buckled flap, and a brass acorn on a cord
sat = m.shell('bag', CANVAS, k=.006, tris=320, bone='hips', res=.005 * k); R = (0, 31, 4); D = lambda out, y, along: S(.150 + .857 * out + .515 * along, y, -.090 - .515 * out + .857 * along); bx = lambda c, h, r_: rbox(c, [q * k for q in h], r_ * k, R)
sat.add(bx(D(.031, .636, 0), (.031, .078, .094), .017), 'hips').add(bx(D(.036, .678, 0), (.036, .044, .099), .015), 'hips', .002); sat.paint(STRAP, bx(D(.036, .678, 0), (.06, .0455, .115), .012)).paint(blend(CANVAS, STRAP, .55), bx(D(.036, .684, 0), (.06, .0425, .115), .012))
for q in (-.046, .046): m.cube('hips', D(.0725, .654, q), (.0043, .042, .0087), STRAP, R).cube('hips', D(.0765, .638, q), (.0043, .0128, .0148), BRASS, R).cube('hips', D(.0800, .638, q), (.0031, .0067, .0087), STRAP, R)
c0 = V(*D(.050, .712, -.088)); m.bone('dyn_charm', tuple(c0), 'hips'); U = c0 / k; sweep(m, [tuple(U), tuple(U + V(.004, -.022, -.010)), tuple(U + V(.004, -.046, -.012))], .0028, .0028, STRAP, 'dyn_charm', 5, OVAL8[::2]); at = c0 + V(.004, -.050, -.012)
m.lathe('dyn_charm', tuple(at), [(.002, .002), (.0125, -.002), (.0165, -.012), (.0145, -.0165)], CORD, 9); m.lathe('dyn_charm', tuple(at), [(.0140, -.0155), (.0140, -.024), (.0105, -.036), (.003, -.044), (.0005, -.047)], BRASS, 9)
band(m, hull, [(.178, .69, .0), (.150, .78, .08), (.045, .91, .13), (-.055, 1.03, .11), (-.090, 1.085, .02), (-.060, 1.04, -.11), (.02, .90, -.13), (.10, .745, -.14), (.150, .680, -.11)], .027, .0110, STRAP, 20)
# hair: a tall mop of fat springy curls that tips over to one side, short round the ears and nape
C0 = V(*HC) * k; rng = np.random.default_rng(5); T_ = []; LEAN = V(-.030, 0, .012)
def curl(d, size, tube, turns, spin, rise, base):
    """A fat comma of hair: leaves the scalp, swells, and hooks round on itself."""
    d = norm(d); t1 = norm(np.cross(d, V(.2, 1, .1))); t2 = np.cross(d, t1); pts, rad = [], []
    for q in np.linspace(0, 1, 7): a = spin + q * turns * 2 * math.pi; r = size * (1 - .70 * q); pts.append(C0 + (d * (base + rise * math.sin(.30 + 1.9 * q)) + LEAN * max(0, d[1]) + (t1 * math.cos(a) + t2 * math.sin(a)) * r) * k); rad.append(tube * (.80 + .62 * q - .92 * q * q) * k)
    T_.append((pts, rad))
for i, d in enumerate(fib(60)):
    az = abs(math.degrees(math.atan2(d[0], d[2]))); low = .52 if az < 52 else (.28 if az < 68 else (-.06 if az < 100 else -.70 if az > 138 else -.46))
    if d[1] < low: continue
    top = ss(.0, .75, d[1]); s_ = .82 + .30 * top - .26 * ss(.15, .70, -d[1]); curl(d, .036 * s_, .0290 * s_, .78 * (1 if i % 2 else -1), rng.uniform(0, 6.28), .026 + .020 * top, .137 + .010 * top - .014 * ss(.30, .70, -d[1]))
for pts, r in (([(-.020, 1.470, .090), (-.062, 1.478, .140), (-.112, 1.448, .136), (-.128, 1.408, .108), (-.106, 1.394, .112)], .029), ([(.014, 1.474, .096), (-.010, 1.482, .150), (-.056, 1.452, .164), (-.078, 1.414, .150), (-.056, 1.402, .150)], .028), ([(.040, 1.470, .092), (.036, 1.476, .146), (.006, 1.448, .166), (-.014, 1.418, .160), (.006, 1.408, .156)], .025), ([(.060, 1.462, .080), (.084, 1.462, .122), (.098, 1.428, .124), (.092, 1.400, .118), (.076, 1.402, .124)], .025)):
    C = catmull(pts, 7); T_.append(([tuple(q * k) for q in C], [r * (.78 + .72 * t - 1.02 * t * t) * k for t in np.linspace(0, 1, 7)]))   # a swoop of curls clear of the brow
for sx in (1, -1): C = catmull([(.122 * sx, 1.400, .046), (.142 * sx, 1.372, .054), (.140 * sx, 1.332, .048), (.127 * sx, 1.312, .052)], 5); T_.append(([tuple(q * k) for q in C], [r * k for r in (.018, .020, .017, .013, .007)]))
B1, B2, B3 = ball(S(0, 1.352, -.024), [.146 * k, .146 * k, .144 * k]), ball(S(0, 1.284, -.064), [.112 * k, .070 * k, .076 * k]), ball(S(-.012, 1.412, -.004), [.134 * k, .108 * k, .130 * k])
base = lambda P: smax(smin(smin(B1(P), B2(P), .03), B3(P), .02), -np.maximum(-(P[:, 2] / k - .030 - .12 * np.clip(P[:, 1] / k - 1.33, 0, 1)), P[:, 1] / k - (1.430 - 1.2 * (P[:, 0] / k) ** 2)), .01); base.lo, base.hi = B1.lo - .05, B1.hi + .05
m.bone('dyn_mop', S(-.02, 1.455, -.05), 'head'); FLOP = []
for q in (((-.018, 1.482, -.060), (-.050, 1.526, -.080), (-.096, 1.522, -.100), (-.112, 1.484, -.108), (-.090, 1.468, -.112)), ((.020, 1.486, -.070), (.030, 1.530, -.104), (.004, 1.532, -.150), (-.022, 1.498, -.164), (-.010, 1.474, -.156))):
    C = catmull(q, 7); FLOP.append(([tuple(v * k) for v in C], [.027 * (.80 + .70 * t - .98 * t * t) * k for t in np.linspace(0, 1, 7)]))   # two loose curls on the crown, on a spring
h = m.shell('mop', HAIR, k=.006 * k, tris=3560, ao=.32, bone='head', res=.0048 * k); h.add(cluster(T_, .005 * k), 'head').add(cluster(FLOP, .005 * k), 'dyn_mop').add(base, 'head', .012 * k); far = lambda P: np.linalg.norm(P - C0, axis=1) / k; h.shade(lambda x, y, z: .74 + .44 * ss(.148, .200, far(np.c_[x, y, z])))
tips = lambda P: .168 + .010 * np.sin(P[:, 0] / k * 61) * np.sin(P[:, 2] / k * 53) - far(P); h.paint(HAIRL, lambda P: np.maximum(tips(P), 1.372 * k - P[:, 1]))   # sun-warmed on top
m.save('humans')
