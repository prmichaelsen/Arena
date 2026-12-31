# Draws the plan of the Sunder level (design sketch). x east, z south, metres. Run: python3 plan.py
ground = [(-160,-40,-110,90), (-40,80,-140,125), (80,175,-60,110), (-110,-40,90,130)]  # x0,x1,z0,z1
area = [  # name, colour, x0,x1,z0,z1, label
 ('dam','#e0582f',-160,-148,-100,70,'DAM wall 22 / ledge 14'),
 ('gatehouse','#ff8a1f',-160,-138,-112,-94,'N1 Gatehouse 22'),
 ('shelf1','#9fb4e8',-120,-50,-110,-88,'SHELF terraces 3/6/9'),
 ('shelf2','#9fb4e8',-105,-65,-88,-74,''),
 ('spire','#9b6bff',18,46,-112,-84,'N2 SPIRE 8/16/26'),
 ('ridge1','#00a8bb',-90,-62,-50,-30,'RIDGE 3-7'),
 ('ridge2','#00a8bb',-66,-38,-34,-14,''),('ridge3','#00a8bb',-24,2,-2,18,''),('ridge4','#00a8bb',-2,30,14,36,''),
 ('raft','#00e5ff',-20,0,-44,-26,'RAFT 12'),
 ('yard','#7cff4f',-105,-15,30,105,'YARD crates'),
 ('crane','#4fbf2f',-72,-60,62,74,'N4 Crane 18'),
 ('zig','#ffc23f',82,146,30,88,'ZIGGURAT steps to 12'),
 ('shrine','#d09000',116,128,50,62,'N3 17'),
 ('arch','#ff2bd6',128,138,-52,8,'AQUEDUCT 12 (broken)'),
 ('tower','#c01090',150,170,-30,-12,'N5 Stump 14'),
]
roads = [  # high walkways: name, [(x,z,height), ...], all legs along x or z
 ('dam-shelf', [(-150,-80,14),(-120,-80,11),(-100,-80,9)]),
 ('shelf-spire', [(-65,-98,9),(-20,-98,13),(18,-98,16)]),
 ('spire-arch', [(46,-98,16),(96,-98,14),(96,-46,12),(128,-46,12)]),
 ('arch-zig', [(133,8,12),(133,18,12),(104,18,12),(104,30,12)]),
 ('zig-crane', [(82,66,12),(40,66,11),(40,92,11),(-30,92,10),(-30,68,10),(-60,68,10)]),
 ('crane-dam', [(-72,68,10),(-112,68,12),(-112,40,14),(-148,40,14)]),
 ('spire-raft', [(30,-84,16),(30,-35,12),(0,-35,12)]),
 ('raft-crane', [(-10,-26,12),(-10,8,12),(-48,8,11),(-48,50,10),(-66,50,10),(-66,62,10)]),
 ('stump-arch', [(150,-21,14),(138,-21,12)]),
]
S=3; X0,Z0=-170,-150; W,H=355*S,290*S
p=lambda x,z:((x-X0)*S,(z-Z0)*S)
o=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" font-family="sans-serif" font-size="12"><rect width="100%" height="100%" fill="#061019"/>']
def rect(x0,x1,z0,z1,fill,op=1): a=p(x0,z0); o.append(f'<rect x="{a[0]}" y="{a[1]}" width="{(x1-x0)*S}" height="{(z1-z0)*S}" fill="{fill}" opacity="{op}"/>')
for g in ground: rect(*g,'#2f4468')
for n,c,x0,x1,z0,z1,l in area: rect(x0,x1,z0,z1,c,.75)
for n,pts in roads:
  o.append('<polyline fill="none" stroke="#fff" stroke-width="%d" opacity=".8" points="%s"/>'%(5*S,' '.join('%d,%d'%p(x,z) for x,z,_ in pts)))
  for x,z,h in pts: a=p(x,z); o.append(f'<text x="{a[0]-7}" y="{a[1]+4}" fill="#000">{h}</text>')
for n,c,x0,x1,z0,z1,l in area:
  a=p(x0,z0); o.append(f'<text x="{a[0]+2}" y="{a[1]-4}" fill="{c}" font-weight="bold">{l}</text>')
o.append(f'<text x="10" y="{H-12}" fill="#fff">SUNDER plan. North is up. White: high walkways, numbers are heights in metres. East, south-east: open edge.</text></svg>')
open('plan.svg','w').write('\n'.join(o))
u=set((x,z) for x0,x1,z0,z1 in ground for x in range(x0,x1) for z in range(z0,z1))
print('ground m2',len(u),'vs Orbit x3 =',274*274)
