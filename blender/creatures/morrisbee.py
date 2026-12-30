"""Morrisbee: a village-green dancer of a bee, with ribbon streamers for wings, bells at the ankle and the May in its hair."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wagfinch import *
PLUM, PLUMD, CREAM, BRASS, BRASSD, ROSE, TEAL, MARI, LEAF = '#8A4A80', '#5E2F5E', '#FFF6E2', '#F0B63C', '#C98422', '#EE5F90', '#27A7A3', '#FFB02E', '#5FAE5A'
m = Model('morrisbee', .9, gait='float', buzz=1, energy=1.1, gilded={PLUM: '#2F7F86', PLUMD: '#1F5563', CREAM: '#F4FBEF', BRASS: '#FFE08A', BRASSD: '#E0A93E', ROSE: '#FF8A4C', TEAL: '#F7D774', MARI: '#4FB7B0', LEAF: '#8CCB7A'})
m.bone('hips', (0, .425, -.005)).bone('chest', (0, .52, 0), 'hips').bone('head', (0, .612, .005), 'chest').bone('mouth', (0, .6385, .128), 'head').bone('tail1', (0, .36, -.035), 'hips').bone('tail2', (0, .275, -.075), 'tail1')
m.bone2('legL1', (.060, .385, .012), 'hips').bone2('armL1', (.070, .560, .010), 'chest').bone2('finL', (.035, .580, -.075), 'chest')
LL = [(.060, .385, .012), (.100, .255, .052), (.090, .128, .004)]; LR = [(-.060, .385, .016), (-.104, .322, .132), (-.088, .188, .118)]   # one knee up: mid-dance
m.bone('legL2', LL[1], 'legL1').bone('legL3', LL[2], 'legL2').bone('legR2', LR[1], 'legR1').bone('legR3', LR[2], 'legR2'); ELB, HND = (.130, .488, .018), (.190, .468, .062); m.bone2('armL2', ELB, 'armL1')
b = fine(m, 'body', PLUM, k=.035, edge=.036, tris=1650, ao=.26, bone='chest')
b.ball('head', (0, .690, .008), (.146, .124, .130)).ball('chest', (0, .540, -.004), (.086, .078, .080)).ball('chest', (0, .488, -.010), (.070, .050, .066)).cut(plane((0, .464, 0), (0, 1, 0)), .008)
for a in (-1, 1): b.limb('head', (.112 * a, .690, -.020), (.176 * a, .690, -.050), .040, .006, k=.022).limb('head', (.100 * a, .645, -.040), (.150 * a, .622, -.070), .036, .006, k=.022)   # cheek fuzz
for n, y0, y1, r0, r1, rr, o in ((10, .520, .470, .062, .120, .040, .5), (10, .575, .535, .066, .132, .038, 0)):   # a shaggy cream shirt of ruff
    for i in range(n): a = 2 * math.pi * (i + o) / n; c = V(math.sin(a), 0, .92 * math.cos(a)); b.limb('chest', c * r0 + V(0, y0, -.004), c * r1 + V(0, y1, -.004), rr, .008, k=.018)
def abdomen(pts, radii, bands, bones, seg=16):
    """Striped, tapering tail: every band edge is a clean ring."""
    ts = sorted(set(np.round(np.r_[np.linspace(0, 1, 8), [t for t, _ in bands]], 4))); C = catmull(pts, 101); Tn = norm(np.gradient(C, axis=0)); L = np.linspace(0, 1, 101); rr = catmull([(r, 0, 0) for r in radii], 101)[:, 0]; X = V(1, 0, 0); P, N, F, W, col = [], [], [], [], []
    at = lambda t: (np.array([np.interp(t, L, C[:, i]) for i in range(3)]), norm(np.array([np.interp(t, L, Tn[:, i]) for i in range(3)])), max(np.interp(t, L, rr), .001))
    for t0, t1 in zip(ts, ts[1:]):
        c = [q for t, q in bands if t <= t0 + 1e-6][-1]
        for t in (t0, t1):
            o, T, r = at(t); dr = (at(min(t + .02, 1))[2] - at(max(t - .02, 0))[2]) / (np.linalg.norm(at(min(t + .02, 1))[0] - at(max(t - .02, 0))[0]) + 1e-9); U = np.cross(T, X); x = np.clip(t * len(bones) - .5, 0, len(bones) - 1); j = int(x); w = np.zeros(len(bones)); w[j] = 1 - (x - j)
            if x > j: w[j + 1] = x - j
            for q in np.linspace(0, 2 * math.pi, seg, endpoint=False): d = X * math.cos(q) + U * math.sin(q); P.append(o + d * r); N.append(norm(d - T * dr)); W.append(w); col.append(c)
        k = len(P) - 2 * seg; F += [f for q in range(seg) for f in ((k + q, k + (q + 1) % seg, k + seg + (q + 1) % seg), (k + q, k + seg + (q + 1) % seg, k + seg + q))]
    P, N, F = np.array(P), np.array(N), np.array(F); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); bad = np.einsum('ij,ij->i', fn, N[F].sum(1)) < 0; F[bad] = F[bad][:, ::-1]; m.emit('skin', P, N, F, col, np.ones(len(P)), bones, np.array(W))
abdomen([(0, .505, -.008), (0, .435, -.016), (0, .345, -.044), (0, .255, -.092), (0, .190, -.150)], [.060, .080, .096, .072, .002], [(0, PLUM), (.36, BRASS), (.52, PLUM), (.68, CREAM), (.82, PLUMD)], ['hips', 'tail1', 'tail2'], seg=20)
wob = lambda x, z, n, d: d * np.cos(np.arctan2(x, z) * n)
b.paint(CREAM, field(lambda x, y, z: smin(y - .608 - wob(x, z, 10, .006), smax(smin((np.hypot((np.abs(x) - .054) / .078, (y - .686) / .068) - 1) * .068, (np.hypot(x / .086, (y - .636) / .044) - 1) * .05, .02), .040 - z, .012), .036)))
g = fine(m, 'limbs', PLUMD, k=.022, edge=.050, tris=640, ao=.1, bone='legL1')
for s, Q, ft in (('L', LL, V(.010, -.070, .066)), ('R', LR, V(.0, -.066, .056))):
    k_ = V(*Q[2]); g.limb(f'leg{s}1', Q[0], Q[1], .034, .024).limb(f'leg{s}2', Q[1], Q[2], .024, .018).ball(f'leg{s}3', k_ + V(0, -.034, .010), (.027, .028, .032)).tube(f'leg{s}3', [k_ + V(0, -.044, .014), k_ + ft * [1, 1, .7], k_ + ft + V(0, .012, .014)], [.026, .019, .007], n=5)
g.limb2('armL1', (.064, .562, .010), ELB, .023, .019).limb2('armL2', ELB, HND, .019, .018).ball2('armL2', V(*HND) + [.006, .002, .006], (.025, .024, .025))
g.paint(CREAM, lambda P: np.minimum(np.maximum(np.abs((P - V(*LL[2])) @ norm(V(*LL[1]) - V(*LL[2])) - .040) - .042, -P[:, 0]), np.maximum(np.abs((P - V(*LR[2])) @ norm(V(*LR[1]) - V(*LR[2])) - .040) - .042, P[:, 0])) + np.where(P[:, 1] > .44, 9, 0))
for s, Q in (('L', LL), ('R', LR)):   # bell anklets on a ribbon
    k_ = V(*Q[2]); ax = norm(V(*Q[1]) - k_); u = norm(np.cross(ax, V(1, .2, 0))); w = np.cross(ax, u); o = k_ + ax * .006; rx, rz = math.degrees(math.atan2(ax[2], ax[1])), -math.degrees(math.asin(ax[0]))
    m.lathe(f'leg{s}3', o, [(.018, .014), (.030, .010), (.030, -.010), (.018, -.014)], ROSE, seg=12, rot=(rx, 0, rz))
    for i in range(5): t = 2 * math.pi * (i + .25) / 5; m.lathe(f'leg{s}3', o + (u * math.cos(t) + w * math.sin(t)) * .040 - ax * .006, [(0, -.0225), (.0165, -.0155), (.0225, 0), (.0165, .0155), (0, .0225)], BRASS, seg=9, smooth_angle=80)
def drape(bones, pts, wd, col, back, n=13, tw=.35, fork=.55):
    C = catmull(pts, 11); T = norm(np.gradient(C, axis=0)); sd = np.cross(np.stack([np.sin(np.linspace(0, 4.6, 11)) * tw, np.zeros(11), np.ones(11)], 1), T)
    for s, q in ((1, bones), (-1, [mirror_name(x) for x in bones])): chain(m, q, [(p[0] * s, *p[1:]) for p in pts], 'finL' if s > 0 else 'finR'); ribbon(m, q, [(p[0] * s, *p[1:]) for p in pts], sd * [s, 1, 1], wd, *((col, back)[::s]), th=.007, n=n, fork=fork)
# ribbon-streamer wings: four broad streamers a side, laid like flight feathers
drape(['dyn_aL1', 'dyn_aL2', 'dyn_aL3'], [(.030, .596, -.074), (.130, .725, -.100), (.268, .806, -.112), (.400, .776, -.104), (.472, .672, -.090), (.462, .572, -.080)], (.036, .078, .098, .096, .080), ROSE, PLUM)
drape(['dyn_bL1', 'dyn_bL2', 'dyn_bL3'], [(.030, .584, -.076), (.140, .652, -.116), (.275, .672, -.132), (.385, .606, -.126), (.435, .492, -.112), (.418, .398, -.102)], (.036, .074, .092, .090, .076), MARI, BRASSD)
drape(['dyn_cL1', 'dyn_cL2'], [(.030, .572, -.078), (.135, .580, -.130), (.245, .548, -.150), (.322, .455, -.146), (.348, .345, -.132), (.328, .262, -.122)], (.036, .068, .084, .082, .070), TEAL, '#1C7F80')
drape(['dyn_dL1', 'dyn_dL2'], [(.030, .560, -.080), (.110, .512, -.138), (.182, .436, -.160), (.226, .336, -.158), (.232, .240, -.146), (.212, .172, -.138)], (.036, .058, .072, .070, .060), CREAM, '#E3D3F0', n=12)
pc, tl = V(0, .776, .004), rotm(-12, 0, 0)   # flower crown: seven full blooms, biggest over the brow
th5 = [2 * math.pi * j / 20 for j in range(20)]
for i, (deg, r, col) in enumerate(((0, .054, CREAM), (50, .046, ROSE), (-50, .046, MARI), (103, .042, MARI), (-103, .042, ROSE), (155, .042, CREAM), (-155, .042, CREAM))):
    a = math.radians(deg); d = tl @ V(math.sin(a), 0, math.cos(a)); c = pc + d * [.120, .1, .112]; nrm = norm(d + V(0, .55, 0)); side = norm(np.cross(V(0, 1, 0), nrm)); t2 = np.cross(nrm, side)
    ol = [(math.sin(q) * r * h, r + math.cos(q) * r * h) for q in th5 for h in (.60 + .40 * abs(math.cos(2.5 * q)) ** .55,)]; petal(m, 'head', ol, [c + nrm * .016 - t2 * r, c + nrm * .010, c + nrm * .016 + t2 * r], side, .015, col, both=False, inset=.5, cup=3)
    m.lathe('head', c + nrm * .016, [(.42 * r, 0), (.34 * r, .009), (0, .013)], BRASS if col != MARI else PLUMD, seg=10, rot=(math.degrees(math.acos(np.clip(nrm[1], -1, 1))), math.degrees(math.atan2(nrm[0], nrm[2])), 0), smooth_angle=80)
for deg in (25, -25, 77, -77, 129, -129, 180): q = math.radians(deg); d2 = tl @ V(math.sin(q), 0, math.cos(q)); e = pc + d2 * [.116, .1, .108] + V(0, .012, 0); m.leaf('head', e, e + d2 * .046 + V(0, -.046, 0), .044, LEAF, thick=.008, n=6)
m.bone2('antL1', (.040, .806, .030), 'head').bone2('antL2', (.075, .880, .040), 'antL1')
for s, q in (('L', 1), ('R', -1)): ribbon(m, [f'ant{s}1', f'ant{s}2'], [(q * x, y, z) for x, y, z in ((.036, .795, .026), (.052, .865, .030), (.098, .915, .038), (.156, .902, .050), (.178, .846, .058))], [(q * -.5, .3, .8), (q * .3, .8, .6)], (.018, .030, .042), *((ROSE, PLUMD)[::q]), th=.008, n=11, fork=.55)
thrifty(m); m.eyes(b, (.060, .682, .130), (.46, .04, 1), .0345, iris='#6B3FA0', style='round', tall=1.2, iris_scale=.88, look=(-.02, -.02))
m.decal('mouth', b, (0, .649, .130), (0, -.1, 1), [(-.020, .006), (-.009, .001), (.009, .001), (.020, .006), (.013, -.008), (0, -.0145), (-.013, -.008)], '#7A2B4E', rings=1)
for s in (1, -1): m.decal('head', b, (s * .106, .644, .098), (.8 * s, 0, 1), [(math.cos(t) * .017, math.sin(t) * .010) for t in np.linspace(0, 6.283, 14, endpoint=False)], '#FFB3B8', rings=2, lift=.004)
m.save('creatures')
