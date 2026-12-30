// Télécommande : seulement « suivant » et « précédent » (page suivante, page précédente)
const { ouvrir, egal, test } = require('./outils');

const etat = page => page.evaluate(() => `${location.hash}|${document.querySelector('#steps [aria-current]')?.dataset.s}`);

test('télécommande : la vitesse défile', async () => {
  const { page, erreurs, fermer } = await ouvrir({ ancre: '#ligne' });
  try {
    await page.waitForTimeout(1500);
    const vu = () => page.evaluate(() => {
      const c = document.querySelector('#ctl'), p = id => c.querySelector(`[data-a=${id}]`)?.getAttribute('aria-pressed') === 'true';
      return document.querySelector('#steps [aria-current]').dataset.s + (c.hidden ? '' : ' course') + (p('lane') ? ' x2' : '') + (p('q35') ? ' qwen' : '') + (c.textContent.includes('÷') ? ' formule' : '');
    });
    const suite = ['0', '1', '2 course', '2 course', '3 course', '3 course formule', '4 course', '4 course x2', '4 course', '4 course qwen'];
    for (const [avant, apres] of [['PageDown', 'PageUp'], ['ArrowDown', 'ArrowUp']]) {
      await page.evaluate(() => document.querySelector('#steps [data-s="0"]').click());
      const aller = [await vu()];
      for (let i = 1; i < suite.length; i++) { await page.keyboard.press(avant); aller.push(await vu()); }
      egal(aller, suite, avant);
      const retour = [await vu()];
      for (let i = 1; i < suite.length; i++) { await page.keyboard.press(apres); retour.push(await vu()); }
      egal(retour, [...suite].reverse(), apres);
    }
    egal(erreurs, [], 'erreurs JavaScript');
  } finally { await fermer(); }
});

test('télécommande : tout le talk avec deux boutons', async () => {
  const { page, erreurs, fermer } = await ouvrir();
  try {
    await page.waitForTimeout(1500);
    let n = 0;
    while (!(await etat(page)).startsWith('#reserve') && n < 160) { await page.keyboard.press('PageDown'); n++; }
    egal((await etat(page)).startsWith('#reserve'), true, `réserve atteinte (${n} appuis)`);
    while (!(await etat(page)).startsWith('#promenade|0') && n < 240) { await page.keyboard.press('PageUp'); n++; }
    egal((await etat(page)).startsWith('#promenade|0'), true, 'retour au début');
    egal(erreurs, [], 'erreurs JavaScript');
  } finally { await fermer(); }
});
