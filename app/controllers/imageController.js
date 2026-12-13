const imageModel = require("../models/ImageModel")
const albumModel = require("../models/albumModel")
const sharp = require("sharp");
const mongoose = require("mongoose");
const albumFiles = require("../utils/albumFiles");
/*
req.files []
album : number
page [] = size of req.files

*/
exports.createMultipleImage = async (req, res) => {
  try {
    if (!req.files?.length) {
      return res.status(400).send("Aucun fichier envoyé");
    }
    // data peut arriver soit en chaîne JSON (champ "data" = '[{...}]'),
    // soit déjà parsé par multer (clés data[0][page], data[0][description]...)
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

    // Le numéro d'album sert de nom de dossier : il est obligatoire et doit être un entier
    const albumId = req.body.albumId;
    if (!albumFiles.albumValide(albumId)) {
      return res.status(400).send("albumId manquant ou invalide (entier attendu)");
    }

    const results = [];

    await Promise.all(req.files.map(async (file, pos) => {
      const previewBuffer = await sharp(file.buffer)
        .rotate()
        .resize({ width: 1920, withoutEnlargement: true })
        .jpeg({ quality: 85 })
        .toBuffer();

      // On fixe l'_id avant la création pour nommer le fichier avec
      const _id = new mongoose.Types.ObjectId();
      const image = await albumFiles.enregistrer(albumId, _id, previewBuffer);

      const meta = data[pos] ?? {};
      try {
        await imageModel.create({
          _id,
          image,
          albumId: Number(albumId),
          page: meta.page !== undefined ? Number(meta.page) : undefined,
          positionImage: meta.positionImage !== undefined ? Number(meta.positionImage) : undefined,
          description: meta.description
        });
      } catch (err) {
        await albumFiles.supprimer(image); // pas de fichier orphelin
        throw err;
      }

      results.push({
        filename: file.originalname,
        status: "ok"
      });
      })

    );

    res.json({ message: "Upload terminé", results });
  } catch (err) {
    console.error(err);
    res.status(500).send(err.message);
  }
};

// Add an image to a grid (from selection tool in front)


exports.updateImages = async (req, res) => {
  try {
    const updates = req.body.data; // [{ id, albumId, page,des]

    const bulkOps = updates.map(item => ({
      updateOne: {
        filter: { _id: item.id, "albumId": req.body.albumId },
        update: {
          $set: {
            "page": item.page,
            "positionImage":item.positionImage,
            "description":item.description
          }
        }
      }
    }));
    const result = await imageModel.bulkWrite(bulkOps);
    res.json({
      message: "Images mises à jour",
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Erreur lors de la mise à jour", error });
  }
};

exports.getImage = async (req, res) => {
  try {
    const image = await imageModel.findById(req.params.imageId)
    if (!image) {
      return res.status(404).json({ message: "Image introuvable" });
    }
    res.status(200).json(image);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Impossible de récupérer l'image", error });
  }
};

exports.rotateImage = async (req, res) => {
  try {
    const image = await imageModel.findById(req.params.imageId);
    if (!image) {
      return res.status(404).json({ message: "Image introuvable" });
    }

    const rotatedBuffer = await sharp(await albumFiles.lire(image.image))
      .rotate(req.body.angle ?? 90)
      .jpeg({ quality: 85 })
      .toBuffer();

    // Nouveau fichier (nouveau nom), puis suppression de l'ancien une fois la base à jour
    const ancien = image.image;
    image.image = await albumFiles.enregistrer(image.albumId, image._id, rotatedBuffer);
    await image.save();
    await albumFiles.supprimer(ancien);

    res.status(200).json({ image: image.image });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Impossible de faire pivoter l'image", error });
  }
};

// body : { description: string }  -> renvoie l'image mise à jour
exports.updateCommentaire = async (req, res) => {
  try {
    const description = req.body.description ?? "";
    if (typeof description !== "string") {
      return res.status(400).json({ message: "description doit être une chaîne" });
    }
    const image = await imageModel.findByIdAndUpdate(
      req.params.imageId,
      { $set: { description } },
      { new: true } // renvoie le document après modification
    );
    if (!image) {
      return res.status(404).json({ message: "Image introuvable" });
    }
    res.status(200).json(image);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Impossible de mettre à jour le commentaire", error });
  }
};


exports.removeImage = async (req, res) => {
  try {
    const image = await imageModel.findByIdAndDelete(req.params.imageId);
    if (!image) {
      return res.status(404).json({ message: "Image introuvable" });
    }
    // Base d'abord, fichier ensuite : au pire un fichier orphelin, jamais une image en base sans fichier
    await albumFiles.supprimer(image.image);
    res.status(200).json(image);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Impossible de supprimer l'image", error });
  }
};

exports.findImagesOfAlbum = async (req,res) =>{
  try {
    const { albumId } = req.params;
    if (!albumId) {
      return res.status(400).json({ message: "albumId est requis" });
    }

    const images = await imageModel.find({ "albumId": albumId });
    res.status(200).json(images);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Impossible de récupérer les images", error });
  }
}