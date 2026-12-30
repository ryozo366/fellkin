import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _room import *
# Spindle-back kitchen chair facing +z, with a round patchwork cushion and a leaf cut into the top rail.
p = Build('chair', 211); h = .46
S_ = [(-.23, .21), (.23, .21), (.245, .10), (.21, -.18), (.12, -.22), (-.12, -.22), (-.21, -.18), (-.245, .10)]; V_ = [(x, y, z) for y, k in ((h - .035, .92), (h - .015, 1.0), (h, 1.0), (h + .008, .95)) for x, z in [(a * k, b * k) for a, b in S_]]; n = 8
p.mesh(OAKL, V_, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(3) for j in range(n)] + [tuple(range(24, 32)), tuple(range(8))[::-1]])
for sx, sz in ((-1, 1), (1, 1), (-1, -1), (1, -1)): a, b = V(sx * .22, 0, sz * .22 - (.02 if sz < 0 else 0)), V(sx * .17, h - .02, sz * .15); q = lambda t: tuple(a + (b - a) * t); P = [q(t) for t in (0, .15, .35, .5, .75, 1)]; R = [.016, .021, .017, .024, .018, .016]; [p.cyl(OAK, P[i], P[i + 1], R[i], R[i + 1], 8, cap=i in (0,)) for i in range(5)]
for q in (-1, 1): p.cyl(OAK, (q * .205, .17, .19), (q * .207, .17, -.20), .012, seg=7)
p.cyl(OAK, (-.205, .18, 0), (.205, .18, 0), .012, seg=7)
bk = lambda y: -.18 - (y - h) * .20
for q in (-1, 1): p.cyl(OAK, (q * .185, h, bk(h)), (q * .205, .96, bk(.96)), .020, .016, 8)
for i in range(5): x = -.11 + .055 * i; p.cyl(OAKL, (x, h, bk(h)), (x * 1.12, .90, bk(.90)), .009, .009, 6, cap=False)
rail = [(-.25, .86), (.25, .86), (.265, .95), (.18, 1.0), (0, 1.03), (-.18, 1.0), (-.265, .95)]; p.plate(OAK, [(x, y - .93) for x, y in rail], -.015, .015, (0, .93, bk(.93)), (-11, 0, 0)); p.plate('cream', [(0, -.035), (.035, 0), (.02, .035), (0, .055), (-.02, .035), (-.035, 0)], .014, .019, (0, .935, bk(.935)), (-11, 0, 0), back=False)
n = 16
for i in range(n): a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; c = ('teal', 'cream', 'marigold', 'cream')[i % 4]; y = h + .01; pt = lambda r, t, v: (r * math.sin(t), y + v, -.005 + r * .92 * math.cos(t)); [p.quad(c, pt(r0, a, v0), pt(r0, b, v0), pt(r1, b, v1), pt(r1, a, v1)) if r1 > .005 else p.mesh(c, [pt(r0, a, v0), pt(r0, b, v0), pt(0, a, v1)], [(0, 1, 2)]) for (r0, v0), (r1, v1) in zip([(.17, 0), (.19, .018), (.165, .036), (.08, .040)], [(.19, .018), (.165, .036), (.08, .040), (0, .034)])]
p.puff('claret', (0, h + .046, -.005), .018, jit=0); p.save(dist=.45)
