const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { questions, MIN_CORRECT } = require("../config/questions");

// minuscules, sans accents, sans espaces autour
const normalize = (s) =>
  String(s || "")
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

// 5 tentatives par IP toutes les 15 min, pour empêcher de tester les réponses en boucle
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Trop de tentatives, réessaie dans 15 minutes" },
});

module.exports = (server, corsConfig) => {
  const cors = require("cors");

  // Renvoie uniquement les questions, jamais les réponses
  server.get("/auth/questions", cors(corsConfig), (req, res) => {
    res.status(200).json(questions.map(({ id, question }) => ({ id, question })));
  });

  // body attendu : { "answers": { "1": "réponse", "2": "réponse", ... } }
  server.post("/auth", cors(corsConfig), authLimiter, (req, res) => {
    const given = (req.body && req.body.answers) || {};

    const correct = questions.filter((q) =>
      q.answers.map(normalize).includes(normalize(given[q.id]))
    ).length;

    if (correct < MIN_CORRECT) {
      return res.status(401).json({ message: "Réponses incorrectes" });
    }

    const token = jwt.sign({ access: "famille" }, process.env.JWT_SECRET, { expiresIn: "30d" });
    res.status(200).json({ token });
  });
};
