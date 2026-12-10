# PARMIGIANI — Fascicolo AMORE

Application compagnon d'un escape game papier façon *Unlock!* : chrono, cadenas, machines, indices et cassettes audio.

Site statique (HTML/CSS/JS, sans dépendances), publié via GitHub Pages.

## Fichiers

| Fichier | Rôle |
|---|---|
| `data.js` | **Tout le contenu du jeu** : codes, indices, cassettes, machines, outil César, intro et épilogue |
| `audio/` | Les enregistrements (WAV ou MP3). Les fichiers actuels sont des voix de synthèse provisoires |
| `index.html`, `game.js`, `style.css` | Le moteur et l'habillage |

## Ajouter du contenu (`data.js`)

- **Cadenas** : `"22": { code: "1790", message: "…", debloque: ["razito"] }`. Majuscules, accents et espaces sont ignorés dans la saisie. Mettre `fin: true` sur le code final.
- **Indices** : `"22": ["indice 1", "indice 2"]`. Ils sont révélés un par un et comptent dans le score.
- **Cassettes** : `auDepart: true` = disponible dès le début, sinon débloquée par un cadenas (`debloque`).
- **Machines** : pour l'instant, le type `envers` (lecture d'une bande à l'endroit ou à l'envers).
- **Outil scellé (roue de César)** : `cesar.motDePasse` et `cesar.texte`. Visible dès le début sous le nom « Scellé », il se déverrouille avec le mot de passe (pas de pénalité en cas d'erreur).
- **Épilogue** : `epilogue`, une liste de paragraphes écrits lettre par lettre après le code final (`style` : `italique`, `grand`). Le rapport final s'affiche ensuite.

## Règles

- Chrono de 60 min (`dureeMinutes`). Chaque code erroné coûte 3 min (`penaliteMinutes`).
- Après la fin du temps, le chrono continue en dépassement (`+mm:ss`).
- La progression est sauvegardée dans le navigateur : on peut recharger la page sans rien perdre.
- **Remise à zéro** : ajouter `?reset` à la fin de l'adresse.

## Tester en local

Les fichiers audio de la machine `envers` doivent être servis par HTTP (pas en `file://`), donc il faut un petit serveur local, par exemple l'extension VS Code *Live Server*.
