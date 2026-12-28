{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const S=JSON.parse($('data').textContent),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const min=s=>{const[a,b]=s.split(':');return a*60+ +b},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let cur=0,step=0;
// État des démos
const D={wifi:true,w:[62,26,12],words:[],mots:{moe:0,deep:0},votes:[0,0,0],hit:-1,pick:-1,ctx:1,quant:false,lanes:1,q35:false,res:12,fill:3,rn:3,bits:16,awake:[],draws:0,seen:new Set(),mem:0,fm:-1,proc:[],temp:1,gpu:100,local:false,foc:0,sub:0,run:true};
const TREE={'':[['bleu',62],['gris',26],['vide',12]],bleu:[['et',50],['ce',32],['comme',18]],et:[['calme',55],['froid',30],['lointain',15]],ce:[['matin',52],['soir',38],['midi',10]],comme:[['toujours',48],['hier',37],['jamais',15]]};
TREE.gris=TREE.vide=TREE.bleu;
const cand=()=>TREE[D.words.length?D.words[D.words.length-1]:'']||null;
// La course : 1 tour = 1 milliard de paramètres, une phrase identique des deux côtés
const RACE=[9,14],PHRASE='Le ciel est bleu ce matin sur la ville'.split(' ');
// Tailles approchées des fichiers utilisés dans le talk
const FITM=[{n:'GLM-4 9B Q4',go:6.3},{n:'Qwen2.5 Coder 14B Q4',go:9},{n:'Qwen4 35B Q2',go:22.8,mem:12.1,table:10.7}],RND={16:'0,3862',8:'0,384',4:'0,4',2:'0,33'},nf=x=>x.toLocaleString('fr-FR');
// Applications ouvertes à côté du modèle, tailles illustratives en Go
const PROC=[['Brave, navigateur',2],['Slack',1],['Docker',4],['Éditeur de code',2],['Visio',1.5],['macOS',4]],autres=()=>D.proc.reduce((a,i)=>a+PROC[i][1],0),enMem=()=>D.fm>=0?FITM[D.fm].mem??FITM[D.fm].go:0,swap=()=>D.mem?Math.max(0,+(enMem()+autres()-D.mem).toFixed(1)):0;
// Part de la mémoire occupée par le modèle et par le contexte, selon la séquence affichée
const use=m=>m=='mem'?{model:D.quant?.3:.65,ctx:D.ctx*.036,fill:1}:m=='kv'||m=='ctx'?{model:.3,ctx:D.res*.036,fill:D.fill/D.res}:m=='q'?{model:D.bits/16*.9,ctx:0,fill:1}:m=='fit'?{model:D.mem?Math.max(0,Math.min(enMem(),D.mem-autres()))/D.mem:0,ctx:D.mem?Math.min(1,autres()/D.mem):0,fill:1}:{model:.45,ctx:.2,fill:.5};
const draw9=()=>{const s=new Set([0]);while(s.size<9)s.add(1+Math.floor(Math.random()*256));D.awake=[...s];D.draws++;G?.draw()};

/* ---------- Scène ---------- */
let G=null;
try{G=scene()}catch(e){console.warn(e);$('stage').insertAdjacentHTML('beforeend','<p id="nogl">La 3D n’a pas pu démarrer dans ce navigateur. Les séquences, les notes et les démos restent utilisables.</p>')}
