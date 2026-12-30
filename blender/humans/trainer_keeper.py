import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Goalkeeper: violet jersey with lime raglan sleeves, gauntlet gloves twice the size of her hands, a high ponytail of gold-tipped braids, long striped socks.
SKIN, HAIR, VIO, VIOD, LIME, LIMED, INK, WHITE, GOLD = '#8A5740', '#352A42', '#7E5BD0', '#5F3FB0', '#C9E64B', '#A3C22C', '#3A3562', '#FFF9EC', '#F3B83E'
m = cast('trainer_keeper', 1.76, SKIN, iris='#9A6A28', brow='#241C30', eye=.0282, tall=1.08, lid=.20, tilt=.10, lash=2, mouth='smirk', mouth_w=.028, blush=.34, kh=1.05, girth=1.05, sh=.146, lx=.080, hang=13, cheek=1.02, jaw=.98, chin=.003, nose=1.0, tris=820, brow_kw=dict(th=.0125, w=.035, arch=.010, tilt=.10, tiltR=.02, dyR=.007, y=1.362)); S, H, R, k, h = m.S, m.H, m.R, m.kb, m.h
legs(m, SKIN, r=(.066, .050, .042), to=.30, tris=220); shoe(m, WHITE, sole=INK, top=.09, toe=VIO, lace=LIME, tris=380)
for q, b in ((1, 'legL2'), (-1, 'legR2')): m.lathe(b, S((m.lx + .004) * q, .072, .000), [(w * k, y * k) for w, y in ((.038, 0), (.041, .05), (.052, .15), (.057, .215), (.057, .234), (.0575, .251), (.0575, .268), (.063, .272), (.066, .306), (.055, .310))], [VIO, VIO, VIO, LIME, VIO, LIME, VIO, VIOD, VIOD], seg=11, smooth_angle=60)
sh = m.shell('shorts', INK, k=.03, tris=300, bone='hips'); sh.ball('hips', S(0, .742, 0), [.130 * k, .085 * k, .102 * k]); B.add2(sh, 'legL1', B.loft([(.500, m.lx + .006, .006, .084, .092), (.60, m.lx + .002, .004, .078, .090), (.72, .070, 0, .074, .090)], .006, k=k)); sh.paint(LIME, m.bf(lambda x, y, z: y - .522)); drape_w(sh)
P = [(.60, .150, .118), (.68, .145, .114), (.77, .132, .104), (.87, .124, .097), (.96, .142, .103, .004)] + MASC[5:]; t = top(m, VIO, P, y0=.672, tris=900); sleeves(t, m, (.058, .054, .044), to=.300); t.paint(VIOD, m.torso(lambda x, y, z: y - .698))
rag = lambda x, y: (np.abs(x) - .060) * .80 - (1.100 - y) * .47; t.paint2(LIME, m.bf(lambda x, y, z: np.maximum(-rag(x, y), -(y - .945 + (np.abs(x) - .15) * .9)))); t.paint2(VIO, m.bf(lambda x, y, z: np.maximum(.225 - m.arm_d(x, y, z), -m.armhole(x, y))))   # raglan sleeves, violet forearms
for s in (1, -1): B.band(m, drape_w(t), [(s * x, y, z) for x, y, z in ((.062, 1.095, .06), (.092, 1.045, .10), (.118, 1.000, .11), (.140, .962, .08))], .0075, .003, WHITE, 8)
collar(m, t, WHITE, r=(.049, .056, .072), y=(1.098, 1.128, 1.088), gap=9, point=.016)
back = Puff(t, .001); strap(m, back, [S(0, y, -.13) for y in np.linspace(.99, .84, 6)], .017 * k, .005 * k, WHITE, n=6); strap(m, back, [S(-.045, .842, -.13), S(0, .842, -.13), S(.045, .842, -.13)], .013 * k, .005 * k, WHITE, n=5); strap(m, back, [S(.0, .985, -.13), S(.022, .968, -.13), S(.038, .950, -.13)], .011 * k, .005 * k, WHITE, n=5)
B.patch(m, t, (.074, .985, .1), (.25, 0, 1), [(-.024, .024), (0, .029), (.024, .024), (.025, -.004), (.014, -.024), (0, -.033), (-.014, -.024), (-.025, -.004)], .006, GOLD, 1); B.patch(m, t, (.074, .985, .1), (.25, 0, 1), [(0, .017), (.012, .004), (0, -.020), (-.012, .004)], .010, VIOD, 1)
# gloves
g = m.shell('gloves', LIME, k=.012 * k, tris=760, bone='handL', ao=.25); A = m.A; r = (0, 0, SCULPT)
g.limb2('armL2', A(.312, .006), A(.372, .010), .052 * k, .043 * k).ball2('handL', A(.428, .010), [.037 * k, .062 * k, .060 * k], rot=r)
for z, ln in ((-.034, .512), (-.010, .530), (.015, .524), (.038, .505)): g.limb2('handL', A(.448, z * .9 + .004), A(ln, z * 1.25 + .004, -.006), .0208 * k, .0180 * k, k=.004 * k)
g.limb2('handL', A(.405, .048), A(.455, .086), .0220 * k, .0190 * k, k=.008 * k); g.cut(m.bf(lambda x, y, z: np.where(m.armhole(x, y) > 0, m.arm_d(x, y, z) - .324, 1)), .006 * k); g.paint2(WHITE, m.bf(lambda x, y, z: np.maximum(np.maximum(.395 - m.arm_d(x, y, z), -m.armhole(x, y)), .72 * (np.abs(x) - m.sh) + .69 * (y - m.sy) - 0)))
for q, B_ in ((1, 'armL2'), (-1, 'armR2')): loop(m, B_, V(*A(.334, .008)) * V(q, 1, 1), (.047 * k, .047 * k), (.0065 * k, .017 * k), (0, 0, SCULPT * q), VIOD, seg=14, ts=5)
# hair: cornrows drawn back into a high ponytail of braids
GP = (0, 1.470, -.100); cr = crop(m, HAIR, .001, 17, .0125, GP, temple=.040, brow=1.432, arc=1.5, side=-.002, nape=1.234, tris=780, lo=.05); headband(m, 1.398, .026, .0165, .0060, LIME, 1.045, 18)
loop(m, 'head', h.w((0, 1.472, -.116)), (.030 * h.q, .030 * h.q), (.013 * h.q, .015 * h.q), (-52, 0, 0), GOLD, seg=12, ts=5)
m.bone('dyn_h1', tuple(h.w((0, 1.482, -.130))), 'head').bone('dyn_h2', tuple(h.w((0, 1.424, -.216))), 'dyn_h1').bone('dyn_h3', tuple(h.w((0, 1.290, -.246))), 'dyn_h2'); rope = lambda r: (lambda u: r * (1 - .28 * u) * (1 + .24 * math.sin(u * 30)))
for x, y1, z1, r in ((-.066, 1.146, -.232, .0215), (-.036, 1.108, -.254, .0225), (-.004, 1.124, -.276, .0235), (.032, 1.102, -.256, .0225), (.064, 1.142, -.232, .0215)):
    B.sweep(h, [(x * .15, 1.466, -.104), (x * .50, 1.496, -.168), (x * .95, 1.434, -.232 - .010 * (abs(x) < .02)), (x * 1.12, 1.300, z1 - .010), (x * 1.08, y1, z1)], rope(r), rope(r), [(0, '#231B30'), (.25, HAIR), (.5, '#54456A'), (.8, HAIR), (1, HAIR)], [('head', 0), ('dyn_h1', .10), ('dyn_h2', .40), ('dyn_h3', .70)], 15, ROUND[:6], centre=(0, 1.33, -.12)); blob(m, 'dyn_h3', h.w((x * 1.08, y1 + .004, z1)), [.0185 * h.q, .0160 * h.q, .0185 * h.q], GOLD, seg=6, rows=4)
m.save('humans')
