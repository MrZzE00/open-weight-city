/* Le persona : un compagnon de présentation en points lumineux, ancré à la caméra, qui suit la navigation.
   Toujours affiché, en plus petit sur un téléphone, et atténué quand il passe derrière un texte.
   Seules les cartes graphiques trop justes s'en passent. Animations réduites : ni vol, ni téléportation, ni éclairs. */
;(()=>{if(R.capabilities.maxVertexUniforms<400)return;
const D=JSON.parse($('persona').textContent),bin=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
const NB=D.noms.length,BN={};D.noms.forEach((n,i)=>BN[n]=i);const PAR=D.parents,HIPS=BN.Hips,ORDRE=D.noms.map((_,i)=>i).sort((a,b)=>{const p=i=>{let n=0;while(PAR[i]>=0){i=PAR[i];n++}return n};return p(a)-p(b)});
const Q=()=>new T.Quaternion(),CL={};for(const k in D.clips){const c=D.clips[k];CL[k]={...c,q:bin(c.q,Float32Array),h:bin(c.h,Float32Array)}}
const REPOS=D.local.map(l=>l[0]),IBM=(()=>{const a=bin(D.ibm,Float32Array);return D.noms.map((_,i)=>new T.Matrix4().fromArray(a,i*16))})();
// une pose : une rotation locale par os et la position des hanches
const pose=()=>({q:D.noms.map(Q),h:V(0,0,0)}),tq=Q();
function lit(c,t,P,boucle=true){const f=boucle?((t*c.ips)%(c.nf-1)+(c.nf-1))%(c.nf-1):Math.max(0,Math.min(c.nf-1.001,t*c.ips)),f0=Math.floor(f),u=f-f0;
 for(let b=0;b<NB;b++){P.q[b].fromArray(c.q,(f0*NB+b)*4);P.q[b].slerp(tq.fromArray(c.q,((f0+1)*NB+b)*4),u)}
 // les hanches gardent leur hauteur (fléchir, amortir) mais ni l'avancée ni la hauteur du plongeoir
 P.h.set(REPOS[HIPS][0],Math.min(.92,c.h[f0*3+1]*(1-u)+c.h[(f0+1)*3+1]*u),REPOS[HIPS][2])}
function mele(A,B,w,os){if(w<=0)return;for(let b=0;b<NB;b++)if(!os||os.has(b))A.q[b].slerp(B.q[b],Math.min(1,w));if(!os)A.h.lerp(B.h,Math.min(1,w))}
const sous=n=>new Set(D.noms.map((_,j)=>j).filter(j=>{let q=j;while(q>=0&&q!==BN[n])q=PAR[q];return q===BN[n]})),JAMBES=new Set([...sous('LeftUpLeg'),...sous('RightUpLeg')]);
// cinématique directe : positions et rotations dans le repère du personnage
const GP=D.noms.map(()=>V(0,0,0)),GQ=D.noms.map(Q),MAT=Array.from({length:D.noms.length+16},()=>new T.Matrix4()),UN=V(1,1,1),tv=V(0,0,0),tm=new T.Matrix4();
function fk(P){for(const b of ORDRE){const p=PAR[b],t=b===HIPS?P.h:tv.fromArray(REPOS[b]);if(p<0){GP[b].copy(t);GQ[b].copy(P.q[b])}else{GP[b].copy(t).applyQuaternion(GQ[p]).add(GP[p]);GQ[b].copy(GQ[p]).multiply(P.q[b])}}}
const joint=n=>GP[BN[n]];
// tourne un os d'une rotation exprimée dans le repère du personnage
function rot(P,n,d){const b=BN[n],p=PAR[b],gp=p<0?Q():GQ[p];P.q[b].premultiply(gp).premultiply(d).premultiply(gp.clone().invert());fk(P)}
const aim=(P,n,enfant,vers)=>rot(P,n,Q().setFromUnitVectors(joint(enfant).clone().sub(joint(n)).normalize(),vers.clone().normalize()));
function ik(P,c,cible,coude){const a=c+'Arm',e=c+'ForeArm',h=c+'Hand',S=joint(a).clone(),l1=joint(e).distanceTo(S),l2=joint(h).distanceTo(joint(e)),d=cible.clone().sub(S),L=Math.max(.05,Math.min(d.length(),(l1+l2)*.985));d.normalize();
 const x=(l1*l1-l2*l2+L*L)/(2*L),y=Math.sqrt(Math.max(0,l1*l1-x*x)),p=coude.clone().addScaledVector(d,-coude.dot(d)).normalize();
 aim(P,a,e,d.clone().multiplyScalar(x).addScaledVector(p,y));aim(P,e,h,S.clone().addScaledVector(d,L).sub(joint(e)))}
// claquement de doigts : la main monte à hauteur d'épaule, loin du visage ; le majeur claque contre la paume
const BUT=pose(),CAL=[['Head',0,.6],['Neck',0,.6],['Spine2',0,.7],['RightShoulder',0,.55]];
for(const f of['Thumb','Index','Middle','Ring','Pinky'])for(let i=1;i<4;i++)CAL.push(['RightHand'+f+i,.4+i*.05,.82+i*.06]);
function geste(P,w,clac){if(w<=0)return;BUT.q.forEach((q,i)=>q.copy(P.q[i]));BUT.h.copy(P.h);fk(BUT);
 rot(BUT,'Head',Q().setFromAxisAngle(V(0,1,0),-.16));rot(BUT,'Spine2',Q().setFromAxisAngle(V(0,1,0),-.1));
 // la main suit un arc devant le corps ; le coude se déduit à chaque instant, la torsion monte avec le geste
 const e=w*w*(3-2*w),ep=joint('RightArm').clone(),main0=joint('RightHand').clone(),coude0=joint('RightForeArm').clone(),dir0=joint('RightHandMiddle1').clone().sub(main0).normalize(),
  cible=ep.clone().add(V(-.085,-.085+.02*clac,.235-.015*clac)),but=main0.clone().lerp(cible,e).add(V(0,0,.1*Math.sin(Math.PI*e))),
  dir=dir0.lerp(V(.16,1,.28+.18*clac).normalize(),e).normalize(),pole0=coude0.sub(ep.clone().lerp(main0,.5)).normalize(),pole=pole0.lerp(V(-.3,-1,-.25).normalize(),e);
 ik(BUT,'Right',but,pole);aim(BUT,'RightHand','RightHandMiddle1',dir);
 // le haut du bras s'oriente pour que le coude plie dans son vrai sens : c'est ce qui évite l'épaule démise
 const hum=joint('RightForeArm').clone().sub(joint('RightArm')).normalize(),poignet=joint('RightHand').clone();
 // angles fixes : un angle recalculé près de 180° changerait de signe et ferait sauter le bras
 rot(BUT,'RightArm',Q().setFromAxisAngle(hum,.41*e));
 aim(BUT,'RightForeArm','RightHand',poignet.sub(joint('RightForeArm')));aim(BUT,'RightHand','RightHandMiddle1',dir);
 rot(BUT,'RightForeArm',Q().setFromAxisAngle(joint('RightHand').clone().sub(joint('RightForeArm')).normalize(),1.2*e));aim(BUT,'RightHand','RightHandMiddle1',dir);
 rot(BUT,'RightHand',Q().setFromAxisAngle(dir,.8*e));
 for(const n_ of['RightArm','RightForeArm','RightHand'])P.q[BN[n_]].copy(BUT.q[BN[n_]]);
 const doigt=(f,s)=>{for(let i=1;i<4;i++)aim(BUT,'RightHand'+f+i,'RightHand'+f+(i+1),V(...s[i-1]))},lerp=(x,y)=>x.map((v,i)=>v.map((c,k)=>c+(y[i][k]-c)*clac));
 doigt('Index',[[-.08,1,.12],[-.04,.96,.28],[0,.9,.44]]);
 doigt('Middle',lerp([[.1,.82,.56],[.28,.42,.86],[.45,.2,.87]],[[.08,.2,.98],[.1,-.85,.5],[.1,-.9,-.4]]));
 for(const f of['Ring','Pinky'])doigt(f,[[.05,.35,.94],[.08,-.75,.66],[.06,-.95,-.3]]);
 doigt('Thumb',lerp([[.5,.72,.48],[.45,.8,.4],[.3,.85,.42]],[[.55,.78,.3],[.25,.95,.18],[.05,1,.05]]));
 for(const[n_,d,f]of CAL){const k=Math.max(0,Math.min(1,(w-d)/(Math.min(1,f)-d)));P.q[BN[n_]].slerp(BUT.q[BN[n_]],k*k*(3-2*k))}}

// ---- corps animé par la carte graphique
const U={uD:{value:0},uT:{value:0},uA:{value:1},uG:{value:0},uPx:{value:1},uB:{value:MAT}};
const commun=`uniform float uD,uT,uA,uG,uPx;uniform mat4 uB[${NB+16}];attribute vec4 aJ,aW;attribute float aL,aM;varying float vA,vM,vE,vL;varying vec3 vN;
float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453);}
float zz(float x){return abs(fract(x)-.5)*2.-.5;}
vec3 eclat(){mat4 s=uB[int(aJ.x)]*aW.x+uB[int(aJ.y)]*aW.y+uB[int(aJ.z)]*aW.z+uB[int(aJ.w)]*aW.w;vec3 aR=position,p=(s*vec4(position,1.)).xyz;vN=normalize(normalMatrix*(mat3(s)*normal));vL=aL;vM=aM*uG;float t=floor(uT*24.);
float y=aR.y/1.66+zz(aR.x*5.+t*.37)*.07+zz(aR.x*15.+aR.z*11.-t*.61)*.035+(h(floor(aR*26.)+t)-.5)*.05;
float d=y-(uD*1.3-.15),on=step(.002,uD)*step(uD,.998);vE=on*exp(-d*d/.001);
p+=(vec3(h(aR+t),h(aR+t+1.7),h(aR+t+3.1))-.5)*vE*.09;p.y+=vE*h(aR+t+5.3)*.05;
vA=uA*smoothstep(-.012,.012,d+(1.-step(.002,uD)));return p;}`;
const mk=(vs,fs,x={})=>new T.ShaderMaterial({uniforms:U,vertexShader:commun+vs,fragmentShader:'varying float vA,vM,vE,vL;varying vec3 vN;'+fs,transparent:true,depthWrite:false,blending:T.AdditiveBlending,...x});
const POS='void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(eclat(),1.);}';
const racine=new T.Group();sc.add(racine);
const geo=(o,idx)=>{const g=new T.BufferGeometry(),A=(k,a,s)=>g.setAttribute(k,new T.BufferAttribute(a,s));const p=bin(o.p,Float32Array);A('position',p,3);A('normal',bin(o.n,Float32Array),3);A('aL',Float32Array.from(bin(o.l,Uint8Array),v=>v/255),1);const j=bin(o.j,Uint8Array),w=bin(o.w,Float32Array);A('aJ',Float32Array.from(j),4);A('aW',w,4);
 const main=sous('RightHand'),m=new Float32Array(p.length/3);for(let i=0;i<m.length;i++)for(let k=0;k<4;k++)if(main.has(j[i*4+k]))m[i]+=w[i*4+k];A('aM',m,1);if(idx)g.setIndex(new T.BufferAttribute(idx,1));return g};
const E0=bin(D.net.e,Uint16Array),gS=geo(D.m,bin(D.m.i,Uint16Array)),gN=geo(D.net,E0),N=gN.attributes.position.count,gP=gN.clone();gP.setIndex(null);
// le persona : le réseau de points domine, la surface se devine à peine (équilibre du rendu néon)
const fond=new T.Mesh(gS,mk(POS,`void main(){float l=sqrt(max(vL,0.));gl_FragColor=vec4(vec3(.002,.012,.03)+vec3(.004,.05,.11)*l*l,max(vA*.55,vE*.5));}`,{blending:T.NormalBlending}));
const surf=new T.Mesh(gS,mk(POS,`void main(){float l=sqrt(max(vL,0.)),rim=pow(max(0.,1.-abs(vN.z)),2.4);gl_FragColor=vec4(vec3(.004,.05,.11)*l*l+vec3(.004,.08,.18)*rim+vec3(.08,.13,.18)*vM,max(vA,vE*.6));}`));
const fil=new T.LineSegments(gN,mk(POS,'void main(){gl_FragColor=vec4(mix(mix(vec3(.006,.07,.16),vec3(.7,1.,1.2),vM),vec3(.3,.25,.9),vE),max(vA*(.3+.4*vM),vE));}'));
const point_=(taille,couleur)=>new T.Points(gP,mk(`void main(){vec4 mv=modelViewMatrix*vec4(eclat(),1.);float l=aL;gl_PointSize=uPx*${taille}*(.6+1.1*sqrt(l))*(1.+vE);gl_Position=projectionMatrix*mv;}`,`void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(mix(vec3(.07,.42,.66),vec3(1.5,1.9,2.1),vM),vec3(.5,.4,1.3),vE),max(vA*${couleur},vE*.5)*max(0.,1.-r*r));}`));
const pts=point_('2.2','.55'),brume=point_('9.','.018');
const voisins=Array.from({length:N},()=>[]);for(let e=0;e<E0.length;e+=2){voisins[E0[e]].push(E0[e+1]);voisins[E0[e+1]].push(E0[e])}
const NA=7,LA=26,arcI=new Uint16Array(NA*LA*2),gA=gN.clone();gA.setIndex(new T.BufferAttribute(arcI,1));
const arcs=new T.LineSegments(gA,mk(POS,'void main(){gl_FragColor=vec4(.45,1.3,1.8,vA*.85);}'));
function arcsNeufs(){let k=0;for(let a=0;a<NA;a++){let c=Math.random()*N|0,prec=-1;for(let s=0;s<LA;s++){let v=voisins[c];while(!v.length){c=Math.random()*N|0;v=voisins[c];prec=-1}let n=v[Math.random()*v.length|0];if(n===prec)n=v[Math.random()*v.length|0];arcI[k++]=c;arcI[k++]=n;prec=c;c=n}}gA.index.needsUpdate=true}
const masque=new T.Mesh(gS,mk(POS,'void main(){gl_FragColor=vec4(0.);}',{blending:T.NormalBlending,colorWrite:false,depthWrite:true,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:4}));
[masque,fond,surf,fil,brume,pts,arcs].forEach((o,i)=>{o.frustumCulled=false;o.renderOrder=[30,31,32,33,33,34,34][i];racine.add(o)});
/*VISAGE*/
// ---- socle lumineux sous les pieds, halo au doigt, éclat
const disque=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(120,220,255,.45)');g.addColorStop(1,'rgba(0,80,160,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const spr=()=>{const m=new T.Sprite(new T.SpriteMaterial({map:disque,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,opacity:0}));m.renderOrder=40;sc.add(m);return m};
const flash=spr(),bout=spr();
const anneau=new T.Mesh(new T.RingGeometry(.3,.34,64),new T.MeshBasicMaterial({color:'#2fb8ff',transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:2}));anneau.rotation.x=-Math.PI/2;anneau.renderOrder=29;sc.add(anneau);
const onde=anneau.clone();onde.material=anneau.material.clone();sc.add(onde);let EC=.3;
// ---- éclairs : rubans face à la caméra, cœur blanc et halo violet, dessinés en zigzag
const QM=2600,bp=new Float32Array(QM*12),bv=new Float32Array(QM*8),bi=new Uint16Array(QM*6);for(let q=0;q<QM;q++){bi.set([q*4,q*4+1,q*4+2,q*4+2,q*4+1,q*4+3],q*6);bv.set([-1,0,1,0,-1,0,1,0],q*8)}
const gB=new T.BufferGeometry();gB.setAttribute('position',new T.BufferAttribute(bp,3));gB.setAttribute('aV',new T.BufferAttribute(bv,2));gB.setIndex(new T.BufferAttribute(bi,1));
const foudre=new T.Mesh(gB,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:2,vertexShader:'attribute vec2 aV;varying float x,f;void main(){x=aV.x;f=aV.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float x,f;void main(){float c=exp(-x*x*38.),h=exp(-x*x*4.);gl_FragColor=vec4(vec3(2.6,3.,3.6)*c+vec3(.35,.3,1.5)*h,max(0.,f*(1.-x*x)));}'}));foudre.frustumCulled=false;sc.add(foudre);
let nq=0,eclats=[];
function zigzag(a,b,ecart,niv){let l=[a,b];for(let k=0;k<niv;k++){const n=[l[0]];for(let i=1;i<l.length;i++){const m=l[i-1].clone().lerp(l[i],.35+Math.random()*.3);m.add(V(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(ecart));n.push(m,l[i])}l=n;ecart*=.52}return l}
function eclair(a,b,larg,force,niv=4,branches=2){const l=zigzag(a,b,a.distanceTo(b)*.34,niv);eclats.push({l,larg,force});for(let k=0;k<branches;k++){const i=1+Math.random()*(l.length-2)|0,d=V(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(a.distanceTo(b)*.55);eclats.push({l:zigzag(l[i],l[i].clone().add(d),d.length()*.3,3),larg:larg*.5,force:force*.75})}}
function rubans(){nq=0;const c=cam.position;for(const e of eclats){for(let i=1;i<e.l.length&&nq<QM;i++){const a=e.l[i-1],b=e.l[i],n=b.clone().sub(a).cross(c.clone().sub(a)).normalize().multiplyScalar(e.larg*EC*(1-.45*i/e.l.length));
   [a.clone().add(n),a.clone().sub(n),b.clone().add(n),b.clone().sub(n)].forEach((p,j)=>{p.toArray(bp,nq*12+j*3);bv[nq*8+j*2+1]=e.force});nq++}}gB.setDrawRange(0,nq*6);gB.attributes.position.needsUpdate=gB.attributes.aV.needsUpdate=true}
const NF=900,fpq=new Float32Array(NF*3),fv=new Float32Array(NF*3),fl=new Float32Array(NF),gF=new T.BufferGeometry();gF.setAttribute('position',new T.BufferAttribute(fpq,3));gF.setAttribute('aL',new T.BufferAttribute(fl,1));let iff=0;
const plasma=new T.Points(gF,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute float aL;varying float l;void main(){l=aL;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(8.*aL,0.,11.);gl_Position=projectionMatrix*mv;}',fragmentShader:'varying float l;void main(){vec2 p=(gl_PointCoord-.5)*vec2(2.6,2.);float r=length(p);vec3 c=mix(vec3(.45,.12,1.1),vec3(.2,1.1,2.),smoothstep(.2,.65,l));c=mix(c,vec3(2.4,2.6,3.),smoothstep(.75,1.,l));gl_FragColor=vec4(c,max(0.,1.-r)*l*.3);}'}));plasma.frustumCulled=false;sc.add(plasma);
function flamme(p){iff=(iff+1)%NF;p.toArray(fpq,iff*3);fv.set([(Math.random()-.5)*.45*EC,(.45+Math.random())*EC,(Math.random()-.5)*.45*EC],iff*3);fl[iff]=.6+Math.random()*.4}
// position d'un sommet du réseau, calculée ici pour accrocher les éclairs au corps
const Pn=gN.attributes.position.array,Jn=gN.attributes.aJ.array,Wn=gN.attributes.aW.array,tmpv=V(0,0,0);
function sommet(i){const o=V(0,0,0);for(let k=0;k<4;k++){const w=Wn[i*4+k];if(w)o.addScaledVector(tmpv.set(Pn[i*3],Pn[i*3+1],Pn[i*3+2]).applyMatrix4(MAT[Jn[i*4+k]]),w)}return o.applyMatrix4(racine.matrixWorld)}
function point(front){let i=0;for(let k=0;k<30;k++){i=Math.random()*N|0;if(front===null||Math.abs(Pn[i*3+1]/1.66-front)<.08)break}return sommet(i)}
const al=()=>Math.random()-.5;let tF=0,arcT=0,tE=0;
function electricite(dt){const d=U.uD.value,actif=d>.002&&d<.998,choc=Math.max(0,1-(T_-fT)/.45);
 if(T_-tF>.045){tF=T_;eclats=[];
  if(actif){const front=d*1.3-.15;for(let k=0;k<6;k++){const a=point(front),b=a.clone().add(V(al()*.55,(al()+.1)*.4,al()*.4).multiplyScalar(EC*1.5));eclair(a,b,.006,.85,4,1)}for(let k=0;k<5;k++)eclair(point(front),point(front),.004,.75,3,0)}
  if(choc>0){for(let k=0;k<3;k++){const bas=fp.clone().add(V(al()*.8,-.9,al()*.8).multiplyScalar(EC));eclair(fp.clone().add(V(al()*.9,1.5+Math.random()*.6,0).multiplyScalar(EC)),bas,.012*choc,choc,4,2)}}
  if(!actif&&d<.01&&!aspectReel&&!calm&&Math.random()<.18){const i=Math.random()*N|0;let k=i;for(let s=0;s<4;s++){const v=voisins[k];if(v.length)k=v[Math.random()*v.length|0]}eclair(sommet(i),sommet(k),.0022,.6,3,0)}}
 if(T_-fC<.2&&T_-tE>.04){tE=T_;const o=bout.position;for(let k=0;k<6;k++)eclair(o.clone(),o.clone().add(V(al(),al(),al()).multiplyScalar(EC*.45)),.004,.9,3,0)}
 rubans();
 if(actif){const front=d*1.3-.15;for(let k=0;k<3;k++)flamme(point(front))}
 for(let i=0;i<NF;i++){if(fl[i]<=0)continue;fl[i]=Math.max(0,fl[i]-dt*1.9);for(let k=0;k<3;k++)fpq[i*3+k]+=fv[i*3+k]*dt}gF.attributes.position.needsUpdate=gF.attributes.aL.needsUpdate=true}
// ---- la place du compagnon, en coordonnées d'écran : elle reste la même quelle que soit la vue
const PLACE={x:.74,y:-.8,h:.42},loin={x:0,y:0,p:0,cap:0,v:0},ss=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const fp=V(0,0,0);let T_=0,dern=0,fT=-9,oT=-9,jeu=null,t0=0,wg=0,tParle=-9,cParle='parle';
const A=pose(),B=pose();
// les jambes battent doucement, en opposition, les genoux avec un temps de retard
let vw=0;function vole(P,w,t){if(w<=0)return;fk(P);const X_=V(1,0,0),r=(n,a)=>rot(P,n,Q().setFromAxisAngle(X_,a*w));
 for(const[c,d]of[['Left',0],['Right',Math.PI]]){r(c+'UpLeg',.2*Math.sin(t*5.5+d));r(c+'Leg',.22*Math.sin(t*5.5+d-1.3));r(c+'Foot',.15*Math.sin(t*5.5+d-2.2))}r('Head',-.35);
 // bras le long du corps, dans l'axe du buste
 const bas=joint('Hips').clone().sub(joint('Neck')).normalize(),av=BUT.q;av.forEach((q,i)=>q.copy(P.q[i]));BUT.h.copy(P.h);fk(BUT);
 for(const[c,x]of[['Right',-1],['Left',1]]){const d=bas.clone().add(V(x*.2+.05*Math.sin(t*3.1+x*1.4),0,.07*Math.sin(t*2.3+x*2)));aim(BUT,c+'Arm',c+'ForeArm',d);aim(BUT,c+'ForeArm',c+'Hand',bas.clone().add(V(x*.08,0,0)));aim(BUT,c+'Hand',c+'HandMiddle1',bas)
  for(const n of['Arm','ForeArm','Hand'])P.q[BN[c+n]].slerp(BUT.q[BN[c+n]],w*.85)}}
// chevauchement et suite du mouvement : chaque os suit sa cible avec son propre ressort, les extrémités traînent et dépassent un peu
const RES=D.noms.map(n=>/Hand(Thumb|Index|Middle|Ring|Pinky)/.test(n)?[13,.8]:/Hand/.test(n)?[11.5,.66]:/ForeArm/.test(n)?[13,.7]:/Arm|Shoulder/.test(n)?[15,.76]:/Head|Neck/.test(n)?[12,.74]:/Leg|Foot|Toe/.test(n)?[24,.95]:[18,.9]),
 SQ=D.noms.map(()=>null),SV=D.noms.map(()=>[0,0,0,0]),SH=V(0,0,0);let SHv=null;
function ressort(P,dt){if(!SQ[0]){P.q.forEach((q,i)=>SQ[i]=q.clone());SH.copy(P.h);SHv=V(0,0,0);return}
 const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;
 for(let b=0;b<NB;b++){const q=SQ[b],c=P.q[b],v=SV[b],[w,z]=RES[b],s=q.dot(c)<0?-1:1,cib=[c.x*s,c.y*s,c.z*s,c.w*s],x=[q.x,q.y,q.z,q.w];
  for(let k=0;k<n;k++)for(let i=0;i<4;i++){v[i]+=(w*w*(cib[i]-x[i])-2*z*w*v[i])*h;x[i]+=v[i]*h}q.set(x[0],x[1],x[2],x[3]).normalize();c.copy(q)}
 for(let k=0;k<n;k++){SHv.addScaledVector(P.h.clone().sub(SH).multiplyScalar(400).addScaledVector(SHv,-32),h);SH.addScaledVector(SHv,h)}P.h.copy(SH)}
// jamais immobile : respiration, léger transfert d'appui, et l'élan contraire avant un geste
function vie(P,t){fk(P);const qa=(x,y,z,a)=>Q().setFromAxisAngle(V(x,y,z),a),s=Math.sin(t*1.65);rot(P,'Spine1',qa(1,0,0,-.014*s));rot(P,'Spine2',qa(1,0,0,-.018*s));rot(P,'Neck',qa(1,0,0,.022*s));
 for(const[c,x]of[['Left',1],['Right',-1]])rot(P,c+'Shoulder',qa(0,0,1,x*.022*s));rot(P,'Spine',qa(0,0,1,.02*Math.sin(t*.43)));rot(P,'Head',qa(0,1,0,.05*Math.sin(t*.31)+.03*Math.sin(t*.83)));
 const e=T_-t0;if(jeu=='tele'&&e<.34){const a=Math.sin(Math.PI*e/.34);rot(P,'Head',qa(1,0,0,-.16*a));rot(P,'Spine2',qa(0,1,0,.09*a));rot(P,'RightArm',qa(1,0,0,.22*a));rot(P,'RightForeArm',qa(0,0,1,-.14*a))}}
// à l'arrêt comme en vol, il flotte : jambes relâchées, pointes vers le bas
function flotte(P){fk(P);const qx=a=>Q().setFromAxisAngle(V(1,0,0),a),w=1-vw;
 if(!jeu||jeu=='tele'){rot(P,'RightUpLeg',qx(-.14));rot(P,'RightLeg',qx(.42));rot(P,'LeftLeg',qx(.1))}
 for(const c of['Left','Right']){const tibia=joint(c+'Foot').clone().sub(joint(c+'Leg')).normalize(),pied=joint(c+'ToeBase').clone().sub(joint(c+'Foot')).normalize(),av=pied.addScaledVector(tibia,-pied.dot(tibia)).normalize();
  aim(P,c+'Foot',c+'ToeBase',tibia.multiplyScalar(.87).addScaledVector(av,.5))}}
// torsion d'un os autour de son propre axe, par rapport au repos
function torsion(P,os,enfant){const axe=V(...REPOS[BN[enfant]]).normalize(),r=Q().fromArray(D.local[BN[os]][1]).invert().multiply(P.q[BN[os]]);if(r.w<0)r.set(-r.x,-r.y,-r.z,-r.w);return 2*Math.atan2(r.x*axe.x+r.y*axe.y+r.z*axe.z,r.w)}
const M1=new T.Matrix4(),M2=new T.Matrix4(),M3=new T.Matrix4();
// les captures de mouvement font tomber l'épaule dans l'aisselle : la clavicule est bornée après tous les calculs de pose,
// pour tous les mouvements à la fois, et le bras garde son orientation (la main ne bouge presque pas)
function epaules(P){const haut=Q().setFromRotationMatrix(IBM[BN.Spine2].clone().invert());
 for(const c of['Right','Left']){const s=BN[c+'Shoulder'],a=BN[c+'Arm'],liaison=Q().fromArray(D.local[s][1]),off=V(...D.local[a][0]),avant=P.q[s].clone(),
   angle=2*Math.acos(Math.min(1,Math.abs(avant.dot(liaison)))),borne=.05*Math.tanh(angle/.05),but=liaison.clone().slerp(avant,angle>1e-4?borne/angle:1),
   chute=q=>off.clone().applyQuaternion(q).sub(off.clone().applyQuaternion(liaison)).applyQuaternion(haut).y;
  if(chute(but)<-.012){const brut=but.clone();let bas=0,h=1;for(let i=0;i<14;i++){const m=(bas+h)/2;if(chute(liaison.clone().slerp(brut,m))<-.012)h=m;else bas=m}but.copy(liaison).slerp(brut,bas)}
  P.q[s].copy(but);P.q[a].premultiply(but.clone().invert().multiply(avant))}}
// aucun bras ne traverse le buste : les mouvements viennent d'un corps plus mince que ce sweat. Le buste est une ellipse aux coins pleins
// (mesurée sur le maillage : demi-largeur 17,3 cm, demi-profondeur 13,5 cm) ; on écarte du minimum nécessaire, après tout le reste
const BUSTE={a:.173,b:.135,z:.005,tol:.005},TM=new T.Matrix4(),tb=V(0,0,0);
function dedans(p,r){tb.copy(p).applyMatrix4(TM);const k=ss((tb.y-.78)/.12)*(1-ss((tb.y-1.25)/.15));if(!k)return 0;
 const a=(BUSTE.a+r)*k,b=(BUSTE.b+r)*k,n=Math.sqrt(Math.sqrt((tb.x/a)**4+((tb.z-BUSTE.z)/b)**4));return n<1?(1-n)*Math.min(a,b):0}
function degage(P){fk(P);TM.compose(GP[BN.Spine1],GQ[BN.Spine1],UN).multiply(IBM[BN.Spine1]).invert();
 const buste=GQ[BN.Spine1].clone().multiply(Q().setFromRotationMatrix(IBM[BN.Spine1])),avant=V(0,0,1).applyQuaternion(buste);
 for(const[c,sg]of[['Right',-1],['Left',1]]){const coude=()=>{const S=joint(c+'Arm'),E=joint(c+'ForeArm');return Math.max(dedans(S.clone().lerp(E,.75),.07),dedans(S.clone().lerp(E,.88),.068),dedans(E,.066))},
   bras=()=>{const E=joint(c+'ForeArm'),H=joint(c+'Hand');let m=0,ou=null;for(const s of[.3,.55,.8,1]){const p=E.clone().lerp(H,s),d=dedans(p,.046-.012*s);if(d>m){m=d;ou=p}}return[m,ou]},
   // plus petit angle qui suffit, trouvé par dichotomie : il varie sans à-coup d'une image à l'autre
   ecarte=(os,axe,penetre,max)=>{const b=BN[c+os],q0=P.q[b].clone(),essai=x=>{P.q[b].copy(q0);fk(P);rot(P,c+os,Q().setFromAxisAngle(axe,x));return penetre()};
    if(penetre()<=BUSTE.tol)return;let bas=0,h=max;if(essai(max)>BUSTE.tol)return;for(let i=0;i<12;i++){const m=(bas+h)/2;if(essai(m)>BUSTE.tol)bas=m;else h=m}essai(h)};
  ecarte('Arm',avant.clone().multiplyScalar(sg),coude,.6);
  const[m,ou]=bras();if(m>BUSTE.tol){const l=ou.clone().applyMatrix4(TM),n=V((l.x/BUSTE.a)**3/BUSTE.a,0,((l.z-BUSTE.z)/BUSTE.b)**3/BUSTE.b).normalize().applyQuaternion(buste),
    axe=joint(c+'Hand').clone().sub(joint(c+'ForeArm')).cross(n).normalize();ecarte('ForeArm',axe,()=>bras()[0],.9)}}}
function tranches(P){for(const[cote,c]of[[0,'Right'],[1,'Left']]){const ta=torsion(P,c+'Arm',c+'ForeArm'),tf=torsion(P,c+'ForeArm',c+'Hand'),th=torsion(P,c+'Hand',c+'HandMiddle1');
  for(const[seg,os,enfant]of[[0,c+'Arm',c+'ForeArm'],[1,c+'ForeArm',c+'Hand']]){const p=joint(os),axe=joint(enfant).clone().sub(p).normalize();
   for(let k=0;k<4;k++){const s=k/3,angle=seg?th*s*.85-tf*(1-s):-ta*(1-Math.min(1,s*1.35));
    M1.makeTranslation(p.x,p.y,p.z);M2.makeRotationAxis(axe,angle);M3.makeTranslation(-p.x,-p.y,-p.z);MAT[NB+cote*8+seg*4+k].copy(M1).multiply(M2).multiply(M3).multiply(MAT[BN[os]])}}}}
function anime(){const t=T_-t0;vw=0;lit(CL.repos,T_,A);wg=0;loin.x=loin.y=loin.p=loin.v=0;loin.cap=0;clac=0;U.uD.value=0;
 // parler avec les mains à chaque nouveau moment
 const tp=T_-tParle;if(!jeu&&tp<CL[cParle].duree){lit(CL[cParle],tp,B,false);mele(A,B,ss(tp/.45)*(1-ss((tp-CL[cParle].duree+.7)/.7)))}
 // arrive = instant où la caméra s'immobilise : rien ne réapparaît ni ne s'arrête avant
 if(jeu=='tele'){const ap=T_-arrive;wg=ss((t-.2)/.65)*(1-ss(ap<0?(t-2)/.2:(ap-.9)/.6));clac=ap<0?ss((t-1.15)/.07):1;
  if(t>1.18&&!faits.has('c')){faits.add('c');fC=T_}
  U.uD.value=t<1.42?0:ap<0?ss((t-1.42)/.45):1-ss(ap/.55);
  if(t>1.42&&!faits.has('d')){faits.add('d');fT=T_}if(ap>0&&!faits.has('a')){faits.add('a');fT=T_}
  if(ap>1.6)jeu=null}
 else if(jeu=='vol'){vole_(t)}}
// Trajectoire : départ et retour en polynômes de degré 5 (jerk minimal, Flash et Hogan 1985), croisière en ellipse,
// où la vitesse baisse d'elle-même dans les virages serrés. L'état est [écran x, écran y, profondeur]
const poly=(p0,v0,a0,p1,v1,a1,T)=>p0.map((p,i)=>{const d=p1[i]-p,T2=T*T;return[p,v0[i],a0[i]/2,(20*d-(8*v1[i]+12*v0[i])*T-(3*a0[i]-a1[i])*T2)/(2*T*T2),(-30*d+(14*v1[i]+16*v0[i])*T+(3*a0[i]-2*a1[i])*T2)/(2*T2*T2),(12*d-6*(v1[i]+v0[i])*T-(a0[i]-a1[i])*T2)/(2*T2*T2*T)]});
const lire=(c,t)=>({p:c.map(k=>k[0]+t*(k[1]+t*(k[2]+t*(k[3]+t*(k[4]+t*k[5]))))),v:c.map(k=>k[1]+t*(2*k[2]+t*(3*k[3]+t*(4*k[4]+t*5*k[5])))),a:c.map(k=>2*k[2]+t*(6*k[3]+t*(12*k[4]+t*20*k[5])))});
const W_=1.9,orbite=(u,s)=>{const c=Math.cos(W_*u),n=Math.sin(W_*u);return{p:[-s*(.02+.3*n),-.12+.1*(1-c),.85+.3*(c-1)*.5],v:[-s*.3*W_*c,.1*W_*n,-.15*W_*n],a:[s*.3*W_*W_*n,.1*W_*W_*c,-.15*W_*W_*c]}};
let vol=null;const maison=()=>({p:[PLACE.x,PLACE.y,0],v:[0,0,0],a:[0,0,0]});
function segment(phase,depuis,vers,T,t){vol={phase,t0:t,T,c:poly(depuis.p,depuis.v,depuis.a,vers.p,vers.v,vers.a,T),s:vol&&vol.s||(PLACE.x>0?1:-1),but:[vers.p[0],vers.p[1]]}}
function etatVol(t){const u=t-vol.t0;return vol.phase=='orbite'?orbite(u,vol.s):lire(vol.c,Math.min(u,vol.T))}
function vole_(t){const ap=T_-arrive;
 if(!vol){vol={s:PLACE.x>0?1:-1};const d=maison();d.v=[0,-.22,0];segment('aller',d,orbite(0,vol.s),1.7,t)}
 if(vol.phase=='aller'&&t-vol.t0>=vol.T){vol={phase:'orbite',t0:vol.t0+vol.T,s:vol.s}}
 // la caméra s'immobilise : il revient se poser ; si elle repart, il repart
 if(ap>=0&&vol.phase!='retour')segment('retour',etatVol(t),maison(),1.7,t);
 else if(ap<0&&vol.phase=='retour')segment('aller',etatVol(t),orbite(0,vol.s),1.3,t);
 const e=etatVol(t),m=cam.projectionMatrix.elements,vit=[e.v[0]/m[0],e.v[1]/m[5],-e.v[2]*.7],V_=Math.hypot(...vit);
 // au retour, la place a pu bouger depuis le départ de la courbe : on la rejoint en douceur, sans saut à la fin
 const suivi=vol.phase=='retour'?ss((t-vol.t0)/vol.T):0;
 loin.x=e.p[0]-PLACE.x+(suivi?(PLACE.x-vol.but[0])*suivi:0);loin.y=e.p[1]-PLACE.y+(suivi?(PLACE.y-vol.but[1])*suivi:0);loin.p=e.p[2];loin.vit=vit;loin.v=V_;
 // la posture découle de la vitesse : à plat quand il file, debout quand il freine
 let f=ss((V_-.04)/.2);if(vol.phase=='orbite')f=Math.max(f,.85);
 if(t<.5){lit(CL.saut,1.65,B,false);mele(A,B,.5*Math.sin(Math.PI*t/.5))}
 lit(CL.vol,.5+.37*f,B,false);mele(A,B,ss((t-.2)/.5)*f);vw=ss((t-.4)/.5)*f;
 if(vol.phase=='retour'&&t-vol.t0>=vol.T+.5){jeu=null;vol=null}}

// les textes posés sur la scène, et ceux que recouvre un rectangle [gauche, haut, droite, bas]
const TEXTES='#labs .lab>*,#card,#ctl>*,#sub,#head h1,#tech,#tools,#zoom';
const touche=([g,h,d,b])=>[...document.querySelectorAll(TEXTES)].filter(e=>{if(!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))return false;const r=e.getBoundingClientRect();return r.width&&r.right>g&&r.left<d&&r.bottom>h&&r.top<b}).length;
// le rectangle réellement occupé à l'écran : les articulations projetées, plus l'épaisseur du corps et des doigts
const pj=V(0,0,0);function boite(marge){const c=document.querySelector('canvas').getBoundingClientRect();let g=1e9,h=1e9,d=-1e9,b=-1e9;
 for(const q of GP){pj.copy(q).applyMatrix4(racine.matrixWorld).project(cam);const x=c.left+(pj.x+1)/2*c.width,y=c.top+(1-pj.y)/2*c.height;g=Math.min(g,x);d=Math.max(d,x);h=Math.min(h,y);b=Math.max(b,y)}
 const e=(b-h)*.07+marge;return[g-e,h-e,d+e,b+e]}
let libre=1,cache=false,tl=-9;
// combien d'étiquettes couvriraient le compagnon s'il se tenait à l'abscisse x
function gene(x){const c=document.querySelector('canvas').getBoundingClientRect(),g=c.left+(x-.15+1)/2*c.width,d=c.left+(x+.15+1)/2*c.width,h=c.top+(1-(PLACE.y+2*PLACE.h))/2*c.height,b=c.top+(1-PLACE.y)/2*c.height;
 return touche([g,h,d,b])}
// trois places possibles, par ordre de préférence : à droite, au bord droit en plus petit, à gauche
const GRAND=[[.76,.42],[.86,.36],[.9,.28]],ETROIT=[[.7,.24],[.74,.21],[.78,.18]],petit=matchMedia('(max-width:700px),(max-height:500px)');
let PLACES=petit.matches?ETROIT:GRAND,rang=0,vise=PLACES[0],tc=0;PLACE.x=vise[0];PLACE.h=vise[1];
petit.addEventListener('change',()=>{PLACES=petit.matches?ETROIT:GRAND;vise=PLACES[rang]});
// toujours à droite. Le choix se fait à l'arrivée d'un voyage ; pendant une section, il ne peut que se serrer vers le bord, jamais revenir
const choisirCote=()=>{let n=1e9;PLACES.forEach((p,i)=>{const g=gene(p[0]);if(g<n){n=g;rang=i}});vise=PLACES[rang]};
// sur un téléphone, les panneaux montent haut : il se pose juste au-dessus d'eux, et se fait plus petit s'il manque de place
let haut=1,assise=-.8,tp=-9;
function pose_sur_panneau(){if(!petit.matches){haut=1;assise=-.8;return}if(T_-tp<.2)return;tp=T_;const c=document.querySelector('canvas').getBoundingClientRect(),dessus=(sel,f,d)=>[...document.querySelectorAll(sel)].filter(e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height).reduce((m,r)=>f(m,r),d);
 const bas=dessus('#ctl>*,#sub',(m,r)=>Math.min(m,r.top),c.bottom-c.height*.1),titre=dessus('#head h1,#tech',(m,r)=>Math.max(m,r.bottom),c.top),libreH=Math.max(.16,Math.min(vise[1],(bas-titre)/c.height*.9));
 assise=Math.max(-.8,Math.min(1-2*(titre-c.top)/c.height-2*libreH,1-2*(bas-4-c.top)/c.height));haut=libreH/vise[1]}
function glisse(dt){pose_sur_panneau();if(!jeu&&!voyage.length&&(tc+=dt)>.5){tc=0;if(rang<PLACES.length-1&&gene(vise[0])>0&&gene(PLACES[rang+1][0])<gene(vise[0]))vise=PLACES[++rang]}const k=1-Math.exp(-3.5*dt);PLACE.x+=(vise[0]-PLACE.x)*k;PLACE.h+=(vise[1]*haut-PLACE.h)*k;PLACE.y+=(assise-PLACE.y)*k}
let arrive=-1e9,clac=0,fC=-9;
const faits=new Set(),joue=n=>{jeu=n;t0=T_;faits.clear();vol=null};
// ---- pose et placement, au moment du rendu : la caméra a fini de bouger
const ndc=(x,y,p)=>{const m=cam.projectionMatrix.elements,z=-p;return V((x*(-z)-m[8]*z)/m[0],(y*(-z)-m[9]*z)/m[5],z).applyMatrix4(cam.matrixWorld)};
let dernierRendu=-1,dt_=.016,pose_=false,lueur=0;const ori={cap:-.3,roulis:0,tangage:0};
const avantRendu=sc.onBeforeRender;sc.onBeforeRender=function(r,s,c,...a){avantRendu.call(this,r,s,c,...a);
 racine.visible=c===cam&&U.uD.value<.999;if(c!==cam||dernierRendu===T_)return;const dt=Math.min(.05,T_-dernierRendu);dernierRendu=T_;dt_=dt>0?dt:.016;
 const prof=Math.max(.35,cam.near*3),m5=cam.projectionMatrix.elements[5],ecranH=2*prof/m5,profondeur=prof*(1+loin.p*.9),haut=ecranH*PLACE.h;EC=haut/1.66;
 const p=ndc(PLACE.x+loin.x,PLACE.y+loin.y+.012*Math.sin(T_*1.6)*(1-loin.p),profondeur);
 const vl=loin.vit||[0,0,0],av=jeu=='vol'?ss((loin.v-.06)/.22):0,hh=Math.hypot(vl[0],vl[2]);
 const ecart=(a,b)=>((a-b+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI,capVise=-.3+ecart(Math.atan2(vl[0],vl[2]+1e-6),-.3)*av;
 const kc=1-Math.exp(-7*dt_),dc=ecart(capVise,ori.cap)*kc;ori.cap+=dc;
 const virage=Math.max(-.6,Math.min(.6,-dc/Math.max(dt_,.008)*loin.v*.9))*av;ori.roulis+=(virage-ori.roulis)*(1-Math.exp(-5*dt_));
 ori.tangage+=(-Math.atan2(vl[1],hh+.12)*.65*av-ori.tangage)*(1-Math.exp(-6*dt_));
 const q=cam.quaternion.clone().multiply(Q().setFromAxisAngle(V(0,1,0),ori.cap)).multiply(Q().setFromAxisAngle(V(1,0,0),ori.tangage)).multiply(Q().setFromAxisAngle(V(0,0,1),ori.roulis));
 const hanche=p.clone().add(V(0,.92*EC,0).applyQuaternion(cam.quaternion));racine.quaternion.copy(q);racine.position.copy(hanche).sub(V(0,.92*EC,0).applyQuaternion(q));racine.scale.setScalar(EC);racine.updateMatrixWorld(true);
 U.uPx.value=Math.max(.6,r.domElement.height*PLACE.h/640/(1+loin.p*.9));
 const vis=1-U.uD.value,haut_=(f)=>p.clone().add(V(0,1,0).applyQuaternion(cam.quaternion).multiplyScalar(haut*f/(1+0)));
 fp.copy(haut_(.55));
 bout.position.copy(joint('RightHandThumb4')).add(joint('RightHandMiddle2')).multiplyScalar(.5).applyMatrix4(racine.matrixWorld);const cl=Math.max(0,1-(T_-fC)/.3);bout.scale.setScalar(haut*(.03+.3*cl));bout.material.opacity=(ss((wg-.75)/.25)*.25+cl*.9)*vis;
 flash.position.copy(fp);const f=Math.max(0,1-(T_-fT)/.3);flash.material.opacity=f*.38;flash.scale.setScalar(haut*(.35+.7*(1-f)));
 const sol=ndc(PLACE.x,PLACE.y-.1,prof);for(const o of[anneau,onde]){o.position.copy(sol);o.quaternion.copy(cam.quaternion).multiply(Q().setFromAxisAngle(V(1,0,0),-1.33))}
 // les cercles suivent les pieds, pas une horloge : ils sont là quand il est posé, l'onde part à l'instant où il touche ou quitte sa place
 const ecartSol=Math.hypot(loin.x,loin.y,loin.p),pose=U.uD.value<.13&&ecartSol<(pose_?.045:.018);if(pose!==pose_){pose_=pose;oT=T_}
 lueur+=((pose?1:0)-lueur)*(1-Math.exp(-18*dt_));anneau.scale.setScalar(haut*.62);anneau.material.opacity=.3*lueur;const k=(T_-oT)/.8;onde.scale.setScalar(haut*(.3+Math.max(0,Math.min(1,k))*.5));onde.material.opacity=k<1?(1-k)*.8:0;
 electricite(dt>0?dt:.016);poseTete(r,vis,dt>0?dt:.016);
 // étiquettes toujours lisibles : derrière l'une d'elles, il s'atténue vite, et ne reprend son éclat que la voie franchement libre
 if(T_-tl>.06){tl=T_;cache=touche(boite(cache?28:8))>0}
 libre+=((cache?.6:1)-libre)*(1-Math.exp(-(cache?22:4)*dt_));U.uA.value=libre;
 for(const o of[anneau,onde,flash,bout])o.material.opacity*=libre;
 foudre.visible=plasma.visible=libre>.5};
function image(ms){requestAnimationFrame(image);const dt=Math.min(.05,(ms-dern)/1000||0);dern=ms;T_+=dt;U.uT.value=T_;
 glisse(dt);anime();vie(A,T_);vole(A,vw,T_);fk(A);geste(A,wg,clac);flotte(A);ressort(A,dt);epaules(A);degage(A);fk(A);for(let b=0;b<NB;b++)MAT[b].compose(GP[b],GQ[b],UN).multiply(IBM[b]);
 tranches(A);
 U.uG.value=wg;arcs.visible=!calm;masque.visible=U.uD.value<.04;aspect();
 if(T_-arcT>.09){arcT=T_;arcsNeufs()}}
requestAnimationFrame(image);
// ---- la caméra : on prend de la hauteur et du recul, puis on descend droit sur la zone expliquée
const direct=setView,cle=v=>[v.st,v.x||0,v.z||0,v.r,v.az,v.el].join();let derniere=null,derCle='',voyage=[];
const apres=(s,f)=>voyage.push(setTimeout(f,s*1000));
const stop=()=>{arrive=T_+1.85;apres(1.6,()=>{choisirCote()});apres(1.85,()=>{voyage=[]})};
setView=v=>{const k=cle(v);
 if(calm){derniere=v;derCle=k;return direct(v)}
 if(!derniere){derniere=v;voyage=[];derCle=k;
  // premier écran : il arrive comme au bout d'une téléportation
  jeu='tele';t0=T_-2;faits.clear();faits.add('c').add('d');arrive=T_+1.2;U.uD.value=1;return direct(v)}
 if(k===derCle){if(!voyage.length)direct(v);derniere=v;cParle=cParle=='parle'?'mains':'parle';tParle=T_;return}
 const a=derniere;derniere=v;derCle=k;const enCours=voyage.length>0;voyage.forEach(clearTimeout);voyage=[];
 const ecart=a.st!==v.st?1e9:Math.hypot((v.x||0)-(a.x||0),(v.z||0)-(a.z||0))+Math.abs(v.r-a.r)*.6;
 if(ecart<6){cParle=cParle=='parle'?'mains':'parle';tParle=T_;direct(v);if(enCours)stop();return}
 const haut=(b,o)=>({...b,...o,el:Math.max(.78,b.el),r:Math.min(130,Math.max(a.r,v.r)*1.75)});
 const e=T_-t0,memeMonde=a.st===v.st;arrive=1e9;
 if(memeMonde&&jeu!=='tele'){const deja=jeu==='vol'&&e<1e3;if(!deja)joue('vol');
  apres(deja?0:.95,()=>direct(haut(v,{x:((a.x||0)+(v.x||0))/2,z:((a.z||0)+(v.z||0))/2,az:(a.az+v.az)/2})));apres(deja?1.3:2.3,()=>{direct(v);stop()})}
 else{const parti=jeu==='tele'&&U.uD.value>.9;if(!parti)joue('tele');const d=parti?0:1.8;
  if(memeMonde){apres(d,()=>direct(haut(v,{})));apres(d+1.4,()=>{direct(v);stop()})}
  else{apres(d,()=>direct(haut(a,{})));apres(d+1.1,()=>direct(haut(v,{})));apres(d+2.3,()=>{direct(v);stop()})}}};
})();
