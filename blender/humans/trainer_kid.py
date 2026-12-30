import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Garden knight: a colander for a helmet, a tea towel for a cape, a wooden spoon for a sword, patched rust dungarees and purple wellies.
SKIN, HAIR, TEE, TEED, DUNG, DUNGD, TIN, TIND, CLOTH, RED, WELL, WELLD, WOOD, BRASS = '#C88D60', '#3E2E40', '#4DB3A6', '#37978B', '#D9853A', '#B9672A', '#C9D2DC', '#97A5B6', '#FFF6E4', '#D84B55', '#6B4FA0', '#46306E', '#D8A763', '#F6D26A'
m = cast('trainer_kid', 1.24, SKIN, iris='#7A4422', brow='#2E2230', eye=.0330, tall=1.14, lid=.09, tilt=.05, lash=1, mouth='open', mouth_w=.032, blush=.50, kh=1.11, girth=1.17, sh=.122, lx=.078, hang=14, jaw=1.0, cheek=1.18, chin=-.003, nose=.9, ears=False, tris=760, brow_kw=dict(th=.0115, w=.032, arch=.009, tilt=.16, y=1.362)); m.extras['height'] = 1.28; S, H, R, k, h = m.S, m.H, m.R, m.kb, m.h
paws(m, size=1.06, fist='L', tris=480); shoe(m, WELL, sole=WELLD, top=.235, fat=.12, r=.052, rim=WELLD, tris=400); g = trews(m, DUNG, .076, .060, .050, .042, to=.20, tris=360)
P = [(.60, .146, .120), (.70, .142, .118), (.80, .134, .112), (.90, .128, .104)] + FEM[4:]; t = top(m, TEE, P, y0=.72, tris=580); sleeves(t, m, (.055, .053, .048), to=.320); cuff(t, m, .300, .338, .053, TEED); loop(m, 'chest', S(0, 1.098, -.002), (.057 * k, .055 * k), (.013 * k, .016 * k), (10, 0, 0), TEED, seg=16, ts=5)
bib = lambda x, y, z: np.where(z > 0, np.where(y > .835, np.abs(x) - (.082 + .35 * np.clip(.875 - y, 0, 1)), -1.), y - .850); v = layer(m, t, DUNG, .009, .685, 1.000, front=bib, tris=500, k=.004)
for s in (1, -1): strap(m, Puff(t, .003), [S(.064 * s, .985, .12), S(.074 * s, 1.05, .09), S(.076 * s, 1.080, 0), S(.055 * s, 1.03, -.10), S(.030 * s, .93, -.11), S(.022 * s, .845, -.11)], .0135 * k, .007 * k, DUNGD, n=14); button(m, v, S(.062 * s, .978, .13), (0, 0, 1), .0135 * k, BRASS, t=.011 * k)
pocket(m, v, S(0, .905, .13), (.044 * k, .034 * k), DUNGD, t=.007); m.leaf('chest', S(.018, .930, .130), S(.026, .985, .138), .034 * k, '#7CBF45', thick=.006, up=(0, 0, 1), n=5); B.band(m, v, [(math.sin(a) * .2, .800, math.cos(a) * .18) for a in np.linspace(-1.5, 1.5, 9)], .012, .003, DUNGD, 12)
pocket(m, g, S(.080, .455, .10), (.036 * k, .036 * k), CLOTH, n=(.2, 0, 1), t=.006, wfn=shell_w(g)); pocket(m, g, S(.080, .455, .12), (.013 * k, .013 * k), RED, n=(.2, 0, 1), t=.009, wfn=shell_w(g))
# hair: a choppy fringe and two bouncing bunches
G = shades(HAIR, .40, .22); L = comb(m, G); crop(m, HAIR, .002, 20, .0065, (0, 1.250, -.150), temple=.050, brow=1.430, arc=1.0, nape=1.226, tris=320)
for x0, x1, y1, z1, w in ((-.066, -.106, 1.330, .092, .027), (-.036, -.070, 1.352, .128, .027), (-.004, -.028, 1.346, .146, .027), (.028, .030, 1.356, .147, .024), (.058, .082, 1.340, .120, .028)): L([(x0, 1.440, .112), (x0 * .5 + x1 * .5, 1.412, .156 - 4.0 * x1 * x1), (x1 * .98, y1 + .028, z1 + .010), (x1 * 1.06, y1, z1)], w, wide=.42, tip=2.0, n=8, root=.8)
for s, B_ in ((1, 'dyn_pL'), (-1, 'dyn_pR')):
    L([hp(70 * s, 1.392, 1.01), hp(74 * s, 1.340, 1.05), hp(86 * s, 1.284, 1.05), hp(100 * s, 1.244, 1.04)], .024, wide=.5, tip=2.6, th=.45, n=7); h.bone(B_, (.146 * s, 1.236, -.022), 'head'); loop(m, B_, h.w((.149 * s, 1.236, -.022)), (.019 * h.q, .019 * h.q), (.010 * h.q, .012 * h.q), (0, 0, 34 * s), RED, seg=12, ts=5)
    for a, w in ((0, .030), (1, .026), (-1, .026)): dz = {0: .012, 1: .030, -1: -.026, 2: -.004}[a]; dx = {0: .012, 1: .0, -1: .0, 2: -.010}[a]; L([(.150 * s, 1.236, -.022), ((.184 + dx) * s, 1.206, -.022 + dz), ((.190 + dx) * s, 1.160, -.022 + dz * 1.3), ((.172 + dx * .5) * s, 1.112, -.022 + dz * .8)], w, B_, wide=.42, tip=2.0, th=.62, n=7, centre=(.150 * s, 1.17, -.022))
# colander
c = m.shell('tin', TIN, k=.01, tris=380, bone='head', ao=.1); c.ball('head', H(0, .228, -.010), R(.176, .152, .178)); c.cut(m.hf(lambda x, y, z: y - .240 - .16 * z), .006)
loop(m, 'head', H(0, .244, -.008), (.176 * m.kh, .178 * m.kh), (.010 * m.kh, .009 * m.kh), (-9, 0, 0), TIND, seg=20, ts=5)
for s in (1, -1): ring(m, 'head', H(.200 * s, .264, -.012), (-.75 * s, 1, 0), .042 * m.kh, .0095 * m.kh, TIND, seg=12, ts=5, up=(0, 0, 1))
for y, n0, o in ((.284, 14, 0), (.320, 11, .5), (.350, 7, 0)):
    for i in range(n0): a = 2 * math.pi * (i + o) / n0; r = math.sqrt(max(0, 1 - ((y - .228) / .152) ** 2)); d = V(math.sin(a) * r * .176, y - .228, math.cos(a) * r * .178); disc(m, 'head', c, H(*(V(0, .228, -.010) + d)), d, .0090 * m.kh, .0090 * m.kh, '#5F6C80', .0012 * m.kh, K=7, rings=1, up=(0, 1, .2))
m.lathe('head', H(0, .376, -.008), [(.040 * m.kh, 0), (.038 * m.kh, .010 * m.kh), (.026 * m.kh, .012 * m.kh), (0, .012 * m.kh)], TIND, seg=12)
cape(m, .130, .235, 1.086, .43, -.112, -.225, 10, 6, lambda i, j: RED if i in (1, 8) or j == 4 else CLOTH, curve=.080); N2 = Puff(t, .010)
for s in (1, -1): strap(m, N2, [S(.118 * s, 1.078, -.060), S(.110 * s, 1.084, .0), S(.062 * s, 1.076, .068), S(.006 * s, 1.050, .10)], .018 * k, .008 * k, CLOTH, n=9)
K0 = V(*S(0, 1.046, .1))
for _ in range(40): K0 = K0 + V(0, 0, 1) * float(np.clip(.020 * k - t.f(K0[None])[0], -.03, .03))
for s in (1, -1): m.leaf('chest', K0, K0 + V(.050 * s, -.052, .010) * k, .040 * k, CLOTH, thick=.007, up=(0, 0, 1), shape=.6, n=6, back='#E9D3B4')
blob(m, 'chest', K0 + V(0, 0, .004) * k, [.020 * k, .018 * k, .015 * k], RED, seg=9, rows=6)
f = grip(m, 'L'); d = norm(V(0, -.30, 1)); pipe(m, 'handL', [f(*(d * -.10)), f(*(d * .08)), f(*(d * .29))], [.0105, .0090, .0095], WOOD, n=5); Rm = rotm(*f.rot); m.leaf('handL', f(*(d * .270)), f(*(d * .410)), .074, WOOD, thick=.015, up=tuple(Rm @ V(1, 0, 0)), shape=.55, n=8)
m.save('humans')
