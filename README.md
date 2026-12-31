# Pilotage VPS — FEMAS Hauts-de-France

CRM du projet VidéoPrev Santé (VPS) : suivi des accompagnements des équipes de soins, installations, prestataires, indicateurs, et pilotage des contenus éditoriaux (vidéos du comité et affiches).

- En ligne : https://apps.femas-hdf.fr/VPS/ (GitHub Pages, dépôt `FEMAS-HDF/VPS`).
- Démonstration (données fictives, sans connexion ni écriture) : ajouter `?demo` à l'adresse.
- Pour reprendre le code (humain ou IA) : lire **`AGENTS.md`** en premier.

## Ce que fait l'appli
| Axe | Écrans | Données |
|---|---|---|
| Accompagnement | Carte (compteur territorial, structures éligibles en fond, marqueurs ronds, légende, alertes, éclairage au survol), Tableau, Kanban, Installations (usage réel), Prestataires, Indicateurs (pilotage courant et rapport annuel), Fiche (jalons, Suivi, actions, documents, lieux) | liste « Suivi accompagnements VPS » (lecture et écriture), « Lieux de diffusion VPS », « Prestataires VPS » |
| Contenus éditoriaux | Indicateurs (Tous les médias, Vidéos, Affiches), Suivi des contenus (kanban) | « TB COMITE-EDITORIAL » et « Bibliothèque Affiche », **lecture seule** |

Saisie depuis la fiche :
- ajout ou modification d'une ligne datée du Suivi ;
- changement d'étape, dates des jalons, qui a la main, actions ouvertes et autres champs.

Seuls les champs modifiés sont écrits, après relecture de la fiche.

## Où sont les données
- Tout reste dans SharePoint (site VPS-shp), avec l'historique des versions activé sur les listes. Rien n'est copié ailleurs, rien n'est stocké dans ce dépôt public.
- Chacun ne voit et ne modifie que ce que ses droits SharePoint permettent. L'appli n'ajoute aucun droit.
- Détail des listes et des champs : `docs/donnees.md`.

## Sécurité
- Connexion Microsoft Entra ID, application « Suivi accompagnements VPS ». Seuls les comptes @femas-hdf.fr sont acceptés. Droits Graph délégués : `User.Read` et `Sites.ReadWrite.All`.
- CSP : l'appli ne joint que Microsoft Graph et la connexion Microsoft. Les polices Google sont tolérées.
- Tout texte venant des données est échappé. Seuls les liens `https://` sont ouverts.
- Les identifiants de `config.js` ne sont pas des secrets.

## Fichiers
Voir la carte détaillée dans `AGENTS.md`. Essentiel :
- `index.html` : interface ;
- `responsive.css` : tablette et téléphone ;
- `config.js` : identifiants ;
- `donnees.js` : Graph et conversion des champs ;
- `editorial.js` : axe Contenus ;
- `prestataires.js` : volet Prestataires ;
- `demo/` : données fictives ;
- `docs/` : documentation de référence ;
- `tests/` : contrôle automatique.

## Essayer et publier
- `python3 -m http.server 5173`, puis http://localhost:5173/?demo
- Contrôle : `node --check *.js` et `python3 tests/verif.py`
- Publication : `./publier.sh "message"`. Les navigateurs ouverts se rechargent seuls dans la minute.

## Documentation
- `AGENTS.md` : consignes de travail, règles absolues, conventions et pièges.
- `docs/donnees.md` : listes SharePoint, champs, parcours et jalons.
- `docs/modele-crm.md` : structure, processus et doctrine des indicateurs. C'est aussi le modèle à suivre pour une nouvelle appli FEMAS.
- `docs/charte-rendu.md` : le rendu au pixel (neutres, en-tête, étapes, filtres, trois blocs, carte, légende), à reproduire tel quel dans toute appli FEMAS.
