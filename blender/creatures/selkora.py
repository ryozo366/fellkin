from fellkit import *
# Seal-dancer: the pup's cape has grown into one great shawl, clasped with pearls and thrown wide like a pair of fins. She keeps the dappled coat.
PEARL, COAT, DAPPLE, DEEP, BLUE, SKY, TRIM, INK, LILAC, GEM, IRIS = '#F6F1FF', '#A9BCE8', '#7C93CF', '#2A479C', '#4F7FDD', '#A5CBFA', '#FFFFFF', '#1E2450', '#EFA6C4', '#FFF1F6', '#4A5FC8'
m = Model('selkora', 1.4, gait='float', bounce=1, radius=.55, gilded={PEARL: '#FFF6E2', COAT: '#F2C98A', DAPPLE: '#D29A55', DEEP: '#8A2450', BLUE: '#D8564A', SKY: '#FFC45E', TRIM: '#FFF6DC', LILAC: '#F2A08C', GEM: '#9FEDE2', IRIS: '#2C8F88'})
_d = m.decal; m.decal = lambda b, s, c, n, o, *a, rings=0, **k: _d(b, s, c, n, o, *a, rings=rings or (1 if np.ptp(np.array(o)[:, 0]) < .04 * m.height else 2), **k)
def oval(rx, ry, n=14): a = np.linspace(0, 2 * math.pi, n, endpoint=False); return np.c_[np.cos(a) * rx, np.sin(a) * ry]
def stroke(bone, shell, c, n, pts, w, color):   # a tapering pen line on the skin
    p = catmull([(*q, 0) for q in pts], 13)[:, :2]; t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); o = np.c_[-t[:, 1], t[:, 0]]; h = w * np.clip(np.sin(np.linspace(.25, math.pi - .25, 13)), .3, 1)[:, None]
    for i in range(12): m.decal(bone, shell, c, n, [p[i] - o[i] * h[i], p[i + 1] - o[i + 1] * h[i + 1], p[i + 1] + o[i + 1] * h[i + 1], p[i] + o[i] * h[i]], color, rings=1)
def spot(shell, c, n, outline, color, lift=.003):   # coat dapple that bends with the skin under it (same weights as the shell)
    keep = m.emit
    def emit(mat, Pt, N, F, C, mul, bn, W):
        names, D = [], []
        for g, bo, _ in shell.prims:
            q = np.maximum(g(Pt), 0)
            if bo in names: i = names.index(bo); D[i] = np.minimum(D[i], q)
            else: names.append(bo); D.append(q)
        D = np.array(D).T; W = np.exp(-(D - D.min(1, keepdims=True)) / (.022 * m.height ** .8)); W = W * np.array([[m.near(a, b) for b in names] for a in names])[D.argmin(1)]; W[W < .02] = 0; keep(mat, Pt, shell.grad(Pt), F, C, mul, names, W / W.sum(1, keepdims=True))
    m.emit = emit; m.decal(shell.prims[0][1], shell, c, n, outline, color, lift=lift, mat='skin', rings=2); del m.emit
m.bone('hips', (0, .54, .03)).bone('chest', (0, .82, .02), 'hips').bone('neck', (0, 1.00, .01), 'chest').bone('head', (0, 1.09, .03), 'neck').bone('jaw', (0, 1.10, .16), 'head')
m.bone2('armL1', (.120, .930, .04), 'chest').bone2('armL2', (.285, .800, .115), 'armL1').bone('tail1', (0, .36, .0), 'hips').bone('tail2', (0, .22, -.09), 'tail1').bone('tail3', (0, .125, -.215), 'tail2')
b = m.shell('body', PEARL, k=.07, tris=1950, res=.0118)
b.tube(['chest', 'chest', 'hips', 'hips', 'tail1', 'tail1', 'tail2', 'tail2', 'tail3'], [(0, .92, .005), (0, .76, .035), (0, .58, .050), (0, .40, .020), (0, .26, -.060), (0, .160, -.160), (0, .115, -.260)], [.148, .172, .162, .124, .086, .060, .044], n=16, k=.04)
b.limb('neck', (0, .96, .0), (0, 1.11, .030), .122, .118).ball('head', (0, 1.205, .055), (.178, .165, .172), k=.05).ball2('head', (.042, 1.142, .205), (.058, .043, .052), k=.022).ball('head', (0, 1.108, .195), (.050, .030, .044), k=.018)
b.tube2(['armL1', 'armL1', 'armL2', 'armL2'], [(.105, .925, .035), (.210, .850, .085), (.310, .790, .125), (.420, .785, .145)], [.066, .050, .044, .036], n=10, k=.05).ball2('armL2', (.430, .795, .145), (.135, .022, .066), rot=(8, 14, 14), k=.035)   # flippers, not hands
b.tube2('tail3', [(.012, .115, -.240), (.090, .100, -.310), (.190, .110, -.345)], [.042, .036, .030], n=7, k=.03).ball2('tail3', (.205, .125, -.345), (.170, .020, .085), rot=(0, 16, 18), k=.035)
# dappled coat: crown, nape, back and flanks; the face is a heart of plain pearl
mid = lambda y: np.interp(y, [.10, .16, .26, .40, .58, .76, .92, 1.03, 1.12, 1.20, 1.40], [-.30, -.17, -.075, .005, .030, .015, .000, .005, .060, .092, .092])
b.paint(COAT, field(lambda x, y, z: np.where((np.abs(x) < .205), (z - mid(y) - .055 * np.clip((1.02 - y) / .12, 0, 1) * np.clip((y - .10) / .15, 0, 1)) * .8, .05)), field(lambda x, y, z: np.maximum(np.where(y < 1.205, np.interp(y, [.90, 1.00, 1.08, 1.15, 1.205], [.160, .096, .096, .138, .156]) - np.abs(x), .096 - np.hypot(np.abs(x) - .060, y - 1.205)), .97 - y)))
b.paint2(COAT, field(lambda x, y, z: np.maximum(.172 - x - .25 * (y - .90), np.maximum(.60 - y, y - 1.02)))).paint2(BLUE, field(lambda x, y, z: np.maximum(.455 - x, .60 - y))).paint2(DEEP, field(lambda x, y, z: np.maximum(.500 - x, .60 - y))).paint2(BLUE, field(lambda x, y, z: np.maximum(.205 - x, y - .32))).paint2(DEEP, field(lambda x, y, z: np.maximum(.262 - x, y - .32)))   # dipped flippers
# below the waist she is dipped in the sea: three washes of colour with a curling edge
wash = lambda y0, a, n, ph=0: field(lambda x, y, z: y - y0 - a * np.sin(np.arctan2(x, z - mid(y) + .08) * n + ph) - .5 * a * np.sin(np.arctan2(x, z - mid(y) + .08) * n * 2 + ph))
low = field(lambda x, y, z: np.maximum(np.abs(x) - .165, y - .70)); b.paint(SKY, wash(.505, .030, 4), only=low).paint(BLUE, wash(.405, .026, 4, .9), only=low).paint(DEEP, wash(.300, .022, 4, 1.8), only=low)
for (x, y, z), r in (((0, 1.330, .120), .026), ((.070, 1.335, .045), .030), ((-.078, 1.330, .055), .027), ((.020, 1.372, .020), .028), ((.140, 1.290, -.030), .030), ((-.136, 1.300, -.020), .032), ((.060, 1.300, -.120), .034), ((-.070, 1.290, -.115), .030), ((-.01, 1.215, -.130), .030)):
    d_ = V(x, y, z) - V(0, 1.205, .055); spot(b, (x, y, z), d_ / V(.178, .165, .172) ** 2, oval(r, r * .86, 14), DAPPLE)
for y, x, r in ((.52, .125, .034), (.52, -.120, .032), (.42, .070, .030), (.44, -.055, .034), (.33, .030, .028), (.62, .150, .030), (.63, -.150, .032)):
    spot(b, (x, y, mid(y) - .09), (x * 7, 0, -1), oval(r, r * .86, 14), DAPPLE)
# pearls
def pearl(bone, c, r, seg=14): m.lathe(bone, c, [(.0005, -r), (r * .5, -r * .87), (r * .87, -r * .5), (r, 0), (r * .87, r * .5), (r * .5, r * .87), (.0005, r)], GEM, seg=seg, smooth_angle=85)
m.bone('dyn_hood', (.010, .960, -.215), 'chest'); co = m.shell('cowl', DEEP, k=.035, tris=400, bone='chest', ao=.3, res=.0115)   # her old hood, slipped right back
co.torus('chest', (0, .995, .005), .132, .040, rot=(22, 0, 0), squash=1.2, k=.02).ball('chest', (0, 1.045, -.125), (.150, .072, .070), rot=(-24, 0, 0)).tube(['chest', 'dyn_hood'], [(0, 1.030, -.165), (.010, .960, -.250), (.045, .860, -.290), (.090, .775, -.270), (.120, .735, -.225)], [.090, .078, .052, .030, .010], n=9)
pearl('chest', (0, .940, .165), .044); pearl('chest', (.172, 1.000, .104), .030, 10); pearl('chest', (-.172, 1.000, .104), .030, 10)
# the shawl: one cloth from left front edge, round the nape, to right front edge; bands run parallel to the hem like the wash of a wave
def cat(P, t):
    P = np.asarray(P, float); P = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); i = int(min(t, len(P) - 3 - 1e-9)); u = t - i; a, b_, c, d = P[i:i + 4]; return .5 * (2 * b_ + (c - a) * u + (2 * a - 5 * b_ + 4 * c - d) * u * u + (3 * b_ - a - 3 * c + d) * u ** 3)
H0 = [(.060, .975, .120), (.190, .990, .095), (.300, .890, .040), (.390, .735, -.030), (.490, .590, -.070), (.620, .480, -.060), (.770, .450, .000), (.900, .530, .070)]
H1 = [(.085, 1.025, .050), (.185, .985, -.020), (.285, .855, -.090), (.375, .680, -.145), (.480, .490, -.180), (.620, .325, -.180), (.780, .235, -.130), (.950, .270, -.040)]
H2 = [(.070, 1.050, -.060), (.150, .985, -.140), (.225, .820, -.215), (.290, .630, -.270), (.365, .440, -.310), (.455, .270, -.330), (.560, .150, -.310), (.680, .090, -.250)]
HC = [(0, 1.055, -.100), (0, .980, -.175), (0, .840, -.235), (0, .700, -.280), (0, .570, -.315), (0, .460, -.345), (0, .370, -.370), (0, .300, -.390)]
vs = np.array([0, .10, .20, .30, .40, .50, .60, .69, .77, .84, .90, .955, 1]); us = np.linspace(0, 6, 27); S = np.stack([[cat(g, v * 7) for v in vs] for g in (H0, H1, H2, HC, [mx(p) for p in H2], [mx(p) for p in H1], [mx(p) for p in H0])]); G = np.array([cat(S, u) for u in us])
N = norm(np.cross(np.gradient(G, axis=1), np.gradient(G, axis=0))); T = norm(np.gradient(G, axis=1)); wave = np.cos((us - 3) * 2 * math.pi * .72)[:, None]; G = G + N * (wave * .046 * vs ** 1.25)[..., None] + T * (-wave * .030 * np.clip((vs - .6) / .4, 0, 1))[..., None]; N = norm(np.cross(np.gradient(G, axis=1), np.gradient(G, axis=0))); NU, NV = G.shape[:2]
BN = ['chest', 'wingL1', 'wingL2', 'dyn_sL', 'wingR1', 'wingR2', 'dyn_sR', 'dyn_b1', 'dyn_b2']
m.bone2('wingL1', (.175, .975, -.040), 'chest', posed=(0, 0, -17)).bone2('wingL2', (.390, .640, -.150), 'wingL1').bone2('dyn_sL', (.590, .340, -.170), 'wingL2').bone('dyn_b1', (0, .880, -.220), 'chest').bone('dyn_b2', (0, .600, -.310), 'dyn_b1')
def bind(u, v):   # sides ride the wing bones, the middle of the back hangs on its own springs
    W = np.zeros(9); a = np.clip((abs(u - 3) - .15) / 1.3, 0, 1); a = a * a * (3 - 2 * a); st = lambda q, w: np.clip((v - q) / w + .5, 0, 1); k = 1 if u < 3 else 4
    A, B, C = st(.17, .26), st(.50, .26), st(.76, .24); W[k:k + 3] = a * V(A * (1 - B), A * B * (1 - C), A * B * C); D, E = st(.28, .3), st(.62, .3); W[7:9] = (1 - a) * V(D * (1 - E), D * E); W[0] = 1 - W.sum(); return W
key = {}; VV = []; FF = []; CC = []; put = lambda p, w: (key.__setitem__(tuple(np.round(p, 6)), w), VV.append(p))
for sd in (1, -1):
    for i in range(NU):
        for j in range(NV): put(G[i, j] + N[i, j] * sd * (.0035 if i in (0, NU - 1) or j == NV - 1 else .0085), bind(us[i], vs[j]))
ix = lambda s_, i, j: s_ * NU * NV + i * NV + j; hue = lambda i, j: TRIM if j == NV - 2 or i in (0, NU - 2) else SKY if j == NV - 3 else BLUE if j >= NV - 5 else DEEP
for i in range(NU - 1):
    for j in range(NV - 1): FF += [(ix(0, i, j), ix(0, i, j + 1), ix(0, i + 1, j + 1), ix(0, i + 1, j)), (ix(1, i, j), ix(1, i + 1, j), ix(1, i + 1, j + 1), ix(1, i, j + 1))]; CC += [hue(i, j)] * 2
    FF += [(ix(0, i, 0), ix(0, i + 1, 0), ix(1, i + 1, 0), ix(1, i, 0)), (ix(0, i, NV - 1), ix(1, i, NV - 1), ix(1, i + 1, NV - 1), ix(0, i + 1, NV - 1))]; CC += [DEEP, TRIM]
for j in range(NV - 1): FF += [(ix(0, 0, j), ix(1, 0, j), ix(1, 0, j + 1), ix(0, 0, j + 1)), (ix(0, NU - 1, j), ix(0, NU - 1, j + 1), ix(1, NU - 1, j + 1), ix(1, NU - 1, j))]; CC += [TRIM, TRIM]
keep = m.emit
def emit(mat, Pt, Nm, F, C, mul, bn, W): keep(mat, Pt, Nm, F, C, mul, BN, np.array([key[tuple(np.round(p, 6))] for p in Pt]))
m.emit = emit; m.part('chest', VV, FF, CC, smooth_angle=75); del m.emit
def at(u, v): return cat(np.array([[np.interp(v, vs, G[i, :, c]) for c in range(3)] for i in range(NU)]), u / 6 * (NU - 1))
for u0, v0, r in ((.62, .42, .030), (1.25, .33, .026), (1.02, .60, .036), (1.75, .52, .032), (2.35, .42, .028), (.55, .66, .026), (1.62, .72, .028)):   # freckles, both faces of the cloth
    for u1 in (u0, 6 - u0):
        c = at(u1, v0); du, dv = at(u1 + .05, v0) - at(u1 - .05, v0), at(u1, v0 + .02) - at(u1, v0 - .02); n_ = norm(np.cross(dv, du)); lu, lv = np.linalg.norm(du) / .1, np.linalg.norm(dv) / .04
        ring = [at(u1 + math.cos(a) * r / lu, v0 + math.sin(a) * r / lv) for a in np.linspace(0, 2 * math.pi, 10, endpoint=False)]
        for sd in (1, -1): Q = np.array([c] + ring) + n_ * sd * .0125; F_ = np.array([(0, 1 + j, 1 + (j + 1) % 10) for j in range(10)]); fn = np.cross(Q[1] - Q[0], Q[2] - Q[0]); keep('skin', Q, np.tile(n_ * sd, (11, 1)), F_ if fn @ n_ * sd > 0 else F_[:, ::-1], [SKY] * 11, np.ones(11), BN, np.array([bind(u1, v0)] + [bind(u1 + math.cos(a) * r / lu, v0 + math.sin(a) * r / lv) for a in np.linspace(0, 2 * math.pi, 10, endpoint=False)]))
no = m.shell('nose', INK, k=.015, tris=180, ao=0, bone='head'); no.ball('head', (0, 1.178, .245), (.030, .019, .018)).ball('head', (0, 1.166, .249), (.015, .014, .013))
stroke('jaw', b, (0, 1.122, .27), (0, -.15, 1), [(-.046, .016), (-.024, .000), (0, .003), (.024, .000), (.046, .016)], .0050, INK)
for s in (1, -1):
    for u, v in ((.054, 1.148), (.070, 1.138), (.060, 1.126)): m.decal('head', b, (s * u, v, .28), (s * .45, -.05, 1), oval(.0046, .0046, 7), INK, rings=1, lift=.003)
    m.decal('head', b, (s * .122, 1.150, .19), (s * .85, -.05, 1), oval(.022, .013), LILAC, lift=.003)
m.eyes(b, (.082, 1.222, .215), (.44, .02, 1), .046, iris=IRIS, style='round', tall=1.22, iris_scale=.90, look=(-.02, -.02))
# a dancer's frill of fin round the hips, a string of pearls, and two long fins that stream from the brow
for i, a_ in enumerate(np.linspace(-150, 150, 13)):
    a_ = math.radians(a_); s_, c_ = math.sin(a_), math.cos(a_); y = .600 + .030 * c_; o = V(s_ * .140, y, .045 + c_ * .140); L = .205 if i % 2 else .235
    m.leaf('hips', tuple(o), (s_ * .275, y - L, .045 + c_ * .265), .118, SKY if i % 2 else BLUE, thick=.012, bend=-.06, up=(s_, .3, c_), n=5, shape=.62, back=DEEP)
b_ = [b.hit([(0, .60, .045)], [(math.sin(a_), 0, math.cos(a_))], .4)[0] for a_ in np.radians(np.linspace(-104, 104, 13))]
for i, q_ in enumerate(b_): (pearl('hips', tuple(q_), .031, 9) if i == 6 else m.lathe('hips', tuple(q_), [(.0005, -.0175), (.0150, -.0080), (.0150, .0080), (.0005, .0175)], GEM, 6, smooth_angle=95))
for s, S_ in ((1, 'L'), (-1, 'R')):
    m.bone(f'dyn_fin{S_}', (.135 * s, 1.275, .03), 'head'); m.leaf(f'dyn_fin{S_}', (.128 * s, 1.285, .050), (.330 * s, 1.115, -.300), .120, BLUE, thick=.016, bend=.16, up=(.6 * s, 1, .2), n=7, shape=.42, back=SKY); m.leaf(f'dyn_fin{S_}', (.140 * s, 1.262, .050), (.255 * s, 1.030, -.235), .080, SKY, thick=.014, bend=.12, up=(.6 * s, 1, .2), n=5, shape=.45, back=DEEP); pearl('head', (.150 * s, 1.284, .070), .026, 10)
m.save('creatures')
