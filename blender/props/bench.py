import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Green bench, 1.7 m: two curled iron ends, five seat slats, three back slats, a small brass plaque.
p = Prop('bench'); S1 = 'plain_4E8C6A'
for x in (-.72, .72):
    for pts, r in (([(x, 0, .30), (x, .22, .24), (x, .42, .25), (x, .455, .10), (x, .44, -.14), (x, .52, -.22), (x, .92, -.33)], [.024, .020, .020, .022, .024, .020, .016]), ([(x, 0, -.30), (x, .22, -.20), (x, .43, -.15)], [.024, .018, .020]), ([(x, .44, .26), (x, .62, .27), (x, .67, .14), (x, .66, -.24)], [.016, .016, .022, .018])): sweep(p, IRON, pts, r, 8 if len(pts) > 4 else 5, 5)
    for z in (.30, -.30): slab(p, IRON, (x, .015, z), (.035, .015, .05), 0)
for i in range(5): z = .235 - i * .088; slab(p, S1, (0, .478 - .010 * i + .004 * i * i * .5, z), (.84, .016, .036), .010)
for i in range(3): t = i / 2; slab(p, S1, (0, .62 + .125 * i, -.225 - .034 * i), (.84, .045, .014), .010, (-15, 0, 0))
slab(p, BRASS, (0, .745, -.236), (.10, .022, .008), 0, (-15, 0, 0))
p.save(dist=.35)
