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

test('clavier index de l’ouverture', async () => {
  const { page, erreurs, fermer } = await ouvrir({ ancre: '#promenade' });
  try {
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelector('#steps [data-s="4"]').click());
    const vu = () => page.waitForTimeout(300).then(() => page.$eval('#labs', x => [...x.children].findIndex(y => y.classList.contains('on')) + 1));
    egal(await page.$$eval('#labs b', x => x.map(y => y.textContent)), ['Token', 'Mémoire', 'Contexte', 'Modèle', 'Bande passante'], 'ordre des séquences');
    const vus = [await vu()];
    for (let i = 0; i < 7; i++) { await page.keyboard.press('ArrowDown'); vus.push(await vu()); }
    egal(vus, [0, 1, 2, 3, 4, 5, 0, 0], 'flèche bas');
    await page.keyboard.press('ArrowUp');
    egal(await vu(), 5, 'flèche haut');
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
