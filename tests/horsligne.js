// Vérifie que la page s'ouvre sans aucune connexion : three.js r160, la 3D et les polices sont dans index.html
const { ouvrir, egal, test } = require('./outils');

test('hors ligne', async () => {
  const { page, erreurs, fermer } = await ouvrir({ fichier: 'index.html' });
  try {
    await page.waitForTimeout(1500);
    const etat = await page.evaluate(async () => {
      await document.fonts.ready;
      const chargee = (nom, graisse) => document.fonts.load(`${graisse} 16px "${nom}"`, 'Aé').then(f => f.length > 0 && f.every(x => x.status === 'loaded'), () => false);
      return {
        three: window.THREE?.REVISION ?? null,
        scene: !document.getElementById('nogl'),
        inter: await Promise.all([400, 500, 600].map(g => chargee('Inter', g))),
        mono: await Promise.all([400, 500].map(g => chargee('JetBrains Mono', g))),
      };
    });
    egal(etat, { three: '160', scene: true, inter: [true, true, true], mono: [true, true] }, 'three.js, scène, polices');
    egal(erreurs, [], 'erreurs et accès au réseau');
  } finally { await fermer(); }
});
