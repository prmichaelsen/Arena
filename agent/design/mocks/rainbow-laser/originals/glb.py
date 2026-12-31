import io, json, struct, numpy as np
from PIL import Image
D={5126:'<f4',5125:'<u4',5123:'<u2'};M={'SCALAR':1,'VEC2':2,'VEC3':3}
class Glb:
    def __init__(s,path):
        s.b=open(path,'rb').read(); n=struct.unpack_from('<I',s.b,12)[0]; s.j=json.loads(s.b[20:20+n]); s.c=s.b[28+n:]
        p=s.j['meshes'][0]['primitives'][0]; a=p['attributes']
        s.P,s.N,s.T=(s.data(a[k]).astype(float) for k in ('POSITION','NORMAL','TEXCOORD_0')); s.I=s.data(p['indices']).reshape(-1,3).astype(int)
        s.im=[Image.open(io.BytesIO(s.blob(i['bufferView']))).convert('RGB') for i in s.j['images']]
    def blob(s,v): v=s.j['bufferViews'][v]; o=v.get('byteOffset',0); return s.c[o:o+v['byteLength']]
    def data(s,i): k=s.j['accessors'][i]; return np.frombuffer(s.blob(k['bufferView']),D[k['componentType']]).reshape(k['count'],M[k['type']])
def raster(P,I,W,H,box,A,axis=2,sign=1):
    """draw per-corner values A (n,k) seen along axis; box=(u0,u1,v0,v1); returns values, triangle id"""
    u,v={2:(0,1),1:(0,2)}[axis]; Z=np.full((H,W),-1e9); out=np.zeros((H,W,A.shape[1])); tid=np.full((H,W),-1)
    U=(P[:,u]-box[0])/(box[1]-box[0])*W; V=(box[3]-P[:,v])/(box[3]-box[2])*H; D=sign*P[:,axis]
    for k,t in enumerate(I):
        x,y=U[t],V[t]; x0,x1=max(int(np.floor(x.min())),0),min(int(np.ceil(x.max()))+1,W); y0,y1=max(int(np.floor(y.min())),0),min(int(np.ceil(y.max()))+1,H)
        if x1<=x0 or y1<=y0: continue
        d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(d)<1e-12: continue
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
        a=((y[1]-y[2])*(X-x[2])+(x[2]-x[1])*(Y-y[2]))/d; b=((y[2]-y[0])*(X-x[2])+(x[0]-x[2])*(Y-y[2]))/d; c=1-a-b
        z=a*D[t[0]]+b*D[t[1]]+c*D[t[2]]; m=(a>=-1e-6)&(b>=-1e-6)&(c>=-1e-6)&(z>Z[y0:y1,x0:x1])
        Z[y0:y1,x0:x1][m]=z[m]; tid[y0:y1,x0:x1][m]=k
        out[y0:y1,x0:x1][m]=(a[...,None]*A[t[0]]+b[...,None]*A[t[1]]+c[...,None]*A[t[2]])[m]
    return out,tid,Z
def sample(im,uv):
    a=np.asarray(im).astype(float); h,w=a.shape[:2]; x=np.clip(uv[...,0]*w-.5,0,w-1.001); y=np.clip(uv[...,1]*h-.5,0,h-1.001); i,j=x.astype(int),y.astype(int); f,g=(x-i)[...,None],(y-j)[...,None]
    return a[j,i]*(1-f)*(1-g)+a[j,i+1]*f*(1-g)+a[j+1,i]*(1-f)*g+a[j+1,i+1]*f*g
