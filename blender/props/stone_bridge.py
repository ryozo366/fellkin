import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _bridge import *
# Packhorse bridge over the Mere, 24 m along z, 5 m between parapets. Deck y = 1.4 * (1 - (z/12)^2), flush with the bank (y=0) at both ends; piers reach y=-5.
p = Build('stone_bridge', 121); L, RS = 24.0, 1.4; S, Q, DK = 'stone#C6B99F', 'stone#E2D5B9', 'stone#A99C87'; dy = lambda z: deck(z, L, RS); X = 2.98; BOT = -5.0
arches = [(0, 9.0, 2.75), (8.25, 4.5, 1.75), (-8.25, 4.5, 1.75)]; spring = {0: -1.95, 8.25: -1.72, -8.25: -1.72}
def soffit(z):
    for c, w, r in arches:
        if abs(z - c) < w / 2 - 1e-6: P = curve(w, r, 'seg', 24); return spring[c] + float(np.interp(z - c, [q[0] for q in P], [q[1] for q in P]))
    return BOT
edges = sorted({-L / 2 - 1.2, L / 2 + 1.2, -L / 2, L / 2} | {c + s * w / 2 for c, w, r in arches for s in (-1, 1)}); zs = []
for a, b in zip(edges[:-1], edges[1:]): n = max(2, int((b - a) / .62)); zs.append(list(np.linspace(a, b, n + 1)))
top = lambda z: dy(max(-L / 2, min(L / 2, z)))
for seg in zs:
    m = sum(seg) / len(seg); arch = soffit(m) > BOT + .01
    for z0, z1 in zip(seg[:-1], seg[1:]):
        e = 1e-4; b0, b1 = (soffit(z0 + e), soffit(z1 - e)) if arch else (BOT, BOT)
        for q in (1, -1): f = [(q * X, b1, z1), (q * X, b0, z0), (q * X, top(z0), z0), (q * X, top(z1), z1)]; p.mesh(S, f if q > 0 else f[::-1], [(0, 1, 2, 3)])
        if arch: p.quad(DK, (-X, b0, z0), (X, b0, z0), (X, b1, z1), (-X, b1, z1))
for c, w, r in arches:
    for s_ in (-1, 1): z = c + s_ * w / 2; f = [(-X, BOT, z), (X, BOT, z), (X, spring[c], z), (-X, spring[c], z)]; p.mesh(DK, f if s_ < 0 else f[::-1], [(0, 1, 2, 3)])
    for q in (1, -1):
        with p.at((q * X, spring[c], c), (0, 90 * q, 0)): p.voussoirs(Q, curve(w, r, 'seg', 24), .50 if w > 5 else .40, -.10, .10, n=19 if w > 5 else 11, key=('stone#EDE2C9', 1.3), alt=.09)
        with p.at((q * X, 0, c), (0, 90 * q, 0)):
            for s_ in (-1, 1): p.b(Q, (s_ * (w / 2 + .18), spring[c] - .16, .02), (.36, .14, .12), .03)
# cutwaters: pointed piers with sloping caps
for zc in (5.25, -5.25):
    for q in (1, -1):
        y1 = -.35; P = [(q * X, zc - .78), (q * (X + 1.35), zc), (q * X, zc + .78)]; P = P if q > 0 else P[::-1]
        for a, b in zip(P[:-1], P[1:]): f = [(a[0], BOT, a[1]), (b[0], BOT, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])]; p.mesh(S, f[::-1], [(0, 1, 2, 3)]); apex = (q * X, y1 + 1.0, zc); o = lambda v: (v[0] + (.12 * q if abs(v[0]) > X + .1 else 0), y1, v[1] + (.10 if v[1] > zc else -.10 if v[1] < zc else 0)); p.mesh(Q, [o(b), o(a), apex], [(0, 1, 2)])
        for yy in (-1.95,): f0 = P[0], P[1], P[2]; [p.beam(Q, (a[0], yy, a[1]), (b[0], yy, b[1]), .10, .10, up=(0, 1, 0)) for a, b in zip(P[:-1], P[1:])]
# road and parapets
z_all = list(np.linspace(-L / 2 - 1.2, L / 2 + 1.2, 31)); ribbon(p, 'cobble#B9AE9D', z_all, lambda z: top(z), -2.5, 2.5)
for q in (-1, 1): ribbon(p, Q, z_all, lambda z: top(z) + .05, q * 2.5 - .16, q * 2.5 + .16)
n = 20; zz = np.linspace(-L / 2 - .9, L / 2 + .9, n + 1)
for q in (1, -1):
    for i in range(n):
        a, b = zz[i], zz[i + 1]; ya, yb = top(a), top(b)
        for x, s_ in ((q * 2.5, -1), (q * X, 1)): f = [(x, ya - .02, a), (x, yb - .02, b), (x, yb + .86, b), (x, ya + .86, a)]; p.mesh(S, f if s_ * q < 0 else f[::-1], [(0, 1, 2, 3)])
        with p.shade(p.r(.93, 1.05)): p.beam(Q, (q * 2.74, ya + .93, a + .015), (q * 2.74, yb + .93, b - .015), .34, .10, .035, up=(0, 1, 0))
        if i % 3 == 1: p.b(Q, (q * (X + .01), (ya + yb) / 2 + .42, (a + b) / 2), (.03, .10, .24), .02)
    for i in range(24): a, b = -12 + i, -11 + i; p.beam(Q, (q * (X + .03), dy(a) - .10, a), (q * (X + .03), dy(b) - .10, b), .09, .08, up=(0, 1, 0), cap=False)
    for s_ in (-1, 1):
        x, z = q * 2.74, s_ * (L / 2 + 1.0); p.b(S, (x, .30, z), (.42, .95, .42), .05); p.b(Q, (x, 1.30, z), (.52, .09, .52), .035); p.b(Q, (x, 1.45, z), (.40, .08, .40), .03)
        if s_ * q > 0: p.beam('iron', (x, 1.5, z), (x, 2.5, z), .04, .04); p.lathe('iron', (x, 2.38, z), [(.05, 0), (.16, .06), (.16, .10), (.05, .10)], 6, False); p.lathe('glow_FFBE5C', (x, 2.48, z), [(.10, 0), (.15, .34)], 6, False); p.lathe('iron', (x, 2.80, z), [(.21, 0), (.12, .12), (.03, .20), (.02, .30)], 6, False)
        else: p.puff(Q, (x, 1.80, z), .32, 2, jit=0)
with p.at((X + .02, 0, 0), (0, 90, 0)): p.climber([(-10.9, -1.6), (-10.6, -.4), (-10.0, .55), (-8.8, 1.1)], .34, z=.06, seed=4); 
with p.at((-X - .02, 0, 0), (0, -90, 0)): p.climber([(6.2, -2.6), (5.6, -1.0), (6.0, .4)], .32, z=.05, seed=6)
p.save(dist=1.8, ground=False)
