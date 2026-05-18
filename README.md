# Print3DLab

Print3DLab est un prototype web local qui transforme une image 2D en modele 3D simple exportable en STL. Le fichier obtenu sert de base de test dans Bambu Studio : il doit etre verifie, mis a l'echelle, slice, puis seulement ensuite utilise pour generer un G-code.

## Fonctionnalites V1

- Import d'image PNG, JPG, JPEG ou WEBP.
- Validation du format et de la taille.
- Apercu de l'image source.
- Modes de conversion : relief, plaque/logo extrude, lithophane simple, porte-cles rond / medaillon.
- Reglages de largeur, epaisseur maximale, profondeur, niveaux de gris et inversion.
- Generation locale d'un STL ASCII.
- Apercu 3D indicatif.
- Telechargement du STL.
- Fiche de recommandations pour Bambu Studio.

## Installation

```bash
npm install
```

## Lancement

```bash
npm run dev
```

Puis ouvrir l'URL indiquee par Next.js, par defaut `http://localhost:3000`.

## Verification

```bash
npm run lint
npm run build
```

## Mode IA experimental

Print3DLab prepare une architecture de mode IA, mais aucun fournisseur externe n'est appele par defaut.

Variables prevues :

```bash
AI_3D_PROVIDER=local_mock
MESHY_API_KEY=
TRIPO_API_KEY=
```

Le provider `local_mock` simule une analyse et retourne un diagnostic local. Il ne genere pas de modele 3D IA et n'envoie aucune image a un service externe.

Les providers futurs possibles sont `meshy`, `tripo` et `custom`, mais ils ne sont pas implementes dans cette version. Si un provider reel est active plus tard, les images pourront etre envoyees a ce fournisseur uniquement via une route serveur Next.js, jamais directement depuis le navigateur. Les cles API doivent rester cote serveur et ne doivent pas etre prefixees par `NEXT_PUBLIC`.

Tout modele obtenu par IA devra toujours etre ouvert, verifie et slice dans Bambu Studio avant impression. Aucun G-code n'est genere par Print3DLab.

## Parcours de test conseille

1. Importer une image PNG contrastee.
2. Choisir le mode relief ou plaque/logo.
3. Generer le STL.
4. Verifier que l'apercu 3D s'affiche.
5. Telecharger le STL.
6. Ouvrir le fichier dans Bambu Studio.
7. Verifier l'echelle, l'orientation, slicer, puis generer le G-code uniquement apres validation humaine.

## Mode porte-cles rond / medaillon

Ce mode est prevu pour une image carree contenant un medaillon rond, idealement avec un fond transparent. Deux comportements sont disponibles :

- Contour image : utilise la transparence de l'image comme gabarit principal. Recommande pour les logos deja prepares en forme de porte-cles avec contour, accroche et trou.
- Medaillon genere : cree un disque simple avec une oreille d'accroche. Utile pour les images simples sans contour transparent propre.

Ces reglages sont affiches dans l'interface quand le mode est selectionne. Valeurs par defaut recommandees pour un premier test :

- Diametre du medaillon : 60 mm.
- Epaisseur de base : 2,5 mm.
- Utiliser le contour de l'image : oui.
- Forcer trou d'accroche : non.
- Marge interieure du relief : 0 %.
- Relief maximum : 2,5 mm.
- Rebord exterieur : active.
- Hauteur du rebord : 0,9 mm.
- Seuil de contraste : 0,55.
- Lissage : 1.
- Trou actif : oui.
- Position du trou : exterieur haut.
- Diametre du trou : 5 mm.
- Diametre zone renforcee : 11 mm.
- Detail du relief : eleve.
- Lissage : 0.
- Style de relief : medaille ancienne / multicouche.
- Nettoyage du bruit : moyen.
- Fond lisse : active.
- Taille minimale des details : moyen.
- Nombre de niveaux : 4.
- Hauteur fond : 0 mm.
- Hauteur details : 0,8 mm.
- Hauteur relief principal : 1,6 mm.
- Hauteur texte / contours : 2,5 mm.
- Separation des niveaux : 0,65.
- Fond creuse : active.
- Reliefs hauts renforces : active.
- Intensite du relief : 1,5.
- Contraste du relief : 1,35.
- Accentuation des contours : 0,25.
- Mode bas-relief fort : active.
- Inversion du relief : desactivee par defaut, modifiable.
- Inversion verticale du relief : desactivee par defaut, modifiable si une image source est orientee de facon inattendue.

Limites du mode :

- Le contour image exige une transparence exploitable. Sans transparence, l'application repasse en medaillon genere avec un avertissement.
- En contour image, les zones transparentes restent vides et les trous transparents internes sont conserves si possible.
- En contour image, aucun second disque, rebord ou trou n'est ajoute par defaut.
- La position "exterieur haut" cree une oreille simple fusionnee au disque principal. La position "dans le medaillon" conserve l'ancien comportement.
- Le relief est volontairement simplifie pour eviter un STL trop bruite.
- Les logos tres fins ou peu contrastes peuvent rester difficiles a reconnaitre.
- Les textes fins issus d'une image peuvent rester illisibles en FDM. Preferer un texte vectorise ou plus epais.
- Le niveau de detail eleve peut ralentir la generation et produire un fichier STL plus lourd.
- Un relief trop fort ou une accentuation de contours trop elevee peut rendre le STL plus rugueux et moins fidele aux details fins.
- Le style medaille ancienne / multicouche simplifie l'image en niveaux de hauteur : fond, details, sujet principal, texte/contours.
- Les images photorealistes, ombrees ou texturees peuvent produire du bruit dans le relief. Preferer une image graphique, un fond uniforme et des contours nets.
- Le nettoyage du bruit reduit les petites taches et micro-reliefs : leger conserve plus de details, moyen equilibre nettoyage et lisibilite, fort peut supprimer des details utiles.
- Le fond lisse ramene les zones proches du fond vers un niveau plus uniforme pour eviter les parasites sur la surface.
- Pour un rendu medaille, tester un filament gris anthracite, gris metal ou effet metal, puis une finition manuelle avec lavis noir dans les creux et brossage a sec argent.
- Si le materiel le permet, une impression multicolore par hauteur peut etre testee dans le slicer.
- Les zones transparentes limitent le relief, mais la base circulaire reste pleine pour obtenir un porte-cles robuste.
- Le STL doit toujours etre verifie dans Bambu Studio avant impression.

## Securite et limites

- Aucun G-code n'est genere par l'application.
- Aucune integration automatique avec Bambu Studio n'est incluse.
- Les images ne sont pas envoyees a une API externe.
- Les images ne sont pas stockees durablement.
- Le STL est une approximation geometrique simple issue de l'image source.
- Le resultat n'est pas garanti imprimable sans controle dans un slicer.
