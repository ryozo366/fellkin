import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Patient angler: chest waders on yellow braces, rust roll-neck, droopy pepper moustache, bucket hat stuck with flies, rod and red float over the shoulder.
SKIN, PEPPER, RUST, RUSTD, WADE, WADED, WADEL, YEL, HAT, HATD, WICK, WICKD, STEEL, LEATH = '#DBA27C', '#A39AA6', '#C9603C', '#A3452A', '#6B8A66', '#48624A', '#7F9E78', '#F2BE3E', '#DDD2A8', '#B7A877', '#D9A860', '#B07F3E', '#D8DDE2', '#7A4A2C'
m = cast('trainer_angler', 1.72, SKIN, iris='#5E7F86', brow='#7E7584', eye=.0268, tall=1.08, lid=.22, tilt=-.10, mouth=None, blush=.52, age=.55, kh=1.09, girth=1.13, sh=.140, lx=.081, hang=14, stoop=.008, jaw=1.10, cheek=1.16, chin=.003, long=.004, nose=1.55, nose_w=1.3, bald=True, tris=840, brow_kw=dict(th=.0140, w=.036, arch=.008, tilt=-.16, y=1.362)); S, H, R, k, h = m.S, m.H, m.R, m.kb, m.h
paws(m, size=1.05, tris=500); shoe(m, WADED, sole='#33443A', top=.235, fat=.12, r=.054, rim='#3A5040', tris=440); trews(m, WADE, .080, .066, .058, .044, to=.20, tris=420)
P = fat([(.60, .150, .124), (.70, .146, .120)] + grow(MASC[2:], .006), .040, .012, at=.82); t = top(m, RUST, P, y0=.70, tris=640); sleeves(t, m, (.058, .054, .048), to=.320); cuff(t, m, .298, .340, .054, RUSTD)
for r, y, w in ((.066, 1.104, .024), (.061, 1.132, .018)): loop(m, 'chest', S(0, y, m.hp[2] / k * .6), (r * k, r * .96 * k), (w * k, w * k), (6, 0, 0), RUSTD if y < 1.12 else '#B4502F', seg=16, ts=5)
bib = lambda x, y, z: np.where(z > 0, np.where(y > .90, np.abs(x) - (.100 + .5 * np.clip(.935 - y, 0, 1)), -1.), y - .900); v = layer(m, t, WADE, .014, .665, .990, front=bib, tris=600, k=.006); v.wfn = m.body_w; belt(m, P, .765, .797, WADED, d=.018, t=.005, buckle=STEEL)
B.band(m, v, [(x, .978, .17) for x in (-.086, -.03, .03, .086)], .016, .004, WADED, 7); B.band(m, v, [(math.sin(a) * .2, .845, math.cos(a) * .2) for a in np.linspace(-1.3, 1.3, 9)], .008, .003, WADED, 11)
for s in (1, -1): strap(m, Puff(t, .004), [S(.078 * s, .985, .13), S(.084 * s, 1.04, .10), S(.084 * s, 1.080, 0), S(.060 * s, 1.03, -.10), S(.035 * s, .93, -.11), S(.028 * s, .895, -.115)], .0145 * k, .008 * k, YEL, n=14); button(m, v, S(.076 * s, .968, .15), (0, 0, 1), .0155 * k, STEEL, t=.010 * k)
pocket(m, v, S(0, .905, .16), (.054 * k, .036 * k), WADEL, t=.007); pocket(m, v, S(0, .932, .17), (.057 * k, .012 * k), WADED, t=.012)
c = m.shell('creel', WICK, k=.010, tris=240, bone='hips'); c.box('hips', S(.222, .690, -.050), (.054 * k, .068 * k, .082 * k), .024 * k, rot=(0, 12, 6)); c.paint(WICKD, m.bf(lambda x, y, z: .734 - y)); m.cube('hips', S(.276, .712, -.040), (.006 * k, .022 * k, .011 * k), LEATH, rot=(0, 12, 6), bevel=.003)
strap(m, Puff(t, .015), [S(.172, .765, -.02), S(.125, .86, .10), S(.03, .965, .14), S(-.070, 1.050, .10), S(-.100, 1.078, .0), S(-.050, 1.02, -.10), S(.05, .90, -.125), S(.160, .765, -.08)], .0115 * k, .007 * k, LEATH, n=22)
# grey hair under the hat, and a moustache that has given up arguing with gravity
G = shades(PEPPER, .34, .10); L = comb(m, G); crop(m, PEPPER, .001, 18, .006, (0, 1.250, -.150), temple=.026, brow=1.60, arc=.5, nape=1.226, tris=340, side=-.010)
for s in (1, -1):
    for a0, a1, a2, y1, w in ((72, 84, 100, 1.262, .023), (92, 110, 126, 1.246, .025), (118, 136, 150, 1.232, .027)): L([hp(a0 * s, 1.392, 1.0), hp(a1 * s, 1.335, 1.06), hp((a1 + a2) / 2 * s, 1.290, 1.10), hp(a2 * s, y1, 1.16)], w, wide=.5, tip=2.0, th=.5, n=7)
    B.sweep(h, [(.002 * s, 1.2470, .1330), (.024 * s, 1.2460, .1385), (.050 * s, 1.2320, .1280), (.066 * s, 1.2060, .1100), (.069 * s, 1.1800, .1000)], [.0110, .0175, .0180, .0135, .0030], [.0100, .0145, .0145, .0110, .0030], [(0, '#8A8190'), (.3, '#B9B1BC'), (.75, PEPPER), (1, '#8A8190')], 'head', 10, OVAL8, centre=(0, 1.23, .02))
B.mouths(h, m.fv, 'smile', y=1.2080, w=.022, lip=h.shade)
at = hat(m, .240, [(.150, -.010), (.151, .026), (.140, .086), (.112, .104)], (.202, .036, 0), HAT, tilt=-17, band=WADE, under=HATD, seg=22)
for a, y, cols in ((34, .018, ('#D84B55', '#FFF1D6')), (62, .024, ('#3FA39A', '#F2BE3E')), (-46, .020, ('#F2BE3E', '#6B4FA0'))):
    b = V(*at(math.radians(a), .154, y)); o = V(math.sin(math.radians(a)), .25, math.cos(math.radians(a))); m.leaf('head', b, b + (o * .012 + V(0, .056, 0)) * m.kh, .030 * m.kh, cols[0], thick=.007, up=tuple(o), n=6); m.leaf('head', b, b + (o * .030 + V(.026, .024, 0)) * m.kh, .022 * m.kh, cols[1], thick=.006, up=tuple(o), n=5)
# rod across the back with a red-and-white float swinging from the tip
a, b = V(*S(-.165, .50, -.190)), V(*S(.300, 1.50, -.200)); pipe(m, 'chest', [tuple(a), tuple(a + (b - a) * .28)], .0140, WICK, n=3); pipe(m, 'chest', [tuple(a + (b - a) * .26), tuple(a + (b - a) * .62), tuple(b)], [.0095, .0070, .0042], '#6B3F2C', n=5); D = norm(b - a)
m.lathe('chest', a + (b - a) * .30 + V(0, 0, -.028), [(0, -.020), (.034, -.020), (.034, -.014), (.020, -.011), (.020, .011), (.034, .014), (.034, .020), (0, .020)], ['#AEB9C6', '#AEB9C6', STEEL, '#F2F0E6', STEEL, '#AEB9C6', '#AEB9C6'], seg=12, rot=(90, 0, 0))
m.bone('dyn_l1', tuple(b), 'chest'); m.bone('dyn_l2', tuple(b - V(0, .13, 0)), 'dyn_l1'); pipe(m, 'dyn_l1', [tuple(b), tuple(b - V(0, .14, 0))], .0024, '#F4F0E8', n=2, ts=4, smooth=False); pipe(m, 'dyn_l2', [tuple(b - V(0, .13, 0)), tuple(b - V(0, .24, 0))], .0024, '#F4F0E8', n=2, ts=4, smooth=False)
m.lathe('dyn_l2', b - V(0, .31, 0), [(.004, 0), (.028, .022), (.033, .042), (.028, .062), (.007, .078), (.005, .096)], ['#FFFFFF', '#FFFFFF', '#E0454F', '#E0454F', '#E0454F'], seg=10, smooth_angle=60)
m.save('humans')
