# PARMIGIANI — Fascicolo AMORE

Application compagnon d'un escape game papier façon *Unlock!* : chrono, cadenas, machines, indices, cassettes audio et boîte postale.

Site statique (HTML/CSS/JS, sans dépendances), publié via GitHub Pages.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `game.js`, `style.css` | Le moteur et l'habillage |
| `d/` | Le dossier scellé : contenu du jeu et médias, chiffrés |

Le contenu (textes, codes, indices, images, sons, vidéos) n'est pas lisible dans le dépôt, pour ne rien dévoiler de l'enquête. Il est préparé à part, puis chiffré dans `d/` et déchiffré par le navigateur au lancement.

## Règles

- Chrono de 60 min. Chaque code erroné coûte du temps. Après la fin du temps, le chrono continue en dépassement (`+mm:ss`).
- La progression est sauvegardée dans le navigateur : on peut recharger la page sans rien perdre.
- **Remise à zéro** : bouton ↺ en haut (avec confirmation), ou ajouter `?reset` à la fin de l'adresse.
- **Pause** : bouton ⏸ en haut. Le chrono est figé tant que la fenêtre de pause est ouverte.
- **Ordre de mission** : bouton 📜 en haut pour relire la lettre du début.

## Tester en local

Le déchiffrement demande une page servie en `https://` ou depuis `localhost` (pas en `file://`), par exemple avec `python -m http.server`, puis http://localhost:8000.
