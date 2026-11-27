// Migration unique : convertit les astros encore stockés en base64 dans MongoDB
// en fichiers sur le disque (voir app/utils/astroFiles.js).
//
// À lancer DANS le conteneur, pour que les fichiers arrivent dans le volume "astro" :
//   docker exec -it backintime node scripts/migrate-astro-files.js
//
// Sans risque si on le relance : les astros déjà migrés sont ignorés.
require("dotenv").config();
const mongoose = require("mongoose");
const db = require("../app/models");
const astroModel = require("../app/models/AstroModel");
const astroFiles = require("../app/utils/astroFiles");

const enBase64 = (v) => typeof v === "string" && v.startsWith("data:");

(async () => {
  await mongoose.connect(db.url, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log("Dossier des images :", astroFiles.ASTRO_DIR);

  // Un seul astro en mémoire à la fois (les images base64 sont lourdes)
  const ids = await astroModel
    .find({ $or: [{ image: /^data:/ }, { imageHighRes: /^data:/ }] })
    .distinct("_id");
  console.log(`${ids.length} astro(s) à migrer`);

  let ok = 0;
  for (const id of ids) {
    try {
      const astro = await astroModel.findById(id);
      const maj = {};
      if (enBase64(astro.image)) {
        maj.image = await astroFiles.enregistrer(id, await astroFiles.lire(astro.image));
      }
      if (enBase64(astro.imageHighRes)) {
        maj.imageHighRes = await astroFiles.enregistrer(id, await astroFiles.lire(astro.imageHighRes), "-4k");
      }
      await astroModel.updateOne({ _id: id }, { $set: maj });
      ok++;
      console.log(`✔ ${id}`);
    } catch (err) {
      console.error(`✘ ${id} :`, err.message);
    }
  }

  console.log(`Terminé : ${ok}/${ids.length} migré(s)`);
  await mongoose.disconnect();
})();
