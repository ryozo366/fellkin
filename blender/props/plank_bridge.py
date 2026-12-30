import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _bridge import *
# Rustic footbridge, 18 m along z, 2.6 m wide. Deck y = 0.6 * (1 - (z/9)^2); log trestles reach y=-3.6; rope rails, lantern posts at the ends.
p = Build('plank_bridge', 131); L, RS = 18.0, .6; T, PL = 'timber#7A5B42', 'timber#B08A5E'; dy = lambda z: deck(z, L, RS)
n = 46
for i in range(n):
    z = -L / 2 + L * (i + .5) / n; hw = 1.3 + p.r(-.05, .07); sl = math.degrees(math.atan(2 * RS * z / (L / 2) ** 2)); 
    with p.shade(p.r(.82, 1.08)): p.b(PL, (p.r(-.03, .03), dy(z) - .05 + p.r(-.008, .008), z), (hw, .05, L / n / 2 - .014), .012, rot=(sl, p.r(-1.2, 1.2), 0))
for q in (-1, 1):
    P = [(q * .92, dy(z) - .24, z) for z in np.linspace(-L / 2 - .3, L / 2 + .3, 9)]
    for a, b in zip(P[:-1], P[1:]): p.cyl(T, a, b, .15, .15, 7, cap=False)
    p.disc(PL, P[-1], .15, 0, .01, 7); p.disc(PL, P[0], .15, 0, .01, 7, rot=(0, 180, 0))
    P = [(q * 1.27, dy(z) - .03, z) for z in np.linspace(-L / 2, L / 2, 11)]
    for a, b in zip(P[:-1], P[1:]): p.beam(T, a, b, .07, .055, up=(0, 1, 0), cap=False)
posts = [-8.7, -5.8, -2.9, 0, 2.9, 5.8, 8.7]
for k, z in enumerate(posts):
    end = k in (0, 6); h = 1.18 if not end else 1.55; y = dy(z)
    for q in (-1, 1):
        lean = p.r(-2, 2); base = -3.6 if not end else -1.2; p.cyl(T, (q * (1.42 + (.34 if not end else 0)), base, z), (q * 1.42, y + h, z), .115, .095, 7); p.puff(PL, (q * 1.42, y + h, z), (.115, .06, .115), 1, jit=.03)
        p.lathe('rope', (q * 1.42, y + h - .24, z), [(.13, 0), (.15, .03), (.13, .06), (.15, .09), (.13, .12)], 7)
        if end and q * z > 0: p.beam('iron', (q * 1.42, y + h - .1, z), (q * 1.42, y + h + .62, z), .022, .022); p.beam('iron', (q * 1.42, y + h + .60, z), (q * 1.86, y + h + .60, z), .02, .02, up=(0, 1, 0)); p.lamp(q * 1.82, y + h + .58, z, 1.05)
    p.beam(T, (-1.62, y - .36, z), (1.62, y - .36, z), .10, .10, .02, up=(0, 1, 0))
    if not end: p.beam(T, (-1.68, -2.7, z + .10), (1.50, y - .5, z + .10), .07, .06); p.beam(T, (1.68, -2.7, z - .10), (-1.50, y - .5, z - .10), .07, .06); p.beam(T, (-1.72, -2.75, z), (1.72, -2.75, z), .08, .08)
for za, zb in zip(posts[:-1], posts[1:]):   # two swags of rope per bay
    for q in (-1, 1):
        for hh, sag in ((.98, .16), (.52, .12)): A, B = V(q * 1.42, dy(za) + hh + (.3 if za == -8.7 and hh > .9 else 0), za), V(q * 1.42, dy(zb) + hh + (.3 if zb == 8.7 and hh > .9 else 0), zb); p.tube('rope', [tuple(A), tuple((A * 3 + B) / 4 - V(0, sag * .75, 0)), tuple((A + B) / 2 - V(0, sag, 0)), tuple((A + B * 3) / 4 - V(0, sag * .75, 0)), tuple(B)], [.032, .032], 7, 5)
for s_ in (-1, 1): p.b('stone#BDB09A', (0, -.55, s_ * (L / 2 + .25)), (1.75, .53, .45), .10); p.b('stone#D3C7B0', (0, -.04, s_ * (L / 2 + .32)), (1.55, .05, .40), .03)
p.bush((-1.9, -.2, 9.1), (.45, .45, .4), seed=2, bloom='yellow', blooms=5); p.bush((1.95, -.2, -9.2), (.5, .5, .4), seed=4)
p.save(dist=1.4, ground=False)
