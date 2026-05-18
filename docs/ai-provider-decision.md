# Decision provider IA 3D - Print3DLab

Date de preparation : 2026-05-18

## 1. Objectifs Print3DLab

Print3DLab dispose deja d'un pipeline local image vers STL, d'un mode porte-cles / medaillon et d'une architecture IA experimentale mockee. Le prochain choix consiste a evaluer un vrai provider IA 3D sans casser le mode local.

Objectifs principaux :

- convertir une image 2D en modele 3D plus fidele au visuel source ;
- produire un fichier exploitable en impression 3D ;
- viser STL ou 3MF quand disponible ;
- garder une face plate, un bas-relief ou une geometrie facilement preparable dans Bambu Studio ;
- eviter toute exposition de cle API cote client ;
- ne pas envoyer d'image a un fournisseur externe sans consentement clair ;
- conserver un fallback local controle.

## 2. Criteres de choix

- Qualite image 2D vers 3D sur logos, medaillons, illustrations et objets plats.
- Capacite a produire STL ou 3MF directement.
- Controle sur l'impression 3D : solidite, echelle, epaisseur, face plate, trous, bas-relief.
- API serveur stable, documentee et compatible avec un backend Next.js.
- Cout par generation, quotas, latence et politique d'usage commercial.
- Confidentialite : retention des images, entrainement modele, localisation et suppression des donnees.
- Gestion des echecs : statut de job, erreurs, retry, webhook ou polling.
- Possibilite de garder une experience utilisateur claire et non trompeuse.

## 3. Tableau comparatif

| Option | Points forts | Points faibles | Formats a verifier | Confidentialite | Pertinence Print3DLab |
| --- | --- | --- | --- | --- | --- |
| Meshy | API Image-to-3D documentee ; formats declares incluant `glb`, `obj`, `fbx`, `stl`, `usdz`, `3mf` ; orientation 3D print possible. | Controle exact du bas-relief, de la face plate et des trous a verifier ; risque de modele organique peu imprimable ; couts et quotas a valider. | Docs Meshy indiquent `stl` et `3mf`, a tester dans Bambu Studio. | Images envoyees a un service externe si active ; conditions de retention a lire avant integration. | Bon candidat pour un premier test provider, surtout si STL/3MF direct fonctionne proprement. |
| Tripo | Image-to-3D et API mises en avant ; ecosysteme connu pour generation rapide ; formats 3D print mentionnes par Tripo dans sa communication. | Documentation API exacte, couts, formats de sortie API et qualite print a verifier ; peut produire une geometrie plus "objet 3D" que bas-relief controle. | Tripo mentionne STL/OBJ/3MF dans des pages 3D print ; confirmer dans l'API retenue. | Meme risque d'envoi externe ; verifier politique de donnees et consentement utilisateur. | Candidat interessant en second test, surtout pour comparer fidelite visuelle vs Meshy. |
| Custom / local | Controle maximal ; aucune image envoyee ; peut optimiser exactement pour Bambu Studio et bas-relief. | Necessite modeles locaux, GPU, temps de calcul, maintenance ; qualite image vers 3D plus difficile ; installation lourde. | STL/3MF sous controle complet, mais a developper. | Meilleur scenario confidentialite si tout reste local. | Strategie long terme possible, mais pas le premier chemin MVP sauf contrainte forte de confidentialite. |
| Hybride IA analyse + generation locale | L'IA analyse segmentation, zones importantes, texte, contours ; generation STL reste locale et controlee. | Ne produit pas un modele organique complet ; demande une bonne conception de prompts/schema ; peut encore dependre d'un provider texte/vision. | STL local actuel ; 3MF possible plus tard. | Peut limiter l'envoi a une analyse image, mais cela reste externe si provider cloud. | Recommande comme piste Print3DLab : meilleure compatibilite avec porte-cles, medaillons et bas-reliefs imprimables. |

Sources utiles a verifier :

- Meshy Image to 3D API : https://docs.meshy.ai/en/api/image-to-3d
- Meshy Help Center sur formats d'export : https://help.meshy.ai/en/articles/9991793-how-to-use-meshy
- Tripo API : https://www.tripo3d.ai/api
- Tripo 3D print guide : https://www.tripo3d.ai/en/3d-print/tripo-3d-print-stl-obj-3mf-exports

## 4. Risques techniques

- Les modeles IA peuvent etre beaux visuellement mais non manifold, creux, trop fins ou difficiles a slicer.
- Une IA image-to-3D peut extrapoler un volume complet alors que Print3DLab cherche souvent un bas-relief imprime a plat.
- Les trous, anneaux, textes et contours peuvent etre mal interpretes.
- STL ne transporte pas les couleurs ; 3MF peut aider pour la couleur, mais la compatibilite Bambu Studio doit etre testee.
- Les providers peuvent retourner GLB/OBJ utiles en preview mais pas directement optimises pour FDM.
- Les temps de generation et le polling peuvent degrader l'UX.
- Les echecs doivent etre previsibles : timeout, quota, image refusee, provider non configure.

## 5. Risques confidentialite

- L'image utilisateur peut contenir logo, marque, dessin personnel ou donnees commerciales.
- Tout provider externe implique un transfert de fichier hors de l'application locale.
- Il faut afficher un consentement explicite avant upload externe.
- Les cles API doivent rester cote serveur uniquement.
- Ne jamais utiliser de variable `NEXT_PUBLIC_*` pour les cles Meshy ou Tripo.
- Verifier retention, suppression, usage pour entrainement, pays de traitement et sous-traitants.

## 6. Couts et dependances a verifier

- Cout par generation image-to-3D.
- Cout d'export ou conversion STL/3MF.
- Quotas gratuits / payants.
- Latence moyenne et limite de taille image.
- Politique commerciale pour fichiers generes.
- Conditions d'utilisation sur marques, logos et designs fournis par l'utilisateur.
- Besoin de webhook public ou polling depuis backend.
- Disponibilite API et versioning.

## 7. Formats exportes a verifier

Pour chaque provider teste, verifier concretement :

- export STL direct ;
- export 3MF direct ;
- presence ou absence de couleurs/materiaux ;
- ouverture dans Bambu Studio ;
- orientation et echelle ;
- solidite / manifold ;
- face plate possible ;
- taille du fichier ;
- besoin de reparation mesh.

Meshy declare `glb`, `obj`, `fbx`, `stl`, `usdz`, `3mf` dans sa documentation Image-to-3D. Tripo communique sur STL/OBJ/3MF pour l'impression 3D, mais le flux API exact retenu doit etre valide par test.

## 8. Recommandations pour un premier test

Priorite recommandee :

1. Tester Meshy en premier, car la documentation API mentionne explicitement des formats cibles dont STL et 3MF.
2. Tester Tripo ensuite sur les memes images pour comparer fidelite, qualite print et workflow.
3. Garder le mode local comme baseline et fallback.
4. Evaluer une option hybride : IA pour diagnostic/segmentation, generation STL locale controlee.

Je recommande de ne pas chercher tout de suite une generation "sculpture parfaite". Le meilleur test Print3DLab est :

- image Sauriana avec transparence ;
- logo simple fort contraste ;
- image sans transparence ;
- image avec texte fin ;
- export STL et 3MF quand possible ;
- ouverture dans Bambu Studio ;
- comparaison avec le STL local V1.6.

## 9. Plan d'integration minimal

1. Garder `local_mock` comme provider par defaut.
2. Ajouter un provider reel derriere l'abstraction `AI3DProvider`.
3. Ajouter les variables serveur dans `.env.local`, jamais cote client.
4. Ajouter un consentement explicite dans l'UI avant upload externe.
5. Envoyer l'image uniquement depuis une route API Next.js serveur.
6. Poller le job provider cote serveur ou via route proxy.
7. Telecharger le resultat sur le serveur ou retourner une URL temporaire controlee.
8. Afficher diagnostic, statut, limites, format disponible.
9. Ne proposer le telechargement que si le format est valide.
10. Documenter que le fichier doit etre verifie et slice dans Bambu Studio.

## 10. Criteres d'acceptation d'un test provider

Un provider est acceptable pour continuer l'integration si :

- aucune cle API n'est exposee dans le navigateur ;
- l'utilisateur voit clairement qu'une image part vers un fournisseur externe ;
- une image test produit un STL ou 3MF telechargeable ;
- le fichier s'ouvre dans Bambu Studio ;
- le modele n'est pas manifestement casse, vide ou non manifold ;
- la generation echoue proprement si quota, timeout ou format indisponible ;
- le cout par test est compris et documente ;
- le resultat est meilleur ou complementaire au mode local pour au moins un cas d'usage ;
- le provider ne remplace pas le mode local, mais devient une option explicite.

## Decision provisoire

Decision recommandee : commencer par un test Meshy limite et reversible, puis comparer avec Tripo sur le meme protocole. En parallele, conserver l'option hybride comme direction produit la plus coherente pour Print3DLab : utiliser l'IA pour comprendre l'image, mais garder une generation locale controlee pour les porte-cles, medaillons et bas-reliefs imprimables.
