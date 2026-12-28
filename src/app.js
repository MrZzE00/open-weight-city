const load=()=>{const c=cand();if(c)D.w=c.map(x=>x[1]);D.votes=[0,0,0];D.hit=-1;D.pick=-1;D.was=undefined;clearTimeout(load.t);G?.calmCrowd()};
const act=a=>{const n=+a.slice(1);
 if(a=='wifi')D.wifi=!D.wifi;else if(a=='go'){let r=Math.random()*D.w.reduce((x,y)=>x+y,0),i=0;while((r-=D.w[i])>0&&i<2)i++;const w=cand()[i][0];D.pick=i;D.hit=-1;G?.shout(i,hue(w,i),w,46);G?.only(i);load.t=setTimeout(()=>{D.words.push(w);load();show()},calm?900:2600)}
 else if(a=='wr'){D.words=[];load()}else if(/^w\d/.test(a)){D.was=pct(D.w,n);D.w[n]+=22;D.votes[n]++;D.hit=n;const w=cand()[n][0];G?.shout(n,hue(w,n),w+' !',30)}else if(a=='quant')D.quant=!D.quant;
 else if(a=='rn'){D.sub=Math.min(8,D.sub+1);ligSet()}else if(a=='rz'){D.sub=0;ligSet()}else if(a=='fill')D.fill=Math.min(D.res,D.fill+1);else if(a=='fresh'){D.sub=0;D.fill=1}else if(/^b\d/.test(a))D.bits=n;else if(a=='race'){D.run=true;G?.race()}else if(a=='q35'){D.q35=!D.q35;D.run=true;G?.race()}else if(a=='lane'){D.lanes=3-D.lanes;D.run=true;G?.race()}else if(a=='draw'){draw9();D.mots[VIEWS[S[cur].id](step)[2]]++}
 else if(a=='all')['haut','ctx','mem','lig','sortie'].forEach(k=>D.seen.add(k));else if(a=='none')D.seen.clear();
 else if(/^[mfk]\d/.test(a)){if(a[0]=='m'){if(!D.mem)D.proc=[5];D.mem=n}else if(a[0]=='f')D.fm=n;else D.proc=D.proc.includes(n)?D.proc.filter(i=>i!=n):[...D.proc,n];D.sub=SUBS.choisir[step]-1}else if(/^T\d/.test(a)){D.temp=n/10;const p=TREE[''].map(([k,x])=>D.temp?x**(1/D.temp):k=='bleu'?1:0),s=p.reduce((a,b)=>a+b,0);D.w=p.map(x=>x/s*100)}else if(a=='far')D.local=false;else if(a=='loc')D.local=true;else if(/^u\d/.test(a))D.sub=n;
 else if(a=='copy'){const b=document.querySelector('[data-a=copy]');navigator.clipboard.writeText(CMD).then(()=>b.textContent='Copié',()=>b.textContent='Sélectionnez le texte');return}
 show();document.querySelector(`[data-a="${a}"]`)?.focus({preventScroll:true})};
$('ctl').onclick=e=>{const b=e.target.closest('[data-a]');if(b)act(b.dataset.a)};
$('ctl').oninput=e=>{const i=e.target;if(['ctx','gpu','res','fill'].includes(i.id)){D[i.id]=+i.value;D.fill=Math.min(D.fill,D.res);const h=document.createElement('div');h.innerHTML=CTL[i.id=='fill'?'res':i.id]();const ns=h.children,os=$('ctl').children;const hs=h.querySelectorAll('label span'),hi=h.querySelectorAll('input');$('ctl').querySelectorAll('label span').forEach((x,j)=>x.textContent=hs[j].textContent);$('ctl').querySelectorAll('input').forEach((x,j)=>x.value=hi[j].getAttribute('value'));const a=$('ctl').querySelector('.say'),b=h.querySelector('.say');a.innerHTML=b.innerHTML;if(i.id=='res')G?.setView(VIEWS[S[cur].id](step)[0]);labs()}};
/* ---------- Affichage ---------- */
let labKey='';
const labs=()=>{const v=VIEWS[S[cur].id](step),k=JSON.stringify(v[1]),fresh=cur+'/'+v[1].map(l=>l.k+!!l.hide).join();if(k===labs.k)return;const same=fresh===labKey;labKey=fresh;labs.k=k;G?.setLabels(same?v[1].map(l=>({...l,quick:2})):v[1])};
// En entrant dans une démo, on remet l'état attendu
const enter=()=>{const k=S[cur].id+step;if(enter.k===k)return;if(S[cur].id=='quantization'&&!/^quantization/.test(enter.k))D.bits=16;if(S[cur].id=='quartiers'&&!/^quartiers/.test(enter.k))D.mots={moe:0,deep:0};enter.k=k;const i=k;D.foc=0;D.sub=0;ligSet();if(k=='ligne2'||k=='ligne4')G?.race();if(i=='quartiers2')D.mots.moe=0;if(i=='quartiers4'){D.mots.deep=0;draw9()}if(i=='relier2')Object.assign(D,{res:12,fill:9});if(i=='verifier1'||i=='foule1'){D.words=[];load()}else if(D.pick>=0)load();if(i=='installer3')D.gpu=30;if(i=='installer2')D.gpu=100};
const show=()=>{enter();const s=S[cur],v=VIEWS[s.id](step),st=s.steps[step];G?.setView(v[0]);labs();
 const c=v[2]?CTL[v[2]]():'';if(show.c!==c){$('ctl').innerHTML=show.c=c;$('ctl').hidden=!c}
 $('head').firstElementChild.style.visibility=v[0].photo?'hidden':'';
 // Sans les notes, la salle ne voit que les phrases qui lui sont destinées, pas les indications de mise en scène
 $('sub').textContent=v[0].photo||v[2]=='card'||(v[2]=='cmd'&&step==0)||(document.body.classList.contains('solo')&&st[1][0]!='«')?'':st[1]};
const go=(i,k=0,hash=true)=>{i=clamp(i,0,S.length-1);const n=i!==cur||!go.ran;go.ran=1;cur=i;const s=S[i];if(n&&s.id=='ligne')G?.race();step=k<0?s.steps.length-1:clamp(k,0,s.steps.length-1);
 if(n){$('title').textContent=i?s.title:'Une mégalopole dans mon laptop : comprendre l’IA open weight';$('when').textContent=`${s.a} à ${s.b} · ${min(s.b)-min(s.a)} min`;$('goal').textContent='But : '+s.goal;$('tech').innerHTML=s.tech?`<b>${esc(s.tech[0])}</b><span>dans la ville : ${esc(s.tech[1])}</span>`:'';if(s.ex)$('tech').insertAdjacentHTML('beforeend',`<small>${esc(s.ex)}</small>`);
  $('notes').innerHTML=s.notes.map(([k,v])=>k=='list'?`<ol>${v.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:k=='code'?`<pre>${esc(v)}</pre>`:k=='qa'?v.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join(''):k=='p'?`<h3>${esc(v)}</h3>`:`<h3>${esc(k)}</h3><p>${esc(v)}</p>`).join('');
  $('steps').innerHTML=s.steps.map((r,j)=>`<li><button data-s="${j}"><time>${r[0]}</time><span><b>${esc(r[1])}</b><p>${esc(r[2])}</p></span></button></li>`).join('');
  document.querySelector('aside').scrollTop=0;if(hash&&location.hash.slice(1)!==s.id)location.hash=s.id}
 document.querySelectorAll('#steps button').forEach((b,j)=>j==step?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
 document.querySelectorAll('nav button').forEach((b,j)=>{b.className=j<i?'done':'';if(j==i){b.setAttribute('aria-current','page');b.style.setProperty('--p',(step+1)/s.steps.length*100+'%');const nv=b.parentElement;nv.scrollTo({left:b.offsetLeft-nv.clientWidth/2+b.clientWidth/2,behavior:calm?'auto':'smooth'})}else b.removeAttribute('aria-current')});
 show();gapT()};
const flow=d=>step+d>=S[cur].steps.length?cur<S.length-1&&go(cur+1):step+d<0?cur&&go(cur-1,-1):go(cur,step+d);
document.querySelector('nav').innerHTML=S.map((s,i)=>`<button data-i="${i}" title="${esc(s.title)}" style="flex-grow:${min(s.b)-min(s.a)}"><time>${s.a}</time>${esc(s.short)}</button>`).join('');
document.querySelector('nav').onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i)};
$('steps').onclick=e=>{const b=e.target.closest('button');if(b)go(cur,+b.dataset.s)};
document.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>G?.zoom(+b.dataset.z));$('zr').onclick=()=>G?.unzoom();
// Télécommande : mêmes sous-étapes que les flèches, puis le moment, puis la séquence. Un appui long est ignoré.
addEventListener('keydown',e=>{const next=()=>sub(1,e.repeat)||e.repeat||flow(1),prev=()=>sub(-1,e.repeat)||e.repeat||back(()=>flow(-1));if(e.ctrlKey||e.metaKey||e.altKey||(e.target.matches('input')&&!e.key.startsWith('Page')&&!(['memoire','kv'].includes(S[cur].id)&&[' ','ArrowDown','ArrowUp'].includes(e.key))))return;const k=e.key,f={'+':()=>G?.zoom(.7),'=':()=>G?.zoom(.7),'-':()=>G?.zoom(1.43),'0':()=>G?.unzoom(),ArrowRight:()=>go(cur+1),ArrowLeft:()=>go(cur-1),ArrowDown:()=>sub(1,e.repeat)||go(cur,step+1),ArrowUp:()=>sub(-1,e.repeat)||back(()=>go(cur,Math.max(0,step-1))),PageDown:next,PageUp:prev,n:solo,N:solo}[k]||(k==' '&&!e.target.closest('button,summary')?next:null);if(f){e.preventDefault();f()}});
const solo=()=>{const s=document.body.classList.toggle('solo');$('toggle').setAttribute('aria-pressed',!s);if(go.ran)show()};$('toggle').onclick=solo;
$('full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>{$('full').textContent='Plein écran indisponible'})};
// Chrono
let acc=0,t0=null;const el=()=>acc+(t0?Date.now()-t0:0);
const gapT=()=>{const x=Math.floor(el()/1000),p=n=>String(n).padStart(2,'0');$('t').textContent=`${Math.floor(x/3600)}:${p(Math.floor(x/60)%60)}:${p(x%60)}`;const s=S[cur],a=min(s.steps[step][0]),b=step+1<s.steps.length?min(s.steps[step+1][0]):min(s.b),m=x/60;$('gap').textContent=!t0&&!acc?'Chrono à l’arrêt':m<a?`${Math.ceil(a-m)} min d’avance`:m>b?`${Math.ceil(m-b)} min de retard`:'Dans les temps';$('play').textContent=t0?'Pause':acc?'Reprendre':'Démarrer'};
$('play').onclick=()=>{if(t0){acc=el();t0=null}else t0=Date.now();gapT()};$('zero').onclick=()=>{acc=0;t0=t0?Date.now():null;gapT()};setInterval(gapT,500);
addEventListener('hashchange',()=>{const i=S.findIndex(s=>s.id===location.hash.slice(1));if(i>=0&&i!==cur)go(i,0,false)});
const start=d=>{d=d||{};acc=d.acc||0;t0=d.t0||null;if(d.solo)solo();draw9();const i=S.findIndex(s=>s.id===location.hash.slice(1));go(d.cur??Math.max(0,i),d.step||0,false)};
window.claude?.hot?.snapshot?.(()=>({cur,step,acc,t0,solo:document.body.classList.contains('solo')}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data);
}
