# refait lettres.cjs : les lettres du logo en contours pleins, pour que leur epaisseur suive la taille partout (pip install shapely)
from shapely.geometry import LineString,Point
from shapely.ops import unary_union
from math import cos,sin,pi
arc=lambda cx,cy,r,a,b,n=48:[(cx+r*cos(a+(b-a)*i/n),cy+r*sin(a+(b-a)*i/n)) for i in range(n+1)]
L=[[(10,94),(10,52)]+arc(30,52,20,pi,2*pi)[1:]+[(50,94)],[(50,94),(50,52)]+arc(70,52,20,pi,2*pi)[1:]+[(90,94)],[(220,4),(220,94)],[(262,36),(226,70)],[(238,62),(264,94)],[(308,12),(308,74)]+arc(328,74,20,pi,pi/2)[1:]+[(330,94)],[(294,38),(330,38)]]
f=[LineString(l).buffer(10,quad_segs=48,cap_style='square',join_style='round') for l in L]+[Point(x,66).buffer(44,quad_segs=64).difference(Point(x,66).buffer(24,quad_segs=64)) for x in(151,392)]
g=unary_union(f).simplify(.004);d=''
for p in g.geoms:
  for r in[p.exterior,*p.interiors]:d+='M'+'L'.join(f'{x+150:.2f} {y+6:.2f}' for x,y in list(r.coords)[:-1])+'Z'
open(__file__.replace('.py','.cjs'),'w').write("// fait par lettres.py\nmodule.exports='"+d+"';\n")
