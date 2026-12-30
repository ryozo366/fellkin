import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Long-distance walker: a pack taller than her shoulders with a rolled mat on top, knitted ear-warmer, one thick black plait over the shoulder, two-tone anorak, enamel mug.
SKIN, HAIR, CORAL, CORALD, PLUM, KNIT, KNITD, SAND, SANDD, NAVY, PACK, PACKD, MAT, MATD, BOOT, SOCK = '#F0BE94', '#34304C', '#EC6A4E', '#C94F3A', '#5A3D73', '#FFF1DA', '#7FC4BE', '#EBD3A0', '#CDB077', '#3F4775', '#3F7F6E', '#2C5F52', '#8E7BC8', '#6B5AA6', '#8A5836', '#FFF1DA'
m = cast('hiker', 1.68, SKIN, iris='#6B4330', brow='#2B2738', eye=.0282, tall=1.14, lid=.13, tilt=.02, lash=1, mouth='open', mouth_w=.0265, blush=.62, kh=1.07, girth=1.03, lx=.076, cheek=1.12, nose=1.0, tris=680, brow_kw=dict(th=.0095, arch=.009, tilt=-.08, y=1.366)); S, H, k, h = m.S, m.H, m.kb, m.h; B.freckles(h, m.fv, SKIN, amt=.30)
paws(m, tris=480); trews(m, NAVY, .066, .052, .048, .046, to=.15, tris=300); shoe(m, BOOT, sole='#3B2B2B', top=.155, fat=.10, toe='#6E4328', lace='#F4C542', tris=330)
for q, b_ in ((1, 'legL2'), (-1, 'legR2')): loop(m, b_, S((m.lx + .006) * q, .172, -.005), (.050 * k, .053 * k), (.012 * k, .019 * k), (0, 0, 0), SOCK, seg=12, ts=5)
sh = m.shell('shorts', SAND, k=.03, tris=280, bone='hips'); sh.ball('hips', S(0, .735, 0), [.126 * k, .08 * k, .098 * k]); B.add2(sh, 'legL1', B.loft([(.545, m.lx + .004, .005, .080, .086), (.63, m.lx, .003, .076, .086), (.72, .068, 0, .072, .088)], .008, k=k)); B.add2(sh, 'legL1', B.loft([(.540, m.lx + .004, .005, .085, .091), (.572, m.lx + .004, .005, .084, .090)], .005, k=k), k=.002); sh.paint(SANDD, m.bf(lambda x, y, z: y - .5735)); drape_w(sh)
P = grow([(.60, .166, .132), (.70, .143, .113)] + FEM[2:], .010); t = top(m, CORAL, P, y0=.665, tris=620); sleeves(t, m, (.057, .053, .047), to=.325); cuff(t, m, .306, .342, .051, PLUM)
t.paint(PLUM, m.bf(lambda x, y, z: .985 - y)); t.paint(CORALD, m.bf(lambda x, y, z: y - .690))   # plum yoke, coral body
drape_w(t)
loop(m, 'chest', S(0, 1.112, -.002), (.066 * k, .063 * k), (.020 * k, .028 * k), (10, 0, 0), '#6F5089', seg=16, ts=6)
B.band(m, t, [(0, y, .14) for y in (1.09, 1.03, .96, .90, .84)], .013, .005, KNIT, 8); m.leaf('chest', S(0, .842, .150), S(.006, .800, .156), .016 * k, MAT, thick=.005, up=(0, 0, 1), n=5)
pocket(m, t, S(0, .755, .15), (.074 * k, .036 * k), '#D9583F', t=.008); B.band(m, t, [(x, .785, .17) for x in (-.070, -.03, .03, .070)], .012, .012, PLUM, 6)
# the pack
b = m.shell('pack', PACK, k=.03, tris=340, bone='chest'); b.box('chest', S(0, .945, -.195), (.132 * k, .175 * k, .084 * k), .045 * k).box('chest', S(0, 1.130, -.185), (.124 * k, .042 * k, .090 * k), .034 * k, k=.006).box2('chest', S(.146, .87, -.185), (.036 * k, .080 * k, .054 * k), .028 * k, k=.01).box('chest', S(0, .885, -.288), (.086 * k, .076 * k, .032 * k), .026 * k, k=.01); b.paint(PACKD, m.bf(lambda x, y, z: 1.096 - y))
for x in (-.052, .052): pipe(m, 'chest', [S(x, 1.120, -.280), S(x, 1.05, -.286), S(x, .985, -.298)], .0085 * k, '#F4C542', n=4, ts=5); m.cube('chest', S(x, 1.020, -.290), (.012 * k, .010 * k, .008 * k), '#C9D3DC', bevel=.002)
m.lathe('chest', S(-.225, 1.222, -.175), [(.0, 0), (.026 * k, 0), (.026 * k, .004), (.058 * k, .003), (.068 * k, .010), (.068 * k, .45 * k - .010), (.058 * k, .45 * k - .003), (.026 * k, .45 * k - .004), (.026 * k, .45 * k), (0, .45 * k)], [MATD, MATD, '#B9A9E6', MAT, MAT, MAT, '#B9A9E6', MATD, MATD], seg=14, rot=(0, 0, -90))
for x in (-.12, .12): ring(m, 'chest', S(x, 1.222, -.175), (1, 0, 0), .069 * k, .0065 * k, '#5A3A2C', seg=14, ts=4)
for s in (1, -1): strap(m, Puff(t, .002), [S(.064 * s, 1.09, -.08), S(.084 * s, 1.08, .02), S(.090 * s, 1.02, .10), S(.098 * s, .93, .11), S(.125 * s, .845, .06), S(.13 * s, .82, -.03)], .0175 * k, .009 * k, PACKD, n=14)
B.band(m, t, [(x, .955, .17) for x in (-.090, -.04, .04, .090)], .012, .016, '#F4C542', 6)
ring(m, 'chest', S(.200, .800, -.21), (1, 0, .3), .022 * k, .0038 * k, '#E9EEF2', seg=10, ts=4); m.lathe('chest', S(.200, .728, -.195), [(0, 0), (.028 * k, 0), (.030 * k, .046 * k), (.031 * k, .054 * k), (.026 * k, .054 * k), (.024 * k, .006 * k), (0, .006 * k)], ['#E9EEF2', '#E9EEF2', '#3F4775', '#E9EEF2', '#C3CEDA', '#C3CEDA'], seg=12)
# hair: side parting, ear-warmer, and the plait
G = shades(HAIR, .38, .16); L = comb(m, G); crop(m, HAIR, .004, 24, .0075, (.070, 1.225, -.100), temple=.052, brow=1.400, arc=.2, tris=420, nape=1.222)
headband(m, 1.392, .012, .0265, .0085, KNIT, 1.060); headband(m, 1.392, .012, .0085, .0060, KNITD, 1.102)
for s in (1, -1):   # curtains of hair parted under the ear-warmer and tucked behind the ears
    L([(-.004 + .010 * s, 1.374, .126), (.042 * s, 1.364, .147), (.090 * s, 1.346, .124), (.127 * s, 1.306, .066), (.142 * s, 1.262, .014)], .0235, wide=.45, tip=2.2, n=10, root=.7); L([(.060 * s, 1.376, .112), (.104 * s, 1.362, .104), (.134 * s, 1.336, .056), (.147 * s, 1.290, .004), (.140 * s, 1.244, -.034)], .024, wide=.45, tip=2.2, n=9, root=.7)
L([(-.012, 1.374, .130), (-.032, 1.358, .152), (-.046, 1.334, .150), (-.042, 1.314, .143)], .0085, wide=.4, tip=1.8, th=.6, n=7)
PL = catmull([h.w((.070, 1.246, -.112)), h.w((.112, 1.196, -.070)), S(.128, 1.100, .030), S(.118, 1.030, .098), S(.098, .950, .142), S(.090, .872, .152)], 36); T_, N_, B_ = B.frames(PL / k, (0, 1.02, -.02)); nL = 10
def wt(t_): names, W = B.chainw([('head', 0), ('chest', .30)], np.array([t_])); return {b: float(w) for b, w in zip(names, W[0]) if w > .01}
for i in range(nL):   # the plait rides on her shoulder and chest, strands crossing left over right
    q = (i + .5) / nL; j = int(q * 35); s_ = 1 if i % 2 else -1; r = .031 * (1 - .20 * q); p, T1, N1, B1 = PL[j] / k, T_[j], N_[j], B_[j]
    B.sweep(m, [p + B1 * s_ * r - T1 * r * 1.5, p + B1 * s_ * r * .92 + N1 * r * .40 - T1 * r * .4, p + B1 * s_ * r * .30 + N1 * r * .42 + T1 * r * .8, p - B1 * s_ * r * .40 + T1 * r * 1.7], [r * .45, r * .88, r * .86, r * .30], [r * .45, r * .72, r * .70, r * .30], G, wt(q), 5, ROUND[:6], up=tuple(N1))
e = PL[-1] / k; B.sweep(m, [e + V(0, .018, 0), e, e - V(0, .016, 0)], [.022, .026, .021], [.022, .026, .021], '#F4C542', 'chest', 4, OVAL8, up=(0, 0, 1))
for a in (-1, 1): B.lock(m, [e, e + V(a * .012, -.034, .004), e + V(a * .012, -.066, .002), e + V(a * .002, -.096, -.004)], .017, G, .8, 'chest', 6, (.09, .75, 0))
m.save('humans')
