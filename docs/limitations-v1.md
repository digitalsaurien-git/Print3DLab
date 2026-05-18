# Limites V1 - Print3DLab

Cette V1 valide un parcours image vers STL simple. Elle ne fait pas de reconstruction 3D intelligente et ne produit pas un modele final garanti imprimable.

## Limites de conversion

- L'image est reechantillonnee a basse resolution pour garder un STL raisonnable.
- Les details fins peuvent disparaitre.
- Les images peu contrastees produisent souvent un relief peu lisible.
- Le mode plaque/logo repose sur un seuil simple de luminosite.
- Le mode lithophane reste experimental et doit etre ajuste dans le slicer.
- Les couleurs ne sont pas conservees dans le STL.

## Limites d'impression

- Le STL doit etre ouvert dans Bambu Studio ou un autre slicer.
- L'echelle et l'orientation doivent etre verifiees manuellement.
- Le G-code doit etre genere uniquement apres slicing et validation humaine.
- Les supports, brim, remplissage, parois et parametres filament ne sont pas configures automatiquement.

## Limites techniques

- Generation uniquement cote navigateur.
- Pas de stockage durable des images.
- Pas de base de donnees.
- Pas d'API externe.
- Pas de prise en charge PSD ou calques.
- Pas de 3MF multi-couleur.
- Pas de modele articule ou organique avance.

## Limites V1.1 du porte-cles rond

- La forme principale est un disque, pas un contour vectoriel exact du visuel.
- Le trou d'accroche peut etre place dans une oreille exterieure simple ou dans la partie haute du disque.
- L'oreille exterieure est une pastille arrondie fusionnee au disque, pas une attache vectorielle complexe.
- Le rebord et la zone renforcee sont generes par une grille masquee, donc le cercle peut etre legerement facette.
- Le lissage reduit le bruit mais peut supprimer des details fins.
- Le seuil de contraste aide a simplifier le logo, mais il doit etre ajuste selon l'image source.
- Les textes fins issus d'une image peuvent rester illisibles en FDM. Preferer un texte vectorise ou plus epais.
- Le niveau de detail eleve augmente la resolution interne et peut produire un STL plus lourd.

## Limites V1.3 du contour image

- Le mode contour image depend de la qualite du canal alpha. Une image sans transparence exploitable repasse en medaillon genere.
- La bounding box opaque est normalisee sur la taille cible, mais aucun nettoyage vectoriel avance n'est effectue.
- Les trous transparents internes sont conserves par le masque si leur taille reste suffisante apres reechantillonnage.
- Le relief suit les pixels opaques de l'image ; un texte fin ou antialiasing trop subtil peut rester peu lisible en impression FDM.
- Les reglages d'intensite, contraste, bas-relief fort et accentuation de contours augmentent la lisibilite, mais peuvent rendre la surface plus rugueuse.
- Le style medaille ancienne / multicouche quantifie l'image en 3 ou 4 niveaux. Il donne plus de separation visuelle, mais ne reconstruit pas une sculpture 3D parfaite.
- Les finitions type lavis et brossage a sec sont manuelles et doivent etre testees sur impression reelle.
- Le nettoyage du bruit attenue les micro-details et ombres parasites, mais un reglage trop fort peut supprimer des details utiles comme du texte fin.
- Les images tres ombrees ou photorealistes restent moins adaptees que des images graphiques preparees avec contours nets et fond uniforme.
