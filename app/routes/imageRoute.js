const multer = require("multer");
module.exports = (server,corsConfig,ApiChecker) => {
    const imageController = require("../controllers/imageController");
    const cors = require('cors');

    const upload = multer({ storage: multer.memoryStorage() });


    // ApiChecker avant multer : on refuse avant de recevoir les fichiers
    server.post("/images/create",cors(corsConfig),ApiChecker,upload.array('files',10),imageController.createMultipleImage)
    server.post("/images/update",cors(corsConfig),ApiChecker,imageController.updateImages)
    server.post("/images/getByAlbum/:albumId",cors(corsConfig),ApiChecker,imageController.findImagesOfAlbum)

    server.get("/image/:imageId",cors(corsConfig),ApiChecker,imageController.getImage)
    server.post("/image/:imageId/rotate",cors(corsConfig),ApiChecker,imageController.rotateImage)
    server.delete("/image/:imageId",cors(corsConfig),ApiChecker,imageController.removeImage)


}
