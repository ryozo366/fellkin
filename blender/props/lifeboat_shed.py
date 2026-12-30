import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Lifeboat shed: navy boards, wavy tin roof with a lookout, doors thrown open on an orange-and-blue boat, slipway running out to +z.
p = Build('lifeboat_shed', 81); WB, S, Q, R_ = 'planks_white#34567F', 'stone#C6BBA8', 'stone#DDD2BD', 'corrugated#C9574A'; w, d, h, rh = 7.4, 10.0, 4.3, 2.3; z = d / 2
top = lambda x: rh * (1 - abs(x) / (w / 2)); dw, dh = 5.0, 4.4
def boards(L, H, tp=None, holes=()):
    n = round(L / .5)
    for i in range(n + 1):
        x = -L / 2 + L * i / n; H_ = H + (tp(x) if tp else 0)
        for a, b in ([(0, H_)] if not any(abs(x - q[0]) < q[1] / 2 + .1 for q in holes) else [(q[3], H_) for q in holes if abs(x - q[0]) < q[1] / 2 + .1]): p.bar(WB, (x, (a + b) / 2, .015), (.03, max(.01, (b - a) / 2 - .02), .02))
with p.at((0, .1, 0)):
    with p.at((0, 0, z)):
        # gabled front with the great opening cut through it
        for q in (-1, 1): x0, x1 = sorted((q * dw / 2, q * w / 2)); p.mesh(WB, [(x0, 0, 0), (x1, 0, 0), (x1, h + top(x1), 0), (x0, h + top(x0), 0)], [(0, 1, 2, 3)]); a, b = (0, -.3) if q < 0 else (-.3, 0); p.quad('cream', (q * dw / 2, 0, a), (q * dw / 2, 0, b), (q * dw / 2, dh, b), (q * dw / 2, dh, a))
        p.mesh(WB, [(-dw / 2, dh, 0), (dw / 2, dh, 0), (dw / 2, h + top(dw / 2), 0), (0, h + rh, 0), (-dw / 2, h + top(dw / 2), 0)], [(0, 1, 2, 3, 4)]); p.quad('cream', (-dw / 2, dh, 0), (-dw / 2, dh, -.3), (dw / 2, dh, -.3), (dw / 2, dh, 0)); p.band('cream', outline(0, 0, dw, dh), 0, .16, -.02, .07, faces='foi')
        boards(w, h, top, [(0, dw, 0, dh + .15)])
        # flag-like badge: lifebuoy with crossed oars
        with p.at((0, h + 1.05, .06)):
            for q in (-1, 1): p.beam('marigold', (-.95 * q, -.60, .02), (.95 * q, .60, .02), .035, .025); p.plate('marigold', [(.70 * q, .36), (1.12 * q, .62), (1.0 * q, .80), (.60 * q, .52)], 0, .05)
            circ = [(.52 * math.sin(t), .52 * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 20, endpoint=False)]
            p.band('cream', circ, -.20, 0, 0, .12, closed=True, faces='foi')
            for i in range(4): p.band('coral', circ[i * 5 + 1:i * 5 + 4], -.215, .015, 0, .135, faces='foi', caps=True)
    for q in (1, -1):
        its = [W(x, 1.5, 1.1, 1.2, cols=2, rows=2, surround='cream', sill='cream') for x in (-3.0, 0, 3.0)]; p.facade(WB, d, h, its, (q * w / 2, 0, 0), 90 * q, depth=.12)
        with p.at((q * w / 2, 0, 0), (0, 90 * q, 0)): boards(d, h, None, [(x, 1.2, 0, 2.95) for x in (-3.0, 0, 3.0)])
    p.facade(WB, w, h, [W(-1.8, 1.5, 1.1, 1.2, surround='cream', sill='cream'), D(1.6, 1.0, 2.1, style='plank', color='marigold', step=S)], (0, 0, -z), 180, depth=.12, top=top)
p.plinth(S, w, d, .6, gaps=[(-dw / 2 - .1, dw / 2 + .1)])
for sx in (-1, 1):
    for sz in (-1, 1): p.bar('cream', (sx * w / 2, h / 2 + .35, sz * z), (.11, h / 2 - .22, .11), back=True)
# interior box and floor
p.mesh('planks_white#8A6A5C', [(-w / 2 + .35, .12, -1), (w / 2 - .35, .12, -1), (w / 2 - .35, h + .2, -1), (-w / 2 + .35, h + .2, -1), (-w / 2 + .35, .12, z - .02), (w / 2 - .35, .12, z - .02), (w / 2 - .35, h + .2, z - .02), (-w / 2 + .35, h + .2, z - .02)], [(0, 1, 2, 3), (4, 0, 3, 7), (1, 5, 6, 2), (3, 2, 6, 7), (4, 5, 1, 0)])
p.lamp(-1.7, 4.2, 3.6, 1.7); p.lamp(1.7, 4.2, 3.6, 1.7)
# corrugated roof with a gentle wave
n = 28
for q in (1, -1):
    X, dr = w / 2 + .45, rh * .45 / (w / 2); zs = np.linspace(-z - .4, z + .55, n * 2 + 1); L = math.hypot(X, rh + dr); nx, ny = q * (rh + dr) / L, X / L; wv = [(.05 if i % 2 else 0) for i in range(len(zs))]
    vv = [(nx * a, h + .1 + rh + ny * a + .03, c) for c, a in zip(zs, wv)] + [(q * X + nx * a, h + .1 - dr + ny * a + .03, c) for c, a in zip(zs, wv)]; m = len(zs); ff = [((i + 1, i, m + i, m + i + 1) if q < 0 else (i, i + 1, m + i + 1, m + i)) for i in range(m - 1)]; p.mesh(R_, vv, [f if np.cross(V(*vv[f[1]]) - V(*vv[f[0]]), V(*vv[f[3]]) - V(*vv[f[0]]))[1] > 0 else f[::-1] for f in ff])
    p.quad('cream', *([(0, h + .06 + rh, zs[0]), (0, h + .06 + rh, zs[-1]), (q * X, h + .06 - dr, zs[-1]), (q * X, h + .06 - dr, zs[0])] if q < 0 else [(0, h + .06 + rh, zs[-1]), (0, h + .06 + rh, zs[0]), (q * X, h + .06 - dr, zs[0]), (q * X, h + .06 - dr, zs[-1])]))
    for zz in (z + .56, -z - .42): p.beam('cream', (0, h + rh + .07, zz), (q * X, h - dr + .02, zz), .15, .035, up=(0, 0, 1))
p.beam(R_, (0, h + rh + .16, -z - .42), (0, h + rh + .16, z + .57), .16, .06, up=(0, 1, 0))
# lookout
with p.at((0, h + rh - .55, -1.6)):
    for a in (0, 90, 180, 270):
        with p.at((0, 0, 0), (0, a, 0)):
            with p.at((0, 0, .95)): p.wall('cream', 1.9, 1.9, []); p.window(0, .85, 1.5, .85, depth=0, cols=3, rows=1, frame='cream', sill='cream')
    for a in (0, 90, 180, 270):
        with p.at((0, 1.88, 0), (0, a, 0)): p.mesh(R_, [(-1.25, -.05, 1.25), (1.25, -.05, 1.25), (0, .85, 0), (-1.25, -.13, 1.25), (1.25, -.13, 1.25)], [(0, 1, 2), (3, 4, 1, 0)])
    p.quad('cream', (-1.25, 1.75, -1.25), (1.25, 1.75, -1.25), (1.25, 1.75, 1.25), (-1.25, 1.75, 1.25)); p.vane((0, 2.7, 0), .9, 'fish')
# doors folded back against the front
for q in (-1, 1):
    with p.at((q * dw / 2, .12, z + .06), (0, -q * 62 + (180 if q > 0 else 0), 0)):
        for i in range(5): p.bar('plain_3E6B9C', (-.235 - .47 * i, dh / 2, 0) , (.228, dh / 2 - .04, .035), back=True)
        for f in (-1, 1):
            for y in (.35, dh - .4): p.bar('cream', (-1.18, y, f * .045), (1.16, .12, .02), back=True)
            p.beam('cream', (-.15, .45, f * .045), (-2.2, dh - .5, f * .045), .09, .02)
# slipway with rails and rollers
def slip(z_): return .10 - max(0, z_ - z - .6) * .14
zs = [z - .3, z + .6, z + 5.6]; vv = []
for zz in zs: vv += [(-2.3, slip(zz), zz), (2.3, slip(zz), zz)]
vv += [(-2.3, -1.4, z - .3), (2.3, -1.4, z - .3), (-2.3, -1.4, z + 5.6), (2.3, -1.4, z + 5.6)]; p.mesh('stone#BDB3A4', vv, [(0, 2, 3, 1), (2, 4, 5, 3)]); p.mesh(S, vv, [(6, 8, 4, 2, 0), (1, 3, 5, 9, 7), (4, 8, 9, 5)])
for q in (-1, 1): p.beam(Q, (q * 2.35, .16, z + .5), (q * 2.35, slip(z + 5.6) + .06, z + 5.6), .15, .12, .03, up=(0, 1, 0)); p.beam('iron', (q * .75, .22, -.6), (q * .75, .22, z + .6), .05, .06, up=(0, 1, 0)); p.beam('iron', (q * .75, .22, z + .6), (q * .75, slip(z + 5.6) + .12, z + 5.6), .05, .06, up=(0, 1, 0))
for i in range(5): zz = z + 1.1 + i; p.cyl('timber#8A6242', (-1.05, slip(zz) + .10, zz), (1.05, slip(zz) + .10, zz), .07, seg=6)
# kit along the walls: oilskins on pegs, coiled rope, stacked floats
for q in (-1, 1):
    with p.at((q * (w / 2 - .37), .12, 0), (0, -90 * q, 0)):
        p.b('timber#A87B4E', (q * 2.9, 2.15, .03), (1.5, .07, .03), .015)
        for i in range(4):
            x = q * 2.9 - 1.1 + .74 * i; p.puff('brass', (x, 2.15, .09), .035, 1, jit=0); c = ('yellow', 'orange', 'yellow', 'coral')[i]
            p.plate(c, [(-.16, 0), (-.30, -.10), (-.34, -.72), (-.22, -.74), (-.20, -.42), (-.24, -1.02), (.24, -1.02), (.20, -.42), (.22, -.74), (.34, -.72), (.30, -.10), (.16, 0)], .03, .13, (x, 2.13, 0)); p.bar('cream', (x, 1.62, .135), (.20, .035, .006)); p.bar('cream', (x, 1.34, .135), (.215, .035, .006))
p.lathe('rope', (-2.7, .13, 4.1), [(.30, 0), (.36, .05), (.33, .10), (.37, .15), (.33, .20), (.36, .25), (.28, .29), (.18, .27), (.16, .05)], 14)
for i, c in enumerate(('coral', 'cream', 'marigold')): p.puff(c, (2.55 + .28 * (i % 2), .36 + .30 * (i == 2), 4.3 - .30 * i), .24, 2, jit=0)
# the boat: lofted hull, bow to +z
st = [(-1.0, 1.02, .34, 1.40), (.4, 1.16, .26, 1.38), (1.9, 1.16, .24, 1.42), (3.3, .98, .30, 1.56), (4.4, .60, .52, 1.80), (5.15, .06, .95, 2.05)]; prof = lambda hw, kb, sh: [(0, kb), (hw * .55, kb + .12), (hw * .92, kb + .50), (hw, sh - .28), (hw * 1.03, sh)]
def strip(mat, i0, i1, m=15, g=4):
    S_ = catmull(st, m); V_ = []
    for zz, hw, kb, sh in S_:
        q = prof(max(.05, hw), kb, sh); C_ = catmull([(x, y, zz) for x, y in q], 4 * g + 1); V_ += [tuple(v) for v in C_[i0 * g:i1 * g + 1]]
    n = (i1 - i0) * g + 1; F = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(m - 1) for j in range(n - 1)]; p.mesh(mat, V_, F, True); p.mesh(mat, [(-x, y, z_) for x, y, z_ in V_], [f[::-1] for f in F], True)
    e = V_[-n:]; p.mesh(mat, e + [(-x, y, z_) for x, y, z_ in e], [(j, j + 1, n + j + 1, n + j) for j in range(n - 1)])
    if i0 == 0: r = [v for v in V_[:n]]; p.mesh(mat, r + [(-x, y, z_) for x, y, z_ in r[::-1]], [tuple(range(2 * n))[::-1]])
with p.at((0, .22, 1.5)):
    strip('plain_2C5E9E', 0, 3); strip('cream', 3, 4)
    st = [tuple(v) for v in catmull(st, 11)]
    for a, b in zip(st[:-1], st[1:]):
        for q in (-1, 1): p.beam('orange', (q * a[1] * 1.03, a[3] + .03, a[0]), (q * b[1] * 1.03, b[3] + .03, b[0]), .07, .07, up=(0, 1, 0)); p.beam('coral', (q * (a[1] * 1.015 + .01), a[3] - .16, a[0]), (q * (b[1] * 1.015 + .01), b[3] - .16, b[0]), .03, .05, up=(1, 0, 0))
        x0, x1 = a[1] * .97, b[1] * .97; p.quad('orange', (-x0, a[3] - .02, a[0]), (-x1, b[3] - .02, b[0]), (x1, b[3] - .02, b[0]), (x0, a[3] - .02, a[0]))
    p.b('orange', (0, 1.95, .9), (.72, .60, .85), .10, taper=.86); p.bar('glass', (0, 2.12, 1.70), (.50, .24, .03)); p.b('cream', (0, 2.60, .85), (.74, .06, .86), .03); p.puff('glow_FFBE5C', (0, 2.78, .9), .11, jit=0)
    for q in (-1, 1): p.bar('glass', (q * .66, 2.12, .9), (.03, .22, .45), back=True)
    for q in (-1, 1): p.bar('timber#8A6242', (q * .62, .16, 1.0), (.09, .22, 1.2), back=True)
for x, y in ((3.12, 1.5),): 
    with p.at((x, 1.55, z + .08)): circ = [(.36 * math.sin(t), .36 * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 16, endpoint=False)]; p.band('coral', circ, -.15, 0, 0, .10, closed=True, faces='foi')
p.barrel(-w / 2 - .5, z - 1.0, r=.34, h=.85); p.crate(w / 2 + .6, z - 1.2, goods=('coral', 'cream'), rot=88)
p.save(dist=1.8)
