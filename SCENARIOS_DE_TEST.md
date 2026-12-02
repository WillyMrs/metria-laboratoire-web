# Laboratoire Web V19 — inventaire et scénarios de test

Référence : cahier des charges du laboratoire Web V31 (§10 critères d'acceptation, §11 inventaire).

## Inventaire des fonctions

| CdC | Fonction | État V19 |
|---|---|---|
| 4.1 | Créer, renommer, réinitialiser, supprimer une pièce | Présent |
| 4.1 | Pièce rectangulaire sans outil graphique | Présent (saisie rapide longueur × largeur, murs réduits à leur longueur) |
| 4.2 | Murs rectangulaires et trapézoïdaux / rampants linéaires | Présent ; autres formes absentes |
| 4.2 | Résultats par mur | Présent |
| 4.3 | Dessin 2D facultatif | Partiel : plan automatique mur par mur ; pas de dessin point par point ni de correction graphique |
| 4.4 | Ouvertures, position facultative, chevauchement, dépassement | Présent |
| 4.4 | Embrasures, linteaux, appuis, retours | Absent (non déduits, volontairement) |
| 4.5 | Brut / déductions / net séparés, par mur et par catégorie, statut provisoire | Présent |
| 4.5 | Plafonds, poutres, surfaces annexes | Absent |
| 5 | Consommation V10, formats, reliquat, données de test | Présent |
| 6 | Aperçu du coût matière indicatif | Présent |
| 7 | localStorage, restauration, remise à zéro | Présent |
| 11 | Essais sur PC Windows et iPhone réel (Safari) | **À faire** : seule une émulation Chromium a été testée |
| 11 | Déploiement / adresse de test | **Non confirmé** |

## Scénarios d'acceptation (§10)

1. **Pièce rectangulaire** : hauteur sous plafond 2,50, saisir 4,20 × 3,60, puis « Créer les 4 murs ». Attendu : 39,00 m² bruts, statut Complet. Chaque mur n'affiche que sa longueur.
2. **Recalcul** : passer le mur 1 à 5 m. Attendu : la surface brute passe à 41,00 m² immédiatement.
3. **Hauteur héritée** : passer la hauteur sous plafond à 2,70. Attendu : tous les murs sans hauteur propre sont recalculés.
4. **Donnée manquante** : vider la hauteur sous plafond. Attendu : surface nette « Incomplet », totaux « (partiel) », murs listés « données manquantes », aucune valeur à 0.
5. **Rampant** : mur 3, « Hauteur ▾ », cocher « Rampant », hauteur de fin 3,50. Attendu : forme « Trapézoïdal », surface = longueur × moyenne des hauteurs. Sans hauteur de fin : « Incomplet ».
6. **Dimensions types** : choisir le mur 1, puis « + Porte 83 × 204 ». Attendu : 1,69 m² déduits, badge « Dimensions types — à vérifier », statut « Complet, à contrôler ». Modifier la largeur : le badge disparaît.
7. **Ouverture incomplète** : « + Autre ouverture », largeur sans hauteur. Attendu : aucune déduction, message dédié, statut Provisoire.
8. **Ouverture invalide** : largeur plus grande que le mur. Attendu : ouverture non déduite, statut Invalide.
9. **Chevauchement** : deux ouvertures sur le même mur, positions saisies dans « Détails » et qui se recouvrent. Attendu : surface commune déduite une seule fois, avec un avertissement.
10. **Contour non rectangulaire** : cocher la case. Attendu : les angles apparaissent ; le plan et l'écart de fermeture en tiennent compte, les surfaces ne changent pas.
11. **Consommation catalogue** : produit Alpha Classic Mat, un support, surface « Pièce active ». Attendu : 3 champs à remplir, données techniques repliées avec un résumé « ✓ sourcé le … », surface reprise automatiquement et recalculée quand les murs changent.
12. **Surface du logement** : surface « Tout le logement » avec une seconde pièce incomplète. Attendu : « Calcul incomplet » qui nomme la pièce en cause.
13. **Consommation manuelle** : produit « Saisie manuelle » (le bloc Données techniques s'ouvre), surface « Saisie libre » 40 m², 10 m²/L, 2 couches, formats 1 L ; 2,5 L ; 10 L. Attendu : 8,00 L théoriques, 8,00 L achetés, reliquat 0, mention « DONNÉE DE TEST ».
14. **Erreur technique** : base « Non renseignée » avec un produit. Attendu : « Calcul incomplet » et le bloc Données techniques s'ouvre de lui-même.
15. **Unités** : formats en kg pour un produit en L. Attendu : « Non calculable ».
16. **Choix des formats** : Alpha Classic Primer, un support, surface libre 100 m². Attendu : 1 × 15 L pour 188,55 € TTC (coût minimal), puis l'option au reliquat minimal : 3 × 1 L + 2 × 5 L, reliquat 0,50 L, 53,49 € de plus. Sans prix complets, la combinaison au reliquat minimal est retenue.
17. **Stockage** : saisir, actualiser. Attendu : données restaurées, y compris les sauvegardes V18, dont les hauteurs sont converties. Sur un autre appareil : données absentes, car il n'y a pas de synchronisation.
18. **Remise à zéro** : « Effacer toutes les données de test », confirmer, actualiser. Attendu : une pièce vide, aucun essai restauré.
19. **Mobile** : sur iPhone, pas de défilement horizontal, pas de zoom à la saisie, virgule décimale acceptée.
