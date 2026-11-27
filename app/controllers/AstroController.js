
const astroModel = require("../models/AstroModel");

const sharp = require("sharp");
const mongoose = require("mongoose");
const astroFiles = require("../utils/astroFiles");

// Champ exclu des listes : la 4K n'est donnée que via /astro/get4k
const SANS_HIGHRES = "-imageHighRes";

// Fabrique les deux versions d'une image à partir du fichier d'origine,
// les écrit sur le disque et renvoie leurs chemins publics :
// - image        : aperçu 1920 px de large
// - imageHighRes : 4K, plus grand côté à 3840 px max (marche aussi pour les photos verticales)
// withoutEnlargement : une petite image n'est jamais agrandie
async function genererImages(astroId, buffer) {
  const [preview, highRes] = await Promise.all([
    sharp(buffer)
      .rotate() // applique l'orientation EXIF (photo prise de travers)
      .resize({ width: 1920, withoutEnlargement: true })
      .jpeg({ quality: 95 })
      .toBuffer(),
    sharp(buffer)
      .rotate()
      .resize({ width: 3840, height: 3840, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer(),
  ]);
  const [image, imageHighRes] = await Promise.all([
    astroFiles.enregistrer(astroId, preview),
    astroFiles.enregistrer(astroId, highRes, "-4k"),
  ]);
  return { image, imageHighRes };
}

exports.getAllAstro = async (req,res)=>{
    const { page = 1, limit = 10 } = req.body;
    try {
      const [astros, total] = await Promise.all([
        astroModel.find()
          .select(SANS_HIGHRES)
          .skip((page - 1) * limit)
          .limit(limit),
          
        astroModel.countDocuments(),
      ]);

      res.status(200).json({
        total,
        page,
        limit,
        astros,
      });
    } catch (error) {
      console.error("Erreur pagination :", error);
      res.status(500).json({ message: "Erreur lors de la récupération des astros" });
    }
}
exports.getAstroById = (req,res) =>{
    astroModel.findById({_id:req.params.astroId}).select(SANS_HIGHRES).exec((error, tableau) => {
        if (error) {
            res.status(401);
            res.json({message:"Impossible de récupérer le astro"})
        }
        else {
            res.status(200);
            res.json(tableau);
        }
    })
}
exports.createMultipleAstro = async (req, res) => {
  try {
    if (!req.files?.length) {
      return res.status(400).send("Aucun fichier envoyé");
    }
    const results = [];
    let data = req.body.data ?? [];
    if (typeof data === "string") {
      try {
        data = JSON.parse(data);
      } catch {
        return res.status(400).send("Le champ data n'est pas un JSON valide");
      }
    }
    if (!Array.isArray(data)) {
      data = Object.values(data);
    }

    await Promise.all(req.files.map(async (file, pos) => {
      // On fixe l'_id avant la création pour nommer les fichiers avec
      const _id = new mongoose.Types.ObjectId();
      const { image, imageHighRes } = await genererImages(_id, file.buffer);

      const meta = data[pos] ?? {};

      try {
        await astroModel.create({
          _id,
          image,
          imageHighRes,
          tag: meta.tag,
          date: Number(meta.date)
        });
      } catch (err) {
        await astroFiles.supprimer(image, imageHighRes); // pas de fichiers orphelins
        throw err;
      }

      results.push({
        filename: file.originalname,
        status: "ok"
      });
    }));

    res.json({ message: "Upload terminé", results });
  } catch (err) {
    console.error(err);
    res.status(500).send(err.message);
  }
};
exports.getAstroByTagsAndDates = async (req, res) => {
  const { tags = [], dates = [] } = req.body;
  try {
    const filter = {};
    if (tags.length) filter.tag = { $in: tags };
    if (dates.length) filter.date = { $in: dates.map(Number) };

    const astros = await astroModel.find(filter).select(SANS_HIGHRES);
    res.status(200).json(astros);
  } catch (error) {
    console.error("Erreur filtre astro :", error);
    res.status(500).json({ message: "Erreur lors de la récupération des astros" });
  }
};

// Liste de tous les tags existants, sans doublons, triés par ordre alphabétique
// ex : ["galaxie", "lune", "nébuleuse"]
exports.getAllTag = async (req, res) => {
  try {
    // distinct sur un tableau "aplatit" les tags de toutes les images
    const tags = await astroModel.distinct("tag");
    res.status(200).json(tags.filter(Boolean).sort((a, b) => a.localeCompare(b)));
  } catch (error) {
    console.error("Erreur récupération tags :", error);
    res.status(500).json({ message: "Erreur lors de la récupération des tags" });
  }
};

// Liste de toutes les dates (années) existantes, sans doublons, triées
// ex : [2019, 2022, 2024]
exports.getAllDate = async (req, res) => {
  try {
    const dates = await astroModel.distinct("date");
    res.status(200).json(dates.filter((d) => d != null).sort((a, b) => a - b));
  } catch (error) {
    console.error("Erreur récupération dates :", error);
    res.status(500).json({ message: "Erreur lors de la récupération des dates" });
  }
};

// Nombre total d'astros
// ex : { count: 42 }
exports.getCount = async (req, res) => {
  try {
    const count = await astroModel.countDocuments();
    res.status(200).json({ count });
  } catch (error) {
    console.error("Erreur comptage astros :", error);
    res.status(500).json({ message: "Erreur lors du comptage des astros" });
  }
};


exports.rotateImage = async (req, res) => {
  try {
    const astro = await astroModel.findById(req.params.astroId);
    if (!astro) {
      return res.status(404).json({ message: "Image introuvable" });
    }

    const angle = req.body.angle ?? 90;
    // Lit l'image (fichier ou ancien base64), la fait tourner et l'écrit dans un nouveau fichier
    const tourner = async (valeur, suffixe) =>
      astroFiles.enregistrer(
        astro._id,
        await sharp(await astroFiles.lire(valeur)).rotate(angle).jpeg({ quality: 95 }).toBuffer(),
        suffixe
      );

    // Les deux versions tournent ensemble pour rester dans le même sens
    // (les anciens astros n'ont pas forcément de imageHighRes)
    const [newImage, newHighRes] = await Promise.all([
      tourner(astro.image, ""),
      astro.imageHighRes ? tourner(astro.imageHighRes, "-4k") : null,
    ]);

    const anciens = [astro.image, astro.imageHighRes];
    astro.image = newImage;
    if (newHighRes) astro.imageHighRes = newHighRes;
    await astro.save();
    await astroFiles.supprimer(...anciens); // on supprime les anciens fichiers seulement une fois la base à jour

    res.status(200).json({ image: newImage });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Impossible de faire pivoter l'image" });
  }
};

// Remplace l'image d'un astro : un nouveau fichier (champ "file") régénère image ET imageHighRes
exports.updateImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Aucun fichier envoyé (champ 'file')" });
    }
    const ancien = await astroModel.findById(req.params.astroId).select("image imageHighRes");
    if (!ancien) {
      return res.status(404).json({ message: "Astro introuvable" });
    }

    const { image, imageHighRes } = await genererImages(ancien._id, req.file.buffer);
    const astro = await astroModel.findByIdAndUpdate(
      ancien._id,
      { image, imageHighRes },
      { new: true, projection: SANS_HIGHRES } // renvoie la version modifiée, sans la 4K
    );
    await astroFiles.supprimer(ancien.image, ancien.imageHighRes);

    res.status(200).json(astro);
  } catch (error) {
    console.error("Erreur mise à jour image astro :", error);
    res.status(500).json({ message: "Impossible de mettre à jour l'image" });
  }
};

// Renvoie uniquement la version 4K d'un astro
// ex : { _id: "...", imageHighRes: "/astro/files/<id>-<v>-4k.jpg" }
exports.get4k = async (req, res) => {
  try {
    const astro = await astroModel.findById(req.params.astroId).select("imageHighRes");
    if (!astro) {
      return res.status(404).json({ message: "Astro introuvable" });
    }
    if (!astro.imageHighRes) {
      return res.status(404).json({ message: "Pas de version 4K pour cet astro" });
    }
    res.status(200).json(astro);
  } catch (error) {
    console.error("Erreur récupération 4K :", error);
    res.status(500).json({ message: "Impossible de récupérer l'image 4K" });
  }
};

// Supprime un astro : le document en base ET ses deux fichiers image
exports.deleteAstro = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.astroId)) {
      return res.status(400).json({ message: "Identifiant invalide" });
    }
    // findByIdAndDelete renvoie le document supprimé : on connaît ainsi les fichiers à effacer
    const astro = await astroModel.findByIdAndDelete(req.params.astroId);
    if (!astro) {
      return res.status(404).json({ message: "Astro introuvable" });
    }
    // Base d'abord, fichiers ensuite : en cas de souci on garde au pire un fichier orphelin,
    // jamais un astro en base qui pointe vers une image disparue
    await astroFiles.supprimer(astro.image, astro.imageHighRes);

    res.status(200).json({ message: "Astro supprimé", _id: astro._id });
  } catch (error) {
    console.error("Erreur suppression astro :", error);
    res.status(500).json({ message: "Impossible de supprimer l'astro" });
  }
};
