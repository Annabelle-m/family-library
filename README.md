# Family Library

Un jeu sur tablette pour qu'un enfant joue à **la vraie libraire** : elle range ses livres, crée les cartes
de lecteur, prête les livres et les récupère.

C'est un jeu pour la maison : il n'est pas fait pour gérer une vraie bibliothèque.

## Ce qu'on peut faire

- **Emprunter** : montrer sa carte, puis le livre. Le prêt dure 14 jours.
- **Rendre** : montrer sa carte, puis toucher le livre rapporté.
- **Mon bureau** (protégé par un secret) : ajouter, modifier et supprimer les livres et les gens,
  imprimer les cartes, changer le secret.
- **Prendre des photos** : l'IA lit le titre d'un livre ou le prénom sur une carte.
- **Lire les codes-barres** : la tablette lit les barres, le catalogue de la BnF donne le titre et la couverture.

## Technologies

| Partie | Outils |
| --- | --- |
| Écrans | React 19, Vite |
| API | PHP 8.3 |
| Base de données | MySQL 8.4 |
| Lancement | Docker Compose |
| IA | Cloudflare Workers AI |
| Livres | BnF, Google Books, Open Library, zxing-wasm |

## Installation

Il faut [Docker Desktop](https://www.docker.com/products/docker-desktop/) et, pour l'IA, un compte Cloudflare gratuit.

1. Récupérer le projet.
2. Copier `.env.example` en `.env` et le remplir :

   | Variable | Utilité | Où la trouver |
   | --- | --- | --- |
   | `CLOUDFLARE_ACCOUNT_ID` | IA | dash.cloudflare.com, « Workers AI », « Use REST API » |
   | `CLOUDFLARE_API_TOKEN` | IA | même page |
   | `GOOGLE_BOOKS_KEY` (facultatif) | retrouver le code-barres avec la couverture | console.cloud.google.com, activer « Books API », créer une clé |

3. Démarrer :

   ```bash
   docker compose up --build
   ```

4. Ouvrir le jeu :
   - sur l'ordinateur : <http://localhost:5173> ;
   - sur la tablette, avec le même wifi : `https://ADRESSE-IP-DE-L-ORDINATEUR:5174`.
     La première fois, Safari prévient que le certificat est « maison » : afficher les détails, puis visiter le site.

Sur un Mac, l'adresse IP s'obtient avec `ipconfig getifaddr en0`.

Sans clé Cloudflare, le jeu marche quand même : on écrit ou on touche les images.

## Les secrets de départ

- En images : 🐱 ⭐ 🌈, dans cet ordre. Ils se changent dans « Mon bureau ».
- Écrit : `123`. Il ne se change pas dans le jeu, pour que les parents gardent toujours l'accès.

## Documentation

Le mode d'emploi détaillé et la partie technique sont dans [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md).

## À prévoir

- [ ] Statistiques
- [ ] Application installable (PWA)

## Auteure

Développé par Annabelle MEGY. Licence MIT (voir [LICENSE](LICENSE)).

Images de couverture : Bibliothèque nationale de France, récupérées à la date d'ajout du livre.
