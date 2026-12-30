import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# 6 m swag of pennants between (-3, 3.2, 0) and (3, 3.2, 0), sagging 0.6 m. No poles: tie it to whatever stands there.
p = Prop('bunting'); Y = lambda x: 3.2 - .60 * (1 - (x / 3) ** 2); C = [CLARET, CREAM, AMBER, TEAL]
sweep(p, ROPE, [(x, Y(x), 0) for x in np.linspace(-3, 3, 13)], [.012], 13, 4, cap=(False, False), curve=False)
for i in range(15):
    x = -2.78 + 5.56 * i / 14; w_ = .145; sl = .40 * x / 3; h = .40; tw = .10 * math.sin(i * 1.9); P = np.array([(x - w_, Y(x - w_) + .01, 0), (x + w_, Y(x + w_) + .01, 0), (x + w_ * .52, Y(x + w_ * .5) - h * .5, tw * .5), (x + tw * .2, Y(x) - h, tw), (x - w_ * .52, Y(x - w_ * .5) - h * .5, tw * .5 + .02)]); n = norm(V(0, tw / h, 1)); F = [(4, 3, 2), (0, 4, 2, 1)]
    put(p, C[i % 4], P + n * .003, F, [n] * 5); put(p, C[i % 4], P - n * .003, [f[::-1] for f in F], [-n] * 5)
p.save(ground=False, ao=0)
