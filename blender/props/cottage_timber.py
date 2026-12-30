import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Rosy limewash and crooked oak: a jettied upper floor, big cross-gable, oriel window and a tall brick stack, all leaning companionably.
p = Build('cottage_timber', 7); T, PK, B = 'timber#5E4030', 'plaster#F1BFA2', 'stone#D9CDB6'; w, d, h1, h2, j = 6.6, 4.9, 2.55, 2.25, .38; Y = h1 + .28; Z = d / 2 + j; rh = 2.9
front = [W(-2.05, .95, 1.5, 1.1, cols=6, rows=3, mull=2, lead=True, frame=T, sill=T, lintel=T), D(.25, 1.05, 2.1, style='plank', color='claret', kind='seg', rise=.18, frame=T, step='stone'), W(2.2, .95, 1.2, 1.1, cols=4, rows=3, mull=2, frame=T, sill=T, lintel=T, box=('yellow', 'coral'))]
p.facade(B, w, h1, front, (0, 0, d / 2)); p.facade(B, w, h1, [W(-1.8, 1, .9, 1, frame=T, sill=T, lintel=T), W(1.8, 1, .9, 1, frame=T, sill=T, lintel=T)], (0, 0, -d / 2), 180)
for q in (1, -1): p.facade(B, d, h1, [W(-.6, 1.0, .9, 1.0, frame=T, sill=T, lintel=T)] if q > 0 else [], (q * w / 2, 0, 0), 90 * q)
p.plinth('stone', w, d, .38, gaps=[(-.42, .92)])
# jetty: bressummer, joist ends, brackets
p.b(T, (0, h1 + .14, j / 2), (w / 2 + .10, .16, d / 2 + j / 2 + .04), .04)
for i in range(11): x = -w / 2 + .15 + (w - .3) * i / 10; p.b(T, (x, h1 - .06, d / 2 + j / 2), (.055, .07, j / 2 + .06), .012)
for x in (-w / 2 + .1, -.95, 1.32, w / 2 - .1): p.beam(T, (x, h1 - .75, d / 2 + .04), (x, h1 - .06, Z - .04), .06, .06, .01, up=(1, 0, 0))
# upper floor walls
dd = d + j; zc = j / 2; up = dict(frame=T, sill=T, cols=3, rows=3, curtains='white')
with p.at((0, Y, zc)):
    fr = [W(2.1, .72, 1.2, 1.05, **up)]; p.facade(PK, w + .1, h2, fr, (0, 0, dd / 2), depth=.16); p.facade(PK, w + .1, h2, [W(-1.5, .75, 1.0, 1.0, **up), W(1.5, .75, 1.0, 1.0, **up)], (0, 0, -dd / 2), 180, depth=.16)
    top = lambda x: rh * (1 - abs(x) / (dd / 2))
    for q in (1, -1): p.facade(PK, dd, h2, [W(0, .75, 1.0, 1.0, **up)] if q > 0 else [], (q * (w / 2 + .05), 0, 0), 90 * q, depth=.16, top=top)
def frame(hw, h, posts, braces, rail=None, z=0):
    for x in posts: p.bar(T, (x, h / 2, z), (.075, h / 2, .055))
    if rail: [p.bar(T, ((a + b) / 2, y, z), ((b - a) / 2, .06, .05)) for a, b, y in rail]
    p.bar(T, (0, h - .07, z), (hw, .085, .065)); p.bar(T, (0, .06, z), (hw, .08, .06))
    for a, b, c in braces: p.curved(T, a, b, c, .06, .05, 4, z)
with p.at((0, Y, zc)):
    with p.at((0, 0, dd / 2)): frame(w / 2 + .1, h2, (-w / 2, 1.32, 2.86, w / 2), [((1.32, .7), (.55, h2 - .1), -.12)], [(1.32, w / 2, .62)])
    with p.at((0, 0, -dd / 2), (0, 180, 0)): frame(w / 2 + .1, h2, (-w / 2, -2.15, -.85, .85, 2.15, w / 2), [((-.80, .1), (-.05, h2 - .1), .12), ((.80, .1), (.05, h2 - .1), -.12)], [(-2.15, -.85, .62), (.85, 2.15, .62)])
    for q in (1, -1):
        with p.at((q * (w / 2 + .05), 0, 0), (0, 90 * q, 0)):
            frame(dd / 2, h2, (-dd / 2 + .06, -.68, .68, dd / 2 - .06), [((-dd / 2 + .1, .25), (-.74, h2 - .15), .14), ((dd / 2 - .1, .25), (.74, h2 - .15), -.14)], [(-.68, .68, .62)])
            p.bar(T, (0, h2 + rh * .42, 0), (dd / 2 * .56, .07, .05)); p.bar(T, (0, h2 + rh * .45, 0), (.07, rh * .47, .05)); p.curved(T, (-1.5, h2), (-.1, h2 + rh * .72), -.10, .06, .05, 4); p.curved(T, (1.5, h2), (.1, h2 + rh * .72), .10, .06, .05, 4)
p.pitched('tile_roof', w + .1, dd, rh, over=.36, side=.34, rows=10, tile=.42, sag=.22, c=(0, Y + h2, zc), barge=T, bargew=.14, seg=5, tones=.22)
# cross-gable with oriel
gw, gh, gx, gz = 3.3, 2.75, -1.45, Z + .16
with p.at((gx, Y, gz)):
    p.wall(PK, gw, h2, [], top=lambda x: gh * (1 - abs(x) / (gw / 2)))
    for q in (-1, 1): a, b = (0, -.5) if q > 0 else (-.5, 0); p.mesh(PK, [(q * gw / 2, 0, a), (q * gw / 2, 0, b), (q * gw / 2, h2, b), (q * gw / 2, h2, a)], [(0, 1, 2, 3)])
    p.b(T, (0, .02, -.08), (gw / 2 + .08, .12, .16), .03); frame(gw / 2, h2, (-gw / 2 + .07, gw / 2 - .07), [((-1.5, .2), (-.86, h2 - .5), .15), ((1.5, .2), (.86, h2 - .5), -.15)]); p.bar(T, (0, h2 + .9, 0), (gw / 2 * .66, .065, .05))
    p.curved(T, (-1.45, h2 + .02), (-.05, h2 + 1.9), .16, .06, .05, 5); p.curved(T, (1.45, h2 + .02), (.05, h2 + 1.9), -.16, .06, .05, 5); p.puff('brass', (0, h2 + 1.55, .07), .13, jit=0)
    p.pitched('tile_roof', 2.9, gw, gh, over=.32, side=.12, rows=8, tile=.40, c=(0, h2, -1.1), yaw=90, barge=T, bargew=.15, seg=2, tones=.22); p.finial(T, (0, h2 + gh + .05, .42), .8)
    # oriel
    p.b(T, (0, .52, .26), (.92, .07, .34), .03); p.b(T, (0, .34, .16), (.66, .14, .20), .05, taper=1.3); p.b(T, (0, .14, .08), (.36, .10, .12), .04)
    p.window(0, .58, 1.36, 1.22, depth=-.42, cols=6, rows=3, mull=2, frame=T, sill=None); p.fill('glass', [(-.7, .58), (-.7, 1.8), (.7, 1.8), (.7, .58)], .41)
    for q in (-1, 1): 
        with p.at((q * .72, .58, .23), (0, 90 * q, 0)): p.window(0, 0, .42, 1.22, depth=0, cols=1, rows=3, frame=T, sill=None); p.fill(T, [(-.23, 0), (-.23, 1.22), (.23, 1.22), (.23, 0)], -.01)
    p.tiles('tile_roof', (-.80, 2.22, .02), (.80, 2.22, .02), (-.96, 1.84, .66), (.96, 1.84, .66), rows=2, tile=.3, th=.04, base=.07, under=T, seg=1)
p.b('brick', (w / 2 + .28, 1.5, -1.3), (.36, 1.6, .72), .05); p.b('brick', (w / 2 + .24, 3.25, -1.3), (.30, .35, .56), .10); p.chimney('brick', w / 2 + .22, -1.3, 3.3, 8.7, .28, .50, 3, axis='z')
with p.at((0, 0, d / 2)): p.lantern(1.12, 1.95, 0, .28, .8)
p.barrel(-3.1, d / 2 + .75, r=.27, h=.7); p.crate(-2.45, d / 2 + .75, goods=('red', 'coral', 'sage'), rot=12)
p.wonk(.085, lean=(-.06, .05), seed=4, H=6); p.save()
