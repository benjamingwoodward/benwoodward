"""Chapter I: Vancouver, Santiago and Draper, the three cities around the ring."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from cities.base import start
from cities import vancouver, santiago, draper
K = start('vancouver', 11); vancouver.build(K); santiago.build(K); draper.build(K); K.save()
