#!/bin/sh
# Met à jour le numéro de version (pour que les navigateurs rechargent l'appli) puis publie.
v=$(date -u +%Y%m%d%H%M%S)
printf '{"v":"%s"}\n' "$v" > version.json
sed -i "s/window.BUILD='[0-9]*'/window.BUILD='$v'/; s/\(config\|donnees\|prestataires\|editorial\|alertes\|carte-fond\|colonnes\|docs-cles\|propositions\|fiche-onglets\|modele-word\|cr-word\|pdf-ecran\|demarche\)\.js?v=[0-9]*/\1.js?v=$v/g; s/\(responsive\|entete\|carte\|colonnes\|docs-cles\|fiche-onglets\)\.css?v=[0-9]*/\1.css?v=$v/g" index.html
git add -A && git -c user.name="Claude (FEMAS HDF)" -c user.email="sebastien.prevost@femas-hdf.fr" commit -qm "${1:-Mise à jour}" && git -c push.negotiate=true push
