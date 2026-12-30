// Lance tous les tests, trois à la fois : le rendu 3D sans carte graphique est lourd
const { spawn } = require('child_process'), path = require('path');
const taches = [
  ['horsligne'], ['public'], ['telecommande'],
  ['parcours', 0, 2], ['parcours', 2, 1], ['parcours', 3, 2], ['parcours', 5, 1], ['parcours', 6, 3], ['parcours', 9, 3], ['parcours', 12, 3],
  ['zoom', 0, 5], ['zoom', 5, 5], ['zoom', 10, 5], ['clavier'], ['pixels', 'promenade'], ['pixels', 'quantization'],
];
let echec = 0;
const suivant = () => new Promise(fin => {
  const t = taches.shift();
  if (!t) return fin();
  const p = spawn(process.execPath, [path.join(__dirname, t[0] + '.js'), ...t.slice(1).map(String)], { stdio: 'inherit' });
  p.on('exit', code => { if (code) echec = 1; fin(suivant()); });
});
Promise.all([suivant(), suivant(), suivant()]).then(() => { console.log(echec ? 'Au moins un test a échoué.' : 'Tous les tests passent.'); process.exit(echec); });
