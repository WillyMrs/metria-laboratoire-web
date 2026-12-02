# Laboratoire Web V18 — inventaire et scénarios de test

Référence : cahier des charges du laboratoire Web V28 (§10 critères d'acceptation, §11 inventaire).

## Inventaire des fonctions

| CdC | Fonction | État V18 |
|---|---|---|
| 4.1 | Créer, renommer, réinitialiser, supprimer une pièce | Présent |
| 4.1 | Pièce rectangulaire sans outil graphique | Présent (saisie rapide longueur × largeur) |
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

1. **Pièce rectangulaire** : saisir 4,20 × 3,60, puis « Créer les 4 murs ». Attendu : 39,00 m² bruts, statut Complet.
2. **Recalcul** : passer le mur 1 à 5 m. Attendu : la surface brute passe à 41,00 m² immédiatement.
3. **Donnée manquante** : vider une hauteur. Attendu : surface nette « Incomplet », totaux marqués « (partiel) », mur listé « données manquantes », aucune valeur à 0.
4. **Ouverture incomplète** : largeur sans hauteur. Attendu : aucune déduction, message dédié, statut Provisoire.
5. **Ouverture invalide** : largeur plus grande que le mur. Attendu : ouverture non déduite, statut Invalide.
6. **Chevauchement** : deux ouvertures positionnées qui se recouvrent sur le même mur. Attendu : surface commune déduite une seule fois, avec un avertissement.
7. **Rampant** : hauteur de fin 3,50 sur un mur de 2,50. Attendu : forme « Trapézoïdal », surface = longueur × moyenne des hauteurs.
8. **Consommation manuelle** : 40 m², 10 m²/L, 2 couches, formats 1 L ; 2,5 L ; 10 L. Attendu : 8,00 L théoriques, 8,00 L achetés, reliquat 0, et la mention « DONNÉE DE TEST ».
9. **Consommation fiable** : choisir un produit et un support, saisir la date de vérification, cocher la vérification. Attendu : mention « confirmées, sourcées et datées ».
10. **Unités** : formats en kg pour un produit en L. Attendu : « Non calculable ».
11. **Coût** : tarifs partiels. Attendu : pas de total. Tarifs complets, sourcés et vérifiés : coût indicatif HT/TTC, « non ferme ».
15. **Choix des formats** : Alpha Classic Primer, un support, 100 m². Attendu : 1 × 15 L pour 188,55 € TTC (coût minimal), puis l'option au reliquat minimal affichée : 3 × 1 L + 2 × 5 L, reliquat 0,50 L, 53,49 € de plus. Sans prix complets, la combinaison au reliquat minimal est retenue.
12. **Stockage** : saisir, actualiser. Attendu : données restaurées. Ouvrir sur un autre appareil : données absentes, car il n'y a pas de synchronisation.
13. **Remise à zéro** : « Effacer toutes les données de test », confirmer, actualiser. Attendu : pièce vide, aucune donnée restaurée.
14. **Mobile** : sur iPhone, pas de défilement horizontal, pas de zoom à la saisie, et la virgule décimale est acceptée.
