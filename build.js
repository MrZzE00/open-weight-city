// Assemble les fichiers de src/ en deux pages qui s'ouvrent sans connexion
//   index.html    version en ligne, pour le public, sans les notes de l'orateur
//   orateur.html  version de scène, avec les notes. Ignorée par git : elle reste sur la machine
//   node build.js          fabrique les deux pages
//   node build.js --check  vérifie qu'index.html correspond bien aux sources
const fs = require('fs'), path = require('path');
const src = (f, enc = 'utf8') => fs.readFileSync(path.join(__dirname, 'src', f), enc);

const sequences = src('sequences.json');
// Pour le public : ni but, ni notes, ni répliques, ni titres de mise en scène. Restent le texte écrit pour le public (troisième élément d'un moment) ou, à défaut, la phrase destinée à la salle
const publiques = JSON.stringify(JSON.parse(sequences).map(({ goal, notes, steps, ...s }) => ({ ...s, goal: '', notes: [], steps: steps.map(([titre, , texte]) => [texte || (titre[0] === '«' ? titre : ''), '']) })));

const parties = {
  POLICE_INTER: src('tiers/inter.woff2', 'base64'),
  POLICE_MONO: src('tiers/jetbrains-mono.woff2', 'base64'),
  STYLE: src('style.css'),
  MODELE_HUMAIN: src('modeles/human.bin', 'base64'),
  MODELE_FOURMI: src('modeles/ant.bin', 'base64'),
  THREE: src('tiers/three.min.js'),
  ETAT: src('etat.js'),
  // le compagnon s'insère dans la scène, juste avant ce qu'elle expose
  SCENE: src('scene.js').replace('/*PERSONA*/', () => src('persona.js').replace('/*VISAGE*/', () => src('persona-visage.js'))),
  PERSONA: src('modeles/persona.json'),
  VUES: src('vues.js'),
  APP: src('app.js'),
};
const assembler = propres => {
  let page = src('page.html');
  for (const [nom, texte] of Object.entries({ ...parties, ...propres })) {
    const repere = `{{${nom}}}`;
    if (page.split(repere).length !== 2) throw Error(`Repère ${repere} absent ou en double dans src/page.html`);
    page = page.replace(repere, () => texte);
  }
  return page;
};
const page = assembler({ CLASSE: 'public solo', SEQUENCES: publiques });

const sortie = path.join(__dirname, 'index.html');
if (process.argv.includes('--check')) {
  if (fs.readFileSync(sortie, 'utf8') !== page) { console.error('index.html ne correspond pas à src/ : lancer « npm run build ».'); process.exit(1); }
  console.log('index.html est à jour.');
} else {
  fs.writeFileSync(sortie, page);
  fs.writeFileSync(path.join(__dirname, 'orateur.html'), assembler({ CLASSE: '', SEQUENCES: sequences }));
  console.log(`index.html (public) et orateur.html (notes) : ${(Buffer.byteLength(page) / 1e6).toFixed(1)} Mo chacune`);
}
