# Family Library
Family Library is a child-friendly web application built with PHP.

The goal of this project is to help children manage their personal library in a fun and intuitive way.

## Features

- Manage books
- Manage Readers
- Borrow and return books
- View library statistics

## Technologies

- React (Vite) : écrans au format tablette
- PHP 8 : API
- MySQL 8

## Lancer le jeu

Il faut Docker et un compte Cloudflare gratuit (pour l'IA).

1. Sur dash.cloudflare.com, ouvrir « Workers AI », puis « Use REST API » : créer un jeton et noter l'identifiant de compte.
2. Copier `.env.example` en `.env` et y coller les deux valeurs.
3. Lancer : `docker compose up --build`

- Sur l'ordinateur : http://localhost:5173
- Sur la tablette (même wifi) : http://ADRESSE-IP-DE-L-ORDINATEUR:5173

Sans clé, le jeu marche quand même : on touche les images au lieu de prendre une photo.

Secret de départ : les images 🐱 ⭐ 🌈 (dans cet ordre) ou le mot `livre`. À changer dans « Mon bureau » (à donner deux fois).

Code des parents : `123` (onglet « J'écris »). Il marche toujours et ne se change pas dans le jeu.

Après une mise à jour des tables : `docker compose down -v` (efface toutes les données).

C'est un jeu : le secret ne protège que l'écran, à utiliser seulement sur le wifi de la maison.

## L'IA

Les photos prises pour être reconnues sont envoyées à Cloudflare Workers AI. Pour reconnaître un livre, les titres de la bibliothèque sont envoyés aussi. Cadrer seulement la carte ou le livre, pas les visages.

## Comment jouer

- **Emprunter** : photo de la carte (ou du prénom écrit), puis photo du livre.
- **Rendre** : photo du livre.
- **Mon bureau** : ajouter un livre en photographiant sa couverture, gérer les gens, imprimer les cartes.

## Roadmap

- [x] Base MySQL, API PHP, écrans React
- [x] Espace libraire (livres, personnes, cartes)
- [x] Reconnaissance par photo
- [ ] Statistiques
- [ ] Progressive Web App (PWA)

## Author

Developed by Annabelle MEGY 