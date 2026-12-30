import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _ruin import *
# Cairnwatch Abbey, the great east window: a tall pointed arch you can walk through, its shoulders broken away, half its tracery still aloft.
p = Ruin('abbey_arch', 111); t = 1.35
H = lambda x: 11.0 - max(0, x - .6) * 1.55 - max(0, x - 2.6) * .8 - max(0, -x - 2.4) * 1.7
p.rwall(9.6, t, H, [dict(x=0, y=0, w=4.6, h=8.6, kind='point', rise=4.0)], seed=4, step=.6); p.lancet(0, 0, 4.6, 8.6, t, 0, rise=4.0)
# surviving tracery hangs in the head
sp = 4.6
for q in (-1, 1):
    pts = [(q * 1.12 + a, sp + .25 + b) for a, b in curve(2.1, 2.0, 'point', 12)]; p.band(Q, pts, -.13, .02, -.14, .14, faces='foib', caps=True)
ring = [(.62 * math.sin(a), 7.0 + .62 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 16, endpoint=False)]; p.band(Q, ring, -.13, .04, -.14, .14, closed=True, faces='foib')
for i in range(5): a = math.radians(72 * i); p.beam(Q, (math.sin(a) * .58, 7.0 + math.cos(a) * .58, 0), (math.sin(a) * .26, 7.0 + math.cos(a) * .26, 0), .07, .10)
p.b(Q, (0, 4.72, 0), (.10, .62, .14), .02); p.b(Q, (.02, 4.05, 0), (.13, .12, .17), .03)
for q in (-1, 1):
    for f in (0, 180):
        with p.at((0, 0, 0), (0, f, 0)): p.buttress(q * 4.0, t / 2, 6.6 if q * (1 if f == 0 else -1) < 0 else 4.4, .52, 1.25)
    for f in (-1, 1): p.lathe(Q, (q * 2.3 - q * .10, 0, f * .42), [(.24, 0), (.24, .18), (.15, .30), (.14, 4.2), (.22, 4.42), (.26, 4.55), (.26, 4.66), (.1, 4.66)], 8)
p.ivy([(-4.3, .1), (-4.1, 2.2), (-3.3, 4.2), (-3.4, 6.4), (-2.4, 8.2)], t / 2 + .05, .38, 3); p.ivy([(3.3, .1), (3.6, 1.6), (3.2, 3.2), (3.7, 4.6)], t / 2 + .05, .32, 5)
with p.at((0, 0, 0), (0, 180, 0)): p.ivy([(-3.6, .1), (-3.4, 2.0), (-3.9, 3.6)], t / 2 + .05, .36, 7)
p.stones([(3.2, 2.5), (4.4, 1.9), (3.9, 3.3), (5.4, 1.2), (5.2, -1.3), (-3.1, 2.4), (-5.3, .8)], 3, k=.46); p.turf([(-4.9, 1.3), (4.7, -1.5), (2.7, 1.5)])
p.wonk(.03, seed=2, H=8); p.save(dist=2.0)
