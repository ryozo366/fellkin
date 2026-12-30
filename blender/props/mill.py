import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Thistlecombe watermill: stone below, white weatherboard above, a hoist loft over the door and an overshot wheel fed by a timber flume.
# Node 'wheel': pivot on the axle, turns about local x (rotation.x += dt). The brook runs along z under the wheel at y about -0.3.
p = Build('mill', 11); w, d = 7.6, 6.2; h1, h2, rh = 2.9, 2.95, 3.0; S, T, WB = 'stone#C9BA9E', 'timber#6E4E38', 'planks_white#F2EBDC'
fr = [D(-.2, 1.5, 2.25, style='plank', double=True, color='teal', kind='seg', rise=.25, lintel='arch', key=('stone#E2D3B4', 1.3)), W(-2.55, 1.0, 1.0, 1.1, lintel='arch', kind='seg', rise=.15, box=('white', 'rose')), W(2.3, 1.0, 1.0, 1.1, lintel='arch', kind='seg', rise=.15)]
p.facade(S, w, h1, fr, (0, 0, d / 2)); p.facade(S, w, h1, [W(-2, 1, 1, 1.1, lintel=T), W(2, 1, 1, 1.1, lintel=T)], (0, 0, -d / 2), 180)
for q in (1, -1): p.facade(S, d, h1, [W(-1.6, 1.0, .9, 1.0, lintel=T), W(1.6, 1.0, .9, 1.0, lintel=T)] if q < 0 else [], (q * w / 2, 0, 0), 90 * q)
with p.at((0, 0, d / 2)): p.rubble('stone#DDCDAE', w, h1, 12, seed=3, avoid=fr)
for q in (1, -1):
    with p.at((q * w / 2, 0, 0), (0, 90 * q, 0)): p.rubble('stone#DDCDAE', d, h1, 8, seed=6 + q, avoid=[dict(x=-1.6, y=1, w=.9, h=1), dict(x=1.6, y=1, w=.9, h=1)])
p.quoins('stone#E2D3B4', w, d, h1); p.plinth('stone#B3A58C', w, d, .4, gaps=[(-1.0, .6)])
# weatherboarded floors, a hair wider than the stone, with real lapped edges
W2, D2 = w + .16, d + .16; top = lambda x: rh * (1 - abs(x) / (D2 / 2)); win = dict(cols=3, rows=3, sill='cream', surround='cream', curtains=None)
p.b(T, (0, h1 + .04, 0), (W2 / 2 + .05, .10, D2 / 2 + .05), .03)
with p.at((0, h1 + .1, 0)):
    f2 = [W(-2.5, .75, .95, 1.15, **win), D(-.2, 1.1, 1.75, style='plank', color='teal', step=None, bell=False), W(2.35, .75, .95, 1.15, **win)]
    p.facade(WB, W2, h2, f2, (0, 0, D2 / 2), depth=.14); p.facade(WB, W2, h2, [W(-1.6, .75, .95, 1.1, **win), W(1.6, .75, .95, 1.1, **win)], (0, 0, -D2 / 2), 180, depth=.14)
    for q in (1, -1): p.facade(WB, D2, h2, [W(-1.4, .75, .95, 1.1, **win), W(1.4, .75, .95, 1.1, **win)], (q * W2 / 2, 0, 0), 90 * q, depth=.14, top=top)
    for (cx, cz, yaw, L, it) in ((0, D2 / 2, 0, W2, f2), (0, -D2 / 2, 180, W2, [dict(x=-1.6, w=.95, y=.75, h=1.1), dict(x=1.6, w=.95, y=.75, h=1.1)]), (W2 / 2, 0, 90, D2, [dict(x=-1.4, w=.95, y=.75, h=1.1), dict(x=1.4, w=.95, y=.75, h=1.1)]), (-W2 / 2, 0, -90, D2, [dict(x=-1.4, w=.95, y=.75, h=1.1), dict(x=1.4, w=.95, y=.75, h=1.1)])):
        with p.at((cx, 0, cz), (0, yaw, 0)):
            y = .24
            while y < (h2 + rh - .35 if yaw % 180 else h2 - .2):
                hw = min(L / 2, L / 2 * (1 - (y + .24 - h2) / rh)); cuts = sorted((q['x'] - q['w'] / 2 - .1, q['x'] + q['w'] / 2 + .1) for q in it if q['y'] - .12 < y < q['y'] + q['h'] + .10); x0 = -hw
                for a, b in cuts + [(hw, None)]:
                    if a - x0 > .06:
                        with p.shade(p.r(.9, 1.0)): p.mesh(WB, [(x0, y - .02, .045), (a, y - .02, .045), (a, y + .22, .004), (x0, y + .22, .004), (x0, y - .02, 0), (a, y - .02, 0)], [(0, 1, 2, 3), (4, 5, 1, 0)])
                    x0 = b
                y += .24
    for sx in (-1, 1):
        for sz in (-1, 1): p.bar('cream', (sx * W2 / 2, h2 / 2, sz * D2 / 2), (.09, h2 / 2, .09), back=True)
Y = h1 + .1 + h2
p.pitched('slate_roof', W2, D2, rh, over=.4, side=.35, rows=10, tile=.5, sag=.14, c=(0, Y, 0), ridge='stone#A79C8A', bargew=.13, seg=4)
for q in (1, -1):
    with p.at((q * (W2 / 2 + .05), Y, 0), (0, 90 * q, 0)): p.window(0, .55, .8, .8, kind='round', depth=0, cols=2, rows=2, surround='cream', sill=None)
# hoist loft over the doors
with p.at((-.2, Y - .35, D2 / 2)):
    for q in (-1, 1): p.beam(T, (q * .82, -1.0, 0), (q * .82, .02, 1.25), .07, .07, .01, up=(1, 0, 0)); p.beam(T, (q * .82, .02, -.1), (q * .82, .02, 1.45), .08, .08, .012, up=(1, 0, 0))
    with p.at((0, .1, 1.3)): p.wall(WB, 1.8, 1.5, [H(0, .15, .95, 1.25, fill='dark', depth=.10, reveal='cream')], top=lambda x: .9 * (1 - abs(x) / .9), ybreaks=()); p.void(0, .15, .95, 1.25, depth=.10); p.band('cream', outline(0, .15, .95, 1.25), 0, .09, 0, .04, faces='foi', caps=True)
    for q in (-1, 1): z0, z1 = (1.3, -1.0) if q > 0 else (-1.0, 1.3); p.quad(WB, (q * .9, .1, z0), (q * .9, .1, z1), (q * .9, 1.6, z1), (q * .9, 1.6, z0))
    p.quad(T, (-.9, .1, 0), (.9, .1, 0), (.9, .1, 1.3), (-.9, .1, 1.3)); p.pitched('slate_roof', 2.7, 1.8, .9, over=.22, side=.28, rows=4, tile=.4, c=(0, 1.6, .05), yaw=90, ridge='stone#A79C8A', seg=1, bargew=.09, base=.08)
    p.beam(T, (0, 1.75, 1.2), (0, 1.75, 2.15), .07, .07, .012, up=(1, 0, 0)); p.cyl('rope', (0, 1.72, 2.0), (0, -1.35, 2.0), .02, seg=5); p.lathe('iron', (0, 1.55, 2.0), [(.02, 0), (.10, .03), (.10, .10), (.02, .13)], 8)
    p.sack((0, -2.1, 2.0), 1.0)
# wheel
cx, cy, R = w / 2 + 1.0, 1.75, 2.35; WD, WL = 'timber#8A6242', 'timber#A57A50'
with p.node('wheel', pivot=(cx, cy, 0)):
    with p.at((cx, cy, 0), (0, 90, 0)):
        N = 24; circ = lambda r, k=N: [(r * math.sin(a), r * math.cos(a)) for a in np.linspace(0, 2 * math.pi, k, endpoint=False)]
        for z in (-.50, .50): p.band(WD, circ(R - .34), 0, .30, z - .05, z + .05, closed=True, faces='foib'); p.band(WD, circ(R * .42, 12), 0, .16, z - .045, z + .045, closed=True, faces='foib')
        p.band(WL, circ(R - .36), 0, .05, -.45, .45, closed=True, faces='oi')
        for k in range(16):
            a = 2 * math.pi * k / 16; u, v = V(math.sin(a), math.cos(a), 0), V(math.cos(a), -math.sin(a), 0); q0, q1 = u * (R - .36), u * (R + .02) + v * .22; e, f = V(0, 0, .46), v * .03 - u * .01
            with p.shade(p.r(.9, 1.05)): p.mesh(WL, [q0 - e, q0 + e, q1 + e, q1 - e, q0 - e + f, q0 + e + f, q1 + e + f, q1 - e + f], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (0, 3, 7, 4), (1, 5, 6, 2)])
        for z in (-.5, .5):
            for k in range(8): a = 2 * math.pi * k / 8; p.beam(WD, (0, 0, z), (math.sin(a) * (R - .25), math.cos(a) * (R - .25), z), .065, .045)
        p.cyl(WD, (0, 0, -.62), (0, 0, .62), .22, seg=10); p.cyl('iron', (0, 0, -1.2), (0, 0, .95), .09, seg=8)
        for z in (-.63, .60): p.cyl('iron', (0, 0, z), (0, 0, z + .05), .27, seg=10)
# outer bearing wall, sluice flume on trestles
p.b(S, (cx + .98, .15, 0), (.26, 1.35, 1.15), .05); p.b('stone#E2D3B4', (cx + .98, 1.55, 0), (.32, .08, 1.22), .03); p.b(T, (cx + .98, 1.72, 0), (.16, .12, .30), .02)
fy = cy + R + .16
for q in (-1, 1): p.b(T, (cx + q * .42, fy + .20, -2.35), (.045, .24, 2.45), .012)
p.b(T, (cx, fy, -2.35), (.42, .045, 2.45), .012); p.mesh('plain_6FC3D4', [(cx - .37, fy + .26, -4.78), (cx - .37, fy + .26, .10), (cx + .37, fy + .26, .10), (cx + .37, fy + .26, -4.78)], [(0, 1, 2, 3)]); p.mesh('plain_A5DEE4', [(cx - .36, fy + .26, .10), (cx - .34, fy + .12, .34), (cx + .34, fy + .12, .34), (cx + .36, fy + .26, .10), (cx - .32, fy - .22, .52), (cx + .32, fy - .22, .52)], [(0, 1, 2, 3), (1, 4, 5, 2)])
for z in (-4.5, -2.6):
    for q in (-1, 1): p.beam(T, (cx + q * .72, -.9, z), (cx + q * .40, fy, z), .07, .07, .012)
    p.beam(T, (cx - .62, 1.4, z), (cx + .62, 1.4, z), .05, .05); p.beam(T, (cx - .58, 1.45, z), (cx + .50, 3.3, z), .04, .04)
    p.beam(T, (cx - .55, fy - .02, z), (cx + .55, fy - .02, z), .06, .06)
p.barrel(1.15, d / 2 + .5, r=.3, h=.78); p.sack((1.8, 0, d / 2 + .5), .95); p.sack((2.4, 0, d / 2 + .42), .85, 'plain_DCC79C')
p.bush((-3.3, 0, d / 2 + .3), (.45, .42, .34), bloom='yellow', blooms=6, seed=3); p.vane((-w / 2 + .3, Y + rh + .05, 0), 1.0, 'arrow')
p.wonk(.05, seed=3); p.save(dist=1.8)
