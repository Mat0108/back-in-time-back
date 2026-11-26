module.exports = (server,corsConfig,ApiChecker) => {
    const albumController = require("../controllers/albumController");
    const cors = require('cors');



    server.get("/album/:albumId",cors(corsConfig),ApiChecker,albumController.findAlbum);
    server.post("/album/create/",cors(corsConfig),ApiChecker,albumController.createAlbum);
    server.post("/album/getAll/",cors(corsConfig),ApiChecker,albumController.getAllAlbum);


}
