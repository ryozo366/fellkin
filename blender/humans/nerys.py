import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _base import *; import _base; _base.DROP = .030   # a shorter neck than the default
def shout(m, s, kind, lip=None, w=.032):
    """A big quarterdeck grin: open, top teeth, tongue."""
    c, n = (0, 1.2255, .115), (0, -.04, 1); T = np.linspace(-1, 1, 13); up = lambda t: .0100 * (t * t - .5); dp = lambda t, d: d * max(0, 1 - t * t) ** .60
    blob(m, 'mouth', s, c, n, [(w * t, up(t)) for t in T] + [(w * t * .99, up(t) - dp(t, .0225)) for t in T[::-1][1:-1]], '#6E2230', .0016, 2); blob(m, 'mouth', s, c, n, [(math.cos(t) * w * .44, -.0205 + math.sin(t) * .0042) for t in np.linspace(0, 6.2832, 12, endpoint=False)], '#D9626A', .0024, 1)
    ink(m, 'mouth', s, c, n, [(w * t * .92, up(t * .92) - .0004) for t in T] + [(w * t * .92, up(t * .92) - .0006 - dp(t, .0095)) for t in T], [q for i in range(12) for q in ((i, i + 1, 14 + i), (i, 14 + i, 13 + i))], '#FFF8EE', .0026)
    stroke(m, 'mouth', s, c, n, [(w * t * 1.06, up(t * 1.06)) for t in np.linspace(1, -1, 7)], [.0014, .0038, .0042, .0038, .0014], '#5A2320', .0032, 16)
_base.mouths = shout
SKIN, HAIR, HAIRD, HAIRL, WHITE, YEL, YELD, NAVY, NAVYD, RED, REDD, BOOT, SILV, BRASS = '#CF966C', '#2A3A72', '#18224A', '#4A62A6', '#F7F8FC', '#FFCB1F', '#DD9A12', '#29355F', '#1C2546', '#E2472F', '#A82A22', '#F2F4F7', '#DCE6EC', '#FFD66B'
m = person('nerys', 1.70, skin=SKIN, iris='#1F8F88', brow='#1D2850', eye=.0290, mouth='grin', head=.88, sh=.150, stance=.012, jaw=1.10, cheek=1.04, chin=.004, neck=1.18, lid=.26, tilt=.12, nose=1.4, tall=1.02, blush=.45, brow_kw=dict(th=.0135, arch=.007, tilt=.12), eye_kw=dict(flick=1, iris_r=.86)); S, k = m.S, m.k; _base.mouths = mouths
m.face.tris = 1700
hands(m, fist='L', size=1.08).tris = 900
legs(m, NAVY, w=.065, to=.24, tris=560, hip=.136); wellies(m, BOOT, sole=NAVYD, top=.30, rim=NAVY, w=.060, tris=860)
# oilskin jacket
rows = [(.600, .190, .160, -.002), (.70, .176, .146, -.002), (.82, .164, .132, -.002), (.95, .170, .126, -.004), (1.03, .158, .110, -.006), (1.078, .112, .088, -.008), (1.108, .078, .074, -.008)]
def coat(name, reg=True):
    c = trunk(m, name, YEL, rows, tris=1750, r=.012); sleeves(c, m, .050, puff=.004, cuff=.006); skirt(m, c, .72, .59, .55)
    if not reg: m.shells.remove(c)
    return c
hull = coat('hull', False); c = coat('coat'); c.cut(limb(S(0, 1.05, -.004), S(0, 1.3, -.004), .064 * k, .070 * k), .006)
AL = along_arm(m); arm_ = lambda q: field(lambda x, y, z: np.maximum(q - AL(x, y, z), .175 - np.abs(x) / k)); c.paint(SILV, arm_(.236)); c.paint(YEL, arm_(.272)); c.paint(NAVY, arm_(.334))
band(m, hull, [(0, y, .15) for y in (.80, .74, .68, .605)], .040, .008, YELD, 6)
for y in (.755, .665): sweep(m, [tuple(q / k) for q in onto(hull, np.array([S(-.026, y, .17), S(0, y, .17), S(.026, y, .17)])) + V(0, 0, .010)], [.004, .008, .004], [.004, .008, .004], NAVY, 'hips', 5, OVAL8)   # toggles
band(m, hull, [(math.sin(a) * .18, .640, math.cos(a) * .15) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)], .034, .0060, SILV, 26, closed=True)
nk = m.shell('neck_guard', NAVY, k=.01, tris=260, bone='chest'); nk.add(loft([(1.04, 0, -.006, .066, .070), (1.105, 0, -.006, .063, .062), (1.140, 0, -.003, .058, .057)], .010, k=k), 'chest')
hd = m.shell('hood', YEL, k=.03 * k, tris=620, bone='chest', ao=.4); hd.tube('chest', [S(.092, 1.092, .030), S(.108, 1.108, -.045), S(.062, 1.108, -.115), S(0, 1.100, -.138), S(-.062, 1.108, -.115), S(-.108, 1.108, -.045), S(-.092, 1.092, .030)], [q * k for q in (.012, .026, .036, .040, .036, .026, .012)], 14).ball('chest', S(0, 1.058, -.136), [.088 * k, .058 * k, .036 * k])
# lifejacket yoke and belt
lj = m.shell('lifejacket', RED, k=.012 * k, tris=950, bone='chest', ao=.25, res=.0065 * k)
Y_ = [(0, 1.118, -.082), (.056, 1.124, -.056), (.086, 1.106, .006), (.088, 1.050, .082), (.080, .975, .122), (.074, .900, .130), (.072, .850, .130)]
C = catmull(Y_, 13)
for i in range(12):
    w0, w1 = (float(np.interp(q / 12, [0, .3, .5, .75, 1], [.022, .026, .036, .042, .036])) for q in (i, i + 1))
    for sx in (1, -1): p, q = [tuple(v * [sx, 1, 1] * k) for v in (C[i], C[i + 1])]; lj.limb('chest' if C[i][1] > .88 else 'spine', p, q, w0 * k, w1 * k)
lj.cut(plane(S(0, .845, 0), (0, 1, 0)), .012); hsm = lambda P: smax(hull.f(P) - .030 * k, -1 * (hull.f(P) + .01), .01)
lj.cut(field(lambda x, y, z: .034 * k - hull.f(np.c_[x, y, z])), .010)   # pillow-flat against the coat
for sx in (1, -1): patch(m, lj, (.083 * sx, .960, .2), (.12 * sx, 0, 1), rrect(.022, .012, .2, 12), .004, SILV)
band(m, hull, [(math.sin(a) * .18, .835, math.cos(a) * .14) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)], .034, .009, NAVY, 26, closed=True); m.cube('spine', S(0, .835, .148), [.026 * k, .020 * k, .008 * k], SILV, None, .004)
# loudhailer, carried bell-down in the left hand
a_, o_ = V(math.sin(math.radians(46)), -math.cos(math.radians(46)), 0), V(math.cos(math.radians(46)), math.sin(math.radians(46)), 0); f_ = V(0, 0, 1); hc = V(*A(.450, 0, -.018, m.sh)); W_ = 'handL'
sweep(m, [hc - f_ * .036, hc + f_ * .075], .0115, .0125, NAVY, W_, 3, OVAL8, up=tuple(o_)); ax = norm(a_ * .90 + f_ * .38 + o_ * .22); c0 = hc + f_ * .082
prof = [(-.085, .020), (-.080, .030), (-.062, .030), (-.058, .021), (-.010, .024), (.0, .033), (.052, .036), (.060, .038), (.110, .052), (.150, .070), (.172, .086), (.180, .092), (.192, .094), (.193, .085), (.120, .046)]
cl = lambda i: (NAVY if i < 3 else WHITE if i in (3, 4) else RED if i in (5, 6) else WHITE if i < 10 else RED if i < 12 else NAVYD); SEG = [(math.cos(t), math.sin(t)) for t in np.linspace(0, 2 * math.pi, 14, endpoint=False)]
sweep(m, [c0 + ax * q for q, _ in prof], [r for _, r in prof], [r for _, r in prof], cl, W_, 15, SEG, up=tuple(o_), raw=True, angle=40)
# cropped hair, swept up off the brow, one white streak
h = m.shell('crop', blend(HAIR, HAIRD, .5), k=.02 * k, tris=460, ao=.3, bone='head'); h.ball('head', S(0, 1.348, -.014), [.139 * k, .139 * k, .142 * k]).ball('head', S(0, 1.290, -.050), [.121 * k, .085 * k, .095 * k], k=.03)
h.cut(field(lambda x, y, z: np.maximum(-(z / k - .034 - .16 * np.clip(y / k - 1.33, 0, 1)), y / k - (1.420 - 1.0 * (x / k) ** 2))), .010); h.cut(plane(S(0, 1.225, 0), (0, 1, .30)), .012)
G = [(0, HAIRD), (.25, HAIR), (.65, HAIRL), (1, HAIR)]; GW = [(0, SILV), (.4, WHITE), (1, WHITE)]; L = lambda pts, w, g=G, **q: lock(m, pts, w, g, **q)
for x0, lift, side, w, g in ((-.088, .012, -.030, .031, G), (-.058, .022, -.030, .036, G), (-.022, .030, -.026, .038, G), (.016, .034, -.022, .036, GW), (.050, .028, -.012, .036, G), (.082, .016, .006, .031, G)):   # the quiff, laid back over the crown
    z0 = .104 - 3.4 * x0 * x0; y0 = 1.416 - 1.6 * x0 * x0; X = x0 + side; L([(x0, y0, z0), (x0 + side * .2, y0 + .036 + lift * .6, z0 + .020), (x0 + side * .6, y0 + .066 + lift, z0 - .022), ht(X * 1.02, -.030, 1.07), ht(X * 1.02, -.105, 1.05), hp(180 - X * 760, 1.375, 1.04)], w, g, wide=.45, tip=2.2, root=.45, th=.55, n=10)
for x0, w, g in ((-.096, .034, G), (-.052, .036, G), (.040, .036, G), (.084, .034, G), (-.006, .036, GW)): L([ht(x0 * .8, -.060, 1.04), hp(180 - x0 * 640, 1.430, 1.07), hp(180 - x0 * 720, 1.370, 1.08), hp(180 - x0 * 700, 1.292, 1.06)], w, g, wide=.5, tip=1.9, root=.3, th=.5, n=8)
for sx in (1, -1):
    for az, y0, y1, r, w in ((74, 1.430, 1.330, 1.02, .026), (100, 1.430, 1.310, 1.03, .032), (128, 1.420, 1.290, 1.03, .034), (156, 1.400, 1.255, 1.02, .034)): L([hp((az - 8) * sx, y0, 1.0), hp(az * sx, y0 - .035, 1.06), hp((az + 6) * sx, (y0 + y1) / 2, 1.06), hp((az + 15) * sx, y1, r)], w, wide=.45, tip=1.9, root=.4, th=.5, n=7)
for sx in (1, -1): sweep(m, [V(.140 * sx, 1.246, -.006) + V(0, math.sin(t), math.cos(t)) * .012 for t in np.linspace(0, 6.2832, 9)], .0032, .0032, BRASS, 'head', 9, OVAL8[::2], centre=(.140 * sx, 1.246, -.006), raw=True)
m.save('humans')
