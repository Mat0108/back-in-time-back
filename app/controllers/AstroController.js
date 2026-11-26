
const astroModel = require("../models/AstroModel");

const sharp = require("sharp");
exports.getAllAstro = async (req,res)=>{
    const { page = 1, limit = 10 } = req.body;
    try {
      const [astros, total] = await Promise.all([
        astroModel.find()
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
    astroModel.findById({_id:req.params.astroId}).exec((error, tableau) => {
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

    console.log(req.body.data)
    await Promise.all(req.files.map(async (file, pos) => {
      const previewBuffer = await sharp(file.buffer)
        .rotate()
        .resize({ width: 1920, withoutEnlargement: true })
        .jpeg({ quality: 85 })
        .toBuffer();

      const meta = data[pos] ?? {};

      await astroModel.create({
        image: `data:image/jpeg;base64,${previewBuffer.toString("base64")}`,
        tag: meta.tag,
        date: Number(meta.date)
      });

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

    const astros = await astroModel.find(filter);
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
    const image = await astroModel.findById(req.params.astroId);
    if (!image) {
      return res.status(404).json({ message: "Image introuvable" });
    }

    const rotatedBuffer = await sharp(
      Buffer.from(image.image.replace(/^data:.+;base64,/, ""), "base64")
    )
      .rotate(req.body.angle ?? 90)
      .toBuffer();

    const newImage = `data:image/jpeg;base64,${rotatedBuffer.toString("base64")}`;
    image.image = newImage;
    await image.save();

    res.status(200).json({ image: newImage });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Impossible de faire pivoter l'image", error });
  }
};