# Prompt modèle : un CRM de pilotage FEMAS, de la structure aux indicateurs

> Ce document décrit le CRM « Pilotage VPS » (VidéoPrev Santé, FEMAS HDF, décembre 2026) : sa structure, ses processus, sa charte graphique et sa logique d'indicateurs.
>
> **Usage** : colle-le en tête d'une nouvelle discussion (ou dépose-le dans le projet), puis décris ton nouveau projet à la section 10. Claude reprend la méthode et la charte, et adapte les données, le processus et les indicateurs.
>
> Référence vivante : https://apps.femas-hdf.fr/VPS/ (dépôt `femas-hdf/VPS`), docs `claude/modele-applis-femas.md` (mise en production) et `claude/appli-vps-web.md` (projet VPS).

---

## 1. Ce qu'est l'outil, en une phrase

Une **page web sans serveur** qui sert de CRM de suivi. Elle lit et écrit une **liste SharePoint** (la seule source de vérité) avec le compte Microsoft 365 de la personne connectée. Elle donne trois choses :

- **suivre** chaque dossier : une fiche, un parcours, des jalons, un journal ;
- **piloter** le portefeuille : une carte, un tableau, un kanban, les relances ;
- **rendre compte** : des indicateurs définis, cliquables et comparables d'une année à l'autre.

### Principes non négociables

1. **Les données restent dans Microsoft 365.** L'appli n'a ni base ni serveur. Il n'y a jamais de donnée réelle ni de secret dans le dépôt GitHub, qui est public.
2. **Les droits sont ceux de SharePoint.** L'appli n'en ajoute aucun. Seuls les comptes @femas-hdf.fr sont acceptés.
3. **Le journal est humain.** C'est celui de la personne qui suit le dossier : sobre, factuel, daté, sans trace de l'outil ni de Claude.
4. **Chaque chiffre a une définition écrite** et mène à la liste des dossiers qui le composent.
5. **Pas d'usine à gaz.** Aucun coût et aucun token à l'usage. Claude ne sert qu'à faire évoluer le code et, sur demande, à mettre à jour des fiches.

---

## 2. Architecture technique (à reprendre telle quelle)

| Brique | Choix |
|---|---|
| Données | Liste(s) SharePoint du site du projet, avec l'historique des versions actif |
| Connexion | Entra ID : une inscription d'application monopage (SPA) par appli, MSAL 2.39 embarqué, Graph délégué `User.Read` + `Sites.ReadWrite.All`, consentement administrateur |
| Code | Organisation GitHub `femas-hdf`, un dépôt par appli |
| Hébergement | GitHub Pages, à l'adresse `https://apps.femas-hdf.fr/<Dépôt>/` |
| Sécurité | CSP (seuls `graph.microsoft.com` et `login.microsoftonline.com` sont joignables), échappement de tout texte venu des données, seuls les liens `https://` sont cliquables |
| Publication | `publier.sh` : écrit `version.json`, ajoute `?v=` aux scripts, puis pousse |
| Mise à jour | L'appli vérifie `version.json` au chargement, chaque minute et au retour sur la fenêtre. Elle se recharge seule si rien n'est en cours de saisie ; sinon elle affiche un bandeau « Recharger ». |
| Installation | Manifeste + icônes : installable sur le bureau, comme une application |
| Essais | Mode `?demo` avec données fictives, Playwright avec un faux Graph et un faux MSAL, `node --check` avant toute publication |

Fichiers types : `index.html` (interface, styles, graphiques), `config.js` (identifiants publics), `donnees.js` (connexion, lecture paginée, conversion des champs, écritures), un module par axe secondaire (ex. `editorial.js`, `prestataires.js`), `demo/*.json`, `manifest.webmanifest`, `README.md`.

### Écritures

- Seuls les champs modifiés sont écrits, après un récapitulatif « avant → après ». Les dates sont écrites à midi UTC.
- Le journal est relu juste avant d'insérer une ligne. Une modification est refusée si le champ a changé ailleurs entre-temps.
- Une confirmation est demandée pour les changements lourds : sortie du pipeline, suppression.
- Les listes en **lecture seule** (ex. tableau d'un autre service) ne sont lues qu'en GET, jamais écrites.

---

## 3. Modèle de données

### 3.1 La fiche (un élément de liste = un dossier suivi)

| Famille | Champs (exemple VPS) | Rôle |
|---|---|---|
| Identité | Nom, type de structure, identifiant (FINESS ou RPPS), contact principal, interlocuteur institutionnel (chargé ARS) | savoir de qui on parle |
| Localisation | Adresse, CP, commune, département, latitude/longitude, précision (adresse ou commune approx.) | carte, territoires |
| Processus | **Parcours** (choix), **Étape** (choix ordonné), **Jalons** (une date par jalon) | où en est le dossier |
| Pilotage | **Qui a la main** (Moi / Structure / Prestataire / Financeur), **Actions ouvertes** (une ligne par point en suspens), **Prochaine relance** (seulement pour un engagement réel), date du dernier contrôle approfondi | quoi faire, qui attend qui |
| Économie | Nombre d'unités (écrans), montant du devis, prestataire | coût, volume |
| Usage | Niveau d'usage constaté et date du dernier contrôle | le dossier vit-il après la mise en service ? |
| Mémoire | **Suivi** (journal multiligne), années d'activité (choix multiple), lien vers le dossier SharePoint | historique, rapport annuel |

### 3.2 Listes satellites

- **Lieux** (une ligne par adresse de diffusion, rattachée par n° de fiche) : pour les dossiers multisites.
- **Partenaires** (ex. prestataires) : rattachés aux fiches par le nom ou des alias, sans double saisie.
- **Référentiel en lecture seule** d'un autre service (ex. comité éditorial) : sert un second axe de pilotage.

### 3.3 Le journal (Suivi)

- Une ligne par événement, **en tête** : `jj/mm/aa : texte`. Un événement plus ancien s'insère à sa date.
- Pictogrammes en début de texte, rendus en icônes : `✉` mail, `☎` appel, `🤝` rendez-vous, `🚗` déplacement, `⚠` vigilance.
- La date du dernier échange est toujours **calculée** à partir de la première ligne datée. Elle n'est jamais saisie.
- On n'efface jamais l'historique. Une ligne peut être modifiée depuis la fiche (ex. erreur d'icône).

---

## 4. Processus

### 4.1 Un pipeline par étapes, plusieurs parcours

- **Étapes actives** (ordonnées) : 1 Projet → 2 Accompagnement → 3 Avis technique → 4 Financement → 5 Mise en œuvre.
- **Sorties** : Terminé, Pépinière, Sans suite, Hors Région.
- **Parcours** : chaque parcours a sa propre liste de jalons et n'utilise que certaines étapes. Exemples :
  - le parcours « Financé » passe par les 5 étapes, avec 11 jalons (Primo contact → Visio → Visite → CR → Devis → Attestation → Dépôt du dossier de financement → Convention → Installation → Prise en main → Intégration à la communauté) ;
  - le parcours « Inscription » n'a que 5 jalons et ne passe jamais par les étapes 3 et 4. Le kanban refuse ce déplacement.

### 4.2 Les jalons pilotent l'étape

- Chaque jalon appartient à une étape. **L'étape proposée = l'étape du jalon le plus avancé.**
- Dater un jalon **propose** le changement d'étape, sans l'imposer.
- Une sortie (Pépinière, Sans suite) n'est faite que sur une demande explicite, avec confirmation.
- Les jalons s'affichent en **frise « métro »** sur la fiche et sur la carte : stations pleines ou vides, « k sur n ».

### 4.3 Relances : « qui a la main »

- **Moi** = une action à faire par moi. Elle va dans Actions ouvertes ; ce n'est pas une relance.
- **Structure / Prestataire / Financeur** = on attend un retour.
- **À relancer** = quelqu'un d'autre a la main et il n'y a pas eu d'échange depuis plus de **N semaines** (VPS : 6). Une date de relance réelle prime sur ce seuil.
- On ne pré-remplit jamais une date de relance.

### 4.4 Actions ouvertes et vigilance

- Une ligne par point en suspens qui survit au journal. On la supprime quand le point est réglé ; la trace reste dans le Suivi.
- Une ligne qui commence par `⚠` est un **point de vigilance**. Il est rappelé à chaque interaction sur la fiche jusqu'à ce qu'il soit traité.

### 4.5 Second pipeline : après la mise en service

- Une vue **Installations** ne suit que les dossiers mis en service, avec un **niveau d'usage** constaté : Actif (< 90 j), Ralenti (90 j à 1 an), Inactif (> 1 an), Jamais utilisé, Sans compte, Non contrôlé.
- Les « carences d'usage » (Ralenti à Sans compte) sont une liste d'action en soi.

### 4.6 Trois niveaux de mise à jour (quand Claude intervient)

- **A. Contrôle de masse**, une fois, sur toute la liste : doublons, cohérence étape/jalons, années, dates aberrantes. Le résultat est soumis à validation, puis appliqué en bloc.
- **B. MAJ profonde**, fiche par fiche : on reprend tous les mails, documents et contacts. À la fin, on date le « contrôle approfondi ».
- **C. MAJ courante** : un message qui commence par « MAJ » + le nom du dossier. C'est l'événement dicté, plus les mails postérieurs au dernier contrôle.
- Sans le mot « MAJ », rien n'est écrit sans accord. La réponse prend la forme d'une liste « Champ : avant → après ».

---

## 5. Interface

### 5.1 En-tête (toujours visible, ancré)

`[logo] Titre de l'outil · n fiches` | `[⌂ maison]` | `[Axe 1 | Axe 2]` | `[modules de l'axe]` … `[Ambiance clair/sombre]`

- **Axes** : un sélecteur segmenté en haut (ex. « Accompagnement » et « Contenus éditoriaux »). Chaque axe a sa couleur dominante et ses propres modules.
- **Maison** : elle ramène à l'accueil **de l'axe en cours** (filtres remis à zéro). Son anneau prend la couleur de l'axe.
- **Changer d'axe** ramène au dernier module consulté dans cet axe.
- Le module actif est surligné dans la couleur de l'axe.

### 5.2 Modules de l'axe principal

| Module | Contenu |
|---|---|
| **Carte** | Fiches sur la carte de la région, colorées par étape, avec une bulle de survol et un zoom animé. Filtres en panneau (étape, parcours, type, qui a la main, relance, département, année, usage) et recherche. |
| **Tableau** | Une ligne par fiche, colonnes triables, export. |
| **Kanban** | Colonnes par étape, avec le compte par colonne. Glisser-déposer contrôlé par le parcours. Sélecteur de parcours. Bouton « Afficher / Masquer les clos ». Carte : nom, sous-titre, qui a la main, pastille de relance, dernière ligne du journal. |
| **Installations** | Le second pipeline : usage réel des équipes équipées. |
| **Partenaires** | Carte des prestataires, aires d'influence, historique des installations, recherche de proximité. |
| **Indicateurs** | Le pilotage courant et le rapport annuel (section 7). |
| **Fiche** | Volet latéral ou plein écran : identité, frise des jalons, qui a la main, actions ouvertes, journal (ajouter ou modifier une ligne), pièces jointes du dossier SharePoint, lieux. |

### 5.3 Modules de l'axe secondaire (ex. contenus, lecture seule)

- **Indicateurs** et **Suivi** sur deux pages distinctes.
- Des **onglets de vision** en tête : « Tous » (cumul, en premier et par défaut), puis une vision par type d'objet (ex. Vidéos, Affiches).
- Les onglets, le sélecteur d'année et les filtres restent **collés en haut au défilement**.
- **Changer d'onglet ou d'année garde la position de défilement** : on reste au même bloc.
- Lecture « en direct » avec l'heure affichée, un bouton « Actualiser » et une relecture automatique au bout de 15 minutes.

---

## 6. Charte graphique

### 6.1 Typographie

- **Outfit** (300 à 500) pour les titres, les chiffres et les boutons. Les grands chiffres sont en Outfit léger.
- **Source Sans 3** pour le texte courant, les légendes et les sous-titres (`--mute`).
- Une police d'icônes embarquée (`icones.woff2`), sans CDN.
- Les titres de sections sont en casse de phrase, sans majuscules décoratives.

### 6.2 Palette (variables CSS, en `light-dark(clair, sombre)`)

| Variable | Clair | Sombre | Usage |
|---|---|---|---|
| `--bg` | #E6E9ED | #16181C | fond de page (noir adouci le 30/12/26) |
| `--pan` / `--pan2` / `--soft` | #FFFFFF / #F8F9FB / #F1F3F6 | #1F2227 / #1B1D22 / #282B31 | panneaux, cartes, fonds doux |
| `--ink` / `--mute` | #0B0C0E / #4A515B | #EDEFF2 / #A9AFB8 | texte, texte secondaire (plus contrasté) |
| `--line` / `--line2` | #CBD0D8 / #C4CAD2 | #363A42 / #464B54 | filets |
| `--neon` | #46C21A | #7CFF2E | vert signature, axe principal |
| `--s1` | #0C9E9A | #22E0D2 | cyan : étape 1, Pépinière |
| `--s2` / `--s6` | #62B312 | #8FEA2A | vert : étape 2, Terminé, validé |
| `--s3` / `--s5` | #E9A60C | #F9B315 | ambre : étape 3, Mise en œuvre, en cours |
| `--s4` | #1F5FE0 | #4C86FF | bleu : étape 4, axe secondaire |
| `--sS` / `--sH` | #9AA1A9 / #8E979F | #5A626C / #AEB6BF | gris : Sans suite, Hors Région, totaux |
| `--red` | #A63A2E | #C8604B | refus, retard, alerte |

Le mode **Ambiance** (clair ou sombre) bascule tout par `light-dark()`. Le sombre est l'ambiance « néon » : lueurs plus marquées.

### 6.3 Règles de couleur (le cœur de la cohérence)

1. **Une couleur = un sens**, partout : la même étape a la même couleur sur la carte, dans le kanban, sur la fiche et dans les graphiques.
2. **Axe** : chaque axe a sa dominante. Elle colore le bouton d'axe, le module actif et l'anneau de la maison. Exemple : Accompagnement en vert, Contenus en bleu.
3. **Vision** (onglets d'un même axe) : une couleur par vision (Tous = bleu, Vidéos = vert, Affiches = cyan). Elle donne un **halo et un liseré** autour des cartes et des compteurs, et colore les titres des blocs. **Le nom de la vision n'est écrit qu'une fois**, en étiquette après les titres de section (« Évolutions », « Détail »), jamais répété dans chaque tuile.
4. **Statuts dans les indicateurs** :
   - couleur de la vision = validé ou positif ;
   - **gris = volume total** ;
   - **ambre = en cours** ;
   - **rouge = refusé ou en retard** ;
   - gris clair = retrait ou sans statut.
5. Une couleur de vision ne doit jamais se confondre avec une couleur de statut à l'écran. Si c'est le cas, c'est le total qui passe en gris.

### 6.3 bis Rendu (affiné le 30/12/26, inspiré de Facilitation)

- En clair : carte blanche posée sur un fond gris, avec une ombre portée sous la région ; panneaux à ombre douce ; contours de départements foncés.
- En sombre : noir adouci, lueurs plus discrètes.
- Cartes du kanban teintées de la couleur de leur étape (dégradé léger, filet fin) ; étapes actives en teinte claire plutôt qu'en aplat saturé.
- Carte : compteur territorial à gauche (fiches, écrans, relances par département, chiffre rouge cliquable) ; éclairage du département et de la commune au survol (sur la carte, dans la liste ou dans le compteur) ; noms des départements ; étiquettes posées en bordure et reliées à leur épingle quand 14 fiches ou moins sont visibles.

### 6.4 Composants

- **Tuile d'indicateur** : grand chiffre, libellé, sous-titre muet, filet de couleur en haut (`--c`). La tuile est entièrement cliquable et mène à la liste des dossiers. Une tuile « éteinte » affiche « — » avec la raison.
- **Panneaux** : coins arrondis (12 px), filet `--line`, ombre douce ; en vision, halo de la couleur de la vision.
- **Barres horizontales** (« hb ») : libellé | barre colorée | chiffre. Chaque ligne est cliquable.
- **Graphiques SVG maison** (`gLines`, `gBars`), sans bibliothèque : courbes épaisses (3 px) aux extrémités arrondies, points creux, l'année en cours mise en avant par une bande verticale et des valeurs affichées, lueur (`filter glw`), légende sous le graphique. Les années sans donnée ne sont pas tracées.
- **Étiquettes, pastilles et badges** : pilule à fond teinté de la couleur, texte en capitales espacées, petite taille (9,5 px).
- **Boutons segmentés** pour les axes, les modules, les années et les onglets : l'état actif est rempli de la couleur dominante.
- **Frise métro** des jalons.
- **Volet latéral** de liste ou de fiche, avec « ← Liste », « Fermer » et Échap.

---

## 7. Indicateurs : la doctrine

### 7.1 Règles

1. **Chaque indicateur a une définition écrite**, visible au survol et dans le panneau de détail : de quoi il s'agit, quel champ, quelle date, quel périmètre (ex. « hors région exclus »).
2. **Chaque indicateur a une nature**, affichée sur la tuile :
   - **dans l'année** : effectif de l'année choisie seulement ;
   - **cumul** : depuis le début, au 31/12 de l'année choisie ;
   - **photo du jour** : état aujourd'hui ; il ne dépend pas de l'année et n'est affiché que pour l'année en cours.
3. **Un sélecteur d'année** (« Toutes années » + chaque année, y compris **l'année à venir** dès qu'elle approche) pilote toute la page.
4. **Tout chiffre est cliquable** et ouvre la liste des dossiers concernés, avec la date qui les fait compter.
5. **Un indicateur non attendu est éteint, pas faux.** Exemple : « plateforme ouverte en mai 2024 », « parcours Inscription depuis 2026 ».
6. **Les indicateurs dérivent des jalons datés**, jamais d'un compteur saisi à la main. Le rapport annuel se reconstruit donc à tout moment.
7. **Trame commune entre visions** : mêmes tuiles, dans le même ordre, mêmes graphiques au même endroit, mêmes premiers blocs de détail. Les blocs propres à une vision viennent seulement après.
8. **Distinguer pilotage et compte rendu** :
   - le **pilotage courant** sert à agir aujourd'hui (fiches en cours, relances en retard, main chez moi, unités déployées) ;
   - le **rapport annuel** sert à rendre compte (activité, résultats, délais, coûts, usage).

### 7.2 Structure d'une page d'indicateurs

1. **Tuiles** (8 au maximum par ligne de lecture) : volume, résultat positif, taux, en cours, échecs, cas à part, action à mener, diversité (ex. éditeurs).
2. **Évolutions** : par année (total en gris, positif dans la couleur de la vision, en cours en ambre, refusés en rouge), taux par année, puis activité mois par mois (12 derniers mois, ou les mois de l'année choisie).
3. **Détail** : répartition par statut, par autorisation ou condition, par année, par acteur principal, par thème ; puis les blocs propres à la vision.
4. **Qualitatif** : motifs de sortie, écarts (ex. « écart entre avis et décision finale », par motif).

### 7.3 Catalogue VPS (exemple de référence)

**Pilotage courant** : fiches en cours, relances en retard, main chez moi, écrans déployés.

**Rapport annuel (accord-cadre avec le financeur)** :

| Indicateur | Nature | Définition |
|---|---|---|
| Équipes accompagnées | année | parcours Financé, au moins une visio ou une visite, activité dans l'année |
| Inscriptions spontanées | année | parcours Inscription actives dans l'année (éteint avant 2026) |
| Nouvelles demandes | année | jalon Primo contact daté de l'année |
| En file active | photo | étapes Projet à Mise en œuvre aujourd'hui |
| Visios, visites, CR, attestations, dépôts de dossier | année | jalon correspondant daté de l'année |
| Équipes mises en service | année | date d'installation (sinon prise en main pour un Terminé) |
| Écrans mis en service | année | somme des écrans des équipes mises en service |
| Comptes ouverts | année | première date entre prise en main et ouverture des droits |
| Équipes avec un compte | cumul | compte ouvert au plus tard le 31/12 |
| Équipes Terminé actives | photo | usage « Actif » / total Terminé |
| Demandes hors région | année | Hors Région avec un primo contact daté de l'année |

**Blocs d'analyse** : activité mois par mois, parcours et sorties, délais du parcours (médiane de l'année et toutes années, entre jalons), coût par unité (nuage de points autour du forfait), déplacements (trajets et km), usage réel des équipes équipées, qualitatif des sorties.

**Axe contenus (lecture seule)** : total, validés, taux de validation, en cours, refusés, retraits ou sans statut, autorisations à demander, éditeurs ; par année, taux, par mois ; détail par statut, autorisations, année, éditeurs, thèmes ; puis les blocs propres (avis du comité, écart avis/décision, mises en ligne, droits qui expirent dans 6 mois ; formats, état détaillé).

### 7.4 Méthode pour définir les indicateurs d'un nouveau projet

1. Partir des **questions du financeur ou du rapport annuel** : que faut-il pouvoir dire au 31/12 ?
2. Pour chaque question, désigner **le jalon daté** qui fait foi. S'il n'existe pas, il faut créer le jalon, pas un compteur.
3. Donner à chaque indicateur sa **nature** (année, cumul ou photo), sa **définition** en une phrase, son **périmètre** et sa **date de début de validité**.
4. Classer en **pilotage courant** ou **rapport annuel**.
5. Choisir la **couleur selon le sens** (positif, en cours, échec, volume), jamais selon la place à l'écran.
6. Vérifier que chaque chiffre **mène à une liste**, et qu'en cliquant on retrouve exactement le même nombre.

---

## 8. Règles de travail avec Claude

- Réponses courtes. Les changements sont présentés en « Champ : avant → après ».
- Sans le mot « MAJ », rien n'est écrit sans accord. On demande avant une sortie de pipeline ou un cas ambigu.
- On relit la fiche avant d'écrire. On ajoute toujours une ligne datée en tête du Suivi, sans effacer l'historique.
- Aucune trace de Claude dans le Suivi : elles vont dans un journal du projet (doc `claude/journal-…`).
- Seul le compte de la structure (Fédération) est utilisé, jamais un compte personnel. Aucun mot de passe tapé par Claude.
- Une liste d'un autre service est en lecture seule (GET uniquement).
- On teste en local (démo + faux Graph), puis on publie avec `publier.sh` et on vérifie en ligne.
- Les règles métier sont consignées au fil de l'eau dans un doc de consignes du projet (`claude/consignes-…`).

---

## 9. Ce qu'il faut adapter pour un nouveau projet

| À garder tel quel | À redéfinir |
|---|---|
| Architecture, sécurité, publication, mise à jour automatique | Nom de l'outil, axes et modules |
| Fiche + journal + qui a la main + actions ouvertes + vigilance | Champs d'identité, types de structures, partenaires |
| Pipeline par étapes, jalons qui pilotent l'étape, sorties | **Les étapes, les parcours, les jalons et leur correspondance** |
| Charte (polices, palette, règles de couleur, composants) | Couleur de chaque étape et de chaque axe (même logique) |
| Doctrine des indicateurs (section 7.1) | **Le catalogue d'indicateurs** et leurs définitions |
| Mode démo, tests, versionnage | Seuil de relance, niveaux d'usage ou de résultat |

---

## 10. À remplir pour démarrer

```
Nouveau projet : <nom>
Objet suivi (une fiche = …) : <ex. une équipe, un projet, une personne, un événement>
Parcours : <liste, et ce qui les distingue>
Étapes : <liste ordonnée + sorties>
Jalons par parcours : <nom → étape>
Acteurs « qui a la main » : <Moi / … >
Seuil de relance : <n semaines>
Second axe éventuel : <source, lecture seule ou non>
Questions du rapport annuel / du financeur : <liste>
Indicateurs de pilotage courant souhaités : <liste>
Liste SharePoint et site : <adresse, ou à créer>
Maquette existante : <lien d'artefact, ou à créer>
```

**Consigne à Claude** : lis ce document, puis :

1. propose le modèle de données (champs, types, noms internes) et la correspondance jalons → étapes ;
2. propose le catalogue d'indicateurs, au format de la section 7.3 (nature, définition, jalon qui fait foi), séparé entre pilotage courant et rapport annuel ;
3. propose l'attribution des couleurs selon la section 6.3 ;
4. liste ce que je dois faire moi-même (SharePoint, Entra, GitHub).

Réponses courtes. Aucune donnée réelle dans GitHub. Rien n'est écrit dans une liste sans mon accord.
