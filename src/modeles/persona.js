// Fabrique persona.json à partir d'un personnage animé (GLB, squelette Mixamo). macOS : la réduction d'image passe par sips.
//   node src/modeles/persona.js <fichier.glb>
// La texture n'est pas publiée : seule une luminosité par sommet est gardée.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),ici=__dirname,os=require('os');
const b=fs.readFileSync(process.argv[2]),n=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+n)),bin=b.slice(28+n);
const TA={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function acc(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],T=TA[a.componentType],nc=NC[a.type],pas=v.byteStride||nc*T.BYTES_PER_ELEMENT,deb=(v.byteOffset||0)+(a.byteOffset||0),o=new T(a.count*nc),dv=new DataView(bin.buffer,bin.byteOffset);
 const lit={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];for(let k=0;k<a.count;k++)for(let c=0;c<nc;c++)o[k*nc+c]=dv[lit](deb+k*pas+c*T.BYTES_PER_ELEMENT,true);return o}
const prim=j.meshes[0].primitives[0],A=prim.attributes,P=acc(A.POSITION),N=acc(A.NORMAL),UV=acc(A.TEXCOORD_0),J=acc(A.JOINTS_0),W=acc(A.WEIGHTS_0),I=acc(prim.indices),skin=j.skins[0],noms=skin.joints.map(i=>j.nodes[i].name.replace('mixamorig:','')),NB=noms.length;
const nv=P.length/3,wMax=W instanceof Float32Array?1:W instanceof Uint16Array?65535:255;
// ---- matrices (colonnes, comme glTF)
const mul=(a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const trs=(t,q,s)=>{const[x,y,z,w]=q,[a,bb,c]=s;return[(1-2*(y*y+z*z))*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0,2*(x*y-z*w)*bb,(1-2*(x*x+z*z))*bb,2*(y*z+x*w)*bb,0,2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*(x*x+y*y))*c,0,t[0],t[1],t[2],1]};
const parent={};j.nodes.forEach((x,i)=>(x.children||[]).forEach(c=>parent[c]=i));
const IBM=acc(skin.inverseBindMatrices),ibm=i=>Array.from(IBM.slice(i*16,i*16+16));
// position de repos d'une articulation = inverse de la matrice de liaison, appliquée à l'origine
const rest=skin.joints.map((_,i)=>{const m=ibm(i),R=[[m[0],m[4],m[8]],[m[1],m[5],m[9]],[m[2],m[6],m[10]]],t=[m[12],m[13],m[14]],s=R[0].reduce((x,v)=>x+v*v,0);return[0,1,2].map(c=>-(R[0][c]*t[0]+R[1][c]*t[1]+R[2][c]*t[2])/s)});
// rotations locales des os et position des hanches, image par image : le mélange se fait ensuite os par os
function clip(nom,ips=30){const an=j.animations.find(a=>a.name===nom);if(!an)throw new Error('animation absente : '+nom);const pistes={};let duree=0;for(const c of an.channels){const s=an.samplers[c.sampler],t=acc(s.input),v=acc(s.output);(pistes[c.target.node]=pistes[c.target.node]||{})[c.target.path]={t,v};duree=Math.max(duree,t[t.length-1])}
 const lire=(p,temps,def,quat)=>{if(!p)return def;const nc=def.length,{t,v}=p;let k=0;while(k<t.length-2&&t[k+1]<temps)k++;const u=t.length>1?Math.max(0,Math.min(1,(temps-t[k])/(t[k+1]-t[k]||1))):0,a=[...v.slice(k*nc,k*nc+nc)],bb=t.length>1?[...v.slice((k+1)*nc,(k+2)*nc)]:a;if(quat&&a.reduce((s,x,i)=>s+x*bb[i],0)<0)bb.forEach((x,i)=>bb[i]=-x);const o=a.map((x,i)=>x+(bb[i]-x)*u);if(quat){const l=Math.hypot(...o);return o.map(x=>x/l)}return o};
 const nf=Math.max(2,Math.round(duree*ips)),q=new Float32Array(nf*NB*4),h=new Float32Array(nf*3),ih=noms.indexOf('Hips');
 for(let f=0;f<nf;f++){const temps=f/(nf-1)*duree;skin.joints.forEach((nd,i)=>{const x=j.nodes[nd],p=pistes[nd]||{};q.set(lire(p.rotation,temps,x.rotation||[0,0,0,1],true),(f*NB+i)*4);if(i===ih)h.set(lire(p.translation,temps,x.translation),f*3)})}
 return{nf,ips,duree,q:Buffer.from(q.buffer).toString('base64'),h:Buffer.from(h.buffer).toString('base64')}}
const ANAT={epaule:[.178,1.318],coude:.5};
// ---- anatomie des bras : le pivot d'épaule du modèle est à hauteur d'aisselle, on le remonte et on place le coude
const wf=Float32Array.from(W,x=>x/wMax),JI=Uint8Array.from(J);let corriges=0;
const ib=skin.joints.map((_,i)=>ibm(i)),loc=skin.joints.map(nd=>[[...(j.nodes[nd].translation||[0,0,0])],j.nodes[nd].rotation||[0,0,0,1]]),lin=(i,v)=>{const m=ib[i];return[0,1,2].map(r=>m[r]*v[0]+m[4+r]*v[1]+m[8+r]*v[2])},moins=(a,b)=>a.map((x,k)=>x-b[k]);
const BRAS={},AV=new Float32Array(nv);
for(const[c,sg]of[['Left',1],['Right',-1]]){const s=noms.indexOf(c+'Shoulder'),a=noms.indexOf(c+'Arm'),f=noms.indexOf(c+'ForeArm'),h=noms.indexOf(c+'Hand'),
 A=[sg*ANAT.epaule[0],ANAT.epaule[1],rest[a][2]],Wr=[...rest[h]],E=A.map((x,k)=>x+(Wr[k]-x)*ANAT.coude);E[2]=rest[f][2];
 loc[a][0]=lin(s,moins(A,rest[s]));loc[f][0]=lin(a,moins(E,A));loc[h][0]=lin(f,moins(Wr,E));
 for(const[i,J_]of[[a,A],[f,E]]){const t=lin(i,J_);ib[i][12]=-t[0];ib[i][13]=-t[1];ib[i][14]=-t[2];rest[i]=J_}
 BRAS[sg]={s,a,f,h,A,E,Wr}}
// ---- poids des bras recalculés d'après la forme : la ligne qui sépare la manche du buste, puis la distance le long du bras
{const SEP=[[1.46,.15],[1.32,.172],[1.22,.18],[1.05,.183],[.95,.21],[.55,.235]],sep=y=>{if(y>=SEP[0][0])return SEP[0][1];for(let k=1;k<SEP.length;k++)if(y>=SEP[k][0]){const[y0,x0]=SEP[k-1],[y1,x1]=SEP[k];return x1+(x0-x1)*(y-y1)/(y0-y1)}return SEP.at(-1)[1]};
 const ss=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)},bras=new Set(noms.map((n,i)=>/^(Left|Right)(Arm|ForeArm|Hand)/.test(n)?i:-1).filter(i=>i>=0)),
  haut=['Spine2','Spine1','Spine','Hips'].map(n=>[noms.indexOf(n),rest[noms.indexOf(n)][1]]);
 for(let v=0;v<nv;v++){const p=[P[v*3],P[v*3+1],P[v*3+2]],y=p[1],w=[0,1,2,3].map(k=>[JI[v*4+k],wf[v*4+k]]).filter(q=>q[1]>0),avant=w.reduce((s,q)=>s+(bras.has(q[0])?q[1]:0),0);
  if(y<.55)continue;const demi=.012+.05*ss(1.2,1.34,y),d0=ss(-demi,demi,Math.abs(p[0])-sep(y))*(1-ss(1.42,1.47,y)),a=y<1.27?(d0<.5?0:1):d0;AV[v]=a;if(a<=0&&avant<=0)continue;corriges++;
  const B=BRAS[p[0]>0?1:-1],tronc=w.filter(q=>!bras.has(q[0])),st=tronc.reduce((s,q)=>s+q[1],0),out=new Map(),plus=(i,x)=>x>0&&out.set(i,(out.get(i)||0)+x);
  if(st>.02)tronc.forEach(q=>plus(q[0],q[1]/st*(1-a)));else plus(y>1.36?B.s:(haut.find(h=>y>h[1])||haut[3])[0],1-a);
  if(a>0){const long=(x,z)=>{const d=moins(z,x),L=Math.hypot(...d);return[d.map(q=>q/L),L]},[u1,L1]=long(B.A,B.E),[u2,L2]=long(B.E,B.Wr),dot=(x,z)=>x.reduce((s,q,k)=>s+q*z[k],0),
     t1=dot(moins(p,B.A),u1),t2=dot(moins(p,B.E),u2),s=t2>0&&t1>L1*.7?L1+t2:Math.min(t1,L1+Math.min(0,t2)),
     main=w.filter(q=>noms[q[0]].includes('Hand')),sm=Math.min(1,main.reduce((x,q)=>x+q[1],0));
   if(s>L1+L2-.06&&sm>.02){main.forEach(q=>plus(q[0],a*q[1]));plus(B.f,a*(1-sm))}else{const k=ss(L1-.04,L1+.04,s);plus(B.a,a*(1-k));plus(B.f,a*k)}}
  const l=[...out].sort((x,z)=>z[1]-x[1]).slice(0,4),tot=l.reduce((s,q)=>s+q[1],0);for(let k=0;k<4;k++){JI[v*4+k]=l[k]?l[k][0]:0;wf[v*4+k]=l[k]?l[k][1]/tot:0}}}
console.log('épaule',ANAT.epaule,'; bras',Math.hypot(...moins(BRAS[1].E,BRAS[1].A)).toFixed(3),'m ; avant-bras',Math.hypot(...moins(BRAS[1].Wr,BRAS[1].E)).toFixed(3),'m');
// La manche du modèle est soudée au buste : les triangles qui les relient sous l'aisselle s'étirent en ailes, on les retire
const PART=new Float32Array(nv);for(let v=0;v<nv;v++)for(let k=0;k<4;k++)if(/^(Left|Right)(Arm|ForeArm|Hand)/.test(noms[JI[v*4+k]]))PART[v]+=wf[v*4+k];
// au-dessus de SOUS, les triangles sont gardés : les retirer ouvrait des fentes à l'épaule
const SOUS=1.2;const pont=(a,b)=>Math.abs(PART[a]-PART[b])>.45&&(P[a*3+1]+P[b*3+1])/2<SOUS;
const IC=[];let coupes=0;for(let k=0;k<I.length;k+=3){const s=[I[k],I[k+1],I[k+2]],a=s.map(v=>AV[v]),y=s.reduce((x,v)=>x+P[v*3+1],0)/3;if(Math.max(...a)-Math.min(...a)>.6&&y<SOUS&&y>.6||(pont(s[0],s[1])||pont(s[1],s[2])||pont(s[0],s[2]))){coupes++;continue}IC.push(...s)}
console.log('triangles de soudure retirés',coupes);
// ---- réseau : un point par petite cellule du maillage, les arêtes viennent des triangles
const CEL=.015,cle=new Map(),rep=new Int32Array(nv),reps=[];for(let i=0;i<nv;i++){const k=[0,1,2].map(c=>Math.round(P[i*3+c]/CEL)).join()+(PART[i]>.5?'b':'');if(!cle.has(k)){cle.set(k,reps.length);reps.push(i)}rep[i]=cle.get(k)}
const vus=new Set(),ar=[];for(let t=0;t<IC.length;t+=3)for(const[x,y]of[[0,1],[1,2],[2,0]]){let a=rep[IC[t+x]],c=rep[IC[t+y]];if(a===c||pont(IC[t+x],IC[t+y]))continue;if(a>c)[a,c]=[c,a];const k=a*65536+c;if(!vus.has(k)){vus.add(k);ar.push(a,c)}}
const b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
const prend=(src,nc,T,f=x=>x)=>{const o=new T(reps.length*nc);reps.forEach((v,i)=>{for(let c=0;c<nc;c++)o[i*nc+c]=f(src[v*nc+c])});return o};
// ---- luminosité de la texture, lue à chaque sommet
const tx=j.textures[j.materials[0].pbrMetallicRoughness.baseColorTexture.index],img=j.images[tx.source],bv=j.bufferViews[img.bufferView],dos=fs.mkdtempSync(path.join(os.tmpdir(),'persona-')),tmp=path.join(dos,'t'),out=path.join(dos,'t.bmp');
fs.writeFileSync(tmp,bin.slice(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength));execFileSync('sips',['-s','format','bmp','-Z','512',tmp,'--out',out],{stdio:'ignore'});
const bmp=fs.readFileSync(out);fs.rmSync(dos,{recursive:true});
const deb=bmp.readUInt32LE(10),L_=bmp.readInt32LE(18),H_=bmp.readInt32LE(22),oct=bmp.readUInt16LE(28)/8,ligne=Math.ceil(L_*oct/4)*4,lum=new Uint8Array(nv);
for(let v=0;v<nv;v++){const x=Math.min(L_-1,Math.max(0,UV[v*2]*L_|0)),y=Math.min(Math.abs(H_)-1,Math.max(0,UV[v*2+1]*Math.abs(H_)|0)),o=deb+(H_>0?H_-1-y:y)*ligne+x*oct;lum[v]=Math.round(.114*bmp[o]+.587*bmp[o+1]+.299*bmp[o+2])}
// ---- torsion étalée : chaque segment du bras est découpé en 4 tranches, la peau ne se tord plus sur une seule articulation
{const T0=noms.length;for(let v=0;v<nv;v++){const p=[P[v*3],P[v*3+1],P[v*3+2]],out=new Map(),plus=(i,x)=>x>0&&out.set(i,(out.get(i)||0)+x);
  for(let k=0;k<4;k++){const i=JI[v*4+k],w=wf[v*4+k];if(!w)continue;let fait=false;
   for(const[cote,sg]of[[0,-1],[1,1]]){const B=BRAS[sg];for(const[seg,os,a,b]of[[0,B.a,B.A,B.E],[1,B.f,B.E,B.Wr]])if(i===os){const d=moins(b,a),s=Math.max(0,Math.min(1,moins(p,a).reduce((x,q,n)=>x+q*d[n],0)/d.reduce((x,q)=>x+q*q,0)))*3,n0=Math.min(2,Math.floor(s)),u=s-n0,base=T0+cote*8+seg*4;plus(base+n0,w*(1-u));plus(base+n0+1,w*u);fait=true}}
   if(!fait)plus(i,w)}
  const l=[...out].sort((x,z)=>z[1]-x[1]).slice(0,4),tot=l.reduce((s,q)=>s+q[1],0);for(let k=0;k<4;k++){JI[v*4+k]=l[k]?l[k][0]:0;wf[v*4+k]=l[k]?l[k][1]/tot:0}}}
const data={noms,rest,ibm:b64(Float32Array.from(ib.flat())),local:loc,parents:skin.joints.map(nd=>skin.joints.indexOf(parent[nd])),
 m:{p:b64(P),n:b64(N),l:b64(lum),j:b64(JI),w:b64(wf),i:b64(Uint16Array.from(IC))},
 net:{p:b64(prend(P,3,Float32Array)),n:b64(prend(N,3,Float32Array)),l:b64(prend(lum,1,Uint8Array)),j:b64(prend(JI,4,Uint8Array)),w:b64(prend(wf,4,Float32Array)),e:b64(Uint16Array.from(ar))},
 clips:{repos:clip('Idle_3'),parle:clip('Talk_with_Right_Hand_Open'),mains:clip('Talk_with_Hands_Open'),saut:clip('Jumping_Down'),vol:clip('Dive_Down_and_Land')}};
const json=JSON.stringify(data);fs.writeFileSync(path.join(ici,'persona.json'),json);
console.log('persona.json',(json.length/1e6).toFixed(1),'Mo ; réseau',reps.length,'points,',ar.length/2,'arêtes ; surface',nv,'sommets');
