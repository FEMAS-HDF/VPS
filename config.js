// Réglages de l'appli « Suivi des accompagnements » (FEMAS HDF).
// Ces identifiants ne sont pas des secrets : ils désignent l'appli inscrite dans Entra ID
// et la liste SharePoint lue par l'appli. Les droits restent ceux de la personne connectée.
window.VPSCONFIG = {
  clientId: '273a46eb-e355-43cd-8a83-6434e4689b18',          // Entra ID : Suivi accompagnements VPS
  tenantId: '2fd5f607-3a7c-4f83-bcf4-f93150a483d3',          // annuaire Femas hauts de France
  siteId: 'femashdf.sharepoint.com,9dabe75c-44d0-4659-844b-4a8ee147bae3,f44c56ed-0ade-452f-9692-3d9216aa2204', // site VPS-shp
  listId: '162e71b8-87e2-4e01-86f0-7cea9da57925',            // liste « Suivi accompagnements VPS »
  lieuxListId: '7e6f482c-7693-40db-bb10-30c93541333d',       // liste « Lieux de diffusion VPS » (adresses rattachées aux fiches)
  presta: { driveId: 'b!XOerndBEWUaES0qO4Ue64-1WTPTeCi9FlpI9khaqIgQShjkazWshQaffxVQjrt5Z', itemId: '01PBHN6TZTIGGWL5YBDVFI347ZSG2DWI5V' }, // fichier MY MAPS/prestataires-vps.json (base des prestataires)
  scopes: ['User.Read', 'Sites.ReadWrite.All']
};
