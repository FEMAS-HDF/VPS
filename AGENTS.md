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
| `demarche.js` | Démarche de financement (`window.DEMARCHE`) : encart mail des 6 étapes (HTML compatible Outlook, copié dans le presse-papiers) et PDF modèle lu dans SharePoint (`config.demarchePath`). |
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

## Fiche en onglets (fiche-onglets.js / .css)
- `FONGLETS.monter(fiche, r, {suivi})` range les blocs de la fiche dans des onglets, comme Facilitation : Suivi, Structure, Partenaires, Pièces jointes, puis Compte rendu et Certificat (masqués pour le parcours Inscription). Onglets juste sous le nom de la structure ; l'onglet ouvert est en ardoise, texte blanc ; choix gardé (`vps-onglet`). Pastilles d'état : ✓ (document dans le dossier), « envoyé » (jalon noté), « à faire ».
- En tête de l'onglet Suivi : alertes, frise des étapes, jalons, « Où en est-on » (`.fop > .tete`) ; dessous, Suivi et Nouvelle entrée (`.fop > .deux`). Téléphone et tablette (≤ 900 px) : Nouvelle entrée masquée, ouverte en pleine page par « + Nouvelle entrée » ; la ligne d'onglets défile jusqu'à l'onglet ouvert.
- `DOCSCLES.trier(fichiers)` (docs-cles.js) repère compte rendu et certificat dans le dossier par leur nom.

## Compte rendu et certificat (propositions.js, cr-word.js, pdf-ecran.js)
**Circuit** (validé avec Seb) : Remplir → Voir → Déposer → corriger et redéposer.
- Ligne d'état : « À faire », « Brouillon », « Déposé le jj/mm (vN) », « · modifié depuis », plus l'enregistrement du brouillon. Boutons : **Voir**, **Déposer**, **Dernière version** ; menu ⋯ « Repartir de la fiche » (avec confirmation).
- **Brouillon** : à chaque saisie sur l'appareil (localStorage `vps-brouillon-<fiche>|<genre>`), puis 3 s après dans le dossier de la structure (`brouillon-cr.json` / `brouillon-certificat.json`, seul fichier remplacé). À l'ouverture, le plus récent gagne ; à défaut, la proposition de Claude (`proposition-cr.json` / `proposition-certificat.json`, format de `proposerCR` / `proposerCert`), puis la fiche.
- **Voir** : PDF de la feuille affichée (`PDFECRAN`), sans rien déposer ; marche en démo et hors réseau.
- **Déposer** : Word (cr-word.js, pour retoucher le texte) + PDF de l'écran, dans le dossier de la structure ; nom simple puis « v2 », « v3 » (`nomVersion`, jamais d'écrasement) ; ligne « jj/mm/aa : Compte rendu déposé (vN) » en tête du Suivi.
- **Dernière version** : PDF de la version la plus haute du dossier, ouvert avec le compte de l'appli (`VPSDATA.ouvrirLocal`, utile quand le compte du téléphone est autre).
- Dossier de la structure : lien `DossierSP` de la fiche ; sans lien, `02 - ACCOMPAGNEMENTS/X- <année du primo contact>/<structure>` (`VPSDATA.anDossier`). Les pièces jointes le lisent aussi.

**Feuille à l'écran** (la référence du rendu) : logo VidéoPrev Santé, couleur ardoise `#2F3B4C` (clair `#EDF0F4`), cartes arrondies. Réglages en pastilles dans chaque section (non imprimés). Contacts découpés depuis la fiche par `coord()` (nom / fonction / tél. / mail, société pour le prestataire ; premier contact seulement, jamais la chaîne brute).
- Compte rendu : cartouche, cartes Interlocuteur · Chargé(e) de territoire · Prestataire, Demande et contexte, descriptif, points de vigilance (`CRWORD.VIGILANCES`), recommandations (matériel **calculé** depuis l'équipement coché salle par salle : `locaux[].equip {ecran, n, taille, support, box, pc, rj45}` → `CRWORD.totaux`, références modifiables `refs`, splitter / paramétrage `materiel`, `petit`, `travaux`), déroulé, suivi et frise, puis les salles à la fin (installation prévue, statut, photos par trois, observations).
- Certificat (rédigé après validation du devis, matériel **du devis** `materiel [{k, taille|variante, n, ref}]`) : cartouche, contact / prestataire / montant, « Le projet » avec la carte **Écrans** (nombre à financer), détails techniques, validation (signatures), suivi et historique ; page 2 : **charte d'engagement** (`charteHTML`, champs `adresse`, `representant`).

**PDF** (`PDFECRAN.fabriquer(feuille, {ajout, signature, note})`) : copie hors écran de la feuille en mode impression (`.feuille.impr` : sans réglages, boutons, champs vides ni libellés orphelins ; listes et zones de texte en texte ; `.no-impr` retiré), rendu par `lib/html2canvas.min.js`, découpé en A4 par `lib/jspdf.umd.min.js` en coupant entre deux blocs, pied de page et numéros ajoutés. Certificat : signature du référent centrée à la place de la mention « Signature », charte en page 2 (`.page2` = saut de page), définition de l'attestation en note de bas de première page. Le texte du PDF est une image.

**Word** (`CRWORD.fabriquer` / `fabriquerCert`, fabriqué dans la page, zip maison) : mêmes contenus, pour retoucher. Règles apprises : encarts = cellules de tableau (jamais de zones de texte, invisibles dans Word en ligne) avec fond arrondi ombré dessiné derrière (`fondArrondi`) ; hauteur estimée d'après le contenu (`hauteurContenu`) ; **jamais de marge latérale de cellule** (Word décale le tableau) : retraits portés par les paragraphes (`marger`) ; charte en seconde section avec son en-tête (logos VidéoPrev Santé et ARS).

**Images lues dans SharePoint, jamais dans le dépôt** : signature du référent (`config.signaturePath`, détourée par `signatureReferent`), logo ARS (`config.logoArsPath`). En démo : signature dessinée, cadre « Logo ARS ». Visuels du matériel : `visuels/*.png`, dessinés pour l'appli (`outils-visuels.py`, ardoise, accent bleu ardoise).

**Démarche de financement jointe** (`demarche.js`) : case « Joindre la démarche de financement » sous les boutons du compte rendu et du certificat (gardée dans le brouillon, `P.demarche`). Cochée : **Voir** télécharge aussi le PDF de la démarche ; **Déposer** le copie dans le dossier de la structure sous le nom fixe `VPS - Démarche de financement.pdf` (`VPSDATA.joindreFixe`, rien n'est écrit s'il y est déjà) et le note dans la ligne du Suivi ; le bouton « Copier l'encart pour le mail » met les 6 étapes dans le presse-papiers (HTML + texte). Le PDF modèle (2 pages, avec le contact du référent) est dans `00- MODELES APPLI/VPS-demarche-financement.pdf`, jamais dans le dépôt.

**Logos** (02/01/27) : dans tout document portant les deux logos, ARS un peu plus bas que VidéoPrev Santé (40 px / 46 px à l'écran ; Word 0,95 cm / 1,1 cm de haut), pour un poids égal.

## Photos depuis le téléphone
- Dans chaque salle, un bouton 📷 : « Prendre une photo » (`capture="environment"`), « Choisir dans la galerie » (`multiple`), « Photos du dossier » (lecture seule).
- `VPSDATA.deposerPhoto` : photo réduite à 2 500 px, déposée dans « Photos visite AAAA-MM-JJ » du dossier de la structure, au geste de l'utilisateur, jamais d'écrasement. Hors réseau : file IndexedDB `vps-photos`, renvoi au retour du réseau.

## Écritures SharePoint de l'appli (toutes au geste de l'utilisateur, jamais d'écrasement sauf le brouillon)
Fiche (champs modifiés + ligne datée en tête du Suivi), photos de visite, brouillons, Word et PDF déposés, copie de la démarche de financement (si la case est cochée). Rien d'autre.
- Charte (01/01/27) : présentée comme un courrier sur toute la page 2 (titre centré, texte en grand, « Fait à …, le … », signature en bas) ; en-tête de la charte : **logo ARS à gauche, logo VidéoPrev Santé au centre** (PDF et Word). Logo ARS officiel déposé par Seb dans `00- MODELES APPLI/logo-ars.png`.
