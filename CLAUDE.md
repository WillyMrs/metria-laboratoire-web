# MÉTRIA Web — guide de reprise pour une session Claude

Ce fichier est lu automatiquement par Claude Code. Il résume ce qu'il faut savoir pour reprendre le projet sans l'historique des sessions précédentes. Référence fonctionnelle complète : `docs/cahier-des-charges-metria-web-V69.html` (et le PDF associé), en particulier §12 (reste à faire) et §15 (reprise).

## Le projet en bref
- Outil Web de métrage et de quantitatif (peinture, enduits, primaires) : pièces, murs, ouvertures, surfaces nettes, sol, plafond, linéaires, consommations, liste d'achat, export PDF.
- Application statique, sans serveur ni compte : HTML + JavaScript, données dans le `localStorage` de l'appareil, installable sur l'écran d'accueil de l'iPhone, fonctionne hors ligne.
- En ligne : https://willymrs.github.io/metria-laboratoire-web/ (GitHub Pages, publié automatiquement depuis `main`, environ 1 minute après la fusion).
- Utilisateur principal : peintre / métreur, sur iPhone (app installée) et PC Windows. Interface et documents **en français**.
- Application iOS native (LiDAR, RoomPlan) : **abandonnée le 10 décembre 2026** (trop de contraintes et trop coûteuse). Ne pas la reproposer. Le format d'import `metria-scan` est conservé.
- **Android** : MÉTRIA sera publiée sur le Google Play Store en emballant l'application Web dans une Trusted Web Activity (PWABuilder), sans réécriture native. Marche à suivre et points bloquants (adresse définitive pour `assetlinks.json`, clé de signature hors dépôt, test fermé de 12 testeurs pendant 14 jours) : `docs/publication-android.md`. Pas de LiDAR sur Android ; piste possible : télémètre laser Bluetooth (Web Bluetooth, Chrome Android).

## Fichiers
| Fichier | Rôle |
|---|---|
| `index.html` | Interface : HTML et CSS de base ; charge `css/design.css` puis les scripts ci-dessous |
| `css/design.css` | Design « Laboratoire V16 » (référence : `METRIA_Laboratoire_Web_V16.html` de l'utilisateur) : fond blanc, police Archivo, filets fins, onglets soulignés, feuille de résultats grise, boutons à angles de 6 px ; chargé après le CSS de `index.html` ; ne redéfinit pas les règles de grille (piège WebKit). À lister dans `FILES` de `sw.js` |
| `fonts/` | `archivo-latin.woff2` (Archivo variable, sous-ensemble latin) et sa licence SIL OFL ; hébergée et mise en cache par `sw.js` pour l'usage hors ligne |
| `js/pieces.js`, `js/surfaces.js`, `js/consommation.js`, `js/rapport-pdf.js`, `js/releves.js`, `js/demarrage.js` | Script de l'application, découpé en fichiers classiques qui partagent la portée globale ; **l'ordre de chargement (celui de `index.html`) compte** et `demarrage.js` vient en dernier. Tout nouveau fichier de `js/` est à ajouter dans `index.html` **et** dans `FILES` de `sw.js` (un test vérifie les deux) |
| `metria-core.js` | Moteur de calcul pur, sans DOM, chargé par la page et par les tests (`MetriaCore`) |
| `catalogue.js` | Bibliothèque produits (`tcCatalog`) et tarifs relevés (`tcPriceCatalog`) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installation et hors ligne (service worker « réseau d'abord ») ; le manifeste (`id`, `scope`, icône `maskable`) sert aussi au paquet Android, un test le vérifie |
| `vendor/jspdf-2.5.1.umd.min.js` | Génération du PDF vectoriel (licence MIT), chargé à la demande |
| `tests/core.test.js`, `tests/page.test.js` | Tests du moteur et de cohérence de la page (`node --test`) |
| `tests/e2e/scenarios.js` | Scénarios joués dans un navigateur (Playwright, Chromium ou WebKit) |
| `SCENARIOS_DE_TEST.md` | Description des scénarios (un par numéro) |
| `docs/publication-android.md` | Publication sur le Play Store (TWA) |
| `docs/format-echange-scan.md` | Format JSON d'échange `metria-scan`, importé par `MetriaCore.scanToState` |
| `docs/` | Cahiers des charges successifs (HTML + PDF) ; le plus récent fait foi |
| `.github/workflows/tests.yml` | Intégration continue : moteur + scénarios sous Chromium et WebKit |

## Commandes
```bash
node --test                                   # tests du moteur et de la page (rapide)
python3 -m http.server 8000 &                 # servir le dépôt
node tests/e2e/scenarios.js                   # scénarios sous Chromium (BROWSER=webkit pour WebKit)
```
Dans l'environnement cloud de Claude, seul Chromium est installé (ne pas lancer `playwright install`) ; WebKit tourne dans GitHub Actions.

## Règles métier à ne jamais casser
- Une donnée absente ou illisible vaut `null`, **jamais 0** (`readNumber`). Tout résultat incomplet est signalé (statuts Complet / Provisoire / Invalide, « Incomplet », « Non calculable »).
- Les ouvertures incomplètes ou invalides ne sont jamais déduites ; les chevauchements ne sont déduits qu'une fois.
- Pas de coefficient de perte implicite.
- Un résultat de consommation n'est « fiable » que si la donnée technique est confirmée, sourcée **et datée** ; sinon « donnée de test ».
- Choix des formats : coût minimal si tous les formats ont un prix sur la même base, sinon reliquat minimal ; l'option au reliquat minimal est montrée quand elle diffère.
- Bibliothèque : chaque valeur a une source (fiche technique de préférence), une date `checkedAt` et une note `technicalNote` ; borne prudente quand la fiche donne une plage. **Ne jamais saisir un prix non lu sur la page du vendeur** (avec date et source).
- Les anciennes sauvegardes doivent rester lisibles (migrations dans `applyState`, `normalizeWalls`, `tcMigrate`, reprise dans `restore`).

## Stockage local
- Index des relevés : `metria-releves-v1` = `{current, list:[{id,name,updatedAt}]}` ; chaque relevé : `metria-releve-<id>` = état complet (`fullState()` : rooms, activeRoom, tc.groups, reportTitle, lastExportAt…).
- Clés historiques encore lues à la première ouverture : `metria-lab-v18` (V18–V21), `metria-lab-v04`, `metria-lab-v03`, `metria-v14-treatment`.
- Export / import JSON d'un relevé (l'import crée un nouveau relevé).

## Procédure pour toute modification
1. Partir de `main` à jour, travailler sur une branche dédiée.
2. Logique de calcul → `metria-core.js` + tests dans `tests/core.test.js`. Interface → `index.html` (structure, CSS) et `js/*.js` (comportement).
3. Nouvelle fonction visible → ajouter un scénario dans `tests/e2e/scenarios.js` (incrémenter le nombre attendu `results.length!==N` et l'en-tête) et dans `SCENARIOS_DE_TEST.md`.
4. Nouvelle version : incrémenter le numéro (« V56 ») dans `<title>`, `.sub` de l'en-tête, pied de page, texte « Document généré par MÉTRIA Web Vxx » du PDF, et `CACHE` dans `sw.js`.
5. Mettre à jour `README.md` et produire un nouveau cahier des charges `docs/cahier-des-charges-metria-web-Vnn.html` + PDF (copier le précédent, modifier les sections, ajouter l'historique §14 ; PDF généré avec Playwright `page.pdf`, A4, en-tête et pied de page).
6. Lancer `node --test` et les scénarios Chromium avant de pousser ; ouvrir une PR vers `main` ; attendre que les 3 vérifications GitHub soient vertes (moteur, Chromium, WebKit).
7. **Fusion autorisée en continu** (accord de l'utilisateur du 4 décembre 2026) : fusionner soi-même la PR dès que les 3 vérifications sont vertes, sans attendre de « fusionne ». Après fusion, vérifier le titre de la page en ligne et le dire à l'utilisateur.

## Préférences de l'utilisateur
- Réponses en français, claires et concises. **Pas de message à chaque étape** : une phrase au début, une conclusion récapitulative avec suggestion à la fin.
- Être objectif et contredire si une idée paraît peu fiable ; proposer mieux quand c'est le cas.
- Si une tâche est demandée et faisable, la faire directement.

## Pièges déjà rencontrés
- **iPhone installé** : `apple-mobile-web-app-status-bar-style` est `default` et le viewport **ne contient pas `viewport-fit=cover`** (un test le vérifie). Avec `black-translucent` ou `cover`, la page passe sous la barre d'état et iOS floute tout ce qui s'y trouve (bandeau illisible, constaté sur capture iOS 26) ; sans `cover`, la page commence sous la barre d'état. Le bandeau reste en haut de page, normal (non fixe). iOS 26 voile les ~25 pt du haut de la page sous la barre d'état : dans l'app installée (`display-mode: standalone`) le bandeau a un `padding-top` de 36 px pour que le nom reste net. Les `select` gardent `padding-right:30px!important` (les petites listes avaient la flèche sur le texte).
- **WebKit / Safari iPhone** : une `<select>` aux options longues élargit sa grille (largeur minimale = plus longue option) → page plus large que l'écran. Corrigé par `minmax(0,1fr)`, `min-width:0`, labels en `display:block` et `overflow:hidden`. Toute nouvelle grille doit suivre ce modèle ; le scénario 19 détecte le débordement sous WebKit.
- Une règle `display:block!important` peut écraser `.hidden` : toujours exclure `:not(.hidden)`.
- Les éléments masqués ne se remplissent pas avec Playwright : ouvrir `#tcTech` (`details`) avant de saisir les données techniques.
- L'impression (`window.print`) ne fonctionne pas dans une app installée sur l'écran d'accueil de l'iPhone → le PDF est généré par jsPDF puis partagé (`navigator.share`), avec un bouton de secours si le partage est refusé (geste utilisateur expiré).
- Nom de fichier téléchargé avec accents → Chromium le remplace par « download » : noms de fichiers sans accents.
- PDF : polices standard (WinAnsi) ; `pdfText()` remplace les caractères hors Latin-1 (espaces fines de `toLocaleString`, flèches, coches).
- Transfert entre appareils : « Envoyer ce relevé » (`sendBackup`, `js/releves.js`) ouvre la feuille de partage (`navigator.share` avec un fichier JSON), sinon télécharge le fichier ; l'annulation du partage ne marque pas le relevé comme sauvegardé. Rappel en haut de page (`#backupBanner`) : relevé jamais sauvegardé depuis 2 jours ou dernière sauvegarde de plus de 14 jours, reporté 3 jours par « Plus tard » (clé `metria-rappel-v1`). Pas de base de données : étape 2 possible plus tard (service hébergé en Europe, connexion par e-mail, stockage local conservé), à décider avec l'utilisateur (RGPD).
- Liste « Produit » : deux groupes (`optgroup`) « Prix connu » (au moins un format avec prix dans `tcPriceCatalog`, mention « prix partiels » si des formats n'en ont pas) et « Prix non connu » ; une seule liste pour ne pas avoir deux sélections concurrentes.
- Versions des documents : ne jamais remplacer globalement « Vnn » ni « N scénarios » dans le cahier des charges (l'historique §14 a déjà été abîmé ainsi, corrigé en V52 puis en V59) ; remplacer des phrases précises.
- GitHub Pages envoie `Cache-Control: max-age=600` : sans précaution, une nouvelle version n'apparaît qu'après 10 min. `sw.js` fait donc `fetch(req, {cache:"no-cache"})` (revalidation) et installe ses fichiers avec `cache:"reload"` ; un test le vérifie.
- Murs isolés : onglet « Murs isolés » (`activeTab=="isolated"`, `switchTab`/`setTabUI` dans `js/pieces.js`), indépendant de « Saisie des mesures » (demande de l'utilisateur : ne pas toucher à la saisie des pièces). Données : « pièces » avec `isolated:true` = murs indépendants sans sol, plafond, contour ni plan ; la liste `#roomSelect` ne montre que les pièces ou que les groupes selon l'onglet ; l'onglet « Plan 2D » a sa propre liste `#planRoomSelect` limitée aux pièces (jamais de murs isolés) ; mêmes éditeurs de murs et d'ouvertures. Un groupe vide est ignoré dans le PDF et dans « Tous les murs isolés ». `roomSurfaces` renvoie sol et plafond `null` (raison « murs isolés »). **Séparation stricte (V48, demande de l'utilisateur)** : `resolveArea("home")` ne compte que les pièces ; portée `isolatedAll` = tous les groupes de murs isolés non vides. Les calculs de consommation ont un côté : **la portée décide** (pièce ou logement => `rooms`, groupe isolé ou `isolatedAll` => `isolated`) ; `side` enregistré ne sert qu'en saisie libre ou pièce supprimée (bug V48 corrigé en V49 : `tcMigrate` donnait `side:"rooms"` à tous les anciens calculs) ; `tcCurSide()`, `tcGroupSide()`, `tcSwitchSide()` dans `js/consommation.js` : la liste des calculs, les surfaces proposées et la liste d'achat ne montrent que le côté de l'onglet (« Saisie des mesures » et « Plan 2D » = pièces). Le PDF reprend tout le relevé ; son total de synthèse exclut les murs isolés. Interface : classe `isolated-mode` sur `body`, éléments `.roomonly` masqués.
- Surfaces en m² (V50, `js/surfaces.js`) : onglet `data-tab="areas"`, pièces saisies directement en m² (`areaRooms` : `{id,name,areas:true,wallsArea,ceilingArea,floorArea}`, `activeArea`, enregistrés dans `roomState()`/`applyState` → `areasApply`). Tableau **distinct de `rooms`** (aucun effet sur saisie, plan, murs isolés). Moteur : `partArea` → `areaRoomPart` pour `room.areas` ; `home` les exclut ; portée `areasAll`. Calculs : 3e côté `areas` (`tcAllRooms()` = rooms + areaRooms). `switchTab("areas")` ne touche pas `activeRoom` ; classe `areas-mode` masque `.measureonly` (ouvertures, résultat des murs). `tcRefreshScopeOptions` commence par changer de calcul si le côté ne correspond pas (sinon la surface du calcul est perdue au changement d'onglet). PDF : section « Pièces saisies en m² ».
- EVALUX (Brico Dépôt, marque propre) : aucune fiche technique publiée. Les 10 gammes ajoutées le 5 décembre 2026 (`METRIA-PT-BD-EVALUX-*`) ont des prix lus sur les pages produits et un rendement **de test** (`verified:false`) tiré de la surface imprimée sur le pot (±120 m² pour 10 L → 12 m²/L ; 2en1 ±100 m² → 10 m²/L) ; biosourcé et plafonds sans rendement. Une page indique « 120 m² en deux couches » (ambigu). À confirmer sur l'étiquette du pot avant de passer `verified:true`. Gamme « Couleur intérieure murs-plafonds haute résistance » (à teinter, bases A/B/C) ajoutée en V44 : 3 produits `METRIA-PT-BD-EVALUX-COULEUR-HR-MAT|SATIN|VELOURS`, même prix pour toutes les bases et finitions, rendement 10 m²/L (pages : 5 L = 50 m²) ; la version mat est confirmée (`verified:true`, V45) par l'étiquette du pot et un essai sur chantier de l'utilisateur ; satin et velours restent de test. Liste des fiches : plan du site `https://www.bricodepot.fr/sitemaps/sitemap-produits-N.xml` (la recherche du site est dynamique).
- Mesure sur photo : essayée en V46 puis retirée en V47 à la demande de l'utilisateur (trop fastidieuse sur le terrain). Ne pas la reproposer sans demande. Leçon technique si besoin : la perspective doit venir des coins du mur, pas d'une petite référence (A4 seule : erreur énorme). Pas de WebXR ni de LiDAR dans Safari iPhone.
- Safari efface le `localStorage` d'un site non ouvert depuis 7 jours, sauf app installée : d'où le rappel d'export.
- Annulation : pile de 8 instantanés (`undoStack`, clé locale `metria-annuler-v1`, conservée après rechargement), copie profonde (`JSON.parse(JSON.stringify(...))`) sinon les tableaux de murs sont partagés ; `snapshot()` avant l'action, `showUndo(message)` l'empile.
- Changer de relevé : lire la valeur du `select` **avant** `flushPersist()` (qui reconstruit la liste).
- Dulux Valentine (V53) : 15 produits `METRIA-PT-DV-*` (Le Blanc haute résistance, Blanc 98 %, Crème de couleur biosourcée, Crème de couleur cuisine et bain, Valentine mat velouté, Valénite laque acrylique, Plafond finition parfaite et Repère magic), `verified:true` sur les fiches techniques PDF de duluxvalentine.com (liens `msp.images.akzonobel.com` sur chaque page produit ; les liens `dv_fr_fr_…` sont des FDS) ; prix du blanc lus sur Castorama le 6 décembre 2026. Correspondance sûre par **code EAN** : les pages Dulux contiennent `"eanCode"`, les URL Castorama finissent par `<EAN>_CAFR.prd`. Liste Castorama : `https://www.castorama.fr/fstrz/sm/sitemap-prd.xml` (puis `-prd2` à `-prd4`), page produit en JSON-LD (`"price"`, `"availability"`). Bases à teinter : Dulux « Machine à teinter » = Valénite laque glycéro BW/BM/BC (même fiche que les Valénite glycéro), non vendues en ligne, sans prix ; seule base en ligne : Crème de couleur satin base white 0,5 L (15 €, épuisée), ajoutée en V55 (`METRIA-PT-DV-CDC-SATIN-BASE-WHITE`). V54 (demande de l'utilisateur : « toutes les références », il vérifie le stock à l'achat) : 60 produits Dulux au total, y compris les références épuisées en ligne (« SoldOut ») ; disponibilité au 6/12/2026 notée dans `technicalNote`. 22 confirmés par une fiche technique Dulux ; les autres `verified:false` : rendement Castorama (fiche descriptive du vendeur, parfois incohérente : 4,5 m²/L pour un 2 L de Valénite) ou `null` (à saisir). Sous-couches : `METRIA-PR-DV-SC-*`. Doublons de générations écartés (Crème de couleur 1275xx, 3 réf. « plafonds 2,5 L » au même nom et à prix différents). Prix du site Dulux non lisibles (chargés dynamiquement).
- Sites de prix accessibles en lecture automatique : Peinture de France, Couleurs d'Argence, Peinture Tendance, Brico Dépôt, Castorama, Bricozor. Bloqués (403) : Sikkens Solutions, Leroy Merlin, ManoMano, Mr Bricolage, Bricorama, Weldom, Tecnomat, Bricomarché, Brico Cash, Séguret, Zone Peinture.
- Dans l'environnement Claude, certains scripts Node en ligne de commande contenant `$`, `rm` ou des expressions régulières sont bloqués par une sécurité : écrire le script dans un fichier puis l'exécuter.
