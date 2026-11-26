
const astroModel = require("../models/AstroModel");

const sharp = require("sharp");
exports.getAllAstro = async (req,res)=>{
    const { page = 1, limit = 10 } = req.body;
    try {
      const [tableaux, total] = await Promise.all([
        astroModel.find()
          .skip((page - 1) * limit)
          .limit(limit),
        astroModel.countDocuments(),
      ]);

      res.status(200).json({
        total,
        page,
        limit,
        tableaux,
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
