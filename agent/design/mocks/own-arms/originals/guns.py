# Reads the game's gun models and puts them where public/guns.js holds them in your own view: metres, the grip at 0,0,0, x right, y up, z back to you.
import io, json, os, struct
import numpy as np
from PIL import Image
A=os.path.dirname(os.path.abspath(__file__))+'/../../../../../assets/'
def load(f,mesh=0):
    b=open(f,'rb').read();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);c=b[28+n:]
    TY={5126:('<f4',1),5125:('<u4',1),5123:('<u2',65535),5122:('<i2',32767),5120:('i1',127),5121:('u1',255)};M={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d,q=TY[a['componentType']];d=np.dtype(d);m=M[a['type']];st=v.get('byteStride') or d.itemsize*m;o=v.get('byteOffset',0)+a.get('byteOffset',0)
        raw=np.frombuffer(c,np.uint8,count=st*(a['count']-1)+d.itemsize*m,offset=o);ix=np.arange(a['count'])[:,None]*st+np.arange(d.itemsize*m)
        x=raw[ix].copy().view(d).reshape(a['count'],m)
        return x.astype(float)/q if a.get('normalized') else x.astype(float) if a['type']!='SCALAR' else x.astype(int)
    p=j['meshes'][0]['primitives'][mesh];im=[]
    for i in j['images']: v=j['bufferViews'][i['bufferView']];o=v.get('byteOffset',0);im.append(Image.open(io.BytesIO(c[o:o+v['byteLength']])).convert('RGB'))
    mt=j['materials'][p.get('material',0)];base=j['textures'][mt['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
    return acc(p['attributes']['POSITION']),acc(p['attributes']['NORMAL']),acc(p['attributes']['TEXCOORD_0']),acc(p['indices']).reshape(-1,3),im[base]
G={'rocket':('gun-rocket-2',1.3,(.03,-.03)),'rail':('gun-rail-2',1.35,(.18,-.01)),'shotgun':('gun-shotgun-2',1.0,(.15,0)),'grenade':('gun-grenade-2',.75,(.28,.02)),'gravity':('gun-gravity-3',.95,(.31,-.04)),'rifle':('gun-rifle-2',1.05,(.17,-.03)),
 'sniper':('gun-sniper-2',1.7,(.27,-.045)),'plasma':('gun-plasma-2',1,(.2,-.035)),'cone':('gun-cone-2',.95,(.3,-.08)),'laser':('laser-manta-2',1.35,(.27,-.04)),'pulse':('pulse-trigger-2',1,(0,-.05)),'dash':('dash-fist-3',1,(0,0))}
def gun(id):
    f,long,g=G[id];P,N,T,I,im=load(A+f+'.glb')
    if id=='laser': P=P*[1,1.15,1.7];N=N/[1,1.15,1.7];N/=np.linalg.norm(N,axis=1,keepdims=True)
    L=long*.62
    return np.stack([-P[:,2]*L,(P[:,1]-g[1])*L,(P[:,0]-g[0])*L],1),np.stack([-N[:,2],N[:,1],N[:,0]],1),T,I,im
