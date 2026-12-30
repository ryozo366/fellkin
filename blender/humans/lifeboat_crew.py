import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Gullhaven lifeboat crew: chunky tangerine lifejacket over a navy drysuit, white helmet with an amber stripe and lamp, coil of rope in hand.
SKIN, HAIR, NAVY, NAVYD, TANG, TANGD, WHITE, AMB, SILV, BOOT, ROPE, ROPED, INK = '#E8B48A', '#33293A', '#3A5894', '#2A4072', '#F2652E', '#C9481C', '#FBF9F4', '#F7B52E', '#E6EDF2', '#F4F0E6', '#F0DBA6', '#D6B66E', '#3A3550'
m = cast('lifeboat_crew', 1.72, SKIN, iris='#4F7A6A', brow='#2B2232', eye=.0278, tall=1.10, lid=.12, tilt=.02, mouth='grin', mouth_w=.029, blush=.52, kh=1.06, girth=1.12, sh=.146, lx=.081, hang=17, jaw=1.10, cheek=1.12, chin=.003, nose=1.15, tris=820, brow_kw=dict(th=.0130, w=.035, arch=.008, tilt=.04, y=1.356)); m.extras['height'] = 1.74; S, H, R, k, h = m.S, m.H, m.R, m.kb, m.h
paws(m, size=1.05, fist='L', tris=520); shoe(m, BOOT, sole=TANG, top=.225, fat=.12, r=.053, rim=AMB, tris=440); g = trews(m, NAVY, .078, .064, .056, .044, to=.19, tris=420)
for s in (1, -1): B.patch(m, g, ((m.lx + .004) * s, .400, .08), (.12 * s, 0, 1), rrect(.040, .046, .3, 12), .010, NAVYD, 2)
P = grow(MASC, .006); t = top(m, NAVY, P, y0=.70, tris=640); sleeves(t, m, (.060, .056, .049), to=.320); cuff(t, m, .300, .342, .053, NAVYD); t.paint2(AMB, arm_band(m, .225, .262)); loop(m, 'chest', S(0, 1.108, .002), (.060 * k, .058 * k), (.018 * k, .026 * k), (10, 0, 0), NAVYD, seg=16, ts=5)
# lifejacket: foam cut from an offset of the drysuit, in three quilted rolls, with a fat collar behind the neck
j = layer(m, t, TANG, .030, .735, 1.2, arm=(.112, .098), front=lambda x, y, z: np.where(z > 0, .005 + .30 * np.clip(y - 1.0, 0, 1) - np.abs(x), -1.), neck=(1.03, .076, .072), k=.014, tris=800); j.wfn = m.body_w; roll = lambda y: 1 - np.abs(np.cos(np.pi * (y - .735) / .104)) ** 5; j.bump = lambda Q: .012 * k * (roll(Q[:, 1] / k) - .6) * (Q[:, 1] / k < 1.047); j.paint(TANGD, m.bf(lambda x, y, z: np.maximum(np.abs(x) - .0065, -z)))
C_ = [(math.sin(a) * .100, 1.112 - .050 * math.cos(a), -.012 + math.cos(a) * .088) for a in np.linspace(.62, 2 * math.pi - .62, 11)]; B.sweep(m, C_, [.022, .030, .036, .038, .036, .030, .022], [.018, .025, .030, .032, .030, .025, .018], TANG, 'chest', 10, ROUND[:6], centre=(0, 1.02, -.01))
J = Puff(t, .034); J.wfn = m.body_w
belt(m, P, .824, .848, INK, d=.0365, t=.005, seg=22)
for a0, a1 in ((-37, 37), (150, 210)): B.sweep(m, [around(m, P, .938, a, .0375 * k) / k for a in np.linspace(a0, a1, 7)], .012, .0055, INK, 'chest', 7, [(-1, -.8), (-.85, .9), (.85, .9), (1, -.8)], centre=(0, .938, 0), raw=True)   # the upper strap runs under the arms, so only its front and back show
for y in (.836, .938): q = around(m, P, y, 0, .046 * k); m.cube('spine', q, (.030 * k, .020 * k, .010 * k), SILV, bevel=.004); m.cube('spine', q + V(0, 0, .009 * k), (.012 * k, .010 * k, .004 * k), INK)
for s in (1, -1): B.patch(m, J, (s * .066, .990, .1), (.20 * s, .05, 1), rrect(.031, .013, .15, 12), .010, SILV, 1); B.patch(m, J, (s * .080, .792, .1), (.30 * s, 0, 1), rrect(.036, .026, .2, 12), .008, TANGD, 1)
c = V(*S(.100, 1.042, .1))
for _ in range(40): c = c + V(0, 0, 1) * float(np.clip(.040 * k - t.f(c[None])[0], -.03, .03))
m.cube('chest', c, (.013 * k, .018 * k, .010 * k), INK, bevel=.003); m.lathe('chest', c + V(0, .018 * k, 0), [(.010 * k, 0), (.010 * k, .013 * k), (.006 * k, .019 * k), (0, .020 * k)], '#FFD98A', seg=8, mat='glow')
# hair: a wind-blown fringe under the brim, sideburns, a tidy nape
G = shades(HAIR, .40, .20); L = comb(m, G); crop(m, HAIR, -.002, 18, .005, (0, 1.250, -.150), temple=.044, brow=1.428, arc=1.4, nape=1.222, tris=280)
for x0, x1, y1, z1, w in ((-.050, -.096, 1.352, .098, .024), (-.022, -.060, 1.362, .130, .024), (.008, -.020, 1.360, .144, .024), (.040, .026, 1.372, .142, .021), (.070, .086, 1.356, .112, .023)): L([(x0, 1.424, .116), (x0 * .5 + x1 * .5, 1.402, .152 - 3.6 * x1 * x1), (x1 * .98, y1 + .020, z1 + .008), (x1 * 1.08, y1, z1)], w, wide=.42, tip=1.9, n=7, root=.8)
# helmet
e = m.shell('helmet', WHITE, k=.012 * m.kh, tris=560, bone='head', ao=.15); e.ball('head', H(0, .214, -.014), R(.172, .170, .182)); rim_ = lambda z: .245 - .150 * sstep(.075, -.030, z); e.cut(m.hf(lambda x, y, z: y - rim_(z)), .010 * m.kh); e.paint(AMB, m.hf(lambda x, y, z: np.abs(x) - .024)); e.paint(NAVY, m.hf(lambda x, y, z: y - (rim_(z) + .020)))
VV = []; n = 12
for r0, dy in ((.168, .010), (.214, .004), (.214, -.005), (.168, -.004)): VV += [H(math.sin(a) * r0 * .98, .250 + dy, -.014 + math.cos(a) * r0 * 1.03) for a in np.radians(np.linspace(-58, 58, n))]
m.part('head', VV, [((i % 4) * n + j, (i % 4) * n + j + 1, ((i + 1) % 4) * n + j + 1, ((i + 1) % 4) * n + j) for i in range(4) for j in range(n - 1)] + [(0, n, 2 * n, 3 * n), (n - 1, 2 * n - 1, 3 * n - 1, 4 * n - 1)], NAVY, 'skin', 50)
B.band(h, m.fv, [(-.140, 1.302, .036), (-.124, 1.248, .044), (-.082, 1.206, .070), (-.036, 1.184, .092), (0, 1.180, .100), (.036, 1.184, .092), (.082, 1.206, .070), (.124, 1.248, .044), (.140, 1.302, .036)], .017, .0045, INK, 16, weights=lambda P: (['head'], np.ones((len(P), 1))))
m.lathe('head', H(0, .322, .140), [(.028 * m.kh, -.010 * m.kh), (.028 * m.kh, .011 * m.kh), (.023 * m.kh, .014 * m.kh)], INK, seg=12, rot=(58, 0, 0)); m.lathe('head', H(0, .322, .140), [(.023 * m.kh, .0135 * m.kh), (.013 * m.kh, .020 * m.kh), (0, .021 * m.kh)], '#FFE2A0', seg=12, rot=(58, 0, 0), mat='glow')
# coil of rope hanging from the fist, bound in the middle
f = grip(m, 'L')
for rx, dx, tl, c in ((.112, 0, 0, ROPE), (.104, .017, 8, ROPED), (.115, -.016, -7, ROPE)): loop(m, 'handL', f(dx, -.112, .0), (.098, rx), (.0125, .0125), (0, 0, f.rot[2] + 90 + tl), c, seg=13, ts=4)
m.cube('handL', f(0, -.205, .0), (.034, .014, .020), TANG, rot=f.rot, bevel=.004)
m.save('humans')
