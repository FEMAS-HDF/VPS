# Charte de rendu des applis FEMAS (référence : Pilotage VPS et Facilitation)

Ce document suffit pour reproduire le même rendu dans une autre appli ou avec une autre IA.
- Les valeurs sont celles de `entete.css` (socle commun), de `carte.css` (carte) et des variables de couleur de `index.html` (charte VPS).
- Une nouvelle appli garde le socle commun et ne change que sa charte de couleurs (étapes, axe), ses titres, ses étapes et sa carte.
- Objectif : passer d'une appli à l'autre doit donner l'impression d'une seule et même appli.

## 1. Neutres communs (identiques dans toutes les applis)
| Variable | Clair | Sombre | Usage |
|---|---|---|---|
| `--bg` | #E9EBEE | #1A1C21 | fond de page |
| `--pan` | #FFFFFF | #25282E | panneaux |
| `--pan2` / `--soft` | #F6F7F9 / #EEF0F3 | #1F2227 / #2F333A | fonds doux, survols |
| `--ink` / `--mute` | #15171C / #30333D | #F4F5F7 / #D3D6DC | texte, texte secondaire |
| `--line` | #C2C6D0 | #444954 | filets |
| `--fil` | `color-mix(ink 22 %, line)` | idem | contour des champs et des groupes de boutons |
| `--glass` | dégradé #FFFFFF → #F6F7F9 | #292C33 → #212429 | fond des trois blocs de l'écran Carte |
| `--metal` | dégradé « métal » clair | dégradé « métal » sombre | bouton maison, boutons secondaires |

Polices :
- **Outfit**, graisse 300 pour les titres et 400 pour les boutons ;
- **Source Sans 3** pour le texte.

L'appli réserve la place de la barre de défilement (`html{scrollbar-gutter:stable}`), pour que les bords droits tombent au même pixel d'une appli à l'autre.

## 2. En-tête (une seule ligne, 54 px de haut)
- Fond dégradé : #F9FAFB → #EBEDF1 en clair, #2A2D34 → #212429 en sombre ; filet bas `--line` ; marges intérieures 0 20 px ; écart de 22 px entre les éléments.
- De gauche à droite :
  1. **Logo** : 38 × 32 px, cliquable, il ramène à l'accueil.
  2. **Bloc titre** : 170 px de large, à 10 px du logo. Titre en Outfit 300, 16 px, sur une ligne ; sous-titre en 11,5 px, coupé par des points de suspension s'il dépasse.
  3. **Maison** : rond de 36 px, fond `--metal`, filet `--line`. Au survol, anneau et halo de la couleur de l'axe. Elle tombe à 260 px du bord gauche dans toutes les applis.
  4. Si l'appli a plusieurs axes, **sélecteur d'axes** : groupe segmenté (voir § 4), axe actif en dégradé de la couleur de l'axe avec un trait de 2 px dessous.
  5. **Modules** : onglets en texte, Outfit 300, 14 px, couleur `--mute`, 54 px de haut, 20 px d'écart. L'onglet actif est en `--ink`, souligné de 2 px dans la couleur de l'axe, avec un léger halo. Séparateurs fins de 18 px de haut entre groupes d'onglets.
  6. **Ambiance**, poussée à droite : mot « Ambiance » en 12 px, puis un soleil et une lune (pictos de 15 px dans des ronds de 26 px).
  7. **Bouton d'action principal** (« Nouvel accompagnement », « Nouvelle sollicitation ») : pilule de 30 px de haut, Outfit 400, 12,5 px, fond de la couleur de l'axe avec un reflet, halo doux.
- Jamais sur deux lignes sur ordinateur.
  - Sous 1 560 px : on masque le mot « Ambiance » et les séparateurs.
  - Sous 1 420 px : les onglets passent à 13,5 px et 12 px d'écart.
  - Sous 1 310 px : 13 px et 10 px d'écart.
  - En dernier recours, les onglets défilent.

## 3. Étapes du processus (« jalons détachés »)
- Chevrons de 36 px de haut, pointe de 11 px, chevauchement de 1 px. Le premier est droit à gauche.
- Contour fin (1 px) de la couleur de l'étape mêlée à `--line`.
- Fond : **dégradé lumineux qui part de la gauche** (`radial-gradient(90% 160% at 0 50%, couleur 26 %, transparent 85%)` sur `--pan`). **Jamais d'aplat.**
- Compteur à gauche dans un **hexagone** de 27 × 24 px : contour de la couleur, fond très clair.
- Toutes les étapes retenues (cas par défaut) : rendu léger ci-dessus. Une étape isolée par un clic : contour plein, fond à 34 %, et les autres étapes s'estompent (opacité 0,5).

## 4. Filtres, sorties, recherche
- **Groupe segmenté** (sorties Terminé, Pépinière… ; axes) : contour `--fil` de 1 px, coins de 8 px, boutons de 34 px en Outfit 400, 13 px, séparés par un filet. Bouton actif : fond sombre neutre (#2A2E36 en clair, #C9CED6 en sombre), texte inversé.
- **Bouton Filtres** : 36 px (32 px dans l'en-tête de la liste), coins de 8 px, contour `--fil`. Sur l'écran Carte, il est placé **à droite du nombre de fiches**, en haut du bloc de droite ; son menu s'ouvre vers la gauche.
- **Recherche** : champ « Rechercher » de 150 px, 36 px de haut, coins de 8 px, **sur la ligne des étapes, à droite**. Cette ligne ne passe jamais à la ligne sur ordinateur : la recherche rétrécit jusqu'à 90 px, puis les étapes se resserrent.

## 5. Écran Carte : trois blocs
- Grille : **trois tiers égaux par défaut** (gauche | carte | droite), 12 px d'écart, pleine hauteur sous la barre des étapes. Marges de page 0 22 px 22 px.
- **Largeurs réglables** : deux poignées invisibles dans les espaces entre les blocs. Un trait apparaît au survol ; on glisse pour élargir ou rétrécir le bloc de gauche ou de droite, et la carte prend le reste. Minimum 240 px sur les côtés, 360 px pour la carte. Les largeurs sont gardées dans le navigateur ; un double-clic sur une poignée revient aux tiers. Module commun aux applis : `colonnes.js` + `colonnes.css` (objet `BLOCS`), même fichier dans chaque appli.
- Les trois blocs : fond `--glass`, filet `--line`, coins de 14 px.
- **Bloc de gauche, compteur territorial** :
  - 18 px de marge ;
  - titre de la région en Outfit 300, 21 px ;
  - résumé en 13,5 px : nombre de fiches, relances (chiffre rouge cliquable), alertes (cliquable), structures éligibles sans fiche ;
  - tableau des départements : en-tête de 32 px (texte de 12 px, `--mute`), **lignes de 34 px** (7 px en haut et en bas, interligne 1,42, 13,5 px, graisse 400, `--ink`), filet `--line` sous chaque ligne. Au survol, la ligne s'éclaire ; au clic, l'écran zoome sur le département et filtre.
- **Bloc central, la carte** :
  - fond en dégradé radial (#FFFFFF → #EFF1F4 → #E1E4E9 en clair, #33373F → #25282E → #1C1E23 en sombre) ;
  - communes en voile blanc translucide (65 % en clair, 4,5 % en sombre), limites très fines et à moitié transparentes, nettes seulement au zoom ;
  - contours de départements fins et foncés (#3E4754) en clair, gris-bleu (#A3B2CC) avec une légère lueur en sombre ;
  - noms des départements en Outfit 300, discrets.
- **Bloc de droite, la liste** :
  - titre « n fiches » en Outfit 300, 21 px, avec le bouton Filtres à droite ;
  - fiches espacées de 8 px, 10 px de marge haute et basse, coins de 12 px, filet coloré à gauche ;
  - nom en Source Sans ; étape et relance alignées à droite ; une alerte s'affiche en rouge sous la ligne (« ⚠ Devis sans attestation »).

## 6. Marqueurs, fond et légende de la carte
- **Écrans tactiles** (`CARTE.tactile`) : un doigt fait toujours défiler la page (touch-action pan-y), deux doigts déplacent et zooment la carte ; un doigt qui glisse horizontalement sur la carte affiche 1,4 s « Utilisez deux doigts pour déplacer la carte » (voile sombre). Le tap sur un point ouvre toujours la fiche. Vaut pour les trois cartes.
- **Légende** : bandeau arrondi en bas à gauche de la carte. Elle ne couvre **jamais** la carte : `CARTE.reserverLegende(boîte)` mesure sa hauteur et le SVG s'arrête 18 px au-dessus (`--mleg-h`, carte.css). Vaut pour Carte, Installations et Prestataires.
- **Vue Installations** : carré arrondi (`CARTE.marqueurInstall`, 8,6 px, coins 2 px, halo carré), coloré par niveau d'usage (Actif, Ralenti, Inactif, Jamais utilisé, Sans compte, Non contrôlé) ; une installation pas encore Terminé est un carré creux gris. Légende en carrés (`carre:true`). Le carré signifie toujours « installation VPS », le rond « fiche d'accompagnement ». Les niveaux d'usage (avec « Carences ») remplacent les étapes dans la barre du haut, en groupe segmenté.
- **Option « n installations VPS »** (case dans la légende de la carte principale, mémorisée `vps-inst`) : ajoute en petits carrés verts néon les fiches installées absentes de la sélection, sans distinguer l'usage.
- **Marqueur d'une fiche** :
  - rond de 4,6 px de rayon, de la couleur de l'étape, avec un filet fin (0,8 px) de la même couleur assombrie, une ombre légère et un halo de 7,5 px à 20 % (pas de cerclage blanc) ;
  - au survol ou à la sélection : agrandi de 35 %, halo à 38 %, contour `--ink` ;
  - **pastille rouge** en haut à droite si la fiche a une relance en retard ou une alerte.
- **Structures éligibles en fond** :
  - MSP (rond) et centres de santé (losange) de la région, d'après `structures.json` (FINESS, données publiques) ;
  - gris discret (#7F8997 à 50 % en clair, #A3ACB9 en sombre) ;
  - celles qui ont déjà une fiche (même numéro FINESS) ne sont pas dessinées ;
  - bulle au survol : nom, type, commune, « pas encore dans VPS ».
- **Étiquettes en bordure** : quand 14 fiches ou moins sont visibles, leur nom est posé au bord de la carte et relié au marqueur par un trait de la couleur de l'étape.
- **Légende** : en bas à gauche, pastille arrondie semi-transparente, 12 px. Elle donne les couleurs des étapes, la pastille rouge « alerte », et un interrupteur « n éligibles sans fiche » ; ce choix est gardé dans le navigateur.
- **Éclairage au survol** : seule la commune d'une fiche s'éclaire (vert translucide, contour vert) ; un département ne s'éclaire que depuis sa ligne du compteur territorial.

## 7. Couleurs : une couleur = un sens
- La couleur des étapes et de l'axe est propre à chaque appli (charte VPS : `--s1` à `--s6`, vert néon `--neon` pour l'axe Accompagnement, bleu `--s4` pour l'axe Contenus).
- La couleur sert à signaler : contour, dégradé, halo, trait. Jamais un aplat sur un bouton.
- Le rouge `--red` est réservé aux retards, alertes et refus.

## 8. Tablette et téléphone
Voir `responsive.css` :
- tablette jusqu'à 1 100 px : en-tête sur deux lignes avec les onglets qui défilent, fiche sur une colonne ;
- téléphone jusqu'à 700 px : la carte d'abord, puis la liste, puis le compteur ; kanban à une colonne à faire glisser ; bouton d'action réduit à un rond « + ».

## 9. Contrôle
- `python3 tests/verif.py` vérifie trois tailles d'écran et deux ambiances.
- Pour comparer deux applis au pixel, mesurer avec Playwright la position (`getBoundingClientRect`) du logo, du titre, de la maison, des boutons de droite, de la recherche et des trois blocs, à 1 280, 1 366, 1 440 et 1 600 px de large.
