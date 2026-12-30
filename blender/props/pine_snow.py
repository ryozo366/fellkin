import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
p = Prop('pine_snow'); conifer(p, H=8.4, R0=2.05, col='37766B', tiers=6, seed=8, snow='EEF5FF'); p.save()
