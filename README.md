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

- Sur l'ordinateur : http://localhost:5173
- Sur la tablette (même wifi) : http://ADRESSE-IP-DE-L-ORDINATEUR:5173

Pour repartir de zéro (efface les emprunts) : `docker compose down -v`

Le jeu n'a pas de mot de passe : à utiliser seulement sur le wifi de la maison.

## Structure

```
api/    classes PHP et point d'entrée de l'API
db/     tables et données fictives
web/    application React
```

## Roadmap

- [x] Object-oriented architecture
- [x] Library engine
- [x] Base MySQL
- [x] Prêter et rendre un livre
- [ ] Ajouter ses propres livres
- [ ] Ajouter des lecteurs
- [ ] Statistiques
- [ ] Scan du code-barres
- [ ] Progressive Web App (PWA)

## Author

Developed by Annabelle MEGY 