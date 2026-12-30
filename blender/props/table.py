import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _room import *
# Kitchen table, 1.8 x .95 x .76 m, laid for tea: gingham runner, teapot, two cups and a plate of scones.
p = Build('table', 201); w, d, h = 1.8, .95, .76
for i in range(4):
    with p.shade(p.r(.94, 1.05)): p.b(OAKL, (0, h - .022, -d / 2 + d * (i + .5) / 4), (w / 2, .024, d / 8 - .003), .010)
for q in (-1, 1): p.b(OAK, (q * (w / 2 - .04), h - .02, 0), (.045, .028, d / 2 + .004), .012); p.b(OAK, (0, h - .095, q * (d / 2 - .10)), (w / 2 - .16, .05, .016), .006); p.b(OAK, (q * (w / 2 - .16), h - .095, 0), (.016, .05, d / 2 - .11), .006)
for sx in (-1, 1):
    for sz in (-1, 1): p.b(OAK, (sx * (w / 2 - .14), h - .11, sz * (d / 2 - .11)), (.05, .065, .05), .01); p.lathe(OAK, (sx * (w / 2 - .14), 0, sz * (d / 2 - .11)), [(.026, 0), (.034, .02), (.034, .05), (.026, .07), (.032, .22), (.043, .40), (.045, .48), (.034, .53), (.046, .555), (.046, .575), (.036, .60)], 10)
n, m = 14, 4; cw, cd = 2 * .98 / n, .40 / m   # gingham runner with hanging ends
for i in range(n):
    for j in range(m):
        x0 = -.98 + cw * i; z0 = -.20 + cd * j; k = (i % 2) + (j % 2); c = ('claret', 'plain_D98A93', 'chalk')[k]
        f = lambda x: (x, h + .006) if abs(x) < w / 2 + .004 else (math.copysign(w / 2 + .010, x), h + .004 - (abs(x) - w / 2 - .004) * 2.2)
        (xa, ya), (xb, yb) = f(x0), f(x0 + cw); p.quad(c, (xa, ya, z0 + cd), (xb, yb, z0 + cd), (xb, yb, z0), (xa, ya, z0))
y = h + .008; teapot(p, .02, y, -.04, 1.15, 'teal', 20); teacup(p, -.42, y, .24, 1.15, 'white'); teacup(p, .46, y, -.26, 1.15, 'white')
p.lathe('white', (-.42, y, -.10), [(.05, 0), (.13, .012), (.15, .024), (.10, .016)], 16)
for i in range(4): a = i * 1.9; q = (-.42 + (.06 * math.cos(a) if i < 3 else 0), y + .02 + (.045 if i == 3 else 0), -.10 + (.06 * math.sin(a) if i < 3 else 0)); p.lathe('plain_E0A860', q, [(.035, 0), (.048, .012), (.046, .038), (.02, .05), (.001, .052)], 9)
p.lathe('coral', (.44, y, .16), [(.035, 0), (.042, .01), (.042, .06), (.03, .07)], 10); p.lathe('cream', (.44, y + .068, .16), [(.044, 0), (.046, .012), (.001, .02)], 10); p.lathe('sky', (.72, y, -.02), [(.04, 0), (.055, .03), (.05, .10), (.03, .14), (.038, .16)], 10); [(p.beam('leafdk', (.72, y + .14, -.02), (.72 + .06 * math.cos(a), y + .27 + .03 * math.sin(a * 2), -.02 + .06 * math.sin(a)), .004, .004), p.puff(('yellow', 'white', 'rose', 'yellow', 'coral')[i], (.72 + .062 * math.cos(a), y + .285 + .03 * math.sin(a * 2), -.02 + .062 * math.sin(a)), .032, 2, jit=.05)) for i, a in enumerate(np.linspace(0, 5.2, 5))]
p.save(dist=.5)
