# Module Diagnostic impression 3D - Print3DLab

Date de cadrage : 2026-05-18

## 1. Objectif produit

Print3DLab ne doit pas seulement aider a creer des modeles 3D. Le produit doit aussi aider l'utilisateur a comprendre pourquoi une impression echoue, quels risques existent avant impression, et quelles corrections tester.

Le futur module s'appelle :

**Diagnostic STL / Preparation impression**

Il doit assister l'utilisateur avant et apres impression, sans se substituer au slicer ni promettre une validation parfaite.

## 2. Cas reel de reference

Un modele STL d'avion furtif B2 a ete imprime sur une Bambu H2C. Le modele a ete imprime tel quel. Les supports etaient trop fins. Une aile s'est decollee et cassee. Un autre support s'est egalement casse.

Ce cas montre que l'utilisateur a besoin d'un assistant capable de signaler :

- les zones fragiles ;
- les supports trop fins ou insuffisants ;
- les risques de decollement ;
- l'orientation a revoir ;
- les parametres d'impression a surveiller ;
- les corrections possibles avant de relancer une impression.

## 3. Fonctions cibles

Le module devra permettre de :

- selectionner ou renseigner le modele d'imprimante ;
- importer un fichier STL, OBJ, GLB ou 3MF ;
- lire ou estimer les dimensions ;
- lire ou estimer la hauteur totale ;
- detecter ou aider a reperer les zones fines ;
- detecter ou aider a reperer les porte-a-faux ;
- evaluer le besoin de supports ;
- estimer la surface de contact plateau ;
- evaluer l'orientation ;
- signaler les risques de casse ;
- signaler les risques de warping ;
- signaler les risques de stringing ;
- signaler les zones necessitant un renfort.

## 4. Types d'avis

Le diagnostic pourra produire un avis simple et actionnable :

- fichier adapte ;
- fichier fragile ;
- fichier a modifier ;
- supports a renforcer ;
- orientation a revoir ;
- adhesion plateau a ameliorer ;
- parametres d'impression a surveiller ;
- verification manuelle necessaire dans le slicer.

L'avis doit rester prudent : Print3DLab assiste l'utilisateur, mais ne garantit pas qu'une impression reussira.

## 5. Actions recommandees

Selon le diagnostic, Print3DLab pourra proposer :

- ajouter des supports ;
- elargir ou densifier les supports ;
- ajouter un brim ou un raft ;
- augmenter la surface d'adhesion au plateau ;
- epaissir certaines zones ;
- changer l'orientation du modele ;
- reduire ou augmenter certaines vitesses ;
- ajuster la temperature du plateau ;
- ajuster la temperature de buse ;
- choisir un autre materiau ;
- augmenter le nombre de parois ;
- augmenter l'infill sur une zone fragile ;
- verifier l'interface support dans le slicer.

## 6. Role de l'IA

L'IA doit etre un assistant :

- elle analyse les informations disponibles ;
- elle explique les risques avec des mots simples ;
- elle propose des hypotheses ;
- elle recommande des corrections ;
- elle aide a comparer plusieurs options.

L'IA ne doit pas etre presentee comme une validation absolue. Le fichier doit rester verifie dans Bambu Studio ou un autre slicer avant impression.

## 7. Glossaire pedagogique 3D

Le module doit inclure un glossaire integre pour aider les utilisateurs non experts.

- **Warping** : deformation ou decollement des coins d'une piece pendant l'impression, souvent lie a la contraction du plastique.
- **Stringing** : petits fils de plastique entre deux zones, souvent lies a la temperature, la retraction ou les deplacements.
- **Bridging** : impression d'une section dans le vide entre deux appuis.
- **Overhang** : partie en porte-a-faux qui depasse sans support suffisant.
- **Brim** : extension plate autour de la piece pour ameliorer l'adhesion au plateau.
- **Raft** : base epaisse imprimee sous la piece pour stabiliser l'impression.
- **Skirt** : ligne imprimee autour de la piece pour amorcer le filament, sans toucher la piece.
- **Infill** : remplissage interne de la piece.
- **Wall / perimeter** : parois externes et internes de la piece.
- **Layer height** : hauteur de chaque couche imprimee.
- **Support interface** : couche de transition entre les supports et la piece, importante pour la qualite de surface et le retrait.
- **Adhesion** : capacite de la premiere couche a rester accrochee au plateau.
- **Retraction** : retrait temporaire du filament pour limiter les fils pendant les deplacements.
- **Flow** : debit de filament extrude.
- **Pressure advance** : compensation de pression dans la buse pour ameliorer les angles et transitions.
- **Seam** : ligne de jonction visible la ou chaque couche commence ou finit.
- **Ghosting / ringing** : vibrations visibles sous forme d'ondes autour des details ou angles.

## 8. V1 du module

Premiere version cible, simple et utile :

- formulaire imprimante ;
- champ materiau ;
- upload STL ;
- checklist manuelle guidee ;
- diagnostic IA textuel ;
- glossaire integre ;
- recommandations exportables en texte ou markdown ;
- rappel d'ouverture dans Bambu Studio avant toute impression.

La V1 peut fonctionner meme sans analyse geometrique avancee. Elle doit guider l'utilisateur avec des questions structurees :

- Quelle imprimante ?
- Quel materiau ?
- Le modele a-t-il des parties fines ?
- Y a-t-il des ailes, pointes, tiges ou supports fins ?
- Le modele a-t-il deja casse ?
- Ou la casse s'est-elle produite ?
- Les supports etaient-ils suffisants ?
- La piece s'est-elle decollee du plateau ?

## 9. V2 du module

Deuxieme version cible :

- analyse geometrique automatique du fichier ;
- detection des porte-a-faux ;
- detection des zones fines ;
- estimation de la surface de contact plateau ;
- estimation du besoin de supports ;
- detection des zones hautes et fragiles ;
- visualisation des zones a risque ;
- comparaison de plusieurs orientations possibles.

La V2 peut rester un outil d'analyse et de recommandation. Elle ne doit pas encore modifier le modele sans validation explicite.

## 10. V3 du module

Troisieme version cible :

- modifications simples du modele ;
- ajout de renforts ;
- ajout de supports personnalises ;
- ajout de pieds ou points d'ancrage ;
- epaississement local de zones fragiles ;
- export STL modifie ;
- rapport des modifications appliquees.

La V3 devra rester prudente : toute modification doit etre visible, reversible ou exportee comme nouveau fichier, jamais appliquee silencieusement.

## 11. Contraintes produit

- Ne pas integrer un slicer complet dans Print3DLab sans decision separee.
- Ne pas generer de G-code.
- Ne pas promettre une impression garantie.
- Ne pas remplacer Bambu Studio.
- Ne pas envoyer de fichier a une API externe sans consentement clair.
- Ne pas modifier un modele sans validation explicite.
- Toujours recommander une verification dans le slicer.

## 12. Criteres de succes

Le module sera utile si l'utilisateur peut :

- comprendre pourquoi une impression a echoue ;
- identifier les zones a risque avant de relancer ;
- obtenir une liste d'actions concretes ;
- apprendre le vocabulaire de base ;
- preparer une meilleure tentative dans Bambu Studio ;
- conserver un rapport de diagnostic partageable.

