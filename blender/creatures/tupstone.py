from fellkit import *
# A tup lamb built like a drystone wall: fitted fieldstones over moss, moss for wool, two little ammonites for horns.
MORTAR, MOSS, ST1, ST2, ST3, FACE, HOOF, HORN, RIB, INK, ROSE, PETAL, YOLK = '#4F6B3C', '#86C152', '#C2B8A8', '#A79D92', '#D9D0BF', '#E8DCC6', '#6E6678', '#D8A866', '#A87843', '#3A3346', '#E9A08C', '#FFFFFF', '#FFC93C'
m = Model('tupstone', .5, gait='quad', bounce=1.1, stride=.8, radius=.23, tailWag=1.4, gilded={MORTAR: '#7A3E2A', MOSS: '#F2B632', ST1: '#8E86B8', ST2: '#756CA0', ST3: '#ABA4CF', FACE: '#F1ECFF', HOOF: '#4A3A63', HORN: '#FFD77A', RIB: '#C98A2E', PETAL: '#FFE3EA'})
_d = m.decal; m.decal = lambda b, s, c, n, o, *a, rings=0, **k: _d(b, s, c, n, o, *a, rings=rings or (1 if np.ptp(np.array(o)[:, 0]) < .04 * m.height else 2), **k)
def oval(rx, ry, n=14): a = np.linspace(0, 2 * math.pi, n, endpoint=False); return np.c_[np.cos(a) * rx, np.sin(a) * ry]
def stroke(bone, shell, c, n, pts, w, color):   # a tapering pen line on the skin
    p = catmull([(*q, 0) for q in pts], 9)[:, :2]; t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); o = np.c_[-t[:, 1], t[:, 0]]; h = w * np.clip(np.sin(np.linspace(.25, math.pi - .25, 9)), .3, 1)[:, None]
    for i in range(8): m.decal(bone, shell, c, n, [p[i] - o[i] * h[i], p[i + 1] - o[i + 1] * h[i + 1], p[i + 1] + o[i + 1] * h[i + 1], p[i] + o[i] * h[i]], color, rings=1)
def cobble(shell, space, gap, h, keep, tones, bone, seed=1, K=13):   # wall the skin with fitted stones: Voronoi cells with rounded shoulders
    rng = np.random.default_rng(seed); lo = np.min([g.lo for g, _, _ in shell.prims], 0); hi = np.max([g.hi for g, _, _ in shell.prims], 0); P = rng.uniform(lo, hi, (9000, 3)); P = P[np.abs(shell.f(P)) < .04]; P = shell.project(P, 8); P = P[keep(P)]; P[:, 0] = np.abs(P[:, 0]); mid = P[:, 0] < space * .42; P[mid, 0] = 0; P = shell.project(P, 4); P[mid, 0] = 0
    S = [P[np.argmax(P[:, 2])]]; far = np.linalg.norm(P - S[0], axis=1)
    while far.max() > space: q = P[np.argmax(far)]; S.append(q); far = np.minimum(far, np.linalg.norm(P - q, axis=1))
    A = np.array([q for s0 in S for q in ((s0,) if s0[0] < 1e-4 else (s0, s0 * V(-1, 1, 1)))]); Ns = shell.grad(A)
    for i, (p, n) in enumerate(zip(A, Ns)):
        u = norm(np.cross(V(.13, 1, .21), n)); w = np.cross(n, u); D = np.delete(A, i, 0) - p; L = np.linalg.norm(D, axis=1); k = L < space * 2.4; D, L = D[k], L[k]; ring = []
        for a in np.linspace(0, 2 * math.pi, K, endpoint=False):
            d = u * math.cos(a) + w * math.sin(a); c = np.maximum((D @ d) / L, 0) / np.maximum(L / 2 - gap, .004); r = (np.sum(c ** 9) + (1 / (space * .78)) ** 9) ** (-1 / 9); ring.append(d * r)
        ring = np.array(ring); VV = [p + n * h]; lift = h * rng.uniform(.9, 1.15)
        for f_, l_ in ((.52, 1.0), (.86, .84), (1.0, .42), (1.015, -.5)): Q = shell.project(p + ring * f_, 8); VV += list(Q + shell.grad(Q) * lift * l_)
        VV[0] = p + n * lift; FF = [(0, 1 + j, 1 + (j + 1) % K) for j in range(K)] + [(1 + r * K + j, 1 + (r + 1) * K + j, 1 + (r + 1) * K + (j + 1) % K, 1 + r * K + (j + 1) % K) for r in range(3) for j in range(K)]
        m.part(bone(p), VV, FF, tones[rng.integers(len(tones))], smooth_angle=48)
def horn(bone, c, R0, R1, turns, r0, r1, out, a0, side, n=41, seg=8):   # ammonite: a ribbed whorl curling back, down and round
    t = np.linspace(0, 1, n); a = a0 + t ** .92 * turns * 2 * math.pi; R = R0 * (R1 / R0) ** t; C = np.c_[c[0] + side * (out * t - .040 * np.clip(1 - t * 5, 0, 1) ** 1.5), c[1] + R * np.sin(a), c[2] + R * np.cos(a)]; T = norm(np.gradient(C, axis=0)); VV = [C[0]]; FF = []; CC = []
    for i in range(n): X = V(1, 0, 0); X = norm(X - T[i] * (X @ T[i])); Y = np.cross(T[i], X); r = r0 * (r1 / r0) ** t[i] * (.88 if i % 4 < 2 else 1.04); VV += [C[i] + (X * math.cos(q) + Y * math.sin(q)) * r for q in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
    VV.append(C[-1] + T[-1] * r1 * .6); e = len(VV) - 1
    for j in range(seg): k = (j + 1) % seg; FF += [(0, 1 + k, 1 + j), (e, 1 + (n - 1) * seg + j, 1 + (n - 1) * seg + k)]; CC += [HORN, HORN]
    for i in range(n - 1):
        for j in range(seg): k = (j + 1) % seg; q = 1 + i * seg; FF.append((q + j, q + k, q + seg + k, q + seg + j)); CC.append(RIB if i % 4 == 0 else HORN)
    m.part(bone, VV, FF, CC, smooth_angle=65)
m.bone('hips', (0, .255, -.075)).bone('chest', (0, .255, .04), 'hips').bone('neck', (0, .300, .10), 'chest').bone('head', (0, .315, .13), 'neck').bone('jaw', (0, .30, .20), 'head').bone('crest', (0, .425, .14), 'head')
m.bone2('earL1', (.080, .372, .150), 'head').bone('tail1', (0, .275, -.195), 'hips')
LEGS = (('legF', .055, 'chest'), ('legB', -.115, 'hips'))
for n_, z, p in LEGS: m.bone2(n_ + 'L1', (.076, .195, z), p).bone2(n_ + 'L2', (.080, .092, z + .004), n_ + 'L1')
b = m.shell('core', MORTAR, k=.04, tris=700, ao=.45)
b.ball('hips', (0, .232, -.075), (.118, .108, .125)).ball('chest', (0, .238, .035), (.116, .110, .108))
for n_, z, _ in LEGS: b.limb2(n_ + 'L1', (.070, .20, z), (.079, .10, z + .003), .036, .026).limb2(n_ + 'L2', (.079, .10, z + .003), (.082, .05, z + .006), .026, .026, k=.01)
body = m.shell('ref', MORTAR, k=.04); m.shells.remove(body); body.ball('hips', (0, .232, -.075), (.118, .108, .125)).ball('chest', (0, .238, .035), (.116, .110, .108))
cobble(body, .082, .0045, .016, lambda P: (P[:, 1] < .262 - .10 * np.clip(P[:, 2] - .03, 0, 1)) & (P[:, 1] > .135) & (P[:, 2] < np.where(P[:, 1] > .165, .062, .10)), (ST1, ST2, ST3, ST1), lambda p: 'hips' if p[2] < -.02 else 'chest', seed=4)
lg = m.shell('blocks', ST1, k=.004, tris=960, ao=.2, bone='legFL1', res=.0052)
for n_, z, _ in LEGS: lg.box2(n_ + 'L1', (.081, .138, z + .003), (.044, .044, .046), .026, rot=(0, 6, 6)).box2(n_ + 'L2', (.084, .046, z + .010), (.040, .042, .047), .022, rot=(0, -5, 0))
lg.cut(plane((0, .002, 0), (0, 1, 0)), .006).cut(field(lambda x, y, z: np.maximum(np.maximum(np.abs(np.abs(x) - .085) - .004, y - .060), np.minimum(np.abs(z - .118), np.abs(z + .052)) - .020)), .006); lg.paint(HOOF, plane((0, .0915, 0), (0, 1, 0)))
wool = m.shell('wool', MOSS, k=.020, tris=1250, bone='chest', ao=.35)
for x, y, z, r, bn in ((0, .315, -.150, .056, 'hips'), (0, .335, -.075, .060, 'hips'), (0, .338, .005, .058, 'chest'), (.074, .300, -.120, .057, 'hips'), (.084, .308, -.035, .056, 'chest'), (.080, .298, .042, .052, 'chest'), (0, .315, .075, .056, 'neck'), (.082, .245, .088, .040, 'chest'), (.045, .200, .120, .043, 'chest'), (0, .235, .130, .046, 'chest'), (0, .172, .118, .034, 'chest')): (wool.ball if x == 0 else wool.ball2)(bn, (x, y, z), r)
tl = m.shell('bob', MOSS, k=.012, tris=140, bone='tail1', ao=.3); tl.ball('tail1', (0, .272, -.222), .036).ball('tail1', (0, .252, -.242), .026)
h = m.shell('head', FACE, k=.035, tris=850, ao=.25); h.ball('head', (0, .355, .165), (.102, .094, .096)).ball('head', (0, .312, .235), (.062, .046, .048), k=.03)
ears = m.shell('ears', ST2, k=.012, tris=420, bone='earL1', ao=.2); ears.ball2('earL1', (.136, .345, .158), (.056, .031, .020), rot=(0, 16, -24)).limb2('earL1', (.080, .368, .150), (.110, .356, .155), .018, .020); ears.paint2(ROSE, ball((.142, .343, .180), (.039, .019, .020), (0, 16, -24)))
top = m.shell('mop', MOSS, k=.016, tris=480, bone='crest', ao=.3)
for x, y, z, r in ((0, .448, .150, .042), (.044, .440, .140, .036), (.024, .432, .195, .032), (.070, .425, .110, .034), (0, .428, .085, .044)): (top.ball if x == 0 else top.ball2)('crest', (x, y, z), r)
for s in (1, -1):
    horn('head', (s * .112, .372, .092), .062, .009, 1.85, .030, .008, .026, math.radians(30), s)
    m.decal('head', h, (s * .078, .312, .22), (s * .75, -.1, 1), oval(.015, .009), ROSE, lift=.002)
no = m.shell('nose', INK, k=.01, tris=160, ao=0, bone='head'); no.ball('head', (0, .332, .280), (.022, .013, .011)).ball('head', (0, .323, .281), (.010, .011, .010))
stroke('jaw', h, (0, .296, .29), (0, -.15, 1), [(-.024, .007), (-.013, -.002), (0, -.005), (.013, -.002), (.024, .007)], .0030, INK)
stroke('head', h, (.040, .425, .24), (.3, .35, 1), [(-.002, .016), (.006, .006), (.000, -.002), (.010, -.014)], .0026, ST2)   # an old hairline crack
m.eyes(h, (.054, .366, .245), (.42, .03, 1), .031, iris='#C46A2B', style='round', tall=1.20, iris_scale=.84, look=(-.03, -.03))
fc = V(-.040, .384, -.020)   # one daisy
for j in range(6): a = j * math.pi / 3; m.leaf('chest', fc + V(math.cos(a) * .006, .006, math.sin(a) * .006), fc + V(math.cos(a) * .030 - .004, .012, math.sin(a) * .030), .016, PETAL, thick=.004, up=(0, 1, 0), shape=.62, n=4)
m.lathe('chest', tuple(fc + V(0, .010, 0)), [(.001, -.006), (.010, 0), (.001, .006)], YOLK, seg=8, smooth_angle=80)
m.save('creatures')
