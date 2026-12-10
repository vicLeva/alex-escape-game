// =====================================================================
//  CONTENU DU JEU — c'est le seul fichier à modifier pour les énigmes.
//  Les numéros de cartes suivent l'arbre des cartes (dossier cartes/).
//  ❓ = valeur encore à décider (le jeu reste jouable, mais ces étapes
//       ne pourront pas être résolues tant qu'elles ne sont pas remplies).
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
    <p>Lancez le chrono, puis retournez la <b>carte 1</b>.</p>
    <p class="signature">— La Direttrice</p>
  `,

  // Cassettes : auDepart = disponible dès le début, sinon débloquée par un code
  //   aLaFin : message affiché quand la bande a été écoutée jusqu'au bout
  cassettes: {
    k1:      { titre: "Cassette n°1", sousTitre: "I Quebecchesi",     fichier: "audio/k1.wav", auDepart: true },
    k2:      { titre: "Cassette n°2", sousTitre: "Charles",           fichier: "audio/k2.wav", auDepart: true },
    k3:      { titre: "Cassette n°3", sousTitre: "Sandra & Fleur",    fichier: "audio/k3.wav", auDepart: true },
    k4:      { titre: "Cassette n°4", sousTitre: "Blanche & JC",      fichier: "audio/k4.wav", auDepart: true },
    razito:  { titre: "Archive",      sousTitre: "Entretien Razito",  fichier: "audio/razito.wav", auDepart: true },
    massimo: { titre: "Interrogatoire", sousTitre: "Massimo",         fichier: "audio/massimo.wav",
               aLaFin: `Massimo vous tend une enveloppe froissée : « Tout ce que Mister A m'a envoyé. »
                        Prenez les cartes <b>80</b> et <b>7</b>.<br><br>
                        Un coursier de la PARMIGIANI frappe à la porte : une note de La Direttrice.
                        Prenez la carte <b>70</b>.` },
  },

  // Cadenas : n° de carte → code attendu (casse et accents ignorés)
  //   message  : texte affiché si c'est bon (HTML autorisé)
  //   debloque : cassettes rendues disponibles
  //   fin      : true pour le code final
  codes: {
    "28": { code: "3147", message: "L'armoire à pharmacie s'ouvre. Prenez la carte <b>33</b>." },
    "41": { code: "❓",    message: "Le cadenas cède. Prenez la carte <b>45</b>." },          // ❓ mot donné par le morse
    "52": { code: "1001", message: `L'écrin s'ouvre. Pas de bague : une carte de visite.
            <div class="carte-visite">
              <div class="cv-facade" style="background-image:url('images/facade-studio.jpg')"><span>dessin de la façade du studio ❓</span></div>
              <div class="cv-texte"><b>STUDIO DI REGISTRAZIONE</b><br>Cassette · Bobine · Incisioni</div>
            </div>
            Où se trouve donc ce studio ?` },
    "66": { code: "5442", message: "Vous frappez au 5442, Cannaregio. Massimo vous ouvre. L'interrogatoire est disponible dans les <b>Cassettes</b>.",
            debloque: ["massimo"] },
    "80": { code: "❓",    message: "Le cadenas cède. Prenez la carte <b>84</b>." },          // ❓ code tiré des références des cassettes
    "99": { code: "GARANZA", message: "Les lettres sont formelles…", fin: true },
  },

  // Indices : n° de carte → liste d'indices, révélés un par un
  indices: {
    "1":  ["Commencez par ce qui est sur la table : le plan (5), les cassettes (10), le dossier Razito (88).",
           "Chaque cassette mène à un lieu. Les lieux connus de la police sont déjà sur le plan."],
    "5":  ["Les croix marquent les lieux connus. Il en manque un : celui des Québécois.",
           "Sur la cassette 1, une annonce de vaporetto donne un arrêt. Son numéro est celui d'une carte.",
           "Une fois les 4 lieux réunis, reliez-les : quelle forme dessinent-ils ? Regardez son centre."],
    "10": ["Écoutez chaque cassette en entier : les bruits de fond comptent autant que les voix."],
    "14": ["Deux montants qui ne collent pas…", "1790 − 1768 = 22 : prenez la carte 22."],
    "28": ["Réécoutez la cassette 2 : malgré sa colère, Charles dicte quelque chose.",
           "L'ordonnance : le matin, à midi, le soir, et le nombre de jours.",
           "Code : 3147."],
    "41": ["Sur la cassette 3, écoutez ce qui se passe derrière la voix de Sandra.",
           "Ces petits coups sont du morse : un coup court = ·, un coup long = –. Le guide scout les traduit.",
           "Code : ❓"],
    "52": ["Un écrin… une bague… Que se passe-t-il sur la cassette 4 ?",
           "JC demande à Blanche d'être sa femme pendant combien d'années ?",
           "Code : 1001.",
           "La carte de visite montre une façade. Cherchez-la au centre du losange formé par les 4 lieux, sur le plan."],
    "66": ["La bande est à l'envers : actionnez la machine 66 et utilisez le bouton ◀.",
           "La voix donne une adresse vénitienne. Ses chiffres sont le code de la carte 66.",
           "Code : 5442."],
    "70": ["Mister A… Quel personnage de la commedia commence par un A ?"],
    "71": ["Mister A… Quel personnage commence par un A ?", "Arlecchino : carte 76."],
    "76": ["Actionnez la machine 76 et regardez la vidéo jusqu'au bout.",
           "Une lettre apparaît dans la vidéo : notez-la, avec sa position."],
    "80": ["Comparez ce document avec votre ordre de mission (carte 1)… Intéressant. Mais ce n'est pas ce qui ouvre le cadenas.",
           "Les références des cassettes donnent le code.",
           "Code : ❓"],
    "88": ["Ce dossier en bleu va avec un objet rouge.",
           "Le calque (7) se pose sur le dossier (88) : additionnez leurs numéros.",
           "88 + 7 = 95 : prenez la carte 95."],
    "7":  ["Ce calque en rouge va avec un objet bleu.",
           "Additionnez son numéro avec celui du dossier de Razito : 7 + 88 = 95."],
    "90": ["Reconstituez le texte en commençant par les bords.",
           "La lettre trouvée est la première du nom (1/7)."],
    "93": ["Ce mot fléché vous servira plus tard : son mot ouvre l'outil Scellé."],
    "99": ["Rangez les 7 lettres selon leurs positions (1/7 → 7/7).",
           "Elles semblent n'avoir aucun sens : elles sont chiffrées. Le mot fléché ouvre l'outil Scellé.",
           "Saisissez les 7 lettres dans l'outil et faites tourner la roue jusqu'à lire un nom."],
  },

  // Machines : n° de carte → machine interactive
  //   type "envers" : lecteur qui lit une bande à l'endroit ou à l'envers
  //   type "video"  : téléviseur qui lit une vidéo
  machines: {
    "66": { type: "envers", titre: "Platine du studio",
            texte: "La bande tourne à l'envers… Et si on la passait dans l'autre sens ?",
            fichier: "audio/studio.wav" },
    "76": { type: "video", titre: "Arlecchino",
            texte: "Arlecchino a laissé un message à votre attention.",
            fichier: "video/arlecchino.mp4" },
  },

  // Outil scellé : la roue de César
  cesar: {
    motDePasse: "CESAR",   // donné par le mot fléché (carte 93)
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
    { texte: "Toute l'équipe de la PARMIGIANI est réunie autour de la table. Au bout, La Direttrice sourit, sûre d'elle." },
    { texte: "Vous posez les sept lettres, une à une. Vous les décalez. Le silence se fait." },
    { texte: "G. A. R. A. N. Z. A.", style: "grand" },
    { texte: "Une chaise tombe. La Direttrice a déjà bondi vers la porte. Vous vous lancez à sa poursuite : les calli, un pont, un deuxième pont, les pigeons de San Marco qui s'envolent sur votre passage…" },
    { texte: "Vous la retrouvez enfin, recroquevillée au coin de la boulangerie la plus proche, en pleurs, un sandwich encore tiède à la main." },
    { texte: "L'affaire AMORE est close." },
    { texte: "Fine.", style: "grand italique" },
  ],
};
