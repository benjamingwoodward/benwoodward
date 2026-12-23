"""The old bridge between the west bank and the town.

    python art/places/bridge.py         writes build/bridge.npz
"""
from river import *

if __name__ == '__main__':
    k = Kit('bridge'); bridge(k); k.save()
