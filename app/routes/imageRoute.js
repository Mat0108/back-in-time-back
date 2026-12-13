const multer = require("multer");
module.exports = (server,corsConfig,ApiChecker) => {
    const imageController = require("../controllers/imageController");
    const cors = require('cors');

    const upload = multer({ storage: multer.memoryStorage() });

    // Sert les fichiers image : GET /images/files/<albumId>/<nom>.jpg
    // Pas de token ici : une balise <img> ne peut pas envoyer de header Authorization.
    // Les noms de fichiers sont aléatoires et impossibles à deviner : seul celui qui a obtenu
    // la liste des images (route protégée par token) connaît leurs URLs.
    // Chaque modification crée un nouveau nom, on peut donc laisser le navigateur les garder en cache 1 an.
    const express = require("express");
    const { ALBUMS_DIR } = require("../utils/albumFiles");
    server.use("/images/files", cors(corsConfig), express.static(ALBUMS_DIR, { maxAge: "365d", immutable: true, index: false }));


    // ApiChecker avant multer : on refuse avant de recevoir les fichiers
    server.post("/images/create",cors(corsConfig),ApiChecker,upload.array('files',10),imageController.createMultipleImage)
    server.post("/images/update",cors(corsConfig),ApiChecker,imageController.updateImages)
    server.post("/images/getByAlbum/:albumId",cors(corsConfig),ApiChecker,imageController.findImagesOfAlbum)

    server.get("/image/:imageId",cors(corsConfig),ApiChecker,imageController.getImage)
    server.post("/image/:imageId/rotate",cors(corsConfig),ApiChecker,imageController.rotateImage)
    server.post("/image/:imageId/updateCommentaire",cors(corsConfig),ApiChecker,imageController.updateCommentaire)
    
    server.delete("/image/:imageId",cors(corsConfig),ApiChecker,imageController.removeImage)


}
