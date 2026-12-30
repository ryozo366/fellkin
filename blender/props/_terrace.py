"""Brasswick terrace houses: 6 m wide, 8 m deep, three storeys, same eaves and ridge so any order joins up side by side (party walls at x=±3, front at z=+4)."""
from _arch import *
W_, D_, F1, F2, F3 = 6.0, 8.0, 3.3, 2.85, 2.6; HT = F1 + F2 + F3; RH = 2.7; ZF = D_ / 2
ST = 'stone#E3D7BE'
def shell(p, wall, front, back=None, right=None, plinth=True):
    p.facade(wall, W_, HT, front, (0, 0, ZF)); b = back or [W(-1.6, 1.0, 1.0, 1.4, lintel=ST), D(1.5, .95, 2.1, color='navy', step=ST, lintel=ST)] + [W(x, y, 1.0, 1.4, lintel=ST) for y in (F1 + .75, F1 + F2 + .6) for x in (-1.5, 1.5)]
    p.facade(wall, W_, HT, b, (0, 0, -ZF), 180); top = lambda x: RH * (1 - abs(x) / ZF)
    p.facade(wall, D_, HT, right or [], (W_ / 2, 0, 0), 90, top=top); p.facade(wall, D_, HT, [], (-W_ / 2, 0, 0), -90, top=top)
def roof(p, mat='slate_roof', ridge='terra', faces=(1, -1)):
    p.pitched(mat, W_, D_, RH, over=.28, side=0, rows=9, tile=.5, c=(0, HT, 0), ridge=ridge, barge=None, seg=1, faces=faces)
def stack(p, x=2.62, z=-1.0, pots=4, mat='brick'): p.b(mat, (x, HT + RH + .1, z), (.36, 1.25, .95), .04); p.chimney(mat, x, z, HT + 1.6, HT + RH + 1.35, .36, .95, pots, axis='z', cap=ST)
def cornice(p, mat=ST, y=HT, dent=True, x0=-3.0, x1=3.0):
    c, hw = (x0 + x1) / 2, (x1 - x0) / 2; p.b(mat, (c, y - .08, ZF + .10), (hw, .10, .16), .025); p.b(mat, (c, y - .42, ZF + .03), (hw, .05, .07), .015)
    if dent:
        n = int(hw * 2 / .42)
        for i in range(n): p.bar(mat, (x0 + (i + .5) * hw * 2 / n, y - .26, ZF + .06), (.075, .09, .08))
def strings(p, ys, mat=ST, x0=-3.0, x1=3.0):
    for y in ys: p.b(mat, ((x0 + x1) / 2, y, ZF + .02), ((x1 - x0) / 2, .09, .08), .02)
def pilaster(p, x, y0, y1, mat=ST, w=.16): p.b(mat, (x, (y0 + y1) / 2, ZF + .03), (w, (y1 - y0) / 2, .06), .02)
def railing(p, x0, x1, z, y=0, h=.95, n=None, mat='iron'):
    L = x1 - x0; n = n or max(2, round(L / .16)); p.bar(mat, ((x0 + x1) / 2, y + h, z), (L / 2, .025, .025), back=True); p.bar(mat, ((x0 + x1) / 2, y + .12, z), (L / 2, .018, .018), back=True)
    for i in range(n + 1): x = x0 + L * i / n; p.beam(mat, (x, y, z), (x, y + h + (.12 if i % 4 else .20), z), .013 if i % 4 else .024, .013 if i % 4 else .024)
def area(p, xd, w=1.3):
    """Front steps with a low wall and railings either side."""
    p.b(ST, (xd, .02, ZF + .75), (w / 2 + .25, .10, .75), .02)
def base(p, xd, w=1.15, x0=-3.0, x1=3.0):
    for a, b in ((x0, xd - w / 2 - .06), (xd + w / 2 + .06, x1)):
        if b - a > .05: p.b(ST, ((a + b) / 2, .2, ZF + .03), ((b - a) / 2, .30, .09), .02)
def settle(p, a=.02, seed=1):
    """Gentle wobble that fades to nothing at the party walls, so neighbours always meet."""
    def f(P): x, y, z = P.T; k = np.clip((y - .4) / 9, 0, 1) * np.clip(1 - (np.abs(x) / 3) ** 6, 0, 1); return np.c_[x + k * a * np.sin(z * .5 + y * .7 + seed), y + k * a * np.sin(x * .8 + seed), z + k * a * np.sin(x * .7 + y * .6 + seed)]
    return p.warp(f)
