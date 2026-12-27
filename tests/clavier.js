// Flèche bas : bits de la quantization, puis mots du MoE (3) et des trois sources (4)
const { ouvrir, egal, test } = require('./outils');

test('clavier quantization', async () => {
  const { page, erreurs, fermer } = await ouvrir({ ancre: '#quantization' });
  try {
    await page.waitForTimeout(1500);
    const bits = () => page.$eval('#ctl [aria-pressed=true]', x => x.textContent);
    const vus = [await bits()];
    for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowDown'); vus.push(await bits()); }
    egal(vus, ['16 bits', '8 bits', '4 bits', '2 bits'], 'flèche bas');
    const avant = await page.$eval('#sub', x => x.textContent);
    await page.keyboard.press('ArrowDown');
    egal(await page.$eval('#sub', x => x.textContent) !== avant, true, 'moment suivant après 2 bits');
    await page.keyboard.press('ArrowUp');
    egal(await bits(), '4 bits', 'flèche haut');
    egal(erreurs, [], 'erreurs JavaScript');
  } finally { await fermer(); }
});

test('clavier MoE', async () => {
  const { page, erreurs, fermer } = await ouvrir({ ancre: '#quartiers' });
  try {
    await page.waitForTimeout(1500);
    const vus = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('ArrowDown');
      vus.push(await page.evaluate(() => document.querySelector('#ctl small')?.textContent.match(/Mot (\d sur \d)/)?.[1] ?? '-'));
    }
    // Deux moments d'introduction, 3 mots, « 257 quartiers », « Trois sources », 4 mots, puis la suite
    egal(vus, ['-', '-', '1 sur 3', '2 sur 3', '3 sur 3', '3 sur 3', '-', '1 sur 4', '2 sur 4', '3 sur 4', '4 sur 4', '4 sur 4'], 'compteur');
    egal(erreurs, [], 'erreurs JavaScript');
  } finally { await fermer(); }
});
