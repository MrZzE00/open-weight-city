// ---- second aspect (touche A) : le visage. Tout ce qui est personnel (tête, texture du corps) tient dans visage.js,
// posé à côté de la page et ignoré par git. Sans ce fichier, le compagnon reste en néon.
// La tête est dessinée par son propre moteur (fourni par visage.js), puis composée ici, chaque pixel à sa profondeur.
let voulu=false,aspectReel=false,demande=false,tete=null,reel=null,carton=null,align=null;
function chargerVisage(){demande=true;const s=document.createElement('script');s.src='visage.js';
 s.onload=()=>greffer(window.__VISAGE).catch(e=>console.warn('visage',e));s.onerror=()=>{demande=false;s.remove();console.info('visage.js absent : aspect néon seulement')};document.head.append(s)}
async function greffer(d){
 const moteur=await window.__TETE.creer(d);
 // la tête du corps d'origine est retirée, la sienne prend sa place
 const coupe=sous('Head'),j=gS.attributes.aJ.array,w=gS.attributes.aW.array,t=new Float32Array(j.length/4),P=gS.attributes.position.array,mn=[9,9,9],mx=[-9,-9,-9];
 for(let i=0;i<t.length;i++){for(let k=0;k<4;k++)if(coupe.has(j[i*4+k]))t[i]+=w[i*4+k];if(t[i]>.9)for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],P[i*3+k]);mx[k]=Math.max(mx[k],P[i*3+k])}}
 gS.setAttribute('aT',new T.BufferAttribute(t,1));gS.setAttribute('aU',new T.BufferAttribute(bin(d.uv,Float32Array),2));
 const tex=new T.TextureLoader().load(d.tex);tex.flipY=false;
 reel=new T.Mesh(gS,new T.ShaderMaterial({uniforms:{...U,uTex:{value:tex}},
  vertexShader:commun+'attribute vec2 aU;attribute float aT;varying vec2 vU;varying float vT;void main(){vU=aU;vT=aT;gl_Position=projectionMatrix*modelViewMatrix*vec4(eclat(),1.);}',
  fragmentShader:'uniform sampler2D uTex;uniform float uA;varying float vA,vE,vT;varying vec2 vU;varying vec3 vN;void main(){if(vT>.5||(vA<.5&&vE<.2))discard;vec3 c=pow(texture2D(uTex,vU).rgb,vec3(2.2));float lum=dot(c,vec3(.3,.59,.11)),jour=max(dot(vN,normalize(vec3(.35,.55,.75))),0.);gl_FragColor=vec4(mix(vec3(lum),c,.85)*(.28+.8*jour)*.6+.18*vec3(.03,.1,.22)*pow(max(0.,1.-abs(vN.z)),2.)+vec3(.8,.8,2.2)*vE,1.);gl_FragColor.rgb*=uA*uA;}'}));
 reel.frustumCulled=false;reel.renderOrder=32;reel.visible=false;racine.add(reel);
 carton=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:true,uniforms:{uT_:{value:null},uC:{value:new T.Vector4()},uP:{value:new T.Vector2()},uS:{value:1},uD_:{value:0},uVis:{value:1},uA:U.uA},
  vertexShader:'uniform vec4 uC;varying vec2 v;void main(){v=uv;gl_Position=vec4(uC.xy+position.xy*uC.zw,0.,1.);}',
  // à gauche de l'image reçue la couleur, à droite la distance : le col et les mains passent devant quand il le faut
  fragmentShader:'uniform sampler2D uT_;uniform float uVis,uS,uD_,uA;uniform vec2 uP;varying vec2 v;void main(){vec4 c=texture2D(uT_,vec2(v.x*.5,v.y));if(c.a<.01)discard;float z=-((texture2D(uT_,vec2(v.x*.5+.5,v.y)).r-.5)*3.+uD_)*uS;gl_FragDepth=(uP.x*z+uP.y)/(-z)*.5+.5;gl_FragColor=vec4(pow(c.rgb,vec3(2.2))*vec3(1.17,.94,1.05)*uA*uA,c.a*uVis);}'}));
 carton.frustumCulled=false;carton.renderOrder=32.5;carton.visible=false;sc.add(carton);
 // taille et place de la tête : 92 %, le bas du cou fixe quelle que soit la taille
 const s=.285*.92,b=moteur.boite;
 align=new T.Matrix4().makeScale(s,s,s).setPosition(0,mx[1]-(b.max.y+.19)*.285+.19*s+.002,mx[2]-b.max.z*.285);
 tete=moteur}
function aspect(){aspectReel=voulu&&!!tete;fil.visible=pts.visible=brume.visible=surf.visible=fond.visible=!aspectReel;if(aspectReel)arcs.visible=false;if(reel)reel.visible=aspectReel;if(aspectReel)masque.visible=false}
function poseTete(r,vis,dt){
 if(!carton)return;carton.visible=aspectReel&&racine.visible&&vis>.01;if(!carton.visible)return;
 cam.updateMatrixWorld();const vue=cam.matrixWorld.clone().invert().multiply(racine.matrixWorld).multiply(MAT[BN.Head]).multiply(align);
 const p=V(0,0,0),q=Q(),e=V(0,0,0);vue.decompose(p,q,e);const s=(e.x+e.y+e.z)/3,sansEchelle=new T.Matrix4().compose(p.divideScalar(s),q,V(1,1,1));
 const c=V(0,.22,0).applyMatrix4(sansEchelle),m=cam.projectionMatrix.elements,d=-c.z;if(d<=.1){carton.visible=false;return}
 // on ne dessine que le carré qui entoure la tête ; la caméra peut être décentrée (m[8], m[9])
 const R=.8,rx=R*m[0]/d,ry=R*m[5]/d,cx=c.x*m[0]/d-m[8],cy=c.y*m[5]/d-m[9],taille=Math.max(96,Math.min(1400,Math.ceil(ry*r.domElement.height/32)*32));
 const pr=cam.projectionMatrix.clone(),n=pr.elements,pres=Math.max(.05,d-3),loin_=d+3;n[10]=-(loin_+pres)/(loin_-pres);n[14]=-2*loin_*pres/(loin_-pres);
 pr.premultiply(new T.Matrix4().set(1/rx,0,0,-cx/rx, 0,1/ry,0,-cy/ry, 0,0,1,0, 0,0,0,1));
 const u=carton.material.uniforms;
 if(!u.uT_.value||tete.toile.height!==taille){if(u.uT_.value)u.uT_.value.dispose();u.uT_.value=new T.CanvasTexture(tete.toile);u.uT_.value.minFilter=T.LinearFilter;u.uT_.value.generateMipmaps=false}
 tete.rendre(sansEchelle.elements,pr.elements,taille,d,dt,null,true);
 u.uT_.value.needsUpdate=true;u.uC.value.set(cx,cy,rx,ry);u.uP.value.set(m[10],m[14]);u.uS.value=s;u.uD_.value=d;u.uVis.value=vis}
addEventListener('keydown',e=>{if((e.key!=='a'&&e.key!=='A')||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea'))return;voulu=!voulu;if(voulu&&!demande)chargerVisage()});
