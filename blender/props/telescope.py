import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _room import *
# Field telescope, 1.75 m: teal tube with brass fittings on an oak tripod, tilted up towards +z, with a little chalk-white star chart tucked in the tray.
p = Build('telescope', 231); H_ = 1.18; T = OAK
for a in (0, 120, 240):
    t = math.radians(a + 60); f, k = V(math.sin(t) * .50, 0, math.cos(t) * .50), V(math.sin(t) * .055, H_, math.cos(t) * .055); s = norm(np.cross(f - k, V(0, 1, 0))); m = f + (k - f) * .40
    for q in (-1, 1): p.beam(T, tuple(m + s * q * .012 - (k - f) * .04), tuple(k + s * q * .034), .012, .020, up=tuple(s))
    p.beam(OAKL, tuple(f), tuple(f + (k - f) * .62), .015, .018, up=tuple(s)); p.cyl('brass', tuple(f - V(0, .0, 0)), tuple(f + (k - f) * .05), .010, .026, 8); p.beam('brass', tuple(m - s * .045), tuple(m + s * .045), .022, .022); p.beam('brass', tuple(f + (k - f) * .42), (0, H_ * .42, 0), .008, .008)
p.lathe(OAKL, (0, H_ * .42 - .01, 0), [(.12, 0), (.13, .01), (.13, .02), (.0, .02)], 12); p.lathe('brass', (0, H_ - .03, 0), [(.085, 0), (.095, .02), (.095, .05), (.05, .07), (.035, .14), (.045, .16)], 14)
el = math.radians(32); c = V(0, H_ + .23, 0); u = V(0, math.sin(el), math.cos(el)); q = lambda t: tuple(c + u * t)
for s in (-1, 1): p.beam('brass', (s * .085, H_ + .08, 0), (s * .085, H_ + .25, 0), .010, .030); p.cyl('brass', (s * .07, H_ + .23, 0), (s * .115, H_ + .23, 0), .028, seg=10); p.puff('brass', (s * .125, H_ + .23, 0), .03, jit=0)
p.beam('brass', (-.09, H_ + .09, 0), (.09, H_ + .09, 0), .03, .014, up=(0, 1, 0))
p.cyl('teal', q(-.42), q(.50), .062, .072, 16); p.cyl('brass', q(.48), q(.78), .084, .086, 16, cap=False); p.cyl('brass', q(.76), q(.80), .095, .095, 16, cap=False); p.cyl('dark', q(.60), q(.61), .083, .083, 16); p.cyl('glass', q(.735), q(.74), .083, .083, 16); p.cyl('brass', q(.44), q(.49), .080, .088, 16)
for t in (-.42, -.05, .10): p.cyl('brass', q(t), q(t + .035), .070 + .003 * (t > -.2), .070 + .003 * (t > -.2), 16)
p.cyl('brass', q(-.58), q(-.42), .040, .044, 14); p.cyl('brass', q(-.66), q(-.58), .032, .032, 12); p.cyl('ink', q(-.72), q(-.66), .046, .034, 12); s = norm(np.cross(u, V(1, 0, 0)))
o = -s if s[1] < 0 else s; fq = lambda t: tuple(c + o * .115 + u * t); p.cyl('brass', fq(-.36), fq(-.02), .020, .024, 10); p.cyl('brass', fq(-.04), fq(.02), .030, .030, 10); [p.cyl('brass', tuple(c + o * .05 + u * t), tuple(c + o * .11 + u * t), .008, seg=6) for t in (-.28, -.10)]
for k in (-1, 1): p.cyl('brass', tuple(V(k * .04, 0, 0) + c - u * .50), tuple(V(k * .075, 0, 0) + c - u * .50), .022, seg=9)
p.cyl('chalk', (-.09, H_ * .42 + .04, .05), (.08, H_ * .42 + .05, .07), .022, seg=9); p.beam('claret', (-.01, H_ * .42 + .045, .062), (.005, H_ * .42 + .045, .064), .024, .024)
p.save(dist=.5)
