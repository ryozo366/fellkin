import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# A Cup ground from the street: a 40 m drum of brick arcades, raking iron buttresses, a floating canopy ring, four lattice floodlights and a twin-towered gatehouse on +z.
# The gate tunnel (7 m wide, 8 m high) is open right through to the pitch. Blank banner panel: 10.4 x 2.3 m, centred (0, 12.1, 45.6).
p = Build('stadium_ext', 101); N = 40; R = 40.0; A = 360 / N; ap = R * math.cos(math.pi / N); L = 2 * R * math.sin(math.pi / N); B, ST, IR, RF = 'brick', 'stone#E6DAC0', 'plain_2E6470', 'corrugated#DDE3DF'; H1, H2 = 6.4, 12.0
pol = lambda r, a, y: (r * math.sin(math.radians(a)), y, r * math.cos(math.radians(a))); rim = lambda r, a: r / math.cos(math.pi / N)
def bay(k):
    alt = k % 4
    low = dict(x=0, y=0, w=4.1, h=5.3, kind='round', n=8); ups = [dict(x=x, y=H1 + 1.0, w=1.45, h=3.5, kind='round', n=6) for x in (-1.12, 1.12)]
    p.wall(B, L, H2, [low] + ups, depth=.7, step=9, ybreaks=(H1,)); o = outline(**low); p.band(ST, o[1:-1], 0, .34, 0, .09, faces='fo'); p.bar(ST, (0, 5.52, .06), (.24, .34, .16))
    p.fill('plain_54424C', o, -.7)
    if alt == 0:   # turnstile gate
        p.fill('teal', [(-1.6, 0), (-1.6, 2.9), (1.6, 2.9), (1.6, 0)], -.55); [p.bar('cream', (x, 1.45, -.52), (.05, 1.45, .06), only='frl') for x in (-1.6, -.53, .53, 1.6)]; p.bar('cream', (0, 2.98, -.50), (1.7, .12, .12), only='ftb'); [p.bar('marigold', (-1.06 + 1.06 * i, 1.05, -.5), (.34, .05, .04), only='ft') for i in range(3)]
    else:          # glazed fan over a dado
        p.fill('glass', outline(0, 1.7, 3.5, 3.3, 'round', None, 8), -.62); p.band('cream', outline(0, 1.7, 3.5, 3.3, 'round', None, 8), -.02, .14, -.66, -.52, closed=True, faces='f'); [p.bar('cream', (x, 3.1 + (.2 if x == 0 else 0), -.57), (.05, 1.4 + (.3 if x == 0 else 0), .06), only='f') for x in (-.85, 0, .85)]; p.bar('cream', (0, 3.25, -.56), (1.72, .05, .06), only='f')
    for q in ups:
        oo = outline(**q); p.fill('glass', oo, -.35); p.band(ST, oo[1:-1], 0, .20, 0, .07, faces='fo'); p.bar('cream', (q['x'], q['y'] + 1.7, -.31), (.045, 1.7, .05), only='f'); p.bar('cream', (q['x'], q['y'] + 1.45, -.31), (.72, .045, .05), only='f'); p.bar('cream', (q['x'], q['y'] + 2.75, -.31), (.70, .045, .05), only='f'); p.bar(ST, (q['x'], q['y'] - .08, .06), (.86, .10, .14), only='ftb')
    for y, hh, o_ in ((H1 + .1, .17, .16), (H2 + .02, .16, .22), (H2 + .34, .20, .36)): p.bar(ST, (0, y, 0), (L / 2 + .02 + o_ * .08, hh, o_), only='ftb')
    for i in range(5): p.bar(ST, (-L / 2 + L * (i + .5) / 5, H2 - .32, .06), (.17, .16, .14), only='frl')
    [p.bar(ST, (q * (2.05 + (L / 2 - 2.05) / 2), .15, .04), ((L / 2 - 2.05) / 2 + .01, .75, .14), only='ft') for q in (-1, 1)]
gate = {0, 1, N - 1}
for k in range(N):
    if k in gate: continue
    with p.at((0, 0, 0), (0, A * k, 0)):
        with p.at((0, 0, ap)): bay(k)
# piers and raking iron buttresses on the joints
def curve3(u): return V(0, 1.2 + 14.2 * u, 2.75 - 2.0 * u ** 1.6)  # y, outward offset
for k in range(N):
    a = A * (k + .5)
    if min(a, 360 - a) < 13: continue
    with p.at((0, 0, 0), (0, a, 0)):
        with p.at((0, 0, R)):
            p.bar(B, (0, H2 / 2, .10), (.62, H2 / 2 + .4, .42), back=False); p.bar(ST, (0, H1 + .12, .20), (.76, .22, .46)); p.bar(ST, (0, H2 + .2, .20), (.78, .26, .52)); p.bar(ST, (0, .35, 1.55), (.62, .85, 1.55), only='frlt')
            P = [curve3(u) for u in np.linspace(0, 1, 6)]; I = [V(0, q[1], .62) for q in P]
            for q0, q1 in zip(P[:-1], P[1:]): p.beam(IR, tuple(q0), tuple(q1), .17, .12, up=(0, 0, 1), cap=False)
            p.beam(IR, (0, 1.2, .66), (0, 15.6, .66), .13, .09, up=(0, 0, 1), cap=False)
            for i in range(5): j = i + 1; p.beam(IR, tuple(P[i] if i % 2 else I[i]), tuple(I[j] if i % 2 else P[j]), .07, .07, up=(1, 0, 0), cap=False)
            p.beam(IR, (0, 15.35, .9), (0, 18.2, -13.6), .13, .24, up=(0, 1, 0), cap=False); p.beam(IR, (0, 12.6, .5), (0, 16.35, -4.4), .09, .10, up=(0, 1, 0), cap=False)
# canopy ring: high on the inside
r0, y0, r1, y1 = 41.9, 15.55, 26.6, 18.45
for k in range(N):
    a, b = A * (k - .5), A * (k + .5); t = lambda f: (r0 + (r1 - r0) * f, y0 + (y1 - y0) * f)
    for f0, f1 in ((0, .5), (.5, 1)): (ra, ya), (rb, yb) = t(f0), t(f1); p.quad(RF, pol(ra, a, ya + .28), pol(ra, b, ya + .28), pol(rb, b, yb + .28), pol(rb, a, yb + .28))
    p.quad('cream', pol(r0, b, y0), pol(r0, a, y0), pol(r1, a, y1), pol(r1, b, y1)); p.quad('cream', pol(r0, a, y0 - .42), pol(r0, b, y0 - .42), pol(r0, b, y0 + .30), pol(r0, a, y0 + .30)); p.quad('claret', pol(r1, b, y1 - .55), pol(r1, a, y1 - .55), pol(r1, a, y1 + .30), pol(r1, b, y1 + .30)); p.quad('claret', pol(r1 + .1, a, y1 - .55), pol(r1 + .1, b, y1 - .55), pol(r1 + .1, b, y1), pol(r1 + .1, a, y1))
    p.quad('marigold', pol(r0 + .02, a, y0 - .42), pol(r0 + .02, b, y0 - .42), pol(r0 + .02, b, y0 - .26), pol(r0 + .02, a, y0 - .26))
    p.beam('cream', pol(r0, b, y0 + .30), pol(r1, b, y1 + .30), .13, .09, up=(0, 1, 0), cap=False)
    if k % 5 == 2: c = pol(r0 - .6, b, y0 + .3); p.beam('iron', c, (c[0], c[1] + 3.0, c[2]), .05, .05); [p.mesh('claret' if k % 10 == 2 else 'marigold', [(c[0], c[1] + 2.95, c[2]), (c[0], c[1] + 1.75, c[2]), (c[0] + 1.9, c[1] + 2.2, c[2] + .35)], [f]) for f in ((0, 1, 2), (2, 1, 0))]
# stands and pitch, seen from the hills and down the tunnel
rows = [(23.4, 1.1), (30.4, 5.6), (30.6, 6.9), (38.9, 13.4)]
for k in range(N):
    a, b = A * (k - .5), A * (k + .5)
    if k in gate: continue
    for (ra, ya), (rb, yb) in ((rows[0], rows[1]), (rows[2], rows[3])): p.mesh('crowd', [pol(ra, b, ya), pol(ra, a, ya), pol(rb, a, yb), pol(rb, b, yb)], [(0, 1, 2, 3)], uv=[(L * .6 * (k % 8 + 1), 0), (L * .6 * (k % 8), 0), (L * .6 * (k % 8), 8), (L * .6 * (k % 8 + 1), 8)])
    p.quad('cream', pol(30.4, b, 5.6), pol(30.4, a, 5.6), pol(30.4, a, 6.9), pol(30.4, b, 6.9)); p.quad('teal' if k % 2 else 'cream', pol(23.4, b, 0), pol(23.4, a, 0), pol(23.4, a, 1.1), pol(23.4, b, 1.1)); p.quad(B, pol(38.95, b, 13.3), pol(38.95, a, 13.3), pol(38.95, a, 15.4), pol(38.95, b, 15.4)); p.quad(B, pol(39.6, a, 12.3), pol(39.6, b, 12.3), pol(39.6, b, 15.4), pol(39.6, a, 15.4))
for s_ in (-1, 1):   # stands beside the tunnel
    e = 13.5 * s_
    for (ra, ya), (rb, yb) in ((rows[0], rows[1]), (rows[2], rows[3])):
        q = [pol(ra, e, ya), (s_ * 3.7, ya, ra * .99), (s_ * 3.7, yb, rb * .99), pol(rb, e, yb)]; p.mesh('crowd', q if s_ > 0 else q[::-1], [(0, 1, 2, 3)], uv=[(8, 0), (0, 0), (0, 8), (8, 8)] if s_ > 0 else [(8, 8), (0, 8), (0, 0), (8, 0)])
    q = [pol(23.4, e, 0), (s_ * 3.7, 0, 23.2), (s_ * 3.7, 1.1, 23.2), pol(23.4, e, 1.1)]; p.mesh('cream', q if s_ > 0 else q[::-1], [(0, 1, 2, 3)]); q = [pol(30.4, e, 5.6), (s_ * 3.7, 5.6, 30.1), (s_ * 3.7, 6.9, 30.1), pol(30.4, e, 6.9)]; p.mesh('cream', q if s_ > 0 else q[::-1], [(0, 1, 2, 3)])
    w0, w1 = (s_ * 3.7, 23.2), (s_ * 3.7, 42.8); q = [(w0[0], 0, w0[1]), (w1[0], 0, w1[1]), (w1[0], 8.2, w1[1]), (w0[0], 1.1, w0[1])]; p.mesh('stone#D8CBB2', q if s_ > 0 else q[::-1], [(0, 1, 2, 3)]); q = [(s_ * 3.7, 8.0, 30), (s_ * 3.7, 8.0, 41), (s_ * 3.7, 13.4, 38.9), (s_ * 3.7, 6.9, 30.1)]; p.mesh('stone#D8CBB2', q if s_ > 0 else q[::-1], [(0, 1, 2, 3)])
p.quad('stone#D8CBB2', (-3.7, 8.2, 33), (3.7, 8.2, 33), (3.7, 8.2, 44), (-3.7, 8.2, 44)); p.quad('cream', (3.7, 8.2, 33), (-3.7, 8.2, 33), (-3.7, 13.2, 33), (3.7, 13.2, 33)); p.quad('stone#B9AC96', (-3.7, .06, 46.4), (3.7, .06, 46.4), (3.7, .06, 22.6), (-3.7, .06, 22.6))
p.mesh('pitch', [pol(23.4, A * k, .04) for k in range(N)], [tuple(range(N))]); C2 = [pol(4.2, 15 * k, .06) for k in range(24)]
for k in range(24): a, b = V(*C2[k]), V(*C2[(k + 1) % 24]); p.quad('white', tuple(a), tuple(b), tuple(b * V(.96, 1, .96)), tuple(a * V(.96, 1, .96)))
for x in (-13, 13): p.quad('white', (x - .1, .06, 16.5), (x + .1, .06, 16.5), (x + .1, .06, -16.5), (x - .1, .06, -16.5))
for z_ in (-16.5, 0, 16.5): p.quad('white', (-13, .06, z_ + .1), (13, .06, z_ + .1), (13, .06, z_ - .1), (-13, .06, z_ - .1))
# gatehouse
gz, GW, GH = 45.3, 13.2, 14.0; ar = dict(x=0, y=0, w=7.4, h=8.4, kind='round')
with p.at((0, 0, gz)):
    p.wall(B, GW, GH, [ar], depth=2.6, step=2.6, reveal='stone#D8CBB2'); o = outline(**ar); p.voussoirs(ST, o[1:-1], .85, -.1, .16, n=19, key=('stone#F2E7CE', 1.35), alt=.14); p.band(ST, o[1:-1], -.05, .30, -.7, -.35, faces='fi')
    for q in (-1, 1): p.b(ST, (q * 4.12, 2.3, .06), (.46, 2.35, .14), .05); p.lantern(q * 5.55, 5.0, .05, .75, 2.4)
    # blank banner panel in a stone frame
    p.b(ST, (0, 12.1, .10), (5.55, 1.45, .16), .06); p.b('marigold', (0, 12.1, .22), (5.32, 1.27, .08), .03); p.b('chalk', (0, 12.1, .28), (5.2, 1.15, .06), .02)
    p.b(ST, (0, GH + .08, .02), (GW / 2 + .1, .20, .34), .05); p.b(ST, (0, 9.9, .02), (GW / 2, .16, .20), .04)
    # curved pediment with a roundel
    ped = [(6.4 * math.cos(t), GH + .28 + 2.6 * math.sin(t)) for t in np.linspace(0, math.pi, 17)]; p.plate(B, ped, -.7, .05); p.band(ST, ped[::-1], -.05, .30, -.8, .24, faces='foib', caps=True); p.disc(ST, (0, GH + 1.55, .05), 1.05, 0, .12, 24); p.disc('claret', (0, GH + 1.55, .10), .90, 0, .10, 24)
    with p.at((0, GH + 1.45, .2), scale=.62): p.hare('cream', .1)
    for i in range(9): p.bar(IR, (-3.2 + .8 * i, 7.35 + math.sqrt(max(0, 1 - ((-3.2 + .8 * i) / 3.7) ** 2)) * .4 - .35, -1.2), (.05, 1.4, .05), back=True)
    p.bar(IR, (0, 6.0, -1.2), (3.7, .09, .08), back=True)
    for q in (-1, 1):   # iron gates folded open
        with p.at((q * 3.55, 0, -.4), (0, 90, 0)):
            for i in range(8): p.bar(IR, (.2 + .36 * i, 2.0, 0), (.035, 1.95 - .05 * abs(i - 3.5), .035), back=True)
            for y in (.35, 2.1, 3.6): p.bar(IR, (1.45, y, 0), (1.35, .06, .04), back=True)
for q in (-1, 1): q_ = [(q * GW / 2, 0, gz - 7), (q * GW / 2, 0, gz), (q * GW / 2, GH, gz), (q * GW / 2, GH, gz - 7)]; p.mesh(B, q_ if q < 0 else q_[::-1], [(0, 1, 2, 3)])
p.quad('stone#D8CBB2', (-GW / 2, GH, gz), (GW / 2, GH, gz), (GW / 2, GH, gz - 7), (-GW / 2, GH, gz - 7)); p.quad(B, (GW / 2, H2 - 2, gz - 7), (-GW / 2, H2 - 2, gz - 7), (-GW / 2, GH, gz - 7), (GW / 2, GH, gz - 7))
for q in (-1, 1):   # flanking towers
    tw, th = 4.2, 16.8
    with p.at((q * (GW / 2 + 1.75), 0, gz - 1.6)):
        for yaw in (0, 90, -90, 180):
            with p.at((0, 0, 0), (0, yaw, 0)):
                with p.at((0, 0, tw / 2)):
                    its = [dict(x=0, y=y, w=1.0, h=2.6, kind='round') for y in (7.2, 11.2)] if yaw != 180 else []; p.wall(B, tw, th, its, depth=.35, step=5)
                    for i_ in its: p.fill('glass', outline(**i_), -.33); p.band(ST, outline(**i_)[1:-1], 0, .2, -.05, .08, faces='fo'); p.bar('cream', (0, i_['y'] + 1.25, -.3), (.04, 1.25, .04)); p.bar('cream', (0, i_['y'] + 1.3, -.3), (.5, .04, .04)); p.bar(ST, (0, i_['y'] - .1, .05), (.72, .10, .14))
                    if yaw == 0: p.banner(0, 6.3, 1.7, 4.3, .22, 'claret' if q < 0 else 'marigold', 'marigold' if q < 0 else 'claret')
        p.quoins(ST, tw, tw, th, course=1.05, a=.62, b=.42, out=.06, bv=0); p.b(ST, (0, .4, 0), (tw / 2 + .25, .6, tw / 2 + .25), .08)
        for y, o_ in ((6.75, .12), (10.7, .12), (th + .08, .22), (th + .42, .48)): p.b(ST, (0, y, 0), (tw / 2 + o_, .17, tw / 2 + o_), .05)
        pr = [(tw / 2 + .55, .55), (1.7, 1.25), (1.15, 2.4), (.62, 3.9), (.12, 5.0)]
        for (a0, b0), (a1, b1) in zip(pr[:-1], pr[1:]):
            for yaw in (0, 90, 180, 270):
                with p.at((0, th, 0), (0, yaw, 0)): p.quad('copperdk', (-a0, b0, a0), (a0, b0, a0), (a1, b1, a1), (-a1, b1, a1)); p.beam('copper', (a0, b0, a0), (a1, b1, a1), .07, .07, cap=False)
        p.beam('iron', (0, th + 4.9, 0), (0, th + 8.4, 0), .05, .05); p.puff('brass', (0, th + 5.1, 0), .24, jit=0); c = (0, th + 8.3, 0); [p.mesh('marigold' if q < 0 else 'claret', [(.05, c[1], 0), (.05, c[1] - 1.5, 0), (2.4, c[1] - 1.15, .2), (1.7, c[1] - .75, .1), (2.4, c[1] - .3, .2)], [f]) for f in ((0, 1, 2, 3, 4), (4, 3, 2, 1, 0))]
# floodlights
for a in (45, 135, 225, 315):
    with p.at(pol(44.6, a, 0), (0, a + 180, 0)):
        HM = 23.0; hw = lambda y: 1.15 - .72 * y / HM; ys = [0, 5.4, 10.4, 15.0, 19.2, HM]; p.b(ST, (0, .2, 0), (1.6, .5, 1.6), .08)
        for sx in (-1, 1):
            for sz in (-1, 1): p.beam(IR, (sx * hw(0), .6, sz * hw(0)), (sx * hw(HM), HM, sz * hw(HM)), .10, .10)
        for i in range(5):
            for yaw in (0, 90, 180, 270):
                with p.at((0, 0, 0), (0, yaw, 0)): u, v = ys[i] + (.7 if i == 0 else 0), ys[i + 1]; s_ = 1 if (i + yaw // 90) % 2 else -1; p.beam(IR, (-s_ * hw(u), u, hw(u)), (s_ * hw(v), v, hw(v)), .05, .05, cap=False); p.beam(IR, (-hw(v), v, hw(v)), (hw(v), v, hw(v)), .05, .05, cap=False)
        with p.at((0, HM + 1.5, .35), (17, 0, 0)):   # lamp head leans over the pitch
            p.b(IR, (0, 0, -.12), (2.7, 1.75, .12), .04); p.b('cream', (0, 1.85, .05), (2.85, .10, .34), .02)
            for i in range(5):
                for j in range(3): x, y = -2.12 + 1.06 * i, -1.12 + 1.12 * j; p.disc('glow_FFE9B0', (x, y, .02), .42, 0, .10, 9)
            for x in (-1.2, 1.2): p.beam(IR, (x, -1.7, -.2), (x * .35, -3.2, -.5), .08, .08)
p.geo[('static', 'glow_FFE9B0')] += p.geo.pop(('static', 'glow_FFBE5C'))  # one lamp material
p.save(dist=3.0)
