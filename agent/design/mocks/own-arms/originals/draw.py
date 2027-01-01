# Draws models with their picture in numba, without Chrome: draw(), with a camera from look(). Used by see.py.
import numpy as np, numba as nb
from PIL import Image
@nb.njit(cache=True)
def tri(U,V,D,I,uv,n,tex,cid,W,H,Z,out,persp):
    th,tw=tex.shape[1],tex.shape[2]
    for k in range(len(I)):
        a,b,c=I[k]
        if persp and (D[a]>-0.02 or D[b]>-0.02 or D[c]>-0.02): continue
        x0=max(int(min(U[a],U[b],U[c])),0);x1=min(int(max(U[a],U[b],U[c]))+1,W);y0=max(int(min(V[a],V[b],V[c])),0);y1=min(int(max(V[a],V[b],V[c]))+1,H)
        d=(V[b]-V[c])*(U[a]-U[c])+(U[c]-U[b])*(V[a]-V[c])
        if abs(d)<1e-12: continue
        for y in range(y0,y1):
            for x in range(x0,x1):
                X=x+.5;Y=y+.5
                p=((V[b]-V[c])*(X-U[c])+(U[c]-U[b])*(Y-V[c]))/d;q=((V[c]-V[a])*(X-U[c])+(U[a]-U[c])*(Y-V[c]))/d;r=1-p-q
                if p<0 or q<0 or r<0: continue
                if persp:
                    p/=-D[a];q/=-D[b];r/=-D[c];s=p+q+r;z=-1/s;p/=s;q/=s;r/=s
                else: z=p*D[a]+q*D[b]+r*D[c]
                if z<=Z[y,x]: continue
                Z[y,x]=z
                u=p*uv[a,0]+q*uv[b,0]+r*uv[c,0];v=p*uv[a,1]+q*uv[b,1]+r*uv[c,1]
                i=int((u%1)*tw);j=int((v%1)*th)
                nx=p*n[a,0]+q*n[b,0]+r*n[c,0];ny=p*n[a,1]+q*n[b,1]+r*n[c,1];nz=p*n[a,2]+q*n[b,2]+r*n[c,2]
                l=(nx*nx+ny*ny+nz*nz)**.5+1e-9
                L=.45+.35*max(0,ny/l)+.35*max(0,(-.4*nx+.5*ny+.75*nz)/l)
                for e in range(3): out[y,x,e]=min(255,tex[cid[k],j,i,e]*L)
def draw(ms,R,t,W,H,f=None,span=None,bg=(120,124,132)):
    """ms: list of (P,N,T,I,img,gain,tint); R rows = right,up,back; camera at t. f: focal px for perspective, or span for flat"""
    Z=np.full((H,W),-1e9);out=np.zeros((H,W,3));out[:]=bg
    for P,N,T,I,im,g,tint in ms:
        q=(P-t)@np.asarray(R).T; n=N@np.asarray(R).T
        if f: w=np.minimum(q[:,2],-1e-3);U=W/2+f*q[:,0]/-w;V=H/2-f*q[:,1]/-w
        else: U=W/2+q[:,0]/span*W;V=H/2-q[:,1]/span*W
        tex=(np.asarray(im.convert('RGB').resize((1024,1024))).astype(float)*g*np.asarray(tint))[None]
        tri(U.astype(float),V.astype(float),q[:,2].astype(float),I,T.astype(float),n.astype(float),tex,np.zeros(len(I),int),W,H,Z,out,bool(f))
    return Image.fromarray(out.clip(0,255).astype('uint8'))
def look(eye,at,up=(0,1,0)):
    eye,at,up=map(lambda v:np.asarray(v,float),(eye,at,up));b=eye-at;b/=np.linalg.norm(b);r=np.cross(up,b);r/=np.linalg.norm(r);return np.stack([r,np.cross(b,r),b]),eye
