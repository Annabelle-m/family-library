# Documentation de Family Library

- [Mode d'emploi](#mode-demploi)
- [Vie privée et sécurité](#vie-privée-et-sécurité)
- [Partie technique](#partie-technique)
- [Entretien et dépannage](#entretien-et-dépannage)

## Mode d'emploi

### Entrer dans « Mon bureau »

Toucher **Mon bureau**, puis choisir les trois images secrètes ou l'onglet **J'écris** (`123`).
Revenir à l'accueil referme le bureau.

### Ajouter un livre

« Mes livres », puis **Ajouter un livre**.

1. **Prendre une photo**
   - *Couverture* : la photo devient l'image du livre et l'IA lit le titre.
     Le code-barres est alors cherché avec ce titre.
   - *Code-barres* (au dos) : la tablette lit les barres, puis demande le titre et la couverture à la BnF.
2. **Vérifier** le titre et le code-barres. On peut les écrire ou les corriger à la main.
   Le bouton **Chercher le titre** interroge la BnF avec le code écrit.
3. **Enregistrer**.

Sans photo, on choisit un emoji à la place de la couverture.

La recherche n'est pas garantie : un livre peut être absent des catalogues, ou le code trouvé avec le titre
peut être celui d'une autre édition. La photo du code-barres est la méthode la plus sûre.

### Ajouter une personne

« Les gens », puis **Ajouter**. Prendre en photo sa carte ou un papier avec son prénom, ou écrire le prénom.
Sans numéro de carte, le jeu en crée un. Sans photo, on choisit une image.

### Modifier ou supprimer

Toucher un livre ou une personne, puis ✏️ ou 🗑️. La suppression demande une confirmation.
Elle est refusée tant qu'un livre est emprunté. Elle efface aussi l'historique des prêts.

### Les cartes de lecteur

« Les cartes » permet d'imprimer toutes les cartes ou une seule.

### Emprunter

1. Montrer sa carte : photo, code écrit, ou toucher son image.
2. Montrer le livre : photo, code écrit, ou toucher sa couverture.

La date de retour s'affiche, 14 jours plus tard.

### Rendre

Dire qui rapporte (photo, code écrit ou image), puis toucher le livre à rendre.

### Changer le secret en images

« Mon secret » : choisir trois images, puis les mêmes une seconde fois.

## Vie privée et sécurité

Ce jeu est prévu pour **le wifi de la maison seulement**. Le secret protège les écrans, pas l'API :
une personne connectée au même réseau pourrait lire ou modifier les données. Ne pas l'exposer sur internet.

Ce qui sort de l'ordinateur :

| Destinataire | Ce qui est envoyé |
| --- | --- |
| Cloudflare Workers AI | les photos à reconnaître ; pour reconnaître un livre, aussi les titres de la bibliothèque |
| BnF | le code-barres ou le titre d'un livre |
| Google Books, Open Library | le titre d'un livre, si la BnF n'a pas trouvé son code |

Cadrer le livre ou la carte, pas les visages. Les photos enregistrées restent dans la base, sur l'ordinateur.

Le fichier `.env` contient les clés : ne jamais le publier. Le dépôt est public, n'y mettre aucune vraie donnée.

## Partie technique

### Architecture

```
Tablette / ordinateur ── React (Vite, ports 5173 et 5174)
                              │  /api
                         API PHP (port 8000, interne) ── MySQL
                              │
                         Cloudflare, BnF, Google Books, Open Library
```

Le port 5174 sert le même jeu en https : le navigateur n'ouvre la caméra dans la page qu'en https ou sur `localhost`.

### Fichiers

| Fichier | Rôle |
| --- | --- |
| `api/public/index.php` | les routes de l'API |
| `api/src/Library.php`, `Book.php`, `Reader.php`, `Loan.php` | les règles de la bibliothèque |
| `api/src/Database.php` | connexion et ajout des colonnes récentes |
| `api/src/Ai.php` | appel à l'IA |
| `api/src/Bnf.php` | titre, code-barres et couverture à la BnF |
| `api/src/Catalog.php` | recherche du code-barres par le titre |
| `web/src/App.jsx` | accueil et navigation |
| `web/src/Desk.jsx` | « Mon bureau » |
| `web/src/Counter.jsx` | emprunter et rendre |
| `web/src/Photo.jsx` | caméra et repères |
| `web/src/scan.js` | lecture des barres sur une photo |
| `web/src/barcode.jsx` | dessin et affichage des codes-barres |
| `web/src/ui.jsx`, `style.css` | éléments communs et apparence |
| `db/schema.sql`, `db/seed.sql` | tables et exemples fictifs |

### Routes de l'API

Les envois se font en `POST`, en JSON.

| Route | Envoi | Rôle |
| --- | --- | --- |
| `GET /api/state` | | les livres et les gens |
| `/api/login` | `kind`, `value` | vérifie le secret |
| `/api/secret` | `value` | change le secret en images |
| `/api/books` | `id?`, `title`, `emoji`, `color`, `photo`, `isbn` | ajoute ou modifie un livre |
| `/api/books/delete` | `id` | supprime un livre |
| `/api/readers` | `id?`, `name`, `avatar`, `color`, `code`, `photo` | ajoute ou modifie une personne |
| `/api/readers/delete` | `id` | supprime une personne |
| `/api/isbn` | `code` | titre et couverture à la BnF |
| `/api/recognize` | `kind`, `image` | lecture d'une photo : `cover`, `isbn`, `name`, `reader`, `book` |
| `/api/loans` | `bookId`, `readerId` | emprunte |
| `/api/returns` | `bookId` | rend |

### Base de données

| Table | Contenu |
| --- | --- |
| `books` | titre, emoji, couleur, photo, code-barres |
| `readers` | prénom, image, couleur, code de la carte, photo |
| `loans` | livre, personne, dates d'emprunt, de retour prévu et de retour |
| `settings` | secret en images, non chiffré (c'est un jeu) |

Un livre ne peut avoir qu'un seul prêt en cours.

### Réglages

`docker-compose.yml` transmet à l'API `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` et `GOOGLE_BOOKS_KEY`.
Le modèle d'IA par défaut est `@cf/google/gemma-4-26b-a4b-it`. Pour le changer, ajouter `AI_MODEL`
aux variables du service `api`.

## Entretien et dépannage

| Besoin | Commande |
| --- | --- |
| Démarrer | `docker compose up -d` |
| Arrêter | `docker compose down` |
| Après un changement de `.env` | `docker compose up -d --force-recreate api web` |
| Après un nouveau paquet JavaScript | `docker compose restart web` |
| Voir les erreurs | `docker compose logs api web` |
| Sauvegarder les données | `docker compose exec -T db mysqldump --no-tablespaces -ulibrary -plibrary library > ~/Desktop/sauvegarde.sql` |
| **Tout effacer** | `docker compose down -v` |

La sauvegarde arrive sur le Bureau. Elle contient les photos : ne pas la mettre sur GitHub.

| Problème | À vérifier |
| --- | --- |
| « Cannot connect to the Docker daemon » | ouvrir Docker Desktop |
| La tablette n'affiche rien | même wifi, adresse en `https://` avec le port `5174` |
| La caméra ne s'ouvre pas | autoriser la caméra dans Safari |
| « L'IA n'est pas branchée » | les deux valeurs Cloudflare dans `.env` |
| « L'IA ne répond pas » | `docker compose logs api` |
| Pas de code-barres après la couverture | photographier le code-barres au dos |
