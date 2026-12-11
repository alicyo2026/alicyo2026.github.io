# ELOAN DISTRICT — showroom

Prototype public GitHub Pages, sans paiement réel. Le dépôt ne doit pas recevoir de devis confidentiels ni de données personnelles.

## Maintenance
- `index.html` : structure du showroom.
- `assets/css/site.css` : présentation, y compris mobile.
- `assets/js/site.js` : navigation, avis, panier de démonstration.
- `data/catalog.js` : une ligne par référence, modifier uniquement la référence concernée. Conserver l’ordre pour préserver les avis enregistrés localement (index numérique).
- `assets/images/` : images d'origine extraites sans recompression. Certaines planches sont partagées entre produits; ne pas écraser un fichier partagé pour modifier un seul produit. Créer un nouveau fichier et changer le chemin de sa référence.
- Ne pas présenter les visuels de travail comme des logos ou prototypes définitifs. Les prix et textes actuels sont conservés sans validation commerciale nouvelle.

## Tests avant publication
Vérifier sur Safari iPhone et ordinateur : affichage, filtres, agrandissement, avis persistants et export, choix de tailles, panier de démonstration, images et liens. Ne pas fusionner si les tests échouent. La branche de sauvegarde `backup-before-refactor-2026-12-11` conserve l’état initial.

Les [résultats de la pull request nº 1](docs/verification-pr-1.md) documentent la campagne Chromium et WebKit ainsi que les commandes de vérification.

La collection [RECOVERY](master/12-recovery/) dispose de son emplacement. Les fiches seront intégrées après récupération des éléments validés.
