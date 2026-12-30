"""Ptarmigale: a ptarmigan as round as a snowball, in feather snow-boots, with scarlet scalloped eyebrows."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wagfinch import *
SNOW, ICE, ICED, RED, COAL = '#FDFEFF', '#BCE3F5', '#7FBFE0', '#EE3B3B', '#2E3448'
m = Model('ptarmigale', .6, gait='bird', bounce=1.4, stride=.8, tailWag=1.3, gilded={SNOW: '#FFE9B8', ICE: '#F6BE62', ICED: '#DB8A3C', RED: '#2FA6A0', COAL: '#5A2F2A'})
# the head turns about the middle of the ball, so a snowball stays a snowball in every pose
m.bone('hips', (0, .330, -.01)).bone('chest', (0, .300, .01), 'hips').bone('neck', (0, .320, .01), 'chest').bone('head', (0, .330, .01), 'neck').bone('jaw', (0, .350, .195), 'head').bone('crest', (0, .505, .015), 'head').bone('tail1', (0, .345, -.185), 'hips')
m.bone2('wingL1', (.192, .345, .015), 'chest').bone2('wingL2', (.226, .285, -.025), 'wingL1').bone2('legL1', (.085, .165, .0), 'hips').bone2('legL2', (.090, .110, .0), 'legL1').bone2('legL3', (.092, .065, .005), 'legL2')
b = fine(m, 'body', SNOW, k=.08, tris=2300, ao=.24)
b.ball('chest', (0, .296, -.004), (.214, .196, .208)).ball('head', (0, .358, .014), (.196, .164, .190))
for q, l, z in ((0, .092, .030), (.5, .070, .004), (-.5, .070, .004)): b.tube('crest', [(q * .05, .500, z), (q * .10, .508 + l * .60, z - .008), (q * .20, .508 + l, z - .050)], [.030, .022, .004], n=7, k=.020)   # three soft plumes
b.paint(ICE, field(lambda x, y, z: y - .212 - .016 * np.cos(np.arctan2(x, z) * 7) + .10 * z))
tl = blade(.100, .215, 16, .66, .45)
for a in (-50, -25, 0, 25, 50): r = math.radians(a); d = norm(V(math.sin(r), 1.0 * math.cos(r), -.42)); o = V(math.sin(r) * .03, .345, -.186); petal(m, 'tail1', tl, [o, o + d * .10, o + d * .205 + V(0, .0, -.030)], np.cross(d, V(0, .55, .85)), .016, COAL, SNOW, inset=.72, both=False)
wl = closed([(0, -.012), (.034, .002), (.058, .042), (.060, .090), (.047, .126), (.028, .118), (.014, .150), (-.004, .156), (-.017, .132), (-.036, .130), (-.047, .102), (-.053, .058), (-.038, .012)], 32)
petal(m, ['wingL1', 'wingL2'], wl, [(.184, .372, .030), (.224, .335, .005), (.250, .282, -.030), (.264, .228, -.066)], (-.12, .78, -.60), .024, ICED, ICE, inset=.74, cup=2.0)
f = fine(m, 'boots', ICE, k=.026, tris=900, ao=.14, bone='legL3')   # feather snow-boots
f.limb2('legL2', (.090, .125, .0), (.092, .075, .0), .046, .052).ball2('legL3', (.094, .054, .016), (.068, .054, .076))
for a in (-34, 0, 34): r = math.radians(a); f.limb2('legL3', (.094 + math.sin(r) * .040, .042, .030 + math.cos(r) * .035), (.094 + math.sin(r) * .084, .034, .020 + math.cos(r) * .098), .037, .030)
f.cut(plane((0, .003, 0), (0, 1, 0)), .012)
u = m.shell('cuffs', SNOW, k=.016, tris=900, ao=.18, bone='legL2')   # fluffy cuffs
u.limb2('legL1', (.086, .165, .0), (.090, .125, .0), .044, .054).ball2('legL2', (.090, .118, .0), (.064, .030, .064))
for i in range(9): a = 2 * math.pi * i / 9; d = V(math.sin(a), 0, math.cos(a)); u.limb2('legL2', V(.090, .118, 0) + d * .046, V(.090, .084, 0) + d * .080, .024, .009)
for s in (1, -1):
    for a in (-34, 0, 34): r = math.radians(a); d = V(math.sin(r) * s, 0, math.cos(r)); o = V((.094 + math.sin(r) * .084) * s, .022, .020 + math.cos(r) * .098); m.spike('legL3' if s > 0 else 'legR3', o + d * .020, o + d * .046 + V(0, -.010, 0), .0110, COAL, seg=6)
EC, EN = V(.074, .392, .178), norm(V(.44, .10, 1)); EU = norm(np.cross(V(0, 1, 0), EN)); EV = np.cross(EN, EU)
def on(u, v, lift=0):   # a point u outwards, v up from the left eye, laid on the body
    p = EC + EU * u + EV * v
    for _ in range(14): q = p[None]; p = p - b.f(q)[0] * b.grad(q)[0]
    return p + b.grad(p[None])[0] * lift
for q in (1, -1): p = on(.066, .012); stroke(m, 'head', b, (p[0] * q, p[1], p[2]), (p[0] * q, .02, p[2]), [(-.034 * q, -.012), (-.004 * q, -.003), (.026 * q, .016)], .019, COAL, ends=.1)   # a flick of black winter eye-line
for a, y in ((-13, .284), (13, .284), (0, .244), (-26, .244), (26, .244)):   # feather scallops on the breast
    r = math.radians(a); stroke(m, 'chest', b, (math.sin(r) * .2, y, math.cos(r) * .2), (math.sin(r), -.1, math.cos(r)), [(-.023, .012), (-.013, -.002), (0, -.007), (.013, -.002), (.023, .012)], .0085, ICED, ends=.2)
cb = m.shell('combs', RED, k=.010, tris=640, ao=0, bone='head', res=.0052)   # scarlet eyebrow combs: three scallops each, hugging the brow
for u, v, r in ((-.026, .066, .0190), (.007, .078, .0240), (.041, .066, .0195)):
    p = on(u, v, .003); g = b.grad(p[None])[0]; rx, ry = -math.degrees(math.asin(g[1])), math.degrees(math.atan2(g[0], g[2]))
    for q in (1, -1): f_ = ball((p[0] * q, p[1], p[2]), (r, r * 1.12, .0135), (rx, ry * q, 0)); cb.add(f_, 'head')
bk = m.shell('beak', COAL, k=.012, tris=200, ao=0, bone='head'); bk.limb('head', (0, .370, .190), (0, .362, .232), .028, .017).limb('head', (0, .362, .232), (0, .344, .248), .016, .004); bk.cut(inter(plane((0, .352, 0), (0, 1, 0)), plane((0, 0, .230), (0, 0, 1))), .003)
jw = m.shell('jaw', COAL, k=.008, tris=120, ao=0, bone='jaw'); jw.limb('jaw', (0, .350, .185), (0, .349, .224), .020, .009)
fluff = ((0, .70), (.45, 1), (.80, .80), (1, .30))   # rounded winter feathers, the last ones barred with coal
m.coat(b, [((0, .33, 0), (0, .62, -1), 62, 6, .105, .092), ((0, .32, 0), (0, .16, -1), 70, 7, .100, .092)], lambda P: np.c_[P[:, 0] * 2, np.full(len(P), -1.0), np.full(len(P), -.2)], SNOW, tip=['#FFFFFF', '#FFFFFF', '#B9D6EA'], root='#A9CFE6', far=.3, seed=5, axis=(0, 1, 0), lift=.16, sink=.10, prof=fluff)
thrifty(m); m.eyes(b, tuple(EC), tuple(EN), .0385, iris='#3F7FB8', style='round', tall=1.18, iris_scale=.88, look=(-.02, -.02))
m.save('creatures')
