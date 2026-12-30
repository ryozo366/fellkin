from fellkit import *
# Loch bullock: broad horns that hold a standing pool, kelp-ribbon fringe, breaking-wave curls of shoulder fur.
LOCH, DEEP, FOAM, CREAM, KELP, RIB, NAVY, HORN, NOSE, WATER, SKIN = '#66AEDC', '#2A6CA8', '#EAF8F4', '#FBEBD0', '#137A63', '#6FD08E', '#28315F', '#F0E2C0', '#4C5C98', '#5FD0EC', '#C9F6FB'
AMBER, KELP2, MIST = '#F0B23E', '#1C9A78', '#A3D6F1'
m = Model('lochorn', 1.2, gait='quad', bounce=.9, stride=.9, radius=.5, gilded={LOCH: '#F6E3BE', DEEP: '#B9402F', FOAM: '#FFF7E6', CREAM: '#FFFFFF', KELP: '#8A1F45', RIB: '#F2A65A', NAVY: '#4A1C33', HORN: '#F2B53A', NOSE: '#8E4358', WATER: '#FFD766', SKIN: '#FFF4C0', AMBER: '#FFF0B8', KELP2: '#B23A52', MIST: '#FFF6E4'})
_d = m.decal; m.decal = lambda b, s, c, n, o, *a, rings=0, **k: _d(b, s, c, n, o, *a, rings=rings or (1 if np.ptp(np.array(o)[:, 0]) < .04 * m.height else 2), **k)   # fewer rings on tiny glints
def oval(rx, ry, n=14): a = np.linspace(0, 2 * math.pi, n, endpoint=False); return np.c_[np.cos(a) * rx, np.sin(a) * ry]
def stroke(bone, shell, c, n, pts, w, color):   # a tapering pen line on the skin
    p = catmull([(*q, 0) for q in pts], 9)[:, :2]; t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); o = np.c_[-t[:, 1], t[:, 0]]; h = w * np.clip(np.sin(np.linspace(.25, math.pi - .25, 9)), .3, 1)[:, None]
    for i in range(8): m.decal(bone, shell, c, n, [p[i] - o[i] * h[i], p[i + 1] - o[i + 1] * h[i + 1], p[i + 1] + o[i + 1] * h[i + 1], p[i] + o[i] * h[i]], color, rings=1)
def flex(bones, joints, fn, blend=.30):   # run a rigid part helper but spread its weights along a bone chain
    keep = m.emit; J = [V(*j) for j in joints]; ax = [norm(J[i + 1] - J[i]) for i in range(len(J) - 1)]; L = [np.linalg.norm(J[i + 1] - J[i]) for i in range(len(J) - 1)]
    def emit(mat, Pt, N, F, C, mul, b, W):
        W = np.zeros((len(Pt), len(bones))); W[:, 0] = 1
        for i in range(1, len(bones)): u = np.clip((((Pt - J[i]) @ (ax[i] if i < len(ax) else ax[-1])) / L[min(i, len(L) - 1)] + blend) / (2 * blend), 0, 1); W[:, i] = W[:, i - 1] * u; W[:, i - 1] *= 1 - u
        keep(mat, Pt, N, F, C, mul, bones, W)
    m.emit = emit; fn(); del m.emit
def sweep(bone, pts, rad, col, n=16, seg=8, ang=50, sq=1.0):   # closed horn / tube along a curve, coloured per ring
    C = catmull(pts, n); T = norm(np.gradient(C, axis=0)); u = norm(np.cross(T[0], V(.1, .2, 1))); r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(rad)), rad); VV = [C[0]]; FF = []; CC = []
    for i in range(n): u = norm(u - T[i] * (u @ T[i])); w = np.cross(T[i], u); VV += [C[i] + (u * math.cos(a) + w * math.sin(a) * sq) * r[i] for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
    VV.append(C[-1] + T[-1] * r[-1]); e = len(VV) - 1; cf = col if callable(col) else (lambda t: col)
    for j in range(seg): k = (j + 1) % seg; FF.append((0, 1 + k, 1 + j)); CC.append(cf(0)); FF.append((e, 1 + (n - 1) * seg + j, 1 + (n - 1) * seg + k)); CC.append(cf(1))
    for i in range(n - 1):
        for j in range(seg): k = (j + 1) % seg; a = 1 + i * seg; FF.append((a + j, a + k, a + seg + k, a + seg + j)); CC.append(cf((i + .5) / (n - 1)))
    m.part(bone, VV, FF, CC, smooth_angle=ang)
def ribbon(bone, pts, width, col, rib, side, n=11, th=.006, ruffle=.012, waves=2.5, ph=0):   # kelp blade: frilled edges, pale midrib
    C = catmull(pts, n); T = norm(np.gradient(C, axis=0)); VV = []; FF = []; CC = []; sd = V(*side)
    for i in range(n):
        t = i / (n - 1); s_ = norm(sd - T[i] * (sd @ T[i])); nr = norm(np.cross(T[i], s_)); w = width * .5 * min(1, .55 + t * 2.4) * (1 - max(0, t - .62) / .38) ** .7 + .002; f_ = ruffle * math.sin(t * waves * 2 * math.pi + ph) * min(1, t * 3); q = .20
        VV += [C[i] - s_ * w + nr * f_, C[i] - s_ * w * q + nr * th, C[i] + s_ * w * q + nr * th, C[i] + s_ * w - nr * f_, C[i] - nr * th]
    for i in range(n - 1):
        for j in range(5): k = (j + 1) % 5; FF.append((i * 5 + j, (i + 1) * 5 + j, (i + 1) * 5 + k, i * 5 + k)); CC.append(rib if j == 1 else col)
    FF += [(0, 1, 2, 3, 4), tuple((n - 1) * 5 + j for j in (4, 3, 2, 1, 0))]; CC += [col, col]; m.part(bone, VV, FF, CC, smooth_angle=65)
m.bone('hips', (0, .60, -.26)).bone('chest', (0, .62, .10), 'hips').bone('neck', (0, .70, .32), 'chest').bone('head', (0, .74, .44), 'neck').bone('jaw', (0, .66, .58), 'head').bone('crest', (0, .90, .47), 'head')
m.bone2('earL1', (.150, .80, .46), 'head').bone('tail1', (0, .72, -.50), 'hips').bone('tail2', (0, .60, -.60), 'tail1').bone('tail3', (0, .45, -.62), 'tail2')
LEGS = (('legF', .13, .15, .16, 'chest'), ('legB', -.30, -.345, -.32, 'hips'))
for n_, z, zk, zf, p in LEGS: m.bone2(n_ + 'L1', (.155, .50, z), p).bone2(n_ + 'L2', (.170, .29, zk), n_ + 'L1').bone2(n_ + 'L3', (.176, .15, zf), n_ + 'L2')
b = m.shell('body', LOCH, k=.08, tris=2960, res=.0112)
b.ball('hips', (0, .60, -.27), (.225, .225, .25)).ball('chest', (0, .61, .08), (.255, .255, .27)).ball('chest', (0, .745, .06), (.18, .15, .22)).limb('neck', (0, .70, .20), (0, .74, .40), .19, .15)
b.ball('head', (0, .765, .50), (.158, .150, .160)).ball('head', (0, .675, .635), (.128, .092, .110), k=.06)
for n_, z, zk, zf, _ in LEGS:
    b.limb2(n_ + 'L1', (.145, .50, z), (.168, .29, zk), .125 if n_ == 'legB' else .115, .078).limb2(n_ + 'L2', (.168, .29, zk), (.176, .185, zf), .078, .100, k=.03)
    for i in range(7):   # heavy feathering that breaks over the hoof
        a = 2 * math.pi * (i + .5) / 7; e = V(math.sin(a), 0, math.cos(a)); c_ = V(.176, 0, zf); b.tube2(n_ + 'L2', [tuple(c_ + V(0, .265, 0) + e * .045), tuple(c_ + V(0, .185, 0) + e * .092), tuple(c_ + V(0, .098 if i % 2 else .118, 0) + e * .126)], [.050, .046, .006], n=5, k=.018)
for z, y, bn in ((-.205, .330, 'hips'), (-.105, .285, 'hips'), (-.005, .315, 'chest')): b.tube2(bn, [(.125, .56, z + .02), (.200, .45, z + .005), (.182, y, z - .035)], [.080, .070, .008], n=7, k=.030)   # a skirt of three fat locks
b.tube2('earL1', [(.140, .80, .46), (.235, .795, .44), (.335, .735, .425)], [.040, .055, .010], n=8, k=.03)
b.tube(['tail1', 'tail2', 'tail3'], [(0, .72, -.48), (0, .735, -.565), (0, .62, -.635), (0, .47, -.625)], [.055, .038, .030, .026], n=9, k=.05)
b.paint(MIST, field(lambda x, y, z: y - .445 - .040 * np.abs(np.sin(z * 17 + .4)) - .10 * np.clip(z - .16, 0, 1)))
b.paint(CREAM, ball((0, .655, .665), (.155, .118, .140)))
m.leaf2('earL1', (.160, .797, .508), (.300, .752, .474), .074, '#F0A3A0', thick=.012, up=(0, .1, 1), shape=.45, n=7)
# shoulder mantle: a wave that climbs the withers and breaks forward on each shoulder
w = m.shell('mantle', DEEP, k=.030, tris=1450, bone='chest', res=.0092); w.ball('chest', (0, .800, .070), (.225, .160, .245), k=.05); sp = []
for i, s in enumerate(np.linspace(0, 1, 24)):
    a = math.radians(212 - 455 * s); R = .205 * (1 - s) ** .85 + .018; sp.append((.205 + .060 * s ** .6, .655 + R * math.sin(a), .105 + R * math.cos(a)))
rs = [.012, .060, .080, .078, .072, .062, .050, .038, .028]; w.tube2('chest', sp, rs, n=26, k=.013).ball2('chest', (.170, .665, .105), (.080, .150, .150), k=.02)
w.limb2('chest', (.03, .66, .22), (.13, .62, .24), .13, .10, k=.05)
fm = m.shell('foam', FOAM, k=.020, tris=640, bone='chest', res=.0085, ao=.2); curl = catmull(sp, 26); rr = np.interp(np.linspace(0, 1, 26), np.linspace(0, 1, len(rs)), rs)
fm.tube2('chest', [(q[0] + .014, q[1], q[2]) for q in curl[16:]], rr[16:] + .007, n=10)
for dz, l_ in ((.030, .13), (-.028, .10)):   # foam fingers running back up the crest
    q0, q1 = curl[16], curl[16] + norm(curl[14] - curl[17]) * l_; fm.limb2('chest', q0 + V(.030, 0, dz), q1 + V(.034, .01, dz * .7), .034, .006)
for x, y, z, r in ((0, .490, .325, .070), (.092, .508, .312, .060), (.168, .548, .272, .050)): (fm.ball if x == 0 else fm.ball2)('chest', (x, y, z), (r * 1.1, r, r * .9))
hv = m.shell('hooves', NAVY, k=.02, tris=480, ao=.15, bone='legFL3')
for n_, z, zk, zf, _ in LEGS: hv.limb2(n_ + 'L3', (.178, .15, zf + .005), (.180, .06, zf + .02), .072, .086).ball2(n_ + 'L3', (.180, .045, zf + .045), (.088, .055, .075))
hv.cut(field(lambda x, y, z: np.maximum(np.abs(np.abs(x) - .180) - .006 - .5 * np.maximum(0, .05 - y) * .12, np.minimum(np.abs(z - .295), np.abs(z + .185)) - .055)), .012).cut(plane((0, .003, 0), (0, 1, 0)), .01)
tf = m.shell('tuft', KELP, k=.02, tris=200, bone='tail3'); tf.ball('tail3', (0, .425, -.625), (.052, .062, .052)).tube('tail3', [(0, .42, -.625), (.006, .33, -.63), (.02, .24, -.605)], [.052, .040, .005], n=5)
# horns and the pool they carry
for s in (1, -1):
    H_ = [(s * .09, .865, .47), (s * .20, .895, .475), (s * .315, .955, .475), (s * .365, 1.065, .47), (s * .335, 1.165, .47), (s * .275, 1.222, .48)]
    sweep('head', H_, [.050, .052, .050, .042, .028, .008], lambda t: NAVY if t > .80 else HORN, n=14, seg=8)
    sweep('head', [(s * .10, .868, .47), (s * .165, .884, .472)], [.062, .058], KELP, n=3, seg=8)
wt = m.shell('pool', WATER, k=.02, tris=320, bone='crest', ao=0); lev = lambda x, z: 1.082 + .012 * np.sin(x * 26 + 1) + .10 * x * x
wt.ball('crest', (0, 1.095, .475), (.322, .185, .098)).cut(field(lambda x, y, z: lev(x, z) - y), .014); wt.paint(SKIN, field(lambda x, y, z: lev(x, z) - .016 - y))
wt.paint(SKIN, limb((-.17, 1.02, .60), (-.09, .975, .60), .013, .009), only=field(lambda x, y, z: .47 - z))
# kelp fringe
for i, (x, tx, ty, lay, wd, c1, c2) in enumerate(((-.105, -.172, .690, 0, .082, KELP, RIB), (.105, .176, .700, 0, .082, KELP, RIB), (-.060, -.092, .845, 0, .078, KELP2, RIB), (.066, .098, .850, 0, .078, KELP2, RIB), (.004, -.012, .705, 1, .086, KELP, RIB))):
    hz = lambda x_, y_: .50 + .160 * math.sqrt(max(.05, 1 - (x_ / .19) ** 2 - ((y_ - .765) / .20) ** 2)); g_ = .012 + .012 * lay
    Q = [(x * .55, .912, .47), (x * .85, .932, .545 + lay * .01), ((x + tx) / 2 * 1.06, .888, hz(tx * .8, .885) + g_ + .018), (tx, (ty + .87) / 2, hz(tx, (ty + .87) / 2) + g_ + .008), (tx * 1.05, ty, hz(tx, ty) + g_ + .012)]
    a, c_ = f'dyn_k{i}a', f'dyn_k{i}b'; m.bone(a, Q[2], 'head').bone(c_, Q[3], a); flex(['head', a, c_], [Q[0], Q[2], Q[3], Q[4]], lambda: ribbon('head', Q, wd, c1, c2, (1, 0, -.5 * np.sign(tx) if abs(tx) > .05 else 0), ph=i * 1.3, ruffle=.007))
for x, y, z in ((-.082, .930, .530), (.0, .952, .540), (.086, .930, .530)): m.lathe('head', (x, y, z), [(.001, -.026), (.020, -.018), (.028, 0), (.020, .018), (.001, .026)], AMBER, seg=9, rot=(15, 0, 0), smooth_angle=80)
no = m.shell('nose', NOSE, k=.02, tris=240, ao=0, bone='head'); no.ball('head', (0, .708, .722), (.074, .036, .034)).ball('head', (0, .682, .730), (.040, .030, .026))
for s in (1, -1): m.decal('head', no, (s * .045, .705, .75), (s * .55, 0, 1), oval(.012, .0135, 10), NAVY, rings=1, lift=.003)
stroke('jaw', b, (0, .628, .73), (0, -.30, 1), [(-.050, .013), (-.027, -.002), (0, -.007), (.027, -.002), (.050, .013)], .0052, NAVY)
m.eyes(b, (.100, .786, .628), (.55, .04, 1), .050, iris='#2C6FB0', style='round', tall=1.12, look=(-.03, -.05), iris_scale=.93)
m.save('creatures')
