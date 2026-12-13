// Où est Chromium.
//
// Les suites codaient ce chemin en dur. Le numéro de version du navigateur change
// à chaque renouvellement de la machine, et toutes les suites tombaient d'un coup —
// en silence, parce qu'un lancement raté ne produit aucun contrôle en échec, juste
// aucun contrôle. On le cherche donc au lieu de le supposer.
//
// Ordre : la variable CHROME si elle est donnée, puis les emplacements où Playwright
// range ses navigateurs, puis les Chrome et Chromium installés par le système.
import { existsSync, readdirSync } from 'fs';
import { join } from 'path';

function candidats() {
  const out = [];
  if (process.env.CHROME) out.push(process.env.CHROME);
  for (const racine of ['/opt/pw-browsers', join(process.env.HOME || '/root', '.cache/ms-playwright')]) {
    let dossiers = [];
    try { dossiers = readdirSync(racine).filter(d => d.startsWith('chromium')).sort().reverse(); }
    catch (e) { continue; }
    for (const d of dossiers) {
      out.push(
        join(racine, d, 'chrome-linux/chrome'),
        join(racine, d, 'real/chrome-linux64/chrome'),
        join(racine, d, 'chrome-linux64/chrome'),
        join(racine, d, 'chrome-win/chrome.exe'),
        join(racine, d, 'Chromium.app/Contents/MacOS/Chromium')
      );
    }
  }
  out.push('/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
  return out;
}

export const EXE = (() => {
  for (const c of candidats()) if (existsSync(c)) return c;
  console.error('Chromium introuvable. Indiquer le chemin avec la variable CHROME :\n'
    + '  CHROME=/chemin/vers/chrome node verif-vNN.mjs ../studio-planches-vNN.html');
  process.exit(2);
})();

export default EXE;
