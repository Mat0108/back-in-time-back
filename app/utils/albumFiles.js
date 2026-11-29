// Gestion des fichiers image des albums sur le disque, avec un dossier par album :
//   uploads/albums/<albumId>/<imageId>-<aléatoire>.jpg
// En base, on stocke le chemin public, ex : "/images/files/26/<imageId>-<aléatoire>.jpg"
// Le front affiche l'image avec : `${apiUrl}${image.image}`
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// Dossier de stockage. Dans Docker : /app/uploads/albums, monté sur le volume "albums"
const ALBUMS_DIR = process.env.ALBUMS_DIR || path.join(__dirname, "../../uploads/albums");
const PUBLIC_PREFIX = "/images/files/";

fs.mkdirSync(ALBUMS_DIR, { recursive: true });

// Le numéro d'album sert de nom de dossier : on n'accepte qu'un entier positif
// (empêche un albumId du type "../../" de sortir du dossier)
const albumValide = (albumId) => /^\d+$/.test(String(albumId));

// Écrit un buffer JPEG dans le dossier de l'album et renvoie son chemin public.
// Le nom contient un identifiant aléatoire :
// - il change à chaque modification (rotation), donc pas d'ancienne version en cache navigateur
// - il est impossible à deviner : seul quelqu'un qui a eu la liste (route protégée par token) connaît l'URL
async function enregistrer(albumId, imageId, buffer) {
  if (!albumValide(albumId)) throw new Error(`albumId invalide : ${albumId}`);
  const dossier = path.join(ALBUMS_DIR, String(albumId));
  await fs.promises.mkdir(dossier, { recursive: true });
  const nom = `${imageId}-${crypto.randomUUID()}.jpg`;
  await fs.promises.writeFile(path.join(dossier, nom), buffer);
  return `${PUBLIC_PREFIX}${albumId}/${nom}`;
}

// Lit le fichier correspondant à un chemin public
async function lire(valeur) {
  return fs.promises.readFile(cheminDisque(valeur));
}

// Supprime les fichiers donnés (ignore les valeurs vides, invalides et les fichiers déjà absents)
async function supprimer(...valeurs) {
  await Promise.all(
    valeurs
      .map((v) => {
        try { return cheminDisque(v); } catch { return null; }
      })
      .filter(Boolean)
      .map((chemin) => fs.promises.rm(chemin, { force: true }))
  );
}

// "/images/files/26/abc.jpg" -> "<ALBUMS_DIR>/26/abc.jpg"
// basename + contrôle du numéro d'album : impossible de sortir du dossier
function cheminDisque(valeur) {
  if (!valeur || !valeur.startsWith(PUBLIC_PREFIX)) throw new Error("Chemin d'image invalide");
  const [albumId, nom] = valeur.slice(PUBLIC_PREFIX.length).split("/");
  if (!albumValide(albumId) || !nom) throw new Error("Chemin d'image invalide");
  return path.join(ALBUMS_DIR, albumId, path.basename(nom));
}

module.exports = { ALBUMS_DIR, PUBLIC_PREFIX, albumValide, enregistrer, lire, supprimer };
