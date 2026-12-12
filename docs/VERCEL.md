# Mettre le jeu en ligne sur Vercel

Le jeu en ligne demande un mot de passe à l'entrée. La version à la maison (Docker) ne change pas.
La base en ligne est neuve : les livres ajoutés sur le Mac n'y sont pas.

1. **Vercel** : « Add New », « Project », importer `family-library`.
   Dans « Settings », « Environments », « Production », choisir la branche `vercel` comme branche de production.
2. **Base de données** : dans le projet, « Storage » (ou Marketplace), « TiDB Cloud », créer une base gratuite
   et la relier au projet. Les variables `TIDB_...` s'ajoutent toutes seules.
3. **Tables** : dans le « SQL Editor » de TiDB Cloud, écrire `USE nom_de_la_base;` (la valeur de `TIDB_DATABASE`),
   puis coller tout `db/schema.sql` et l'exécuter. Ne pas coller `db/seed.sql` sauf pour avoir des exemples.
4. **Variables** (« Settings », « Environment Variables ») :

   | Nom | Valeur |
   | --- | --- |
   | `APP_PASSWORD` | le mot de passe d'entrée : long (une petite phrase), jamais sur GitHub |
   | `CLOUDFLARE_ACCOUNT_ID` | comme dans `.env` |
   | `CLOUDFLARE_API_TOKEN` | comme dans `.env` |
   | `GOOGLE_BOOKS_KEY` | facultatif |

5. **Redéployer** (« Deployments », « Redeploy »), puis ouvrir l'adresse `...vercel.app` sur la tablette.

Changer `APP_PASSWORD` puis redéployer déconnecte tous les appareils.
Après 10 mots de passe faux, il faut attendre un quart d'heure.
