# MÉTRIA — laboratoire Web de test (V18)

Prototype autonome du laboratoire Web MÉTRIA, aligné sur le cahier des charges du laboratoire Web V28. Il sert à tester les règles de métrage et de consommation de MÉTRIA iOS. Ce n'est ni une application commerciale ni un outil professionnel. Ce dépôt ne contient pas les sources natives iOS.

- Plusieurs pièces. Saisie numérique des murs : longueur, hauteur de début et de fin, rotation. Une pièce rectangulaire peut être créée en saisissant seulement sa longueur et sa largeur.
- Murs rectangulaires ou trapézoïdaux à rampant linéaire. Les autres formes ne sont pas prises en charge.
- Ouvertures (porte, fenêtre, baie, autre). Largeur, hauteur et mur suffisent pour les déduire. La position et l'appui sont facultatifs ; ils servent au contrôle des chevauchements et du rampant, et à l'affichage sur le plan.
- Résultats séparés : surface brute, ouvertures déduites, surface nette. Ils sont détaillés par mur et par catégorie d'ouverture, avec un statut Complet / Provisoire / Invalide. Une donnée manquante n'est jamais remplacée par zéro.
- Plan 2D coté généré mur par mur, facultatif. Il n'intervient pas dans les surfaces.
- Consommation par groupe homogène (règles V10). La consommation théorique, les quantités achetées et le reliquat sont affichés séparément. La combinaison de formats minimise d'abord le reliquat. Le coût n'est comparé que si tous les formats ont un prix. Aucun coefficient de perte n'est ajouté. Un résultat sans donnée technique confirmée, sourcée **et datée** est affiché comme « donnée de test ».
- Le coût matière reste indicatif et n'est jamais présenté comme un prix ferme. Il n'y a ni devis, ni main-d'œuvre, ni TVA, ni marge.

## Stockage

Les données sont enregistrées automatiquement dans le `localStorage` du navigateur (clé `metria-lab-v18`) et restaurées après actualisation. Les sauvegardes V15 à V17 (`metria-lab-v04`, `metria-lab-v03`, `metria-v14-treatment`) sont reprises automatiquement. Les données du PC et celles de l'iPhone sont **indépendantes**. Il n'y a ni synchronisation, ni compte, ni serveur. Le bouton « Effacer toutes les données de test » vide le stockage local de l'appareil. N'y saisir aucune donnée réelle de client.

## Bibliothèque produits

Les tarifs par conditionnement restent partiels : seuls les montants sourcés sont préremplis. Les épaisseurs préremplies pour les enduits sont des bornes hautes de fiche technique, à ajuster. Le rendement des EVALUX 12 L n'est pas renseigné. Les fiches du catalogue n'ont pas encore de date de vérification technique (champ `checkedAt`). Tant qu'il n'est pas renseigné, leurs résultats sont signalés comme données de test.

Voir `SCENARIOS_DE_TEST.md` pour l’inventaire et les scénarios d’acceptation, et `docs/` pour le cahier des charges V29.

Adresse de test (GitHub Pages) : https://willymrs.github.io/metria-laboratoire-web/
