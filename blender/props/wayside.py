import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# The Wayside: a travellers' rest-house. Sweeping plum-slate hipped roof with a lit lantern cupola, a great round-headed glazed entrance and a teacup sign.
p = Build('wayside', 51); PL, S, Q, RF, T = 'plaster#F8ECD2', 'stone#CDBFA6', 'stone#E6D8BB', 'slate_roof#80527C', 'timber#6E4A38'; w, d, h, rh = 11.0, 8.0, 3.7, 3.3; z = d / 2
win = dict(cols=4, rows=3, mull=2, surround='plum', sill=Q, curtains='yellow', box=('marigold', 'white'))
fr = [W(-3.75, 1.0, 1.9, 1.6, **win), W(3.75, 1.0, 1.9, 1.6, **win)]
p.facade(PL, w, h, fr, (0, 0, z)); p.facade(PL, w, h, [W(-3.4, 1.0, 1.3, 1.4, surround='plum', sill=Q), W(0, 1.0, 1.3, 1.4, surround='plum', sill=Q), D(3.2, 1.1, 2.2, color='plum', style='plank', step=S)], (0, 0, -z), 180)
for q in (1, -1): p.facade(PL, d, h, [W(-2, 1.0, 1.5, 1.5, surround='plum', sill=Q, cols=3), W(2, 1.0, 1.5, 1.5, surround='plum', sill=Q, cols=3)], (q * w / 2, 0, 0), 90 * q)
p.plinth(S, w, d, .55, gaps=[(-1.95, 1.95)]); p.quoins(Q, w, d, h, course=.42, a=.34, b=.2)
# bell-cast hipped roof: a shallow skirt under a steep upper pitch
def hip(y0, hw0, hd0, y1, hw1, hd1, rows, tile=.56, **k):
    A = [(-hw1, y1, hd1), (hw1, y1, hd1), (hw1, y1, -hd1), (-hw1, y1, -hd1)]; B = [(-hw0, y0, hd0), (hw0, y0, hd0), (hw0, y0, -hd0), (-hw0, y0, -hd0)]
    for i in range(4): j = (i + 1) % 4; p.tiles(RF, A[i], A[j], B[i], B[j], rows=rows, tile=tile, **k)
hip(h - .38, w / 2 + .75, d / 2 + .75, h + .42, w / 2 - .25, d / 2 - .25, 3, base=.12, seg=1, under='cream'); hip(h + .40, w / 2 - .25, d / 2 - .25, h + rh, 2.3, .02, 6, base=0)
rd = [(-2.3, h + rh, 0), (2.3, h + rh, 0)]; p.ridge('plum', (-2.35, h + rh + .02, 0), (2.35, h + rh + .02, 0), r=.15)
for sx in (-1, 1):
    for sz in (-1, 1): p.ridge('plum', (sx * 2.3, h + rh, 0), (sx * (w / 2 - .25), h + .46, sz * (d / 2 - .25)), r=.12); p.ridge('plum', (sx * (w / 2 - .25), h + .46, sz * (d / 2 - .25)), (sx * (w / 2 + .75), h - .32, sz * (d / 2 + .75)), r=.12)
# entrance: projecting gabled bay with a big arched screen
gw, gd, gh = 4.0, 1.5, 3.9; gz = z + gd; gr = 2.5; top = lambda x: gr * (1 - abs(x) / (gw / 2))
arch = dict(x=0, y=0, w=2.7, h=3.55, kind='round'); p.facade(PL, gw, gh, [H(**{k: v for k, v in arch.items()}, fill=None)], (0, 0, gz), top=top)
for q in (-1, 1): a, b = (gd + 1.2, 0) if q > 0 else (0, gd + 1.2); p.quad(PL, (q * gw / 2, 0, gz - (gd + 1.2 - a)), (q * gw / 2, 0, gz - (gd + 1.2 - b)), (q * gw / 2, gh, gz - (gd + 1.2 - b)), (q * gw / 2, gh, gz - (gd + 1.2 - a)))
with p.at((0, 0, gz)):
    o = outline(**arch); p.fill('glass', o, -.22); p.band('plum', o, -.13, 0, -.25, -.08, faces='fi'); p.voussoirs(Q, o[1:-1], .36, -.05, .07, n=15, key=('stone#F2E7CE', 1.35), alt=.07)
    for q in (-1, 1): p.bar('plum', (q * .72, 1.15, -.18), (.06, 1.15, .07)); p.b(Q, (q * (1.35 + .19 + .02), 1.08, .01), (.20, 1.08, .07), .03)
    p.bar('plum', (0, 2.25, -.17), (1.32, .09, .09)); p.disc('marigold', (0, 2.25, -.06), .15, 0, .06, 12)
    for a in (-60, -30, 0, 30, 60): t = math.radians(a); p.beam('plum', (0, 2.25, -.18), (math.sin(t) * 1.28, 2.25 + math.cos(t) * 1.24, -.18), .03, .04)
    for q in (-1, 1):
        p.b('plum', (q * .33, 1.1, -.17), (.315, 1.08, .035), .012); p.bar('glass', (q * .33, 1.42, -.135), (.20, .56, .012)); p.b('plum', (q * .33, .42, -.135), (.20, .24, .02), .012); p.cyl('brass', (q * .09, .95, -.09), (q * .09, 1.45, -.09), .025, seg=6)
        p.bar('cream', (q * 1.03, 1.62, -.17), (.02, .55, .03)); p.bar('plum', (q * 1.03, 1.05, -.17), (.25, .05, .05)); p.b('plum', (q * 1.03, .55, -.18), (.25, .45, .05), .02)
    p.disc(Q, (0, 4.95, -.02), .66, 0, .08, 24); p.disc('plum', (0, 4.95, .03), .56, 0, .05, 24)
    with p.at((0, 4.95, .08), scale=.40): cup = lambda s: (s.plate('cream', [(-.62, .22), (-.52, -.36), (-.26, -.58), (.26, -.58), (.52, -.36), (.62, .22)], 0, .05, back=False), s.band('cream', [(.56, .10), (.88, .06), (.86, -.26), (.48, -.30)], -.07, .07, 0, .05, faces='fio'), s.plate('cream', [(-.80, -.70), (.80, -.70), (.66, -.84), (-.66, -.84)], 0, .05, back=False), [s.curved('marigold', (x, .40), (x, 1.0), .28, .06, .05, 5) for x in (-.26, .06, .38)], s.plate('claret', [(0, -.38), (-.20, -.14), (-.18, .0), (-.06, .02), (0, -.06), (.06, .02), (.18, .0), (.20, -.14)], .05, .07, back=False)); cup(p)
    for i in range(2): p.b(S, (0, .08 - .13 * i, .42 + .34 * i), (1.95 + .2 * i, .08, .55), .03)
    for q in (-1, 1): p.lantern(q * 1.80, 2.7, .02, .34, 1.15)
p.pitched(RF, gd + 3.4, gw, gr, over=.38, side=.0, rows=7, tile=.45, c=(0, gh, gz - (gd + 3.4) / 2 + .30), yaw=90, ridge='plum', barge='plum', bargew=.15, seg=1, base=.12); p.finial('brass', (0, gh + gr + .05, gz + .28), 1.0)
# lantern cupola
Y = h + rh - .35
with p.at((0, Y, 0)):
    p.lathe('plum', (0, 0, 0), [(1.12, 0), (1.12, .62), (1.22, .66), (1.22, .80), (.9, .80)], 8, False); p.lathe('glow_FFBE5C', (0, .78, 0), [(.78, 0), (.78, 1.15)], 8, False)
    for i in range(8): a = math.pi * 2 * i / 8; c = (math.sin(a) * .84, math.cos(a) * .84); p.beam('cream', (c[0], .78, c[1]), (c[0], 1.98, c[1]), .07, .07, up=(c[0], 0, c[1]))
    for i in range(8):
        a = 45 * i + 22.5
        with p.at((0, 0, 0), (0, a, 0)): p.bar('cream', (0, 1.35, .755), (.30, .03, .03))
    p.lathe('cream', (0, 1.92, 0), [(.80, 0), (1.0, .02), (1.0, .14), (.8, .16)], 8, False); p.cone(RF, (0, 2.04, 0), 1.18, 1.25, rows=4, seg=8, flare=.5); p.finial('brass', (0, 3.2, 0), 1.2)
p.chimney(S, 4.1, -1.2, h + .8, h + 3.6, .42, .60, 2, axis='z', cap=Q)
# hanging sign, benches, planting
with p.at((-w / 2 + .15, 0, z)): p.hangsign(0, 3.05, lambda s: cup(s), out=1.15, hw=.44, hh=.40, board='plum', rim='brass')
for x in (-3.75,): 
    with p.at((x, 0, z + .75)):
        for q in (-1, 1): p.bar(T, (q * .72, .22, 0), (.05, .22, .2), back=True); p.beam(T, (q * .72, .4, -.18), (q * .72, .95, -.26), .04, .04)
        for i in range(3): p.b('timber#A8764C', (0, .46, -.15 + .15 * i), (.88, .025, .065), 0)
        for i in range(2): p.b('timber#A8764C', (0, .66 + .18 * i, -.24 - .02 * i), (.88, .06, .02), 0)
for q in (-1, 1): p.pot(q * 2.35, gz + .15, k=1.25, bloom='marigold')
p.bush((2.9, 0, z + .4), (.5, .45, .36), bloom='lilac', blooms=8, seed=3); p.bush((4.0, 0, z + .4), (.6, .5, .38), bloom='lilac', blooms=9, seed=5); p.bush((5.0, 0, z + .4), (.45, .42, .36), bloom='lilac', blooms=7, seed=6)
p.wonk(.04, seed=7); p.save(dist=1.8)
