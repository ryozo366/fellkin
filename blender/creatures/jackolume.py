"""Jackolume: a wisp of marsh-light in a folded-leaf hood, carrying one glowing drop on a reed."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wagfinch import *
MINT, MINTD, PALE, LEAF, LEAFL, REED, INK = '#8FE6C0', '#4FBF9A', '#F1FFF2', '#2F8F5B', '#86D36C', '#A89A4A', '#1F4A45'
GOLD = ('#D26A0C', '#E08C1C', '#F3C552')   # the glow material nearly doubles these
m = Model('jackolume', .6, gait='float', tailWag=1.4, gilded={MINT: '#F2B8D8', MINTD: '#C77BB5', PALE: '#FFF4F0', LEAF: '#7A3F8F', LEAFL: '#E99AC8', REED: '#8C6A54', GOLD[0]: '#1C7FC0', GOLD[1]: '#2E9ED0', GOLD[2]: '#6CC8DE', INK: '#4A2358'})
m.bone('hips', (0, .240, -.005)).bone('chest', (0, .275, .0), 'hips').bone('head', (0, .335, .005), 'chest').bone('mouth', (0, .328, .115), 'head').bone('dyn_tip', (0, .530, -.040), 'head').bone('dyn_tip2', (.004, .582, -.062), 'dyn_tip')
WP = [(0, .240, .0), (-.008, .188, -.004), (-.012, .138, -.010), (.004, .090, -.014), (.044, .058, -.016), (.084, .072, -.018), (.084, .106, -.018), (.060, .108, -.018)]; C = catmull(WP, 19)
for i, k in enumerate((0, 6, 11), 1): m.bone(f'tail{i}', C[k], 'hips' if i == 1 else f'tail{i - 1}')
# the lantern arm sways on its own ('antL1'), so cheering or fainting never flings the reed about
m.bone('antL1', (.070, .272, .020), 'chest').bone('armR1', (-.070, .272, .020), 'chest').bone('armR2', (-.112, .248, .052), 'armR1')
b = fine(m, 'body', MINT, k=.04, tris=1640, ao=.24, edge=.020)   # the marsh-light itself: one drop of mist
b.ball('head', (0, .382, .008), (.122, .104, .110)).ball('chest', (0, .285, .0), (.078, .066, .070)).tube(['tail1', 'tail2', 'tail3'], WP, [.080, .066, .049, .036, .026, .019, .012, .003], n=22, k=.02)
for q, n1, n2 in ((1, 'antL1', 'antL1'), (-1, 'armR1', 'armR2')): b.limb(n1, (q * .060, .274, .018), (q * .112, .250, .052), .024, .021, k=.02).limb(n2, (q * .112, .250, .052), (q * .144, .262, .088), .021, .027, k=.02)
b.paint(MINTD, field(lambda x, y, z: y - .128 - .012 * np.cos(np.arctan2(x, z) * 4)))
b.paint(PALE, field(lambda x, y, z: np.maximum(.312 - y, .01 - z)))
h = fine(m, 'hood', LEAF, k=.03, tris=1320, ao=.12, bone='head', edge=.020)   # a folded leaf worn as a hood
h.ball('head', (0, .394, -.014), (.150, .136, .136)).ball('head', (0, .465, -.030), (.095, .080, .092), k=.05)
h.tube(['head', 'dyn_tip', 'dyn_tip2'], [(0, .515, -.034), (.002, .566, -.044), (.010, .602, -.078), (.030, .600, -.118)], [.026, .0125, .0110, .0150], n=9, k=.030)   # the stalk
gape = lambda x, y, z: smin(np.hypot((np.abs(x) - .046) / .068, (y - .392) / .084) - 1, np.hypot(x / .108, (y - .338) / .078) - 1, .25)
h.cut(inter(field(lambda x, y, z: gape(x, y, z) * .1), field(lambda x, y, z: .000 - z)), .010).cut(ball((0, .380, .006), (.129, .113, .118)), .004).cut(field(lambda x, y, z: y - .258 - .30 * np.abs(x) - .25 * np.maximum(0, z) - .016 * np.abs(np.cos(np.arctan2(x, -z) * 2.5))), .012)
h.paint(LEAFL, field(lambda x, y, z: np.maximum(gape(x, y, z) * .1 - .012, -.012 - z)))
HF = lambda P: smin(ball((0, .394, -.014), (.150, .136, .136))(P), ball((0, .465, -.030), (.095, .080, .092))(P), .05)
def on_hood(p):
    q = np.array([p], float)
    for _ in range(12): d = HF(q); g = np.array([[(HF(q + e) - HF(q - e))[0] for e in np.eye(3) * 1e-4]]); q = q - d[:, None] * norm(g)
    return q[0]
v = m.shell('veins', LEAFL, k=.003, tris=520, ao=0, bone='head', res=.0042)   # raised leaf veins
def vein(pts, r0, r1):
    Q = [on_hood(p) for p in catmull(pts, 11)]; r = np.linspace(r0, r1, 11)
    for i in range(10): v.limb('head', Q[i], Q[i + 1], r[i], r[i + 1])
vein([(0, .500, -.125), (0, .400, -.160), (0, .300, -.140)], .0062, .0030)
for q in (1, -1): vein([(0, .520, -.02), (q * .100, .470, .010), (q * .145, .390, .035)], .0050, .0022); vein([(0, .470, -.125), (q * .100, .420, -.110), (q * .145, .340, -.050)], .0050, .0022)
petal(m, 'head', closed([(0, -.010), (.012, .008), (.027, .040), (.040, .074), (.036, .104), (.014, .134), (0, .150), (-.014, .134), (-.036, .104), (-.040, .074), (-.027, .040), (-.012, .008)], 24), [(0, .552, .022), (0, .530, .086), (0, .482, .134), (0, .426, .158)], (1, 0, 0), .012, LEAF, LEAF, back=LEAFL, cup=-4.5, both=False); petal(m, 'head', blade(.011, .150, 14, .4, .8), [(0, .559, .022), (0, .537, .090), (0, .487, .141), (0, .428, .166)], (1, 0, 0), .006, LEAFL, both=False)   # the leaf's tip folds down over the brow
lapel = closed([(0, -.012), (.032, .010), (.050, .050), (.043, .092), (.016, .128), (.002, .148), (-.014, .124), (-.043, .092), (-.050, .050), (-.030, .010)], 20)
for ang in (30, 86, 146):   # leaf cape round the shoulders
    r = math.radians(ang); d = V(math.sin(r), 0, math.cos(r)); petal(m, 'chest', lapel, [V(0, .318, .0) + d * .050, V(0, .298, .0) + d * .098, V(0, .250, .0) + d * .120, V(0, .195, .0) + d * .124], np.cross(V(0, 1, 0), d), .009, LEAFL, LEAF, inset=.84, cup=-2.5)
R = [(.142, .140, .112), (.152, .262, .100), (.192, .400, .086), (.248, .496, .080), (.312, .505, .084), (.346, .446, .088)]   # the reed
rd = m.shell('reed', REED, k=.004, tris=340, ao=0, bone='antL1'); rd.tube('antL1', R, [.0095, .0095, .0085, .0065, .005, .0035], n=18, k=.002)
petal(m, 'antL1', blade(.034, .16, 14, .4, .5), [(.170, .330, .092), (.215, .352, .078), (.262, .350, .062), (.306, .328, .050)], (0, .5, .8), .006, LEAFL, both=False)
m.bone('dyn_drop', R[-1], 'antL1'); D = (.346, .360, .088)
prof = catmull([(.0, -.036), (.017, -.033), (.030, -.021), (.0355, -.004), (.031, .013), (.020, .032), (.010, .050), (.004, .066), (0, .080)], 13); K = 14   # glowing drop, graded from ember tip to honey
P = np.array([V(max(r, 0) * math.sin(t), y, max(r, 0) * math.cos(t)) * 1.18 + V(*D) for r, y in prof for t in np.linspace(0, 2 * math.pi, K, endpoint=False)]); F = np.array([f for i in range(12) for j in range(K) for f in ((i * K + j, i * K + (j + 1) % K, i * K + K + (j + 1) % K), (i * K + j, i * K + K + (j + 1) % K, i * K + K + j))])
mix = lambda y: GOLD[2] if y < -.026 else GOLD[1] if y < .012 else GOLD[0]
m.emit('glow', P, norm(P - V(*D)), F, [mix(y) for r, y in prof for _ in range(K)], np.ones(len(P)), ['dyn_drop'], np.ones((len(P), 1)))
for q in (0, 120, 240): a = math.radians(q); m.leaf('dyn_drop', (.346, .454, .088), (.346 + math.sin(a) * .036, .420, .088 + math.cos(a) * .036), .025, LEAF, thick=.005, n=5)
thrifty(m); m.eyes(b, (.047, .380, .110), (.40, .02, 1), .0325, iris='#E8A21C', style='round', tall=1.26, iris_scale=.88, look=(-.02, -.02), line=INK, pupil='#24302E')
m.decal('mouth', b, (0, .336, .112), (0, -.1, 1), [(-.017, .005), (-.008, .001), (.008, .001), (.017, .005), (.011, -.008), (0, -.014), (-.011, -.008)], INK, rings=1)
for s in (1, -1): m.decal('head', b, (s * .082, .344, .090), (.75 * s, 0, 1), [(math.cos(t) * .014, math.sin(t) * .009) for t in np.linspace(0, 6.283, 14, endpoint=False)], '#FFD98A', rings=2, lift=.0015)
m.save('creatures')
