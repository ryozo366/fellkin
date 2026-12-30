import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _terrace import *
# Painted stucco over a bowed shopfront, an iron balcony with french windows, round-headed attic lights.
p = Build('terrace_b', 22); PL = 'plaster#A9CBD6'; Wt = 'cream'; k = ('cream', 1.25)
fr = [H(-.95, .0, 3.5, 2.75, fill=None), D(2.05, 1.05, 2.75, kind='flat', fan=.42, color='marigold', surround='cream', step=ST)] + [dict(t='door', x=x, y=F1 + .16, w=1.0, h=2.15, style='glazed', color='cream', step=None, surround='cream', double=False, bell=False, knob='brass') for x in (-1.45, 1.45)] + [W(0, F1 + .75, .95, 1.55, sash=True, rows=4, surround='cream', sill='cream')] + [W(x, F1 + F2 + .5, .95, 1.45, kind='round', sash=True, rows=4, surround='cream', sill='cream') for x in (-1.75, 0, 1.75)]
shell(p, PL, fr); roof(p, 'slate_roof'); stack(p, x=2.62, pots=3); cornice(p, 'cream', dent=False); strings(p, (F1 + F2 + .10,), 'cream')
for x in (-2.86, 2.86): pilaster(p, x, F1 + .2, HT - .4, 'cream', .14)
# shopfront
with p.at((-.95, 0, ZF)):
    G = 'sage'; p.fill('plain_4A3B3E', [(-1.75, 0), (-1.75, 2.75), (1.75, 2.75), (1.75, 0)], -.24)
    n = 6; bow = lambda u: (-1.55 + 3.1 * u, .10 + .42 * math.sin(math.pi * u)); P = [bow(i / n) for i in range(n + 1)]
    for (x0, z0), (x1, z1) in zip(P[:-1], P[1:]):
        for m, a, b in ((G, 0, .72), ('glass', .78, 2.25)): p.quad(m, (x0, a, z0), (x1, a, z1), (x1, b, z1), (x0, b, z0))
        L = math.hypot(x1 - x0, z1 - z0); yaw = math.degrees(math.atan2(-(z1 - z0), x1 - x0))
        with p.at(((x0 + x1) / 2, 0, (z0 + z1) / 2), (0, yaw, 0)): p.b(G, (0, .38, .01), (L / 2 - .08, .22, .025), .015); [p.bar('cream', (0, y, .01), (L / 2 + .01, .022, .025)) for y in (1.27, 1.76)]; p.bar('cream', (0, .76, .02), (L / 2 + .02, .05, .06)); p.bar('cream', (0, 2.27, .02), (L / 2 + .02, .05, .06))
    for x, z in P: p.beam('cream', (x, .72, z + .01), (x, 2.3, z + .01), .03, .03)
    p.mesh(G, [(x, 2.32, z + .10) for x, z in P] + [(-1.75, 2.32, -.02), (1.75, 2.32, -.02)], [tuple(range(n + 1))[::-1] + (n + 1, n + 2)])
    p.b(G, (0, 2.62, .18), (1.90, .27, .22), .03); p.b('cream', (0, 2.94, .24), (1.98, .06, .32), .02)
    for i, cc in enumerate(('marigold', 'coral', 'cream', 'claret', 'cream', 'coral', 'marigold')): p.disc(cc, (-1.2 + .4 * i, 2.62, .40), .10 if i != 3 else .15, 0, .03, 12)
    for q in (-1, 1): p.b('cream', (q * 1.82, 1.18, .08), (.11, 1.18, .12), .02); p.b('cream', (q * 1.82, 2.5, .16), (.13, .22, .20), .03)
# balcony
p.b(ST, (0, F1 + .08, ZF + .42), (2.72, .08, .46), .02)
for x in (-2.4, -.85, .85, 2.4): p.beam('iron', (x, F1 - .45, ZF + .02), (x, F1 + .02, ZF + .62), .03, .03, up=(1, 0, 0))
railing(p, -2.66, 2.66, ZF + .82, F1 + .16, .92, n=26)
for q in (-1, 1): 
    with p.at((q * 2.66, 0, ZF + .42), (0, 90, 0)): railing(p, -.40, .40, 0, F1 + .16, .92, n=4)
for x in (-2.2, 2.2, 0): p.bush((x, F1 + .16, ZF + .56), (.26, .30, .2), n=12, bloom=('claret', 'rose', 'white')[int(x > 0) + int(x == 0) * 2], blooms=6, seed=int(x * 3 + 9), size=.32)
for x in (-1.5, 1.0): p.dormer((x, HT + .55, ZF - .95), 1.2, .85, 1.5, wall='cream', win=dict(cols=2), rh=.42, barge='cream')
with p.at((0, 0, ZF)): p.lantern(1.28, 2.3, 0, .26, .8)
p.pot(2.75, ZF + .45, k=.85, bloom='yellow'); settle(p, seed=2); p.save(dist=1.6)
