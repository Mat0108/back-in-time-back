
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const https = require("https");
const fs = require("fs");
const path = require("path")
const app = express();
// Derrière Caddy : nécessaire pour que le rate-limit voie la vraie IP du client
app.set("trust proxy", 1);
require("dotenv").config(); // ne remplace pas les variables déjà définies par docker-compose
if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET manquant dans le .env");
  process.exit(1);
}
let version = "1.0.0";
// Middleware pour analyser les requêtes au format JSON
app.use(express.json());

// Middleware pour analyser les requêtes au format x-www-form-urlencoded
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
// Configuration des options CORS en fonction de l'environnement

const allowedOrigins = [
  /\.netlify\.app$/,     
  /\.netlify\.live$/,   
  // 'https://abatjourimpromptu.fr', futur url de BackInTime
  'http://localhost:4200',
  'http://127.0.0.1:4200',
  'http://localhost:3000',
  'https://matthieubarnabe.fr'
  
];

var corsOptionsProd = {
  origin: function(origin, callback){
    if(!origin) return callback(null, true); // pour les requêtes depuis Postman ou curl
    if(allowedOrigins.some(o => o instanceof RegExp ? o.test(origin) : o === origin)){
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  optionsSuccessStatus: 200
};


var corsOptionsDev = {
  origin: process.env.DEV_URL,
  optionsSuccessStatus: 200
}
var corsOptions = process.env.ENV_TYPE == "prod" ? corsOptionsProd : process.env.ENV_TYPE == "dev" ? corsOptionsDev : null

app.use(cors(corsOptions));

// Connexion à la base de données MongoDB via Mongoose
const db = require("./app/models");
console.log('db : ', db.url)
async function connectWithRetry(maxRetries = 5, delay = 2000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      console.log(`Tentative de connexion à MongoDB (${i + 1}/${maxRetries})...`);
      await mongoose.connect(db.url, { useNewUrlParser: true, useUnifiedTopology: true });
      console.log("Connecté à la base de données !");
      return;
    } catch (err) {
      console.log(`MongoDB non prêt, attente de ${delay}ms...`);
      await new Promise(res => setTimeout(res, delay));
    }
  }
  console.error("Impossible de se connecter à MongoDB après plusieurs tentatives.");
  process.exit(1);
}

// Lancer la connexion
connectWithRetry();
// Import et configuration des routes de l'application
const ApiChecker = require("./app/middleware/ApiChecker");
const authRoute = require("./app/routes/authRoute");
const imageRoute = require("./app/routes/imageRoute");
const albumRoute = require("./app/routes/albumRoute");
const astroRoute = require("./app/routes/AstroRoute")
authRoute(app,corsOptions); // pas d'ApiChecker ici : c'est cette route qui délivre le token
astroRoute(app,corsOptions,ApiChecker); // lecture publique, modifications protégées par le token
imageRoute(app,corsOptions,ApiChecker);
albumRoute(app,corsOptions,ApiChecker)
app.get("/", (req, res) => {
  console.log(req)
  res.status(200)
  res.json({ message: `Bienvenue sur l'application BackInTime : ${version}` });
});



// Configuration du port d'écoute du serveur
/*const options = {
   key: fs.readFileSync("cert.key"),
   cert: fs.readFileSync("cert.crt"),
 };

const PORT = process.env.NODE_DOCKER_PORT || 8080;
https.createServer(options, app).listen(PORT, () => {
   console.log("✅ Serveur HTTPS en route sur https://localhost:8080");
});*/
// Gestionnaire d'erreurs (doit être déclaré après toutes les routes) :
// renvoie un JSON clair au lieu d'une page HTML avec la trace de la pile
app.use((err, req, res, next) => {
  console.error(`Erreur sur ${req.method} ${req.originalUrl} :`, err.message);
  if (res.headersSent) return next(err);
  // Erreurs de lecture du formulaire (multer / busboy) : la requête est mal formée
  if (err.name === "MulterError" || /end of form|boundary/i.test(err.message)) {
    return res.status(400).json({ message: "Formulaire d'upload invalide ou incomplet", detail: err.message });
  }
  res.status(err.status || 500).json({ message: "Erreur serveur" });
});

const PORT =  8083
app.listen(PORT, () => console.log(`✅ Node HTTP sur ${PORT}`));
module.exports= app
