import numpy as np, struct, json, trimesh, fast_simplification as fs
from scipy.spatial import cKDTree
def simp(v,f,n):
    if len(f)<=n: return v,f
    o,g=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=int(n),agg=4); return o.astype(float),g
def norms(v,f):
    n=np.zeros_like(v);c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for i in range(3): np.add.at(n,f[:,i],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
class Part:
    def __init__(s,v,f,col,bi=None,bw=None,n=None):
        s.v=np.asarray(v,float);s.f=np.asarray(f,int);k=len(s.v)
        s.c=np.broadcast_to(np.asarray(col,float),(k,4)).copy();s.bi=np.zeros((k,4),int) if bi is None else np.broadcast_to(bi,(k,4)).copy()
        s.bw=np.tile([1.,0,0,0],(k,1)) if bw is None else bw;s.n=norms(s.v,s.f) if n is None else n
    def lod(s,n):
        if len(s.f)<=n:return s
        v,f=simp(s.v,s.f,n);d,i=cKDTree(s.v).query(v,k=3);w=1/(d+1e-5);w/=w.sum(1,keepdims=True)
        c=(s.c[i]*w[...,None]).sum(1);nn=(s.n[i]*w[...,None]).sum(1);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9)
        return Part(v,f,c,s.bi[i[:,0]],s.bw[i[:,0]],nn)
def join(ps):
    o=0;fs_=[]
    for p in ps: fs_.append(p.f+o);o+=len(p.v)
    q=Part.__new__(Part);q.v=np.vstack([p.v for p in ps]);q.f=np.vstack(fs_);q.n=np.vstack([p.n for p in ps]);q.c=np.vstack([p.c for p in ps]);q.bi=np.vstack([p.bi for p in ps]);q.bw=np.vstack([p.bw for p in ps]);return q
class Pack:
    def __init__(s): s.b=bytearray();s.h={}
    def arr(s,a):
        while len(s.b)%4: s.b.append(0)
        o=len(s.b);s.b+=a.tobytes();return [o,a.size,{'int16':'i2','int8':'i1','uint8':'u1','uint16':'u2','uint32':'u4','float32':'f4'}[a.dtype.name]]
    def mesh(s,p):
        k=np.abs(p.v).max();w=np.round(p.bw*255);w[:,0]+=255-w.sum(1);w=np.clip(w,0,255);n=np.c_[p.n,np.zeros(len(p.n))]
        P=np.c_[p.v/k,np.zeros(len(p.v))]
        return dict(k=float(k),p=s.arr(np.round(P*32767).astype(np.int16)),n=s.arr(np.round(n*127).astype(np.int8)),c=s.arr(np.round(np.clip(p.c,0,1)*255).astype(np.uint8)),b=s.arr(p.bi.astype(np.uint8)),w=s.arr(w.astype(np.uint8)),i=s.arr(p.f.reshape(-1).astype(np.uint16 if len(p.v)<65536 else np.uint32)))
    def anim(s,M): # frames,bones,3,4
        return dict(f=M.shape[0],b=M.shape[1],m=s.arr(M.astype(np.float32)))
    def save(s,path):
        h=json.dumps(s.h).encode();h+=b' '*(-len(h)%4);open(path,'wb').write(struct.pack('<I',len(h))+h+bytes(s.b));print(path,len(s.b)//1024,'Ko')
def rot(ax,a):
    ax=np.asarray(ax,float);ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def align(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);l=np.linalg.norm(c);return np.eye(3) if l<1e-9 else rot(c,np.arctan2(l,a@b))
_g=np.random.default_rng(3).random((32,32,32))
def noise(p):
    i=np.floor(p).astype(int);t=p-i;t=t*t*(3-2*t);r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+_g[(i[:,0]+a)%32,(i[:,1]+b)%32,(i[:,2]+c)%32]*(t[:,0] if a else 1-t[:,0])*(t[:,1] if b else 1-t[:,1])*(t[:,2] if c else 1-t[:,2])
    return r
