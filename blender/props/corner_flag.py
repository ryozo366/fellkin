import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Corner flag, 1.6 m: spiral-banded cane on a turf plug, claret and marigold pennant caught by the breeze (+x).
p = Prop('corner_flag')
for i in range(6): rod(p, CREAM if i % 2 == 0 else CLARET, (0, -.05 + .27 * i, 0), (0, .22 + .27 * i, 0), .019, 8)
orb(p, AMBER, (0, 1.585, 0), .032, 8, 5); lathe(p, 'plain_5FA34A', (0, 0, 0), [(.13, 0), (.10, .025), (.03, .035)], 10)
for c0, m in ((0, CLARET), (1, AMBER)):
    n = 7; P, N = [], []
    for i in range(n):
        t = i / (n - 1); x = .015 + .47 * t; z = .055 * math.sin(t * 5.2) * t ** .7; top, bot = 1.52 - .13 * t, 1.17 + .15 * t; mid = (top + bot) / 2 - .02; ya, yb = (top, mid) if c0 == 0 else (mid, bot); s = math.cos(t * 5.2) * .5 * t ** .7; nn = norm(V(-s, .1, 1)); P += [(x, yb, z), (x, ya, z)]; N += [nn, nn]
    F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n - 1)]; put(p, m, np.array(P) + np.array(N) * .002, F, N); put(p, m, np.array(P) - np.array(N) * .002, [f[::-1] for f in F], -np.array(N))
p.save(dist=.15)
