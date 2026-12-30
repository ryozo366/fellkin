import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Retired fete judge: straw boater, white handlebar moustache you could hang a coat on, claret bow tie, argyle slipover, a prize rosette the size of a saucer, crook-handled cane.
SKIN, WHITE, STRAW, CLARET, CLARETD, SHIRT, KNIT, KNITD, TROU, SHOE, CREAM, GOLD, WOOD = '#F3C6A8', '#F8F4EE', '#F2D188', '#B0344E', '#7E2038', '#FFFDF6', '#5F86AE', '#476B92', '#CBB083', '#6B4030', '#F6E3C0', '#F2BE3E', '#7A4A2C'
m = cast('villager_b', 1.66, SKIN, iris='#4F7FA3', brow=WHITE, eye=.0262, tall=1.08, lid=.10, tilt=-.07, mouth=None, blush=.55, age=.8, kh=1.09, girth=1.12, stoop=.014, lx=.079, hang=12, jaw=1.10, cheek=1.22, chin=-.002, nose=1.5, nose_w=1.35, bald=True, tris=880, brow_kw=dict(th=.0165, w=.036, arch=.012, tilt=-.10, y=1.372)); S, H, k, h = m.S, m.H, m.kb, m.h
shoe(m, SHOE, sole='#3A2A26', toe='#8A5A42'); trews(m, TROU, .076, .061, .057, .057, tris=520, turn='#B39768')
P = fat(MASC, .046, .014, at=.80); t = top(m, SHIRT, P, y0=.70, tris=860); sleeves(t, m, (.054, .051, .046), to=.330); cuff(t, m, .305, .338, .050)
vee = lambda y: .57 * np.clip(y - .930, 0, 1) - .012; v = layer(m, t, KNIT, .009, .70, front=lambda x, y, z: np.where(z > 0, vee(y) - np.abs(x), -1.), neck=(1.05, .074, .066), tris=620)
v.paint(KNITD, m.bf(lambda x, y, z: y - .738))
for i, x in enumerate((-.096, -.048, 0, .048, .096)): B.patch(m, v, (x, .845, .1), (x * 6, 0, 1), [(-.0225, 0), (0, -.034), (.0225, 0), (0, .034)], .0035, CREAM if i % 2 == 0 else CLARET, 1)   # argyle
for s in (1, -1): B.band(m, v, [(s * (vee(y) + .004), y, .16) for y in np.linspace(1.062, .952, 6)], .014, .004, CREAM, 8); loop(m, 'armL1' if s > 0 else 'armR1', V(*m.A(.150)) * V(s, 1, 1), (.054 * k * m.g ** .7, .054 * k * m.g ** .7), (.004 * k, .009 * k), (0, 0, SCULPT * s), CLARET, seg=14, ts=5)   # sleeve garters
collar(m, Puff(t, .014), '#FFFFFF', r=(.049, .057, .080), y=(1.098, 1.134, 1.082), gap=16, point=.016); bowtie(m, Stack(t, v), CLARET, CLARETD, (0, 1.062, .1), .047)
# first-prize rosette
c = V(*S(.082, .985, .1)); n = V(.30, .05, 1)
for _ in range(40): c = c - norm(n) * 0 + V(0, 0, 1) * float(np.clip(-v.f(c[None])[0], -.03, .03)) * .9
c = c + norm(n) * .004 * k; Rt = (72, 17, 0); T = np.linspace(0, 2 * math.pi, 17)[:-1]; U = norm(np.cross(V(0, 1, 0), n)); W = np.cross(norm(n), U)
for a in (-1, 1): m.leaf('chest', c, c + (U * a * .024 - W * .098) * k, .034 * k, CLARET if a < 0 else GOLD, thick=.004 * k, up=tuple(n), shape=.7, n=5)
with m.weights(shell_w(t)):
    ring_ = lambda r, d, z: [c + (U * math.cos(q) + W * math.sin(q)) * (r - (d if i % 2 else 0)) * k + norm(n) * (z - (.004 if i % 2 else 0)) * k for i, q in enumerate(T)]
    VV = ring_(.044, .004, .004) + ring_(.026, 0, .013) + ring_(.024, 0, .017) + [c + norm(n) * .020 * k]; m.part('chest', VV, [(r * 16 + i, r * 16 + (i + 1) % 16, r * 16 + 16 + (i + 1) % 16, r * 16 + 16 + i) for r in range(2) for i in range(16)] + [(32 + i, 32 + (i + 1) % 16, 48) for i in range(16)] + [tuple(range(15, -1, -1))], [CLARET if i % 2 else '#C9465F' for i in range(16)] + [CREAM] * 16 + [GOLD] * 16 + [CLARETD], 'skin', 40)
# white hair: wings that puff out over the ears, bald on top under the boater
G = shades(WHITE, .30, .0); L = comb(m, G); B.scalp(h, blend(WHITE, '#6A6384', .25), drop=1.238, tris=200, brow_y=1.60, temple=-.034, arc=1)
for s in (1, -1):
    for a0, y0, a1, y1, a2, y2, r2, w in ((66, 1.398, 78, 1.362, 98, 1.330, 1.20, .024), (74, 1.386, 92, 1.340, 116, 1.300, 1.26, .028), (92, 1.392, 108, 1.330, 128, 1.270, 1.24, .030), (112, 1.385, 128, 1.320, 146, 1.250, 1.16, .030), (140, 1.385, 152, 1.310, 164, 1.236, 1.10, .032)): L([hp(a0 * s, y0, 1.0), hp(a1 * s, y1, 1.08), hp((a1 * .4 + a2 * .6) * s, y1 * .4 + y2 * .6 - .008, r2 * .96), hp(a2 * s, y2, r2)], w, wide=.5, tip=2.2, th=.6, n=7, root=.3)
L([hp(180, 1.385, 1.0), hp(180, 1.31, 1.08), hp(180, 1.232, 1.08)], .036, wide=.5, tip=2.4, th=.5, n=7)
# the moustache
for s in (1, -1): B.sweep(h, [(.002 * s, 1.2475, .1330), (.026 * s, 1.2440, .1385), (.056 * s, 1.2330, .1260), (.086 * s, 1.2360, .1060), (.106 * s, 1.2560, .0980), (.108 * s, 1.2740, .1020)], [.0125, .0185, .0185, .0130, .0080, .0020], [.0110, .0150, .0150, .0115, .0070, .0020], [(0, '#D9D4E4'), (.25, WHITE), (.8, WHITE), (1, '#E4DFEC')], 'head', 11, OVAL8, centre=(0, 1.24, .02))
B.mouths(h, m.fv, 'open', y=1.2150, w=.0175, lip=None)
hat(m, .238, [(.137, -.004), (.140, .032), (.137, .080), (.128, .087)], (.204, 0, 0), STRAW, tilt=-13, band=CLARET, under='#E0BE70')
paws(m, size=1.02, fist='L', tris=560); f = grip(m, 'L'); pipe(m, 'handL', [f(0, -.004, -.052), f(0, .004, -.020), f(0, .002, .018), f(0, -.016, .050), f(0, -.058, .068), f(0, -.14, .070), f(0, -.40, .066), f(0, -.655, .062)], .0100, WOOD, n=17); m.lathe('handL', f(0, -.655, .062), [(.0125, -.02), (.0135, .02), (.0, .022)], '#3A2A26', seg=8, rot=f.rot); blob(m, 'handL', f(0, -.006, -.056), .0125, GOLD, seg=7, rows=5)
m.save('humans')
