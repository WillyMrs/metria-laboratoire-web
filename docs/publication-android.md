# Publier MÉTRIA sur le Google Play Store (Android)

Décision de l'utilisateur du 10 décembre 2026 : l'application iOS native est abandonnée (trop de contraintes et trop coûteuse). MÉTRIA sera publiée sur Android.

## Principe retenu : emballer l'application Web (TWA)
L'application Android est une **Trusted Web Activity** (TWA) : un petit paquet Android qui ouvre l'application Web en plein écran, sans barre d'adresse, avec Chrome.
- **Un seul code** : celui de ce dépôt. Une correction publiée sur `main` arrive dans l'application Android sans republier sur le Play Store. Il faut republier seulement pour changer l'icône, le nom ou l'adresse.
- **Hors ligne** : déjà assuré par `sw.js`.
- **Données** : le stockage local de l'application Android est **distinct** de celui de Chrome. Un relevé saisi dans Chrome se transfère avec « Envoyer ce relevé » puis « Importer une sauvegarde ».
- Pas de LiDAR ni de RoomPlan sur Android, et la profondeur ARCore n'est pas assez précise pour le métrage : la saisie reste manuelle. Une évolution possible est la lecture d'un télémètre laser Bluetooth (Web Bluetooth, disponible dans Chrome Android et absent de Safari sur iPhone).

## Ce que l'utilisateur doit faire (une seule fois)
1. **Choisir l'adresse définitive** (bloquant). Le Play Store vérifie le lien entre l'application et le site grâce au fichier `https://<domaine>/.well-known/assetlinks.json`, à la **racine** du domaine. L'adresse actuelle `willymrs.github.io/metria-laboratoire-web/` ne le permet pas telle quelle. Deux options :
   - **Recommandé** : un nom de domaine à soi (par exemple `metria.fr` s'il est libre, environ 10 € par an), relié à GitHub Pages. L'adresse ne dépend plus de GitHub et fait plus professionnel.
   - Gratuit : créer le dépôt `willymrs.github.io` et y placer seulement `.well-known/assetlinks.json`.
   Changer d'adresse plus tard casserait le lien de l'application : il faut décider avant la publication. Les relevés enregistrés sur l'ancienne adresse ne suivent pas (export puis import).
2. **Ouvrir un compte développeur Google Play** : https://play.google.com/console, 25 $ payés une fois, pièce d'identité demandée.
3. **Générer le paquet** avec https://www.pwabuilder.com : saisir l'adresse définitive, choisir « Android » puis « Google Play ». PWABuilder fournit :
   - le fichier `.aab` à envoyer au Play Store ;
   - la **clé de signature** (`signing.keystore` et son mot de passe) : **à conserver précieusement hors du dépôt** (jamais dans GitHub). Sans elle, impossible de publier une mise à jour ;
   - le fichier `assetlinks.json` à publier (Claude peut s'en charger dans le dépôt de l'adresse choisie).
   Identifiant de paquet suggéré : `fr.metria.app` (définitif après publication).
4. **Test fermé obligatoire** pour un compte personnel récent : au moins 12 testeurs inscrits pendant 14 jours d'affilée avant de pouvoir demander la publication en production.
5. **Fiche du Play Store** : description courte et longue, icône 512 × 512 (`icons/icon-512.png`), image de présentation 1024 × 500, au moins 2 captures d'écran de téléphone, adresse d'une **politique de confidentialité** (obligatoire ; MÉTRIA ne collecte aucune donnée : les relevés restent sur l'appareil), questionnaire de classification du contenu et section « Sécurité des données » (aucune donnée collectée ni partagée).

## Ce que Claude peut préparer dans le dépôt
- Le manifeste est prêt pour PWABuilder depuis la V56 (`id`, catégories, icône adaptative `maskable`).
- À la demande : page de politique de confidentialité, captures d'écran et image de présentation, textes de la fiche, `assetlinks.json` une fois l'empreinte de la clé connue (fournie par PWABuilder ou par la Play Console, rubrique « Intégrité de l'application »).
- Si la Play Console gère la signature (« Signature d'application par Google Play », par défaut), il faut mettre **les deux empreintes** dans `assetlinks.json` : celle de la clé d'envoi et celle de la clé de Google. Sinon l'application s'ouvre avec une barre d'adresse.
