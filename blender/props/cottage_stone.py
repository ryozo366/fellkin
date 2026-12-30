import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Honey-stone wold cottage: slate roof, twin dormers, gabled porch, mullioned windows and a wood-store lean-to.
p = Build('cottage_stone', 5); w, d, h, rh = 7.0, 5.0, 2.95, 2.55; S, Q, T = HONEY, 'stone#EBD8AE', 'timber#7A5638'
win = dict(cols=4, rows=3, mull=2, sill=Q, lintel=Q, surround=Q, curtains='white')
front = [W(-2.2, .9, 1.35, 1.15, **win), H(0, 0, 1.3, 2.3, fill=None), W(2.2, .9, 1.35, 1.15, **win)]
p.facade(S, w, h, front, (0, 0, d / 2)); p.facade(S, w, h, [W(-2.0, 1.0, 1.0, 1.0, **{**win, 'cols': 2}), D(.4, .95, 2.05, style='plank', color='sage', lintel=Q), W(2.4, 1.0, 1.0, 1.0, **{**win, 'cols': 2})], (0, 0, -d / 2), 180)
top = lambda x: rh * (1 - abs(x) / (d / 2))
for q in (1, -1): p.facade(S, d, h, [W(.4, 1.0, .8, 1.0, **{**win, 'cols': 2})] if q > 0 else [], (q * w / 2, 0, 0), 90 * q, top=top)
with p.at((0, 0, d / 2)): p.rubble('stone#E9CF9C', w, h, 9, seed=4, avoid=front)
for q in (1, -1):
    with p.at((q * w / 2, 0, 0), (0, 90 * q, 0)): p.rubble('stone#E9CF9C', d, h, 5, seed=8 + q, avoid=[dict(x=.4, y=1, w=.9, h=1.1)]); p.window(.55, h + .35, .5, .75, depth=0, cols=1, rows=2, sill=Q, surround=Q, kind='round')
p.quoins(Q, w, d, h); p.plinth('stone#B9A585', w, d, .36, gaps=[(-1.1, 1.1)])
p.pitched('slate_roof', w, d, rh, over=.42, side=.22, rows=9, tile=.55, sag=.10, c=(0, h, 0), ridge='stone#A79C8A', barge=None, seg=4)
for q in (-1, 1): p.dormer((q * 1.85, h + .30, 2.02), 1.35, .95, 1.5, wall='stone#E9CF9C', ridge='stone#A79C8A', win=dict(cols=3))
p.chimney(S, -w / 2 + .45, 0, h + 1.5, h + 3.55, .42, .55, 2, axis='z', cap=Q); p.chimney(S, w / 2 - .45, 0, h + 1.5, h + 3.25, .42, .42, 1, axis='z', cap=Q)
# porch: stone cheeks, oak truss, little slate roof
with p.at((0, 0, d / 2)):
    p.b(Q, (0, .03, .75), (1.0, .09, .85), .03); p.door(0, 0, 1.3, 2.3, color='marigold', style='panel', fan=.32, depth=.25, step=None)
    for q in (-1, 1): p.b(S, (q * .92, .55, .72), (.16, .55, .60), .04); p.b(Q, (q * .92, 1.13, .72), (.21, .05, .65), .02); p.beam(T, (q * .92, 1.15, 1.18), (q * .92, 2.32, 1.18), .08, .08, .015); p.beam(T, (q * .92, 2.34, 0), (q * .92, 2.34, 1.45), .08, .08, .015, up=(1, 0, 0)); p.curved(T, (q * .88, 1.75), (q * .42, 2.36), -.25 * q, .05, .10, 3, 1.13)
    p.beam(T, (-1.05, 2.40, 1.2), (1.05, 2.40, 1.2), .09, .08, .015); p.beam(T, (0, 2.45, 1.2), (0, 3.15, 1.2), .07, .06, .01); p.pitched('slate_roof', 1.75, 1.85, .95, over=.22, side=.02, rows=4, tile=.38, c=(0, 2.42, .68), yaw=90, ridge='stone#A79C8A', barge='cream', seg=1, bargew=.09, base=.07); p.lamp(0, 2.36, 1.0, .95)
# lean-to wood store
with p.at((-w / 2, 0, -.4)):
    p.tiles('slate_roof', (0, 2.25, -1.35), (0, 2.25, 1.35), (-1.5, 1.55, -1.35), (-1.5, 1.55, 1.35), rows=4, tile=.5, under=T)
    for z in (-1.2, 1.2): p.beam(T, (-1.32, 0, z), (-1.32, 1.62, z), .08, .08, .015)
    p.beam(T, (-1.32, 1.56, -1.3), (-1.32, 1.56, 1.3), .07, .07, .015, up=(1, 0, 0)); p.b(T, (-.62, .10, 0), (.58, .06, 1.15), .02)
    for i in range(4):
        for j in range(5): k = .145 - .01 * (i % 2); p.cyl('timber#C99E68' if (i + j) % 3 else 'timber#B4854F', (-1.02, .28 + i * .235, -.98 + j * .44 + .2 * (i % 2)), (-.15, .28 + i * .235, -.98 + j * .44 + .2 * (i % 2)), k, seg=6)
p.pot(1.35, d / 2 + .5, k=1.0, bloom='claret'); p.pot(-1.5, d / 2 + .42, k=.85, bloom='white')
with p.at((0, 0, d / 2)): p.climber([(3.25, .1), (3.2, 1.3), (3.1, 2.1), (2.55, 2.28), (1.75, 2.26)], .16, bloom='lilac', seed=6)
p.bush((-2.4, 0, d / 2 + .34), (.5, .42, .34), n=28, bloom='lilac', blooms=9, seed=5); p.bush((-3.05, 0, d / 2 + .28), (.36, .34, .28), n=20, bloom='lilac', blooms=4, seed=6)
p.wonk(.035, seed=2); p.save()
