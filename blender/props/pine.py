import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
p = Prop('pine'); conifer(p, H=8.8, R0=2.15, col='2E7B5E', tiers=7, seed=3); p.save()
