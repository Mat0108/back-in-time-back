const multer = require("multer");
module.exports = (server, corsConfig) => {
    const AstroController = require("../controllers/AstroController");
    const cors = require('cors');

    const upload = multer({ storage: multer.memoryStorage() });
    server.post("/astro/getAll", cors(corsConfig), AstroController.getAllAstro);
    server.get("/astro/getById/:astroId", cors(corsConfig), AstroController.getAstroById);
    server.post("/astro/getByTagsAndDates", cors(corsConfig), AstroController.getAstroByTagsAndDates);
    server.post("/astro/createMultiple", upload.array("files", 10), cors(corsConfig), AstroController.createMultipleAstro);
    server.get("/astro/getAllTag", cors(corsConfig), AstroController.getAllTag);
    server.get("/astro/getAllDate", cors(corsConfig), AstroController.getAllDate);
    server.get("/astro/getCount", cors(corsConfig), AstroController.getCount);
    server.post("/astro/rotate/:astroId",cors(corsConfig),AstroController.rotateImage);
}
