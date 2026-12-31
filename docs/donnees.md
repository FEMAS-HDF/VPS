# Données de l'appli Pilotage VPS

Toutes les données sont dans le site SharePoint **VPS-shp** de la FEMAS HDF. Les identifiants sont dans `config.js`. Ce document décrit les listes et les champs, jamais leur contenu.

## 1. « Suivi accompagnements VPS » (lecture et écriture)
Une ligne par structure accompagnée (une fiche).

| Champ affiché | Nom interne | Type, valeurs |
|---|---|---|
| Structure | `Title` | texte |
| Parcours | `Parcours` | Financé (MSP et centres de santé) / Inscription (tous les autres) |
| Étape | `Statut` | 1- Projet · 2- Accompagnement · 3- Avis technique / Prestataires · 4- Financement · 5- Mise en œuvre · 6- Terminé · Pépinière · Sans suite · Hors Région |
| Qui a la main | `QuiALaMain` | Moi / Structure / Prestataire / ARS |
| Actions ouvertes | `ActionsOuvertes` | texte, une action par ligne ; une ligne qui commence par ⚠ = point de vigilance |
| Prochaine relance | `ProchaineRelance` | date, seulement pour un engagement réel |
| Point de situation | `PointSituation` | texte |
| Suivi | `HistoriquePlanner` | texte multiligne, `jj/mm/aa : texte`, ligne la plus récente en tête ; préfixes ✉ mail, ☎ appel, 🤝 rencontre, 🚗 déplacement, ⚠ vigilance |
| Contact principal | `ContactPrincipal` | texte |
| Chargé de territoire ARS | `ChargeARS` | texte |
| Prestataire | `Prestataire` | texte (rapproché de la liste Prestataires par nom ou alias) |
| Nombre d'écrans | `NbEcrans` | nombre |
| Montant du devis TTC | `MontantDevis` | monétaire |
| Type de structure | `TypeStructure` | texte |
| Identifiant, type | `Identifiant`, `TypeIdentifiant`, `FINESS` | FINESS ou RPPS |
| Adresse | `Adresse`, `CodePostal`, `Commune`, `Departement`, `Latitude`, `Longitude` | texte, nombres |
| Dossier SharePoint | `DossierSP` | URL |
| Années d'accompagnement | `AnneesAccomp` | choix multiple 2023…2027 |
| Usage réel | `UsageNiveau`, `UsageDerniereActivite`, `UsageControle`, `UsageComptes`, `UsageDetailComptes`, `UsageSource` | Actif / Ralenti / Inactif / Jamais utilisé / Sans compte |

### Jalons (une date par jalon)
- **Parcours Financé** : `PrimoContact` → `VisioPresentation` → `VisiteSite` → `CREnvoye` → `DevisRecu` → `AttestationEnvoyee` → `DepotDS` → `CPOMSigne` → `Installation` → `PriseEnMain` → `WhatsApp`.
- **Parcours Inscription** : `PrimoContact` → `ProcessEnvoye` → `VisioPresentation` → `OuvertureDroits` → `PriseEnMain`.

### Étape proposée selon le jalon le plus avancé
- **Financé** :
  - Primo contact, Visio → 1- Projet ;
  - Visite, CR → 2- Accompagnement ;
  - Devis → 3- Avis technique ;
  - Attestation, Dépôt DS, CPOM → 4- Financement ;
  - Installation, Prise en main → 5- Mise en œuvre ;
  - WhatsApp → 6- Terminé.
- **Inscription** :
  - Inscription → 1 ;
  - Process, Visio → 2 ;
  - Ouverture des droits, Prise en main → 5 ;
  - jamais les étapes 3 et 4.
- L'étape est proposée, jamais imposée. Pépinière et Sans suite se font uniquement sur demande, avec confirmation.

### Relances
« À relancer » : la main est à quelqu'un d'autre que Moi, et aucun échange depuis plus de 6 semaines (la date de la première ligne du Suivi). Une `ProchaineRelance` dépassée compte aussi.

## 2. « Lieux de diffusion VPS » (lecture et écriture)
Une ligne par adresse où un écran diffuse (dossiers multisites) : `Title`, `FicheID` (n° de la fiche), `Adresse`, `CodePostal`, `Commune`, `NbEcrans`, `Latitude`, `Longitude`, `Remarque`, `Actif`.

## 3. « Prestataires VPS » (lecture et écriture)
Base des installateurs : nom, alias (`Alias`, séparés par ; ou retour à la ligne), contacts (`Nom`, `Prenom`, `Telephone`, `Mail`, `SiteWeb`), adresse et coordonnées, électricien, logo, commentaire. Le lien avec les fiches se fait par le champ Prestataire des fiches, sans double saisie.

## 4. « TB COMITE-EDITORIAL » (lecture seule, jamais d'écriture)
Une ligne par vidéo examinée par le comité éditorial. Avis et décision du comité, autorisation des éditeurs, éditeurs, thèmes, date de comité, mise en ligne, fin de droits. Les noms internes encodés (ex. `Libell_x00e9_`, `Th_x00e9_me`, `VPS_x0020_Editeur`) sont convertis dans `donnees.js` (`versVideo`).

## 5. « Bibliothèque Affiche » (lecture seule)
Bibliothèque de fichiers : une affiche par fichier (`FileLeafRef`, `Title`, `Status`, `Format`, `Editeurs`, `Autorisations`, date de dépôt). Les dossiers sont ignorés. Conversion : `versAffiche`.

## 6. Déplacements
Fichier JSON des déplacements dans la bibliothèque Documents du site (chemin dans `config.js`, `deplPath`). Il sert au bloc Déplacements des indicateurs.

## 7. Alertes calculées (`alertes.js`)
Aucune saisie : les alertes sont recalculées à chaque affichage à partir des jalons datés et des champs.
| Alerte | Règle |
|---|---|
| À relancer | Quelqu'un d'autre que moi a la main et aucun échange depuis plus de 6 semaines, ou la date de relance est dépassée. |
| Devis sans attestation | Devis reçu (`DevisRecu`) depuis plus de 30 jours, `AttestationEnvoyee` vide, étape en cours (1 à 5). |
| Installation sans prise en main | `Installation` datée depuis plus de 21 jours, `PriseEnMain` vide (étapes en cours et Terminé). |
| Terminé sans activité | Étape Terminé et usage VidéoPrev Inactif, Jamais utilisé ou Sans compte (`UsageNiveau`). |
| Point de vigilance | Une ligne des Actions ouvertes commence par ⚠. |

Où on les voit :
- pastille rouge sur le marqueur de la carte ;
- ligne rouge dans la liste de droite ;
- « n en alerte » dans le compteur territorial, cliquable pour filtrer (la relance a son propre filtre) ;
- encadré en tête de la fiche.

## 8. Structures éligibles (`structures.json`)
- MSP (FINESS catégorie 603) et centres de santé (catégorie 124) des Hauts-de-France.
- Source : réexposition FINESS de l'ANS sur data.gouv.fr, API tabulaire, ressource `935e1dc5-afce-4d45-9fda-47b18f7444e6`, filtre `categetab__in=603,124&departement__in=02,59,60,62,80`.
- Coordonnées Lambert 93 converties en latitude et longitude.
- Champs : `f` (n° FINESS), `n` (raison sociale), `t` (`m` = MSP, `c` = centre de santé), `c` (commune), `d` (département), `la`, `lo`.
- Données publiques, téléphones exclus.
- À refaire de temps en temps (extraction du 31/12/2026 : 588 structures, 307 MSP et 281 centres de santé).
- Sur la carte, une structure qui a déjà une fiche VPS (même numéro FINESS dans `Identifiant`/`FINESS`) n'est pas dessinée.
