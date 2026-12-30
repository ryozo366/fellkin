import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _room import *
# Single bed, 1.15 x 2.15 m, headboard at -z: turned posts, a plump patchwork quilt in club colours, folded sheet and a big pillow.
p = Build('bed', 221); w, L = 1.15, 2.1; hw, hl = w / 2, L / 2
for sx in (-1, 1):
    for z, h in ((-hl, 1.18), (hl, .74)): p.lathe(OAK, (sx * hw, 0, z), [(.035, 0), (.05, .03), (.035, .10), (.045, .2), (.045, h - .16), (.055, h - .14), (.04, h - .10), (.06, h - .05), (.045, h), (.001, h + .02)], 10)
    p.b(OAK, (sx * (hw - .01), .30, 0), (.03, .09, hl - .04), .012)
def board(z, h, f):
    pts = [(-hw + .03, .30), (hw - .03, .30), (hw - .03, h - .12), (hw * .62, h - .06), (hw * .34, h + .04), (0, h + .08), (-hw * .34, h + .04), (-hw * .62, h - .06), (-hw + .03, h - .12)]; p.plate(OAKL, pts, -.022, .022, (0, 0, z)); p.band(OAK, pts[:1:-1] + [], -.0, .035, z - .034, z + .034, faces='foib', caps=True)
board(-hl, 1.05, 1); board(hl, .62, -1)
with p.at((0, .86, -hl + .024), scale=.17): p.hare('cream', .08)
with p.at((0, .50, hl + .024), scale=.11): p.hare('cream', .08)
p.b('cream', (0, .42, 0), (hw - .05, .13, hl - .05), .05)
# quilt: soft pillow-top grid of patches draped over the sides
nx, nz = 9, 11; z0, z1 = -.42, hl - .03; pal = ('teal', 'cream', 'marigold', 'claret', 'cream', 'sage', 'coral', 'cream', 'navy'); W2 = 1.62
def surf(u, v):
    s = -W2 / 2 + W2 * u; z = z0 + (z1 - z0) * v; e = hw + .035; r = .10; top = .60; flat = e - r
    if abs(s) <= flat: x, y = s, top
    elif abs(s) <= flat + r * 1.57: t = (abs(s) - flat) / r; x, y = math.copysign(flat + r * math.sin(t), s), top - r + r * math.cos(t)
    else: x, y = math.copysign(e + .012 * math.sin(z * 9), s), top - r - (abs(s) - flat - r * 1.57)
    return V(x, y + .018 * math.sin(z * 4 + 1) * (abs(s) < flat), z)
for i in range(nx):
    for j in range(nz):
        c = pal[(i * 2 + j * 5) % 9]; g = 2; vv, ff = [], []
        for a in range(g + 1):
            for b in range(g + 1): u, v = (i + a / g) / nx, (j + b / g) / nz; q = surf(u, v); du, dv = surf(min(1, u + .004), v) - surf(max(0, u - .004), v), surf(u, min(1, v + .004)) - surf(u, max(0, v - .004)); nn = norm(np.cross(dv, du)); vv.append(tuple(q + nn * (.022 if a == 1 and b == 1 else 0)))
        for a in range(g):
            for b in range(g): k = a * (g + 1) + b; ff.append((k, k + 1, k + g + 2, k + g + 1))
        with p.shade(p.r(.94, 1.03)): p.mesh(c, vv, ff, True)
P = [surf(u, 0) for u in np.linspace(0, 1, 15)]
for a, b in zip(P[:-1], P[1:]): p.beam('chalk', tuple(a + V(0, .004, -.02)), tuple(b + V(0, .004, -.02)), .03, .085, up=(0, 0, 1), cap=False)
for m, c, hv, rot in (('white', (0, .67, -hl + .29), (.42, .12, .21), (-16, 0, 0)), ('coral', (.10, .80, -hl + .34), (.22, .085, .16), (-34, 9, 0))):
    n_, k_ = 14, 7; V_ = []; sg_ = lambda v, e: math.copysign(abs(v) ** e, v)
    for i in range(k_):
        ph = -math.pi / 2 + math.pi * i / (k_ - 1); V_ += [(hv[0] * math.cos(ph) ** .55 * sg_(math.cos(t), .5) if 0 < i < k_ - 1 else 0, hv[1] * math.sin(ph), hv[2] * math.cos(ph) ** .55 * sg_(math.sin(t), .5) if 0 < i < k_ - 1 else 0) for t in np.linspace(0, 2 * math.pi, n_, endpoint=False)]
    with p.at(c, rot): p.mesh(m, V_, [(i * n_ + j, (i + 1) * n_ + j, (i + 1) * n_ + (j + 1) % n_, i * n_ + (j + 1) % n_) for i in range(k_ - 1) for j in range(n_)], True)
p.save(dist=.7)
