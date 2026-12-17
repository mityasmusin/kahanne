"""The next two districts, scoped 17 December 2026 (not yet built): rectangles on Asmolovka's street grid that join Asmolovka,
Victory Square and Independence Avenue into one detailed area.
  between: the blocks between Kuibysheva and Victory Square, Kamunistychnaya to Kisialiova, with the Defence Ministry
           (44 building parts: 16 blocks of flats, gymnasium No. 50, the TV company, the Defence Ministry)
  opera:   the opera on Trinity Hill, its park, the blocks between it and Asmolovka, and down past the Svislach to the avenue
           (58 parts: the opera, the Academy of Music, 11 blocks of flats, the US embassy, the Waldorf Astoria)
"""
import json, math
A=(-216,573); S=(0.875,-0.484); T=(0.487,0.873)        # Asmolovka's own street grid: S runs south-east along Kamunistychnaya, T north-east along Kuibysheva
P=lambda s,t:[round(A[0]+s*S[0]+t*T[0],1), round(A[1]+s*S[1]+t*T[1],1)]
def rect(s0,s1,t0,t1): return [P(s0,t0),P(s1,t0),P(s1,t1),P(s0,t1)]
AREAS={'between': [rect(0,335,-270,245)],
       'opera':   [rect(-600,0,-420,0), rect(-330,335,-720,-270)]}
