import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Gullhaven supporter: two cloud-sized curl puffs, yellow-and-navy hooped scarf, quilted cream gilet over navy sleeves, yellow wellies, a pennant to wave.
SKIN, HAIR, HAIRL, YEL, NAVY, NAVYD, WHITE, WHITED, JEAN = '#A86C48', '#3A2A3C', '#54404F', '#F9C62F', '#34457C', '#263361', '#FFF1D8', '#E9D3AC', '#4A6BA8'
m = cast('fan_gale', 1.56, SKIN, iris='#7A4526', brow='#2C2030', eye=.0305, tall=1.14, lid=.10, tilt=.02, lash=2, mouth='open', mouth_w=.029, blush=.50, kh=1.07, girth=1.05, lx=.075, cheek=1.16, jaw=.98, nose=1.0, nose_w=1.15, tris=840, brow_kw=dict(th=.0095, arch=.012, tilt=-.10, y=1.370)); S, H, k, h = m.S, m.H, m.kb, m.h
paws(m, fist='L', tris=560); trews(m, JEAN, .066, .052, .043, .036, to=.20, tris=340); shoe(m, YEL, sole=NAVY, top=.235, fat=.10, r=.049, rim=NAVY, tris=480)
P = [(.60, .150, .118), (.68, .146, .114)] + grow(FEM[2:], .006); t = top(m, NAVY, P, y0=.70, tris=640, k=.026); sleeves(t, m, (.052, .049, .043), to=.325); cuff(t, m, .304, .342, .047, YEL)
g = layer(m, t, WHITE, .018, .655, arm=(.106, .074), front=lambda x, y, z: np.where(z > 0, .004 - np.abs(x), -1.), neck=(1.06, .078, .070), k=.012, tris=1000); q0 = lambda y: 1 - np.abs(np.cos(np.pi * (y + .012) / .078)) ** 3.5; g.bump = lambda P_: .0105 * k * (q0(P_[:, 1] / k) - .4)   # quilted rolls
B.band(m, Puff(t, .017), [(0, y, .17) for y in np.linspace(1.05, .664, 7)], .013, .007, NAVY, 10); pocket(m, Puff(t, .019), S(-.075, .985, .16), (.020 * k, .024 * k), YEL, n=(-.2, 0, 1), t=.008)
muffler(m, Puff(t, .020), YEL, NAVY, r=.031, front=(.058, .72), back=(-.05, .70), w=.039)
# hair: neat centre parting pulled out to two great puffs of curls
cr = crop(m, HAIR, .001, 0, 0, temple=.050, brow=1.428, arc=1.6, nape=1.232, tris=460)
rng = np.random.default_rng(4)
for s, B_ in ((1, 'dyn_pL'), (-1, 'dyn_pR')):
    C = V(.158 * s, 1.488, -.030); h.bone(B_, (.112 * s, 1.448, -.026), 'head'); u = h.shell('puff', HAIR, k=.016, tris=560, ao=.55, bone=B_); u.ball(B_, tuple(C), .066)
    for d in fib(34): u.ball(B_, tuple(C + d * .0640), .0250 + .003 * rng.random())
    u.s.shade(lambda x, y, z, C=C: 1.0 + .55 * np.clip((np.linalg.norm(h.l(np.c_[x, y, z]) - C, axis=1) - .078) / .012, 0, 1)); loop(m, 'head', h.w((.110 * s, 1.446, -.026)), (.046 * h.q, .046 * h.q), (.012 * h.q, .014 * h.q), (0, 0, -48 * s), YEL, seg=14, ts=6)
f = grip(m, 'L'); d = norm(V(0, -.42, 1)); pipe(m, 'handL', [f(*(d * -.085)), f(*(d * .20)), f(*(d * .52))], .0085, '#E9D3A0', n=4); blob(m, 'handL', f(*(d * .53)), .014, YEL, seg=8, rows=5)
a, b1 = d * .51, d * .25; dn = V(0, -.32, -.05); VV = []; n = 6   # a long pennant with a ripple in it
for i in range(n + 1):
    u_ = i / n; hw = 1 - u_; mid = (a + b1) / 2 + dn * u_ + V(.022 * math.sin(u_ * 5.5), 0, 0); half = (a - b1) / 2 * hw
    for x in (-.004, .004): VV += [f(*(mid + half + V(x, 0, 0))), f(*(mid - half * .02 + V(x, 0, 0))), f(*(mid - half + V(x, 0, 0)))]
FF, CC = [], []
for i in range(n):
    o, q = i * 6, i * 6 + 6
    for z, fl in ((0, 0), (3, 1)):
        for j in range(2): FF.append((o + z + j, o + z + j + 1, q + z + j + 1, q + z + j)); CC.append((NAVY if i < 2 else YEL) if j == 0 or i < 2 else YEL)
    FF += [(o, o + 3, q + 3, q), (o + 2, q + 2, q + 5, o + 5)]; CC += [NAVY if i < 2 else YEL] * 2
m.part('handL', VV, FF + [(0, 1, 4, 3), (1, 2, 5, 4)], CC + [NAVY, NAVY], 'skin', 60)
m.save('humans')
