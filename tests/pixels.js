// Cherche des pixels invalides (NaN, infinis, négatifs) dans l'image de travail.
// Sur une vraie carte graphique ils clignotent : c'est ce qui était arrivé à l'abdomen des fourmis.
const { ouvrir, egal, test } = require('./outils');
const SONDE = `window.SONDE=()=>{const t=rt.main,a=new Uint16Array(t.width*t.height*4);R.readRenderTargetPixels(t,0,0,t.width,t.height,a);
const reel=v=>{const e=v>>10&31,f=v&1023,s=v&0x8000?-1:1;return e==31?(f?NaN:s*Infinity):s*(e?2**(e-15)*(1+f/1024):2**-14*f/1024)};
let invalides=0,negatifs=0;for(let i=0;i<a.length;i+=4){const q=[reel(a[i]),reel(a[i+1]),reel(a[i+2])];if(q.some(v=>!isFinite(v)))invalides++;else if(q.some(v=>v<0))negatifs++}return[invalides,negatifs]};return window.G={`;

const verifier = (sequence, bouton) => test(`pixels ${sequence}`, async () => {
  const { page, erreurs, fermer } = await ouvrir({
    largeur: 900, hauteur: 500, ancre: '#' + sequence,
    modifier: h => { if (h.split('return{shout,').length !== 2) throw Error('point d’accroche de la sonde introuvable'); return h.replace('return{shout,', () => SONDE + 'shout,'); },
  });
  try {
    await page.waitForTimeout(3000);
    if (bouton) await page.evaluate(b => document.querySelector(`[data-a="${b}"]`).click(), bouton);
    for (const z of [1, .85, .7, .6, .5, .42, .35, .3, .25]) {
      const r = await page.evaluate(z => { G.unzoom(); G.zoom(z, 300 + (1 - z) * 400, 300); return new Promise(k => requestAnimationFrame(() => requestAnimationFrame(() => k(SONDE())))); }, z);
      egal(r, [0, 0], `zoom ${z} (invalides, négatifs)`);
    }
    egal(erreurs, [], 'erreurs JavaScript');
  } finally { await fermer(); }
});

const vues = { promenade: undefined, quantization: 'b2' };
for (const s of process.argv[2] ? [process.argv[2]] : Object.keys(vues)) verifier(s, vues[s]);
