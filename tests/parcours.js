// Ouvre chaque moment des séquences demandées, animations actives, et clique sur tous les boutons des démos
//   node tests/parcours.js <première séquence> <nombre>
const { ouvrir, egal, test } = require('./outils');
const de = +(process.argv[2] ?? 0), nb = +(process.argv[3] ?? 14);

test(`parcours ${de} à ${de + nb - 1}`, async () => {
  const { page, erreurs, fermer } = await ouvrir({ largeur: 390, hauteur: 300, anime: true });
  try {
    const sequences = JSON.parse(await page.$eval('#data', x => x.textContent)).slice(de, de + nb);
    let moments = 0, boutons = 0;
    for (const s of sequences) {
      await page.evaluate(id => { location.hash = id; }, s.id);
      await page.waitForTimeout(60);
      for (let i = 0; i < s.steps.length; i++) {
        await page.evaluate(i => document.querySelector(`#steps [data-s="${i}"]`).click(), i);
        await page.waitForTimeout(60);
        moments++;
        for (const a of await page.$$eval('#ctl [data-a]', x => x.map(y => y.dataset.a))) {
          await page.evaluate(a => document.querySelector(`#ctl [data-a="${a}"]`)?.click(), a);
          boutons++;
        }
        const [deborde, faux] = await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.body.innerText.match(/undefined|NaN/)?.[0] ?? null]);
        egal([deborde > 0, faux], [false, null], `${s.id} moment ${i} (débordement, texte invalide)`);
      }
    }
    egal(erreurs, [], 'erreurs JavaScript');
    return `${moments} moments, ${boutons} boutons`;
  } finally { await fermer(); }
});
