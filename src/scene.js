function scene(){
// Matière à squelette : chaque corps est animé sur la carte graphique, os lus dans une texture
const unpack=buf=>{const n=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o=4+n,TA={i2:Int16Array,i1:Int8Array,u1:Uint8Array,u2:Uint16Array,u4:Uint32Array,f4:Float32Array},g=a=>new TA[a[2]](buf.slice(o+a[0],o+a[0]+a[1]*TA[a[2]].BYTES_PER_ELEMENT));return h.m.map(m=>{const T=THREE,geo=q=>{const e=new T.BufferGeometry(),A=(k,a,s,nz)=>e.setAttribute(k,new T.BufferAttribute(g(a),s,nz));A('position',q.p,4,true);A('normal',q.n,4,true);A('aC',q.c,4,true);A('aB',q.b,4,false);A('aW',q.w,4,true);e.setIndex(new T.BufferAttribute(g(q.i),1));e.boundingSphere=new T.Sphere(new T.Vector3(),9);return e};
 const f=g(m.a.m),px=new Float32Array(m.a.f*m.a.b*12);px.set(f);const t=new T.DataTexture(px,m.a.b*3,m.a.f,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return{...m,geo:{hi:geo(m.hi),lo:geo(m.lo)},tex:t,F:m.a.f}})};
const SKV=`attribute vec4 aC,aB,aW;attribute vec4 aP;varying float vHot;varying vec3 vTint;attribute vec3 aT;uniform sampler2D uA;uniform vec2 uN;varying vec4 vC;varying vec3 vO;
mat4 boneF(float b,float f){int x=int(b+.5)*3,y=int(f);vec4 a=texelFetch(uA,ivec2(x,y),0),c=texelFetch(uA,ivec2(x+1,y),0),d=texelFetch(uA,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
mat4 boneM(float b){float p=fract(aP.x)*uN.y,f=floor(p);return boneF(b,mod(f,uN.y))*(1.-p+f)+boneF(b,mod(f+1.,uN.y))*(p-f);}
mat4 skinM(){mat4 m=boneM(aB.x)*aW.x;if(aW.y>.01)m+=boneM(aB.y)*aW.y;if(aW.z>.01)m+=boneM(aB.z)*aW.z;if(aW.w>.01)m+=boneM(aB.w)*aW.w;return m;}
`;
 const T=THREE,cv=$('gl'),R=new T.WebGLRenderer({canvas:cv,powerPreference:'high-performance'});
 R.toneMapping=T.NoToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.info.autoReset=false;
 const sc=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.5,320),V=(x,y,z)=>new T.Vector3(x,y,z),C=h=>new T.Color(h);
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 // Uniformes partagés par toutes les matières
 const U={uE:{value:0},uT:{value:0},uQ:{value:0},uR:{value:null},uRM:{value:new T.Matrix4()},uRS:{value:1}};
 {const e=new T.Scene();e.background=new T.Color(0x0a0f1c);const p=(x,y,z,w,h,c,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:C(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
  p(0,9,2,9,6,'#c6d6ff',3);p(-9,3,-5,3,9,'#7fa4ff',4);p(9,2,-4,2,8,'#ffb27a',3);p(5,3,9,5,3,'#ffe6cc',1.2);
  sc.environment=new T.PMREMGenerator(R).fromScene(e,.03).texture}

 /* ===== 2. Textures PBR procédurales : couleur, relief (normal map) et rugosité calculés d'une même hauteur ===== */
 const N=256,noise=f=>{const g=Float32Array.from({length:f*f},rnd),s=t=>t*t*(3-2*t);return(x,y)=>{const X=x*f/N,Y=y*f/N,i=Math.floor(X),j=Math.floor(Y),u=s(X-i),v=s(Y-j),q=(a,b)=>g[(b%f)*f+a%f];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v}};
 const pbr=(fn,k)=>{const h=new Float32Array(N*N),mk=()=>new Uint8Array(N*N*4),a=mk(),n=mk(),r=mk();
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,q=fn(x,y);h[i]=q[0];for(let c=0;c<3;c++)a[i*4+c]=clamp(q[1][c],0,255);r[i*4]=r[i*4+1]=r[i*4+2]=clamp(q[2]*255,0,255);a[i*4+3]=r[i*4+3]=255}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,dx=(h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N])*k,dy=(h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x])*k,l=1/Math.hypot(dx,dy,1);n[i*4]=(-dx*l*.5+.5)*255;n[i*4+1]=(-dy*l*.5+.5)*255;n[i*4+2]=(l*.5+.5)*255;n[i*4+3]=255}
  const tx=(d,s)=>{const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;if(s)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t};
  return{map:tx(a,1),normalMap:tx(n),roughnessMap:tx(r)}};
 const n4=noise(4),n9=noise(9),n32=noise(32),n128=noise(128),nS=noise(256),g3=(v,t=[1,1,1])=>t.map(q=>v*q);
 const TX={
  eau:pbr((x,y)=>{const w=n4(x,y)*.6+n9(x,y)*.4,a=1-Math.abs(n9(x,y)*2-1),b=1-Math.abs(n32(x,y)*2-1);return[a*1.5+b*.75+n128(x,y)*.1,g3(20+7*w,[.72,1,1.22]),.07+.12*w]},1.5),
  terre:pbr((x,y)=>{const f=nS(x,y),a=n32(x,y),b=n128(x,y),c=n9(x,y);return[f*.7+b*1.1+a*1.2,g3(118+f*62+b*44+c*40),.86+f*.14]},1.7),
  feuille:pbr((x,y)=>[n32(x,y)+nS(x,y)*.3,g3(190+n32(x,y)*50),.75],1),
  beton:pbr((x,y)=>{const j=Math.min(x%64,64-x%64,y%64,64-y%64)<1.5?1:0,f=nS(x,y);return[n32(x,y)*.4+f*.25-j*1.4,g3(150+n9(x,y)*40+f*22-j*60,[1,1,1.03]),.62+n32(x,y)*.25]},1.6),
  facade:pbr((x,y)=>{const j=x%32<2||y%64<2?1:0,f=nS(x,y);return[-j*1.2+f*.18,g3(120+n9(x,y)*50+f*14-j*45,[.96,1,1.1]),.5+n32(x,y)*.3]},1.7),
  metal:pbr((x,y)=>{const b=nS(x,(y*.06)|0),j=x%128<2||y%128<2?1:0,v=Math.hypot(x%64-8,y%64-8)<2.6?1:0;return[b*.16-j*1.3+v,g3(165+b*40-j*80),.25+b*.22+n9(x,y)*.18]},1.5),
  sable:pbr((x,y)=>{const f=nS(x,y),a=n32(x,y);return[f*.8+a*1.6+n9(x,y)*2,g3(170+f*50+a*24,[1,.87,.68]),.85+f*.15]},1.6)};
 // Toute matière passe par ici : textures projetées à l'échelle du monde, puis passe « lumière seule » pour le bloom
 let kid=0;const patch=(m,o={})=>{const id='k'+kid++;m.customProgramCacheKey=()=>id;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uS:{value:o.scale||.2}},o.uniforms);
   s.vertexShader='uniform float uS,uT;varying vec3 vWP;'+(o.vh||'')+'\n'+(o.vx?o.vx(s.vertexShader):s.vertexShader).replace('#include <uv_vertex>',`#include <uv_vertex>
#ifdef USE_INSTANCING
 mat4 wM=modelMatrix*instanceMatrix;
#else
 mat4 wM=modelMatrix;
#endif
 vWP=(wM*vec4(position,1.)).xyz;vec3 wn=abs(normalize(mat3(wM)*normal));vec2 wu=(wn.y>.6?vWP.xz:wn.x>wn.z?vWP.zy:vWP.xy)*uS;
#ifdef USE_MAP
 vMapUv=wu;
#endif
#ifdef USE_NORMALMAP
 vNormalMapUv=wu;
#endif
#ifdef USE_ROUGHNESSMAP
 vRoughnessMapUv=wu;
#endif
${o.vs||''}`);
   let f='uniform float uE,uQ,uRS,uT;uniform sampler2D uR;uniform mat4 uRM;varying vec3 vWP;'+(o.fh||'')+'\n'+s.fragmentShader;
   if(o.fm)f=f.replace('#include <map_fragment>','#include <map_fragment>\n'+o.fm);if(o.fr)f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+o.fr);if(o.fe)f=f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+o.fe);
   s.fragmentShader=f.replace('#include <opaque_fragment>',(o.fo||'')+'\noutgoingLight=mix(outgoingLight,totalEmissiveRadiance,uE);\n#include <opaque_fragment>\nvec3 sC=gl_FragColor.rgb;gl_FragColor.rgb=vec3(sC.r>0.&&sC.r<60.?sC.r:sC.r>=60.?60.:0.,sC.g>0.&&sC.g<60.?sC.g:sC.g>=60.?60.:0.,sC.b>0.&&sC.b<60.?sC.b:sC.b>=60.?60.:0.);').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif(!(dot(vNormal,vNormal)>.0004)){normal=normalize(vViewPosition);nonPerturbedNormal=normal;}')};return m};
 const M=(c,r,m=0,tx,o={})=>{const {scale,...p}=o;return patch(new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMapIntensity:.7,...(tx?TX[tx]:{}),...p}),{scale})};
 // Matière lumineuse : la couleur d'instance est la lumière émise
 const glowM=()=>patch(new T.MeshStandardMaterial({color:'#fff',roughness:.35,metalness:.1,envMapIntensity:.5}),{fe:'totalEmissiveRadiance+=diffuseColor.rgb;diffuseColor.rgb=vec3(.05,.055,.07);'});
 const lampM=(c,k)=>M('#111',.4,0,null,{emissive:c,emissiveIntensity:k});
 const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
 const box=(w,h,d)=>new T.BoxGeometry(w,h,d).translate(0,h/2,0),cyl=(a,b,h,n=28)=>new T.CylinderGeometry(a,b,h,n).translate(0,h/2,0);
 const merge=gs=>{const P=[],Q=[];gs.forEach(g=>{g=g.index?g.toNonIndexed():g;P.push(...g.attributes.position.array);Q.push(...g.attributes.normal.array)});const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(Q,3));o.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));return o};
 const ball=(x,y,z,a,b,c)=>new T.SphereGeometry(1,14,10).scale(a,b,c).translate(x,y,z);
 const rod=(a,b,r0,r1,n=6)=>{const d=b.clone().sub(a),g=new T.CylinderGeometry(r1,r0,d.length(),n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));g.translate(...a.clone().add(b).multiplyScalar(.5).toArray());return g};
 const O=new T.Object3D(),cc=C('#000'),orange=C('#ff6b3d'),warm=C('#ffb870'),blue=C('#69b4ff'),violet=C('#b48bff'),red=C('#ff2a1a'),white=C('#fff');
 const beton=M('#a9adb6',.8,0,'beton',{scale:.25}),metal=M('#9aa1ad',.6,.85,'metal',{scale:.35}),sombre=M('#4b515c',.7,.5,'metal',{scale:.3}),peint=M('#ff6b3d',.5,.2);
 const groups=['city','trail','gal','two','hook'].reduce((o,k)=>(o[k]=new T.Group(),sc.add(o[k]),o),{});
 groups.trail.position.x=-140;groups.gal.position.z=-140;groups.two.position.z=140;groups.hook.position.x=140;

 /* ===== Nature : relief, rochers, arbres, herbes ===== */
 const fbm=(x,z)=>n9((x+300)*3,(z+300)*3)*.55+n32((x+300)*3,(z+300)*3)*.3+n128((x+300)*3,(z+300)*3)*.15;
 const rockG=[1,2,3].map(k=>{seed=k*97;const g=new T.IcosahedronGeometry(1,3),a=g.attributes.position,q=V(0,0,0),cu=[...Array(9)].map(()=>[V(rnd()-.5,rnd()-.5,rnd()-.5).normalize(),.55+rnd()*.35]);for(let i=0;i<a.count;i++){q.fromBufferAttribute(a,i).normalize();let r=1;for(const[n,h]of cu)r=Math.min(r,h/Math.max(.02,q.dot(n)));const b=fbm(q.x*9+k*20,q.y*9+q.z*13);r=Math.min(r,1)*(.88+b*.26);a.setXYZ(i,q.x*r,q.y*r*.72,q.z*r*.9)}g.computeVertexNormals();return g});
 // Instances libres : position, rotation, échelle et teinte propres à chacune
 const strew=(p,g,m,list)=>{const o=new T.InstancedMesh(g,m,list.length);list.forEach((q,i)=>{O.position.set(q.x,q.y||0,q.z);O.rotation.set(q.a||0,q.r||0,q.b||0);O.scale.set(q.sx??q.s,q.sy??q.s,q.sz??q.s);O.updateMatrix();o.setMatrixAt(i,O.matrix);o.setColorAt(i,cc.set(q.c||'#fff').multiplyScalar(q.k??1))});o.castShadow=o.receiveShadow=true;o.frustumCulled=false;p.add(o);return o};
 const rocks=(p,m,list)=>rockG.forEach((g,j)=>{const l=list.filter((_,i)=>i%3==j);if(l.length)strew(p,g,m,l)});
 const tinted=(gs,cs)=>{const g=merge(gs),n=g.attributes.position.count,a=new Float32Array(n*3);let o=0;gs.forEach((q,i)=>{const k=(q.index?q.index.count:q.attributes.position.count);for(let j=0;j<k;j++,o++){const c=C(cs[i]);const v=.8+.4*rnd();a[o*3]=c.r*v;a[o*3+1]=c.g*v;a[o*3+2]=c.b*v}});g.setAttribute('color',new T.BufferAttribute(a,3));return g};
 // Feuillage : des centaines de feuilles orientées vers la lumière, réparties sur plusieurs masses
 const leaves=(cl,n,sz)=>{const P=[],Q=[];for(let i=0;i<n;i++){const c=cl[i%cl.length],d=V(rnd()-.5,rnd()-.42,rnd()-.5).normalize(),r=.62+.38*Math.sqrt(rnd()),o=V(c[0]+d.x*c[3]*r,c[1]+d.y*c[3]*r*.8,c[2]+d.z*c[3]*r),t=V(rnd()-.5,rnd()-.5,rnd()-.5).cross(d).normalize(),u=d.clone().cross(t).multiplyScalar(.6),s=sz*(.6+rnd()*.8);t.addScaledVector(d,.35);for(const[a,b]of[[-1,-.4],[1,-.4],[0,1]]){P.push(o.x+(t.x*a+u.x*b)*s,o.y+(t.y*a+u.y*b)*s-.0,o.z+(t.z*a+u.z*b)*s);Q.push(d.x,d.y*.8+.3,d.z)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));return g};
 const treeG=(()=>{seed=77;const mk=k=>{const br=[],cl=[];br.push(rod(V(0,0,0),V(.02,.36,.01),.036,.022,7));for(let i=0;i<6;i++){const a=i*1.05+k,h=.26+rnd()*.14,e=V(Math.cos(a)*.17*(1+rnd()*.4),h+.17+rnd()*.17,Math.sin(a)*.17*(1+rnd()*.4));br.push(rod(V(.01,h,.01),e,.014,.005,5));cl.push([e.x,e.y+.04,e.z,.13+rnd()*.05])}cl.push([.02,.68,0,.17]);return tinted([...br,leaves(cl,640,.026)],[...br.map(()=>'#5b4a3a'),'#5d7a3a'])};
  const pin=(()=>{const t=rod(V(0,0,0),V(0,1,0),.028,.004,6),cl=[],P=[],Q=[];for(let i=0;i<900;i++){const u=Math.pow(rnd(),.8),y=.12+u*.86,l=Math.floor(u*9)/9,R=(1-u)*.27*(.75+.45*(1-(u*9%1)))+.012,a=rnd()*6.283,r=R*Math.sqrt(rnd()),x=Math.cos(a)*r,z=Math.sin(a)*r,dy=-r*.32,s=.022+.014*rnd(),tx=-Math.sin(a),tz=Math.cos(a);for(const[p,q]of[[-1,0],[1,0],[0,1.9]]){P.push(x+tx*p*s*.7+Math.cos(a)*q*s,y+dy-q*s*.35,z+tz*p*s*.7+Math.sin(a)*q*s);Q.push(Math.cos(a)*.7,.65,Math.sin(a)*.7)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));return tinted([t,g],['#4a3a2d','#33502f'])})();return[mk(0),mk(2),pin]})();
 const leafM=M('#fff',.85,0,null,{vertexColors:true,side:2,envMapIntensity:.35}),rockM=M('#fff',.88,0,'terre',{scale:.8,envMapIntensity:.4});
 const trees=(p,list)=>treeG.forEach((g,j)=>{const l=list.filter(q=>q.t==j);if(l.length)strew(p,g,leafM,l)});
 const bladeG=(()=>{const P=[],ix=[],n=6;for(let i=0;i<=n;i++){const u=i/n,w=.028*(1-u*u)+.001,x=u*u*.42,y=u*(1-.18*u);P.push(x,y,-w,x+.004,y,w)}for(let i=0;i<n;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(ix);g.computeVertexNormals();return g})(),grassM=M('#fff',.6,0,null,{side:2,envMapIntensity:.5});
 // Terre ferme : une côte irrégulière autour de ce qui est construit ; au-delà, l'eau
 const landM=M('#fff',.95,0,'terre',{scale:.55,vertexColors:true,envMapIntensity:.25});
 const land=(p,R,sd,{hill=.5,nt=90,free=()=>true}={})=>{const S=(x,z)=>{let d=-99;for(const[a,b,c,e]of R)d=Math.max(d,Math.min(x-a,b-x,z-c,e-z));return d+(fbm(x*1.7,z*1.7)-.5)*3.4},hy=(x,z)=>{const d=S(x,z),k=clamp((d+.55)/1.1,0,1),far=clamp((d-1.2)/4,0,1);return-.45+.485*k*k*(3-2*k)+(free(x,z)?far*hill*(fbm(x*2.2+9,z*2.2)-.3)*1.6:0)};
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const[a,b,c,e]of R){x0=Math.min(x0,a);x1=Math.max(x1,b);z0=Math.min(z0,c);z1=Math.max(z1,e)}x0-=3;x1+=3;z0-=3;z1+=3;const nx=Math.round((x1-x0)*3.2),nz=Math.round((z1-z0)*3.2),g=new T.PlaneGeometry(x1-x0,z1-z0,nx,nz).rotateX(-Math.PI/2).translate((x0+x1)/2,0,(z0+z1)/2),a=g.attributes.position,co=new Float32Array(a.count*3),gr=C('#6f8a48'),so=C('#93805f'),sa=C('#aca08a');
  for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),d=S(x,z);a.setY(i,hy(x,z));cc.copy(so).lerp(gr,clamp((fbm(x*3,z*3+40)-.36)*5,0,1)).lerp(sa,clamp(1-(d-.1)*1.5,0,1)).multiplyScalar(d<.05?.5:.85);co.set([cc.r,cc.g,cc.b],i*3)}g.setAttribute('color',new T.BufferAttribute(co,3));g.computeVertexNormals();mesh(g,landM,p).castShadow=false;
  seed=sd;const rk=[],tr=[],gz=[];for(let i=0;i<9000&&(rk.length<230||tr.length<nt);i++){const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0),d=S(x,z);if(!free(x,z))continue;if(Math.abs(d+.12)<.38&&rk.length<230){const s=.07+rnd()**3*.36;rk.push({x,z,y:-.05,s,sy:s*(.6+rnd()*.5),r:rnd()*6,a:rnd()*.5,c:['#8d8a83','#77736b','#9a9184'][i%3]})}else if(d>.5&&tr.length<nt&&fbm(x*2,z*2)>.4){const s=.65+rnd()*.7;tr.push({x,z,y:hy(x,z)-.02,s,sy:s*(.9+rnd()*.3),r:rnd()*6,t:rnd()<.42?2:rnd()<.5?0:1,k:.75+rnd()*.5})}else if(d>.35&&gz.length<700)gz.push({x,z,y:hy(x,z)-.01,s:.07+rnd()*.09,sx:.09,r:rnd()*6,c:['#5f7a3c','#7d8449','#4c6433'][i%3]})}
  rocks(p,rockM,rk);trees(p,tr);strew(p,bladeG,grassM,gz);return hy};
 // Collines au loin, avec quelques villages
 const hills=new T.Group();sc.add(hills);{const N3=220,mk=(R0,H0,k,col)=>{const P=[],ix=[];for(let i=0;i<=N3;i++){const a=i/N3*6.28318,c=Math.cos(a),s=Math.sin(a),h=H0*(.25+1.25*fbm(c*13+k,s*13+k*3)**1.3)*(.55+.45*Math.sin(a*3+k)**2);for(const[r,y]of[[0,-1],[4,h*.28],[10,h*.72],[17,h]])P.push(c*(R0+r+fbm(i*.9,r)*3),y+(y>0?(fbm(i*2.1,r*9+k)-.5)*1.1:0),s*(R0+r))}for(let i=0;i<N3;i++)for(let j=0;j<3;j++){const q=i*4+j;ix.push(q,q+1,q+4,q+1,q+5,q+4)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,M(col,1,0,null,{envMapIntensity:.1,side:2}));m.frustumCulled=false;hills.add(m)};mk(92,9,3,'#1d2836');mk(128,20,8,'#182131');
  seed=8;const l=[];for(let i=0;i<170;i++){const a=Math.floor(rnd()*9)*.7+rnd()*.26,r=91+rnd()*6;l.push({x:Math.cos(a)*r,z:Math.sin(a)*r,y:.5+rnd()*1.6,s:.09+rnd()*.1,c:rnd()<.8?'#ffc27a':'#ffe9cf',k:1.6})}const o=strew(hills,box(1,1,1),glowM(),l);o.castShadow=false}
 /* ===== 1. Instancing procédural : chaque ville est un seul objet, ses fenêtres sont calculées dans le shader ===== */
 const cube=new T.BoxGeometry(1,1,1).translate(0,.5,0);

 // Cinq architectures dessinées dans un cube unité ; aW = 1 sur les murs percés de fenêtres
 const archi=(()=>{const mk=ps=>{const g=merge(ps.map(p=>p[0])),w=[];ps.forEach(([q,f])=>{for(let i=0,n=q.index?q.index.count:q.attributes.position.count;i<n;i++)w.push(f)});g.setAttribute('aW',new T.Float32BufferAttribute(w,1));return g};
  const b=(w,h,d,x,y,z,f=0)=>[new T.BoxGeometry(w,h,d).translate(x,y+h/2,z),f],ring=(w,y,h)=>b(w,h,w,0,y,0),cy=(r,h,x,y,z)=>[new T.CylinderGeometry(r,r,h,10).translate(x,y+h/2,z),0],par=y=>[b(1,.035,.04,0,y,.48),b(1,.035,.04,0,y,-.48),b(.04,.035,1,.48,y,0),b(.04,.035,1,-.48,y,0)];
  const sides=f=>[0,1,2,3].flatMap(i=>f().map(([g,w])=>[g.rotateY(i*Math.PI/2),w]));
  const mans=(()=>{const g=new T.CylinderGeometry(.5,.707,.2,4,1).rotateY(Math.PI/4).translate(0,.86,0);return[g.toNonIndexed(),0]})();mans[0].computeVertexNormals();
  return[mk([[cube.clone(),1]]),
   mk([b(.95,.955,.95,0,0,0,1),ring(1,0,.05),ring(1,.945,.02),...par(.955),b(.26,.05,.2,.18,.955,.1),b(.14,.035,.14,-.2,.955,-.2),b(.12,.03,.18,-.22,.955,.18)]),
   mk([b(.94,.76,.94,0,0,0,1),ring(1,.0,.03),ring(.985,.2,.012),ring(.985,.58,.012),ring(1.02,.755,.02),mans,b(.1,.1,.2,.3,.9,.1),b(.1,.09,.16,-.3,.9,-.15),...sides(()=>[-.28,0,.28].map(x=>b(.12,.09,.09,x,.79,.44)))]),
   mk([b(.9,.93,.9,0,0,0,1),...sides(()=>[-.44,-.15,.15,.44].map(x=>b(.07,.96,.06,x,0,.455))),ring(.98,.0,.06),b(.66,.05,.66,0,.93,0),b(.4,.04,.4,0,.96,0)]),
   mk([[new T.CylinderGeometry(.62,.62,.98,8,1).rotateY(Math.PI/8).scale(.86,1,.86).translate(0,.49,0).toNonIndexed(),1],...[.2,.4,.6,.8].map(y=>[new T.CylinderGeometry(.64,.64,.008,8).rotateY(Math.PI/8).scale(.86,1,.86).translate(0,y,0),0]),[new T.CylinderGeometry(.5,.62,.03,8).rotateY(Math.PI/8).scale(.86,1,.86).translate(0,.985,0),0],b(.2,.04,.26,0,.99,0)]),
   mk([b(.95,.93,.95,0,0,0,1),ring(.99,.93,.022),b(.3,.07,.24,-.22,.95,-.2),cy(.13,.1,.2,.985,.16),[new T.ConeGeometry(.15,.04,10).translate(.2,1.105,.16),0],...[[.12,.08],[.28,.08],[.12,.24],[.28,.24]].map(([x,z])=>cy(.012,.05,x,.94,z)),...sides(()=>[b(.22,.012,.05,.22,.3,.49),b(.22,.012,.05,.22,.55,.49)])])]})();
 const facP={color:'#c4c6cc',metalness:.05,envMapIntensity:.7,...TX.facade},facO={scale:.55,vh:'attribute float aW;attribute vec3 aC;attribute vec4 aE;flat varying vec4 vL;varying vec2 vF;varying float vW,vY;varying vec3 vC;',
  vs:'vec3 q=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vW=aW*step(abs(normal.y),.5);vec3 an=abs(normal);vF=vec2(an.x>an.z?position.z+.5:position.x+.5,position.y)*(an.x>an.z?q.zy:q.xy);vY=vWP.y;vL=aE;vC=aC;',
  fh:'flat varying vec4 vL;varying vec2 vF;varying float vW,vY;varying vec3 vC;float H(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}float wM,wV;vec3 wC;',
  // De près, chaque fenêtre a son cadre, ses rideaux, sa teinte de lampe et son meneau
  fm:`{vec2 g=vF/vec2(.105,.15),id=floor(g),f=fract(g);float fw=max(fwidth(g.x),fwidth(g.y));float m=step(.2,f.x)*step(f.x,.8)*step(.2,f.y)*step(f.y,.82);float h=H(id*2.3+vL.w*71.),on=step(.4,H(id+vL.w*917.));float v=.25+.75*pow(H(id*1.7+vL.w*331.),2.);if(uQ>0.)v=floor(v*uQ+.5)/uQ;
float nr=1.-smoothstep(.02,.09,fw);vec2 e=vec2((f.x-.2)/.6,(f.y-.2)/.62);float cur=step(e.x,.16+.22*h)+step(1.-.14-.2*fract(h*7.),e.x),mul=smoothstep(.035,.02,abs(e.x-.5))+smoothstep(.02,.01,abs(e.y-.66))+step(e.x,.04)+step(.96,e.x)+step(e.y,.03)+step(.97,e.y);float inr=mix(1.,(.5+.75*e.y)*(1.-.45*min(cur,1.))*(1.-.85*min(mul,1.)),nr);
float k=1.-smoothstep(.45,1.,fw);wM=m*k*vW;wV=mix(.13,m*on*v*inr,k)*vW;wC=mix(vec3(1.),mix(vec3(1.1,.86,.62),vec3(.86,1.04,1.2),step(.72,h)),nr*.7+.2);
float sill=step(.13,f.y)*step(f.y,.2)*step(.14,f.x)*step(f.x,.86);diffuseColor.rgb*=vC*(1.+nr*.35*sill*vW)*(.4+.6*smoothstep(.0,.7,vY));}`,
  fr:'roughnessFactor=mix(roughnessFactor,.1,wM);',fe:'diffuseColor.rgb*=1.-.8*wM;totalEmissiveRadiance+=vL.rgb*wC*wV*3.2;'},facM=patch(new T.MeshStandardMaterial(facP),facO);
 const skins=[['#d9ceb8','#c9c2b4','#e2dccd'],['#a9acb2','#8f939b','#bdb7ab'],['#dccfae','#d3c4a2','#e6dcc4'],['#b9a78d','#9c8a74','#cdbfa4'],['#5b6d80','#495a6c','#6f8290'],['#94533f','#7f4636','#a8694f']];
 const town=(p,list,fm=facM)=>{const n=list.length,meta=[],A=new Float32Array(n*4),by=[],sets=archi.map(()=>[]),at=[];list.forEach((b,i)=>{const r=b.w<.1?0:b.t??(b.h>1.6?[4,3,4,1][Math.floor(rnd()*4)]:b.y?[3,1,4][Math.floor(rnd()*3)]:[1,2,2,5,5,3][Math.floor(rnd()*6)]);sets[r].push(i);(by[b.g||0]??=[]).push(i);A[i*4+3]=rnd()});
  sets.forEach((l,t)=>{if(!l.length)return;const g=archi[t].clone(),a=new T.InstancedBufferAttribute(new Float32Array(l.length*4),4),c=new T.InstancedBufferAttribute(new Float32Array(l.length*3),3),m=new T.InstancedMesh(g,fm,l.length);g.setAttribute('aE',a);g.setAttribute('aC',c);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
   l.forEach((i,j)=>{const b=list[i];O.position.set(b.x,b.y||0,b.z);O.rotation.set(0,0,0);O.scale.set(b.w,b.h,b.d||b.w);O.updateMatrix();m.setMatrixAt(j,O.matrix);cc.set(skins[t][Math.floor(rnd()*3)]).multiplyScalar(.8+rnd()*.3);c.setXYZ(j,cc.r,cc.g,cc.b);meta[i]=[cc.clone(),t]});p.add(m);at.push({l,a,m})});
  const api={list,at,meta,light(k,c,l){for(const i of by[k]||[]){A[i*4]=c.r*l;A[i*4+1]=c.g*l;A[i*4+2]=c.b*l}},flush(){at.forEach(({l,a,m})=>{if(!m.visible)return;l.forEach((i,j)=>a.setXYZW(j,A[i*4],A[i*4+1],A[i*4+2],A[i*4+3]));a.needsUpdate=true})}};by.forEach((_,k)=>api.light(k,warm,.8));api.flush();return api};
 // Un quartier : quatre parcelles, des gabarits tirés au sort, un étage en retrait et un toit technique pour les plus hauts
 const block=(out,x,z,g,k,s=.92)=>{for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const w=s*(.33+rnd()*.07),d=s*(.33+rnd()*.07),h=.32+rnd()*.5+k*(.5+2.7*rnd()**2),X=x+a*s*.215,Z=z+b*s*.215;out.push({x:X,z:Z,w,d,h,g});if(h>1.5)out.push({x:X,y:h,z:Z,w:w*.66,d:d*.66,h:h*.28,g});if(h>2.3)out.push({x:X,y:h*1.28,z:Z,w:.035,h:.55,g})}};
 // Objets lumineux instanciés (jauge, étages)
 const bits=(p,geo,n,mt)=>{const m=new T.InstancedMesh(geo,mt||glowM(),n);m.setColorAt(0,cc);m.castShadow=true;m.frustumCulled=false;p.add(m);return{set(i,x,y,z,s,c,k){O.position.set(x,y,z);O.rotation.set(0,0,0);O.scale.setScalar(Math.max(.001,s));O.updateMatrix();m.setMatrixAt(i,O.matrix);m.setColorAt(i,cc.copy(c).multiplyScalar(k))},done(){m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}}};
 // Foules : vrais corps animés os par os sur la carte graphique, détaillés de près et allégés de loin
 const b64=id=>{const t=atob($(id).textContent.trim()),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer};
 const crowd=(models,n,nh,o)=>{const one=(q,lod,n)=>{const g=q.geo[lod],P=new T.InstancedBufferAttribute(new Float32Array(n*4),4),C3=new T.InstancedBufferAttribute(new Float32Array(n*3),3),k=q[lod].k.toFixed(6),un={uA:{value:q.tex},uN:{value:new T.Vector2(1,q.F)}};g.setAttribute('aP',P);g.setAttribute('aT',C3);
   const vx=d=>v=>(d?v.replace('#include <begin_vertex>','mat4 sk=skinM();#include <begin_vertex>'):v.replace('#include <beginnormal_vertex>','mat4 sk=skinM();vec3 objectNormal=normalize(mat3(sk)*normal);vC=aC;vTint=aT;vHot=aP.y;vO=position;')).replace('#include <begin_vertex>',`vec3 transformed=(sk*vec4(position*${k},1.)).xyz;`);
   const mat=patch(new T.MeshStandardMaterial({roughness:o.rough,envMapIntensity:o.env,side:o.side||0}),{uniforms:un,vh:SKV,vx:vx(0),fh:'varying vec4 vC;varying float vHot;varying vec3 vTint,vO;',fm:'vec3 bC=pow(clamp(vC.rgb,0.,1.),vec3(2.2));bC*=mix(vec3(1.),vTint,vC.a);diffuseColor.rgb=mix(bC,mix(bC*vec3(1.1,.9,.8),vec3(.85,.2,.05)*(.35+.9*dot(vC.rgb,vec3(.333))),smoothstep(.6,.9,vC.a)),vHot);',fr:o.fr||'',fe:'totalEmissiveRadiance+=vec3(1.,.3,.12)*vHot*(.02+.2*smoothstep(.6,.9,vC.a));'});
   const dep=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});dep.onBeforeCompile=s=>{Object.assign(s.uniforms,un);s.vertexShader=SKV+vx(1)(s.vertexShader).replace('mat4 sk=skinM();#include <begin_vertex>','')};
   const m=new T.InstancedMesh(g,mat,n);m.customDepthMaterial=dep;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;sc.add(m);return{m,P,C3,n,i:0}};
  const L=models.map(q=>({q,hi:one(q,'hi',nh),lo:one(q,'lo',n)})),e=new T.Vector3();
  return{begin(){L.forEach(l=>l.hi.i=l.lo.i=0)},
   // way = distance parcourue : le pas suit exactement l'avancée, les pieds ne glissent pas
   put(p,d,s,c,k,way,hot=0,up=0){const l=L[k%L.length],px=s*o.size/Math.max(.1,e.copy(p).sub(cam.position).length())*H*2.005,t=px>o.near&&l.hi.i<l.hi.n?l.hi:l.lo;if(t.i>=t.n)return;const i=t.i++;O.position.copy(p);O.rotation.set(0,Math.atan2(-d.z,d.x),up,'YXZ');O.scale.setScalar(Math.max(.001,s));O.updateMatrix();O.rotation.order='XYZ';t.m.setMatrixAt(i,O.matrix);t.P.setXYZW(i,way/(l.q.stride*s)+k*.377,hot,0,0);t.C3.setXYZ(i,c.r,c.g,c.b)},
   end(){L.forEach(l=>[l.hi,l.lo].forEach(t=>{t.m.count=t.i;t.m.visible=t.i>0;t.m.instanceMatrix.needsUpdate=t.P.needsUpdate=t.C3.needsUpdate=true}))}}};
 const men=crowd(unpack(b64('corps')),170,14,{rough:.82,env:.6,size:1.7,near:95}),bugs=crowd(unpack(b64('fourmi')),16,16,{rough:.36,env:1,size:1.7,near:120,side:2,fr:'{float g=fract(sin(dot(floor(vO*900.),vec3(12.9,78.2,37.7)))*43758.5);roughnessFactor=mix(roughnessFactor+(g-.5)*.1,.12,step(.8,vC.a));}'});
 const coats=['#4a5a86','#6a6f78','#7c875c','#94454a','#d0a66e','#aab0b8','#5f86b0','#eee6d6','#3d5256','#a87460'].map(C);
 const man=(p,d,s,k,way,hot)=>{k=Math.abs(k);men.put(p,d,s*(.95+(k*.618%1)*.1),coats[(k*7)%10],k,way,hot?1:0)};
 // Ligne électrique : un câble, et des impulsions de lumière qui avancent
 const line=(p,pts,r,c,n=6)=>{const cu=new T.CatmullRomCurve3(pts,false,'centripetal'),u={uC:{value:C(c)},uK:{value:1},uN:{value:n},uP:{value:0}},m=new T.Mesh(new T.TubeGeometry(cu,pts.length*10,r,8));
  m.material=new T.ShaderMaterial({uniforms:{...u,uE:U.uE},vertexShader:'varying vec2 vU;varying vec3 vN;void main(){vU=uv;vN=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 uC;uniform float uK,uN,uP,uE;varying vec2 vU;varying vec3 vN;void main(){float a=fract(vU.x*uN-uP),q=pow(a,5.)*smoothstep(1.,.96,a);vec3 e=uC*uK*(.12+q*5.);gl_FragColor=vec4(e+(1.-uE)*vec3(.035,.04,.05)*(1.+max(vN.y,0.)*2.),1.);}'});p.add(m);return Object.assign(u,{m,cu})};
 const pylM=M('#c3cad6',.45,.4);const pylG=(()=>{const q=[],h=3.2;for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])q.push(rod(V(a*.38,0,b*.38),V(a*.08,h,b*.08),.06,.04,4));for(let i=0;i<4;i++){const y=i*h/4,k=.38-.3*i/4,y2=y+h/4,k2=.38-.3*(i+1)/4;for(const s of[-1,1])q.push(rod(V(-k,y,s*k),V(k2,y2,s*k2),.026,.026,3),rod(V(s*k,y,-k),V(s*k2,y2,k2),.026,.026,3))}for(const y of[2.5,3.05])q.push(rod(V(0,y,-.75),V(0,y,.75),.03,.03,4));return merge(q)})();
 // Une ligne haute tension : pylônes et câble qui pend entre deux
 const grid=(p,P,r,c,n)=>{const m=new T.InstancedMesh(pylG,pylM,P.length);m.castShadow=true;m.frustumCulled=false;P.forEach((q,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];O.position.set(q[0],0,q[1]);O.rotation.set(0,Math.atan2(-(b[1]-a[1]),b[0]-a[0]),0);O.scale.setScalar(1);O.updateMatrix();m.setMatrixAt(i,O.matrix)});p.add(m);
  const mk=s=>{const pts=[];P.forEach((q,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l*s,nz=(b[0]-a[0])/l*s;pts.push(V(q[0]+nx,3.05,q[1]+nz));if(i<P.length-1)pts.push(V((q[0]+P[i+1][0])/2+nx,2.35,(q[1]+P[i+1][1])/2+nz))});return line(p,pts,r,c,n)};return[mk(-.72),mk(.72)]};
 // Mots lumineux
 const wordT=w=>{const c=document.createElement('canvas');c.width=512;c.height=160;const g=c.getContext('2d');g.font='600 104px Inter,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(w,256,84);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t},wt=PHRASE.map(wordT);
 const word=(p,s)=>{const o=new T.Sprite(new T.SpriteMaterial({map:wt[0],color:C('#ff9a6b').multiplyScalar(1.7),transparent:true,depthWrite:false,toneMapped:false}));o.scale.set(3.2*s,s,1);p.add(o);return o};
 // Centrales
 const plant=(p,x,z,s,c)=>{const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(s);p.add(g);mesh(box(3.4,.3,3),beton,g);mesh(box(2.9,1.15,1.1),beton,g,0,.3,-.8);mesh(cyl(.95,1.05,.35),sombre,g,0,.3,.5);const core=mesh(new T.SphereGeometry(.62,32,20),lampM(c,3.2),g,0,1.1,.5);for(let i=0;i<3;i++){const t=mesh(new T.TorusGeometry(.92,.075,10,40),metal,g,0,1.1,.5);t.rotation.set(i*1.05,i*.8,0)}for(const X of[-1.15,1.15])mesh(cyl(.16,.2,2.1,14),metal,g,X,.3,-.8);return{g,core}};

 const growV=u=>({uniforms:{uG:u},vx:v=>'uniform float uG;\n'+v.replace('#include <begin_vertex>',`#include <begin_vertex>
{float gy=instanceMatrix[3].y,gs=length(instanceMatrix[1].xyz),gd=length(instanceMatrix[3].xz-vec2(0.,6.6))/21.,gk=smoothstep(0.,1.,clamp(uG*2.-gd,0.,1.));transformed.y=((gy+transformed.y*gs)*gk-gy)/gs;}`)});
 let quayT,quayM;
 // Sol de ville : dalles, chaussée, marquage et flaques. Les flaques reprennent le rendu planaire
 const under=[],street=(roads)=>patch(new T.MeshStandardMaterial({color:'#7d8087',envMapIntensity:.5,...TX.beton}),{scale:.55,fh:`float wet,road,pool;float H2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}float N2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H2(i),H2(i+vec2(1,0)),f.x),mix(H2(i+vec2(0,1)),H2(i+1.),f.x),f.y);}
vec3 pr(vec2 o,float lo,float rr){vec4 rc=uRM*vec4(vWP,1.);vec2 u=rc.xy/rc.w+o;return(textureLod(uR,u+vec2(rr,rr*.6),lo).rgb+textureLod(uR,u+vec2(-rr,rr*.6),lo).rgb+textureLod(uR,u-vec2(rr*.4,rr*1.6),lo).rgb+textureLod(uR,u,lo).rgb)*.25;}`,
  fm:`{vec2 p=vWP.xz${roads?'-vec2(-140.,0.)':''};float w=N2(p*.9+3.)*.62+N2(p*2.7)*.38;wet=smoothstep(.44,.66,w);road=0.;pool=0.;${roads?`vec2 q=(p-vec2(-8.5,-5.2))/.86+.5,f=abs(fract(q)-.5);vec2 c=.5-f;float px=fwidth(q.x)+fwidth(q.y),nr=1.-smoothstep(.05,.3,px);float edge=min(c.x,c.y),in1=step(-9.4,p.x)*step(p.x,10.1)*step(-5.9,p.y)*step(p.y,6.9);float fx=max(p.x+2.,0.),dz=min(abs(p.y),min(abs(p.y-min(fx*.5,3.4)),abs(p.y+min(fx*.5,3.4))));float pz=smoothstep(.62,.66,dz)+step(p.x,-7.2);pz=min(pz,1.)*in1;in1=pz;road=(1.-smoothstep(.115-px*.3,.125+px*.3,edge))*in1;
vec2 lk=floor(q-.15+.5),ld=q-.15-lk;pool=exp(-dot(ld,ld)*13.)*step(mod(lk.x+lk.y,2.),.5)*pz;
float cur=(1.-smoothstep(0.,.012+px*.3,abs(edge-.125)))*in1;float al=c.x<c.y?q.y:q.x,md=(1.-smoothstep(.006,.012+px*.2,edge))*step(.5,fract(al*5.))*step(.14,max(c.x,c.y));float zb=step(.15,max(c.x,c.y))*step(max(c.x,c.y),.2)*step(edge,.105)*step(.5,fract((c.x<c.y?q.x:q.y)*26.));
diffuseColor.rgb*=mix(.86,.3,road);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.5,.48),max(cur*.35,max(md,zb*.7)*.5*road)*mix(.12,1.,nr));`:''}diffuseColor.rgb*=1.-.42*wet;}`,
  fr:'roughnessFactor=mix(roughnessFactor,.13,wet);',
  fo:`{vec3 sp=reflectedLight.directSpecular;outgoingLight+=sp*(1./(1.+3.*max(sp.r,max(sp.g,sp.b)))-1.);float fz=pow(1.-clamp(dot(normalize(vViewPosition),nonPerturbedNormal),0.,1.),3.);vec2 o=(normal-nonPerturbedNormal).xy*mix(.05,.012,wet);vec3 rf=pr(o,mix(4.2,1.2,wet),mix(.012,.002,wet));outgoingLight+=min(rf,vec3(5.))*mix(.05+.12*fz,.2+.62*fz,wet)*uRS*(1.-.3*road);outgoingLight+=diffuseColor.rgb*vec3(1.,.62,.3)*pool*1.5;}`});
 /* A. La ville et son réseau électrique */
 const g=groups.city,NP=257,px=i=>(i%20-9.5)*.92+(i%20<10?-.5:.5),pz=i=>(Math.floor(i/20)-6.5)*.92;
 const asph=M('#6a6d74',.85,0,'beton',{scale:.9}),quai=M('#8d8a84',.85,0,'beton',{scale:.7});
 under.push(mesh(box(19.9,.12,12.9),street(0),g,0,0,-.45),mesh(box(20.15,.09,13.15),quai,g,0,0,-.45));
 const built=(x,z)=>!(x>-10.4&&x<10.4&&z>-7.4&&z<6.5||x>11.5&&x<15.7&&z>.5&&z<4.7||x>-17.4&&x<-10&&z>-1.6&&z<7||x>-22.6&&x<-17.4&&z>-12.6&&z<-7.4||Math.hypot(x+24,z+9)<2||Math.hypot(x+22.4,z+13)<2);
 land(g,[[-21,16.2,-9.5,5.9],[-27.5,-9,-17,-4],[-18,-9.4,-6,7.4],[-24,-4,-22,-7]],21,{nt:150,hill:.55,free:built});
 {seed=17;const l=[],p=[];for(let i=0;i<22;i++){const x=-9.7+i*.92;if(Math.abs(x)>1.3){l.push({x,z:6.12,s:1});p.push({x:x+.46,z:6.1,y:.08,s:.36+rnd()*.1,r:rnd()*6,t:i%2})}}for(let i=0;i<13;i++)for(const s of[-1,1])p.push({x:s*9.97,z:-6+i*.92,y:.07,s:.3+rnd()*.1,r:rnd()*6,t:i%2});quayT=p;quayM=new T.Group();g.add(quayM);trees(quayM,p);strew(g,merge([cyl(.012,.016,.5,6),box(.1,.012,.03).translate(.04,.49,0)]),sombre,l.map(q=>({...q,y:.1})));strew(g,box(.05,.014,.03).translate(.08,.475,0),glowM(),l.map(q=>({...q,y:.1,c:'#ffc98a',k:2.6}))).castShadow=false}
 seed=99;
 const pod=[...Array(NP)].map((_,i)=>({x:px(i),z:pz(i),h:rnd(),l:.8,s:0}));{const a=pod[0],b=pod[130];[a.x,a.z,b.x,b.z]=[b.x,b.z,a.x,a.z]}
 const city=(()=>{const l=[];pod.forEach((p,i)=>block(l,p.x,p.z,i,Math.exp(-(p.x*p.x/34+(p.z+1.2)**2/13))));l.forEach(b=>b.y=(b.y||0)+.12);const u={value:1};return Object.assign(town(g,l,patch(new T.MeshStandardMaterial(facP),{...facO,...growV(u)})),{u0:u})})();
 /* La quantization se voit : la même ville, mais des blocs de plus en plus gros. Un immeuble reste un immeuble. */
 const VX=(()=>{const keep=seed;seed=4242;const uG=[0,1,2,3].map(i=>i?{value:0}:city.u0),L=city.list,B=[];
  // On regroupe chaque immeuble avec ses étages en retrait et son antenne
  L.forEach((b,i)=>{if(b.y>.13)B[B.length-1].up.push({b,i});else B.push({b,i,up:[]})});
  const PAL=['#8f9499','#a35a45','#d8c48c','#7d6242','#b9bdc2','#5f6b78','#c08a55','#6f7f6a'];const mk=(lv,n)=>{const X=[],put=(i,x,y,z,w,h,k,c,o=0)=>X.push({i,x,y,z,w,h,k,c,o});
   B.forEach(({b,i,up})=>{const t=city.meta[i][1],col=C(PAL[i*7%PAL.length]),W=n==1?.355:(b.w+b.d)/2,c=W/n,y0=.12,hq=h=>Math.max(1,Math.round(h/c));let H=hq(b.h);
    for(let a=0;a<n;a++)for(let e=0;e<n;e++){const cor=(a==0||a==n-1)&&(e==0||e==n-1),h=n>1&&cor&&H>1?H-(t==4?0:rnd()<.45?1:0):H;put(i,b.x+(a-(n-1)/2)*c,y0,b.z+(e-(n-1)/2)*c,c,h*c,c,col)}
    let y=y0+H*c;up.forEach(({b:q,i:j})=>{if(q.w<.1){const s=n==1?.13:n==2?.07:.045,h=Math.max(2,Math.round(q.h/s));put(j,q.x,y,q.z,s,h*s,s,col,1);return}const m=Math.max(1,n-1),h=hq(q.h);for(let a=0;a<m;a++)for(let e=0;e<m;e++)put(j,q.x+(a-(m-1)/2)*c,y,q.z+(e-(m-1)/2)*c,c,h*c,c,col);y+=h*c})});
   const g=cube.clone(),N=X.length,at=(k,s)=>{const a=new T.InstancedBufferAttribute(new Float32Array(N*s),s);g.setAttribute(k,a);return a},E=at('aE',4),C3=at('aC',3),K=at('aK',2),gr=growV(uG[lv]);
   const mat=patch(new T.MeshStandardMaterial({color:'#fff',roughness:.92,metalness:0,envMapIntensity:.6}),{...gr,vh:'attribute vec3 aC;attribute vec4 aE;attribute vec2 aK;flat varying vec4 vL;flat varying vec3 vC,vN3;varying vec3 vP;flat varying vec2 vK;',vs:'vP=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz))+vec3(.5*aK.x,0.,.5*aK.x);vN3=normal;vL=aE;vC=aC;vK=aK;',
    fh:'flat varying vec4 vL;flat varying vec3 vC,vN3;varying vec3 vP;flat varying vec2 vK;float H(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}float bW;',
    // Chaque bloc a sa texture en gros pixels : verre éclairé, brique, pierre ou planches
    fm:`{vec3 an=abs(vN3);vec2 q=an.y>.5?vP.xz:an.x>.5?vP.zy:vP.xy;q/=vK.x;float sd=dot(floor(vN3*1.3+.5),vec3(3.,7.,11.))+vL.w*917.;vec2 id=floor(q-1e-4),f=clamp(q-id,0.,.999);float N=${lv==3?'8.':lv==2?'6.':'5.'};vec2 tx=floor(f*N);float px=max(fwidth(q.x),fwidth(q.y)),nr=1.-smoothstep(.06,.22,px),h=H(tx+id*17.3+sd),mt=floor(vL.w*3.);
float bd=max(step(tx.x,.5)+step(N-1.5,tx.x),step(tx.y,.5)+step(N-1.5,tx.y));bd=min(bd,1.);float side=step(an.y,.5)*(1.-vK.y),on=step(${lv==3?'.6':lv==2?'.56':'.5'},H(id*3.7+sd)),v=.35+.65*floor(H(id*1.7+sd)*uQ+.5)/max(uQ,1.);
float tex=.8+.34*h;if(mt<1.)tex*=1.-.28*max(step(N-1.5,mod(tx.y*2.,N)),step(N-1.5,mod(tx.x+floor(tx.y*.5)*3.,N)));else if(mt<2.)tex*=1.-.2*step(.72,h);else tex*=1.-.25*step(.5,1.-mod(tx.y,3.));
vec2 e=min(f,1.-f);float ln=mix(.93,smoothstep(0.,.05,min(e.x,e.y))*.55+.45,1.-smoothstep(.1,.4,px));
diffuseColor.rgb=vC*mix(.97,tex,nr)*ln*(.45+.55*smoothstep(0.,.6,vWP.y));bW=side*on*mix(.6,1.-bd,nr)*v*(.82+.3*h*nr);diffuseColor.rgb*=1.-.7*min(1.,bW);}`,fe:'totalEmissiveRadiance+=vL.rgb*vec3(1.05,.9,.68)*bW*2.5;'});
   const m=new T.InstancedMesh(g,mat,N);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.visible=false;X.forEach((q,j)=>{O.position.set(q.x,q.y,q.z);O.rotation.set(0,0,0);O.scale.set(q.w,q.h,q.w);O.updateMatrix();m.setMatrixAt(j,O.matrix);const l=q.t??=.88+rnd()*.2;C3.setXYZ(j,q.c.r*l,q.c.g*l,q.c.b*l);K.setXY(j,q.k,q.o)});p0.add(m);city.at.push({l:X.map(q=>q.i),a:E,m});return m},p0=g;
  const M3=[null,mk(1,3),mk(2,2),mk(3,1)];
  // Arbres du quai et habitants, eux aussi en blocs
  const tb=[],vt=new T.Group();g.add(vt);quayT.forEach(q=>{const s=q.s;tb.push([q.x,q.y,q.z,.07*s*2,.42*s,'#6b4a2c'],[q.x,q.y+.36*s,q.z,.62*s,.42*s,'#4f7d35'],[q.x,q.y+.78*s,q.z,.34*s,.22*s,'#639345'])});
  const pixM=N=>patch(new T.MeshStandardMaterial({color:'#fff',roughness:.95}),{vh:'varying vec2 vU2;flat varying float vI;',vs:'vU2=uv;vI=float(gl_InstanceID);',fh:'varying vec2 vU2;flat varying float vI;',fm:`{vec2 q=floor(vU2*${N}.);diffuseColor.rgb*=.74+.5*fract(sin(dot(q,vec2(12.99,78.23))+floor(vI+.5)*3.1)*43758.5);}`});
  const tm=new T.InstancedMesh(cube,pixM(5),tb.length);tb.forEach((q,j)=>{O.position.set(q[0],q[1],q[2]);O.rotation.set(0,0,0);O.scale.set(q[3],q[4],q[3]);O.updateMatrix();tm.setMatrixAt(j,O.matrix);tm.setColorAt(j,cc.set(q[5]))});tm.castShadow=tm.receiveShadow=true;tm.frustumCulled=false;vt.add(tm);vt.visible=false;
  const limb=new T.BoxGeometry(1,1,1).translate(0,-.5,0),pm=new T.InstancedMesh(limb,pixM(4),96*6);pm.setColorAt(0,cc);pm.castShadow=pm.receiveShadow=true;pm.frustumCulled=false;g.add(pm);let pn=0;
  const PT=[[0,32,8,8,8,0,0],[0,24,8,12,4,1,0],[-6,24,4,12,4,1,1],[6,24,4,12,4,1,-1],[-2,12,4,12,4,2,-1],[2,12,4,12,4,2,1]],skin=['#e0ac86','#8d5a3b','#c68a62','#5c3a27'].map(C),pant=['#33415e','#2b2b33','#4a3b2c'].map(C);
  const steve=(x,y,z,s,i,way,hot)=>{if(s<.01)return;const u=s*1.75/32,a=Math.sin(way/(s*1.35)*6.283+i*2.4)*.6;for(const[px,py,w,h,d,k,sw]of PT){O.position.set(x+px*u,y+py*u,z);O.rotation.set(sw*a,0,0);O.scale.set(w*u,h*u,d*u);O.updateMatrix();pm.setMatrixAt(pn,O.matrix);pm.setColorAt(pn++,k==0?skin[i%4]:k==1?(hot?cc.set('#ff7a35'):coats[(i*7)%10]):pant[i%3])}};
  seed=keep;let lv=0,was=0;
  return{steve,begin(){pn=0},end(){pm.count=pn;pm.visible=pn>0;pm.instanceMatrix.needsUpdate=pm.instanceColor.needsUpdate=true},get lv(){return lv},
   // La bascule part de la porte et traverse la ville
   set(q,dt){lv=q;uG.forEach((u,i)=>{const t=i==q?1:0;u.value=calm||!X.vx?t:clamp(u.value+(t?1:-1)*dt/1.1,0,1);const on=u.value>.004;if(i)M3[i].visible=on;else city.at.forEach(o=>{if(!M3.includes(o.m))o.m.visible=on})});X.vx=1;const v=uG[3].value>.5;vt.visible=v;quayM.visible=!v}}})();
 const beacon=(()=>{const l=city.list.filter(b=>b.w<.1),b=bits(g,new T.SphereGeometry(.028,8,6),l.length);return t=>{l.forEach((q,i)=>{const on=calm?1:Math.pow(.5+.5*Math.sin(t*2.1+i*1.7),4);b.set(i,q.x,q.y+q.h+.02,q.z,1,red,(.25+2.6*on)*(X.pw??1)*(VX.lv?0:1)*(X.lum>.3?1:.25))});b.done()}})();
 // Faisceaux : visibles seulement au-dessus des quartiers allumés
 const beams=(()=>{const q=new T.CylinderGeometry(.228,.228,1,24,1,true).translate(0,.5,0),m=new T.InstancedMesh(q,new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:T.AdditiveBlending,uniforms:{uE:U.uE},vertexShader:'varying vec3 c,n,e;varying float y;void main(){c=instanceColor;y=position.y;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalMatrix*mat3(instanceMatrix)*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float uE;varying vec3 c,n,e;varying float y;void main(){float f=abs(dot(normalize(n),normalize(e)));float h=1.-smoothstep(.6,1.,y),k=pow(f,12.),a=pow(f,3.);gl_FragColor=vec4((c*a*.8+vec3(1.)*k*.35)*h*(1.-uE),1.);}'}),NP);m.setColorAt(0,cc);m.frustumCulled=false;m.renderOrder=3;g.add(m);
  return{set(i,x,z,k,c){O.position.set(x,.1,z);O.rotation.set(0,0,0);O.scale.set(1,Math.max(.001,7*Math.min(1,k)),1);O.updateMatrix();m.setMatrixAt(i,O.matrix);m.setColorAt(i,cc.copy(c).multiplyScalar(k*.5))},done(on){m.visible=on;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}}})();
 // Dalles de quartier : elles montrent quels quartiers sont allumés, vus d'en haut
 const tile=(()=>{const m=new T.InstancedMesh(box(.9,.05,.9),glowM(),NP);pod.forEach((p,i)=>{O.position.set(p.x,.1,p.z);O.rotation.set(0,0,0);O.scale.setScalar(1);O.updateMatrix();m.setMatrixAt(i,O.matrix);m.setColorAt(i,cc)});m.frustumCulled=false;g.add(m);return m})();
 // La porte : ce qui sort est un token
 const inW=['Le · 84','ciel · 512','est · 31'].map((t,j)=>{const o=word(g,.75);o.material.map=wordT(t);o.material.depthTest=false;o.position.set(0,1.1,7.5+j*2.1);o.visible=false;return o});
 const doorL=[];
 {const q=new T.Group();q.position.set(0,0,6.6);g.add(q);const l=lampM('#ff6b3d',2.4);for(const x of[-.85,.85])mesh(box(.3,2.5,.4),sombre,q,x),mesh(box(.07,2.4,.07),l,q,x*.78,0,.2);mesh(box(2,.32,.44),sombre,q,0,2.5,0);mesh(box(1.36,.07,.07),l,q,0,2.42,.2);
  mesh(box(2.1,.07,9),quai,g,0,0,10.6);{const l=[];for(let i=0;i<7;i++)for(const x of[-.95,.95])l.push({x,z:7.4+i*1.3,y:-.6,s:1});strew(g,cyl(.07,.08,.62,8),sombre,l)};const d=lampM('#ffb870',1.4);doorL.push([l,2.4],[d,1.4]);for(let i=0;i<9;i++)for(const x of[-1,1])mesh(box(.07,.12,.07),d,g,x,.05,7.2+i*.95)}
 const outW=[...Array(4)].map(()=>word(g,.85));
 // L'immeuble des archives : 16 étages possibles
 const AX=13.6,AZ=2.6,FH=.43,ga=new T.Group();g.add(ga);mesh(box(3.4,.3,3.4),beton,ga,AX,0,AZ);
 const arcM=patch(new T.MeshStandardMaterial({color:'#fff',roughness:.22,metalness:.1,envMapIntensity:.9}),{vh:'varying vec3 vN3;',vs:'vN3=normal;',fh:'varying vec3 vN3;float H(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}',
  // Un étage d'archives : montants, trois rayonnages, et des dossiers de largeurs et de teintes différentes
  fe:`{vec3 an=abs(vN3);vec2 q=vec2(an.x>an.z?vWP.z-2.6:vWP.x-13.6,mod(vWP.y-.37,.43));float sd=an.y>.5?0.:1.;vec3 L=diffuseColor.rgb;float bay=q.x/.2875,bf=abs(fract(bay)-.5),sh=q.y/.0946,sf=fract(sh),fl=floor((vWP.y-.37)/.43),px=fwidth(q.x),nr=1.-smoothstep(.012,.05,px),nn=1.-smoothstep(.002,.012,px);
float mu=smoothstep(.5,.46,bf),pl=smoothstep(.0,.1,sf)*smoothstep(1.,.9,sf);float bk=floor(q.x/.021),h=H(vec2(bk,floor(sh)+fl*3.+(an.x>an.z?50.:0.)));float top=step(sf,.62+.33*h),ed=smoothstep(.0,.14,fract(q.x/.021))*smoothstep(1.,.86,fract(q.x/.021));
float bo=mix(.78,mix(.35,(.62+.55*h)*(.55+.45*ed),top),nn);float v=mix(.8,mix(.12,1.,mu)*mix(.18,1.,pl)*bo*1.25,nr);vec3 T3=mix(vec3(1.),mix(vec3(1.12,.88,.7),vec3(.85,1.02,1.2),h),nn*.6);totalEmissiveRadiance+=L*T3*mix(.35,v,sd);diffuseColor.rgb=mix(vec3(.05,.055,.07),vec3(.09,.1,.12),nr*(1.-mu));}`});
 const colA=mesh(merge([-1.17,1.17].flatMap(a=>[-1.17,0,1.17].map(b=>box(.075,1,.075).translate(a,0,b))).concat([-1.17,1.17].map(b=>box(.075,1,.075).translate(0,0,b)))),metal,ga,AX,.3,AZ);
 const floors=bits(ga,box(2.3,FH*.66,2.3),16,arcM),slabs=bits(ga,box(2.5,.05,2.5),17);
 // Les trois centrales
 const nearP=plant(g,-14.6,1.2,1.15,'#ffb870'),regP=plant(g,-20,-10,1.15,'#69b4ff');
 {const pts=[...Array(14)].map((_,i)=>{const y=i/13*4.6;return new T.Vector2(1.05+.75*Math.pow(1-i/13-.12,2)*1.6,y)}),lg=new T.LatheGeometry(pts,40),bm=beton.clone();bm.side=2;patch(bm,{scale:.25});for(const[x,z]of[[-24,-9],[-22.4,-13]]){mesh(lg,bm,g,x,0,z);mesh(new T.TorusGeometry(1.08,.05,8,40).rotateX(Math.PI/2),lampM('#69b4ff',1.5),g,x,4.6,z)}}
 {seed=5;const m=new T.PlaneGeometry(34,15,60,26).rotateX(-Math.PI/2),a=m.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),r=Math.max(0,1-(x/17)**2)*Math.max(0,1-(z/7.5)**2),v=Math.exp(-(((x-1)/2.7)**2));a.setY(i,-.2+r*(5+3.2*Math.sin(x*.7+1)*Math.cos(z*.5)+2.4*n9((x+20)*6,(z+20)*6)+1.5*n32((x+20)*6,(z+20)*6))*(1-v*.9))}m.computeVertexNormals();mesh(m,M('#4a5261',.95,0,'beton',{scale:.12}),g,-31,0,-29);
  const w=new T.CylinderGeometry(6,5.6,4,40,1,true,-.62,1.24).translate(0,2,-4.6);const wm=beton.clone();wm.side=2;patch(wm,{scale:.2});mesh(w,wm,g,-30,0,-25);const l=lampM('#b48bff',3);for(let i=-3;i<4;i++)mesh(box(.32,1.3,.1),l,g,-30+i*.86,.15,-23.48-Math.abs(i)**2*.075)}
 const damP={g:{position:V(-30,0,-24)}};
 const cabN=[-.42,0,.42].map(d=>line(g,[V(-12.8,.7,1.8+d),V(-12,.35,1.8+d),V(-11,.2,1.6+d),V(-9.9,.2,1.4+d)],.13,'#ffb870',2)),cabR=grid(g,[[-18.4,-8.6],[-15.2,-6.9],[-12.2,-5.4],[-9.8,-4.2]],.05,'#69b4ff',5),cabD=grid(g,[[-28,-22.4],[-23.6,-20],[-18.6,-17.4],[-13.6,-14.4],[-9.6,-10.6],[-7.2,-6.4]],.032,'#b48bff',7);
 // La jauge : ce que la centrale peut alimenter, donc la mémoire
 const GX=-12.6,GZ0=5.4,GN=28,GH=.235;const jg=new T.Group();g.add(jg);mesh(cyl(1.05,1.15,.3),sombre,jg,GX,0,GZ0);mesh(cyl(.9,.9,.18),metal,jg,GX,GN*GH+.36,GZ0);for(let i=0;i<4;i++){const a=i*Math.PI/2+.8;mesh(cyl(.05,.05,GN*GH+.2,8),metal,jg,GX+Math.cos(a)*.86,.25,GZ0+Math.sin(a)*.86)}
 const cell=bits(jg,cyl(.68,.68,GH*.66,32),GN);

 /* B. Le carrefour */
 const gt=groups.trail;under.push(mesh(box(20.2,.05,13.4),street(1),gt,.4,0,.5));land(gt,[[-11.5,12.5,-8.5,8.5]],33,{nt:60,hill:.4,free:(x,z)=>!(x>-10&&x<10.8&&z>-6.5&&z<7.6)});const curves=[[-3.1,-3.4],[0,0],[3.1,3.4]].map(([z,e])=>new T.CatmullRomCurve3([V(-6.8,0,.5),V(-4.2,0,-.2),V(-2,0,0),V(.8,0,z*.45),V(3,0,z*.9),V(5.4,0,e)]));
 const RN=48,ribbon=(c,p,col,y,k)=>{const q=new T.BufferGeometry(),ix=[];q.setAttribute('position',new T.BufferAttribute(new Float32Array(RN*6),3));for(let i=0;i<RN-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);q.setIndex(ix);const m=new T.Mesh(q,new T.MeshBasicMaterial({color:C(col).multiplyScalar(k),transparent:true,side:2,depthWrite:false}));m.frustumCulled=false;m.renderOrder=2;p.add(m);
  const P=c.getSpacedPoints(RN-1),t=P.map((_,i)=>c.getTangentAt(i/(RN-1)));return{m,w:-1,set(w){if(Math.abs(w-this.w)<.002)return;this.w=w;const a=q.attributes.position;P.forEach((o,i)=>{const h=w/2,n=t[i];a.setXYZ(i*2,o.x-n.z*h,y,o.z+n.x*h);a.setXYZ(i*2+1,o.x+n.z*h,y,o.z-n.x*h)});a.needsUpdate=true;m.visible=w>.02}}};
 const rib=curves.map(c=>ribbon(c,gt,'#ff6b3d',.062,.62)),goal=curves.map(c=>{const p=c.getPoint(1),q=new T.Group();gt.add(q);const t=town(q,[{x:p.x+.75,z:p.z,w:.8,h:1.9},{x:p.x+.75,y:1.9,z:p.z,w:.5,h:.6},{x:p.x+.7,z:p.z-.8,w:.5,h:1},{x:p.x+.7,z:p.z+.75,w:.5,h:1.25}]);q.userData.t=t;t.light(0,orange,1.7);t.flush();return q});
 {seed=31;const a=[],near=curves.map(c=>c.getPoints(40)).flat();for(let x=-8.5;x<9.6;x+=.86)for(let z=-5.2;z<6.4;z+=.86){const X=x+rnd()*.14,Z=z+rnd()*.14;if(rnd()<.1||(X>5.1&&X<7.4&&Math.min(...[-3.4,0,3.4].map(q=>Math.abs(Z-q)))<1.5)||(X<-6&&Math.abs(Z-.6)<1.1)||near.some(p=>Math.hypot(p.x-X,p.z-Z)<1.06))continue;const h=Z>.5?.3+rnd()*.5:.45+rnd()*1.5;a.push({x:X,z:Z,w:.5+rnd()*.14,h});if(h>1.2)a.push({x:X,y:h,z:Z,w:.34,h:h*.3})}{const t=town(gt,a);t.light(0,warm,.75);t.flush()}}
 // Lampadaires aux angles des rues, et circulation sur les rues que la foule ne traverse pas
 const lampsT=(()=>{seed=57;const near=curves.map(c=>c.getPoints(60)).flat(),l=[];for(let i=-1;i<21;i++)for(let j=-1;j<14;j++){if((i+j)%2)continue;const x=-8.5+(i+.5)*.86+.13,z=-5.2+(j+.5)*.86+.13;if(x>9.9||x<-9||z>6.8||z<-5.8||near.some(p=>Math.hypot(p.x-x,p.z-z)<.75))continue;l.push({x,z,s:1})}
  strew(gt,merge([cyl(.008,.011,.34,6),box(.07,.01,.02).translate(-.03,.335,0)]),sombre,l.map(q=>({...q,y:.05})));strew(gt,box(.045,.012,.026).translate(-.05,.372,0),glowM(),l.map(q=>({...q,y:.05,c:'#ffd09a',k:4.2}))).castShadow=false;return l})();
 const cars=(()=>{const N3=44,rows=[-4.77,4.69,5.55],body=new T.InstancedMesh(merge([box(.15,.028,.066).translate(0,.012,0),box(.082,.026,.056).translate(-.008,.04,0)]),M('#fff',.28,.35,null,{envMapIntensity:1.2}),N3),hl=bits(gt,box(.006,.012,.052),N3*2);body.castShadow=true;body.frustumCulled=false;gt.add(body);seed=73;const cs=['#c9ccd2','#23262c','#8b1f1a','#2d4a72','#d8d2c4','#5a5f66'],L=[...Array(N3)].map((_,i)=>({r:rows[i%3],d:Math.floor(i/3)%2?1:-1,o:rnd()*19,v:.55+(i%3)*.12}));L.forEach((q,i)=>body.setColorAt(i,cc.set(cs[i%6])));
  return t=>{L.forEach((q,i)=>{const o=((i*1.37+q.v*t*(calm?0:1))%18.6+18.6)%18.6,x=q.d>0?-9+o:9.6-o,z=q.r+q.d*.05,s=clamp(o*3,0,1)*clamp((18.6-o)*3,0,1);O.position.set(x,.052,z);O.rotation.set(0,q.d>0?0:Math.PI,0);O.scale.setScalar(Math.max(.001,s));O.updateMatrix();body.setMatrixAt(i,O.matrix);hl.set(i*2,x+q.d*.076,.066,z,s,white,5);hl.set(i*2+1,x-q.d*.076,.068,z,s,red,3)});body.instanceMatrix.needsUpdate=true;hl.done()}})();
 const ORA=C('#ff6b3d'),tint=[0,1,2].map(()=>C('#ff6b3d')),aim=tint.map(c=>c.clone()),fl=[0,0,0],run=[],cry=curves.map(c=>{const p=c.getPoint(.74),o=word(gt,1.5);o.userData={x:p.x,z:p.z,t:9};o.material.depthTest=false;o.visible=false;o.renderOrder=5;return o});let wasLie=null,only=-1;
 const shout=(i,col,txt,n)=>{aim[i].set(col);fl[i]=1;const o=cry[i];o.material.map?.userData?.own&&o.material.map.dispose();o.material.map=wordT(txt);o.material.map.userData={own:1};o.material.color.set(col).lerp(white,.35).multiplyScalar(1.9);o.userData.t=0;if(calm)return;while(run.length>70-n)run.shift();for(let k=0;k<n;k++)run.push({t:.02+.36*rnd()-(k/n)*.12,c:i,o:(rnd()-.5)*1.05,v:.2+rnd()*.07,a:0,k:k+(run.length*7)%40})};
 const calmCrowd=()=>{aim.forEach(c=>c.copy(ORA));only=-1;run.length=0;cry.forEach(o=>o.userData.t=9)};
 const pit=new T.Group();gt.add(pit);{const q=mesh(new T.PlaneGeometry(1.7,2.4),new T.MeshBasicMaterial({color:'#010102'}),pit,6.3,.06,0);q.rotation.x=-Math.PI/2;q.castShadow=false;const l=lampM('#ff3a1f',3);for(const s of[-1,1])mesh(box(1.7,.09,.07),l,pit,6.3,.03,s*1.2);mesh(box(.07,.09,2.4),l,pit,7.14,.03,0)}
 const tw=[.6,.3,.1],walk=[...Array(110)].map((_,i)=>({t:i/110,c:0,o:(rnd()-.5)})),pick=w=>{let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<w.length;i++)if((r-=w[i])<=0)return i;return 0};

 /* C. La course : une tour = un milliard de paramètres, une impulsion = une tour allumée */
 const gg=groups.gal;land(gg,[[-12.6,-6.4,-9.6,10.2]],35,{nt:26,hill:.2,free:(x,z)=>![-6.4,0,6.8].some(q=>Math.abs(z-q)<1.7)&&x<-6.6});const RZ=[-6.4,0,6.8],rows=[9,14,35].map((n,j)=>{const q=new T.Group();q.position.z=RZ[j];gg.add(q);seed=41+j;const col=Math.ceil(n/(j==2?5:3)),per=j==2?5:3,l=[];for(let i=0;i<n;i++){const x=-1.6+Math.floor(i/per)*1.02,z=(i%per-(per-1)/2)*1.02,h=.9+rnd()*.7;l.push({x,z,w:.72,h,y:.12,g:i},{x,z,w:.46,h:h*.3,y:.12+h,g:i})}
  const W=col*1.02+.5,ex=-2.35+W;mesh(box(W,.12,per*1.02+.4),beton,q,-2.35+W/2,0,0);const t=town(q,l),tl=bits(q,box(.92,.05,.92),n);plant(q,-9.4,-.2,.8,'#ffb870');const c=line(q,[V(-8.4,.9,0),V(-7.2,.5,0),V(-5,.42,0),V(-2.4,.3,0)],.13,'#ffb870',3);
  mesh(box(5,.06,.9),quai,q,ex+2.6,0,0);const lm=lampM('#ff6b3d',2.4);for(const z of[-.6,.6])mesh(box(.1,1.4,.1),lm,q,ex+.2,0,z);mesh(box(.1,.1,1.3),lm,q,ex+.2,1.4,0);return{q,n,t,tl,l,c,ex,w:word(q,.95),lv:new Float32Array(n)}});

 rows.forEach(r=>{const l=[];for(let k=0;k<6;k++)for(const s of[-1,1])l.push({x:r.ex+.5+k*.86,z:s*.41,y:.06,s:1});strew(r.q,merge([cyl(.012,.016,.3,6),box(.05,.012,.05).translate(0,.3,0)]),sombre,l);strew(r.q,box(.036,.03,.036).translate(0,.268,0),glowM(),l.map(q=>({...q,c:'#ffc98a',k:3}))).castShadow=false;const b=[];for(let k=0;k<5;k++)b.push({x:r.ex-.6+k*1.55,z:(k%2?1.35:-1.35),y:-.02,s:1});strew(r.q,merge([cyl(.05,.075,.07,10),cyl(.012,.02,.16,6)]),peint,b);strew(r.q,new T.SphereGeometry(.024,8,6).translate(0,.18,0),glowM(),b.map(q=>({...q,c:'#ff4a2a',k:3}))).castShadow=false});

 /* D. Deux villes : le cloud et la mienne */
 const g2=groups.two;land(g2,[[-11.5,-.6,-1.4,8]],37,{nt:26,hill:.2,free:(x,z)=>!(x>-11&&x<-.8&&z>-.8&&z<8)});land(g2,[[-3,25,-28,-8.4]],38,{nt:70,hill:.8,free:(x,z)=>!(x>-1.4&&x<23.4&&z>-26.5&&z<-9.5)});under.push(mesh(box(24,.1,16),asph,g2,11,0,-18));const small=(()=>{seed=61;const l=[];for(let i=0;i<6;i++)for(let j=0;j<5;j++)block(l,-4+(i-2.5)*.92,2+(j-2)*.92,0,Math.exp(-((i-2.5)**2+(j-2)**2)/5)*.75);mesh(box(5.9,.1,5),beton,g2,-4,0,2);return town(g2,l)})(),big=(()=>{const l=[];for(let i=0;i<18;i++)for(let j=0;j<12;j++)block(l,11+(i-8.5)*1.3,-18+(j-5.5)*1.3,0,Math.exp(-((i-8.5)**2+(j-5.5)**2)/34)*2.4,1.3);return town(g2,l)})();
 plant(g2,-9.4,1.6,.8,'#ffb870');line(g2,[V(-8.4,.8,1.8),V(-7.8,.4,1.8),V(-7,.3,1.8)],.12,'#ffb870',2);
 mesh(box(2,.5,1.6),sombre,g2,-5.2,0,7);mesh(box(1.7,1.05,.08),lampM('#ff8a5c',1.1),g2,-5.2,.62,6.7).rotation.x=-.18;mesh(box(1.85,1.2,.07),sombre,g2,-5.2,.56,6.62).rotation.x=-.18;
 const r2=[line(g2,[V(-5.2,.55,6.5),V(-5,.9,5.8),V(-4.6,.5,5),V(-4.4,.3,4.5)],.09,'#ff6b3d',2),line(g2,[V(-4.2,.4,6.9),V(0,1.6,5.4),V(4,2.2,0),V(7,1.8,-6),V(9,.6,-9.6)],.09,'#69b4ff',5)],rw=[0,0];
 /* E. Ouverture : les fourmis, à hauteur de sous-bois */
 const hy=(x,z)=>{const d=clamp((Math.abs(z)-.55)/2.4,0,1);return .012*fbm(x*9,z*9)+d*d*(1.5*(fbm(x*2.6,z*2.6)-.3))+d*.12*fbm(x*12,z*12)};
 {const h=groups.hook,q=new T.PlaneGeometry(46,46,300,300).rotateX(-Math.PI/2),a=q.attributes.position,co=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),y=hy(x,z);a.setY(i,y);cc.set('#8a6a4c').lerp(C('#4a3728'),clamp(fbm(x*5,z*5)*2.2-.6,0,1)).lerp(C('#56602f'),clamp((fbm(x*2+70,z*2)-.5)*4*clamp(Math.abs(z)-1.4,0,1),0,1));co.set([cc.r,cc.g,cc.b],i*3)}q.setAttribute('color',new T.BufferAttribute(co,3));q.computeVertexNormals();mesh(q,M('#fff',.96,0,'terre',{scale:.7,vertexColors:true,envMapIntensity:.3}),h);
  seed=11;const R1=(n,f)=>[...Array(n)].map((_,i)=>f(i)),pos=(w,m)=>{const x=(rnd()-.5)*w,z=(rnd()<.5?-1:1)*(m+rnd()**1.5*8);return{x,z,y:hy(x,z)}},rc=['#a08b72','#7d6a55','#b9a78e','#6b5a4a','#94806a','#8a7f76'];
  rocks(h,rockM,[...R1(2600,i=>{const x=(rnd()-.5)*17,z=(rnd()-.5)*9,s=.008+rnd()**3*.03;return{x,z,y:hy(x,z)+s*.2,s,r:rnd()*6,a:rnd()*3,c:rc[i%6]}}),...R1(420,i=>{const p=pos(20,.75),s=.03+rnd()**2.5*.12;return{...p,y:p.y+s*.25,s,r:rnd()*6,a:rnd(),c:rc[i%6]}}),...R1(26,i=>{const p=pos(18,1.9),s=.2+rnd()**2*.55;return{...p,y:p.y+s*.2,s,r:rnd()*6,a:rnd()*.4,c:rc[i%6]}})]);
  strew(h,bladeG,grassM,R1(1500,i=>{const k=Math.floor(rnd()*46),a=k*2.4,cx=((k*7.13)%19)-9.5,cz=(k%2?-1:1)*(2.1+(k*1.7)%5.5),x=cx+Math.cos(rnd()*6.3)*rnd()*.42,z=cz+Math.sin(rnd()*6.3)*rnd()*.42,s=.5+rnd()*1.1;return{x,z,y:hy(x,z)-.03,s,sx:s*(.5+rnd()*.9),sz:s*1.1,r:rnd()*6.3,c:['#7f9a45','#5f7d35','#a3a352','#8c9a4a','#b39b5c'][i%5]}}));
  const needle=rod(V(-.5,0,0),V(.5,.03,0),.008,.004,4),twig=(()=>{const q=[];let a=V(-.5,0,0);for(let i=1;i<8;i++){const b=V(-.5+i/7,(rnd()-.4)*.05,(rnd()-.5)*.11);q.push(rod(a,b,.026-.002*i,.024-.002*i,7));if(i%3==0)q.push(rod(b,b.clone().add(V(.12,.05,.1*(i%2?1:-1))),.011,.004,5));a=b}return merge(q)})();
  strew(h,needle,M('#fff',.7),R1(620,i=>{const p=pos(17,.35);return{...p,y:p.y+.018,s:.3+rnd()*.4,sy:.9,sz:.9,r:rnd()*6,b:(rnd()-.5)*.25,c:['#8a5a30','#a8773f','#6d4526'][i%3]}}));strew(h,twig,rockM,R1(34,i=>{const p=pos(17,1);return{...p,y:p.y+.05,s:.7+rnd()*1.5,r:rnd()*6,b:(rnd()-.5)*.2,c:['#75604a','#5c4836'][i%2]}}));
  const leaf=(()=>{const P=[],ix=[],n=12;for(let i=0;i<=n;i++){const u=i/n,w=.27*Math.sin(Math.PI*u**.8)*(1+.13*Math.sin(i*2.6));for(const s of[-1,-.5,0,.5,1])P.push(u-.5,.09*Math.abs(s)**1.4+.12*(u-.5)**2+.02*Math.sin(u*14)*Math.abs(s),s*w)}for(let i=0;i<n;i++)for(let j=0;j<4;j++){const q=i*5+j;ix.push(q,q+1,q+5,q+1,q+6,q+5)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(ix);g.computeVertexNormals();return g})();
  strew(h,leaf,M('#fff',.72,0,'feuille',{scale:2.2,side:2}),R1(46,i=>{const p=pos(17,1.15);return{...p,y:p.y+.05,s:.55+rnd()*.75,r:rnd()*6,a:(rnd()-.5)*.7,b:(rnd()-.5)*.5,c:['#a8622c','#8a4a24','#c08a3e','#6f4a2c'][i%4]}}))}

 /* ===== 3. Reflets planaires : la scène est rendue une seconde fois depuis sous le sol, puis floutée selon la rugosité ===== */
 const floor=new T.Mesh(new T.PlaneGeometry(420,420),patch(new T.MeshStandardMaterial({color:'#8fa3b0',envMapIntensity:.12,...TX.eau,normalScale:new T.Vector2(.16,.16)}),{scale:.11,vs:'vNormalMapUv+=vec2(uT*.006,uT*.0045);',
  fh:`vec3 pr(vec2 o,float lo,float rr){vec4 rc=uRM*vec4(vWP,1.);vec2 u=rc.xy/rc.w+o;return(textureLod(uR,u+vec2(rr,rr*.6),lo).rgb+textureLod(uR,u+vec2(-rr,rr*.6),lo).rgb+textureLod(uR,u-vec2(rr*.4,rr*1.6),lo).rgb+textureLod(uR,u,lo).rgb)*.25;}`,fo:`{float ds=length(vViewPosition),ht=clamp(dot(normalize(vViewPosition),nonPerturbedNormal),0.,1.);vec2 P=vWP.xz;
vec2 a=texture2D(normalMap,P*.043+uT*vec2(.0035,.0021)).xy-.5,b=texture2D(normalMap,P*.128-uT*vec2(.0062,-.0048)).xy-.5,c=texture2D(normalMap,P.yx*.41+uT*vec2(.013,.009)).xy-.5;float fa=1./(1.+ds*.012);vec2 rp=a*.95+b*.8*fa+c*.3*fa*fa;
float fz=.03+.97*pow(1.-ht,3.2),calmW=texture2D(roughnessMap,P*.013+uT*.0007).g*5.;float ro=.05+.10*clamp(calmW-.25,0.,1.);
vec2 o=vec2(rp.x*.05,rp.y*(.075+.13*(1.-ht)));vec3 rf=pr(o,ro*7.+ht*1.1,ro*.014);
outgoingLight-=reflectedLight.directSpecular;{vec3 sp=reflectedLight.directSpecular;outgoingLight+=.10*sp/(1.+max(sp.r,max(sp.g,sp.b)))*fa;}outgoingLight+=min(rf,vec3(6.))*(.13+.87*fz)*uRS*.86;outgoingLight+=vec3(.004,.011,.017)*(1.-fz);
float gl=pow(max(0.,1.-length(rp-vec2(.17,.11))*4.5),6.);outgoingLight+=vec3(.55,.66,.95)*gl*.2*smoothstep(.12,.5,ht)*fa;}`}));
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;sc.add(floor);
 const cam2=new T.PerspectiveCamera(28,1,.5,320);
 // Ciel
 const sky=new T.Mesh(new T.SphereGeometry(230,48,32),new T.ShaderMaterial({side:1,depthWrite:false,uniforms:{uE:U.uE,uT:U.uT,uD:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;uniform float uE,uT,uD;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*ns(p);p=p*2.03+7.1;a*=.5;}return r;}
void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(vec3(.05,.052,.085),vec3(.006,.012,.034),smoothstep(0.,.5,y));c+=vec3(.15,.062,.03)*exp(-y*13.)*(.55+.45*n.x);vec3 q=floor(n*230.);float st=step(.9975,h(q))*h(q+3.)*.3*smoothstep(.08,.35,y);
vec2 p=n.xz/(y+.16)*1.3+uT*.006;float cl=smoothstep(.46,.82,fb(p)),li=smoothstep(.3,.9,fb(p+vec2(.16,-.12)));c+=st*(1.-cl);c=mix(c,mix(vec3(.085,.095,.135),vec3(.025,.03,.05),li)+vec3(.09,.04,.02)*exp(-y*7.),cl*.8*smoothstep(0.,.12,y));
vec3 j=mix(vec3(1.05,.62,.32),vec3(.30,.40,.52),smoothstep(-.05,.5,n.y));j+=vec3(1.4,.75,.35)*pow(max(dot(n,normalize(vec3(-.75,.28,-.6))),0.),9.);c=mix(c,j*(.55+.6*fb(n.xy*3.+n.z)),uD);gl_FragColor=vec4(c*(1.-uE),1.);}`}));sky.frustumCulled=false;sc.add(sky);
 // Lumières : une lune qui porte les ombres, et les lampes de chaque lieu
 const key=new T.DirectionalLight('#b4c4f2',1.7),rim=new T.DirectionalLight('#ff9d66',.7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=4;key.shadow.bias=-.0008;key.shadow.normalBias=.04;Object.assign(key.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:90});sc.add(key,key.target,rim,rim.target);const hemi=new T.HemisphereLight('#46506a','#1a130f',.6);sc.add(hemi);
 const LP={city:[[-14.6,2,2.2,'#ffb870',34],[-20,2,-9,'#69b4ff',40],[-30,2,-21,'#b48bff',60],[0,1.5,7.6,'#ff6b3d',16]],trail:[[-5,3,3,'#ffb870',14],[6,1.5,-3.4,'#ff6b3d',9],[6,1.5,0,'#ff6b3d',9],[6,1.5,3.4,'#ff6b3d',9]],gal:[[-9.4,1.6,-5.8,'#ffb870',14],[-9.4,1.6,.6,'#ffb870',14],[-9.4,1.6,7.4,'#ffb870',14],[4,1,0,'#ff6b3d',4]],two:[[-9.4,1.8,2.4,'#ffb870',16],[-5.2,1.6,7.8,'#ff6b3d',8],[11,5,-9,'#69b4ff',70],[-4,1,5,'#ffb870',5]],hook:[[-7,3,-6,'#ffb27a',26],[0,0,0,'#000',0],[0,0,0,'#000',0],[0,0,0,'#000',0]]};
 const pl=[0,1,2,3].map(()=>{const l=new T.PointLight('#fff',0,40,2);sc.add(l);return l});

 /* ===== Passes plein écran ===== */
 const hf=(o={})=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,...o}),dz=new T.DepthTexture(4,4,T.UnsignedIntType),rt={main:hf({samples:4,depthTexture:dz}),refl:hf({generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),emit:hf(),vol:hf({depthBuffer:false}),dn:[...Array(6)].map(()=>hf({depthBuffer:false})),up:[...Array(5)].map(()=>hf({depthBuffer:false}))};U.uR.value=rt.refl.texture;
 const qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1),qm=new T.Mesh(new T.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
 const fx=(u,f)=>new T.ShaderMaterial({uniforms:Object.fromEntries(Object.entries(u).map(([k,v])=>[k,{value:v}])),vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;\n'+f,depthTest:false,depthWrite:false});
 const pass=(m,t)=>{qm.material=m;R.setRenderTarget(t);R.render(qs,qc)};
 // ===== 4. Bloom sélectif : seule la passe « lumière émise » (uE = 1) est floutée, jamais les murs ni le ciel =====
 const dnM=fx({t:null,p:new T.Vector2(),k0:0},`uniform sampler2D t;uniform vec2 p;uniform float k0;vec4 g(vec2 o,float w){vec3 c=min(texture2D(t,v+o).rgb,vec3(16.));w*=mix(1.,1./(1.+max(c.r,max(c.g,c.b))),k0);return vec4(c*w,w);}
void main(){vec4 c=g(vec2(0.),4.)+g(p,1.)+g(-p,1.)+g(vec2(p.x,-p.y),1.)+g(vec2(-p.x,p.y),1.)+g(vec2(2.*p.x,0.),.5)+g(vec2(-2.*p.x,0.),.5)+g(vec2(0.,2.*p.y),.5)+g(vec2(0.,-2.*p.y),.5);vec3 q=c.rgb/c.a;if(k0>.5){float l=max(q.r,max(q.g,q.b));q*=smoothstep(.02,.55,l)*1.35;}gl_FragColor=vec4(q,1.);}`)
 const upM=fx({t:null,s:null,p:new T.Vector2()},'uniform sampler2D t,s;uniform vec2 p;void main(){vec3 c=texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb+2.*(texture2D(t,v+vec2(p.x,0.)).rgb+texture2D(t,v-vec2(p.x,0.)).rgb+texture2D(t,v+vec2(0.,p.y)).rgb+texture2D(t,v-vec2(0.,p.y)).rgb);gl_FragColor=vec4(texture2D(s,v).rgb+c/12.*.78,1.);}');
 // ===== 5. Lumière volumétrique : on avance dans la brume, la carte d'ombre découpe les rayons de lune, chaque lampe ajoute son halo =====
 const volM=fx({d:dz,s:null,sm:key.shadow.matrix,ip:new T.Matrix4(),c:V(0,0,0),kc:C('#8fa3d8'),L:[0,1,2,3].map(()=>new T.Vector4()),K:[0,1,2,3].map(()=>C('#000')),n:22,ph:0,f:1,nz:TX.eau.roughnessMap,kd:V(.42,.78,-.37)},`#include <packing>
uniform sampler2D d,s;uniform mat4 sm,ip;uniform vec3 c,kc,K[4];uniform vec4 L[4];uniform float n,ph,f;uniform sampler2D nz;uniform vec3 kd;
void main(){float z=texture2D(d,v).r;vec4 w=ip*vec4(vec3(v,z)*2.-1.,1.);vec3 r=w.xyz/w.w-c;float D=min(length(r),110.);r=normalize(r);float a=0.,b=D;if(r.y<0.)b=min(D,-c.y/r.y);if(c.y>9.&&r.y<0.)a=(9.-c.y)/r.y;a=min(a,b);
float mu=dot(r,normalize(kd)),hg=.55+1.5*pow(max(0.,.5+.5*mu),5.);float st=(b-a)/n,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 I=vec3(0.);float Tr=1.;
for(int i=0;i<40;i++){if(float(i)>=n)break;vec3 p=c+r*(a+st*(float(i)+j));float nb=clamp((texture2D(nz,p.xz*.021+vec2(ph*.006,p.y*.03)).g-.07)*8.3,0.,1.)*.65+clamp((texture2D(nz,p.zx*.067-vec2(ph*.011,-p.y*.05)).g-.07)*8.3,0.,1.)*.35;float de=.02*f*(exp(-max(p.y,0.)*.34)*.8+exp(-max(p.y,0.)*1.5)*.55)*smoothstep(.12,.88,nb)*1.55;vec4 q=sm*vec4(p,1.);float li=1.;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)li=step(q.z-.002,unpackRGBAToDepth(texture2D(s,q.xy)));vec3 e=kc*li*.3*hg+vec3(.018,.018,.024);for(int k=0;k<4;k++){vec3 o=L[k].xyz-p;e+=K[k]*L[k].w/(1.2+dot(o,o));}I+=Tr*e*de*st;Tr*=exp(-de*st*1.1);}
gl_FragColor=vec4(I,Tr);}`);
 // ===== 6. Étalonnage : exposition, courbe filmique ACES, ombres froides et hautes lumières chaudes, contraste, vignette, grain =====
 const grade=fx({d:dz,zn:.5,fo:9,dof:0,ar:1,t:null,b:null,o:null,p:new T.Vector2(),k:1,x:1,h:0},`uniform sampler2D t,b,o,d;uniform vec2 p;uniform float k,x,h,zn,fo,dof,ar;float zz(vec2 u){return zn*320./(320.-texture2D(d,u).r*(320.-zn));}float co(float z){return clamp((z-fo)/z*(z<fo?1.5:1.),-1.,1.)*dof;}
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
void main(){vec4 q=vec4(0.);{float z0=zz(v),W=0.;for(int i=0;i<9;i++){vec2 g=vec2(float(i%3)-1.,float(i/3)-1.)*p*1.1,u=v+g;float w=1./(.03+abs(zz(u)-z0)/z0);q+=texture2D(o,u)*w;W+=w;}q/=W;}vec3 b0=texture2D(t,v).rgb;if(dof>0.){float c0=co(zz(v)),w0=1.;vec3 S=min(b0,vec3(5.));for(int i=1;i<30;i++){float a=float(i)*2.39996+h,r=sqrt(float(i)/30.);vec2 u=v+vec2(cos(a),sin(a)*ar)*r*.017*max(abs(c0),.35*dof);float c1=co(zz(u)),w=c1<c0-.03?step(r*max(abs(c0),.35*dof),abs(c1)+.01):1.;w*=smoothstep(r*.35*dof*.6,r*.35*dof,max(abs(c0),abs(c1))+.002);S+=min(texture2D(t,u).rgb,vec3(5.))*w;w0+=w;}b0=S/w0;}vec3 c=b0*q.a+q.rgb+texture2D(b,v).rgb*.125;
c=aces(c*1.56*x);float l=dot(c,vec3(.2126,.7152,.0722));
float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sa=(mx-mn)/(mx+.001);c=mix(vec3(l),c,1.+.2*(1.-sa*sa));
float vi=clamp((min(c.r,c.b)-c.g)*5.,0.,1.);c=mix(c,vec3(c.r*.93,c.g*1.05,c.b*.99),vi*(1.-dof));
c+=mix(vec3(-.006,.0025,.010),vec3(.020,.007,-.016),smoothstep(.02,.6,l))*(1.-l);c=max(c,0.);c=mix(c,c*c*(3.-2.*c),.30);
vec2 w=v-.5;w.x*=.92;c*=1.-smoothstep(.16,.62,dot(w,w)*1.35)*.42;c=pow(max(c,0.),vec3(1./2.2));
float n1=fract(sin(dot(gl_FragCoord.xy+h,vec2(12.9898,78.233)))*43758.5),n2=fract(sin(dot(gl_FragCoord.yx-h,vec2(39.346,11.135)))*24634.6);c+=(n1+n2-1.)*(.004+.012*(1.-smoothstep(0.,.5,l)));gl_FragColor=vec4(c*k,1.);}`);

 /* ===== Mouvement ===== */
 const X={},tw2={},ease=x=>x<.5?4*x*x*x:1-((-2*x+2)**3)/2;let now=0;
 const to=(k,v,d=1.6)=>{if(X[k]===undefined||calm){X[k]=v;delete tw2[k];return}const t=tw2[k];if(t?t.b===v:X[k]===v)return;tw2[k]={a:X[k],b:v,s:now,d}};
 const damp=(a,b,k,dt)=>calm?b:a+(b-a)*(1-Math.exp(-k*dt));
 let view=null,next=null,fade=1,drag={az:0,el:0,z:1,x:0,y:0},zc=1,vk='',W=1,H=1,phase=0,last=0,drawT=-9,PR=1,VN=22,REF=1,slow=0;
 // Centrage : emprise au sol de chaque lieu [x1,x2,z1,z2]. On équilibre la marge à gauche de la scène et celle à droite du texte
 const BORD={city:[[-21,16.2,-9.5,5.9],[-27.5,-9,-17,-4],[-18,-9.4,-6,7.4],[-24,-4,-22,-7]],trail:[[-11.5,12.5,-8.5,8.5]],gal:[[-12.6,-6.4,-9.6,10.2],[-6.4,6,-8,8]],two:[[-11.5,-.6,-1.4,8],[-3,25,-28,-8.4]]},cam3=new T.PerspectiveCamera(28,1,.5,320),q3=V(0,0,0);
 const centrage=narrow=>{const zones=BORD[view.st];if(!zones||W<640)return 0;const p=groups[view.st].position,x=p.x+(view.x||0),z=p.z+(view.z||0),r=view.r*narrow,c=Math.cos(view.el)*r;cam3.aspect=cam.aspect;cam3.position.set(x+Math.sin(view.az)*c,view.y+Math.sin(view.el)*r,z+Math.cos(view.az)*c);cam3.lookAt(x,view.y,z);cam3.setViewOffset(W,H,W*(view.off??.13),H*(view.oy??.055),W,H);cam3.updateMatrixWorld();
  let g=W,d=0;for(const[a,b,e,f]of zones)for(const[u,v]of[[a,e],[a,f],[b,e],[b,f]]){q3.set(p.x+u,.1,p.z+v).applyMatrix4(cam3.matrixWorldInverse);if(q3.z>-1)continue;const sx=(q3.applyMatrix4(cam3.projectionMatrix).x+1)/2*W;g=Math.min(g,sx);d=Math.max(d,sx)}
  d=LB.length?colonne()+TW:Math.min(W,d);return clamp((W-d-Math.max(0,g))/2,-W*.1,W*.2)};
 const place=v=>{const p=groups[v.st].position,d=1.8;view=v;to('cx',p.x+(v.x||0),d);to('cz',p.z+(v.z||0),d);to('cy',v.y,d);to('az',v.az,d);to('el',v.el,d);to('r',v.r,d);to('off',v.off??.13,d);to('oy',v.oy??.055,d);const k=[v.st,v.x,v.z,v.az,v.el].join();if(k!==vk){vk=k;Object.assign(drag,{az:0,el:0,z:1,x:0,y:0})}zoomUI()};
 const zoomUI=()=>{const o=$('zv');if(o)o.textContent=Math.round(100/drag.z)+' %';const b=$('zr');if(b)b.disabled=drag.z==1&&!drag.x&&!drag.y&&!drag.az&&!drag.el};
 // Changer de lieu se fait par un fondu au noir, pas en traversant le vide
 const setView=v=>{if(!calm&&view&&(next||v.st!==view.st)){next=v}else place(v)};
 // Zoom vers le point visé : molette, pincement, boutons, clavier. Glisser tourne ; Maj + glisser, clic droit ou deux doigts déplacent
 const ray=new T.Raycaster(),gp0=new T.Plane(V(0,1,0),0),hit=V(0,0,0),nd=new T.Vector2(),clampPan=()=>{const m=(view?.r||40)*.75,l=Math.hypot(drag.x,drag.y);if(l>m){drag.x*=m/l;drag.y*=m/l}};
 const zoom=(f,px,py)=>{if(!view)return;const z=clamp(drag.z*f,Math.min(.5,(view.st=='hook'?.9:1.5)/view.r),view.st=='hook'?1.4:2.2);f=z/drag.z;if(px!==undefined&&f<1){const b=cv.getBoundingClientRect();nd.set((px-b.left)/b.width*2-1,1-(py-b.top)/b.height*2);ray.setFromCamera(nd,cam);gp0.constant=-.25;if(ray.ray.intersectPlane(gp0,hit)){const dx=hit.x-X.cx-drag.x,dz=hit.z-X.cz-drag.y,l=Math.hypot(dx,dz),m=view.r*1.1;if(l<m*3){const k=(1-f)*Math.min(1,m/l);drag.x+=dx*k;drag.y+=dz*k}}}else if(f>1&&z>=1){drag.x*=.6;drag.y*=.6}drag.z=z;clampPan();zoomUI()};
 const pan=(dx,dy)=>{const k=X.r*zc*.5*Math.max(.9,1.5/cam.aspect)/H,a=X.az+drag.az;drag.x-=(Math.cos(a)*dx+Math.sin(a)*dy*1.5)*k;drag.y-=(-Math.sin(a)*dx+Math.cos(a)*dy*1.5)*k;clampPan();zoomUI()};
 const unzoom=()=>{Object.assign(drag,{az:0,el:0,z:1,x:0,y:0});zoomUI()};
 cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?18:1),-160,160)*(e.ctrlKey?.008:.0022)),e.clientX,e.clientY)},{passive:false});
 cv.ondblclick=e=>zoom(.45,e.clientX,e.clientY);cv.oncontextmenu=e=>e.preventDefault();
 const ptr=new Map();let two=null;
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});cv.style.cursor='grabbing';two=null};
 cv.onpointermove=e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptr.size>1){const[a,b]=[...ptr.values()],n={d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2};if(two){pan(n.x-two.x,n.y-two.y);if(n.d>10)zoom(two.d/n.d,n.x,n.y)}two=n}
  else if(e.shiftKey||e.buttons&2)pan(dx,dy);else{drag.az-=dx*.006;drag.el=clamp(drag.el+dy*.004,-.6,.9);zoomUI()}};
 cv.onpointerup=cv.onpointercancel=e=>{ptr.delete(e.pointerId);two=null;if(!ptr.size)cv.style.cursor=''};
 const size=()=>{const pr=Math.min(devicePixelRatio,1.75)*PR,w=Math.max(8,Math.round(W*pr)),h=Math.max(8,Math.round(H*pr)),s=(t,k)=>t.setSize(Math.max(2,Math.round(w/k)),Math.max(2,Math.round(h/k)));R.setPixelRatio(1);R.setSize(w,h,false);s(rt.main,1);s(rt.refl,2);s(rt.emit,2);s(rt.vol,2);rt.dn.forEach((t,i)=>s(t,4<<i));rt.up.forEach((t,i)=>s(t,4<<i));cam.aspect=W/H};
 new ResizeObserver(()=>{const b=cv.parentElement.getBoundingClientRect();W=b.width;H=b.height;size()}).observe(cv.parentElement);
 const w=(q,x,y,z)=>V(x,y,z).add(q.position);
 const A={sortie:()=>w(g,1,2.3,6.8),mot:()=>w(g,1,1.6,9.2),ville:()=>w(g,5.4,1.6,1),haut:()=>w(g,1.4,3.2,-1.4),mem:()=>w(g,GX+.7,(GN*GH+.4)*X.gh,GZ0),jm:()=>w(g,GX+.7,(.3+X.gm*GN*GH*.5)*X.gh,GZ0),jc:()=>w(g,GX+.7,(.3+(X.gm+X.gc*.5)*GN*GH)*X.gh,GZ0),ctx:()=>w(g,AX+1.2,.3+X.fl*FH,AZ+.6),kvc:()=>w(g,AX+1.2,.3+X.kf*FH*.55,AZ+1.1),lig:()=>w(g,-10.1,.4,1.5),near:()=>w(g,-14.6,2.2,1.8),reg:()=>w(g,-20,2.2,-9.4),calc:()=>view.inf=='cut'?w(g,1.6,.8,9.6):w(g,8.6,1.2,-.4),dam:()=>w(g,-28,2.6,-23.6),
  p0:()=>w(gt,6.4,1.6,-3.4),p1:()=>w(gt,6.4,1.6,0),p2:()=>w(gt,6.4,1.6,3.4),vide:()=>w(gt,6.3,.05,0),
  r0:()=>w(gg,rows[0].ex-1,1.2,RZ[0]+.8),r1:()=>w(gg,rows[1].ex-1,1.2,RZ[1]+.8),r2:()=>w(gg,rows[2].ex-1,1.2,RZ[2]+1.6),cab:()=>w(gg,-5,.6,RZ[0]),
  loc:()=>w(g2,-2.2,1.4,3),cloud:()=>W<640?w(g2,7,5,-14):w(g2,15,6,-12),edit:()=>w(g2,-4.4,1.1,7)};
 X.gm=X.gc=.3;X.gh=1;X.fl=6;X.kf=3;X.lum=.9;
 // Index de l'ouverture : l'élément choisi ressort, les autres baissent. F[clé] = facteur de lumière
 const F={haut:1,ctx:1,mem:1,lig:1,sortie:1,autre:1};
 const step3=dt=>{
  const near=k=>groups[k].visible,live=calm?0:1,m=view.mode||'';for(const k in groups)groups[k].visible=k===view.st;
  men.begin();bugs.begin();VX.begin();U.uQ.value=0;
  if(near('hook'))for(let i=0;i<13;i++){const L=15.4,s=.58*(.93+.14*(i*.618%1)),t=(i/13+(i*.37%1)*.018+now*.033*live)%1,x=-7.7+t*L,pz=x=>Math.sin(x*.62)*.34+Math.sin(x*1.7+1)*.05+(i%2-.5)*.13,z=pz(x),d=V(.1,0,pz(x+.1)-z),y0=hy(x-.25,z),y1=hy(x+.25,z);bugs.put(w(groups.hook,x,(y0+y1)/2+.004,z),d,s,white,i,t*L+i*.21,0,Math.atan2(y1-y0,.5))}
  if(near('city')){
   // Consommation affichée par la jauge : part du modèle, puis part du contexte
   const foc=view.foc;for(const k in F)F[k]=damp(F[k],!foc?1:foc==k?(k=='lig'?3:1.25):.16,7,dt);doorL.forEach(([l,v])=>l.emissiveIntensity=v*F.sortie);
   X.gh=damp(X.gh,m=='fit'?(D.mem?D.mem/32:.08):1,5,dt);jg.scale.y=X.gh;const u=use(m);X.gm=damp(X.gm,u.model,5,dt);X.gc=damp(X.gc,u.ctx,5,dt);const over=u.model+u.ctx>1.001,fl=over?(Math.sin(now*23)*Math.sin(now*7)>.55&&live?.35:.03):1;X.pw=over?fl:damp(X.pw??1,1,5,dt);
   for(let i=0;i<GN;i++){const f=(i+.5)/GN,a=f<X.gm,b=!a&&f<X.gm+X.gc,hot=m=='kv'&&b&&f>X.gm+X.gc*u.fill;cell.set(i,GX,.34+i*GH,GZ0,1,over?C('#ff2a12'):a?warm:b?orange:blue,(over?1.5:a?1.1:b?(hot?.22:1.5):.035)*F.mem)}cell.done();
   const nf=m=='mem'?D.ctx:m=='kv'||m=='ctx'?D.res:6,kf=m=='kv'||m=='ctx'?D.fill:m=='mem'?1:3;X.fl=damp(X.fl,nf,6,dt);X.kf=damp(X.kf,kf,6,dt);
   for(let i=0;i<17;i++){const s=clamp(X.fl-i+(i==0?1:0),0,1),f=clamp(X.kf-i,0,1);if(i<16)floors.set(i,AX,.37+i*FH,AZ,clamp(X.fl-i,0,1),cB.copy(blue).lerp(orange,f),(f>.5?1.25:.09)*X.pw*F.ctx);slabs.set(i,AX,.3+i*FH,AZ,i<=X.fl+.01?Math.max(s,i<=X.fl?1:0):0,white,.05*X.pw*F.ctx)}floors.done();slabs.done();colA.scale.y=Math.max(.01,X.fl*FH);beacon(now);
   ga.visible=!view.sansArch&&!['moe','deep','gpu','speed'].includes(m);
   // Quartiers
   const moe=m=='moe'||m=='deep',set=new Map(moe?D.awake.map((x,i)=>[x,i]):[]),el=now-drawT;U.uQ.value=m=='q'&&D.bits<16?Math.min(15,2**D.bits-1):0;
   VX.set(m=='q'?{16:0,8:1,4:2,2:3}[D.bits]:m=='mem'&&D.quant?2:0,dt);
   // Inférence : la vague part de la porte, une rangée de quartiers par couche
   const inf=view.inf,gpu=inf=='loop'||D.sub==1,ik=(inf||'')+D.sub;if(X.ik!==ik){X.ik=ik;X.it=0}X.it=(X.it||0)+dt*live;
   const cur=calm?(gpu?5:50):inf=='loop'?(X.it*5)%16:gpu?(X.it*8)%18:(X.it*22)%300;
   const e=$('inf');if(e){const n=calm?3:Math.floor(X.it*5/16)%4,t=['bleu','ce','matin'].slice(0,n).join(' ')+' ...';if(e.textContent!==t)e.textContent=t}
   const base=inf?.07:moe?.035:m=='speed'?.1:m=='gpu'?.75:m=='kv'||m=='ctx'?.22:.85;X.lum=damp(X.lum,base,4,dt);const act=[0,0,0];let lit=0;
   pod.forEach((p,i)=>{const src=m=='gpu'?(p.h*100<D.gpu?0:1):p.h<.16?0:p.h<.5?1:2,sc3=[warm,blue,violet][src],on=set.has(i),rdy=on&&(m!='deep'||calm||el>[.2,1.1,2.4][src]);if(on)act[src]=1;if(rdy)lit++;let v=rdy?1:0;if(inf){const row=Math.round(p.z/.92+6.5),L=12-row;if(inf=='cut')v=0;else if(gpu){const q=Math.floor(cur);v=L==q?1:L<q?.04:0}else{const n=L*20+(i%20);v=n<=cur&&n>cur-8?1:n<cur?.04:0}}p.l=damp(p.l,v,inf?14:6,dt);
    const c=cB.copy(m=='deep'||m=='gpu'?sc3:warm).lerp(orange,m=='deep'?0:p.l);city.light(i,c,(X.lum+(m=='deep'?.16:0)+p.l*2.9)*X.pw*F.haut);beams.set(i,p.x,p.z,moe?p.l*X.pw:0,c);
    tile.setColorAt(i,cc.copy(c).multiplyScalar((p.l*2.6+(m=='deep'?.045:m=='gpu'?.05:.006))*X.pw))});city.flush();tile.instanceColor.needsUpdate=true;beams.done(moe);
   const k=X.pw,gp=D.gpu/100;cabN.forEach(q=>{q.uP.value+=dt*1.6*live;q.uK.value=k*F.lig*(m=='deep'?.25+act[0]*1.3:m=='gpu'?gp*1.4:1)});cabR.forEach(q=>{q.uP.value+=dt*.8*live;q.uK.value=m=='fit'?.03:k*(foc=='lig'?F.lig*1.3:F.autre)*(m=='deep'?.2+act[1]*1.6:m=='gpu'?(1-gp)*1.8:.35)});cabD.forEach(q=>{q.uP.value+=dt*(m=='fit'&&swap()?1.1:.42)*live;q.uK.value=m=='fit'?(swap()?3:D.mem&&D.fm==2?.9:.05):k*(foc=='lig'?F.lig*1.3:F.autre)*(m=='deep'?.2+act[2]*2:m=='gpu'?.05:.35)});
   regP.core.material.emissiveIntensity=3.2*F.autre;nearP.core.material.emissiveIntensity=3.2*k*Math.max(F.mem,Math.min(1,F.lig))*(m=='gpu'?.3+gp:1);
   // Les habitants SORTENT de la ville. Passé la porte, le groupe est devenu un mot
   const sp=now*.46*live+4;inW.forEach((q,j)=>{q.visible=view.inf=='cut';if(q.visible)for(let i=0;i<6;i++)man(w(g,(i%3-1)*.34,.07,7.5+j*2.1+(i>2?.36:0)),V(0,0,-1),.3,i+j*6,now*.8*live+i,true)});
   if(!view.inf||view.inf=='loop')for(let i=0;i<96;i++){const z=-5.2+((i*.618%1)*19+sp)%19,o=(i*.754%1-.5),s=clamp((z+5.2)*4,0,1)*clamp((13.8-z)*5,0,1);if(z>6.6&&((z-sp)%2.7+2.7)%2.7>1.5)continue;const mx=o*(z>5.4&&z<7.6?1:1.25),my=z>6.15?.07:.12,ms=.3*s*(X.pw<.2?0:1);if(VX.lv==3)VX.steve(mx,my,z,ms,i,z+20,z>6.6);else man(w(g,mx,my,z),V(0,0,1),ms,i,z+20,z>6.6)}
   outW.forEach((q,j)=>{if(view.inf){const k=Math.floor((X.it||0)*5/16)%4;q.visible=view.inf=='loop'&&j==0&&k>0;if(q.visible){q.position.set(0,1.05,8.6);q.material.map=wt[2+k];q.material.opacity=1}return}const s=sp/2.7,f=s-Math.floor(s),n=Math.floor(s)-j,z=7.2+(f+j)*2.7-.75;q.position.set(0,1.05+.0*z,z);q.material.map=wt[((n%9)+9)%9];q.material.opacity=Math.min(1,F.sortie)*clamp((z-6.7)*1.4,0,1)*clamp((13.6-z)*.9,0,1)*(X.pw<.2?0:1);q.visible=q.material.opacity>.01})}
  if(near('trail')){cars(now);const lie=!!view.lie,ww=lie?[0,1.7,0]:view.dec||D.w,sum=ww.reduce((a,b)=>a+b,0);
   // En changeant de situation, chacun garde sa place dans la file et glisse vers sa nouvelle avenue : jamais d'attroupement
   if(wasLie!==lie){if(wasLie!==null)walk.forEach(a=>{a.p=a.c;a.b=0;a.c=lie?1:pick(ww)});wasLie=lie;if(lie)calmCrowd()}
   for(let i=0;i<3;i++){tw[i]=damp(tw[i],lie?(i==1?1:0):ww[i]/sum,4,dt);fl[i]=Math.max(0,fl[i]-dt*.55);tint[i].lerp(aim[i],calm?1:1-Math.exp(-7*dt));const dim=only>=0&&only!=i?.3:1;rib[i].set(Math.min(1.5,tw[i]*1.45)*(1+.18*fl[i]));const m=rib[i].m.material;m.color.copy(tint[i]).multiplyScalar((.62+1.1*fl[i])*dim);m.opacity=(.34+tw[i]*.45+.2*fl[i])*(dim<1?.6:1);goal[i].visible=!lie;const g=goal[i].userData.t;g.light(0,tint[i],((.9+tw[i]*1.7)+3.2*fl[i])*dim);g.flush();
    const o=cry[i],u=o.userData;u.t+=dt;const e=calm?1:clamp(u.t*3,0,1);o.visible=!lie&&u.t<2.4;o.position.set(u.x,1+(1-(1-e)**3)*.7,u.z);o.scale.set(4.8*(.4+.6*e),1.5*(.4+.6*e),1);o.material.opacity=clamp((2.4-u.t)*1.6,0,1)}
   pit.visible=lie;
   walk.forEach((a,i)=>{a.t+=dt*.033*live;if(a.t>1){a.t-=1;a.c=lie?1:pick(ww);a.p=undefined}a.b=Math.min(1,(a.b??1)+dt*.9);const c=curves[a.c],p=c.getPointAt(a.t),d=c.getTangentAt(a.t);if(a.p!==undefined&&a.b<1&&!calm)p.lerp(curves[a.p].getPointAt(a.t),1-ease(a.b));p.x-=d.z*a.o;p.z+=d.x*a.o;p.y=.064;man(p.add(gt.position),d,.31*(a.t>.96?(1-a.t)/.04:a.t<.04?a.t/.04:1),i,a.t*c.getLength())});
   for(let i=run.length;i--;){const a=run[i];a.t+=dt*a.v;a.a+=dt;if(a.t>=1){run.splice(i,1);continue}if(a.t<0)continue;const c=curves[a.c],p=c.getPointAt(a.t),d=c.getTangentAt(a.t);p.x-=d.z*a.o*(.5+tw[a.c]);p.z+=d.x*a.o*(.5+tw[a.c]);p.y=.066;men.put(p.add(gt.position),d,.35*Math.min(1,a.a*4,(1-a.t)*20),cB.copy(tint[a.c]).multiplyScalar(1.5),a.k,a.t*c.getLength(),0)}}
  if(near('gal')){phase=D.run?phase+dt*2.6*D.lanes*live:0;rows.forEach((r,j)=>{r.q.visible=j<2||D.q35;if(!r.q.visible)return;const n=j==2?3:r.n,k=Math.floor(phase/n),u=phase-k*n,done=k>=PHRASE.length,ids=j==2?[0,1,2].map(i=>(k*11+i*13)%35):null;X['lw'+j]=damp(X['lw'+j]??1,D.lanes==2?2:1,5,dt);r.c.m.scale.set(1,X['lw'+j],X['lw'+j]);r.c.m.position.y=-(X['lw'+j]-1)*.4;r.c.uP.value=phase;r.c.uK.value=done?.15:1.3;
    for(let i=0;i<r.n;i++){const at=ids?ids.indexOf(i):i,on=D.run&&!done&&at>=0&&u>=at;r.lv[i]=damp(r.lv[i],on?1:0,on?16:7,dt);r.t.light(i,cB.copy(warm).lerp(orange,ids?r.lv[i]:0),.1+r.lv[i]*2);r.tl.set(i,r.l[i*2].x,.1,r.l[i*2].z,1,warm,.01+r.lv[i]*.9)}r.t.flush();r.tl.done();
    const f=clamp(u/Math.min(n,5),0,1),o=k>0&&k<=PHRASE.length?(done?clamp(1-(phase-PHRASE.length*n)/3,0,1):1-f**3):0;r.w.material.map=wt[clamp(k-1,0,8)];r.w.position.set(r.ex+1+f*3.4,1.1,0);r.w.material.opacity=o;r.w.visible=o>.01;if(o>.01)for(let i=0;i<6;i++)man(w(gg,r.ex+.5+f*3.4+(i%3)*.4,.05,RZ[j]+(i%2-.5)*.45),V(1,0,0),.33*Math.min(1,o*2),i,f*3.4+k*3.4,1);
    const e=$('mots'+j),t=PHRASE.slice(0,k).join(' ')+(done?' (fini)':' ...');if(e&&e.textContent!==t)e.textContent=t})}
  if(near('two')){const tl=view.both?[1,1]:D.local?[1,0]:[0,1];r2.forEach((r,j)=>{rw[j]=damp(rw[j],tl[j],4,dt);r.uK.value=rw[j]*1.8;r.uP.value+=dt*(j?.5:1.4)*live;r.m.visible=rw[j]>.02});big.light(0,blue,.75);big.flush()}
  men.end();bugs.end();VX.end()};
 const cB=C('#000');
 const frame=ms=>{const raw=(ms-last)/1000||0,dt=Math.min(.05,raw);last=ms;now+=dt;
  if(next){fade=Math.max(0,fade-dt*3.6);if(fade===0){for(const k of['cx','cy','cz','az','el','r','off','oy','dx']){delete tw2[k];delete X[k]}const v=next;next=null;place(v);X.r*=1.12;to('r',v.r,2)}}else fade=Math.min(1,fade+dt*2.4);
  for(const k in tw2){const t=tw2[k],u=clamp((now-t.s)/t.d,0,1);X[k]=t.a+(t.b-t.a)*ease(u);if(u>=1)delete tw2[k]}
  if(!view)return;zc=damp(zc,drag.z,9,dt);X.px=damp(X.px??0,drag.x,9,dt);X.py=damp(X.py??0,drag.y,9,dt);U.uT.value=now;step3(dt);
  // Si la machine peine, on allège : résolution d'abord, puis pas de brume, puis reflets
  if(!calm&&raw<.5){slow=raw>.03?slow+raw:Math.max(0,slow-raw*2);if(slow>2.5){slow=0;if(PR>.6){PR*=.8;size()}else if(VN>12)VN=12;else REF=0}}
  const narrow=clamp(1.5/cam.aspect,.9,view.st=='hook'?1.15:2.9),az=X.az+drag.az+Math.sin(now*.22)*.05*(calm?0:1),el=clamp(X.el+drag.el,.06,1.45),zi=Math.min(1,zc),r=X.r*narrow*zc,cx=X.cx+X.px,cy=.22+(X.cy-.22)*Math.sqrt(zi),cz=X.cz+X.py,ox=W*(X.off+(W<640&&LB.length?.06:0))*zi-(X.dx=damp(X.dx??centrage(narrow),centrage(narrow),5,dt))*zi,oy=H*X.oy*zi;cam.near=clamp(r*.03,.03,.5);
  cam.position.set(cx+Math.sin(az)*Math.cos(el)*r,Math.max(.16,cy+Math.sin(el)*r),cz+Math.cos(az)*Math.cos(el)*r);cam.lookAt(cx,cy,cz);cam.setViewOffset(W,H,ox,oy,W,H);cam.updateMatrixWorld();
  key.target.position.set(cx,0,cz);key.position.set(cx+16,30,cz-14);rim.target.position.set(cx,0,cz);rim.position.set(cx-14,7,cz+16);floor.position.set(cx,0,cz);sky.position.set(cx,0,cz);
  const hook=view.st=='hook',G0=groups[view.st].position,pw=view.st=='city'?X.pw??1:1;floor.visible=!hook;hills.visible=!hook;hills.position.copy(G0);sky.material.uniforms.uD.value=hook?1:0;
  key.color.set(hook?'#ffc48a':'#b4c4f2');key.intensity=hook?6:2.1;hemi.color.set(hook?'#a9b6cc':'#4f6e86');hemi.groundColor.set(hook?'#5a4028':'#241a10');hemi.intensity=hook?2.6:1.05;if(hook)key.position.set(cx-17,17,cz-9);rim.intensity=hook?.25:.7;
  {const e=clamp(r*(hook?.62:.5),hook?1.6:3,26),c=key.shadow.camera;if(Math.abs(c.right-e)>e*.04){c.left=c.bottom=-e;c.right=c.top=e;c.updateProjectionMatrix()}key.shadow.normalBias=.0016*e;key.shadow.radius=hook?2.5:3.5}
  LP[view.st].forEach((q,i)=>{const fk=view.st=='city'?[Math.max(F.mem,F.lig),F.autre,F.autre,F.sortie][i]:1,pwi=pw*Math.min(1.25,fk);pl[i].position.set(G0.x+q[0],q[1],G0.z+q[2]);pl[i].color.set(q[3]);pl[i].intensity=q[4]*pwi;volM.uniforms.L.value[i].set(G0.x+q[0],q[1],G0.z+q[2],q[4]*pwi*.16);volM.uniforms.K.value[i].set(q[3])});
  R.info.reset();R.shadowMap.needsUpdate=true;U.uE.value=0;
  if(!hook&&REF){cam2.position.set(cam.position.x,-cam.position.y,cam.position.z);cam2.up.set(0,1,0).applyQuaternion(cam.quaternion);cam2.up.y*=-1;cam2.lookAt(cx,-cy,cz);cam2.near=cam.near;cam2.fov=cam.fov;cam2.aspect=cam.aspect;cam2.setViewOffset(W,H,-ox,oy,W,H);cam2.updateMatrixWorld();
   floor.visible=false;under.forEach(o=>o.visible=false);R.setRenderTarget(rt.refl);R.render(sc,cam2);floor.visible=true;under.forEach(o=>o.visible=true);U.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(cam2.projectionMatrix).multiply(cam2.matrixWorldInverse)}U.uRS.value=REF;
  R.setRenderTarget(rt.main);R.render(sc,cam);
  U.uE.value=1;R.setRenderTarget(rt.emit);if(hook)R.clear();else R.render(sc,cam);U.uE.value=0;
  let src=rt.emit;rt.dn.forEach((t,i)=>{dnM.uniforms.k0.value=i?0:1;dnM.uniforms.t.value=src.texture;dnM.uniforms.p.value.set(1/src.width,1/src.height);pass(dnM,t);src=t});
  for(let i=4;i>=0;i--){upM.uniforms.t.value=src.texture;upM.uniforms.s.value=rt.dn[i].texture;upM.uniforms.p.value.set(1/src.width,1/src.height);pass(upM,rt.up[i]);src=rt.up[i]}
  {const u=volM.uniforms;u.s.value=key.shadow.map.texture;u.ip.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);u.c.value.copy(cam.position);u.n.value=VN;u.ph.value=now*.25;u.f.value=(hook?.35:view.fog??1);u.kc.value.set(hook?'#ffd2a0':'#8fa3d8');pass(volM,rt.vol)}
  {const u=grade.uniforms;u.t.value=rt.main.texture;u.b.value=src.texture;u.o.value=rt.vol.texture;u.p.value.set(.75/rt.vol.width,.75/rt.vol.height);u.k.value=calm?1:fade;u.x.value=hook?1.25:1.14;u.zn.value=cam.near;u.fo.value=r;u.dof.value=hook?.42:0;u.ar.value=cam.aspect;u.h.value=calm?0:now*60%97;pass(grade,null)}
  labels()};
 let LB=[],TW=0;
 const setLabels=a=>{const b=$('labs');b.innerHTML=a.map((l,i)=>`<div class="lab${l.up?' up':''}" style="opacity:0${l.col?`;--hot:${l.col}`:''}"><i>${String(i+1).padStart(2,'0')}</i>${l.hide?`<button data-r="${esc(l.k)}">Nommer</button>`:`<b>${esc(l.n)}</b>${l.s?`<span>${esc(l.s)}</span>`:''}${l.p?`<span class="para">${l.intro?`<em>${esc(l.intro)}</em>`:''}${l.p.map(([g,x])=>`<span><strong>${esc(g)}</strong> : ${esc(x)}</span>`).join('')}</span>`:''}`}</div>`).join('');$('lines').innerHTML=a.map(()=>'<path/><circle class="r" r="9"/><circle class="d" r="3"/>').join('');LB=a.map((l,i)=>({...l,el:b.children[i],s:[...$('lines').children].slice(i*3,i*3+3),t:l.quick==2?now-9:now+(l.quick?0:1.1)+i*.12}));b.querySelectorAll('button').forEach(b=>b.onclick=()=>{D.seen.add(b.dataset.r);show()});
  // Largeur réelle du texte des étiquettes, numéro compris : elle sert au centrage
  const rg=document.createRange();TW=28+Math.max(0,...[...b.querySelectorAll('b,span,button')].map(n=>(rg.selectNodeContents(n),rg.getBoundingClientRect().width)))};
 const colonne=()=>Math.min(W-228,W*.735,W-TW-24),pv=V(0,0,0),labels=()=>{if(!LB.length)return;const sm=W<640,lx=sm?W-140:colonne()+(X.dx||0),foot=$('foot').offsetTop,P=LB.map(l=>{pv.copy(A[l.k]()).project(cam);return{l,x:(pv.x+1)/2*W,y:(1-pv.y)/2*H}});if(!view.idx)P.sort((a,b)=>a.y-b.y);
  const gapY=sm?48:62,t0=sm?96:134;let y=t0;P.forEach(p=>{p.h=Math.max(gapY-8,p.l.el.offsetHeight)+10;p.ly=Math.max(y,p.l.wy>(sm?.5:0)?H*p.l.wy:p.y-13);y=p.ly+p.h});if(view.idx){const all=P.reduce((s,p)=>s+p.h,0);let top=Math.max(t0,Math.min(H*.3,foot+18-all));P.forEach(p=>{p.ly=top;top+=p.h})}let m=foot+18;for(let i=P.length;i--;){P[i].ly=Math.max(t0+i*36,Math.min(P[i].ly,m-P[i].h));m=P[i].ly}
  P.forEach(p=>{const u=(calm?1:clamp((now-p.l.t)/.6,0,1))*(next?0:1),e=ease(u),{el,s}=p.l,ty=p.ly+13,ex=lx-10,x=p.x+(ex-p.x)*e;el.style.opacity=u;el.style.transform=`translate(${lx+10*(1-e)}px,${p.ly}px)`;const vis=p.x>-20&&p.x<lx-6&&p.y>50&&p.y<foot+60,foc=view.foc,on=foc==p.l.k,dk=foc&&!on?.4:1;el.style.opacity=vis?u*dk:0;el.classList.toggle('on',on);s.forEach(q=>q.style.opacity=dk<1?.3:'');const kx=Math.max(p.x+10,ex-24);s[0].setAttribute('d',u<1?`M${p.x} ${p.y}L${x} ${p.y+(ty-p.y)*e}`:`M${p.x} ${p.y}L${Math.min(kx,ex)} ${ty}L${ex} ${ty}`);for(const c of[s[1],s[2]]){c.setAttribute('cx',p.x);c.setAttribute('cy',p.y)}s.forEach(q=>q.style.visibility=u>0&&vis?'':'hidden')})};
 const tick=ms=>{requestAnimationFrame(tick);frame(ms)};requestAnimationFrame(tick);
 return{shout,calmCrowd,only(i){only=i},zoom,unzoom,setView,setLabels,X,race(){phase=0},draw(){drawT=now},info:()=>({calls:R.info.render.calls,tris:R.info.render.triangles,PR,VN,REF})};
}

