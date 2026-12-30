import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _base import *; import _base; _base.DROP = .032   # a shorter neck than the default
HAIR, HAIRD, HAIRL, HAIRH, MUST, MUSTD, CORD, CREAM, TEAL, TEALD, TIGHT, BOOT, BRASS, CANVAS, STRAP = '#9E3C20', '#6A251B', '#BC552E', '#DB7A45', '#EBAA2F', '#C07F1A', '#7B4526', '#FBF1DC', '#1F8E8C', '#17716F', '#3A3550', '#80492B', '#FFD66B', '#CDA268', '#80522F'
m = person('wren', 1.5, skin='#F8D2B2', iris='#9A5A1E', brow='#7A2E1A', eye=.0330, lashes=True, mouth='smile', lid=.17, sh=.122, ear=False, brow_kw=dict(th=.0090, arch=.008, tilt=-.17, y=1.360), eye_kw=dict(iris_r=.86)); S, k = m.S, m.k
m.face.tris = 1160; m.face.cut(field(lambda x, y, z: np.maximum(z / k + .035, 1.262 - y / k)), .02)   # no triangles wasted under the hair
freckles(m, m.face, m.skin, amt=.32)
hands(m).tris = 600; legs(m, TIGHT, w=.049, to=.10, tris=480)
# shorts with turn-ups
sh = m.shell('shorts', TEAL, k=.03, tris=430, bone='hips'); sh.ball('hips', S(0, .745, 0), [.132, .09, .106])
add2(sh, 'legL1', loft([(.555, .077, .006, .080, .086), (.63, .075, .004, .076, .086), (.72, .068, 0, .070, .088)], .008)); add2(sh, 'legL1', loft([(.553, .077, .006, .085, .091), (.582, .077, .006, .084, .090)], .006), k=.002); sh.paint(TEALD, plane(S(0, .584, 0), (0, 1, 0)))
# jumper: only the front that shows, so it can never poke through the coat
j = trunk(m, 'jumper', CREAM, [(.685, .118, .122, -.004), (.74, .116, .114, -.002), (.84, .104, .096, 0), (.97, .104, .092, .0), (1.04, .092, .080, -.002), (1.085, .062, .062, -.004)], tris=250); j.add(loft([(1.070, 0, -.006, .060, .060), (1.108, 0, -.005, .063, .062), (1.142, 0, -.001, .056, .056)], .012), 'chest', .010); skirt(m, j, .72, .60, .45); j.cut(field(lambda x, y, z: np.maximum(z + .02, y - 1.04)), .008); band(m, j, [(math.sin(a) * .1, .700, math.cos(a) * .1) for a in np.linspace(-1.3, 1.3, 7)], .030, .005, blend(CREAM, '#D9B98A', .35), 10)
# waxed jacket
rows = [(.605, .176, .146, -.004), (.70, .162, .132, -.004), (.82, .143, .114, -.004), (.95, .146, .110, -.004), (1.03, .134, .098, -.006), (1.078, .100, .080, -.008), (1.108, .068, .066, -.008)]
def coat(name, reg=True):
    c = trunk(m, name, MUST, rows, tris=1000, r=.012); sleeves(c, m, .043, puff=.004, cuff=.006); skirt(m, c, .72, .60, .45)
    if not reg: m.shells.remove(c)
    return c
yoke = lambda x: .978 + .30 * np.abs(x) - .5 * np.maximum(0, np.abs(x) - .07)   # the storm yoke dips to a point between the shoulders
hull = coat('hull', False); c = coat('coat'); open_ = lambda y: .030 + .035 * np.clip(y - 1.0, 0, 1) + .16 * np.clip(.86 - y, 0, 1)
c.cut(field(lambda x, y, z: np.maximum(np.abs(x) - open_(y), .02 - z)), .006); c.cut(limb(S(0, 1.070, -.004), S(0, 1.3, -.004), .083, .083), .006); c.paint(blend(MUST, MUSTD, .30), field(lambda x, y, z: np.maximum(np.maximum(yoke(x) - y, z + .004), np.abs(x) - .128))).paint2(CORD, pipe(m.A(.334, .008), m.A(.39, .010), .07, .07))
VENT = .735; c.cut(field(lambda x, y, z: np.maximum(np.maximum(np.abs(x) - .004 - .20 * np.clip(VENT - y, 0, 1), z + .05), y - VENT - .008)), .004)   # back vent
for sx in (1, -1):
    band(m, hull, [(sx * (open_(y) + .012), y, .13) for y in np.linspace(1.082, .622, 8)], .022, .006, MUSTD, 12)
    for y in (.985, .90, .815, .73): stud(m, hull, (sx * (open_(y) + .012), y, .16), (0, 0, 1), .0068, BRASS, .012, 6)
    patch(m, hull, (sx * .108, .705, .10), (.55 * sx, 0, 1), rrect(.041, .046, .18, 10), .007, blend(MUST, MUSTD, .38)); patch(m, hull, (sx * .108, .738, .10), (.55 * sx, 0, 1), rrect(.045, .020, .22, 10), .013, MUSTD); stud(m, hull, (sx * .108, .728, .10), (.55 * sx, 0, 1), .006, BRASS, .018)
for sx in (1, -1):   # hem, vent edge, yoke seam
    band(m, hull, [(sx * math.sin(a) * .17, .629, math.cos(a) * .14) for a in np.linspace(.42, math.pi - .155, 7)], .024, .005, MUSTD, 9); band(m, hull, [(sx * (.0135 + .20 * max(0, VENT - y)), y, -.15) for y in (VENT, .69, .645, .618)], .012, .005, MUSTD, 6)
    band(m, hull, [(sx * x, yoke(x) - .002, -.12 + .5 * max(0, x - .05)) for x in (.001, .04, .08, .125)], .010, .0045, MUSTD, 7)
band(m, hull, [(0, y, -.15) for y in (.968, .90, .82, VENT)], .008, .004, MUSTD, 8)   # centre seam
band(m, hull, [(math.sin(a) * .16, .832 + .006 * math.cos(3 * (a - math.pi)), math.cos(a) * .13) for a in np.linspace(math.pi - .98, math.pi + .98, 7)], [.018, .034, .036, .036, .036, .034, .018], .0085, blend(MUSTD, CORD, .30), 14)   # half belt, two buttons
for a in (-.62, .62): stud(m, hull, (math.sin(math.pi + a) * .16, .8335, math.cos(math.pi + a) * .13), (math.sin(math.pi + a), 0, math.cos(math.pi + a)), .0098, BRASS, .0145)
patch(m, hull, (.135, .712, -.075), (.95, 0, -.62), rrect(.040, .044, .18, 10), .007, blend(MUST, MUSTD, .38)); patch(m, hull, (.135, .748, -.075), (.95, 0, -.62), rrect(.044, .020, .22, 10), .013, MUSTD); stud(m, hull, (.135, .738, -.075), (.95, 0, -.62), .0065, BRASS, .018)   # hip pocket
collar(m, CORD, y=1.094, rx=.066, rz=.064, cz=-.006, stand=.040, fall=.056, point=.026, spread=.036, gap=.50, dip=.034, th=.013, on=hull)
# boots, socks
boots(m, BOOT, top=.165, tris=560, laces='#F4E3C0', cuff=blend(BOOT, '#3A1F18', .35)); so = m.shell('socks', CREAM, k=.008, tris=150, bone='legL2'); add2(so, 'legL2', loft([(.155, .077, -.006, .050, .055), (.178, .077, -.006, .053, .058), (.196, .077, -.006, .046, .050)], .010))
# satchel, riding on the back of the right hip so the arm swings free: buckled flap, piped edge, and a chalk charm on a cord
sat = m.shell('bag', CANVAS, k=.006, tris=320, bone='hips', res=.005); R = (0, -31, -4); D = lambda out, y, along: S(-.150 - .857 * out - .515 * along, y, -.092 - .515 * out + .857 * along)
sat.box('hips', D(.031, .646, 0), (.031, .078, .094), .017, R); sat.box('hips', D(.036, .688, 0), (.036, .044, .099), .015, R, k=.002); sat.paint(STRAP, rbox(D(.036, .688, 0), (.06, .0455, .115), .012, R)).paint(blend(CANVAS, STRAP, .55), rbox(D(.036, .694, 0), (.06, .0425, .115), .012, R))
for q in (-.046, .046): m.cube('hips', D(.0725, .664, q), (.0042, .041, .0085), STRAP, R).cube('hips', D(.0765, .648, q), (.0042, .0125, .0145), BRASS, R).cube('hips', D(.0800, .648, q), (.0030, .0065, .0085), STRAP, R)
c0 = V(*D(.050, .722, -.088)); m.bone('dyn_charm', tuple(c0), 'hips'); sweep(m, [tuple(c0), tuple(c0 + V(-.004, -.022, -.010)), tuple(c0 + V(-.004, -.046, -.012))], .0028, .0028, STRAP, 'dyn_charm', 5, OVAL8[::2]); at = c0 + V(-.004, -.064, -.012)
m.lathe('dyn_charm', tuple(at), [(.001, .0065), (.0165, .0065), (.0205, .0035), (.0205, -.0035), (.0165, -.0065), (.001, -.0065)], '#F6F1E4', 14, (0, -31, 90)); swirl = [(math.cos(t) * .0024 * t, math.sin(t) * .0024 * t) for t in np.linspace(.4, 5.6, 7)]; ax, bx = V(-.515, 0, .857), V(0, 1, 0)
for f in (1, -1): sweep(m, [tuple(at + ax * u * f + bx * v + V(-.857, 0, -.515) * .0068 * f) for u, v in swirl], .0021, .0012, '#E0A33A', 'dyn_charm', 8, OVAL8[::2], up=(-.857, 0, -.515))
for q in (-.005, .005): lock(m, [tuple(at + V(0, -.018, 0)), tuple(at + V(q, -.040, -.002)), tuple(at + V(q * 2.2, -.064, 0))], .0085, '#C2304F', bones='dyn_charm', n=5, centre=(0, .6, 0), root=.5, tip=4)
band(m, hull, [(-.178, .70, .0), (-.145, .79, .08), (-.035, .93, .13), (.055, 1.03, .11), (.088, 1.085, .02), (.060, 1.04, -.11), (-.02, .90, -.13), (-.10, .755, -.14), (-.150, .690, -.11)], .027, .0105, STRAP, 20)
# hair: a side-parted bob in clear, curving locks with a bright band round it; two slim plaits are drawn back from the temples into a teal ribbon
scalp(m, blend(HAIR, HAIRD, .55), drop=1.215, tris=320, brow_y=1.440, temple=.050, arc=4.5); G = [(0, HAIRD), (.12, HAIR), (.30, HAIRL), (.40, HAIRH), (.50, HAIRL), (.66, HAIR), (1, HAIRD)]; G2 = [(0, HAIRD), (.34, HAIR), (.55, HAIR), (1, HAIRD)]
nape = m.shell('nape', blend(HAIR, HAIRD, .8), k=.012, tris=260, ao=.3, bone='head'); nape.add(loft([(1.142, 0, -.018, .046, .047), (1.178, 0, -.026, .064, .062), (1.215, 0, -.036, .098, .086), (1.270, 0, -.040, .122, .104), (1.330, 0, -.030, .126, .112)], .010), 'head').cut(field(lambda x, y, z: -.022 - z), .012)   # soft dark hair under the tips, so no bare neck ever shows between them
m.bone2('dyn_sideL', S(.135, 1.30, .03), 'head').bone('dyn_back', S(0, 1.29, -.15), 'head').bone2('dyn_flickL', S(.075, 1.285, -.145), 'head'); px = .040   # px: the parting
L = lambda pts, w, b='head', g=G, **q: lock(m, pts, w, g, bones=b, **q)
wx = lambda az: px * (.2 if az < 0 else .9)
for az, y1, w, r1 in ((180, 1.150, .046, .74), (-146, 1.152, .043, .78), (146, 1.150, .043, .78), (-114, 1.158, .042, .84), (114, 1.158, .042, .84)):   # under layer, tips tucked in to the neck
    L([hp(az, 1.460, 1.0), hp(az, 1.38, 1.09), hp(az, 1.27, 1.12), hp(az, 1.205, 1.04), hp(az, y1, r1)], w, [('head', 0), ('dyn_back', .60)] if abs(az) > 130 else 'head', g=G2, wide=.6, tip=2.6, root=.1, n=7)
for az, da, y1, r1, w, b in ((164, 15, 1.176, .96, .050, 'dyn_back'), (-168, 13, 1.186, 1.00, .046, 'dyn_back'), (-134, 12, 1.168, 1.14, .050, 'dyn_flickR'), (128, -13, 1.166, 1.16, .050, 'dyn_flickL'), (-103, -8, 1.176, .98, .042, None), (100, 8, 1.176, .98, .042, None)):   # over layer: each lock swings as it falls, and the outer pair flicks out
    L([ht(wx(az), -.05, 1.04), hp(az + da * .2, 1.468, 1.06), hp(az + da * .75, 1.385, 1.115), hp(az + da, 1.285, 1.145), hp(az + da * .55, 1.215, 1.09), hp(az - da * .25, y1, r1)], w, [('head', 0), (b, .58)] if b else 'head', wide=.56, tip=2.7, th=.40, n=12)
for az, da, y0, y1, w, b in ((-152, 14, 1.44, 1.232, .023, 'dyn_back'), (147, -12, 1.44, 1.226, .024, 'dyn_back'), (178, 9, 1.35, 1.206, .020, 'dyn_back')):   # loose wisps on top break the outline
    L([hp(az, y0, 1.09), hp(az + da * .6, y0 - .08, 1.165), hp(az + da, y1 + .055, 1.20), hp(az + da * .3, y1, 1.215)], w, [('head', 0), (b, .5)], wide=.5, tip=1.9, root=.15, n=7)
sweep(m, [ht(px, .088, 1.045), ht(px, .045, 1.078), ht(px * .92, .0, 1.088), ht(px * .7, -.045, 1.080)], [.0016, .0034, .0034, .0012], .0022, blend(m.skin, HAIR, .30), 'head', 7, OVAL8[::2])   # the parting
KNOT = hp(180, 1.386, 1.225)
for sx in (1, -1):   # plaits
    P = [hp(70 * sx, 1.432, 1.10), hp(98 * sx, 1.434, 1.165), hp(128 * sx, 1.424, 1.185), hp(156 * sx, 1.404, 1.195), (.012 * sx, KNOT[1], KNOT[2] + .008)]; sweep(m, P, lambda t: (.0145 - .003 * t) * (.70 + .42 * abs(math.sin(t * 9 * math.pi))), lambda t: .0115 * (.72 + .40 * abs(math.sin(t * 9 * math.pi))), [(0, HAIR), (.3, HAIRL), (.6, HAIRH), (1, HAIRL)], 'head', 24, ROUND[:-1], centre=(0, 1.34, -.02))
m.bone('dyn_knot', S(*KNOT), 'head').bone2('dyn_ribL', S(.012, KNOT[1] - .004, KNOT[2] - .012), 'head')
for x, y, w in ((.040, -.100, .023), (.012, -.112, .024), (-.020, -.086, .021)): L([(KNOT[0], KNOT[1] + .004, KNOT[2]), (x * .35, KNOT[1] - .034, KNOT[2] - .026), (x * .9, KNOT[1] + y * .68, KNOT[2] - .020), (x * 1.6 + .012, KNOT[1] + y, KNOT[2] - .048)], w, 'dyn_knot', [(0, HAIRL), (.35, HAIRH), (.7, HAIRL), (1, HAIR)], wide=.42, tip=1.8, root=.35, n=9, centre=(0, 1.36, -.06))   # the tied ends, tossed to one side
RIB, RIBD = '#23A39C', '#17716F'; X = lambda x, y, z: (KNOT[0] + x, KNOT[1] + y, KNOT[2] + z)
m.lathe('head', X(0, 0, -.010), [(.002, .017), (.013, .015), (.0185, .005), (.0185, -.005), (.013, -.015), (.002, -.017)], RIB, 10, (0, 0, 78), 'skin', 50)   # a wrapped ribbon: one drooping loop and two uneven tails, so it never reads as a pair of eyes
sweep(m, [X(-.006, .002, -.020), X(-.034, .006, -.036), X(-.060, -.016, -.030), X(-.062, -.042, -.022), X(-.040, -.036, -.022), X(-.010, -.008, -.018)], [.006, .012, .0135, .012, .0095, .005], .0024, [(0, RIBD), (.25, RIB), (.55, RIB), (1, RIBD)], 'head', 10, SLAB[::2], up=(0, 0, -1))
for b_, e in (('dyn_ribL', ((.010, -.006, -.018), (.034, -.030, -.044), (.052, -.074, -.050), (.076, -.120, -.066))), ('dyn_ribR', ((-.006, -.008, -.018), (-.016, -.046, -.046), (-.014, -.100, -.056), (-.030, -.158, -.068)))): sweep(m, [X(*q) for q in e], [.006, .0115, .0135, .0150], .0022, [(0, RIBD), (.3, RIB), (1, RIB)], b_, 8, SLAB[::2], up=(0, 0, -1))
for sx in (1, -1):   # sides that hug the cheeks and curl in under the jaw
    b = 'dyn_sideL' if sx > 0 else 'dyn_sideR'
    L([ht(px, .02, 1.04), hp(76 * sx, 1.455, 1.08), hp(82 * sx, 1.35, 1.11), hp(80 * sx, 1.25, 1.10), hp(68 * sx, 1.160, .78)], .049, [('head', 0), (b, .6)], wide=.6, tip=3.2, n=10)
    L([ht(px, .05, 1.03), hp(62 * sx, 1.435, 1.05), hp(66 * sx, 1.34, 1.02), hp(64 * sx, 1.26, .97), hp(50 * sx, 1.178, .82)], .037, [('head', 0), (b, .6)], wide=.6, tip=2.8, n=9)
# fringe swept from the parting, stopping just above the brow
L([ht(px + .002, .078, 1.02), (.066, 1.452, .112), (.102, 1.402, .100), (.120, 1.330, .072)], .032, wide=.45, n=9)
for x0, z0, x1, y1, z1, w in ((.034, .060, -.122, 1.336, .070, .040), (.036, .072, -.096, 1.362, .108, .042), (.040, .084, -.046, 1.380, .137, .036)):
    L([ht(x0, z0, 1.03), (x0 * .5 + x1 * .45, 1.468, z0 + .034), (x1 * .90, 1.418, z1 + .006), (x1, y1, z1)], w, wide=.5, tip=2.2, n=10)
for p2, p3, w in (((-.010, 1.520, -.108), (-.044, 1.534, -.150), .022), ((.012, 1.506, -.130), (-.006, 1.512, -.172), .019)): L([ht(.010, .010, 1.00), ht(.006, -.050, 1.04), p2, p3], w, wide=.5, tip=1.5, root=.6, th=.8, n=10, centre=(.05, 1.38, -.08))   # the tuft flicks to one side
# chalk-white hair slides, snug on the fringe
for d in (0, .021): sweep(m, [(-.1330 + d * .1, 1.408 - d, .072), (-.1190, 1.418 - d, .102), (-.098, 1.424 - d, .1235)], .0066, .0050, '#FFF8EA', 'head', 5, OVAL8[::2])
m.save('humans')
