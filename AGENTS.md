# AGENTS.md - Print3DLab

## Description du projet

Print3DLab est une application web de prototypage permettant de transformer une image 2D en modele 3D simple exportable en STL pour preparation dans Bambu Studio.

## Commandes utiles

- npm install
- npm run dev
- npm run build
- npm run lint

## Conventions

- Utiliser TypeScript.
- Garder les composants simples et lisibles.
- Separer l'interface, le traitement d'image et l'export STL.
- Documenter les limites techniques.

## Regles de securite

- Ne pas generer de G-code final sans validation humaine.
- Ne pas envoyer de fichier a un service externe sans validation.
- Ne pas stocker durablement les images sans consentement.
- Ne pas ajouter de dependance lourde sans justification.
- Ne pas supprimer de fichier sans validation.

## Definition de termine

Une tache est terminee lorsque le parcours principal fonctionne, que les tests possibles sont lances, que les erreurs bloquantes sont corrigees, que les limites sont listees et qu'un resume clair est fourni.

## A ne pas modifier sans validation

- configuration de production ;
- variables d'environnement ;
- systeme de deploiement ;
- choix de dependances lourdes ;
- generation directe de G-code ;
- integrations externes.
