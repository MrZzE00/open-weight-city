// Ouvre la page dans Chromium, réseau coupé. Toute demande vers internet compte comme une erreur
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const racine = path.join(__dirname, '..');

async function ouvrir({ largeur = 800, hauteur = 600, ancre = '', anime = false, modifier, fichier: nom = 'orateur.html', contexte = {} } = {}) {
  let fichier = path.join(racine, nom), dossier;
  if (modifier) {
    dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'mega-'));
    fs.writeFileSync(path.join(dossier, 'index.html'), modifier(fs.readFileSync(fichier, 'utf8')));
    fichier = path.join(dossier, 'index.html');
  }
  const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await nav.newPage({ viewport: { width: largeur, height: hauteur }, ...contexte, offline: true });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') erreurs.push(m.text().slice(0, 300)); });
  page.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) erreurs.push('accès au réseau : ' + r.url().slice(0, 200)); });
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
