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

Il faut Docker.

```
docker compose up --build
```

- Sur l'ordinateur : https://localhost:5173
- Sur la tablette (même wifi) : https://ADRESSE-IP-DE-L-ORDINATEUR:5173

Le certificat est fait maison : le navigateur affiche un avertissement, il faut choisir « continuer ». Le https permet d'utiliser la caméra pour scanner.

Secret de départ : les images 🐱 ⭐ 🌈 (dans cet ordre) ou le mot `livre`. À changer dans « Mon bureau ».

Après une mise à jour des tables : `docker compose down -v` (efface toutes les données).

C'est un jeu : le secret ne protège que l'écran, à utiliser seulement sur le wifi de la maison.

## Comment jouer

- **Emprunter** : la carte, puis le livre (scan ou numéro).
- **Rendre** : le livre.
- **Mon bureau** : ajouter, modifier, supprimer les livres et les gens, imprimer les cartes.

## Roadmap

- [x] Base MySQL, API PHP, écrans React
- [x] Emprunter et rendre avec scan
- [x] Espace libraire (livres, personnes, cartes)
- [ ] Trouver le titre tout seul à partir du code-barres
- [ ] Statistiques
- [ ] Progressive Web App (PWA)

## Author

Developed by Annabelle MEGY 