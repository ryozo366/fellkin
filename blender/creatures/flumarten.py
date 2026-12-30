"""Flumarten: sleek marten up on its haunches like a lookout, a terracotta chimney pot worn as a collar, a great flue-brush tail and ember freckles."""
from fellkit import *
RUSSET, CREAM, SOOT, EMBER, CLAY, BAND, MOUTH, TONGUE, INK = '#A9522F', '#FFEBC4', '#3D3549', '#FF7A2E', '#DE8456', '#F7C08A', '#8C3247', '#F08A8E', '#262031'
m = Model('flumarten', 1.0, gait='biped', bounce=1.1, stride=1.05, energy=1.1, radius=.34, armSwing=.7, gilded={RUSSET: '#F2C14E', CREAM: '#FFF7E3', SOOT: '#53307A', EMBER: '#6FE3FF', CLAY: '#8E5BB5', BAND: '#D9B4F0'})
grow = lambda f, e: lambda P: f(P) - e
def stroke(bone, sh, c, n, pts, w, color, up=(0, 1, 0), lift=.004, seg=12, ends=.35):
    """Tapered ink line projected onto a shell; pts are (u, v) metres, +u = the viewer's right."""
    n = norm(V(*n)); U = norm(np.cross(V(*up), n)); W = np.cross(n, U); Q = catmull([(*p, 0) for p in pts], seg)[:, :2]; T = norm(np.gradient(Q, axis=0)); h = w * .5 * (ends + (1 - ends) * np.sin(np.linspace(0, np.pi, seg)))[:, None]
    O = np.c_[-T[:, 1], T[:, 0]] * h; Q = np.vstack([Q + O, Q - O]); P = V(*c) + Q[:, :1] * U + Q[:, 1:] * W + n * .25 * m.height
    for _ in range(60): P = P - n * np.clip(sh.f(P), 0, None)[:, None] * .85
    F = np.array([t for i in range(seg - 1) for t in ((i, i + seg, i + seg + 1), (i, i + seg + 1, i + 1))]); m.emit('eye', P + n * lift, np.tile(n, (2 * seg, 1)), F, [color] * (2 * seg), np.ones(2 * seg), [bone], np.ones((2 * seg, 1)))
def eyes(sh, c, n, size, iris, tall=1.22, at=1.3, droop=0., look=(-.02, -.02), e=.0013, shut=INK):
    """Bright eyes whose own shape is trimmed by the upper lid, so nothing floats off the head. at: lid height; droop > 0 sinks outwards (gentle), < 0 inwards (keen)."""
    h, IR, T, K = size * tall, size * .8, np.linspace(0, math.tau, 26, endpoint=False), np.linspace(0, math.tau, 12, endpoint=False)
    for s, sx in (('L', 1), ('R', -1)):
        cc, nn, eb = (c[0] * sx, *c[1:]), (n[0] * sx, *n[1:]), 'eye' + s; m.bone(eb, cc, 'head').bone('lid' + s, cc, 'head'); ix, iy = look[0] * size * 6 * sx, look[1] * size
        low = lambda u: at * h - droop * u * sx - .16 * u * u / size; el = lambda rx, ry, x=0, y=0, up=0: [(u, min(v, low(u) + up)) for u, v in zip(np.cos(T) * rx + x, np.sin(T) * ry + y)]; dot = lambda r, x, y: [(math.cos(t) * r + x, math.sin(t) * r * 1.15 + y) for t in K]
        D = lambda o, color, k, **kw: m.decal(eb, sh, cc, nn, o, color, e * k, **kw); D(el(size * 1.17, h * 1.13, 0, .085 * h, size * .08), INK, 1); D(el(size, h), '#FFFFFF', 2.2); D(el(IR, h * .85, ix, iy), iris, 3.4, mul=lambda q: .62 + .38 * np.clip((iy - q[1]) / (h * .7) + .5, 0, 1))
        D(el(IR * .52, h * .48, ix, iy), '#14111E', 4.6, rings=2); D(dot(IR * .36, ix - IR * .34, iy + h * .28), '#FFFFFF', 6, rings=1); D(dot(IR * .17, ix + IR * .36, iy - h * .3), '#FFFFFF', 6, rings=1)
        if at < 1.1: stroke(eb, sh, cc, nn, [(u, low(u)) for u in np.linspace(-1.12, 1.12, 9) * size], size * .22, INK, lift=e * 5, seg=10, ends=.5)
        x = np.linspace(-1, 1, 14); v = lambda x: -.22 * h - .42 * h * x * x; m.decal('lid' + s, sh, cc, nn, np.r_[np.c_[x * size * 1.12, v(x) + size * .13], np.c_[x[::-1] * size * 1.12, v(x[::-1]) - size * .13]], shut, e * 2, rings=1)
class Skin:
    """The body as it is before the mouth is cut out of it."""
    def __init__(s, sh): s.prims = list(sh.prims)
    def f(s, P):
        d = None
        for g, _, k in s.prims: v = g(P); d = v if d is None else smin(d, v, k)
        return d
def mouth(b, y, z, pts, w, under, tongue, color=CREAM, tris=230, chin=99.):
    """Carve a hinged lower jaw out of the muzzle, so a closed mouth is only a smile line. pts: that line for x > 0, relative to height y; z: just in front of the lips; under: depth of the chin; chin: its half-width, for faces too broad to swing whole."""
    e, whole, (X, Y) = .0022 * m.height, Skin(b), zip(*pts); q = np.array([[X[-1], y + Y[-1], z]])
    while whole.f(q)[0] > 0: q[0, 2] -= e * .5
    yc, zc = q[0, 1:]; lo, hi = V(-2.2 * X[-1], y - under, zc - under * 1.6), V(2.2 * X[-1], yc + under * .2, z + under * .2); top = lambda x: y + np.interp(np.abs(x), X[2:], Y[2:]) + w * .05 - 1.2 * np.maximum(0, np.abs(x) - X[-1])
    J = lambda P: smax(smax((P[:, 1] - top(P[:, 0])) * .8, (zc - e - 1.3 * (yc - P[:, 1]) - P[:, 2]) * .61, e), np.maximum(lo[1] - P[:, 1], (np.hypot(P[:, 0] / chin, np.minimum(P[:, 1] - yc, 0) / under) - 1) * min(chin, under)), e); f = lambda P: smax(whole.f(P) - e * 1.4, J(P), e); f.lo, f.hi = lo, hi
    def ao(*p):   # the same soft occlusion as the face around it, so the seam stays invisible
        P = np.c_[p]; N = norm(np.stack([whole.f(P + o) - whole.f(P - o) for o in np.eye(3) * 1e-4], 1)); d = .055 * m.height ** .7; return 1 - b.ao * np.clip(sum(np.clip((d * k - whole.f(P + N * d * k)) / (d * k), 0, 1) for k in (1, 2.2)) * .675, 0, 1)
    j = m.shell('jaw', color, k=0, tris=tris, res=(hi - lo).max() / 40, ao=0, bone='jaw').shade(ao); j.add(f, 'jaw'); inside = lambda P: whole.f(P) + e * 2.2
    j.paint(MOUTH, inside).paint(TONGUE, lambda P: np.maximum(tongue(P), inside(P) + e)); b.cut(grow(J, -e * 2.6), e); b.paint(MOUTH, lambda P: np.maximum(J(P), whole.f(P) + e * 1.5))   # the jaw laps over the rim, so no gap shows
    for s in (1, -1): stroke('head', whole, (0, y, z), (0, -.1, 1), [(u * s, v) for u, v in pts], w, INK, lift=e * 2.4, ends=.55)
def brush(bone, c, axis, R, n, tilt, off=0., dark=SOOT, tip=EMBER, root=.24):
    """One star of a flue brush: n tapering bristles that merge at the root and end in glowing points, tilted towards the axis by `tilt` degrees."""
    c, ax = V(*c), norm(V(*axis)); u = norm(np.cross(ax, V(1, .01, 0))); w = np.cross(ax, u); t = math.radians(tilt); A, B = [], []
    for i in range(n):
        a = (i + off) * math.tau / n; d = (u * math.cos(a) + w * math.sin(a)) * math.cos(t) + ax * math.sin(t); p = norm(np.cross(d, ax) + 1e-6); q = np.cross(d, p); L = R * (1 if i % 2 else .93)
        ring = lambda s, x, y: [c + d * L * s + p * x, c + d * L * s + q * y, c + d * L * s - p * x, c + d * L * s - q * y]; wb = R * root * math.tan(math.pi / n) * 1.35; A.append(ring(root, wb, R * .085) + ring(.70, R * .070, R * .060)); B.append(ring(.67, R * .086, R * .074) + [c + d * L])
    m.part(bone, [v for r in A for v in r], [(8 * i + j, 8 * i + (j + 1) % 4, 8 * i + 4 + (j + 1) % 4, 8 * i + 4 + j) for i in range(n) for j in range(4)], dark, 'skin', 60)
    m.part(bone, [v for r in B for v in r], [(5 * i + j, 5 * i + (j + 1) % 4, 5 * i + 4) for i in range(n) for j in range(4)], tip, 'glow', 60)
def pot(bone, c, R, r, h, clay, band, dark, K=16, crown=6, lip=.09):
    """Terracotta chimney pot standing on local y: footed base, waisted barrel, moulded band, notched crown and a sooty throat."""
    rows = ((.98, 0, clay), (1.0, .10, band), (.90, .15, clay), (.86, .52, clay), (.97, .58, band), (.97, .69, clay), (.88, .74, clay), (1.02, .92, clay), (1.08, 1.0, band), (.88, .98, dark), (.74, .45, dark)); VV, FF, CC = [], [], []
    for i, (q, y, _) in enumerate(rows): VV += [V(*c) + R @ V(math.sin(a) * r * q, (y + (lip * (1 if math.cos(a * crown) > 0 else -.35) if i in (8, 9) else 0)) * h, math.cos(a) * r * q) for a in np.linspace(0, math.tau, K, endpoint=False)]
    for i in range(len(rows) - 1): FF += [(i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j) for j in range(K)]; CC += [rows[i][2]] * K
    return m.part(bone, VV, FF, CC, 'skin', 42)

OUT, REST = 48, 34   # arms are sculpted well clear of the belly and come to rest 14 degrees out
so, co = math.sin(math.radians(OUT)), math.cos(math.radians(OUT)); arm = lambda d, z=0, o=0: (.098 + so * d + co * o, .560 - co * d + so * o, .035 + z)
m.bone('hips', (0, .430, -.055)).bone('chest', (0, .500, -.015), 'hips').bone('neck', (0, .640, .025), 'chest').bone('head', (0, .725, .045), 'neck').bone('jaw', (0, .772, .105), 'head').bone('crest', (0, .905, .06), 'head').bone2('earL1', (.092, .890, .035), 'head')
m.bone2('armL1', arm(0), 'chest', posed=(16, 0, REST)).bone2('armL2', arm(.125, .012), 'armL1', posed=(17, 0, 0)).bone2('armL3', arm(.235, .050), 'armL2')
m.bone2('legL1', (.085, .290, -.02), 'hips').bone2('legL2', (.128, .175, .060), 'legL1').bone2('legL3', (.130, .085, -.040), 'legL2')
TAIL = [(0, .250, -.160), (0, .165, -.285), (0, .165, -.425), (0, .275, -.545), (0, .460, -.600), (0, .680, -.575)]
for i in range(5): m.bone(f'tail{i + 1}', TAIL[i], 'hips' if i == 0 else f'tail{i}')
b = m.shell('body', RUSSET, k=.045, tris=3300, res=.0076)
b.tube(['hips', 'hips', 'chest', 'chest'], [(0, .245, -.085), (0, .330, -.085), (0, .430, -.055), (0, .530, .005), (0, .620, .020)], [.114, .124, .096, .104, .084], n=13)
b.limb('neck', (0, .60, .02), (0, .75, .05), .080, .076); b.ball('head', (0, .820, .062), (.156, .120, .130)).ball('head', (0, .772, .182), (.056, .038, .062), k=.05).ball2('head', (.072, .780, .105), (.062, .048, .062), k=.035).limb2('head', (.112, .785, .060), (.186, .745, .005), .038, .006, k=.03)
ear = ball((.104, .920, .030), (.050, .064, .021), (0, 0, -26)); b.add(ear, 'earL1', .014).add(ball((-.104, .920, .030), (.050, .064, .021), (0, 0, 26)), 'earR1', .014)
b.ball2('armL1', arm(.01), (.052, .055, .056), k=.03).limb2('armL1', arm(.02), arm(.125, .012), .048, .036, k=.03).limb2('armL2', arm(.125, .012), arm(.235, .050), .036, .031).ball2('armL3', arm(.262, .064), (.040, .036, .042), rot=(-18, 0, OUT), k=.02)
for d in (-.022, 0, .022): b.ball2('armL3', arm(.294 - abs(d) * .25, .074 + d, .006), (.0155, .0175, .0155), k=.008)
b.ball2('legL1', (.100, .240, -.010), (.076, .118, .118)).limb2('legL1', (.112, .215, .030), (.128, .175, .058), .062, .052).limb2('legL2', (.128, .175, .058), (.130, .085, -.038), .050, .036).limb2('legL3', (.130, .085, -.038), (.132, .042, -.018), .036, .034).ball2('legL3', (.134, .031, .040), (.047, .031, .082), k=.02)
for d in (-.028, 0, .028): b.ball2('legL3', (.134 + d, .024, .112 - abs(d) * .45), (.0175, .022, .020), k=.008)
b.tube([f'tail{i}' for i in range(1, 6)], TAIL, [.074, .052, .044, .040, .036, .026], n=18, k=.03)
b.cut(plane((0, .004, 0), (0, 1, 0)), .012)
b.paint(CREAM, ball((0, .752, .185), (.090, .050, .115)), ball((0, .660, .115), (.070, .10, .07)), ball((0, .440, .125), (.074, .215, .110)), ball((0, .275, .05), (.066, .080, .13))).paint2(CREAM, ball((.088, .760, .105), (.092, .038, .095))).paint2(CREAM, limb((.112, .785, .060), (.186, .745, .005), .040, .020))
b.paint2(CREAM, ball((.105, .916, .060), (.031, .043, .028), (0, 0, -26)))
b.paint2(SOOT, lambda P: np.minimum.reduce([limb(arm(.205, .045), arm(.33, .09), .062, .07)(P), np.maximum(P[:, 1] - .125 - .018 * np.sin(3 * np.arctan2(P[:, 0] - .13, P[:, 2] + .03)), -.16 - P[:, 2])]))
b.paint(SOOT, lambda P: np.min([limb(TAIL[i], TAIL[i + 1], .065, .065)(P) for i in (3, 4)], axis=0))
mouth(b, .766, .260, [(0, .012), (.003, .001), (.016, -.003), (.034, .004), (.045, .017)], .0068, .055, ball((0, .757, .216), (.026, .03, .026)))
nose = m.shell('nose', INK, k=.01, tris=120, ao=0, bone='head'); nose.ball('head', (0, .797, .235), (.025, .017, .016)).ball('head', (0, .788, .238), (.014, .013, .012))
m.decal('head', nose, (0, .805, .25), (0, .5, 1), [(math.cos(t) * .009 - .006, math.sin(t) * .0035) for t in np.linspace(0, 6.283, 10, endpoint=False)], '#A79DB8', rings=1, lift=.004)
eyes(b, (.082, .826, .170), (.52, .08, 1), .041, '#F0962E', tall=1.20, at=.82, droop=-.06)
t = m.shell('tuft', SOOT, k=.012, tris=260, res=.006, ao=.1, bone='crest')
for x, L, y in ((0, .125, .050), (.034, .095, .030), (-.034, .095, .030)): t.tube('crest', [(x * .7, .905, .118), (x * 1.2, .945 + y * .4, .085), (x * 1.9, .945 + y, .070 - L * .55), (x * 2.2, .930 + y, .070 - L)], [.018, .022, .014, .002], n=7)
pot('chest', (0, .583, .012), rotm(9, 0, 0), .148, .140, CLAY, BAND, SOOT, K=24, crown=6)
for s, S in ((1, 'L'), (-1, 'R')):   # ember freckles: glowing, because they are embers
    dot = lambda r: [(math.cos(t) * r, math.sin(t) * r) for t in np.linspace(0, math.tau, 8, endpoint=False)]
    for x, y, r in ((.078, .757, .0062), (.097, .750, .0074), (.115, .760, .0062)): m.decal('head', b, (x * s, y, .20), (.50 * s, -.05, 1), dot(r), EMBER, lift=.003, mat='glow', rings=1)
    for y, z, r in ((.315, .030, .010), (.282, -.012, .0125), (.305, -.062, .011), (.262, -.095, .010)): m.decal(f'leg{S}1', b, (.18 * s, y, z), (s, .15, 0), dot(r), EMBER, lift=.004, mat='glow', rings=1)
Q = catmull(TAIL, 41); T = norm(np.gradient(Q, axis=0))
for k, (i, n, R, tilt) in enumerate(((21, 11, .120, 16), (23, 12, .160, 16), (25, 13, .190, 16), (27, 14, .208, 16), (29, 14, .216, 17), (31, 14, .216, 18), (33, 14, .208, 20), (35, 13, .194, 22), (37, 12, .176, 26), (39, 11, .160, 34), (40, 8, .150, 62))): brush('tail4' if i < 32 else 'tail5', tuple(Q[i]), tuple(T[i]), R, n, tilt, .5 * (k % 2))
m.save('creatures')
