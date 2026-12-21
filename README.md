# Suivi des accompagnements VPS — la FEMAS HDF

Appli web du suivi VidéoPrev Santé. Elle affiche les fiches de la liste SharePoint
« Suivi accompagnements VPS » (site VPS-shp), avec la carte, le tableau et la fiche complète de la maquette.

**Version 2 : lecture et saisie.** L'appli lit et écrit la liste avec le compte Microsoft 365 (@femas-hdf.fr) de la personne connectée :
- « Ajouter au Suivi » insère une ligne datée à sa place dans le Suivi, relu juste avant, sans rien effacer ;
- « Changer d'étape » écrit l'étape, qui a la main et la prochaine relance, et ajoute « Passage en … » au Suivi (confirmation pour Pépinière et Sans suite).
En ligne : https://apps.femas-hdf.fr/VPS/ (GitHub Pages).

## Où sont les données
- Les fiches restent dans la liste SharePoint : rien n'est copié ailleurs, rien n'est stocké dans ce dépôt.
- Chacun ne voit que ce que ses droits SharePoint lui permettent de voir.
- Mode démo (16 fiches fictives, sans connexion) : ajouter `?demo` à l'adresse.

## Fichiers
| Fichier | Rôle |
|---|---|
| index.html | l'interface (maquette validée le 16/12/26) |
| config.js | identifiants de l'appli Entra ID et de la liste (pas des secrets) |
| donnees.js | connexion Microsoft et lecture de la liste par Microsoft Graph, conversion des champs |
| proj.json | passage latitude/longitude → position sur les cartes HDF et France |
| geo.json, france.json | fonds de carte |
| lib/msal-browser.min.js | bibliothèque de connexion Microsoft (MSAL 2.39, licence MIT) |
| demo/fiches.json | fiches fictives du mode démo |

## Essayer sur un poste
Dans le dossier du dépôt : `python3 -m http.server 5173`, puis ouvrir http://localhost:5173
(c'est l'adresse de retour déclarée dans Entra ID).

## Mise en ligne prévue
Azure Static Web Apps (subvention Azure associations), domaine envisagé vps.femas-hdf.fr.
Il faudra ajouter l'adresse définitive comme URI de redirection « Application monopage » dans Entra ID.

## Sécurité et exploitation
- Connexion Microsoft Entra ID (appli « Suivi accompagnements VPS »), comptes @femas-hdf.fr seulement ; les droits sont ceux de la personne sur le site SharePoint.
- Aucune donnée dans ce dépôt public : les fiches restent dans SharePoint (historique des versions activé sur la liste). `demo/fiches.json` = fiches fictives.
- Politique de sécurité du contenu (CSP) : l'appli ne peut joindre que Microsoft Graph et la connexion Microsoft.
- Publication : `./publier.sh "message"` (met à jour version.json : les navigateurs ouverts se rechargent tout seuls).
