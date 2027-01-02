// Réglages de l'appli « Suivi des accompagnements » (FEMAS HDF).
// Ces identifiants ne sont pas des secrets : ils désignent l'appli inscrite dans Entra ID
// et la liste SharePoint lue par l'appli. Les droits restent ceux de la personne connectée.
window.VPSCONFIG = {
  clientId: '273a46eb-e355-43cd-8a83-6434e4689b18',          // Entra ID : Suivi accompagnements VPS
  tenantId: '2fd5f607-3a7c-4f83-bcf4-f93150a483d3',          // annuaire Femas hauts de France
  siteId: 'femashdf.sharepoint.com,9dabe75c-44d0-4659-844b-4a8ee147bae3,f44c56ed-0ade-452f-9692-3d9216aa2204', // site VPS-shp
  listId: '162e71b8-87e2-4e01-86f0-7cea9da57925',            // liste « Suivi accompagnements VPS »
  lieuxListId: '7e6f482c-7693-40db-bb10-30c93541333d',       // liste « Lieux de diffusion VPS » (adresses rattachées aux fiches)
  prestaListId: '0bfda979-97bb-4cfd-94b4-365064e38d48',      // liste « Prestataires VPS » (base des prestataires)
  editoListId: 'eab0c09d-8b49-4be2-b872-f2e300feefb9',      // liste « TB COMITE-EDITORIAL » : LECTURE SEULE (onglet Axe éditorial)
  affichesListId: '63823db2-0373-425c-a0c6-fc0e488ee7e2',    // bibliothèque « Bibliothèque Affiche » : lecture seule
  deplPath: '01- PILOTAGE PROJET/1- PROJET VPS/deplacements-vps.json', // déplacements VPS (notes de frais), dans la bibliothèque Documents du site
  signaturePath: '02 - ACCOMPAGNEMENTS/Signure 001.jpg', // signature du référent (image sur fond blanc), lue seulement pour le certificat ; jamais copiée dans le dépôt
  demarchePath: '02 - ACCOMPAGNEMENTS/00- MODELES APPLI/VPS-demarche-financement.pdf', // démarche de financement (2 pages), jointe au compte rendu et au certificat sur demande ; lue dans SharePoint
  logoArsPath: '02 - ACCOMPAGNEMENTS/00- MODELES APPLI/logo-ars.png', // logo ARS pour la charte d'engagement (page 2 du certificat), lu dans SharePoint
  scopes: ['User.Read', 'Sites.ReadWrite.All']
};
