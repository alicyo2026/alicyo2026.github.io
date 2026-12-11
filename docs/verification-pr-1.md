# Vérification de la pull request nº 1

La branche `refactor/ed-site` a été testée contre la sauvegarde `backup-before-refactor-2026-12-11`, au commit `376735a39b41e84f5d1f9be78d87357c20ca262a`. La comparaison a confirmé les 39 références dans le même ordre, avec les mêmes catégories, prix, descriptions et tailles. Les huit visuels uniques sont identiques octet pour octet, y compris le logo ED.

| Affichage | Chromium | WebKit |
| --- | --- | --- |
| Ordinateur, 1 440 × 900 | Réussi | Réussi |
| Profil iPhone 13 en portrait, 390 × 844 | Réussi | Réussi |
| Profil mobile compact, 320 × 740 | Réussi | Réussi |
| Profil iPhone 13 en paysage, 844 × 390 | Réussi | Réussi |

Tests automatisés avec Playwright sur Linux. Le profil iPhone emploie le moteur WebKit avec la configuration mobile et tactile. La campagne utilise un environnement émulé.

Sur chaque profil, les tests ont comparé la géométrie des fiches, les filtres et les données à la sauvegarde. Ils ont vérifié le lien vers les collections, le décodage de toutes les images, l’agrandissement des planches, les options S à XXL, la reprise des avis existants, leur persistance après rechargement et leur export. Le test du panier ajoute le duo avec deux tailles différentes, vérifie le prix affiché et retire l’article. Aucune erreur JavaScript, erreur console ou requête en échec dans les parcours finaux.

La requête implicite de favicon renvoyait HTTP 404. La page déclare désormais le fichier PNG ED déjà présent. Le catalogue et les visuels sont conservés sans changement. Le dossier [RECOVERY](../master/12-recovery/) est réservé aux futures références validées.

## Reproduire les tests

Avec Node.js et Playwright 1.62.1, préparer Chromium et WebKit. Servir cette branche sur le port 8911 et le fichier de référence sur le port 8912.

```sh
git worktree add --detach /tmp/ed-reference backup-before-refactor-2026-12-11
python3 -m http.server 8912 --directory /tmp/ed-reference
```

Si la branche de sauvegarde est uniquement distante, utiliser `origin/backup-before-refactor-2026-12-11` dans la commande de création du worktree. Lancer `python3 -m http.server 8911` à la racine du showroom dans un deuxième terminal. Lancer les tests dans un troisième terminal.

```sh
export ELOAN_BASELINE_URL=http://127.0.0.1:8912/
CHROMIUM_PATH=/usr/bin/chromium node scripts/verifier-showroom.cjs
ELOAN_ENGINE=webkit node scripts/verifier-showroom.cjs
```

`ELOAN_TEST_URL` permet d’exécuter le même parcours sur le site déployé. Ce test compare les données avec la version de référence de la migration. Pour une évolution commerciale ultérieure, il faut actualiser la référence de comparaison en fonction de la décision validée.
