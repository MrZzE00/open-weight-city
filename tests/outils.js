// Ouvre la page dans Chromium, sans réseau : three.js vient de node_modules, les polices sont ignorées
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const racine = path.join(__dirname, '..');
const trois = path.join(racine, 'node_modules/three/build/three.min.js');

async function ouvrir({ largeur = 800, hauteur = 600, ancre = '', anime = false, modifier } = {}) {
  let fichier = path.join(racine, 'index.html'), dossier;
  if (modifier) {
    dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'mega-'));
    fs.writeFileSync(path.join(dossier, 'index.html'), modifier(fs.readFileSync(fichier, 'utf8')));
    fichier = path.join(dossier, 'index.html');
  }
  const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await nav.newPage({ viewport: { width: largeur, height: hauteur } });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) erreurs.push(m.text().slice(0, 300)); });
  await page.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(trois), contentType: 'text/javascript' }));
  await page.route('**/fonts.g*/**', r => r.abort());
  if (!anime) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('file://' + fichier + ancre);
  const fermer = async () => { await nav.close(); if (dossier) fs.rmSync(dossier, { recursive: true }); };
  return { page, erreurs, fermer };
}

const egal = (obtenu, attendu, quoi) => {
  const a = JSON.stringify(obtenu), b = JSON.stringify(attendu);
  if (a !== b) throw Error(`${quoi} : attendu ${b}, obtenu ${a}`);
};
// Exécute un test, affiche son résultat et rend un code de sortie utilisable
const test = (nom, f) => f().then(
  d => console.log(`ok     ${nom}${d ? ' : ' + d : ''}`),
  e => { console.error(`ÉCHEC  ${nom} : ${e.message}`); process.exitCode = 1; });

module.exports = { ouvrir, egal, test };
