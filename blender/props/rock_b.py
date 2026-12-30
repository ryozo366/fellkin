import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
p = Prop('rock_b'); rock(p, '#A89E93', (.05, .55, 0), (.78, 1.15, .70), seed=40, n=22, bevel=.12, rot=(0, 20, 9), moss='#8DB24E'); rock(p, '#9A9088', (-.70, .18, .34), (.46, .46, .40), seed=9, n=13, bevel=.13); rock(p, '#B0A598', (.55, .08, .52), (.30, .24, .26), seed=6, n=11, bevel=.14); p.save(dist=.6)
