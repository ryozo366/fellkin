import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Limewashed thatch cottage: eyebrow windows peeping under a plump half-hipped roof, teal door, roses.
p = Build('cottage_thatch', 3); w, d, h = 7.0, 5.0, 3.35
win = dict(shutters='sage', box=('rose', 'white'), curtains='white', lintel='timber#6B4A32')
f = p.thatch(w, d, h - .05, 2.75, over=.55, side=.5, th=.36, sag=.26, hip=(1.0, 1.0), brows=[(-1.9, 1, 1.0, .62), (1.75, 1, 1.0, .62), (0, -1, 1.0, .55)])
front = [W(-2.15, .95, 1.15, 1.05, **win), D(.05, 1.08, 2.1, style='plank', kind='seg', rise=.22, color='teal', lintel=None), W(2.2, .95, 1.15, 1.05, **win)]
p.facade(PLASTER, w, h, front, (0, 0, d / 2))
up = dict(cols=2, rows=2, sill='timber#6B4A32', curtains='white', surround=None)
for x in (-1.9, 1.75):  # dormers under the eyebrows stand just proud of the wall
    with p.at((x, h - .52, d / 2)): p.b(PLASTER, (0, .42, .0), (.62, .56, .10), .03); p.window(0, .06, .92, .78, depth=-.10, **up)
p.facade(PLASTER, w, h, [W(-2.2, 1.0, .9, .9, lintel='timber#6B4A32'), D(.9, .95, 2.05, style='plank', color='navy', lintel='timber#6B4A32'), W(2.5, 1.1, .7, .75, lintel='timber#6B4A32')], (0, 0, -d / 2), 180)
for q in (1, -1):
    p.facade(PLASTER, d, h, [W(.9 * q, 1.0, .85, 1.0, lintel='timber#6B4A32')] if q > 0 else [], (q * w / 2, 0, 0), 90 * q, top=lambda x, q=q: max(0, f(q * w / 2, -q * x) + .1 - h))
    with p.at((q * w / 2, 0, 0), (0, 90 * q, 0)): p.window(-.1 * q, h + .30, .72, .78, depth=0, proud=.0, cols=2, rows=2, sill='timber#6B4A32', surround='timber#6B4A32')
p.plinth('stone#BFB29A', w, d, .42, gaps=[(-.62, .72)])
# porch hood on brackets
with p.at((.05, 2.28, d / 2)):
    for q in (-1, 1): p.beam('timber#6B4A32', (q * .78, -.62, .02), (q * .78, .10, .72), .05, .05, .01); p.beam('timber#6B4A32', (q * .78, .10, 0), (q * .78, .10, .86), .055, .05, .01)
    p.tiles('timber#8A6242', (-.98, .62, 0), (.98, .62, 0), (-.98, .10, 1.0), (.98, .10, 1.0), rows=4, tile=.22, th=.04, base=.07, under='timber#6B4A32')
# brick stack on the gable end, stepping in twice
p.b('stone#C9BCA4', (-w / 2 - .30, 1.35, .3), (.36, 1.45, .75), .04); p.b('stone#C9BCA4', (-w / 2 - .27, 3.0, .3), (.30, .45, .60), .10); p.chimney('stone#C9BCA4', -w / 2 - .20, .3, 3.1, 7.0, .33, .42, 2, axis='z')
with p.at((0, 0, d / 2)):
    p.lantern(.98, 1.98, 0, .28, .8); p.climber([(3.28, .1), (3.36, 1.2), (3.3, 2.1), (2.9, 2.42), (2.1, 2.36)], .19, bloom='rose', seed=4)
p.barrel(-3.15, d / 2 + .42, r=.28, h=.72, lid=False); p.pot(.95, d / 2 + .55, k=.9, bloom='yellow'); p.pot(-.85, d / 2 + .5, k=1.05, bloom='claret'); p.bush((2.95, 0, d / 2 + .32), (.48, .5, .34), n=30, bloom='rose', blooms=5, seed=2); p.bush((2.2, 0, d / 2 + .28), (.36, .3, .28), n=20, seed=3)
p.wonk(.07, lean=(.05, 0), seed=1); p.save()
