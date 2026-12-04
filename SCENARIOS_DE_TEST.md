# MÉTRIA Web V25 — scénarios de test

Référence : cahier des charges de MÉTRIA Web V37 (§10 critères d'acceptation, §11 inventaire).

Ces 39 scénarios sont joués automatiquement dans deux navigateurs, Chromium et WebKit (le moteur de Safari), sur PC et en émulation iPhone, par `tests/e2e/scenarios.js`, à chaque modification, via GitHub Actions, en plus des tests du moteur de calcul (`node --test`). En local : servir le dépôt (`python3 -m http.server 8000`), puis `npm run e2e`.

Restent à vérifier à la main, sur un iPhone réel : l'ajout à l'écran d'accueil (25) et le mode avion (26). Ces deux scénarios ont été validés sur iPhone le 2 décembre 2026. L'inventaire des fonctions figure au §11 du cahier des charges V37.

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
11. **Consommation catalogue** : produit Alpha Classic Mat, un support, surface « Pièce : … », partie « Murs ». Attendu : champs à remplir (produit, surface, partie, support, couches, perte facultative), données techniques repliées avec un résumé « ✓ sourcé le … », surface reprise automatiquement et recalculée quand les murs changent.
12. **Surface du logement** : surface « Tout le logement » avec une seconde pièce incomplète. Attendu : « Calcul incomplet » qui nomme la pièce en cause.
13. **Consommation manuelle** : « + Nouveau calcul », produit « Saisie manuelle » (le bloc Données techniques s'ouvre), surface « Saisie libre » 40 m², 10 m²/L, 2 couches, formats 1 L ; 2,5 L ; 10 L. Attendu : 8,00 L théoriques, 8,00 L achetés, reliquat 0, mention « DONNÉE DE TEST ».
14. **Erreur technique** : base « Non renseignée » avec un produit. Attendu : « Calcul incomplet » et le bloc Données techniques s'ouvre de lui-même.
15. **Unités** : formats en kg pour un produit en L. Attendu : « Non calculable ».
16. **Choix des formats** : Alpha Classic Primer, un support, surface « Saisie libre » 100 m². Attendu : 1 × 15 L pour 188,55 € TTC (coût minimal), puis l'option au reliquat minimal : 3 × 1 L + 2 × 5 L, reliquat 0,50 L, 53,49 € de plus. Sans prix complets, la combinaison au reliquat minimal est retenue.
17. **Stockage** : saisir, actualiser. Attendu : relevé restauré ; les sauvegardes des versions V15 à V21 sont reprises dans un relevé. Sur un autre appareil : données absentes, car il n'y a pas de synchronisation.
18. **Remise à zéro** : « Tout effacer », confirmer, actualiser. Attendu : un seul relevé, une pièce vide, un seul calcul vide.
19. **Mobile** : sur iPhone, pas de défilement horizontal, pas de zoom à la saisie, virgule décimale acceptée.
20. **Sol et plafond** : pièce 4,20 × 3,60. Attendu : sol et plafond 15,12 m². Mur rampant : plafond « Non calculable » avec la raison. Contour non fermé (murs 4 / 3 / 4 / 2) : sol « Non calculable », écart affiché.
21. **Calculs multiples** : calcul 1, Alpha Classic Mat sur les murs ; calcul 2, Alpha Classic Mat sur le plafond ; calcul 3, Alpha Classic Primer sur murs + plafond. Attendu : la liste d'achat regroupe la peinture en une ligne « (2 calculs) » avec un besoin additionné ; total TTC « (partiel) » tant qu'un produit n'a pas tous ses prix.
22. **Changement de calcul** : revenir au calcul 1 avec la liste « Calcul ». Attendu : produit, support et surface du calcul 1 retrouvés.
23. **Export / import** : « Exporter une sauvegarde », « Tout effacer », puis « Importer une sauvegarde » avec le fichier. Attendu : le fichier devient un nouveau relevé, pièces et calculs retrouvés. Un fichier qui n'est pas une sauvegarde MÉTRIA est refusé et les données en cours sont conservées.
24. **Transfert PC → iPhone** : exporter sur le PC, envoyer le fichier sur l'iPhone (e-mail, iCloud), l'importer. Attendu : relevé identique.
25. **Installation iPhone** : Safari → Partager → « Sur l'écran d'accueil ». Ouvrir depuis l'icône. Attendu : icône MÉTRIA, plein écran, données présentes.
26. **Hors ligne** : après une première ouverture, mode avion, rouvrir l'application. Attendu : l'outil se charge et calcule.
27. **Export PDF** : nom du relevé « Essai », puis « Exporter en PDF ». Attendu : un fichier PDF vectoriel « METRIA - Essai - date.pdf » (texte sélectionnable, quelques Ko par page) contenant la synthèse du logement, chaque pièce avec son plan, ses murs, ses ouvertures, le sol et le plafond, les calculs, la liste d'achat et les sources. Sur PC, le fichier est téléchargé. Sur iPhone, y compris dans l'app installée, le menu de partage s'ouvre (« Enregistrer dans Fichiers », Mail…) ; s'il ne s'ouvre pas tout seul, le bouton « Partager / enregistrer le PDF » apparaît.
28. **Valeurs inhabituelles** : pièce 420 × 360 (saisie en cm par erreur). Attendu : alerte « longueur de 420 m inhabituelle (saisie en cm ?) », statut « Complet, à contrôler » ; aucune alerte pour 4,20 × 3,60.
29. **Dupliquer une pièce** : pièce « Chambre » avec une porte, « Dupliquer ». Attendu : « Chambre (copie) » avec les mêmes murs, ouvertures et surfaces.
30. **Plusieurs relevés** : nommer le relevé « Chantier A », « + Nouveau relevé » nommé « Chantier B » (3 × 3), revenir à A puis à B. Attendu : chaque relevé retrouve ses propres données ; « Dupliquer » crée « Chantier B (copie) » ; « Supprimer » l'enlève ; après actualisation, le dernier relevé ouvert est restauré.
31. **Rappel de sauvegarde** : relevé jamais exporté. Attendu : message « Ce relevé n’a encore jamais été exporté… » mis en évidence ; après « Exporter une sauvegarde », « Dernière sauvegarde exportée… aujourd’hui ». Le rappel revient après 14 jours.
32. **Linéaires et embrasures** : pièce 4,20 × 3,60, « + Porte 83 × 204 » sur le mur 1, « + Fenêtre 120 × 135 » sur le mur 2, profondeur d’embrasure 0,20 m pour la fenêtre (Détails). Attendu : périmètre 15,60 m, plinthes 14,77 m (périmètre moins la porte), embrasures 0,78 m² (0,20 × (2 × 1,35 + 1,20), sans l’appui).
33. **Portes à peindre** : Détails de la porte, « Oui, 2 faces ». Attendu : vantaux 3,39 m² (0,83 × 2,04 × 2), huisseries 4,91 m (2 × 2,04 + 0,83). Un calcul avec la partie « Portes à peindre » reprend 3,39 m².
34. **Annuler une suppression** : supprimer une pièce, un mur, une ouverture, un calcul ou un relevé. Attendu : un bandeau « … supprimé(e). Annuler » s’affiche pendant 10 secondes (15 pour un relevé) ; « Annuler » rétablit l’élément tel qu’il était.
35. **Ouvertures de plafond** : pièce 3 × 3, ouvertures de plafond 1,5 m². Attendu : sol 9,00 m², plafond 7,50 m², message « 1,50 m² d’ouvertures de plafond déduits » ; 20 m² : plafond « Non calculable » ; « abc » : plafond « Non calculable », saisie signalée illisible.
36. **Import d’un relevé scanné** : importer `docs/exemple-releve-scan.json` (format `metria-scan`, voir `docs/format-echange-scan.md`). Attendu : nouveau relevé « Exemple de relevé scanné » à 2 pièces (Salon, Chambre), Salon net 41,93 m² (45 − porte 1,69 − fenêtre 1,38), sol 20,00 m² ; avertissement « hauteur sous plafond absente » pour la Chambre ; un fichier scanné invalide (2 coins) est refusé et les relevés existants sont conservés.
37. **Coefficient de perte** : pièce 4 × 3, produit Alpha Classic Mat, un support. Attendu : sans saisie « Aucun coefficient de perte ajouté » ; perte 10 % : consommation × 1,10, formule terminée par « + 10 % de perte » et ligne « Perte de 10,00 % ajoutée à ta demande » ; « abc » : « Non calculable : le pourcentage de perte est illisible » ; champ vidé : retour à la valeur sans perte.
38. **Plafond en pente** : pièce 5 × 4, section « Plafond en pente, surface saisie », un pan (largeur 5, projection 2, hauteurs 1 et 3). Attendu : plafond 24,14 m² (20 − 5 × 2 + 5 × √8), conservé après rechargement, section restée ouverte ; surface saisie « 18 » : 18,00 m² ; « abc » : « Non calculable » ; pan retiré : 20,00 m².
39. **Annulation multi-niveaux** : trois pièces, supprimer deux pièces de suite, recharger la page. Attendu : le bouton « Annuler : … (2 annulations possibles) » du panneau de sauvegarde est toujours là ; chaque clic rétablit la dernière suppression (Chambre puis Cuisine) ; après la dernière annulation, le bouton disparaît. Jusqu’à 8 actions sont conservées ; « Effacer » les supprime.
