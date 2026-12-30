import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
p = Prop('rock_a'); rock(p, '#A89E93', (0, .28, 0), (1.12, .86, .92), seed=11, n=20, bevel=.11, moss='#8DB24E'); rock(p, '#9A9088', (.95, .12, .48), (.44, .36, .40), seed=4, n=13, bevel=.13); p.save(dist=.6)
