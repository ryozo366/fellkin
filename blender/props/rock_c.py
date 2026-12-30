import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
p = Prop('rock_c')
for m, c, r, s in (('#A89E93', (-.18, .12, 0), (.52, .36, .44), 33), ('#B5AB9E', (.44, .07, .20), (.33, .24, .30), 5), ('#9A9088', (.12, .05, -.44), (.26, .20, .23), 14), ('#A89E93', (-.64, .03, .36), (.17, .14, .16), 19)): rock(p, m, c, r, seed=s, n=14, bevel=.14, moss='#8DB24E' if s == 33 else None)
p.save(dist=.3)
