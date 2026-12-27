import numpy as np, gzip, json, trimesh, sys
from scipy.interpolate import CubicSpline
from pack import *
# Dossier « src/mpfb/data/ » d'une copie de https://github.com/makehumancommunity/mpfb2 (données CC0)
D=sys.argv[1].rstrip('/')+'/'
V0=[];F={};g=None
for l in open(D+'3dobjs/base.obj'):
    if l.startswith('v '):V0.append([float(x) for x in l.split()[1:4]])
    elif l[0]=='g':g=l.split()[1]
    elif l[0]=='f':q=[int(x.split('/')[0])-1 for x in l.split()[1:]];F.setdefault(g,[]).extend([[q[0],q[1],q[2]]]+([[q[0],q[2],q[3]]] if len(q)>3 else []))
V0=np.array(V0);F={k:np.array(v) for k,v in F.items()}
VG=json.load(open(D+'mesh_metadata/basemesh_vertex_groups.json'))
def tgt(n):
    d=np.zeros_like(V0)
    for l in gzip.open(D+'targets/'+n+'.target.gz','rt'):
        q=l.split()
        if len(q)==4 and q[0][0]!='#': d[int(q[0])]=[float(x) for x in q[1:]]
    return d
R=json.load(open(D+'rigs/standard/rig.mixamo.json'));R=R.get('bones',R);W=json.load(open(D+'rigs/standard/weights.mixamo.json'))['weights']
B=['Hips','Spine','Spine1','Spine2','Neck','Head']+[s+b for s in('Left','Right') for b in('Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase')]
wt=np.zeros((len(V0),len(B)))
for n,l in W.items():
    n=n.split(':')[-1];n=(n[:4]+'Hand' if n.startswith('LeftHand') else 'RightHand') if 'Hand' in n else n
    if n in B:
        for i,x in l: wt[i,B.index(n)]+=x
wt/=np.maximum(wt.sum(1,keepdims=True),1e-9)
def loop(v,f,A,n=1):
    # subdivision de Loop, en transportant les attributs
    for _ in range(n):
        q=np.c_[v,A];u,inv=np.unique(f,return_inverse=True);f=inv.reshape(f.shape);q=q[u]
        nv,nf=trimesh.remesh.subdivide_loop(q[:,:3],f,1)
        # mêmes combinaisons pour les attributs, par triplets
        outs=[trimesh.remesh.subdivide_loop(np.c_[q[:,3+k:6+k],np.zeros((len(q),max(0,3-q[:,3+k:6+k].shape[1])))],f,1)[0] for k in range(0,A.shape[1],3)]
        v=nv;A=np.hstack(outs)[:,:A.shape[1]];f=nf
    return v,f,A
def person(spec):
    d=V0.copy()
    for n,w in spec['t']: d=d+w*tgt(n)
    d=np.c_[d[:,2],d[:,1],-d[:,0]]*.1
    J={}
    jt=lambda e:d[e['vertex_indices']].mean(0) if 'vertex_indices' in e else d[VG[e['cube_name']][0][0]:VG[e['cube_name']][0][1]+1].mean(0)
    for b in B:
        h=R['mixamorig:'+b];J[b]=jt(h['head'])
        J[b+'_t']=jt(h['tail'])
    fl=d[F['body']].reshape(-1,3)[:,1].min();d[:,1]-=fl
    for k in J:J[k]=J[k]-[0,fl,0]
    H=d[F['body'],1].max();hipy=J['LeftUpLeg'][1];wa=J['Spine'][1]+.0;neck=J['Neck'];an=J['LeftFoot'][1];sk=np.array(spec['skin']);parts={}
    handw=wt[:,[B.index('LeftHand'),B.index('RightHand')]].sum(1);headw=wt[:,[B.index('Head')]].sum(1);neckw=wt[:,B.index('Neck')]
    armw=wt[:,[B.index(s+x) for s in('Left','Right') for x in('Arm','ForeArm','Hand')]].sum(1)
    def mk(name,f,col,off=None,sub=0,wr=0,snap=(),keep=None):
        u,inv=np.unique(f,return_inverse=True);v=d[u].copy();f=inv.reshape(f.shape);A=wt[u]
        if snap: # bords nets : ourlets et cols suivent une ligne au lieu des triangles
            e=np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);ue,ct=np.unique(e,axis=0,return_counts=True);bd=np.unique(ue[ct==1])
            for lv,tol,sl in snap:
                m=bd[(np.abs(v[bd,1]-lv)<tol)&(A[bd][:,[B.index(q+x) for q in('Left','Right') for x in('ForeArm','Hand')]].sum(1)<.3)];v[m,1]=lv+sl*(v[m,0]-J['Neck'][0])
        if sub:v,f,A=loop(v,f,A,sub)
        if keep:
            f=f[keep(v)[f].all(1)];u,inv=np.unique(f,return_inverse=True);v,A,f=v[u],A[u],inv.reshape(f.shape)
        n=norms(v,f)
        if off is not None:v=v+n*np.reshape(off(v,A),(-1,1))
        if wr:
            w=noise(v*[16,34,16]+noise(v*7)[:,None]*3)-.5;v=v+n*(w*wr)[:,None]
        if off is not None or wr:n=norms(v,f)
        c=col(v,n) if callable(col) else np.array(col)
        ix=np.argsort(-A,1)[:,:4];w4=np.take_along_axis(A,ix,1);w4=np.clip(w4,0,1);w4/=w4.sum(1,keepdims=True)
        parts[name]=Part(v,f,c,ix,w4,n)
    # visage et cou
    eyeL=d[F['helper-l-eye']].reshape(-1,3).mean(0);eyeR=d[F['helper-r-eye']].reshape(-1,3).mean(0);mth=d[np.r_[F['helper-upper-teeth'],F['helper-lower-teeth']]].reshape(-1,3);mx=mth[:,0].max();mc=mth.mean(0);ec=(eyeL+eyeR)/2;ec[2]=(abs(eyeL[2])+abs(eyeR[2]))/2
    hair=np.array(spec['hair'])
    def skin(v,n):
        c=np.tile(sk,(len(v),1))*(1+.14*(noise(v*60)-.5))[:,None]
        def el(cx,cy,cz,ry,rz): return np.clip(1.6-1.6*(((v[:,1]-cy)/ry)**2+((np.abs(v[:,2])-cz)/rz)**2),0,1)*(v[:,0]>mx-.03)
        ck=el(0,mc[1]+.03,.036,.025,.022);c=c*(1-ck[:,None]*[.0,.055,.055])
        lp=el(0,mc[1]-.004,0,.0105,.0245);c=c*(1-lp[:,None])+lp[:,None]*sk*np.array(spec.get('lip',[.86,.6,.58]))
        br=el(0,ec[1]+.021,abs(ec[2])+.002,.0042,.0165);c=c*(1-br[:,None]*.8)+br[:,None]*.8*hair
        so=el(0,ec[1]+.006,abs(ec[2]),.012,.018);c=c*(1-.22*so[:,None])
        if spec.get('beard'):
            be=np.clip((mc[1]+.022-v[:,1])/.012,0,1)*np.clip((v[:,1]-(mc[1]-.075))/.02,0,1)*np.clip((v[:,0]-(ec[0]-.085))/.02,0,1)*(1-lp);c=c*(1-be[:,None]*spec['beard'])+hair*be[:,None]*spec['beard']
        return np.c_[c,np.zeros(len(c))]
    fb=F['body'];y=d[:,1];fc=lambda a:a[fb].mean(1)
    sel=(fc(headw+neckw)>.25);mk('tete',fb[sel],skin)
    mk('mains',fb[fc(handw)>.35],skin)
    for n,e in(('l',eyeL),('r',eyeR)):
        def eye(v,n,e=e):
            r=np.hypot(v[:,1]-e[1],v[:,2]-e[2]);c=np.tile([.86,.83,.8],(len(v),1));fr=v[:,0]>e[0]
            c[(r<.0068)&fr]=spec['iris'];c[(r<.003)&fr]=[.01,.01,.01];return np.c_[c,np.zeros(len(c))]
        mk('oeil'+n,F['helper-'+n+'-eye'],eye,sub=1)
    # vêtements : à partir des volumes prévus par MakeHuman
    ft=F['helper-tights'];ty=y[ft].mean(1);ta=armw[ft].mean(1)
    k=spec['top'];hem=spec.get('hem',hipy-.02);colr=J['Neck'][1]+.012
    topf=ft[((ty>hem)|(ta>.3))&(y[ft].max(1)<colr+.035)]
    def topo(v,A):
        a=A[:,[B.index(s+x) for s in('Left','Right') for x in('Arm','ForeArm','Hand')]].sum(1);return k['o']*(1-a*.35)+k.get('flare',.02)*np.clip((wa+.12-v[:,1])/.25,0,1)*(1-a)
    def topc(v,n):
        c=np.tile(k['c'],(len(v),1))*(1+.16*(noise(v*[40,40,40])-.5))[:,None];fr=(v[:,0]>J['Spine2'][0]+.02)
        tors=np.abs(v[:,2])<.16
        if k.get('open'): # chemise visible sous la veste
            h=np.clip((v[:,1]-(wa+.02))/(neck[1]-wa),0,1);m=fr&tors&(np.abs(v[:,2])<.004+.05*h);c[m]=k['open']
            m2=fr&tors&(np.abs(np.abs(v[:,2])-(.008+.055*h))<.007);c[m2]*=.6
            if k.get('tie') is not None: m=fr&(np.abs(v[:,2])<.011)&(v[:,1]>wa+.02)&(v[:,1]<neck[1]-.01);c[m]=k['tie']
        elif k.get('zip'): m=fr&(np.abs(v[:,2])<.005);c[m]*=.45
        c[v[:,1]<hem+.012]*=.75
        return np.c_[c,np.full(len(c),1.)]
    mk('haut',topf,topc,topo,1,.010,((hem,.06,0),(colr+.02,.05,-.3)))
    p=spec['bot']
    if p.get('skirt'):
        fs_=F['helper-skirt'];sy=y[fs_].mean(1);mk('jupe',fs_[sy>p['skirt']],lambda v,n:np.c_[np.tile(p['c'],(len(v),1))*(1+.2*(noise(v*[30,8,30])-.5))[:,None],np.full(len(v),.5)],lambda v,A:np.full(len(v),.006),1,.016)
        lg=ft[(ty<wa)&(ty>an+.02)];mk('collant',lg,np.r_[p['leg'],0],lambda v,A:np.full(len(v),.002),1)
    else:
        lg=ft[(ty<wa+.05)&(ty>an-.035)&(ta<.3)]
        mk('pantalon',lg,lambda v,n:np.c_[np.tile(p['c'],(len(v),1))*(1+.22*(noise(v*[22,50,22])-.5))[:,None]*(1-.12*(np.abs(n[:,2])>.92))[:,None],np.full(len(v),.5)],lambda v,A:.008+p.get('w',.012)*np.clip((hipy-v[:,1])/.5,0,1),1,.013,((an-.03,.05,.1),))
    sh=ft[(ty<an+.045)];s=np.array(spec['shoe'])
    def shoe(v,n):
        c=np.tile(s,(len(v),1));c[v[:,1]<.014]=spec.get('sole',[.09,.085,.08]);return np.c_[c,np.zeros(len(c))]
    mk('chaussures',sh,shoe,lambda v,A:np.full(len(v),.009),1)
    q=parts['chaussures'];q.v[:,1]=np.maximum(q.v[:,1],-.004);q.n=norms(q.v,q.f)
    # cheveux
    hc=lambda v,n:np.c_[np.clip(np.tile(hair,(len(v),1))*(1+.9*(noise(v*[70,14,70])-.5))[:,None],0,1),np.zeros(len(v))]
    crown=J['Head_t'];ex=ec[0]
    vv=d;line=ec[1]+spec.get('front',.052);back=ex-.075
    def hairline(p):
        # 0 sur le visage, >0 dans la chevelure : la ligne avance aux tempes et recule au-dessus de l'oreille
        h=np.clip((p[:,1]-ec[1]+.008)/(line-ec[1]+.008),0,1);xl=ex-.082+.062*h**1.4+4*np.clip(p[:,1]-line-.006*np.cos(p[:,2]*45),0,1)
        lo=(p[:,1]-(ec[1]-spec.get('side',.055)-.03*np.clip((ex-.12-p[:,0])/.04,0,1)))/.02;return np.minimum((xl-p[:,0])/.022,lo)
    ear=lambda p:(np.abs(p[:,2])>.069)&(p[:,1]<ec[1]+.014)&(p[:,1]>ec[1]-.075)&(p[:,0]>ex-.118)
    hf=fb[(hairline(d)[fb].max(1)>-.3)&(fc(headw)>.6)];vol=spec.get('vol',.012);fz=spec.get('fz',.005)
    def ho(v,A):
        t=np.clip(hairline(v)/1.8,0,1);t=t*(2-t);return .0012+t*(vol*(1+.45*np.clip((v[:,1]-ec[1]-.02)/.09,0,1))+fz*2*(noise(v*spec.get('ff',[80,26,80]))-.5))
    mk('cheveux',hf,hc,ho,2,0,keep=lambda v:(hairline(v)>-.05)&~ear(v))
    # encolure : un bord-côte qui suit le tour du cou
    ny=colr+.018;nk=d[np.unique(fb)];c0=np.array([J['Neck'][0]+.004,ny,0]);tl=-.3;m=np.abs(nk[:,1]-(ny+tl*(nk[:,0]-c0[0])))<.014;q=nk[m]-c0;an_=np.arctan2(q[:,2],q[:,0]);rr=np.hypot(q[:,0],q[:,2]);m2=rr<.11;NA=40;AN=np.arange(NA)/NA*2*np.pi
    ra=np.array([rr[m2][np.argsort(np.abs(np.angle(np.exp(1j*(an_[m2]-a)))))[:6]].mean() for a in AN]);ra=(ra+np.roll(ra,1)+np.roll(ra,-1))/3+.007;hh,ww=k.get('neck',(.017,.0075));v=[]
    for a,R_ in zip(AN,ra):
        for b in np.arange(8)/8*2*np.pi:
            x=(R_+ww*np.cos(b))*np.cos(a);v.append([c0[0]+x,ny+tl*x+hh*np.sin(b)-.006,(R_+ww*np.cos(b))*np.sin(a)])
    v=np.array(v);f=np.array([t for i in range(NA) for j in range(8) for t in ([i*8+j,i*8+(j+1)%8,(i+1)%NA*8+j],[(i+1)%NA*8+j,i*8+(j+1)%8,(i+1)%NA*8+(j+1)%8])]);n=norms(v,f)
    if ((v-c0)*n)[:, [0,2]].sum()<0:f=f[:,::-1];n=-n
    parts['col']=Part(v,f,np.r_[np.array(k['c'])*.86,1.],np.array([B.index('Neck'),B.index('Spine2'),0,0]),np.tile([.4,.6,0,0],(len(v),1)),n)
    if spec.get('queue'):
        # queue de cheval : une mèche souple qui part de l'arrière du crâne
        a=np.array([ex-.185,ec[1]+.045,0]);pts=[a+np.array([.02,0,0]),a+[-.03,.012,0],a+[-.052,-.05,0],a+[-.045,-.13,0],a+[-.032,-.20,0],a+[-.04,-.245,0]];cs=CubicSpline(np.linspace(0,1,6),np.array(pts));NT=26;v=[]
        for i,t in enumerate(np.linspace(0,1,NT)):
            p=cs(t);tg=cs(t,1);tg/=np.linalg.norm(tg);sd=np.array([0,0,1.]);nn=np.cross(tg,sd);rd=.004+.026*np.sin(np.pi*min(1,.12+t*.88))**.8*(1-.25*t)
            for b in np.arange(14)/14*2*np.pi:v.append(p+(nn*np.cos(b)*.8+sd*np.sin(b))*rd*(1+.13*np.sin(b*5+t*3)))
        v=np.array(v);f=np.array([q for i in range(NT-1) for j in range(14) for q in ([i*14+j,(i+1)*14+j,i*14+(j+1)%14],[i*14+(j+1)%14,(i+1)*14+j,(i+1)*14+(j+1)%14])]);n=norms(v,f);ce=np.repeat(v.reshape(NT,14,3).mean(1),14,0)
        if ((v-ce)*n).sum()<0:f=f[:,::-1];n=-n
        parts['longs']=Part(v,f,hc(v,n),np.array([B.index('Head'),0,0,0]),n=n)
    return parts,J,H
C=lambda *k:CubicSpline(np.array([a for a,_ in k]+[1]),np.array([b for _,b in k]+[k[0][1]]),bc_type='periodic')
hipC=C((0,28),(.12,22),(.3,4),(.5,-12),(.6,-6),(.75,20),(.87,31));kneeC=C((0,4),(.14,17),(.38,4),(.5,12),(.62,42),(.72,61),(.86,27),(.95,3));ankC=C((0,0),(.07,-6),(.25,4),(.45,11),(.62,-19),(.75,-2),(.88,2))
NF=24
def walk(J,parts,st):
    up=np.array([0,1.,0]);Z=[0,0,1];rad=np.deg2rad;out=[];sh=parts['chaussures'];feet=[]
    for fr in range(NF):
        t=fr/NF;G={};P={};s2=np.sin(2*np.pi*t);c2=np.cos(2*np.pi*t)
        yaw=rad(5)*c2*st.get('hip',1);lst=rad(3.5)*np.sin(2*np.pi*t+.3)*st.get('hip',1)
        hipR=rot(up,yaw)@rot([1,0,0],lst)@rot(Z,rad(-2));G['Hips']=hipR;P['Hips']=J['Hips']+np.array([0,0,.018*s2])
        for i,(b,q) in enumerate((('Spine',.4),('Spine1',-.3),('Spine2',-1.1))): G[b]=rot(up,yaw*q)@rot([1,0,0],lst*(.5-.4*i))@rot(Z,rad(-2.5-i*.8+st.get('lean',0)))
        G['Neck']=rot(Z,rad(-1));G['Head']=rot(up,-yaw*.15)@rot(Z,rad(st.get('head',0)+1.2*np.cos(4*np.pi*t)))
        for s,ph,sg in(('Left',0,-1),('Right',.5,1)):
            u=(t+ph)%1;h=float(hipC(u))*st.get('amp',1);k=float(kneeC(u));a=float(ankC(u))
            add=lambda b,c,dz:align(J[s+c]-J[s+b],np.array([0,-1,sg*dz]))
            thd=J[s+'Leg']-J[s+'UpLeg'];ab=align(thd,np.array([thd[0],thd[1],sg*.035*abs(thd[1])]))
            G[s+'UpLeg']=rot(up,yaw*.3)@rot(Z,rad(h))@ab;shd=J[s+'Foot']-J[s+'Leg'];ab2=align(shd,np.array([shd[0],shd[1],sg*.01*abs(shd[1])]))
            G[s+'Leg']=rot(Z,rad(h-k))@ab2;fo=h-k+a;G[s+'Foot']=rot(up,sg*-rad(5))@rot(Z,rad(fo));G[s+'ToeBase']=rot(up,sg*-rad(5))@rot(Z,rad(max(fo,-4) if u<.66 else fo*.6))
            sw=st.get('arm',20)*np.cos(2*np.pi*(u+.5+.03));el=18+14*max(0,np.cos(2*np.pi*(u+.45)));up_=rad(sw-3)
            G[s+'Shoulder']=G['Spine2'];ad=rad(st.get('abd',9))
            G[s+'Arm']=align(J[s+'ForeArm']-J[s+'Arm'],np.array([np.sin(up_),-np.cos(up_),sg*np.tan(ad)]))
            e=up_+rad(el);G[s+'ForeArm']=rot([0,1,0],sg*rad(6))@align(J[s+'Hand']-J[s+'ForeArm'],np.array([np.sin(e),-np.cos(e),sg*np.tan(ad*.35)]));G[s+'Hand']=G[s+'ForeArm']
        M=np.zeros((len(B),3,4))
        for i,b in enumerate(B):
            if b!='Hips':
                p=R['mixamorig:'+b]['parent'].split(':')[1];order=[]
        def pos(b):
            if b in P:return P[b]
            p=R['mixamorig:'+b]['parent'].split(':')[1];P[b]=pos(p)+G[p]@(J[b]-J[p]);return P[b]
        for i,b in enumerate(B): M[i,:,:3]=G[b];M[i,:,3]=pos(b)-G[b]@J[b]
        v=skinv(sh,M);dy=v[:,1].min();M[:,1,3]-=dy;feet.append(P['LeftFoot'][0]);out.append(M)
    M=np.array(out)
    # rebond lissé
    a,b=int(.1*NF),int(.4*NF);stride=(feet[a]-feet[b])/((b-a)/NF);return M,stride
def skinv(p,M):
    v=np.c_[p.v,np.ones(len(p.v))];return sum(p.bw[:,j,None]*np.einsum('nij,nj->ni',M[p.bi[:,j]],v) for j in range(4))
md='macrodetails/';UM=md+'universal-male-young-averagemuscle-averageweight'
S=[
 dict(name='h1',t=[(md+'caucasian-male-young',1.),(UM,1.)],skin=[.80,.60,.49],hair=[.17,.105,.065],iris=[.25,.32,.36],beard=.45,vol=.016,top=dict(c=[.8,.8,.82],o=.017,collar=1,flare=.03),hem=None,bot=dict(c=[.62,.62,.66]),shoe=[.13,.075,.045],walk=dict()),
 dict(name='f1',t=[(md+'african-female-young',1.),(md+'universal-female-young-averagemuscle-averageweight',1.)],skin=[.43,.27,.19],hair=[.045,.032,.028],iris=[.13,.075,.045],lip=[.95,.62,.62],vol=.042,fz=.012,ff=[60,60,60],top=dict(c=[.86,.82,.76],o=.02,flare=.035,collar=1),hem=None,bot=dict(c=[.5,.52,.6],w=.018),shoe=[.75,.73,.7],sole=[.85,.84,.82],walk=dict(hip=1.35,arm=22,abd=8)),
 dict(name='h2',t=[(md+'asian-male-young',.6),(md+'african-male-young',.4),(UM,1.),(md+'universal-male-young-averagemuscle-maxweight',.35)],skin=[.66,.46,.35],hair=[.05,.04,.035],iris=[.14,.08,.05],beard=.75,vol=.008,top=dict(c=[.75,.77,.8],o=.024,collar=1,flare=.02),hem=None,bot=dict(c=[.42,.45,.55],w=.02),shoe=[.82,.8,.78],sole=[.9,.9,.88],walk=dict(amp=.95,arm=16,abd=13)),
 dict(name='f2',t=[(md+'caucasian-female-young',.55),(md+'asian-female-young',.45),(md+'universal-female-young-averagemuscle-averageweight',1.)],skin=[.84,.65,.54],hair=[.36,.19,.10],iris=[.3,.36,.25],lip=[.9,.5,.5],vol=.012,queue=1,side=.03,top=dict(c=[.82,.78,.8],o=.026,flare=.012),hem=None,bot=dict(c=[.45,.42,.5],skirt=.55,leg=[.13,.11,.12]),shoe=[.1,.07,.065],walk=dict(hip=1.3,amp=.92,arm=17,abd=8)),
]
if __name__=='__main__':
    pk=Pack();pk.h['m']=[]
    for sp in S:
        if not sp['hem']:sp.pop('hem')
        # coupe des cheveux longs : mi-dos ou carré, ajustée après calcul
        parts,J,H=person(sp);M,stride=walk(J,parts,sp['walk']);tot=lambda q:sum(len(p.f) for p in q)
        T1=dict(tete=8000,mains=1100,oeill=120,oeilr=120,haut=2300,col=640,jupe=900,collant=600,pantalon=1500,chaussures=700,cheveux=2600,longs=1400);T2=dict(tete=230,mains=70,oeill=0,oeilr=0,haut=260,col=0,jupe=120,collant=60,pantalon=190,chaussures=70,cheveux=90,longs=90)
        hi=join([p.lod(T1[k]) for k,p in parts.items()]);lo=join([p.lod(T2[k]) for k,p in parts.items() if T2[k]])
        print(sp['name'],'H %.2f stride %.2f'%(H,stride),{k:len(p.f) for k,p in parts.items()},len(hi.f),len(lo.f));pk.h['m'].append(dict(n=sp['name'],h=H,stride=stride,hi=pk.mesh(hi),lo=pk.mesh(lo),a=pk.anim(M)))
    pk.save('human.bin')
