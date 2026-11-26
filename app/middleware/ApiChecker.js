const jwt = require("jsonwebtoken");

// Vérifie le token envoyé dans le header "Authorization: Bearer <token>"
// Le token est délivré par POST /auth quand assez de questions sont réussies.
module.exports = (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Token manquant" });
  }

  try {
    jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (e) {
    return res.status(401).json({ message: "Token invalide ou expiré" });
  }
};
