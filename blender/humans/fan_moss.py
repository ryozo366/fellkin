import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Mossgate supporter: swept ginger quiff and a beard to match, big belly, huge green-and-cream hooped scarf, wooden football rattle.
SKIN, GING, GINGD, MOSS, MOSSD, DARK, CREAM, JEAN, JEANL, SHOE, WOOD = '#F6CBAA', '#DE7630', '#A94E1E', '#5DA648', '#44863A', '#2F6B3C', '#FFF3D6', '#4D5F8F', '#7F90BE', '#F4F0E8', '#C98B4E'
m = cast('fan_moss', 1.72, SKIN, iris='#3F8F5B', brow=GINGD, eye=.0282, tall=1.12, lid=.10, tilt=-.04, mouth=None, blush=.60, kh=1.09, girth=1.16, sh=.142, lx=.081, hang=16, jaw=1.12, cheek=1.22, nose=1.25, nose_w=1.2, tris=880, brow_kw=dict(th=.0135, w=.036, arch=.010, tilt=-.10, y=1.372)); S, H, k, h = m.S, m.H, m.kb, m.h; B.freckles(h, m.fv, SKIN, amt=.34)
paws(m, fore=.18, size=1.06, fist='L', tris=560); shoe(m, SHOE, sole=DARK, toe='#DCE6D2', lace=DARK); trews(m, JEAN, .074, .060, .056, .056, tris=460, turn=JEANL)
P = fat(MASC, .104, .032, at=.80, sp=.145); t = top(m, MOSS, P, y0=.655, tris=860); sleeves(t, m, (.060, .060, .056), to=.215); cuff(t, m, .196, .226, .061, CREAM); t.paint(CREAM, m.bf(lambda x, y, z: y - .684)); t.paint(DARK, m.bf(lambda x, y, z: y - .671))
pocket(m, t, S(-.080, .985, .14), (.024 * k, .028 * k), CREAM, n=(-.2, 0, 1), t=.006); pocket(m, t, S(-.080, .985, .15), (.014 * k, .017 * k), DARK, n=(-.2, 0, 1), t=.009)
muffler(m, t, CREAM, DARK, r=.034, front=(.060, .75), back=(-.05, .70), w=.042)
bd = chinbeard(m, GING, drop=.032, wide=.106, full=.008, tache=.0150, curl=.008, tris=700); B.mouths(h, bd, 'open', y=1.2205, w=.0285, lip=None)
# quiff: a wave rolled up and back from the brow over short sides
G = shades(GING, .34, .26); L = comb(m, G); crop(m, GING, .003, 26, .0075, (0, 1.270, -.150), temple=.044, brow=1.428, arc=2.0, tris=760, extra=[((.010, 1.462, .034), (.096, .056, .092), (-8, 0, 0))])
for x0, x1, x2, w, up_ in ((-.078, -.090, -.040, .030, -.010), (-.044, -.054, .004, .034, .008), (-.004, -.006, .050, .036, .014), (.038, .048, .094, .033, .006), (.074, .090, .116, .027, -.014)): L([(x0, 1.420 - 2.0 * x0 * x0, .118 - 2.0 * x0 * x0), (x1, 1.462 + up_ * .6, .144 - 2.2 * x1 * x1), (x1 * .6 + x2 * .4, 1.506 + up_, .104 - 1.4 * x1 * x1), (x2, 1.510 + up_ * .5, .036), (x2 * 1.0, 1.488, -.050)], w, wide=.42, tip=3.0, th=.60, n=10, root=.55)
f = grip(m, 'L'); pipe(m, 'handL', [f(0, .004, -.045), f(0, -.004, .040), f(0, -.012, .150)], .0125 * k, '#8A5836', n=4); M = rotm(*f.rot) @ rotm(4, 0, 0); O = V(*f(0, -.012, .135))   # wooden football rattle: frame, tongue, cog
def slab(x0, x1, y0, y1, z0, z1, col): m.part('handL', [O + M @ V(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], col)
slab(-.016, .200, .030, .045, -.030, .030, WOOD); slab(-.016, .200, -.045, -.030, -.030, .030, WOOD); slab(.178, .210, -.048, .048, -.033, .033, DARK); slab(.034, .19, -.006, .006, -.022, .022, '#F0D9A8'); slab(.012, .040, -.030, .030, -.018, .018, '#8A5836'); slab(-.024, -.008, -.048, .048, -.033, .033, '#8A5836')
m.save('humans')
