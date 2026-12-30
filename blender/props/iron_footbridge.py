import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _bridge import *
# Brasswick canal footbridge, 12 m along z, 2.4 m wide. Deck y = 0.7 * (1 - (z/6)^2). Cast-iron arch ribs with ringed spandrels, brick abutments to y=-3.2.
p = Build('iron_footbridge', 141); L, RS = 12.0, .7; IR, HI, ST = 'plain_1F6F73', 'cream', 'stone#E3D7BE'; dy = lambda z: deck(z, L, RS); Y0, AR = -1.75, 1.95; W_ = 10.4
arc = lambda z: Y0 + AR * math.sqrt(max(0, 1 - (z / (W_ / 2)) ** 2)) if abs(z) < W_ / 2 else Y0
zs = np.linspace(-L / 2, L / 2, 21); n = 40
for i in range(n):
    z = -L / 2 + L * (i + .5) / n
    with p.shade(p.r(.88, 1.06)): p.bar('timber#B08C66', (0, dy(z) - .035, z), (1.2, .035, L / n / 2 - .01), rot=(math.degrees(math.atan(2 * RS * z / 36)), 0, 0), back=True)
ribbon(p, IR, list(zs), lambda z: dy(z) - .16, -1.2, 1.2, True)
for q in (-1, 1):
    x = q * 1.24
    for a, b in zip(zs[:-1], zs[1:]): p.beam(IR, (x, dy(a) - .10, a), (x, dy(b) - .10, b), .07, .15, up=(0, 1, 0), cap=False); p.beam(HI, (x + q * .075, dy(a) - .02, a), (x + q * .075, dy(b) - .02, b), .02, .03, up=(0, 1, 0), cap=False)
    A = [(x, Y0 + AR * math.sin(t), -W_ / 2 * math.cos(t)) for t in np.linspace(0, math.pi, 21)]
    for a, b in zip(A[:-1], A[1:]): p.beam(IR, a, b, .08, .11, up=(1, 0, 0), cap=False)
    with p.at((x, 0, 0), (0, 90, 0)):   # spandrel rings shrink towards the crown; local x = -z
        for s_ in (-1, 1):
            for zc in (4.55, 3.62, 2.86, 2.28):
                hi, lo = dy(zc) - .24, arc(zc) + .10; r = min((hi - lo) / 2, .62)
                if r < .07: continue
                c = [(s_ * zc + r * math.sin(t), (hi + lo) / 2 + r * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 14, endpoint=False)]; p.band(IR, c, -.07, .03, -.05, .05, closed=True, faces='foib')
                if r > .3: p.band(HI, [(s_ * zc + (u - s_ * zc) * .52, (hi + lo) / 2 + (v - (hi + lo) / 2) * .52) for u, v in c], -.05, .03, -.03, .03, closed=True, faces='foib'); [p.beam(IR, (s_ * zc + math.sin(t) * r * .55, (hi + lo) / 2 + math.cos(t) * r * .55, 0), (s_ * zc + math.sin(t) * r * .95, (hi + lo) / 2 + math.cos(t) * r * .95, 0), .025, .025, cap=False) for t in np.radians((45, 135, 225, 315))]
    # railing: posts, rails and a run of hoops
    m = 8; pz = np.linspace(-L / 2 + .15, L / 2 - .15, m + 1)
    for i, z in enumerate(pz): p.beam(IR, (x, dy(z) - .05, z), (x, dy(z) + 1.12, z), .035, .035); p.puff('brass', (x, dy(z) + 1.17, z), .062, jit=0)
    for a, b in zip(pz[:-1], pz[1:]):
        p.beam(IR, (x, dy(a) + 1.05, a), (x, dy(b) + 1.05, b), .04, .03, up=(0, 1, 0)); p.beam(IR, (x, dy(a) + .10, a), (x, dy(b) + .10, b), .022, .022, up=(0, 1, 0), cap=False); p.beam(IR, (x, dy(a) + .80, a), (x, dy(b) + .80, b), .018, .018, up=(0, 1, 0), cap=False)
        k = 4; g = (b - a) / k
        for j in range(k):
            zc = a + g * (j + .5); y = dy(zc); pts = [(x, y + .10, zc - g * .5)] + [(x, y + .80 - g * .5 * .9 + g * .45 * math.sin(t), zc - g * .5 * math.cos(t)) for t in np.linspace(0, math.pi, 5)] + [(x, y + .10, zc + g * .5)]
            for u, v in zip(pts[:-1], pts[1:]): p.beam(IR, u, v, .012, .012, up=(1, 0, 0), cap=False)
for s_ in (-1, 1):
    p.b('brick', (0, -1.75, s_ * 5.95), (1.65, 1.45, .75), .04); p.b(ST, (0, -.22, s_ * 6.05), (1.78, .13, .85), .04); p.b(ST, (0, -1.75, s_ * 5.95), (1.70, .10, .80), .03); p.b(ST, (0, -.055, s_ * 6.4), (1.2, .05, .45), .02)
    for q in (-1, 1):
        x, z = q * 1.42, s_ * 6.2; p.b('brick', (x, .42, z), (.24, .60, .24), .03); p.b(ST, (x, 1.08, z), (.31, .07, .31), .025)
        p.lathe(IR, (x, 1.14, z), [(.16, 0), (.16, .06), (.08, .14), (.06, .5), (.09, .54), (.05, .60), (.045, 1.45), (.10, 1.52), (.10, 1.56), (.03, 1.58)], 8); p.lathe('glow_FFBE5C', (x, 2.70, z), [(.09, 0), (.17, .16), (.18, .27), (.12, .40)], 10); p.lathe(IR, (x, 3.08, z), [(.22, 0), (.20, .05), (.09, .14), (.03, .18), (.02, .30)], 10)
        for d in (-1, 1): p.beam(IR, (x, 2.42, z), (x + d * .22, 2.50, z), .018, .018, up=(0, 1, 0))
p.save(dist=1.3, ground=False)
