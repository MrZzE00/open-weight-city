// Assemble les fichiers de src/ en une seule page, index.html, qui s'ouvre sans connexion
//   node build.js          fabrique index.html
//   node build.js --check  vérifie qu'index.html correspond bien aux sources
const fs = require('fs'), path = require('path');
const src = (f, enc = 'utf8') => fs.readFileSync(path.join(__dirname, 'src', f), enc);

const sequences = src('sequences.json');
JSON.parse(sequences); // une erreur de syntaxe s'arrête ici, avant de casser la page

const parties = {
  POLICE_INTER: src('tiers/inter.woff2', 'base64'),
  POLICE_MONO: src('tiers/jetbrains-mono.woff2', 'base64'),
  STYLE: src('style.css'),
  MODELE_HUMAIN: src('modeles/human.bin', 'base64'),
  MODELE_FOURMI: src('modeles/ant.bin', 'base64'),
  SEQUENCES: sequences,
  THREE: src('tiers/three.min.js'),
  ETAT: src('etat.js'),
  SCENE: src('scene.js'),
  VUES: src('vues.js'),
  APP: src('app.js'),
};
let page = src('page.html');
for (const [nom, texte] of Object.entries(parties)) {
  const repere = `{{${nom}}}`;
  if (page.split(repere).length !== 2) throw Error(`Repère ${repere} absent ou en double dans src/page.html`);
  page = page.replace(repere, () => texte);
}

const sortie = path.join(__dirname, 'index.html');
if (process.argv.includes('--check')) {
  if (fs.readFileSync(sortie, 'utf8') !== page) { console.error('index.html ne correspond pas à src/ : lancer « npm run build ».'); process.exit(1); }
  console.log('index.html est à jour.');
} else {
  fs.writeFileSync(sortie, page);
  console.log(`index.html : ${(Buffer.byteLength(page) / 1e6).toFixed(1)} Mo`);
}
