import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Gullhaven light, 20 m: chalk-white tapering tower with two broad teal bands, corbelled gallery, amber lamp room, and a snug keeper's cottage at its foot.
p = Build('lighthouse', 71); S, Q, PL, sg = 'stone#D2C6B2', 'stone#E8DCC4', 'plaster#FAF3E4', 32; TE = 'plaster#2E9093'
R = lambda y: 1.72 + 1.33 * (1 - y / 14.6) ** 1.35 if y < 14.6 else 1.72
p.lathe(S, (0, 0, 0), [(R(0) + .75, -.5), (R(0) + .62, .55), (R(0) + .50, .75), (R(0) + .1, .82)], sg, False)
ys = np.linspace(.7, 14.6, 15); bands = [(4.4, 6.9), (10.2, 12.4)]; edge = sorted(set(list(ys) + [e for b in bands for e in b]))
for a, b in zip(edge[:-1], edge[1:]): m = TE if any(l - 1e-6 <= a and b <= h_ + 1e-6 for l, h_ in bands) else PL; p.lathe(m, (0, 0, 0), [(R(a), a), (R(b), b)], sg)
for l, h_ in bands:
    for y in (l, h_): p.lathe(Q, (0, y - .07, 0), [(R(y) - .02, 0), (R(y) + .07, .03), (R(y) + .07, .11), (R(y) - .02, .14)], sg, False)
for y, a in ((3.0, 0), (5.6, 70), (8.5, 0), (8.5, 180), (11.3, -60), (11.3, 120), (13.2, 0), (5.6, 200)):
    with p.at((0, y - .6, 0), (0, a, 0)):
        with p.at((0, 0, R(y) - .05)): p.b(Q, (0, .55, -.12), (.46, .72, .20), .04); p.window(0, .05, .55, 1.1, kind='round', depth=-.09, cols=2, rows=3, surround=Q, sill=Q)
# doorway with a stepped stone porch
with p.at((0, 0, R(1) - .1)):
    p.b(Q, (0, 1.45, .0), (.95, 1.45, .55), .05); p.pitched('slate_roof', 1.5, 1.95, .75, over=.16, side=.05, rows=3, tile=.35, c=(0, 2.88, -.10), yaw=90, ridge='stone#A79C8A', seg=1, bargew=.08); p.mesh(Q, [(-.95, 2.88, .55), (.95, 2.88, .55), (0, 3.6, .55)], [(0, 1, 2)])
    with p.at((0, .32, .55)): p.door(0, 0, 1.05, 2.1, kind='round', color='marigold', style='plank', depth=-.03, step=None); p.voussoirs('stone#C4B69C', outline(0, 0, 1.05, 2.1, 'round')[1:-1], .22, -.05, .09, n=9, alt=.03)
    for i in range(3): p.b(S, (0, .24 - .14 * i, .85 + .3 * i), (.85 + .1 * i, .09, .35), .025)
    p.lantern(.78, 2.35, .55, .28, .9)
# gallery
y = 14.6; p.lathe(Q, (0, y - .5, 0), [(1.72, 0), (1.80, .10), (1.80, .22), (2.02, .36), (2.02, .48), (2.62, .56), (2.62, .76), (1.5, .76)], sg, False)
for i in range(16):
    with p.at((0, 0, 0), (0, 22.5 * i, 0)): p.b(Q, (0, y - .16, 2.02), (.09, .20, .34), .02); p.beam('iron', (0, y + .26, 2.50), (0, y + 1.28, 2.50), .028, .028); 
for yy in (y + .62, y + .95, y + 1.28): p.lathe('iron', (0, yy - .02, 0), [(2.47, 0), (2.53, 0), (2.53, .05), (2.47, .05), (2.47, 0)], sg, False)
# lamp room
p.lathe(PL, (0, y + .24, 0), [(1.35, 0), (1.35, .75)], 16); p.lathe('teal', (0, y + .95, 0), [(1.35, 0), (1.48, .04), (1.48, .16), (1.25, .20)], 16, False)
Y = y + 1.12; n = 10; G = 'glow_FFBE5C'
p.lathe(G, (0, Y, 0), [(.34, .15), (.55, .45), (.62, .85), (.55, 1.25), (.34, 1.55), (.02, 1.62)], 12); p.lathe('iron', (0, Y, 0), [(.5, 0), (.5, .1), (.2, .18), (.02, .18)], 10, False)
for i in range(n):
    a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; pa, pb = V(math.sin(a), 0, math.cos(a)) * 1.27, V(math.sin(b), 0, math.cos(b)) * 1.27; p.beam('teal', tuple(pa + V(0, Y, 0)), tuple(pa + V(0, Y + 1.85, 0)), .05, .05, up=tuple(pa))
    p.beam('teal', tuple(pa + V(0, Y + .92, 0)), tuple(pb + V(0, Y + .92, 0)), .025, .025, up=(0, 1, 0)); p.beam('teal', tuple(pa + V(0, Y + .02, 0)), tuple(pb + V(0, Y + 1.83, 0)), .018, .018, up=(0, 1, 0)) if i % 2 else p.beam('teal', tuple(pa + V(0, Y + 1.83, 0)), tuple(pb + V(0, Y + .02, 0)), .018, .018, up=(0, 1, 0))
p.lathe('teal', (0, Y + 1.8, 0), [(1.1, 0), (1.46, .0), (1.52, .06), (1.52, .18), (1.40, .22)], 20, False); p.lathe('teal', (0, Y + 2.0, 0), [(1.42, 0), (1.30, .30), (1.0, .62), (.55, .86), (.20, .95)], 20); p.lathe('plain_17696B', (0, Y + 2.92, 0), [(.22, 0), (.26, .05), (.26, .30), (.05, .42)], 10, False); p.vane((0, Y + 3.3, 0), .8, 'fish')
# keeper's cottage tucked against the tower
W3, D3, H3 = 5.2, 4.2, 2.5
with p.at((4.6, 0, -.6)):
    fr = [W(-.2, .9, 1.1, 1.1, cols=2, rows=2, sill=Q, surround='teal', shutters='teal', box=None), W(1.7, .9, .9, 1.1, cols=2, rows=2, sill=Q, surround='teal')]
    p.facade(PL, W3, H3, fr, (0, 0, D3 / 2)); p.facade(PL, W3, H3, [W(-1, .9, .9, 1, sill=Q, surround='teal'), W(1, .9, .9, 1, sill=Q, surround='teal')], (0, 0, -D3 / 2), 180); p.facade(PL, D3, H3, [D(.7, .95, 2.05, color='teal', style='plank', lintel=Q, step=S)], (W3 / 2, 0, 0), 90, top=lambda x: 1.9 * (1 - abs(x) / (D3 / 2)))
    p.plinth(S, W3, D3, .4); p.quoins(Q, W3, D3, H3, corners=((1, 1), (1, -1))); p.pitched('slate_roof', W3, D3, 1.9, over=.35, side=.25, rows=6, tile=.5, c=(0, H3, 0), ridge='stone#A79C8A', seg=1); p.chimney(PL, 1.9, 0, H3 + .9, H3 + 2.9, .36, .42, 2, axis='z', cap=Q)
    with p.at((W3 / 2, 0, 0), (0, 90, 0)): p.disc('coral', (0, H3 + .75, .02), .42, 0, .08, 16); p.disc(PL, (0, H3 + .75, .03), .24, 0, .08, 14)
p.barrel(3.0, 2.2, r=.3, h=.75, wood='plain_9A6B43'); p.crate(6.6, 2.1, wood='plain_B98A58', goods=('sky', 'plain_8FC7DE'), rot=8); p.bush((5.2, 0, 1.85), (.5, .4, .32), bloom='rose', seed=2)
p.save(dist=1.8)
