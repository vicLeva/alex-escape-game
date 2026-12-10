// =====================================================================
//  CONTENU DU JEU — c'est le seul fichier à modifier pour les énigmes.
//  Les codes / indices ci-dessous sont des EXEMPLES à remplacer.
// =====================================================================

window.CONFIG = {
  dureeMinutes: 60,      // durée du chrono
  penaliteMinutes: 3,    // temps perdu par code erroné

  // Texte de l'écran d'accueil (HTML autorisé)
  intro: `
    <p><b>À l'attention de Madame Alexandra Allanore</b></p>
    <p>Un criminel s'en prend aux francophones dans Venise intra-muros. Sa signature :
    il enregistre ses victimes au moment fatidique, puis laisse derrière lui des
    <b>cassettes audio</b>, en guise de trophées et d'humiliation pour la police.</p>
    <p>Afin de dénicher les meilleur·e·s des meilleur·e·s, la PARMIGIANI a mis en place
    des enquêtes soi-disant ludiques et tout public (connues sous le nom de
    <i>Unlock!</i> ou <i>Dossiers criminels</i>). Malgré un nombre bien trop élevé
    d'indices utilisés lors de ces enquêtes, <b>vous avez été sélectionnée</b> pour
    résoudre notre plus grande affaire à ce jour : la tristement célèbre
    <b>AMORE</b> <small>(Affaire de Meurtres hOrribles Récidivante et Exténuante)</small>.</p>
    <p>Notre dernier enquêteur, Razito <span class="censure">XXXXXXX</span>, a abandonné
    l'affaire. Nous sommes en possession des <b>4 cassettes</b> : ce sera votre point de départ.</p>
    <p class="signature">— La Presidentessa</p>
  `,

  // Cassettes : auDepart = disponible dès le début, sinon débloquée par un code
  cassettes: {
    k1:      { titre: "Cassette n°1", sousTitre: "I Quebecchesi",     fichier: "audio/k1.wav", auDepart: true },
    k2:      { titre: "Cassette n°2", sousTitre: "Charles",           fichier: "audio/k2.wav", auDepart: true },
    k3:      { titre: "Cassette n°3", sousTitre: "Sandra & Fleur",    fichier: "audio/k3.wav", auDepart: true },
    k4:      { titre: "Cassette n°4", sousTitre: "Blanche & JC",      fichier: "audio/k4.wav", auDepart: true },
    razito:  { titre: "Archive",      sousTitre: "Entretien Razito",  fichier: "audio/razito.wav" },
    massimo: { titre: "Interrogatoire", sousTitre: "Massimo",         fichier: "audio/massimo.wav" },
  },

  // Cadenas : n° de carte → code attendu (casse et accents ignorés)
  //   message  : texte affiché si c'est bon (HTML autorisé)
  //   debloque : cassettes rendues disponibles
  //   fin      : true pour le code final
  codes: {
    "22": { code: "1790",    message: "Facture vérifiée. Prenez la carte <b>31</b>.", debloque: ["razito"] },
    "48": { code: "MASSIMO", message: "Studio localisé ! Prenez la carte <b>50</b>.", debloque: ["massimo"] },
    "99": { code: "GARANZA", message: "Les lettres sont formelles…", fin: true },
  },

  // Indices : n° de carte → liste d'indices, révélés un par un
  indices: {
    "1":  ["Avez-vous bien écouté les 4 cassettes ?", "Les bruits de fond comptent autant que les voix."],
    "22": ["Comparez la facture avec le rapport de police.", "1790 − 1768 = ?"],
  },

  // Machines : n° de carte → machine interactive
  //   type "envers" : lecteur qui lit une bande à l'endroit ou à l'envers
  machines: {
    "30": { type: "envers", titre: "Magnétophone du laboratoire",
            texte: "Une bobine étrange… Et si on la passait dans l'autre sens ?",
            fichier: "audio/k3.wav" },
  },

  // Outil scellé : la roue de César
  cesar: {
    motDePasse: "CESAR",   // donné par le mot fléché
    texte: `
      <p><b>Le chiffre de César</b></p>
      <p>Pour protéger ses messages militaires, Jules César remplaçait chaque lettre par
      celle qui se trouve quelques rangs plus loin dans l'alphabet. Avec un décalage de 3,
      A devient D, B devient E… et Z revient à C.</p>
      <p>Pour déchiffrer, il suffit de décaler dans l'autre sens. Encore faut-il connaître
      le décalage… Faites tourner la roue.</p>
    `,
  },

  // Épilogue : s'écrit lettre par lettre après le code final
  //   style : "italique", "grand" (combinables)
  epilogue: [
    { texte: "Quartier général de la PARMIGIANI, 23 h 47.", style: "italique" },
    { texte: "Toute l'équipe de la PARMIGIANI est réunie autour de la table. Au bout, La Presidentessa sourit, sûre d'elle." },
    { texte: "Vous posez les sept lettres, une à une. Vous les décalez. Le silence se fait." },
    { texte: "G. A. R. A. N. Z. A.", style: "grand" },
    { texte: "Une chaise tombe. La Presidentessa a déjà bondi vers la porte. Vous vous lancez à sa poursuite : les calli, un pont, un deuxième pont, les pigeons de San Marco qui s'envolent sur votre passage…" },
    { texte: "Vous la retrouvez enfin, recroquevillée au coin de la boulangerie la plus proche, en pleurs, un sandwich encore tiède à la main." },
    { texte: "L'affaire AMORE est close." },
    { texte: "Fine.", style: "grand italique" },
  ],
};
