import numpy as np
from skimage.measure import marching_cubes
from pack import *
rng=np.random.default_rng(5)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def ell(p,c,r,R=None):
    q=p-np.array(c)
    if R is not None:q=q@R
    r=np.array(r);k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/r**2,axis=-1);return k0*(k0-1)/np.maximum(k1,1e-9)
def cap(p,a,b,r0,r1):
    a=np.array(a,float);b=np.array(b,float);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(r0+(r1-r0)*t)
def mc(fn,lo,hi,h,tris,col,bone=0):
    ax=[np.arange(l,u+h,h) for l,u in zip(lo,hi)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32);d=fn(g)
    v,f,_,_=marching_cubes(d,0,spacing=(h,)*3);v=v+np.array(lo);f=f[:,::-1]
    e=1e-3;fnn=lambda q:fn(q[None,None])[0,0];n=np.stack([fnn(v+np.eye(3)[i]*e)-fnn(v-np.eye(3)[i]*e) for i in range(3)],1);n/=np.linalg.norm(n,axis=1,keepdims=True)
    c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    if (c*n[f[:,0]]).sum()<0:f=f[:,::-1]
    p=Part(v,f,col(v,n) if callable(col) else col,np.array([bone,0,0,0]),n=n);return p.lod(tris)
RED=np.array([.40,.215,.13]);DK=np.array([.115,.062,.045]);LG=np.array([.30,.125,.065])
A4=lambda c,a=0:np.r_[c,a]
H0=.30 # garde au sol
# --- Tête : plus large derrière, joues, clypéus, yeux composés
def head(p):
    p=p.copy();p[...,2]=np.abs(p[...,2])
    d=ell(p,(.50,.375,.0),(.185,.115,.145));d=smin(d,ell(p,(.415,.395,.085),(.10,.095,.08)),.07);d=smin(d,ell(p,(.615,.335,.03),(.075,.07,.07)),.05)
    d=smin(d,ell(p,(.655,.315,0),(.04,.035,.055)),.03);d=smin(d,ell(p,(.602,.407,.052),(.026,.016,.02)),.012) # condyle antennaire
    return d
def headc(v,n):
    c=np.tile(RED,(len(v),1))*(1+.25*(noise(v*18)-.5))[:,None];t=np.clip((v[:,1]-.41)/.07,0,1)*np.clip((.60-v[:,0])/.12,0,1);c=c*(1-.72*t[:,None])+DK*.72*t[:,None];return np.c_[c,np.zeros(len(c))]
P={'body':[],'head':[],'leg':[]};lo_=[]
P['head'].append(mc(head,(.28,.2,-.2),(.74,.54,.2),.0085,6500,headc,1))
for s in(-1,1):
    P['head'].append(mc(lambda p,s=s:ell(p,(.505,.418,s*.128),(.043,.036,.022)),(.44,.36,s*.128-.04),(.57,.47,s*.128+.04),.004,900,A4([.018,.014,.015],.9),1))
    # mandibules : lame courbe à dents
    def mand(p,s=s):
        d=cap(p,(.655,.30,s*.062),(.715,.285,s*.072),.026,.024);d=smin(d,cap(p,(.715,.285,s*.072),(.775,.272,s*.040),.024,.016),.012);d=smin(d,cap(p,(.775,.272,s*.040),(.792,.268,s*-.004),.016,.004),.008)
        for i in range(4): d=smin(d,cap(p,(.735+i*.013,.278,s*(.058-i*.012)),(.735+i*.012,.274,s*(.030-i*.011)),.008,.0025),.004)
        return d
    P['head'].append(mc(mand,(.60,.23,min(s*.12,-s*.03)),(.82,.35,max(s*.12,-s*.03)),.0042,1500,A4(LG*.8),1))
    # palpes
    for a in(.0,.012):P['head'].append(mc(lambda p,s=s,a=a:smin(cap(p,(.63,.275,s*.02),(.66,.235-a,s*(.028+a)),.006,.005),cap(p,(.66,.235-a,s*(.028+a)),(.70,.222-a,s*(.022+a)),.005,.003),.004),(.6,.19,-.07),(.73,.3,.07),.004,160,A4(LG),1))
# --- Thorax : pronotum bombé, étranglement, propodéum
def thor(p):
    q=p.copy();q[...,2]=np.abs(q[...,2])
    d=ell(q,(.225,.385,0),(.125,.092,.098));d=smin(d,ell(q,(.10,.375,0),(.10,.078,.075)),.045);d=smin(d,ell(q,(-.055,.36,0),(.115,.08,.072)),.035)
    d=smin(d,cap(q,(.27,.375,0),(.35,.375,0),.045,.032),.03)
    d=smin(d,ell(q,(.22,.31,.045),(.06,.055,.045)),.03);d=smin(d,ell(q,(.06,.30,.05),(.055,.05,.045)),.03);d=smin(d,ell(q,(-.09,.30,.05),(.06,.05,.045)),.03)
    # sutures
    for x,w in((.125,.006),(-.0,.005)): d=d+.007*np.exp(-((q[...,0]-x+.35*(q[...,1]-.38))/w)**2)
    return d
def thorc(v,n):
    c=np.tile(RED,(len(v),1))*(1+.3*(noise(v*16)-.5))[:,None];t=np.clip((v[:,1]-.435)/.03,0,1)*np.clip((v[:,0]-.13)/.06,0,1);c=c*(1-.55*t[:,None])+DK*.55*t[:,None]
    for x in(.125,0.): c*=(1-.5*np.exp(-((v[:,0]-x+.35*(v[:,1]-.38))/.009)**2))[:,None]
    return np.c_[c,np.zeros(len(c))]
P['body'].append(mc(thor,(-.22,.2,-.15),(.38,.52,.15),.0085,6000,thorc,0))
# --- Pétiole : écaille dressée
def pet(p):
    d=cap(p,(-.15,.335,0),(-.31,.335,0),.028,.030);d=smin(d,ell(p,(-.225,.375,0),(.026,.082,.062)),.025);return d
P['body'].append(mc(pet,(-.33,.27,-.09),(-.12,.48,.09),.006,1500,lambda v,n:np.c_[np.tile(RED*.9,(len(v),1)),np.zeros(len(v))],2))
# --- Gastre : segments qui se recouvrent
GX=[(-.30,.0),(-.42,1),(-.545,1),(-.655,1),(-.745,1),(-.81,1)]
def gprof(x):
    u=np.clip((-.285-x)/.60,0,1);r=.182*np.sqrt(np.clip(1-((u-.40)/np.where(u<.40,.41,.60))**2,0,1))
    s=0
    for a,_ in GX[1:]: s=s-.0085*np.clip(1-np.abs(x-a+.018)/.018,0,1)*(x<a)-0*x
    return r+s
def gast(p):
    x=p[...,0];r=np.hypot((p[...,1]-(.365-.10*np.clip((-.5-x)/.4,0,1)**1.3))/.94,p[...,2]);return (r-gprof(x))*.8
def gastc(v,n):
    c=np.tile(DK*.75,(len(v),1))*(1+.35*(noise(v*14)-.5))[:,None];x=v[:,0]
    for a,_ in GX[1:]: c+=np.outer(np.exp(-((x-a-.007)/.006)**2),[.17,.10,.055])
    f=np.clip((x+.40)/.09,0,1)[:,None]*np.clip((.36-v[:,1])/.1+.4,0,1)[:,None];c=c*(1-f)+RED*.75*f;return np.c_[np.clip(c,0,1),np.full(len(c),.35)]
P['body'].append(mc(gast,(-.96,.08,-.21),(-.27,.58,.21),.0095,8000,gastc,3))
# --- Segments de membres, construits le long de +x
def limb(L,prof,bone,col,n=10,m=14,bend=0,flat=1):
    x=np.linspace(0,1,m);r=np.array([prof(t) for t in x]);a=np.arange(n)/n*2*np.pi;v=[];
    for i in range(m):
        for q in a:v.append([x[i]*L,bend*np.sin(np.pi*x[i])+r[i]*np.cos(q),r[i]*np.sin(q)*flat])
    v+= [[-r[0]*.6,0,0],[L+r[-1]*.6,0,0]];f=[]
    for i in range(m-1):
        for j in range(n):p,q=i*n+j,i*n+(j+1)%n;f+=[[p,p+n,q],[q,p+n,q+n]]
    e=len(v)-2
    for j in range(n):f+=[[e,j,(j+1)%n],[e+1,(m-1)*n+(j+1)%n,(m-1)*n+j]]
    v=np.array(v);f=np.array(f);nn=norms(v,f)
    if (nn[n*(m//2)]@[0,1,0])<0:f=f[:,::-1];nn=-nn
    t=v[:,:1]/L;c=np.array(col)*(1+.25*(noise(v*40)-.5))[:,None];e_=np.exp(-(t/.07)**2)+np.exp(-((1-t)/.07)**2);c=c*(1-.35*e_)+LG*1.25*.35*e_
    return Part(v,f,np.c_[c,np.zeros(len(c))],np.array([bone,0,0,0]),n=nn)
def spikes(L,rad,bone,n,ln,col,lean=.5):
    v=[];f=[];
    for i in range(n):
        t=rng.random();a=rng.random()*2*np.pi;d=np.array([0,np.cos(a),np.sin(a)]);b=np.array([t*L,0,0])+d*rad(t)*.8;tip=b+(d*(1-lean*.4)+np.array([lean,0,0]))*ln*(.6+.8*rng.random());s=np.cross(d,[1,0,0])*.0022
        k=len(v);v+=[b-s,b+s,b+np.array([.0035,0,0]),tip];f+=[[k,k+1,k+3],[k+1,k+2,k+3],[k+2,k,k+3]]
    v=np.array(v);return Part(v,np.array(f),A4(col),np.array([bone,0,0,0]))
LEG=[ # attache, longueurs fémur/tibia/tarse, pose du pied (x,z)
 dict(h=(.235,.285,.085),l=(.33,.29,.27),f=(.56,.50)),dict(h=(.065,.275,.09),l=(.37,.33,.30),f=(.03,.68)),dict(h=(-.095,.275,.085),l=(.44,.43,.36),f=(-.64,.58))]
nb=4;legs=[];ant=[]
for s in(-1,1):
    for k,l in enumerate(LEG):
        a,b,c=l['l'];h=np.array(l['h'])*[1,1,s]
        # hanche : cône fixé au corps
        q=limb(np.linalg.norm([.0,.055,.05]),lambda t:.037-.013*t,0,RED*.8);R_=align(np.array([1.,0,0]),np.array([.0,-.055,.05*s]));q.v=q.v@R_.T+h+np.array([0,.045,-.035*s]);q.n=q.n@R_.T;P['body'].append(q)
        P['leg']+= [limb(a,lambda t:.0175+.0135*np.sin(np.pi*min(1,t*1.15+.05))**1.2-.003*t,nb,DK*.6+LG*.55),limb(b,lambda t:.0125+.006*np.sin(np.pi*(.2+.7*t)),nb+1,LG*.85)]
        # tarse : cinq articles et deux griffes
        cuts=[0,.48,.65,.78,.88,1.]
        def tp(t):
            i=max(j for j in range(5) if cuts[j]<=t+1e-9);u=(t-cuts[i])/(cuts[i+1]-cuts[i]);return (.0088-.0022*t)*(.72+.42*u)
        P['leg'].append(limb(c,tp,nb+2,LG*.9,8,26))
        for z in(-1,1):
            g=limb(.034,lambda t:.0036*(1-.8*t),nb+2,LG*.7,5,5,.006);Rr=rot([0,1,0],z*.5);g.v=g.v@Rr.T+[c-.003,0,0];g.n=g.n@Rr.T;P['leg'].append(g)
        P['leg']+=[spikes(a,lambda t:.024,nb,46,.016,LG*1.5),spikes(b,lambda t:.016,nb+1,64,.02,LG*1.6),spikes(c,lambda t:.007,nb+2,44,.014,LG*1.6),limb(.045,lambda t:.004*(1-.7*t),nb+1,LG,5,4)]
        g=P['leg'][-1];Rr=rot([0,0,1],-.6);g.v=g.v@Rr.T+[b-.01,-.008,0];g.n=g.n@Rr.T
        legs.append((s,k,nb,l));nb+=3
    # antenne : scape long puis funicule en perles
    P['head']+=[limb(.30,lambda t:.0085+.0045*t,nb,LG*.95),spikes(.30,lambda t:.010,nb,34,.012,LG*1.6)]
    f=limb(.36,lambda t:(.0085+.0055*t)*(.74+.30*abs(np.sin(np.pi*(t*11)))) if t<.97 else .006,nb+1,LG*.8,9,67);P['head']+=[f,spikes(.36,lambda t:.012,nb+1,90,.009,LG*1.5)]
    ant.append((s,nb));nb+=2
# --- Soies sur le corps
def setae(p,n,ln,col):
    f=p.f[rng.choice(len(p.f),n)];b=p.v[f].mean(1);d=p.n[f[:,0]];bk=np.array([-.75,0,0]);v=[];g=[]
    for i in range(n):
        dd=d[i]*.75+bk+rng.normal(0,.12,3);dd/=np.linalg.norm(dd);t=np.cross(d[i],dd);t/=max(np.linalg.norm(t),1e-6);l=ln*(.5+rng.random());k=len(v);v+=[b[i]-t*.0016,b[i]+t*.0016,b[i]+dd*l*.6+d[i]*.004,b[i]+dd*l];g+=[[k,k+1,k+2],[k+1,k,k+2],[k,k+2,k+3],[k+2,k+1,k+3]]
    return Part(np.array(v),np.array(g),A4(col,.0),p.bi[0])
hh=P['head'][0];th,pt,ga=[q for q in P['body'] if len(q.f)>1200][:3]
P['body']+=[setae(ga,900,.034,[.30,.225,.165]),setae(th,480,.030,[.55,.36,.2]),setae(pt,60,.03,[.55,.36,.2])];P['head']+=[setae(hh,420,.026,[.55,.36,.2])]
# --- Marche en trépied, avec cinématique inverse
NF=32;ST=.40;du=.62;M=np.zeros((NF,nb,3,4))
def frame(a,b,up):
    x=b-a;x/=np.linalg.norm(x);z=np.cross(x,up);z/=np.linalg.norm(z);return np.stack([x,np.cross(z,x),z],1)
for fr in range(NF):
    t=fr/NF;w=2*np.pi*t;bob=np.array([.006*np.sin(2*w),.007*np.cos(2*w),.010*np.sin(w)]);Rb=rot([0,1,0],.035*np.sin(w))@rot([0,0,1],.018*np.sin(2*w+1));c0=np.array([.05,.35,0])
    body=lambda p:Rb@(np.asarray(p)-c0)+c0+bob
    def setm(i,R,piv): M[fr,i,:,:3]=R;M[fr,i,:,3]=body(piv)-R@np.asarray(piv)
    setm(0,Rb,c0);setm(1,Rb@rot([0,1,0],.10*np.sin(w+.7))@rot([0,0,1],-.10+.05*np.sin(2*w)),(.33,.375,0));setm(2,Rb@rot([0,1,0],-.03*np.sin(w)),(-.15,.34,0))
    Rg=Rb@rot([0,1,0],-.075*np.sin(w-.5))@rot([0,0,1],.05+.03*np.sin(2*w));setm(3,Rg,(-.30,.335,0))
    for s,k,b,l in legs:
        u=(t+(.5 if (k%2==0)==(s>0) else 0)+.02*k)%1;a,bb,c=l['l'];hp=body(np.array(l['h'])*[1,1,s]+np.array([0,-.012,.018*s]))
        if u<du: x=ST*(.5-u/du);y=.006
        else: q=(u-du)/(1-du);e=q*q*(3-2*q);x=ST*(-.5+e);y=.006+.11*np.sin(np.pi*q)**1.1
        ft=np.array([l['f'][0]+x,y,s*l['f'][1]*(1+.0*x)]);inw=hp-ft;inw[1]=0;inw/=np.linalg.norm(inw);al=.42+.25*(y>.02)*np.sin(np.pi*min(1,y/.11));ak=ft+c*.94*(inw*np.cos(al)+np.array([0,np.sin(al),0]))
        d=ak-hp;L=min(np.linalg.norm(d),(a+bb)*.985);d/=np.linalg.norm(d);ca=np.clip((a*a+L*L-bb*bb)/(2*a*L),-1,1);up=np.array([0,1.,0])-d*d[1];up/=np.linalg.norm(up);kn=hp+a*(d*ca+up*np.sqrt(1-ca*ca));ak2=kn+(ak-kn)/np.linalg.norm(ak-kn)*bb
        for i,(p,q) in enumerate(((hp,kn),(kn,ak2),(ak2,ft))): R_=frame(p,q,np.array([0,1.,0]));M[fr,b+i,:,:3]=R_;M[fr,b+i,:,3]=p
    for s,b in ant:
        Rh=M[fr,1,:,:3];base=M[fr,1]@np.r_[.605,.412,s*.052,1];q=w+(1.3 if s>0 else 0);d=np.array([.66+.10*np.sin(q),.50+.12*np.sin(2*q),s*(.60+.12*np.cos(q))]);d=Rh@d;d/=np.linalg.norm(d);e=base+d*.30;d2=np.array([.86,-.46+.17*np.sin(2*q+.6),s*(-.12+.22*np.sin(q+1))]);d2/=np.linalg.norm(d2)
        for i,(p,o) in enumerate(((base,d),(e,d2))): M[fr,b+i,:,:3]=frame(p,p+o,np.array([0,1.,.01]));M[fr,b+i,:,3]=p
allp=P['body']+P['head']+P['leg'];hi=join(allp)
lo=join([p.lod(max(40,int(len(p.f)*.12))) for p in allp if len(p.f)>150 and p.v is not None and not(len(p.f)%3==0 and len(np.unique(p.f))==len(p.f)*4//3)])
print('os',nb,'tri',len(hi.f),len(lo.f),'x',hi.v[:,0].min(),hi.v[:,0].max());pk=Pack();pk.h['m']=[dict(n='ant',h=.5,stride=ST/du,hi=pk.mesh(hi),lo=pk.mesh(lo),a=pk.anim(M))];pk.save('ant.bin')
