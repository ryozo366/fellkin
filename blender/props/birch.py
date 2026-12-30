import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Silver birch, 9 m: two pale stems with dark lenticels, light airy crown that weeps a little.
p = Prop('birch'); r = np.random.default_rng(3); S1 = [(-.12, -.1, 0), (-.18, 2.2, .05), (.05, 4.8, 0), (-.05, 8.0, 0)]; S2 = [(.34, -.1, .22), (.62, 1.8, .22), (.95, 3.9, .12), (1.05, 6.3, 0)]
for S, w in ((S1, [.20, .165, .12, .04]), (S2, [.15, .125, .085, .03])):
    trunk(p, PALE_BARK, S, w, seg=8, n=9, flare=.55, lobes=4, flute=.02, hgt=.10); C = catmull(S, 60)
    for i in range(11): t = .04 + .72 * (i / 10) ** 1.1; c = C[int(t * 59)]; a = r.random() * 6.28; R_ = np.interp(t, np.linspace(0, 1, len(w)), w) * (1.05 + .5 * max(0, 1 - t / .10) ** 2); h = .10 + .10 * r.random(); P = [V(c[0] + math.sin(a + da) * R_ * k, c[1] + dy, c[2] + math.cos(a + da) * R_ * k) for da, dy, k in ((-1.0, 0, .98), (0, -h, 1.03), (1.0, .01, .98), (0, h, 1.03))]; put(p, 'plain_55485A', P, [(0, 1, 2, 3)], [norm(V(math.sin(a + d), 0, math.cos(a + d))) for d in (-1, 0, 1, 0)])
boughs(p, PALE_BARK, [((0, 4.0, 0), (-.8, 4.9, .3), (-1.4, 5.4, .5), .07), ((.7, 3.4, .1), (1.3, 4.2, .4), (1.7, 4.6, .6), .06)], seg=4, n=4)
crown(p, '7FB352', [((-.05, 7.55, 0), (1.15, 1.45, 1.10)), ((-1.0, 5.75, .3), (1.10, 1.25, 1.05)), ((1.35, 5.75, .1), (1.15, 1.35, 1.10)), ((.15, 5.4, -.85), (1.10, 1.20, .95)), ((.25, 4.9, .95), (.95, 1.0, .85))], n=400, size=1.15, seed=6, cell='airy', blob=.72, tone=.40, tilt=.5)
p.save()
