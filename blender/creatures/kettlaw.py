"""Kettlaw: hermit crab living in a dented copper camping kettle. The lid rattles, the spout steams, and one claw is far too big."""
from fellkit import *
SHELL, SHELLD, CREAM, COP, COPL, COPD, SOOT, IRON, WOOD, STEAM, DARK = '#3C8FB0', '#2A6688', '#FBE9CB', '#D37A3C', '#F2AE6B', '#A4522A', '#584452', '#4C4A5E', '#8A5A3A', '#F4F8FF', '#1D2238'
m = Model('kettlaw', .5, gait='crawl', bounce=1.0, stride=.8, radius=.26, gilded={SHELL: '#C8483C', SHELLD: '#8E2C34', COP: '#8E9BB4', COPL: '#D3DDEC', COPD: '#66718C', SOOT: '#4A4460', WOOD: '#C98A3C', CREAM: '#FFF0D6'})
m.bone('hips', (0, .385, -.01)).bone('chest', (0, .14, -.02), 'hips').bone('head', (0, .115, .10), 'chest').bone('jaw', (0, .085, .19), 'head').bone('crest', (0, .335, -.135), 'chest')
m.bone2('stalkL', (.046, .150, .150), 'head').bone('dyn_handle', (0, .315, -.055), 'chest')
for i, (z, z2) in enumerate(((.075, .115), (.0, -.005), (-.075, -.125)), 1): m.bone2(f'footL{i}', (.095, .085, z), 'hips')
CL = V(.040, -.006, .036); cl = lambda *p: tuple(V(*p) + CL)   # the big claw is carried close, up in front like a boxer's guard
m.bone('clawR1', (-.085, .095, .135), 'head').bone('clawR2', cl(-.200, .186, .205), 'clawR1').bone('clawL1', (.085, .085, .140), 'head').bone('clawL2', (.142, .098, .218), 'clawL1')
b = m.shell('crab', SHELL, k=.022, tris=2430, ao=.28, bone='head')
b.ball('head', (0, .108, .105), (.108, .058, .088)).ball('hips', (0, .095, -.02), (.12, .045, .12)).ball('jaw', (0, .083, .172), (.058, .032, .032), k=.02)
b.limb2('stalkL', (.046, .145, .150), (.058, .215, .178), .016, .018, k=.012).ball2('stalkL', (.060, .242, .184), (.047, .048, .045), k=.010)
for i, (z, z2) in enumerate(((.075, .120), (.0, .0), (-.075, -.125)), 1): b.limb2(f'footL{i}', (.090, .085, z), (.172, .112, z + (z2 - z) * .6), .024, .022, k=.014).limb2(f'footL{i}', (.172, .112, z + (z2 - z) * .6), (.222, .010, z2), .021, .005, k=.010)
# small left claw, heroic right claw
b.limb('clawL1', (.082, .088, .135), (.128, .082, .180), .020, .018, k=.012).ball('clawL1', (.140, .092, .212), (.030, .026, .036), k=.012).tube('clawL1', [(.146, .082, .232), (.150, .078, .262), (.140, .090, .284)], [.016, .013, .003], n=5, k=.008)
b.limb('clawR1', (-.070, .092, .118), (-.132, .062, .178), .034, .034, k=.020).ball('clawR1', (-.140, .062, .190), .041, k=.006).limb('clawR1', (-.146, .070, .200), (-.172, .100, .222), .032, .040, k=.006)   # upper arm, elbow, wrist
b.ball('clawR1', cl(-.232, .136, .196), (.080, .082, .062), rot=(0, 0, 16), k=.010).tube('clawR1', [cl(-.268, .170, .200), cl(-.316, .234, .206), cl(-.310, .296, .208), cl(-.262, .340, .208)], [.050, .046, .031, .004], n=9, k=.02)
for q in ((-.284, .222, .210), (-.276, .256, .212)): b.ball('clawR1', cl(*q), (.015, .014, .014), k=.006)
c2 = m.shell('pinch', SHELL, k=.012, tris=480, ao=.2, bone='clawR2'); c2.tube('clawR2', [cl(-.196, .176, .204), cl(-.170, .240, .214), cl(-.182, .302, .216), cl(-.232, .336, .214)], [.040, .043, .029, .004], n=9)
for q in ((-.202, .236, .216), (-.210, .268, .216)): c2.ball('clawR2', cl(*q), (.014, .013, .013), k=.006)
c2.tube('clawL2', [(.142, .104, .214), (.142, .122, .242), (.139, .112, .276)], [.017, .015, .003], n=6)
for s_ in (b, c2): s_.paint(CREAM, field(lambda x, y, z: np.where(x < 0, .272 + .006 * np.sin(x * 120) - y + 9 * (x > -.12), .254 - z)))
b.paint(CREAM, field(lambda x, y, z: np.maximum(np.maximum(y - .088, np.abs(x) - .062), .09 - z)))
b.paint2(SHELLD, field(lambda x, y, z: np.maximum(np.maximum(.150 - x, y - .070), z - .15))).paint(SHELLD, ball((-.140, .062, .190), .0425), lambda P: np.abs(np.linalg.norm(P - V(-.176, .104, .225), axis=1) - .040) - .0045)
m.decal('jaw', b, (0, .090, .205), (0, 0, 1), [(-.028, .008), (-.013, -.001), (0, .001), (.013, -.001), (.028, .008), (.014, -.013), (0, -.017), (-.014, -.013)], DARK, rings=1)
m.height, H_ = 1.0, m.height; m.eyes(b, (.062, .243, .229), (.06, .0, 1), .0285, iris='#E08A2C', style='round', tall=1.1, line=DARK, look=(-.03, -.02), parent='head', iris_scale=.76); m.height = H_   # eye layers sit at a lift that suits the size of this head
for s in 'LR':
    for k_ in ('eye', 'lid'): m.bones[k_ + s] = (m.bones[k_ + s][0], 'stalk' + s)
# kettle: spun copper with a real dent, leaning back
K = rotm(-14, 0, 0); kc = V(0, .108, -.035); at = lambda x, y, z: K @ V(x, y, z) + kc
inner = lambda P: (P - kc) @ K                                                            # world -> kettle space
PY, PR = [-.01, .0, .012, .030, .055, .095, .135, .168, .190, .21], [.120, .146, .163, .1725, .1765, .1725, .156, .130, .102, .07]; cs = np.polynomial.Polynomial.fit(PY[1:], PR[1:], 6)
def pot(P): q = inner(P); y = np.clip(q[:, 1], 0, .195); return smax(smax((np.hypot(q[:, 0], q[:, 2]) - cs(y)) * .82, q[:, 1] - .192, .008), -q[:, 1], .022)
pot.lo, pot.hi = kc - .20, kc + V(.20, .24, .20)
kt = m.shell('kettle', COP, k=.01, tris=1300, res=.0062, ao=.22, bone='chest'); kt.add(pot)
out = lambda a, y, r=0: at((float(cs(y)) + r) * math.sin(math.radians(a)), y, (float(cs(y)) + r) * math.cos(math.radians(a)))   # a point on the copper at compass angle a, height y
face_ = lambda a: K @ V(math.sin(math.radians(a)), .10, math.cos(math.radians(a)))
def knock(a, y, r, deep, sx=1.25, tw=0):
    """One dent: a lopsided stone pressed into the copper."""
    return ball(out(a, y, r - deep), (r * sx, r * .92, r), rot=(0, a, tw))
DENTS = [(36, .100, .062, .017, 1.3, 18), (47, .122, .040, .010, 1.1, 0), (-112, .085, .070, .020, 1.2, -12), (158, .100, .064, .018, 1.3, 14), (-20, .150, .040, .009, 1.2, 0)]
for q_ in DENTS: kt.cut(knock(*q_), .007)
kt.paint(COPD, lambda P: inner(P)[:, 1] - .034).paint(SOOT, lambda P: inner(P)[:, 1] - .014)
def bar(a, y, w, h, col, lean=.25): t_ = np.linspace(0, 2 * math.pi, 14, endpoint=False); u = np.sign(np.cos(t_)) * np.abs(np.cos(t_)) ** .5 * w; v = np.sign(np.sin(t_)) * np.abs(np.sin(t_)) ** .5 * h; m.decal('chest', kt, out(a, y), face_(a), np.c_[u + v * lean, v], col, rings=2, lift=.0022, mat='skin')
bar(8, .122, .0085, .034, COPL); bar(17, .126, .0035, .028, COPL); bar(-70, .125, .0085, .032, COPL)              # window-light on polished copper
for a_, y_, R_ in ((36, .100, .050), (158, .100, .050), (-112, .085, .054)):                                        # bright lower lip of each big dent
    q = np.radians(np.linspace(205, 335, 9)); m.decal('chest', kt, out(a_, y_), face_(a_), np.r_[np.c_[np.cos(q) * R_ * 1.24, np.sin(q) * R_ * .98], np.c_[np.cos(q[::-1]) * R_ * 1.12, np.sin(q[::-1]) * R_ * .82]], COPL, rings=1, lift=.0022, mat='skin')
R0 = (-14, 0, 0)
m.lathe('chest', at(0, .186, 0), [(.098, .0), (.106, .004), (.107, .013), (.100, .019), (.082, .019)], COPL, seg=26, rot=R0); m.lathe('crest', at(0, .200, 0), [(.092, .0), (.094, .008), (.078, .024), (.045, .038), (.012, .044)], [COPL, COP, COP, COP], seg=24, rot=R0); m.lathe('crest', at(0, .243, 0), [(.010, .0), (.010, .008), (.020, .014), (.021, .026), (.012, .034), (.0, .036)], WOOD, seg=12, rot=R0)
sp = m.shell('spout', COP, k=.012, tris=430, ao=.15, bone='chest'); P = [at(.135, .070, .045), at(.205, .088, .068), at(.240, .150, .080), at(.275, .205, .092)]; sp.tube('chest', P, [.044, .034, .022, .019], n=9); d = norm(P[3] - V(*catmull(P, 9)[-2])); sp.limb('chest', P[3] - d * .004, P[3] + d * .010, .024, .026, k=.004); sp.cut(limb(P[3], P[3] + d * .05, .016, .019), .003); sp.cut(plane(P[3] + d * .016, -d), .002)
sp.paint(COPL, lambda Q: .150 * 0 + ((P[3] - d * .012) - Q) @ d); sp.paint(SOOT, limb(P[3] + d * .003, P[3] + d * .05, .018, .021))
# wire bail with a wooden grip
def rod(bone, pts, r, color, n=14, seg=6):
    C = catmull(pts, n); T = norm(np.gradient(C, axis=0)); S = norm(np.cross(T, V(.05, .1, 1))); B = np.cross(T, S); r = np.broadcast_to(r, n) if np.ndim(r) == 0 else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r); A = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    m.part(bone, [C[i] + (S[i] * math.cos(a) + B[i] * math.sin(a)) * r[i] for i in range(n) for a in A], [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)] + [tuple(range(seg)), tuple(range((n - 1) * seg, n * seg))], color, smooth_angle=60)
H = [at(.128, .165, 0), at(.150, .230, 0), at(.128, .315, 0), at(.062, .368, 0), at(0, .380, 0)]; rod('dyn_handle', H + [V(-p[0], p[1], p[2]) for p in H[-2::-1]], .0065, IRON, n=22); rod('dyn_handle', [at(.052, .371, 0), at(0, .380, 0), at(-.052, .371, 0)], [.012, .017, .017, .012], WOOD, n=6, seg=8)
for s in (1, -1): m.lathe('chest', at(.126 * s, .165, 0), [(.020, -.008), (.020, .010), (.010, .016), (0, .016)], COPL, seg=10, rot=(0, 0, -62 * s))
# steam
tip = P[3] + d * .02; q = [tip + V(.004, .024, .002), tip + V(.024, .072, .004), tip + V(.004, .132, .0)]; m.bone('dyn_s1', tip, 'chest').bone('dyn_s2', q[1] - V(0, .02, 0), 'dyn_s1').bone('dyn_s3', q[2] - V(0, .02, 0), 'dyn_s2')
st = m.shell('steam', STEAM, k=.012, tris=520, ao=0, mat='eye', bone='dyn_s1'); st.ball('dyn_s1', q[0], .0155).ball('dyn_s1', q[0] + V(.012, .012, 0), .0125); st.ball('dyn_s2', q[1], .0235).ball('dyn_s2', q[1] + V(-.021, -.002, .004), .0165).ball('dyn_s2', q[1] + V(.017, .009, -.004), .0155); st.ball('dyn_s3', q[2], .0300).ball('dyn_s3', q[2] + V(.028, -.003, 0), .0205).ball('dyn_s3', q[2] + V(-.025, .001, .006), .0190).ball('dyn_s3', q[2] + V(.008, .021, 0), .0190)
m.save('creatures')
