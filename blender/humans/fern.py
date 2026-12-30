import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _base import *; import _base; _base.DROP = .034   # a shorter neck than the default
SKIN, HAIR, HAIRD, HAIRL, GREEN, GREEND, CREAM, CORD, CORDD, BOOT, TWEED, TWEEDD, WOOD, IRON, LEAF, LEAFL = '#E3A788', '#B97F3E', '#7A4E28', '#DBA55C', '#2F8049', '#1F5C36', '#FBF3DE', '#8A6442', '#6B4A32', '#5A3B2C', '#7F8A62', '#5F6A48', '#D2A468', '#66707F', '#4FA83D', '#9AD667'
m = person('fern', 1.80, skin=SKIN, iris='#5F7F35', brow='#74441F', eye=.0280, mouth='smile', head=.875, sh=.190, stance=.022, jaw=1.22, cheek=1.10, chin=.004, neck=1.45, lid=.27, tilt=-.07, nose=1.45, tall=1.04, blush=.50, brow_kw=dict(th=.0125, arch=.006, tilt=-.14, y=1.352), eye_kw=dict(iris_r=.86)); S, k = m.S, m.k
m.face.tris = 1700; m.face.cut(field(lambda x, y, z: np.maximum(z / k + .035, 1.295 - y / k)), .02)   # no triangles wasted under the hair
h_ = hands(m, size=1.22); h_.tris = 1100; h_.limb2('armL1', m.A(.150), m.A(.195), .044 * k, .042 * k, k=.02 * k).limb2('armL2', m.A(.195), m.A(.262, .004), .042 * k, .044 * k, k=.02 * k).limb2('armL2', m.A(.262, .004), m.A(.350, .008), .044 * k, .031 * k, k=.03 * k)   # strong bare forearms
# cord trousers, knee patches, belt
g = legs(m, CORD, w=.073, to=.15, flare=.004, tris=760, hip=.150)
for sx in (1, -1): patch(m, g, (.096 * sx, .395, .08), (.12 * sx, 0, 1), rrect(.036, .046, .3, 14), .005, CORDD)
boots(m, BOOT, sole='#2C2226', top=.20, chunky=.013, laces='#E8C98E', cuff=blend(BOOT, '#2A1A18', .4), tris=640)
# hooped rugby shirt; the sleeves are their own shell so the hoops meet at a clean seam
rows = [(.655, .182, .150, .002), (.72, .174, .144, .004), (.82, .164, .134, .006), (.93, .188, .140, .004), (1.01, .202, .130, -.002), (1.056, .190, .108, -.006), (1.088, .134, .086, -.006), (1.118, .076, .070, -.006)]
def body(name, reg=True):
    c = trunk(m, name, GREEN, rows, tris=800, r=.012); skirt(m, c, .77, .655, .45)
    if not reg: m.shells.remove(c)
    return c
hull = body('hull', False); c = body('shirt'); hoops(c, lambda x, y, z: 1.062 - y / k, [(.000 + .062 * i, CREAM if i % 2 == 0 else GREEN) for i in range(7)]); c.paint(CREAM, loft([(1.066, 0, -.006, .112, .110), (1.2, 0, -.006, .112, .110)], .002, k=k), ball(S(0, 1.075, .085), .046 * k))
sl = m.shell('sleeves', GREEN, k=.02 * k, tris=640, bone='armL1', res=.007 * k)
sl.limb2('armL1', m.A(.020), m.A(.105), .050 * k, .060 * k); add2(sl, 'armL1', pipe(m.A(.085), m.A(.196), .059 * k, .055 * k, .006), k=.01 * k); add2(sl, 'armL1', pipe(m.A(.176), m.A(.206), .060 * k, .059 * k, .005), k=.002)
hoops(sl, along_arm(m), [(.004, CREAM), (.066, GREEN), (.128, CREAM), (.176, GREEND)])
band(m, hull, [(0, y, .13) for y in (1.092, 1.04, .990, .945)], .034, .006, CREAM, 6)
for y in (1.02, .975): stud(m, hull, (0, y, .16), (0, 0, 1), .0062, blend(CREAM, '#B58B5A', .5), .011)
collar(m, CREAM, y=1.100, rx=.076, rz=.072, cz=-.006, stand=.026, fall=.034, point=.020, spread=.006, gap=.30, dip=.030, th=.012, on=hull)
shield = [(-.024, .024), (0, .029), (.024, .024), (.025, -.004), (.014, -.024), (0, -.033), (-.014, -.024), (-.025, -.004)]; patch(m, hull, (.086, .945, .1), (.30, 0, 1), shield, .006, '#FFC94A'); patch(m, hull, (.086, .944, .1), (.30, 0, 1), [(0, .019), (.011, .006), (.013, -.008), (0, -.022), (-.013, -.008), (-.011, .006)], .010, GREEND)   # ground crest
# pitch rake slung across the back
a, b = V(-.215, .555, -.170), V(.215, 1.330, -.215); ax = norm(b - a); sd = norm(np.cross(ax, V(0, 0, 1))); sweep(m, [a, b + ax * .012], .0135, .0135, [(0, CORDD), (.03, CORDD), (.05, WOOD), (1, WOOD)], 'chest', 4, OVAL8, up=(0, 0, 1))
sweep(m, [b - sd * .175, b + sd * .175], .013, .013, IRON, 'chest', 3, OVAL8, up=(0, 0, 1))
for i in range(9): q = b + sd * (.166 * (i - 4) / 4); sweep(m, [q, q + V(0, 0, -.018) + ax * .010, q + V(0, 0, -.052) + ax * .006], [.0068, .0062, .0030], [.0068, .0062, .0030], IRON, 'chest', 3, OVAL8[::2], up=tuple(ax))
sweep(m, [b - ax * .10 - sd * .010, b + sd * .070], .0055, .0055, IRON, 'chest', 2, OVAL8[::2]); sweep(m, [b - ax * .10 + sd * .010, b - sd * .070], .0055, .0055, IRON, 'chest', 2, OVAL8[::2])
band(m, hull, [(.160, 1.075, -.06), (.150, 1.065, .05), (.05, .97, .14), (-.09, .83, .14), (-.165, .74, .05), (-.150, .72, -.10)], .030, .006, CORDD, 18); band(m, hull, [(.160, 1.075, -.06), (.120, 1.01, -.13), (.0, .90, -.15), (-.11, .76, -.13), (-.150, .72, -.10)], .030, .006, CORDD, 12)
def combed(base, C, G, n, amp, lo=.4):
    """Comb a smooth hair volume: n strands run as ridges from the brow to the gather point G, fading out at both ends. Returns (field, 0..1 ridge height)."""
    C, G = V(*C) * k, V(*G) * k; u = norm(G - C); a = norm(np.cross(u, V(1, 0, 0))); b = np.cross(u, a)
    def ridge(P): q = norm(P - C); c = q @ u; ph = np.arctan2(q @ b, q @ a) + .35 * c; return np.abs(np.sin(ph * n / 2)) ** .9, 1 - ss(.76, .95, np.abs(c))
    def f(P): r, w = ridge(P); return base(P) + amp * k * (1 - r) * w
    f.lo, f.hi = base.lo, base.hi; return f, lambda x, y, z: (lambda r, w: 1 - (1 - lo) * .5 * (1 - r) * w)(*ridge(np.c_[x, y, z]))
# honey hair, tucked behind the ears and tied in a stubby bunch at the nape
B1, B2 = ball(S(0, 1.345, -.014), [.147 * k, .140 * k, .149 * k]), ball(S(0, 1.278, -.052), [.128 * k, .088 * k, .100 * k]); base = lambda P: smin(B1(P), B2(P), .03 * k); base.lo, base.hi = np.minimum(B1.lo, B2.lo), np.maximum(B1.hi, B2.hi)
hf, tint = combed(base, (0, 1.345, -.010), (0, 1.236, -.136), 15, .012); h = m.shell('hair', HAIR, k=.01 * k, tris=1500, ao=.25, bone='head', res=.0055 * k); h.add(hf, 'head'); h.shade(tint)
edge = lambda y: np.interp(y, [1.20, 1.290, 1.322, 1.345, 1.42], [-.050, -.040, -.016, .040, .080]); h.cut(field(lambda x, y, z: np.maximum(edge(y / k) - z / k, y / k - 1.425)), .010 * k); h.cut(plane(S(0, 1.224, -.05), (0, 1, -.22)), .012 * k)
G = [(0, HAIRD), (.2, HAIR), (.55, HAIRL), (1, HAIR)]; L = lambda pts, w, b='head', g=G, **q: lock(m, pts, w, g, bones=b, **q); m.bone('dyn_back', S(0, 1.225, -.160), 'head')
for x1, y1, z1, w in ((0, 1.124, -.200, .037), (.040, 1.140, -.186, .033), (-.040, 1.140, -.186, .033), (.018, 1.132, -.166, .030), (-.018, 1.132, -.166, .030)): L([(x1 * .1, 1.240, -.126), (x1 * .7, 1.226, -.164), (x1 * 1.15, 1.172, z1 - .004), (x1, y1, z1)], w, [('head', 0), ('dyn_back', .25)], wide=.55, tip=2.4, root=.45, th=.62, n=8, centre=(0, 1.17, -.17))
sweep(m, [(-.028, 1.230, -.136), (0, 1.236, -.154), (.028, 1.230, -.136)], [.013, .017, .013], [.013, .017, .013], GREEN, 'head', 5, OVAL8, up=(0, 1, 0))
for sx in (1, -1): L([hp(72 * sx, 1.392, 1.0), hp(70 * sx, 1.345, 1.02), hp(74 * sx, 1.300, .99), hp(68 * sx, 1.250, .97)], .019, wide=.45, tip=1.9, th=.5, n=8)
# flat cap: a low wedge pulled down on to a short stiff peak, with a sprig of hawthorn
cp = m.shell('cap', TWEED, k=.024 * k, tris=760, bone='head', ao=.22); cp.ball('head', S(0, 1.436, -.030), [.168 * k, .052 * k, .172 * k], (8, 0, 0)).ball('head', S(0, 1.440, .050), [.142 * k, .034 * k, .104 * k], (16, 0, 0), k=.03 * k).ball('head', S(0, 1.408, -.030), [.156 * k, .036 * k, .158 * k], (4, 0, 0), k=.02 * k)
cp.cut(ball(S(0, 1.336, -.020), [.139 * k, .085 * k, .142 * k]), .01); br = m.shell('peak', TWEEDD, k=.01 * k, tris=300, bone='head', ao=.1); br.ball('head', S(0, 1.413, .116), [.112 * k, .0135 * k, .072 * k], (17, 0, 0)); br.cut(ball(S(0, 1.336, -.020), [.137 * k, .085 * k, .140 * k]), .006)
band(m, cp, [(0, 1.47, .15), (0, 1.50, .08), (0, 1.51, 0), (0, 1.50, -.09), (0, 1.45, -.18)], .010, .003, TWEEDD, 12); stud(m, cp, (0, 1.475, -.02), (0, 1, .02), .014, TWEEDD, .009, 10)
q0 = V(.146, 1.434, .064)
for tip, w, col in (((.196, 1.520, .040), .040, LEAF), ((.232, 1.468, .058), .040, LEAFL), ((.176, 1.500, .110), .034, LEAFL), ((.206, 1.440, .100), .032, LEAF)): m.leaf('head', S(*q0), S(*tip), w * k, col, thick=.006, up=(.6, .2, .8), n=8, shape=.6, bend=.06)
for x, y, z in ((.172, 1.462, .092), (.184, 1.486, .066), (.196, 1.452, .080)): sp = m.shell(f'bud{x}', '#FFFDF4', k=.003, tris=96, bone='head', ao=0); sp.ball('head', S(x, y, z), .0125 * k)
m.save('humans')
