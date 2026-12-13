// Questions posées pour accéder aux albums.
// Ce fichier reste côté serveur : seules les questions (pas les réponses) sont envoyées au front.
// "answers" = liste des réponses acceptées. Majuscules, accents et espaces autour sont ignorés.
// Évite les réponses trouvables sur les réseaux sociaux (dates de naissance, villes...).

// Nombre minimum de bonnes réponses pour obtenir le token
const MIN_CORRECT = 3;

const questions = [
  { id: 1, question: "Quel jour s'est marié les parents ?", answers: ["5","05", "5 septembre","05/09","5/9"] },
  { id: 2, question: "De quel origine est mon père ? ", answers: ["uruguay","uruguayen"] },
  { id: 3, question: "Ou est la maison de campagne ? (ou quel grande ville proche)", answers: ["morienval", "crepy","crepy-en-valois","crepy en valois", "compeigne"] },
  { id: 4, question: "Dans quelle stations de ski on va ?", answers: ["crans montana","crans"] },
  { id: 5, question: "Dans quel régions on est allé lorsque Manon est né ", answers:["Corse"]},
  { id: 6, question: "Qui est né a deux jours d’écart de Matthieu ",answers:["Manon"]},
  { id: 7, question:"Quel est le nom de l'échelle du train de papa",answers:["échelle O","O", "echelle O","0","échelle 0", "echelle 0"]},
  { id: 8, question:"Quel est le meilleur ami de Guillaume",answers:["Erwan"]},
  { id: 9, question:"A quel jeu de société on joue le plus ?",answers:["Aventurier du rail"]},
  { id: 10, question:"Comment s’appelait le premier cheval de Marie",answers:["Charbon"]},
  { id: 7, question:"En quel classe, Matthieu a découvert la programmation",answers:["Seconde"]}
];

module.exports = { questions, MIN_CORRECT };
