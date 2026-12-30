from fellkit import *
# Upright water-bull: a spring wells up between huge horns and pours off as a mane, over the back and either side of the jaw. Fists and hooves are river boulders.
DEEP, LOCH, CREAM, AQUA, AQUA2, FOAM, STONE, VEIN, KELP, AMBER, HORN, NAVY, NOSE = '#27598F', '#6FB6E6', '#FBEBD0', '#4CCBEC', '#2BA3D8', '#EFFCFB', '#939BAD', '#E2EAEA', '#137A63', '#F0B23E', '#F0E2C0', '#20284F', '#3E4B86'
m = Model('tarnabull', 2.1, gait='biped', bounce=.8, stride=.8, armSwing=.7, radius=.78, gilded={DEEP: '#9E2C38', LOCH: '#F0A24E', CREAM: '#FFF3DC', AQUA: '#FFD45E', AQUA2: '#F2A93A', FOAM: '#FFF9E2', STONE: '#5B4A6E', VEIN: '#FFD36B', KELP: '#4E1B3C', AMBER: '#FFF0B8', HORN: '#FFE9C4', NAVY: '#3A1730', NOSE: '#6E2C48'})
_d = m.decal; m.decal = lambda b, s, c, n, o, *a, rings=0, **k: _d(b, s, c, n, o, *a, rings=rings or (1 if np.ptp(np.array(o)[:, 0]) < .04 * m.height else 2), **k)   # fewer rings on tiny glints
def oval(rx, ry, n=14): a = np.linspace(0, 2 * math.pi, n, endpoint=False); return np.c_[np.cos(a) * rx, np.sin(a) * ry]
def stroke(bone, shell, c, n, pts, w, color):   # a tapering pen line on the skin
    p = catmull([(*q, 0) for q in pts], 9)[:, :2]; t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); o = np.c_[-t[:, 1], t[:, 0]]; h = w * np.clip(np.sin(np.linspace(.25, math.pi - .25, 9)), .3, 1)[:, None]
    for i in range(8): m.decal(bone, shell, c, n, [p[i] - o[i] * h[i], p[i + 1] - o[i + 1] * h[i + 1], p[i + 1] + o[i + 1] * h[i + 1], p[i] + o[i] * h[i]], color, rings=1)
def sweep(bone, pts, rad, col, n=16, seg=8, ang=50):   # closed horn / tube along a curve, coloured per ring
    C = catmull(pts, n); T = norm(np.gradient(C, axis=0)); u = norm(np.cross(T[0], V(.1, .2, 1))); r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(rad)), rad); VV = [C[0]]; FF = []; CC = []; cf = col if callable(col) else (lambda t: col)
    for i in range(n): u = norm(u - T[i] * (u @ T[i])); w = np.cross(T[i], u); VV += [C[i] + (u * math.cos(a) + w * math.sin(a)) * r[i] for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
    VV.append(C[-1] + T[-1] * r[-1]); e = len(VV) - 1
    for j in range(seg): k = (j + 1) % seg; FF += [(0, 1 + k, 1 + j), (e, 1 + (n - 1) * seg + j, 1 + (n - 1) * seg + k)]; CC += [cf(0), cf(1)]
    for i in range(n - 1):
        for j in range(seg): k = (j + 1) % seg; a = 1 + i * seg; FF.append((a + j, a + k, a + seg + k, a + seg + j)); CC.append(cf((i + .5) / (n - 1)))
    m.part(bone, VV, FF, CC, smooth_angle=ang)
def loft(G, th, col, bones, cuts, blend=.22):   # closed sheet over a grid [across][along]; weights hand over from bone to bone at the cuts
    G = np.asarray(G); nu, nv = G.shape[:2]; N = norm(np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1))); key = {}; VV = []; FF = []; CC = []; ix = lambda s_, i, j: s_ * nu * nv + i * nv + j
    for s_ in (1, -1):
        for i in range(nu):
            for j in range(nv): p = G[i, j] + N[i, j] * s_ * th * (.35 if i in (0, nu - 1) or j == nv - 1 else 1); key[tuple(np.round(p, 6))] = j / (nv - 1); VV.append(p)
    for i in range(nu - 1):
        for j in range(nv - 1): FF += [(ix(0, i, j), ix(0, i + 1, j), ix(0, i + 1, j + 1), ix(0, i, j + 1)), (ix(1, i, j), ix(1, i, j + 1), ix(1, i + 1, j + 1), ix(1, i + 1, j))]; CC += [col(i, j)] * 2
    for i in range(nu - 1): FF += [(ix(0, i, 0), ix(1, i, 0), ix(1, i + 1, 0), ix(0, i + 1, 0)), (ix(0, i, nv - 1), ix(0, i + 1, nv - 1), ix(1, i + 1, nv - 1), ix(1, i, nv - 1))]; CC += [col(i, 0), col(i, nv - 2)]
    for j in range(nv - 1): FF += [(ix(0, 0, j), ix(0, 0, j + 1), ix(1, 0, j + 1), ix(1, 0, j)), (ix(0, nu - 1, j), ix(1, nu - 1, j), ix(1, nu - 1, j + 1), ix(0, nu - 1, j + 1))]; CC += [col(0, j), col(nu - 2, j)]
    keep = m.emit
    def emit(mat, Pt, Nm, F, C, mul, bn, W):
        t = np.array([key[tuple(np.round(p, 6))] for p in Pt]); W = np.zeros((len(Pt), len(bones))); W[:, 0] = 1
        for i, q in enumerate(cuts, 1): u = np.clip((t - q) / blend + .5, 0, 1); W[:, i] = W[:, i - 1] * u; W[:, i - 1] *= 1 - u
        keep(mat, Pt, Nm, F, C, mul, bones, W)
    m.emit = emit; m.part(bones[0], VV, FF, CC, smooth_angle=75); del m.emit
def flex(bones, joints, fn, blend=.30):   # run a rigid part helper but spread its weights along a bone chain
    keep = m.emit; J = [V(*j) for j in joints]; ax = [norm(J[i + 1] - J[i]) for i in range(len(J) - 1)]; L = [np.linalg.norm(J[i + 1] - J[i]) for i in range(len(J) - 1)]
    def emit(mat, Pt, N, F, C, mul, b, W):
        W = np.zeros((len(Pt), len(bones))); W[:, 0] = 1
        for i in range(1, len(bones)): u = np.clip((((Pt - J[i]) @ ax[min(i, len(ax) - 1)]) / L[min(i, len(L) - 1)] + blend) / (2 * blend), 0, 1); W[:, i] = W[:, i - 1] * u; W[:, i - 1] *= 1 - u
        keep(mat, Pt, N, F, C, mul, bones, W)
    m.emit = emit; fn(); del m.emit
def streams(n):   # across a fall: n rounded streams, brightest in the middle, a thin pale run between each → (offset 0..1, bulge, strip colours)
    w = np.array(([.32, .36, .32, .22] * n)[:-1]); return np.r_[0, np.cumsum(w)] / w.sum(), np.array([0, .85, .85, 0] * n), [c for k in range(n) for c in [AQUA if abs(k - (n - 1) / 2) < 1 else AQUA2] * 3 + [FOAM]][:-1]
OUT = 40; SH = V(.56, 1.50, -.03); A = lambda x, y, z: tuple(SH + rotm(0, 0, OUT) @ (V(x, y, z) - SH))   # arm points written hanging, sculpted held out
m.bone('hips', (0, 1.10, -.03)).bone('chest', (0, 1.26, -.02), 'hips').bone('neck', (0, 1.56, .14), 'chest').bone('head', (0, 1.62, .26), 'neck').bone('jaw', (0, 1.53, .46), 'head').bone('crest', (0, 1.80, .28), 'head')
m.bone2('earL1', (.190, 1.70, .30), 'head').bone2('armL1', tuple(SH), 'chest', posed=(0, 0, OUT - 9)).bone2('armL2', A(.63, 1.14, -.05), 'armL1').bone2('armL3', A(.63, .93, .16), 'armL2')
m.bone2('legL1', (.23, .80, -.01), 'hips').bone2('legL2', (.300, .50, .09), 'legL1').bone2('legL3', (.300, .26, -.05), 'legL2')
m.bone('tail1', (0, .88, -.29), 'hips').bone('tail2', (0, .78, -.44), 'tail1').bone('tail3', (0, .58, -.52), 'tail2')
b = m.shell('body', DEEP, k=.10, tris=2150, res=.0175)
b.ball('chest', (0, 1.42, -.03), (.490, .315, .350)).ball('hips', (0, .87, -.03), (.330, .220, .275)).ball('hips', (0, 1.08, .02), (.350, .26, .300)).ball('chest', (0, 1.66, -.15), (.360, .215, .270)).ball2('chest', (.205, 1.415, .215), (.235, .165, .150), k=.05)
b.limb('neck', (0, 1.58, .06), (0, 1.64, .30), .245, .200).ball('head', (0, 1.685, .375), (.205, .190, .200), k=.05).ball('head', (0, 1.550, .560), (.172, .118, .132), k=.06).tube2('earL1', [(.170, 1.70, .30), (.30, 1.685, .275), (.420, 1.600, .265)], [.042, .068, .012], n=8, k=.03)
b.ball2('armL1', A(.585, 1.47, -.03), (.235, .235, .225), k=.08).limb2('armL1', A(.60, 1.40, -.03), A(.63, 1.15, -.05), .180, .140, k=.05).limb2('armL2', A(.63, 1.14, -.05), A(.63, .96, .13), .142, .165, k=.05)
b.limb2('legL1', (.205, .82, -.01), (.295, .52, .08), .235, .155).limb2('legL2', (.295, .51, .08), (.300, .27, -.04), .150, .112, k=.05).ball2('legL1', (.250, .74, -.09), (.200, .200, .200), k=.06)
b.tube(['tail1', 'tail2', 'tail3'], [(0, .90, -.25), (0, .89, -.39), (0, .75, -.49), (0, .56, -.52)], [.075, .052, .040, .036], n=9, k=.06)
b.paint(CREAM, ball((0, 1.515, .600), (.205, .140, .165))).paint(CREAM, field(lambda x, y, z: np.maximum(np.hypot(x / (.265 + .10 * np.clip((y - 1.10) / .35, 0, 1)), (y - 1.17) / .385) - 1, .08 - z) * .3))
m.leaf2('earL1', (.200, 1.698, .355), (.378, 1.620, .325), .092, '#F0A3A0', thick=.012, up=(0, .1, 1), shape=.45, n=7)
# shaggy pale cuffs breaking over the boulders, like the feathering on a heavy horse
cf = m.shell('cuffs', LOCH, k=.022, tris=880, bone='legL2', res=.0150, ao=.3)
def cuff(bones, pt, c, d, r0, r1, L, n, th):
    d = norm(V(*d)); u = norm(np.cross(d, V(1, 0, 0))); w = np.cross(d, u); c = V(*c); g = lambda q: pt(*q)
    cf.limb2(bones, g(c - d * .02), g(c + d * L * .55), r0, r1 * .86)
    for i in range(n): a = 2 * math.pi * (i + .5) / n; e = u * math.cos(a) + w * math.sin(a); l_ = L * (1.12 if i % 2 else .96); cf.tube2(bones, [g(c + e * r0 * .62), g(c + d * l_ * .5 + e * r1 * .86), g(c + d * l_ + e * r1 * 1.10)], [th, th * .92, .010], n=5)
same = lambda x, y, z: (x, y, z); cuff('armL2', A, (.63, 1.03, .06), (0, -.67, .74), .130, .172, .250, 8, .088); cuff('legL3', same, (.300, .33, -.055), (.02, -1, .30), .100, .170, .240, 8, .082)
# boulders: cloven fists and hooves with a quartz vein
rz = (-48, 0, OUT); FC = V(.63, .800, .300); RF = rotm(-48); fs = m.shell('fists', STONE, k=.016, tris=480, ao=.25, bone='armL3', res=.0145)
for s in (1, -1): fs.box2('armL3', A(*(FC + RF @ V(s * .100, 0, 0))), (.098, .140, .165), .062, rot=(-48, 0, OUT)).box2('armL3', A(*(FC + RF @ V(s * .092, -.105, .055))), (.084, .070, .110), .050, rot=(-48, 0, OUT))
ax = rotm(0, 0, OUT) @ RF @ V(0, 1, .30); c0 = V(*A(*(FC + RF @ V(0, -.02, 0)))); vf = lambda o: field(lambda x, y, z: (x - c0[0]) * ax[0] + (y - c0[1]) * ax[1] + (z - c0[2]) * ax[2] - o); fs.paint2(VEIN, vf(.014)).paint2(STONE, vf(-.014))
hv = m.shell('hooves', STONE, k=.014, tris=360, ao=.15, bone='legL3', res=.0145)
for dx in (-.082, .082): hv.box2('legL3', (.306 + dx, .092, .062), (.080, .100, .175), .055)
hv.cut(plane((0, .003, 0), (0, 1, 0)), .012)
wr = m.shell('wraps', KELP, k=.012, tris=260, bone='armL2', res=.0140); Wc = A(.63, 1.055, .035)
for s, S_ in ((1, 'L'), (-1, 'R')): wr.torus('arm' + S_ + '2', (s * Wc[0], *Wc[1:]), .142, .026, rot=(-48, 0, s * OUT), squash=1.8)
# breaking-wave curls standing on the shoulders
for s, S_ in ((1, 'L'), (-1, 'R')):
    Q = []
    for t in np.linspace(0, 1, 12): a = math.radians(196 - 430 * t); R = .165 * (1 - t) ** .80 + .020; p = A(.735 + .055 * math.sin(t * 2.2), 1.520 + R * math.sin(a), -.03 + R * math.cos(a)); Q.append((s * p[0], p[1], p[2]))
    sweep('arm' + S_ + '1', Q, [.018, .060, .082, .084, .074, .060, .046, .034], lambda t: FOAM if t > .70 else LOCH, n=18, seg=7, ang=80)
# horns
for s in (1, -1):
    sweep('head', [(s * .13, 1.800, .30), (s * .34, 1.800, .27), (s * .57, 1.795, .27), (s * .775, 1.870, .32), (s * .850, 2.010, .40), (s * .800, 2.130, .47)], [.090, .102, .096, .078, .050, .010], lambda t: NAVY if t > .80 else HORN, n=15, seg=8, ang=80)
    sweep('head', [(s * .17, 1.800, .293), (s * .275, 1.800, .278)], [.118, .114], KELP, n=3, seg=9, ang=70); m.lathe('head', (s * .222, 1.800, .400), [(.001, -.030), (.030, -.018), (.040, 0), (.030, .018), (.001, .030)], AMBER, seg=10, rot=(90, 0, 0), smooth_angle=80)
# the waterfall mane
m.bone('dyn_m1', (0, 1.82, -.32), 'chest').bone('dyn_m2', (0, 1.44, -.54), 'dyn_m1').bone('dyn_m3', (0, 1.10, -.59), 'dyn_m2')
back = [[(0, 1.945, .640), (0, 2.035, .610), (0, 2.095, .420), (0, 2.050, .120), (0, 1.930, -.180), (0, 1.700, -.460), (0, 1.360, -.560), (0, 1.050, -.590), (0, .770, -.650)],
        [(.105, 1.925, .625), (.115, 2.010, .590), (.130, 2.065, .400), (.175, 2.025, .105), (.240, 1.890, -.180), (.275, 1.660, -.435), (.285, 1.350, -.530), (.280, 1.080, -.560), (.290, .860, -.620)],
        [(.185, 1.870, .560), (.200, 1.930, .520), (.220, 1.980, .340), (.310, 1.930, .070), (.430, 1.790, -.150), (.485, 1.590, -.350), (.500, 1.340, -.430), (.490, 1.130, -.470), (.505, .970, -.530)]]
def fall(guides, nstr, nv, bulge, bones, cuts, th=.020):   # smooth sheet through the guide curves, puckered into streams
    x, bu, cols = streams(nstr); g = np.array([catmull(q, nv) for q in guides]); K = len(g); G = []
    for xi in x:
        t = xi * (K - 1); i = min(int(t), K - 2); f_ = t - i; b_, c_ = g[i], g[i + 1]; a_ = g[i - 1] if i else 2 * b_ - c_; d_ = g[i + 2] if i < K - 2 else 2 * c_ - b_; G.append(.5 * (2 * b_ + (c_ - a_) * f_ + (2 * a_ - 5 * b_ + 4 * c_ - d_) * f_ ** 2 + (3 * b_ - a_ - 3 * c_ + d_) * f_ ** 3))
    G = np.array(G); N = norm(np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1))); env = np.interp(np.linspace(0, 1, nv), [0, .15, .85, 1], [.4, 1, 1.15, .7]); G = G + N * (bu[:, None] * bulge * env)[..., None]
    loft(G, th, lambda i, j: FOAM if j in (0, nv - 2) else cols[i], bones, cuts)
fall([[mx(p) for p in q] for q in back[:0:-1]] + back, 4, 12, .050, ['crest', 'dyn_m1', 'dyn_m2', 'dyn_m3'], (.36, .62, .82))
# foam on the breaking lip and where the back fall lands
fo = m.shell('spray', FOAM, k=.020, tris=480, bone='crest', res=.0140, ao=.22)
for x, y, z, r in ((-.02, 1.945, .640, .046), (.050, 1.930, .640, .034), (-.085, 1.925, .628, .036), (.115, 1.905, .618, .042), (-.150, 1.890, .592, .034), (.175, 1.870, .568, .030)): fo.ball('crest', (x, y, z), (r, r * .85, r * .85))
for x, y, z, r in ((0, .760, -.660, .098), (.130, .810, -.645, .084), (.262, .870, -.620, .092), (.385, .930, -.575, .072), (.480, .985, -.525, .060)): (fo.ball if x == 0 else fo.ball2)('dyn_m3', (x, y, z), r)
# side streams run off behind the horns, round the neck, and kick up over the chest
for s, S_ in ((1, 'L'), (-1, 'R')):
    b1, b2 = f'dyn_b{S_}1', f'dyn_b{S_}2'; m.bone(b1, (s * .30, 1.78, .22), 'head').bone(b2, (s * .37, 1.52, .36), b1)
    for Q, rad, c in (([(.20, 1.90, .22), (.31, 1.84, .28), (.375, 1.68, .36), (.390, 1.50, .43), (.430, 1.36, .485), (.520, 1.30, .500), (.590, 1.36, .480)], [.050, .080, .094, .094, .080, .058, .030], AQUA), ([(.24, 1.88, .12), (.38, 1.83, .15), (.470, 1.70, .24), (.500, 1.57, .32), (.570, 1.49, .360), (.660, 1.51, .350)], [.045, .072, .082, .072, .054, .028], AQUA2)):
        P_ = [(s * x, y, z) for x, y, z in Q]; flex(['head', b1, b2], [P_[0], P_[1], P_[3], P_[-1]], lambda: sweep('head', P_, rad, lambda t, c=c: FOAM if t > .82 else c, n=11, seg=6, ang=80))
tf = m.shell('tuft', AQUA, k=.02, tris=130, bone='tail3', ao=.2); tf.ball('tail3', (0, .52, -.52), (.075, .090, .075)).tube('tail3', [(0, .50, -.52), (.01, .38, -.53), (.03, .26, -.49)], [.075, .056, .006], n=5)
no = m.shell('nose', NOSE, k=.02, tris=180, ao=0, bone='head'); no.ball('head', (0, 1.595, .672), (.094, .044, .040)).ball('head', (0, 1.565, .682), (.052, .038, .032))
for s in (1, -1): m.decal('head', no, (s * .057, 1.592, .72), (s * .55, 0, 1), oval(.016, .017, 10), NAVY, rings=1, lift=.003)
stroke('jaw', b, (0, 1.495, .70), (0, -.30, 1), [(-.078, .018), (-.040, -.004), (0, .002), (.040, -.004), (.078, .018)], .0080, NAVY)
m.eyes(b, (.124, 1.722, .550), (.55, .04, 1), .056, iris='#2A8FD0', style='fierce', tall=1.16, look=(-.03, -.05))
m.save('creatures')
