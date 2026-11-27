// Gestion des fichiers image des astros sur le disque.
// En base, on ne stocke plus l'image mais son chemin public, ex : "/astro/files/<id>-<v>.jpg"
// Le front affiche l'image avec : `${apiUrl}${astro.image}`
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// Dossier de stockage. Dans Docker : /app/uploads/astro, monté sur le volume "astro"
const ASTRO_DIR = process.env.ASTRO_DIR || path.join(__dirname, "../../uploads/astro");
const PUBLIC_PREFIX = "/astro/files/";

fs.mkdirSync(ASTRO_DIR, { recursive: true });

// Écrit un buffer JPEG sur le disque et renvoie son chemin public.
// Le nom contient un identifiant aléatoire : à chaque modification (rotation, update)
// le nom change, donc le navigateur ne réaffiche jamais une ancienne version en cache.
async function enregistrer(astroId, buffer, suffixe = "") {
  const nom = `${astroId}-${crypto.randomUUID()}${suffixe}.jpg`;
  await fs.promises.writeFile(path.join(ASTRO_DIR, nom), buffer);
  return PUBLIC_PREFIX + nom;
}

// Lit une image : soit un fichier (nouveau format), soit une data URL base64 (anciens astros)
async function lire(valeur) {
  if (valeur.startsWith("data:")) {
    return Buffer.from(valeur.replace(/^data:.+;base64,/, ""), "base64");
  }
  return fs.promises.readFile(cheminDisque(valeur));
}

// Supprime les fichiers donnés (ignore les valeurs vides, les data URL et les fichiers déjà absents)
async function supprimer(...valeurs) {
  await Promise.all(
    valeurs
      .filter((v) => v && v.startsWith(PUBLIC_PREFIX))
      .map((v) => fs.promises.rm(cheminDisque(v), { force: true }))
  );
}

// basename empêche de sortir du dossier avec un chemin du type "../../"
const cheminDisque = (valeur) => path.join(ASTRO_DIR, path.basename(valeur));

module.exports = { ASTRO_DIR, PUBLIC_PREFIX, enregistrer, lire, supprimer };
