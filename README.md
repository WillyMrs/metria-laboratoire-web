# MÉTRIA Web (V56)

Outil Web de métrage et de quantitatif : relevé des pièces, surfaces nettes des murs, du sol et du plafond, consommations de produits et liste d'achat. Les résultats sont indicatifs : ils ne remplacent ni un relevé sur place ni un devis. Le cahier des charges de référence est le **V69** (§12 : ce qui reste à faire) (`docs/`). L'application iOS native est abandonnée (10 décembre 2026) ; MÉTRIA sera publiée sur Android en emballant cette application Web (Trusted Web Activity) : voir `docs/publication-android.md`.

**Adresse :** https://willymrs.github.io/metria-laboratoire-web/ — sur iPhone, ouvre-la dans Safari puis Partager → « Sur l'écran d'accueil » pour l'utiliser hors ligne et éviter l'effacement automatique des données.

## Fonctions
- **Relevés** : plusieurs relevés par appareil (un logement ou un chantier chacun), à créer, ouvrir, dupliquer ou supprimer ; le nom du relevé sert de titre au PDF.
- **Pièces et murs** : hauteur sous plafond par pièce, une longueur par mur. Saisie rapide d'une pièce rectangulaire, duplication d'une pièce. À la demande : hauteur propre d'un mur, mur rampant, contour non rectangulaire (angles) avec un plan 2D coté.
- **Ouvertures** : porte, fenêtre, baie, autre ; boutons de dimensions types, signalées « à vérifier » ; contrôle des dépassements et des chevauchements.
- **Surfaces** : murs (brute, déductions, nette, par mur et par catégorie), sol et plafond plat, avec déduction facultative des ouvertures de plafond (trémie, puits de lumière). Statut Complet / Provisoire / Invalide ; une donnée manquante n'est jamais remplacée par zéro ; les valeurs peu plausibles (saisie en cm, hauteur aberrante) sont signalées.
- **Linéaires et annexes** : périmètre et plinthes (périmètre moins les ouvertures au sol), embrasures (profondeur × (2 × hauteur + largeur), sans l'appui), portes à peindre (1 ou 2 faces) et huisseries (mètres linéaires). Embrasures et portes peuvent faire l'objet d'un calcul de consommation.
- **Consommations** : plusieurs calculs, chacun portant sur une pièce ou tout le logement, et sur les murs, le plafond, les murs et le plafond, le sol, les embrasures ou les portes à peindre (ou une surface libre). Bibliothèque de produits sourcés et datés ; un résultat sans donnée confirmée, sourcée et datée est signalé « donnée de test ».
- **Liste d'achat** : besoins additionnés par produit, choix des formats (coût minimal si tous les prix sont connus, sinon reliquat minimal) et total matière indicatif.
- **Export PDF** : fichier PDF vectoriel généré sur l'appareil (texte sélectionnable, plans nets, environ 5 Ko par page), avec la synthèse du logement, le plan et le détail de chaque pièce, les calculs, la liste d'achat et les sources. Il est téléchargé sur PC et partagé ou enregistré dans Fichiers sur iPhone, y compris dans l'app installée et hors ligne. Bibliothèque : jsPDF (licence MIT, copiée dans `vendor/`).
- **Annulation** : toute suppression (pièce, mur, ouverture, calcul, relevé) peut être annulée pendant quelques secondes.
- **Données** : enregistrement automatique sur l'appareil, export / import d'une sauvegarde par relevé (fichier JSON ; un import crée un nouveau relevé), rappel d'export après 14 jours, fonctionnement hors ligne. Aucun compte, aucun serveur, aucune synchronisation.

## Fichiers
| Fichier | Rôle |
|---|---|
| `index.html` | Interface (HTML, CSS de base) |
| `css/design.css` | Design « Laboratoire V16 » : fond blanc, filets fins, onglets soulignés, feuille de résultats grise |
| `fonts/` | Police Archivo (variable, sous-ensemble latin, licence SIL OFL 1.1), hébergée pour fonctionner hors ligne |
| `js/` | Script de l’application en cinq fichiers (pièces, consommation, rapport PDF, relevés, démarrage), chargés dans l’ordre par `index.html` |
| `metria-core.js` | Moteur de calcul, sans affichage, testé |
| `catalogue.js` | Bibliothèque produits et tarifs relevés |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installation et fonctionnement hors ligne |
| `vendor/` | Bibliothèque de génération du PDF (jsPDF 2.5.1, licence MIT) |
| `tests/` | Tests du moteur de calcul (`npm test`) et 53 scénarios dans le navigateur (`tests/e2e/`, `npm run e2e`), lancés par GitHub Actions sous Chromium et WebKit |
| `SCENARIOS_DE_TEST.md` | Essais manuels sur PC et iPhone |
| `docs/` | Cahiers des charges (PDF et HTML) |

## Bibliothèque produits
28 références (primaires, enduits, peintures, colles à toile de verre), contrôlées les 2 et 4 décembre 2026 sur les fiches fabricants. Quand une fiche donne une plage, la borne prudente est retenue ; le détail figure dans `technicalNote`. Restent non fiables : EVALUX Mat et Velours 12 L (rendement non publié) et le primaire Mapei (fiche technique introuvable). Les tarifs sont des relevés datés, non maintenus en continu ; un prix relevé il y a plus de 6 mois est signalé « à vérifier » ; plusieurs formats n'ont pas encore de prix.

## Reprendre le travail avec Claude
Le fichier `CLAUDE.md` (lu automatiquement par Claude Code) et le §15 du cahier des charges V68 rassemblent tout ce qu’il faut pour reprendre le projet dans une nouvelle session : architecture, règles métier, procédure de livraison, préférences et pièges connus.
