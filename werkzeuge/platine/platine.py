# Erzeugt assets/bilder/platine.svg (Hintergrundmuster). Aufruf: python3 werkzeuge/platine/platine.py
import math, random, urllib.parse
random.seed(5); W=1600; H=1200; S=W; off=[(dx,dy) for dx in (-W,0,W) for dy in (-H,0,H)]
D=[(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1),(0,-1),(1,-1)]
lines=[]; vias=[]; pads=[]; chips=[]
def unit(d): x,y=D[d]; l=math.hypot(x,y); return x/l,y/l
def bundle(x,y,d,n):
    # Leiterbahn-Bündel: n parallele Bahnen, 2-3 Abschnitte mit 45°-Knick
    segs=[(d, random.choice([90,140,200]))]
    for _ in range(random.choice([1,2])):
        d=(d+random.choice([1,-1]))%8; segs.append((d, random.choice([50,80,120])))
        d=(d+random.choice([1,-1,0,0]))%8; segs.append((d, random.choice([80,140,190])))
    ux,uy=unit(segs[0][0]); px,py=-uy,ux; sp=9
    for i in range(n):
        o=(i-(n-1)/2)*sp; cx,cy=x+px*o,y+py*o; pts=[(cx,cy)]
        for k,(dd,L) in enumerate(segs):
            ux,uy=unit(dd); L2=L+(o*0.41 if k else 0)  # ungefähr parallel nach Knick
            cx+=ux*L2; cy+=uy*L2; pts.append((cx,cy))
        lines.append(pts); vias.append(pts[0] if i%2 else pts[-1]); vias.append(pts[-1])
def rand_x(): return random.choice([random.uniform(-60,330), random.uniform(1270,1660)])
for _ in range(12):
    x=rand_x(); d=random.choice([2,6,2,6,1,3,5,7]) if True else 0
    bundle(x,random.uniform(0,H),d,random.choice([1,2,3,4]))
for _ in range(3):  # wenige einzelne Bahnen quer durch die Mitte
    x=random.choice([300,1300]); bundle(x,random.uniform(0,H),0 if x<800 else 4,1)
# zwei Chips (IC-Gehäuse mit Pins) und ein paar SMD-Bauteile
for (x,y,w,h,n) in [(120,760,70,46,6),(1380,260,56,56,5),(1430,900,46,70,4)]:
    chips.append((x,y,w,h))
    for i in range(n):
        t=(i+.5)/n
        pads += [(x+t*w-2,y-9,4,7),(x+t*w-2,y+h+2,4,7)]
        lines.append([(x+t*w,y-9),(x+t*w,y-30-15*(i%2))]); vias.append((x+t*w,y-30-15*(i%2)))
for _ in range(9):
    x,y=rand_x(),random.uniform(0,H)
    if random.random()<.5: pads += [(x,y,6,8),(x+14,y,6,8)]
    else: pads += [(x,y,8,6),(x,y+14,8,6)]
def P(pts,ox,oy): return "M"+" L".join(f"{a+ox:.0f} {b+oy:.0f}" for a,b in pts)
g=[]
for ox,oy in off:
    g.append("<path d='"+" ".join(P(l,ox,oy) for l in lines)+"'/>")
s1="".join(g)
s2="".join(f"<circle cx='{a+ox:.0f}' cy='{b+oy:.0f}' r='3.2'/>" for ox,oy in off for a,b in vias)
s3="".join(f"<rect x='{x+ox:.0f}' y='{y+oy:.0f}' width='{w}' height='{h}' rx='3'/>" for ox,oy in off for x,y,w,h in chips)
s4="".join(f"<rect x='{x+ox:.0f}' y='{y+oy:.0f}' width='{w}' height='{h}'/>" for ox,oy in off for x,y,w,h in pads)
svg=(f"<svg xmlns='http://www.w3.org/2000/svg' width='{W}' height='{H}'>"
 f"<g fill='none' stroke='#1b1d21' stroke-opacity='.08' stroke-width='1.3' stroke-linejoin='round'>{s1}</g>"
 f"<g fill='none' stroke='#1b1d21' stroke-opacity='.13' stroke-width='1.2'>{s2}{s3}</g>"
 f"<g fill='#1b1d21' fill-opacity='.09'>{s4}</g></svg>")
import os
ziel=os.path.join(os.path.dirname(__file__),'..','..','assets','bilder','platine.svg')
open(ziel,'w').write(svg); print(len(svg)//1024,'KB ->',ziel)
