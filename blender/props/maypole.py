import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Maypole, 6.6 m: spiral-bound pole, a hoop of flowers, twelve ribbons flying out (node 'ribbons', pivot at the hoop, spins about y).
p = Prop('maypole'); H = 6.3; COL = [CLARET, AMBER, TEAL, CREAM]
rod(p, CREAM, (0, -.1, 0), (0, H, 0), .085, 10, .060)
for k, m in enumerate((CLARET, TEAL)):
    A = np.linspace(0, TAU * 5.5, 56); r = np.interp(A, [0, A[-1]], [.090, .064]); y = .15 + (H - .35) * A / A[-1]; w_ = .10; X = np.c_[np.sin(A + k * math.pi) * r, y, np.cos(A + k * math.pi) * r]; P = np.stack([X - V(0, w_ / 2, 0), X + V(0, w_ / 2, 0)], 1).reshape(-1, 3); put(p, m, P, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(55)], np.repeat(np.c_[np.sin(A + k * math.pi), A * 0, np.cos(A + k * math.pi)], 2, 0))
lathe(p, 'plain_B9AE9C', (0, 0, 0), [(.46, 0), (.46, .10), (.46, .10), (.36, .13), (.33, .24), (.33, .24), (.12, .27)], 14)
orb(p, AMBER, (0, H + .16, 0), .16, 12, 8); lathe(p, BRASS, (0, H - .08, 0), [(.07, 0), (.11, .05), (.11, .08), (.06, .12)], 10)
with p.node('ribbons', (0, 5.75, 0)):
    ring(p, 'plain_5C9A44', (0, 5.75, 0), .46, .050, 16, 5)
    for i in range(3): a = TAU * i / 3; bar(p, WOOD_D, (math.sin(a) * .05, 5.75, math.cos(a) * .05), (math.sin(a) * .46, 5.75, math.cos(a) * .46), .022)
    for i in range(12):
        a = TAU * i / 12; d = V(math.sin(a), 0, math.cos(a)); s = V(math.cos(a), 0, -math.sin(a)); f = .25 * math.sin(i * 2.1)
        ribbon(p, COL[i % 4], [d * .46 + V(0, 5.72, 0), d * 1.15 + V(0, 4.75, 0), d * 2.05 + s * .12 + V(0, 3.05 + f * .4, 0), d * 2.9 - s * .10 + V(0, 1.55 + f, 0), d * 3.35 + s * (.25 + f) + V(0, .95 + f, 0)], [.07, .10, .12, .13, .11], 9, side=s, thick=.004, twist=35 * (-1) ** i)
        daisy(p, ['plain_F49AB8', CREAM, AMBER][i % 3], BRASS if i % 3 else CREAM, d * .47 + V(0, 5.80, 0), .12, 5, (math.cos(a) * 40, 0, -math.sin(a) * 40))
p.save(dist=.5)
