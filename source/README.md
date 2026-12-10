# منصة تسجيل المشاركين

Application arabe autonome : inscriptions à plusieurs stages, justificatifs privés, validation, paiement intégral, QR code, export Excel et impression PDF.

## Exécution

Node.js 22 ou supérieur. Copier `.env.example` vers `.env` et renseigner l'URL et la clé **publique** Supabase. Puis `npm ci`, `npm run dev`. `npm run build` génère le site statique dans `dist/`. Il peut être publié dans un sous-dossier GitHub Pages.

## Architecture

- Interface React et Supabase Auth : compte organisateur par e-mail et mot de passe ; les candidats n'ont pas de compte.
- Tables `training_admins`, `training_stages`, `training_applicants` protégées par RLS.
- Bucket privé `training-documents` ; accès temporaire aux documents réservé à l'organisateur.
- Fonction `training-registration` : formulaire public, vérification des informations et des justificatifs, absence de frais dans la réponse publique, blocage des doublons et nettoyage des fichiers en cas d'échec.
- La clé privilégiée reste exclusivement dans les variables du serveur Supabase.
- Chaque dossier conserve le montant applicable à son dépôt. Les paiements sont enregistrés par l’organisateur.

Le dossier `database/` décrit le schéma installé. Les migrations du projet Supabase constituent l'historique appliqué. La table `training_bootstrap` réserve l'activation initiale ; son secret n'est pas stocké dans ce dépôt. Aucun compte ChatGPT n'est nécessaire pour utiliser cette application.

## Utilisation

1. L'organisateur active son compte depuis le lien privé qui lui est remis, puis choisit son mot de passe.
2. Créer un stage, sélectionner les pièces et cocher celles qui sont obligatoires.
3. Partager son lien ou QR code avec les candidats.
4. Examiner les dossiers ; accepter ou refuser.
5. Enregistrer le paiement intégral pour confirmer l'inscription.

Les exports respectent les filtres affichés. PDF utilise la fonction « Enregistrer au format PDF » du navigateur. Les justificatifs acceptés sont PDF, PNG, JPEG et WEBP, jusqu'à 5 MB par fichier et 25 MB par dossier.

## Suppression et droits des organisateurs

Chaque organisateur approuvé dispose de toutes les fonctions pour ses propres stages. La propriété est contrôlée par Supabase RLS pour les stages, les inscriptions et les justificatifs. Le stage existant est attribué à son organisateur actuel. Un autre compte organisateur ne voit pas ces dossiers. Les formulaires publics restent accessibles aux candidats par leurs liens de stage.

Le bouton « حذف » déplace une inscription vers « المحذوفة ». « استرجاع » permet de la restaurer. Les dossiers supprimés ne figurent plus dans les listes et totaux courants. Une réinscription active identique empêche la restauration pour éviter les doublons.

Dans « تربصاتي », « حذف التربص » place le stage dans « التربصات المحذوفة » après confirmation. Son lien public et son QR code cessent de fonctionner. « استرجاع التربص » rétablit le stage avec ses dossiers, paiements, responsables et groupes, ainsi que son état d’ouverture précédent. Appliquer `database/training_stage_trash.sql` avant de déployer la version correspondante de `training-registration`.

Pour une installation neuve, appliquer `database/schema.sql`, puis `database/organizer_scope_and_registration_trash.sql`. Le test SQL `tests/organizer_scope.sql` utilise une transaction annulée : il vérifie l’isolation réciproque de deux organisateurs, l’accès aux justificatifs, les écritures refusées, la suppression et la restauration.

## Présentation

La présentation validée utilise des cartes en nuances de vert, jaune et rouge, avec le logo circulaire fourni par l’organisation. Les cartes et les listes se réorganisent sur téléphone. Les valeurs affichées proviennent des stages et dossiers de l’organisateur connecté.

## Badges des participants

Le formulaire demande le sexe (ذكر / أنثى). Les dossiers antérieurs conservent une valeur non précisée : l’organisateur doit la renseigner et enregistrer le dossier avant de générer son badge. Aucune valeur n’est déduite du nom.

« البطاقة » ouvre une carte individuelle ; « بطاقات المشاركين » prépare les badges de la liste filtrée. Chaque badge mesure 85 × 120 mm en portrait et contient le prénom, le nom, le titre et les dates du stage ainsi que مدرب ou مدربة. La prévisualisation permet d’imprimer ou de sauvegarder en PDF, avec 4 badges par feuille A4 (2 colonnes et 2 lignes), au format individuel inchangé de 85 × 120 mm. Sélectionner une échelle de 100 %. Appliquer `database/registration_gender.sql` après les schémas précédents pour une installation neuve.

## Référence personnelle et accès direct au dossier

Appliquer `database/registration_personal_code.sql` après les migrations précédentes. Chaque inscription reçoit automatiquement un code unique de 12 caractères, présenté en trois groupes. Les anciens dossiers reçoivent aussi un code. La réponse de dépôt ne renvoie que la confirmation et ce code ; le candidat est invité à le conserver.

L’organisateur connecté saisit ce code dans « فتح ملف بالرمز الشخصي ». La recherche est exacte, tolère les minuscules, les espaces et les tirets, exclut les dossiers supprimés et reste soumise aux règles de propriété Supabase. Le code ne donne aucun accès public et n’accepte pas automatiquement le candidat : le dossier s’ouvre pour examen, décision et enregistrement du paiement selon le fonctionnement existant.

Les documents non obligatoires restent disponibles sans la mention « اختياري ». Les documents obligatoires gardent la mention « إجباري » et la validation de leur présence. Pour les badges, sélectionner A4 portrait, 100 %, sans en-tête ni pied de page ; le dernier feuillet peut contenir moins de 4 badges.

## Trois modèles avec photo

La fenêtre des badges propose 1 · أنيق, 2 · عصري, 3 · بسيط. Le choix, mémorisé sur l’appareil, s’applique à l’aperçu et à toute la série imprimée. Le logo et les informations restent du texte et des éléments HTML/CSS : les maquettes illustrées ne sont pas utilisées comme fonds contenant de fausses données.

La photo récente/personnelle jointe au formulaire est reconnue. Si le stage ne demande aucune photo, un champ séparé permet de joindre une photo pour le badge. L’organisateur peut choisir une image déjà jointe ou ajouter une photo pour un ancien dossier depuis la fenêtre des badges. JPG, PNG et WEBP, 5 MB maximum ; pas de PDF comme portrait. La nouvelle photo est conservée sans supprimer les anciens justificatifs (15 documents maximum).

Les images restent dans le bucket privé. Le chargement utilise l’accès authentifié soumis à RLS, avec des URL blob temporaires révoquées à la fermeture. Le point d’entrée serveur `mode=badge-photo` vérifie le compte approuvé, la propriété du stage et l’absence de suppression avant de choisir ou joindre une photo. Une comparaison des documents empêche de remplacer une modification simultanée. L’impression attend le chargement de toutes les photos ; les cartes sans photo doivent être complétées. Le format reste 85 × 120 mm et 4 badges par feuille A4.

## Placement des badges sur A4

L’aperçu « معاينة ورقة A4 » montre la feuille complète utilisée pour l’impression. Les quatre badges de 85 × 120 mm sont centrés : marges gauche/droite de 15 mm, haut/bas de 23,5 mm, intervalles horizontaux/verticaux de 10 mm. Une feuille incomplète conserve les mêmes emplacements. Cliquer une carte de la feuille sélectionne son participant ; l’aperçu individuel reste disponible.

Pendant l’ouverture de la fenêtre des badges, une règle temporaire définit aussi la page par défaut en A4 portrait sans marges CSS supplémentaires. Cela évite l’interférence de la règle A4 paysage des listes, y compris dans les navigateurs ignorant les pages nommées. La fermeture rétablit les réglages des listes. Les marges de sécurité sont incluses dans la feuille elle-même. Dans le dialogue d’impression : A4 portrait, 100 %, une page par feuille, sans en-tête ni pied de page.

La zone d’impression masque aussi le conteneur complet de l’interface afin de ne pas générer une première page blanche. Les cartes des pages suivantes ne sont pas découpées par un masque de la feuille.

## Responsables et ateliers

La rubrique « المسؤولون » permet à l’organisateur de gérer, pour chacun de ses stages, les noms et prénoms, la photo et l’atelier animé des responsables. Les fiches rappellent le titre, la description, le lieu et les dates du stage. Recherche, filtre par stage, modification et suppression réversible sont disponibles. La rubrique ne crée pas de compte de connexion pour les responsables et n’affecte pas les dossiers ou paiements des participants.

Appliquer `database/training_staff.sql` après les migrations précédentes. La table `training_staff` et le bucket privé `training-staff-photos` limitent les lectures et écritures au propriétaire approuvé du stage par RLS. Les photos JPG/PNG/WEBP de 5 MB maximum sont privées ; chaque nouveau fichier reçoit un chemin propre au responsable. Le changement de photo conserve les anciennes images, et la suppression réversible masque leurs téléchargements jusqu’à restauration.

« بطاقات المسؤولين » propose quatre designs exclusifs : الشريط، الإطار، التباين، العمودي. Ils portent la mention « فريق التأطير », la photo, le nom, l’atelier et les informations du stage. Leur préférence est mémorisée séparément de celle des trois modèles des participants. Aperçus individuel/A4 et impression 4 par feuille, 85 × 120 mm, A4 portrait 100 %, une page par feuille, sans en-tête ni pied de page. `tests/staff_scope.sql` vérifie les deux propriétaires, les fichiers privés, les écritures refusées, la suppression/restauration et l’absence d’accès anonyme dans une transaction annulée.

## Terminologie et suivi

L’application utilise « participants » / « المشاركون » dans son titre, ses listes et ses exports. La rubrique, les filtres, les champs et les colonnes de présence au stage sont retirés, y compris des exports PDF et Excel. Les documents scolaires demandés pour une inscription restent configurables par stage.

## Reçu avec QR personnel

Après un dépôt réussi, le participant reçoit son code personnel en texte sélectionnable avec le bouton « نسخ الرمز », ainsi qu’un QR téléchargeable. Les deux représentent la même référence de dossier. Le QR ouvre l’application avec cette référence ; l’organisateur doit se connecter et ne peut ouvrir que les dossiers de ses propres stages. Une fois connecté, le dossier s’ouvre automatiquement pour consultation et validation manuelle. Aucun nom, numéro de téléphone ou justificatif n’est encodé dans le QR ; les droits Supabase restent inchangés. Le QR est généré localement, sans service tiers.

Depuis un dossier existant, « عرض رمز المشارك و QR » retrouve également ces deux formats et permet de télécharger le QR sans refaire l’inscription.


## Scanner QR des participants

Le bouton « مسح رمز QR » à côté du code personnel ouvre un lecteur réservé à l’organisateur connecté. Il utilise la caméra arrière si disponible, après une action explicite, ou lit une image choisie localement. Les images ne sont pas envoyées au serveur. Fermer le lecteur, arrêter la caméra ou reconnaître un code arrête les pistes vidéo.

Le lecteur accepte un code personnel de 12 caractères hexadécimaux ou le QR de reçu produit par la même application (même origine et chemin). Il ne navigue jamais vers une adresse scannée. La recherche passe par le même accès authentifié et les mêmes restrictions aux stages de l’organisateur que la saisie manuelle. Le scan ouvre le dossier sans modifier le paiement ou la validation. Un refus de caméra et les images sans QR ou étrangères affichent un message avec possibilité de réessayer.

Vérification : compilation TypeScript et production, décodage réel d’un QR généré, rejet des URL étrangères et références invalides, lecture d’image dans l’interface et ouverture du bon dossier avec données fictives ; affichage vérifié à 360 px. La caméra physique doit être autorisée et utilisée sur un appareil équipé, via HTTPS.


## Paiement indépendant de la décision

La case de paiement et le bouton de la rubrique الخلاص sont disponibles pour un dossier en attente, accepté ou refusé. Modifier la décision conserve le paiement enregistré. Le client écrit paid indépendamment de decision ; la migration database/independent_payment.sql retire uniquement l’ancienne contrainte qui imposait l’acceptation avant paiement. Les paiements déjà enregistrés et les règles d’accès par organisateur restent inchangés. Le compteur et le filtre des inscriptions confirmées exigent à la fois decision=accepted et paid=true. Le filtre « في انتظار الخلاص » affiche tous les dossiers actifs non payés, indépendamment de la décision. Les totaux restants explicitement indiqués « pour les dossiers acceptés » gardent ce périmètre.


## Dix modèles de badges participants

Les trois modèles existants sont complétés par les sept maquettes approuvées : 4 نباتي (botanique), 5 هندسي (géométrique), 6 شمسي (solaire), 7 شريط عمودي (ruban vertical), 8 دوائر (cercles), 9 آرت ديكو et 10 أمواج (vagues). Les décorations sont vectorielles ; le logo officiel et les photos privées restent des images distinctes. La préférence du modèle participant est conservée séparément de celle des responsables, dont les quatre modèles restent disponibles uniquement dans leur propre rubrique.

Tous les modèles conservent les dimensions physiques 85 × 120 mm, les photos, les noms ajustés automatiquement, مدرب / مدربة et les informations du stage. Ils utilisent les mêmes feuilles A4 de quatre badges (deux lignes et deux colonnes) ; cinq participants donnent deux feuilles de 4 puis 1 badge. Vérifications : compilation TypeScript et production, sélection des sept modèles et persistance, photos, noms longs, rôles, positions et dimensions des badges sur chaque feuille, sélecteur à 360 px sans débordement.


## Répartition équilibrée par nombre de groupes

La commande « توزيع المجموعات » dans chaque stage, ou « توزيع على المجموعات » dans les participants, propose « عدد المجموعات » de 1 à 20. Ce nombre est indépendant des ateliers des responsables : aucun import de leurs ateliers n’intervient dans le calcul. Les groupes sont nommés automatiquement « المجموعة 1 », « المجموعة 2 », etc., et leurs couleurs sont modifiables. La liste des ateliers des responsables reste inchangée.

La répartition comprend toujours tous les participants non supprimés du stage, indépendamment des justificatifs manquants, de la décision (en attente, acceptée ou refusée) et du paiement. Le filtre limitant aux dossiers acceptés ou confirmés est retiré. Le genre doit être renseigné pour garantir l’équilibre, sans exclusion silencieuse. Les affectations existantes ne changent qu’après une nouvelle prévisualisation puis sauvegarde. La commande « معاينة التوزيع المتوازن » recalcule les affectations sur le nombre de groupes choisi. Chaque personne est affectée exactement une fois. L’écart maximal entre deux groupes est de 1 pour l’effectif total, de 1 pour les hommes et de 1 pour les femmes. Un genre manquant bloque la répartition. Une modification du nombre de groupes ou des couleurs annule la prévisualisation afin d’éviter une sauvegarde périmée. La nouvelle répartition n’est appliquée qu’après sauvegarde. Les nouvelles inscriptions nécessitent une nouvelle répartition.

Le tableau des participants, leur dossier et les exports Excel utilisent le terme groupe. Les badges sont imprimables par groupe et conservent uniquement son demi-cercle de couleur centré sur le bord droit, sans nom, numéro ou effectif de groupe sur le badge. Les dix modèles et les quatre badges par A4 restent disponibles.

Compatibilité : les colonnes historiques `training_stages.workshops`, `training_applicants.workshop_index` et la RPC `assign_training_workshops` de `database/workshop_allocation.sql` stockent désormais les groupes de participants. Aucun lien avec `training_staff.workshop` n’est créé. L’adaptateur `participantGroups` affiche les anciennes attributions comme groupes numérotés en conservant les couleurs et les membres jusqu’à une nouvelle sauvegarde. La RPC existante applique toujours RLS, vérification du propriétaire, validation du périmètre complet et de l’équilibre, avec sauvegarde atomique. Aucun paiement ou statut n’est modifié.

Validation : compilation TypeScript et production ; `node tests/workshopAllocation.mjs` pour 13 500 répartitions ; tests SQL de sécurité et de sauvegarde dans `tests/workshop_scope.sql`. Interface vérifiée avec 13 participants (7 hommes, 6 femmes), choix de 5 groupes et sauvegarde de 5 groupes de 2 ou 3 personnes, avec les genres équilibrés et 0 personne non attribuée.


## Affectation des responsables aux groupes

Dans المسؤولون, chaque carte de responsable propose « تعيين المجموعة » avec les groupes du même stage et une option « دون مجموعة ». La sélection est sauvegardée immédiatement ; plusieurs responsables peuvent appartenir au même groupe. Le champ est aussi disponible dans le formulaire d’ajout/modification et se réinitialise si le stage change. Les groupes doivent être créés et leur répartition enregistrée avant l’affectation des responsables. Aucune affectation de responsables existants n’est choisie automatiquement.

Les quatre modèles de badges de responsables reprennent la couleur actuelle du groupe par le même demi-cercle centré à droite que les participants, sans nom, numéro ou effectif de groupe. L’atelier animé reste une information distincte. Un responsable sans groupe n’a pas de demi-cercle.

Appliquer `database/staff_group_assignment.sql` après `database/workshop_allocation.sql` : ajout de `training_staff.group_index`, contrôle que le groupe existe dans le stage du responsable, et suppression de l’affectation lorsque le nombre de groupes est réduit au-dessous de l’index attribué. Les responsables devront alors être réaffectés. Les règles RLS de propriétaire du stage restent inchangées.

Validation : `tests/staff_group_scope.sql` (ROLLBACK) couvre sauvegarde, désaffectation, rejet d’un groupe inexistant, couleur partagée, retrait d’un groupe, isolation des organisateurs et confidentialité des photos. L’interface a été vérifiée avec des responsables fictifs, affectation au groupe 2 puis groupe 3 et actualisation des couleurs correspondantes ; les quatre modèles de responsables ont été contrôlés sans débordement, demi-cercle au centre et aucun texte de groupe sur le badge. Compilation TypeScript et production réussies.


## Repère couleur de groupe agrandi

Le repère de couleur est un disque de rayon 10 mm (au lieu de 8 mm), centré verticalement sur le bord droit du badge. Le disque de 20 mm dépasse de 6 mm vers la droite : environ trois quarts de sa surface restent visibles. La règle est commune aux dix modèles participants et aux quatre modèles responsables. Les noms proches du repère sont ajustés pour préserver leur lisibilité ; la couleur est toujours celle du groupe, sans nom, numéro ou effectif de groupe sur le badge. Les dimensions du badge et les quatre emplacements par feuille A4 restent inchangés.


### Demi-cercle de groupe, rayon conservé

Le repère couleur est désormais un demi-cercle centré sur le bord droit, de largeur 10 mm et hauteur 20 mm : le rayon de 10 mm est conservé. Cette règle commune s’applique aux participants et responsables, sans texte de groupe sur le badge. Elle remplace la visibilité aux trois quarts décrite ci-dessus.


## Corrections de fiabilité — novembre 2026

- Chargement complet des stages, participants et responsables par pages de 500, ordre stable créé/id. La taille réellement retournée par le serveur est respectée ; un changement de total, une page manquante ou un doublon déclenche une actualisation au lieu de produire des compteurs ou exports partiels.
- Une sauvegarde réussie suivie d’un échec d’actualisation est signalée comme telle, avec une commande de rechargement. Les exports, distributions et badges à partir de listes périmées sont bloqués jusqu’au rechargement.
- Dans le studio de badges, les images sont décodées avant d’être déclarées prêtes. Une option explicite permet d’imprimer uniquement les badges dont la photo est disponible ; la zone imprimable les regroupe à nouveau par quatre, sans trous. Les dossiers exclus restent accessibles pour compléter leur photo.
- Chaque carte de stage indique le nombre de participants sans groupe et renvoie vers la répartition existante. Aucune répartition réelle n’est changée automatiquement.
- Après un refus explicite de sauvegarde d’une photo de responsable, le nouveau téléversement est nettoyé via Storage API. Une politique DELETE limite cette opération aux fichiers non référencés du responsable d’un stage possédé par l’organisateur ; les portraits sauvegardés et les autres propriétaires restent protégés. En cas de réponse réseau ambiguë, la référence est relue et aucun fichier n’est supprimé sans refus explicite. La migration serveur `staff_photo_cleanup` correspond à la politique ajoutée à `database/training_staff.sql`.
- L’alerte Supabase « leaked password protection » nécessite Pro ; le projet conserve l’offre gratuite.

Validation : `node tests/reliability.mjs`, `node tests/badge-photos.mjs`, `node tests/workshopAllocation.mjs`, `tests/staff_photo_cleanup.sql` (métadonnées synthétiques et ROLLBACK), compilation TypeScript/Vite.

## Création d'un compte organisateur

L'écran de connexion crée un compte organisateur avec une adresse e-mail et un mot de passe, sans e-mail de confirmation. Le compte reçoit automatiquement accès à ses propres stages. L'adresse saisie sert d'identifiant et ne prouve pas l'identité de son titulaire. Les comptes créés par ce formulaire portent l'indicateur serveur `organizer_signup_email_unverified`.

Appliquer `database/organizer_signup_rate_limit.sql`, `database/automatic_organizer_approval.sql` et `database/automatic_organizer_approval_auth_metadata.sql`, puis déployer la fonction Edge publique `organizer-signup`. Le déclencheur attribue le rôle uniquement aux comptes marqués par cette fonction. Les règles de propriété et les liens d'invitation existants restent applicables.
