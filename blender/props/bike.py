import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Sports tourer for a 1.5 m rider, faces +z: claret frame with marigold panels, cream guards, tan saddle at 0.82 m, wicker basket, brass bell, working lamp.
p = Prop('bike'); F, A_, G_, TAN, CH, RUB = CLARET, AMBER, CREAM, 'plain_B9713F', 'plain_C6CFD8', 'plain_33323F'; R = .325; RX, FX, BB, ST, HT, HB = V(0, R, -.46), V(0, R, .56), V(0, .285, -.04), V(0, .70, -.205), V(0, .775, .345), V(0, .630, .400)
def tube(a, b, r, m=F, s=7, rb=None): sweep(p, m, [a, b], [r, rb or r], 2, s, cap=(True, True), curve=False)
tube(BB, ST, .0165); tube(BB, HB + V(0, .005, 0), .0185); tube(ST - V(0, .02, 0), HT - V(0, .025, 0), .0155); tube(HB - V(0, .02, -.007), HT + V(0, .02, -.007), .0215, F, 8)
tube(BB + (HB - BB) * .28, BB + (HB - BB) * .72, .0197, A_, 7); tube(BB + (ST - BB) * .55, BB + (ST - BB) * .82, .0177, A_, 7); tube(HB + (HT - HB) * .30, HB + (HT - HB) * .70, .0227, G_, 8)
for s in (1, -1):
    x = V(s * .052, 0, 0); tube(BB + x * .5, RX + x, .0095, F, 5, .008); tube(ST - V(0, .02, 0) + x * .3, RX + x, .0085, F, 5, .0075); sweep(p, F, [HB + V(s * .030, -.03, .010), HB + V(s * .046, -.115, .052), FX + V(s * .050, .085, -.040), FX + x], [.0135, .012, .010, .008], 6, 5)
    [orb(p, CH, q + x * 1.12, (.007, .014, .014), 6, 3) for q in (RX, FX)]
slab(p, F, HB + V(0, -.035, .010), (.036, .012, .018), .005)
tube(ST, ST + V(0, .085, -.034), .0115, CH); 
sweep(p, TAN, [(0, .800, .030), (0, .806, -.05), (0, .808, -.16), (0, .806, -.255), (0, .794, -.290)], [.012, .026, .048, .076, .030], 8, 8, squash=.24, up=(0, 1, 0)); [tube(V(s * .035, .782, -.265), V(s * .012, .780, -.03), .0045, CH, 4) for s in (1, -1)]
tube(HT, HT + V(0, .055, -.018), .0115, CH); tube(HT + V(0, .055, -.018), V(0, .845, .392), .0115, CH)
for s in (1, -1): sweep(p, CH, [(0, .845, .392), (s * .11, .848, .392), (s * .185, .846, .400)], [.0105], 4, 6); sweep(p, TAN, [(s * .175, .846, .398), (s * .200, .844, .430), (s * .204, .815, .482), (s * .204, .762, .490), (s * .204, .722, .445), (s * .204, .715, .385)], [.0125], 9, 6); beam(p, CH, (s * .204, .835, .478), (s * .204, .745, .520), .010, .012, 0)
lathe(p, BRASS, (.085, .858, .392), [(.022, 0), (.022, .006), (.017, .018), (0, .023)], 9); orb(p, BRASS, (.085, .883, .392), .006, 5, 3)
def guard(c, a0, a1, r):
    A = np.radians(np.linspace(a0, a1, 11)); w = .030; P, N = [], []
    for a in A: d = V(0, math.sin(a), math.cos(a)); P += [c + d * (r - .008) + V(w, 0, 0), c + d * r + V(w * .5, 0, 0), c + d * r - V(w * .5, 0, 0), c + d * (r - .008) - V(w, 0, 0)]; N += [norm(d + V(.9, 0, 0)), d, d, norm(d - V(.9, 0, 0))]
    F_ = [(4 * i + j, 4 * i + j + 1, 4 * i + j + 5, 4 * i + j + 4)[::-1] for i in range(10) for j in range(3)]; q = np.array(P)[list(F_[1])]
    if np.cross(q[1] - q[0], q[2] - q[0]) @ N[1] < 0: F_ = [f[::-1] for f in F_]
    put(p, G_, P, F_, N); put(p, G_, np.array(P) - np.array(N) * .003, [f[::-1] for f in F_], -np.array(N))
guard(FX, 28, 178, R + .020); guard(RX, 20, 205, R + .020)
for s in (1, -1): tube(FX + V(s * .055, 0, 0), FX + V(s * .026, .02, -R - .008), .0035, CH, 3); tube(RX + V(s * .055, 0, 0), RX + V(s * .026, .02, -R - .008), .0035, CH, 3); tube(V(s * .055, .705, -.62), RX + V(s * .055, .01, 0), .006, CH, 4); tube(V(s * .055, .705, -.62), V(s * .040, .69, -.215), .006, CH, 4)
[slab(p, CH, (0, .708, z), (.062, .005, .010), 0) for z in (-.34, -.45, -.56)]; sweep(p, NAVY, [(-.105, .765, -.42), (-.09, .765, -.42), (.09, .765, -.42), (.105, .765, -.42)], [.035, .052, .052, .035], 4, 9, curve=False); [sweep(p, AMBER, [(x - .010, .765, -.42), (x + .010, .765, -.42)], [.0545], 2, 9, cap=(False, False), curve=False) for x in (-.05, .05)]
# basket: woven bands on a tapered box, in front of the bars
bz, W1, W0, y0, y1 = .600, .150, .118, .665, .865
q = lambda t, g=0: [(sx * (W0 + (W1 - W0) * t + g), y0 + (y1 - y0) * t, bz + sz * (.085 + .022 * t + g)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
W_ = ['plain_D9A866', 'plain_BE8748']
for i in range(5):
    a, b = q(i / 5 + .004, .003 * (i % 2)), q((i + 1) / 5 - .004, .003 * (i % 2)); p.mesh(W_[i % 2], a + b, [(j, 4 + j, 4 + (j + 1) % 4, (j + 1) % 4) for j in range(4)]); p.mesh('plain_9C6A38', a + b, [(j, 4 + j, 4 + (j + 1) % 4, (j + 1) % 4)[::-1] for j in range(4)])
p.mesh('plain_9C6A38', q(0), [(3, 2, 1, 0)]); p.mesh('plain_9C6A38', q(.05, -.002), [(3, 2, 1, 0)]); r = q(1.0, .004); [sweep(p, W_[0], [r[j], r[(j + 1) % 4]], [.0095], 2, 5, curve=False) for j in range(4)]
for s in (1, -1): slab(p, TAN, (s * .07, .80, bz + .108), (.010, .045, .004), 0, (12, 0, 0))
tube(V(0, .66, bz - .02), HB + V(0, .03, .015), .009, CH, 5); tube(V(0, .645, bz + .045), V(0, .60, .47), .009, CH, 5)
with p.at((0, .605, bz + .055), (90, 0, 0)): lathe(p, CH, (0, 0, 0), [(.012, -.045), (.036, -.01), (.040, .02), (.040, .02), (.034, .02)], 10); disc(p, 'glow_FFF0C0', (0, .021, 0), .035, seg=10)
lathe_c = RX + V(-.040, 0, 0)
with p.at(tuple(lathe_c), (0, 0, 90)): lathe(p, CH, (0, 0, 0), [(0, -.004), (.034, -.004), (.034, .004), (0, .004)], 10)
for dy0, dy1 in ((.054, .034), (-.054, -.034)): bar(p, IRON, (-.040, BB[1] + dy0, BB[2]), (-.040, RX[1] + dy1, RX[2]), .006, .010)
def wheel(name, c):
    with p.node(name, tuple(c)):
        ring(p, RUB, c, R - .019, .019, 24, 5, (0, 0, 90)); ring(p, 'plain_E9C9A0', c, R - .034, .0105, 24, 4, (0, 0, 90), 1.35)
        for i in range(12): a = TAU * i / 12; d = V(0, math.sin(a), math.cos(a)); o = V(.018 * (-1) ** i, 0, 0); rod(p, CH, c + o, c + d * (R - .040) + o * .2, .0026, 3)
        with p.at(tuple(c), (0, 0, 90)): lathe(p, CH, (0, 0, 0), [(0, -.040), (.012, -.040), (.012, -.026), (.021, -.022), (.021, .022), (.012, .026), (.012, .040), (0, .040)], 8)
        slab(p, AMBER, c + V(0, R - .115, 0), (.006, .024, .012), 0)
wheel('wheel_front', FX); wheel('wheel_back', RX)
with p.node('pedals', tuple(BB)):
    with p.at(tuple(BB + V(-.040, 0, 0)), (0, 0, 90)): lathe(p, CH, (0, 0, 0), [(.040, -.0035), (.060, -.0035), (.060, .0035), (.040, .0035), (.040, -.0035)], 16); [bar(p, CH, (0, 0, 0), (math.sin(a) * .045, 0, math.cos(a) * .045), .012, .005) for a in (0, TAU / 3, 2 * TAU / 3)]
    tube(BB - V(.056, 0, 0), BB + V(.056, 0, 0), .010, CH, 6)
    for s in (1, -1): e = BB + V(s * .062, 0, s * .150); beam(p, CH, BB + V(s * .058, 0, -s * .010), e, .012, .020, .003); slab(p, RUB, e + V(s * .048, 0, 0), (.040, .011, .032), .004)
p.save(ground=False, ao=.6, dist=.08)
