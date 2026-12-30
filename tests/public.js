// Version en ligne : aucune note de l'orateur dans le fichier, et tout le parcours se fait au doigt sur un téléphone
const { ouvrir, egal, test } = require('./outils');
const fs = require('fs'), path = require('path');
const lire = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('public : aucune note dans index.html', async () => {
  const html = lire('index.html'), donnees = JSON.parse(html.match(/<script id="data"[^>]*>([\s\S]*?)<\/script>/)[1]);
  const textes = x => typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(textes) : [];
  const prives = JSON.parse(lire('src/sequences.json')).flatMap(s => [s.goal, ...s.steps.map(p => p[1]), ...textes(s.notes)]).filter(t => t.length > 25);
  egal(prives.filter(t => html.includes(t) || html.includes(JSON.stringify(t).slice(1, -1))), [], 'textes privés retrouvés');
  egal(donnees.every(s => !s.goal && !s.notes.length && s.steps.every(p => !p[1])), true, 'données vidées');
  const voulus = JSON.parse(lire('src/sequences.json')).flatMap(s => s.steps.map(p => p[2]).filter(Boolean)), vus = donnees.flatMap(s => s.steps.map(p => p[0]));
  egal(voulus.filter(t => !vus.includes(t)), [], 'textes publics absents');
  return `${prives.length} textes cherchés`;
});

(async () => { for (const [nom, width, height] of [['portrait', 390, 664], ['paysage', 750, 342]]) await test(`public : au doigt, ${nom}`, async () => {
  const { page, erreurs, fermer } = await ouvrir({ fichier: 'index.html', contexte: { viewport: { width, height }, hasTouch: true, isMobile: true } });
  try {
    await page.waitForTimeout(1500);
    const vu = () => page.evaluate(() => {
      const r = document.querySelector('#suiv').getBoundingClientRect();
      return { visible: r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth, defile: document.scrollingElement.scrollHeight > innerHeight || document.scrollingElement.scrollWidth > innerWidth, notes: getComputedStyle(document.querySelector('aside')).display + getComputedStyle(document.querySelector('#toggle')).display };
    });
    egal(await vu(), { visible: true, defile: false, notes: 'nonenone' }, 'écran');
    await page.tap('#suiv');
    egal(await page.textContent('#ou'), 'Ouverture 2/5', 'après Suivant');
    await page.tap('#prec');
    egal(await page.textContent('#ou'), 'Ouverture 1/5', 'après Précédent');
    await page.keyboard.press('n');
    egal((await vu()).notes, 'nonenone', 'touche N');
    const clics = id => page.evaluate(id => { let n = 0; const b = document.getElementById(id); while (!b.disabled && n < 150) { b.click(); n++; } return [n < 150, document.getElementById('ou').textContent]; }, id);
    egal(await clics('suiv'), [true, 'Réserve 1/1'], 'jusqu’à la fin');
    egal(await clics('prec'), [true, 'Ouverture 1/5'], 'retour au début');
    egal(erreurs, [], 'erreurs JavaScript');
  } finally { await fermer(); }
}); })();
