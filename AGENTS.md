# Consignes pour toute IA ou tout développeur qui reprend ce dépôt

Ce fichier suffit pour travailler sur l'appli sans autre contexte. Lire aussi `README.md` (vue d'ensemble), `docs/donnees.md` (listes, champs, alertes), `docs/modele-crm.md` (processus, indicateurs) et `docs/charte-rendu.md` (rendu au pixel, à reproduire tel quel dans toute appli FEMAS).

## L'appli en bref
- « Pilotage VPS » : CRM de la FEMAS Hauts-de-France pour le projet VidéoPrev Santé.
- Page web statique, sans serveur ni base. Elle est servie par GitHub Pages à https://apps.femas-hdf.fr/VPS/.
- Elle lit et écrit des listes SharePoint par Microsoft Graph, avec le compte Microsoft 365 de la personne connectée (MSAL 2.39 embarqué, application Entra « Suivi accompagnements VPS »).
- Deux axes :
  - **Accompagnement** (lecture et écriture) : Carte, Tableau, Kanban, Installations, Prestataires, Indicateurs, Fiche.
  - **Contenus éditoriaux** (lecture seule) : Indicateurs, Suivi des contenus.

## Règles absolues
1. **Aucune donnée réelle dans le dépôt** (il est public) : ni noms, ni contacts, ni fiches, ni exports. `demo/*.json` est entièrement fictif. Les identifiants de `config.js` (client, locataire, site, listes) ne sont pas des secrets.
2. **TB COMITE-EDITORIAL et la Bibliothèque Affiche sont en lecture seule** : uniquement des GET, jamais d'écriture, quel que soit le besoin.
3. **On n'efface jamais l'historique** : le champ Suivi (`HistoriquePlanner`) reçoit une ligne datée en tête (`jj/mm/aa : texte`) ; une ligne existante n'est modifiée que sur demande explicite. On ne supprime aucune fiche depuis l'appli.
4. **Seuls les champs modifiés sont écrits**, après relecture de l'élément ; les dates sont écrites à midi UTC (pas de décalage de jour).
5. **Sécurité** : la CSP de `index.html` n'autorise que `graph.microsoft.com` et `login.microsoftonline.com` (plus les polices Google). Tout texte venu des données passe par `esc()`. Seuls les liens `https://` sont cliquables. Seuls les comptes @femas-hdf.fr sont acceptés.
6. **Pas de dépendance externe** au chargement : pas de CDN pour le code, les bibliothèques sont dans `lib/`.

## Carte des fichiers
| Fichier | Contenu |
|---|---|
| `index.html` | Interface : styles principaux, en-tête, vues Carte, Tableau, Kanban, Installations, Indicateurs, Fiche. Graphiques SVG maison (`gLines`, `gBars`). Logique d'état et de rendu (`render()`). |
| `entete.css` | Socle visuel commun aux applis FEMAS (calé sur Facilitation) : neutres, en-tête, étapes en jalons, filtres, recherche, trois blocs de l'écran Carte (290 px, carte, 340 px), fonds. Les couleurs de la charte VPS restent dans `index.html`. |
| `carte.css` | Carte : marqueurs ronds, structures éligibles en fond, légende, affichage des alertes. |
| `responsive.css` | Tablette (≤ 1100 px) et téléphone (≤ 700 px). |
| `alertes.js` | Règles d'alerte calculées sur les fiches (`window.ALERTES`) : relance, devis sans attestation, installation sans prise en main, Terminé sans activité, point de vigilance. |
| `colonnes.js`, `colonnes.css` | Module commun aux applis FEMAS (objet `BLOCS`) : trois blocs de l'écran Carte en tiers, largeurs réglables par poignées, gardées dans le navigateur. Même fichier dans Facilitation : le modifier dans les deux dépôts. |
| `carte-fond.js` | Carte (`window.CARTE`) : fond des structures éligibles, marqueur rond, légende. |
| `structures.json` | MSP et centres de santé des Hauts-de-France (FINESS, données publiques, sans téléphone), avec latitude et longitude. |
| `config.js` | Identifiants publics (`window.VPSCONFIG`). |
| `donnees.js` | Connexion MSAL, lecture paginée Graph, conversion des champs SharePoint vers les objets de l'appli (`versFiche`, `versVideo`, `versAffiche`), écritures (`ecrire`, `insererSuivi`, `remplacerSuivi`), mode démo. Expose `window.VPSDATA`. |
| `editorial.js` | Module de l'axe Contenus (`window.EDITO`) : trame commune des trois visions (Tous les médias, Vidéos, Affiches), kanban, listes au clic. |
| `prestataires.js` | Volet Prestataires : carte, aires d'influence, installations, rapprochement par nom ou alias. |
| `geo.json`, `france.json`, `proj.json` | Fonds de carte HDF et France, projection lat/long → carte. |
| `publier.sh` | Publication : version dans `version.json`, `?v=` sur les scripts et les feuilles de style, commit, push. |
| `tests/verif.py` | Contrôle automatique (Playwright) du mode démo : erreurs JS, débordements, vues. |
| `docs/` | Documentation de référence (données, modèle de CRM et charte). |

## Travailler
- Essayer en local : `python3 -m http.server 5173`, puis http://localhost:5173/?demo (données fictives, aucune connexion, aucune écriture).
- Avant toute publication :
  1. `node --check *.js` ;
  2. `python3 tests/verif.py` (serveur local lancé) ;
  3. regarder l'écran concerné en clair, en sombre et sur téléphone.
- Publier : `./publier.sh "message en français"`. Les appli ouvertes se rechargent seules dans la minute (contrôle de `version.json`).
- Écrire les messages de commit en français, en décrivant ce qui change pour l'utilisateur.

## Conventions d'interface
- Textes en français, sobres, sans jargon. Pas de texte d'aide superflu dans l'interface.
- **Une couleur = un sens** (voir `docs/modele-crm.md`, section 6) : couleurs d'étape `--s1`…`--s6`, axe Accompagnement vert (`--neon`), axe Contenus bleu (`--s4`) ; dans les indicateurs, couleur de la vision = validé, gris = total, ambre = en cours, rouge = refusé ou retard.
- Le logo et le bouton maison ramènent à l'accueil de l'axe en cours.
- Tout chiffre d'indicateur est cliquable et ouvre la liste qui le compose ; chaque indicateur a une définition écrite.
- Les couleurs passent par les variables CSS `light-dark()` de `:root` ; les effets qui ne sont pas des couleurs (ombres, filtres) se règlent par `:root[data-theme=light]` et `@media (prefers-color-scheme:light)`.

## Organisation du code (à respecter)
- Une fonction nouvelle = un module à part (fichier `.js` exposant un seul objet global, en majuscules) et, si besoin, sa feuille de style ; `index.html` ne reçoit que les points d'accroche (quelques lignes).
- Le rendu commun est dans `entete.css` ; ne pas le redéfinir ailleurs. Toute évolution du rendu se reporte dans `docs/charte-rendu.md`.
- Toute nouvelle règle de calcul (alerte, indicateur) est décrite par écrit dans `docs/donnees.md`.

## Pièges connus
- L'adresse de retour Entra est sans barre finale (`origin + pathname`).
- Les identifiants Graph sont des textes : les convertir en nombres (`+id`) avant de comparer.
- Un commentaire mal placé dans un objet JavaScript bloque tout le chargement : toujours `node --check`.
- Les fichiers de démo peuvent être exclus par `.gitignore` : vérifier qu'ils sont bien en ligne (`git add -f`).
- `light-dark()` ne fonctionne que pour les couleurs.
- GitHub Pages met jusqu'à 10 minutes à servir une nouvelle version sans `?v=` : toujours publier par `publier.sh`.

## Fiche en onglets, compte rendu et certificat (fiche-onglets.js/.css, propositions.js, docs-cles.js/.css)
- `FONGLETS.monter(fiche, r, {suivi})` range après coup les blocs de la fiche dans des onglets (modèle Facilitation) : à gauche Suivi (Suivi + Nouvelle entrée), Structure, Partenaires, Pièces jointes ; à droite Compte rendu et Certificat (masqués pour le parcours Inscription). Onglet choisi gardé (`vps-onglet`). Pastilles : ✓ (déjà dans le dossier), « envoyé » (jalon noté, fichier non retrouvé), « à faire ».
- `DOCSCLES.trier(fichiers)` repère CR et certificat dans le dossier SharePoint par leur nom ; `DOCSCLES.bloc` les montre en tête des pièces jointes (bouton « Proposer » = ouvre l'onglet).
- `PROPOSITIONS.panneau(el, r, 'cr'|'cert', suivi, ctx)` : si le document existe déjà → on le montre (Ouvrir le Word / PDF) et on ne propose rien, sauf « Préparer une nouvelle version ». Sinon → feuille éditable au rendu proche du Word de Seb (bandeaux bleu nuit, champs valeur + libellé), modifiable directement (contenteditable).
- **Circuit du compte rendu** (décidé avec Seb le 31/12/26) : Seb dépose photos, compte rendu Upmeet et notes dans le dossier de la structure ; sur « CR/ » + structure, Claude rédige la proposition et la dépose dans le dossier sous `proposition-cr.json` (ou `proposition-certificat.json`), au format de l'objet rendu par `proposerCR` / `proposerCert` (photos désignées par leur nom de fichier). L'onglet la charge (`VPSDATA.lireTexte`) ; à défaut, pré-remplissage depuis la fiche avec les textes habituels de Seb (recommandations, déroulé, suivi, info SACEM).
- Photos par salle : `VPSDATA.photos(dossier)` (images du dossier et de ses sous-dossiers, deux niveaux, lecture seule) et `VPSDATA.image(drive, id)` ; réduites à 1400 px et insérées dans le Word.
- **Modèle 2027 du compte rendu** (décidé avec Seb le 31/12/26, remplace son ancien modèle FEMAS) : `CRWORD.fabriquer(o, photos, visuels, logo)` (cr-word.js) fabrique le Word dans la page. Charte : logo VidéoPrev Santé en petit dans l'en-tête, couleur principale **ardoise `#2F3B4C`** (teinte claire `#EDF0F4`), vert seulement dans le logo et les dessins, encarts sur fond léger en **cellules de tableau** (`rangee` + `encart`, jamais de zones de texte : leur contenu ne s'affiche pas dans Word en ligne ni sur téléphone ; une pastille dans une phrase devient du texte surligné), libellé « PROJET AFFICHAGE DYNAMIQUE », cartouche en fiche d'identité (structure + visite, cartes Interlocuteur / Leader, partenaires), frise des étapes calculée depuis la fiche, titres de section en pastilles, un bloc par salle (nom, installation prévue, statut en pastille sur une ligne, puis photos recadrées en 4:3, taille fixe : deux par rangée à 8,5 cm, puis observations ; le bloc reste attaché à ses photos), points de vigilance en encart gris (« ! » en pastille ardoise ; signalétique « sans fil à éviter » et info SACEM centrées en bas de l'encart), cartes matériel avec visuel, quantité et **référence précise**, petit matériel, déroulé numéroté. Rubriques vides non imprimées ; pas de « maturité ».
- **Équipement salle par salle** : chaque salle porte `equip {ecran, taille, support: 'articulé'|'fixe'|'', box, pc (prise secteur), rj45}` coché à l'écran ; `CRWORD.totaux(o)` en **calcule** le matériel (écrans par taille, supports par type, box, câblage électrique = prises secteur, brassage = prises RJ45), plus le splitter et le temps de paramétrage saisis à part (`o.materiel`). Références : par défaut dans `CRWORD.CATALOGUE`, modifiables dans la colonne de gauche (`o.refs['ecran43']`, `o.refs['vesaarticulé']`…, clé = k + taille ou variante). Dans le Word, chaque salle affiche « Installation prévue » = équipement coché.
- **Réglages dans le document** (plus de colonne à gauche, un seul défilement, pensé pour le téléphone) : pastilles à cocher (`.reg .pu`, non imprimées) placées dans la section concernée — points de vigilance fréquents au-dessus de l'encart, splitter / paramétrage / petit matériel / travaux sous les cartes du matériel ; références modifiables directement sur les cartes. Contenu : totaux calculés (avec référence modifiable), splitter HDMI et temps de paramétrage (quantité saisie), `CRWORD.PETIT` (petit matériel avec quantité), `CRWORD.VIGILANCES`, `CRWORD.TRAVAUX`. Dans la proposition : `locaux[].equip`, `refs {}`, `materiel [{k: splitter|param, n}]`, `petit [{k, n}]`, `vigil [clés]`, `travaux [clés]`, plus `vigilance` et `recoCompl` en texte libre.
- **Visuels** : tous dessinés pour l'appli, même style, couleurs ardoise (`visuels/*.png`, fabriqués par `outils-visuels.py`) : ecran, vesa-articule, vesa-fixe, box, brassage, prise, splitter, parametrage, sans-fil. Ils servent à l'écran et dans le Word, y compris en démo.
- **Aucune écriture SharePoint** depuis l'appli : le Word est téléchargé, Seb le dépose lui-même. Le modèle 2026 n'est jamais modifié.
- Noms : `AAMMJJ-CR NOM.docx` (date de visite), `Attestation conformité NOM.docx`. Classement par année : `02 - ACCOMPAGNEMENTS/X- AAAA/` (X- 2027 créé le 31/12/26).
- Étapes possibles : dépôt direct du Word dans le dossier (écriture, à valider par Seb), lecture d'un certificat Word déposé pour proposer écrans, montant, prestataire, lieux.

## Certificat de conformité (même charte que le compte rendu)
- Rédigé **après validation du devis** : son matériel est celui **du devis**, jamais la recommandation du compte rendu. `o.materiel [{k, taille|variante, n, ref}]` coché dans l'onglet Certificat (pastilles « Matériel du devis validé » : écran par taille, support articulé / fixe, box, brassage, câblage, splitter, paramétrage, avec quantité), désignation du devis modifiable sur chaque carte.
- `CRWORD.fabriquerCert(o, visuels, logo)` : en-tête « CERTIFICAT DE CONFORMITÉ », libellé, introduction, cartouche (structure + date de validation du devis), cartes Contact / Prestataire (n° de devis) / Montant TTC et HT, le projet (objectif, type, localisation, FIR en encart), détails techniques (cartes matériel du devis avec visuels), conformité, délai, validation (nombre d'appareils, signatures référent FEMAS et représentant légal), suivi en pastilles. Assemblage commun avec le compte rendu (`assembler`).

## Photos depuis le téléphone (31/12/26)
- Dans chaque salle du compte rendu : un seul bouton 📷 (`details.ph-aj`) qui propose « Prendre une photo » (`capture="environment"` : ouvre l'appareil photo) ou « Choisir dans la galerie » (`multiple`), avec dépôt SharePoint, ou « Photos du dossier » (déjà dans SharePoint, lecture seule).
- `VPSDATA.deposerPhoto(url, nom, sous, fichier, blob)` : **seule écriture de fichier de l'appli, toujours au geste de l'utilisateur**. Photo réduite à 2 500 px (JPEG, < 4 Mo, envoi simple PUT), rangée dans « Photos visite AAAA-MM-JJ » du dossier de la structure (lien DossierSP de la fiche) ; sans lien, dans `02 - ACCOMPAGNEMENTS/X- <année>/<nom de la structure>` (dossiers créés par le PUT). Jamais d'écrasement (`conflictBehavior=rename`). Nom : `<Salle>_<AAAAMMJJ-HHMMSS>-<n>.jpg`.
- Hors réseau : file d'attente IndexedDB `vps-photos` (survit à la fermeture), renvoi au retour du réseau, toutes les 30 s et à la connexion ; évènement `vps-photo-deposee`. Vignettes : « Envoi vers SharePoint… », « En attente de réseau », « Non déposée », en démo « Démo : non déposée ». La fiche n'est pas modifiée.

## Disposition de la fiche (comme Facilitation)
- Onglets juste sous le nom de la structure. La frise des étapes, les jalons, les alertes et « Où en est-on » sont rangés en tête de l'onglet Suivi (`.fop > .tete`), le Suivi et la Nouvelle entrée dessous (`.fop > .deux`). Sur téléphone, les onglets tiennent sur une ligne qui défile au doigt.

## Certificat : Word + PDF signé déposés (31/12/26)
- Brouillon du compte rendu et du certificat gardé sur l'appareil à chaque saisie (localStorage `vps-brouillon-<fiche>|<cr|cert>`), effacé par « Réinitialiser ».
- Bouton « Créer Word + PDF signé » (onglet Certificat). Le compte rendu reste « Créer le Word » (téléchargement seul).
- Signature du référent : image sur fond blanc lue dans SharePoint (`config.signaturePath`, site VPS) par `VPSDATA.modele`, détourée dans le navigateur (`signatureReferent` : fond transparent, encre foncée, rognée) et placée dans la carte « Référent technique FEMAS » (`CRWORD.fabriquerCert(o, visuels, logo, signature)`). **Jamais copiée dans le dépôt.** En démo : signature fictive dessinée.
- `VPSDATA.deposerDocument(url, nom, fichier, blob, pdf)` : dépose le Word dans le dossier de la structure (même règle de dossier que les photos), sans écraser (`rename`), puis demande le PDF à SharePoint (`/content?format=pdf`, redirection vers *.svc.ms autorisée dans la CSP) et le dépose à côté. Si le PDF échoue, le Word reste déposé et l'appli le dit. En démo : Word téléchargé seulement.
- Téléphone et tablette (≤ 900 px) : « Nouvelle entrée » masquée sous le Suivi, ouverte en pleine page par « + Nouvelle entrée » (`nouvelleEntree` dans fiche-onglets.js) ; reste ouverte pendant les redessins (choix du type), se referme après un ajout réussi. Ordinateur inchangé (deux colonnes).
- Ouverture sans le compte du téléphone : `VPSDATA.ouvrirLocal(drive, id, nom)` lit le fichier avec le compte de l'appli (Word, Excel, PowerPoint convertis en PDF par SharePoint) et le remet au téléphone. Boutons « Voir (PDF) » après un dépôt ; dans les pièces jointes, sur écran tactile, un document s'ouvre ainsi au lieu de SharePoint (`a[data-pjid]`).
- Certificat sur une page : cartouche bas (1,25 cm), cartes resserrées ; le « Suivi et historique » est un seul tableau dont le titre est la première ligne, gardé d'un bloc (s'il ne tient pas, il passe entier en page 2). Cartouche réduit aussi dans le compte rendu.
- Versions des documents déposés : nom simple pour la première, puis « v2 », « v3 »… d'après les fichiers déjà dans le dossier (`nomVersion`), jamais d'écrasement.
- Ordre du compte rendu (31/12/26) : cartouche, contacts, frise, descriptif, points de vigilance, recommandations techniques, impératif, travaux, déroulé, suivi, puis **les salles à la fin, sur une nouvelle page** (« Observations sur site »), quel que soit leur nombre. Même ordre dans l'aperçu de l'appli. Photos à taille fixe : deux par rangée, 8,5 cm, recadrées en 4:3.

## Circuit d'un document — compte rendu et certificat (31/12/26, validé avec Seb ; remplace les boutons « Créer… », « Réinitialiser », « Préparer une nouvelle version »)
- Remplir → **Voir** → **Déposer** → corriger et redéposer. Une ligne d'état : « À faire », « Brouillon », « Déposé le jj/mm (vN) », « · modifié depuis », plus l'état d'enregistrement du brouillon.
- Brouillon : enregistré à chaque saisie sur l'appareil (localStorage `vps-brouillon-<fiche>|<genre>`) puis, 3 s après, dans le dossier de la structure (`brouillon-cr.json` / `brouillon-certificat.json`, `VPSDATA.lireBrouillon` / `ecrireBrouillon`, seul fichier remplacé). À l'ouverture, le plus récent des deux gagne ; sans brouillon, la proposition de Claude (`proposition-*.json`) puis la fiche.
- Voir : PDF de ce qui est rempli, sans dépôt dans le dossier de la structure (`VPSDATA.apercuPDF` : Word posé dans `config.apercuPath`, converti, remis à l'écran). En démo : Word téléchargé.
- Déposer : Word + PDF pour les deux documents (`deposerDocument(..., pdf=true)`), nom simple puis « v2 », « v3 » (`nomVersion`), ligne « jj/mm/aa : Compte rendu déposé (vN) » en tête du Suivi (`VPSDATA.ecrire`), signature du contenu gardée (`sigDepot`) pour afficher « modifié depuis ».
- Dernière version : PDF de la version la plus haute retrouvée dans le dossier (`ouvrirLocal`). « Repartir de la fiche » : menu ⋯, avec confirmation.
- Onglet sélectionné : fond ardoise, texte blanc, pour les six onglets ; sur téléphone, la ligne d'onglets défile jusqu'à l'onglet ouvert.
- Mise en page du 31/12/26 (17 h) : « PROJET AFFICHAGE DYNAMIQUE » au centre de l'en-tête (logo réduit à gauche, titre à droite), cartouche sur une ligne (0,85 cm), frise des étapes dans la partie Suivi (après le déroulé), configuration à droite dans la barre de titre des recommandations, tuiles matériel par quatre (4,1 cm, visuels 2,9 × 1,3 cm), photos par trois (5,55 cm, 4:3), largeur utile 17,3 cm (`rangee` réduit les rangées trop larges), plus de saut de page forcé avant les salles.
- **Coins arrondis** : le contenu reste dans les cellules de tableau ; un fond arrondi sans texte (`fondArrondi`, forme `wps` derrière le texte) est ancré dans un paragraphe d'une ligne juste avant la rangée. Si un lecteur ne dessine pas la forme, seul le fond disparaît. Hauteurs des encarts à prévoir assez larges : le fond ne grandit pas avec le texte.
- Finitions du 31/12/26 (17 h 30) : logos **dans leurs couleurs d'origine** (choix de Seb, le monochrome a été retiré) ; libellé « PROJET AFFICHAGE DYNAMIQUE » en petites capitales grises espacées au centre de l'en-tête ; visuels sans vert (accent unique bleu ardoise `VE` dans outils-visuels.py) ; cartes blanches à **ombre portée douce** (fond `fondArrondi` : `outerShdw`), barres de titre et carte foncée légèrement ombrées ; texte courant aligné sur le retrait des cartes (0,35 cm, `alignerHorsPhotos`) ; illustrations des tuiles dans une zone de hauteur fixe (`zoneImage`) pour aligner les titres ; marqueur « ! » de vigilance en texte ardoise.
- Certificat, 31/12/26 (fin d'après-midi) : cartouche aligné sur la grille des cartes (nom = deux cartes, date = une carte) ; titre du document en pastille ardoise arrondie à droite de l'en-tête (les deux documents) ; « Le projet » à gauche avec une colonne dédiée à droite, carte **Écrans** (illustration, nombre d'écrans à financer en gras, détail par taille), alignée sous « Montant du devis » ; encarts de signature identiques avec Nom · Signature · Date sur une ligne en bas de case ; définition de l'attestation en note de bas de page ; « Suivi et historique » dans une carte blanche arrondie et ombrée.
- **Page 2 du certificat : charte d'utilisation des écrans** (seconde section Word, en-tête propre : logo VidéoPrev Santé + logo ARS, pastille « CHARTE D'ENGAGEMENT »). Contenu : cartouche, texte de l'ARS, carte Structure / Adresse / FINESS, engagements numérotés, encart de signature du représentant légal. Champs ajoutés au certificat : `adresse` (fiche : `r.ad`), `representant`. Logo ARS lu dans SharePoint (`config.logoArsPath`, `00- MODELES APPLI/logo-ars.png`), jamais dans le dépôt ; en démo, cartouche « Logo ARS ».
- Contacts (31/12/26) : les champs de la fiche (`ContactPrincipal`, `ChargeARS`, `Prestataire`) sont découpés par `coord()` (propositions.js) en nom / fonction / téléphone / mail (et société pour le prestataire), premier contact seulement ; jamais la chaîne brute dans un seul champ. Compte rendu : cartes Interlocuteur · Chargé(e) de territoire · Prestataire (la carte Leader est retirée), « Demande » passe dans l'encart de contexte. Titre d'en-tête centré sur sa pastille (tabulation centrée au milieu de la pastille).
- Air (31/12/26, 18 h) : marges intérieures des encarts 0,45 cm sur les côtés et 0,28 cm en haut et en bas (`margesH` / `margesV`, `petit: true` pour les pastilles et barres fines), intervalle entre cartes 0,35 cm (la grille du cartouche suit : `5.65 * 2 + GAP`), barres de titre plus hautes et plus espacées. **La hauteur de chaque encart est estimée d'après son contenu** (`hauteurContenu` : lignes selon taille et largeur, images, espacements) : le fond arrondi couvre toujours le texte. Certificat resserré pour tenir sur une page ; la mention d'archivage rejoint la note de bas de page.
- **Retraits dans les cases (Word)** : jamais de marge latérale de cellule (`tcMar` gauche/droite à 0). Word recale tout le tableau d'après la marge de la première case, ce qui décalait les textes par rapport aux fonds arrondis (LibreOffice ne le fait pas : l'écart ne se voyait qu'au PDF de SharePoint). Le retrait est porté par les paragraphes (`marger` : `w:ind` gauche et droite, `tblInd` pour un tableau imbriqué). Texte courant hors cases : même retrait de 0,45 cm.

## PDF tiré de l'écran (01/01/27, choix de Seb : « un rendu proche de ce que j'ai à l'écran »)
- Le PDF (Voir et Déposer) n'est plus converti depuis le Word : `PDFECRAN.fabriquer(feuille, {ajout, signature, note})` (pdf-ecran.js) copie la feuille affichée hors écran en mode impression (`.feuille.impr` dans fiche-onglets.css : sans pastilles de réglage, boutons, champs vides ni libellés orphelins ; listes et zones de texte changées en texte ; équipement des salles en phrase via `.s-eq[data-txt]`), la photographie (`lib/html2canvas.min.js`) et la découpe en pages A4 (`lib/jspdf.umd.min.js`), en coupant de préférence entre deux blocs. Pied de page et numéros ajoutés par jsPDF. Le texte du PDF est une image.
- Certificat : signature du référent posée à la place de la mention « Signature », charte d'engagement ajoutée en page 2 (`charteHTML`, classe `.page2` = saut de page forcé, logos VidéoPrev Santé et ARS), définition de l'attestation en note de bas de première page. La section de saisie de la charte dans la feuille est marquée `.no-impr`.
- Voir fonctionne aussi en démo et hors réseau (aucun appel SharePoint). Déposer : Word (toujours fabriqué par cr-word.js, pour retoucher le texte) + ce PDF (`deposerDocument(..., pdfBlob)`). `VPSDATA.apercuPDF` n'est plus utilisé.
