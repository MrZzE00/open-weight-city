// Vérifie le zoom sur chaque séquence : bouton, molette, clavier, puis retour au cadrage
const { ouvrir, egal, test } = require('./outils');
const de = +(process.argv[2] ?? 0), nb = +(process.argv[3] ?? 15);

test(`zoom ${de} à ${de + nb - 1}`, async () => {
  const { page, erreurs, fermer } = await ouvrir({ largeur: 390, hauteur: 300 });
  try {
    const sequences = JSON.parse(await page.$eval('#data', x => x.textContent)).slice(de, de + nb);
    const zoom = () => page.$eval('#zv', x => parseInt(x.textContent));
    for (const s of sequences) {
      await page.evaluate(id => { location.hash = id; }, s.id);
      await page.waitForTimeout(500);
      egal(await zoom(), 100, `${s.id} à l'arrivée`);
      await page.evaluate(() => document.querySelector('[data-z=".7"]').click());
      const bouton = await zoom();
      await page.evaluate(() => document.getElementById('gl').dispatchEvent(new WheelEvent('wheel', { deltaY: -120, clientX: 150, clientY: 200, bubbles: true, cancelable: true })));
      const molette = await zoom();
      egal([bouton > 100, molette > bouton], [true, true], `${s.id} zoom avant (bouton, molette)`);
      for (let i = 0; i < 3; i++) await page.keyboard.press('-');
      egal(await zoom() < 100, true, `${s.id} zoom arrière au clavier`);
      await page.keyboard.press('0');
      egal(await zoom(), 100, `${s.id} après recadrage`);
    }
    egal(erreurs, [], 'erreurs JavaScript');
    return `${sequences.length} séquences`;
  } finally { await fermer(); }
});
