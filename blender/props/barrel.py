import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Oak cask, 0.95 m: alternating staves, three iron hoops, sunken lid with a cork.
p = Prop('barrel'); n = 14; prof = [(.285, 0), (.345, .16), (.375, .33), (.385, .475), (.375, .62), (.345, .79), (.285, .95)]
for j in range(n):
    a0, a1 = TAU * j / n, TAU * (j + 1) / n; P = [(r * math.sin(a), y, r * math.cos(a)) for r, y in prof for a in (a0, a1)]; N = [norm(V(math.sin(a), .0, math.cos(a))) for r, y in prof for a in (a0, a1)]; put(p, [WOOD, WOOD_L, 'plain_9A7551'][(j * 5) % 3], P, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(6)], N)
for y in (.13, .475, .82): r = np.interp(y, [q[1] for q in prof], [q[0] for q in prof]); d = np.interp(y + .035, [q[1] for q in prof], [q[0] for q in prof]) - np.interp(y - .035, [q[1] for q in prof], [q[0] for q in prof]); lathe(p, IRON, (0, y, 0), [(r - .01 - d / 2, -.036), (r + .012 - d / 2, -.036), (r + .012 - d / 2, -.036), (r + .012 + d / 2, .036), (r + .012 + d / 2, .036), (r - .01 + d / 2, .036)], n)
lathe(p, WOOD_D, (0, 0, 0), [(.285, .95), (.255, .955), (.255, .955), (.250, .90)], n); disc(p, WOOD, (0, .90, 0), .252, seg=n); lathe(p, WOOD_L, (.10, .90, .06), [(.035, 0), (.030, .035), (.030, .035), (0, .038)], 7)
p.save(dist=.3)
