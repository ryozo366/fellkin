import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Bulrush clump, 1.9 m, for the shallows.
p = Prop('reeds'); rng = np.random.default_rng(5)
for i in range(11): a = TAU * i * .382; r = .10 + .42 * (i / 11) ** .6; x, z = math.sin(a) * r, math.cos(a) * r; tuft(p, '7FAF4A', (x, -.12, z), 1.15 + .45 * rng.random(), 1, i * 3)
for i in range(6):
    a = TAU * i * .382 + .7; r = .10 + .30 * (i / 6); b = V(math.sin(a) * r, -.1, math.cos(a) * r); h = 1.45 + .42 * rng.random(); t = b * V(1.7, 0, 1.7) + V(0, h, 0); sweep(p, 'plain_6E9A45', [b, (b + t) / 2 + V(-.03, 0, .02), t], [.014, .011], 4, 4, cap=(False, False)); u = norm(t - b)
    sweep(p, 'plain_7A4A30', [t - u * .02, t + u * .01, t + u * .22, t + u * .25], [.012, .038, .040, .014], 5, 7, curve=False); rod(p, 'plain_C9A96A', t + u * .24, t + u * .36, .007, 4, .002)
p.save(ground=False, dist=.3)
