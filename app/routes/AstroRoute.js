const multer = require("multer");
module.exports = (server, corsConfig, ApiChecker) => {
    const AstroController = require("../controllers/AstroController");
    const cors = require('cors');

    const upload = multer({ storage: multer.memoryStorage() });

    // Sert les fichiers image : GET /astro/files/<nom>.jpg
    // Chaque modification crée un nouveau nom de fichier, on peut donc laisser le navigateur les garder en cache 1 an
    const express = require("express");
    const { ASTRO_DIR } = require("../utils/astroFiles");
    server.use("/astro/files", cors(corsConfig), express.static(ASTRO_DIR, { maxAge: "365d", immutable: true, index: false }));

    server.post("/astro/getAll", cors(corsConfig), AstroController.getAllAstro);
    server.get("/astro/getById/:astroId", cors(corsConfig), AstroController.getAstroById);
    server.post("/astro/getByTagsAndDates", cors(corsConfig), AstroController.getAstroByTagsAndDates);
    // Routes de modification : protégées par le token (ApiChecker avant multer pour refuser avant de recevoir les fichiers)
    server.post("/astro/createMultiple", cors(corsConfig), ApiChecker, upload.array("files", 10), AstroController.createMultipleAstro);
    server.get("/astro/getAllTag", cors(corsConfig), AstroController.getAllTag);
    server.get("/astro/getAllDate", cors(corsConfig), AstroController.getAllDate);
    server.get("/astro/getCount", cors(corsConfig), AstroController.getCount);
    server.post("/astro/rotate/:astroId", cors(corsConfig), ApiChecker, AstroController.rotateImage);
    server.post("/astro/updateImage/:astroId", cors(corsConfig), ApiChecker, upload.single("file"), AstroController.updateImage);
    server.get("/astro/get4k/:astroId", cors(corsConfig), AstroController.get4k);
    server.delete("/astro/:astroId", cors(corsConfig), ApiChecker, AstroController.deleteAstro);
    
}
