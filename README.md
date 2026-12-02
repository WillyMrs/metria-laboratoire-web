# MÉTRIA — laboratoire Web de test (V19)

Prototype autonome du laboratoire Web MÉTRIA, aligné sur le cahier des charges du laboratoire Web V31. Il sert à tester les règles de métrage et de consommation de MÉTRIA iOS. Ce n'est ni une application commerciale ni un outil professionnel. Ce dépôt ne contient pas les sources natives iOS.

- Plusieurs pièces. Saisie réduite au nécessaire : une hauteur sous plafond par pièce, une longueur par mur. Une pièce rectangulaire se crée avec sa longueur et sa largeur. La hauteur propre d'un mur, le rampant et les angles d'un contour non rectangulaire ne s'affichent qu'à la demande.
- Murs rectangulaires ou trapézoïdaux à rampant linéaire. Les autres formes ne sont pas prises en charge.
- Ouvertures (porte, fenêtre, baie, autre), avec des boutons de dimensions types (portes 73, 83, 93 × 204, fenêtres, porte-fenêtre). Les dimensions types restent signalées « à vérifier » tant qu'elles ne sont pas mesurées. Largeur, hauteur et mur suffisent pour déduire une ouverture. La position et l'appui sont facultatifs ; ils servent au contrôle des chevauchements et du rampant, et à l'affichage sur le plan.
- Résultats séparés : surface brute, ouvertures déduites, surface nette. Ils sont détaillés par mur et par catégorie d'ouverture, avec un statut Complet / Provisoire / Invalide. Une donnée manquante n'est jamais remplacée par zéro.
- Plan 2D coté généré mur par mur, facultatif. Il n'intervient pas dans les surfaces.
- Consommation par groupe homogène (règles V10). Avec un produit du catalogue : produit, support et surface suffisent. La surface est reprise automatiquement de la pièce active ou du logement, ou saisie librement. Les données techniques sont repliées, avec un résumé d'une ligne ; le bloc s'ouvre en saisie manuelle ou en cas d'erreur. La consommation théorique, les quantités achetées et le reliquat sont affichés séparément. La combinaison de formats est la moins chère quand tous les formats ont un prix ; l'option au reliquat minimal est alors affichée pour comparaison. Sinon, c'est la combinaison au reliquat minimal qui est retenue. Aucun coefficient de perte n'est ajouté. Un résultat sans donnée technique confirmée, sourcée **et datée** est affiché comme « donnée de test ».
- Le coût matière reste indicatif et n'est jamais présenté comme un prix ferme. Il n'y a ni devis, ni main-d'œuvre, ni TVA, ni marge.

## Stockage

Les données sont enregistrées automatiquement dans le `localStorage` du navigateur (clé `metria-lab-v18`) et restaurées après actualisation. Les sauvegardes V15 à V17 (`metria-lab-v04`, `metria-lab-v03`, `metria-v14-treatment`) sont reprises automatiquement. Les données du PC et celles de l'iPhone sont **indépendantes**. Il n'y a ni synchronisation, ni compte, ni serveur. Le bouton « Effacer toutes les données de test » vide le stockage local de l'appareil. N'y saisir aucune donnée réelle de client.

## Bibliothèque produits

23 références (primaires, enduits, peintures). Leurs données techniques ont été recontrôlées le 2 décembre 2026 sur les fiches techniques ou les pages des fabricants (champ `checkedAt`). La source de chaque référence est la fiche technique quand elle existe. Quand une fiche donne une plage, la borne prudente est retenue : le plus petit rendement, ou la plus forte consommation. Le détail de chaque valeur est indiqué dans `technicalNote`.

Restent non fiables, et donc signalées comme données de test :
- **EVALUX Mat et Velours 12 L** : aucun rendement publié.
- **Primaire d'accrochage Mapei** : la fiche technique est introuvable et la page du vendeur se contredit (kg ou litres).

Le **Polyfilla F210** n'a pas de rendement publié : il ne peut donc pas être calculé.

Les tarifs sont des relevés datés, non maintenus et variables selon le vendeur ; seuls les montants sourcés sont préremplis. Toutes les références n'ont pas un prix pour chacun de leurs formats ; sans prix pour tous les formats, le coût n'est pas comparé.

Voir `SCENARIOS_DE_TEST.md` pour l’inventaire et les scénarios d’acceptation, et `docs/` pour le cahier des charges V31.

Adresse de test (GitHub Pages) : https://willymrs.github.io/metria-laboratoire-web/
