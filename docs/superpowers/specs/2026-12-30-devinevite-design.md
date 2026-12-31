# Design — DevineVite

Date : 2026-12-30

## Intent and why

Application web simple pour une soirée entre amis, inspirée de Time’s Up. Un joueur a les mots sur son téléphone et les fait deviner à son équipe. La télé, visible de tous, affiche le chrono, les scores, le journal et le sous-thème du mot en cours. Le mot lui-même n’apparaît que sur le téléphone du mimeur. L’objectif est de jouer tout de suite, dans la même pièce, sans comptes.

## Goals

- Plusieurs équipes, piles séparées, mots différents.
- 3 manches fixes, thèmes fixes, listes fournies.
- Réglages : nombre d’équipes, nombre de mots par équipe, durée du chrono.
- Téléphone du mimeur : mot, Trouvé, Passer.
- Télé publique : chrono de l’équipe en cours, scores, journal, sous-thème du mot en cours, sans le mot.
- Poste animateur : mêmes infos, plus les contrôles et la correction des points.
- Classement de manche, points de rang, départage au temps seulement si deux équipes ont vidé leur pile.

## Non-goals

- Comptes, historique en ligne, jeu à distance entre plusieurs maisons.
- Manches « description libre » / « un seul mot » du Time’s Up classique.
- Éditeur de listes dans l’app (les listes sont fournies).
- Application native.

## Anti-goals

- Afficher le mot sur la télé ou sur tout écran visible par l’équipe qui doit deviner.
- Un chrono mural commun qui pénalise l’ordre des tours.

## Constraints

- Soirée locale : l’ordi animateur et les téléphones sont sur le même réseau.
- Interface en français.
- Listes actuelles : 60 mots par manche, prévues pour 4 équipes × 15 mots.

## Approaches considered

1. **Petit serveur local + synchro temps réel (retenu).** L’ordi lance le site. La télé ouvre la vue publique. L’animateur pilote depuis l’ordi. Les téléphones rejoignent avec un code. Adapté à une soirée, sans hébergement.
2. **Site hébergé en ligne.** Plus lourd (déploiement, réseau externe) pour un jeu dans la même pièce.
3. **Un seul appareil qu’on se passe.** Impossible d’avoir en même temps l’écran animateur et le téléphone du mimeur.

Choix technique laissé au builder, dans le cadre de l’approche 1 : une webapp simple, serveur local, synchro des écrans. Pas de base de données obligatoire.

## Game rules (décidées)

### Setup

L’animateur choisit :

- nombre d’équipes (défaut 4) ;
- nombre de mots par équipe (défaut 15) ;
- durée du chrono d’un tour (défaut 60 secondes).

Noms d’équipes : Équipe A, Équipe B, etc. Renommage possible, décision builder si simple.

### Manches

1. **Mime** — Films tamouls / films très connus  
2. **Mime + bruitage** — Anime / dessins animés / Disney / DreamWorks  
3. **Bruitage** — Objets / quotidien / animaux  

C’est voulu : la manche 2 autorise mime et bruitage, avec la liste dessins animés.

### Distribution des mots

- Chaque équipe a sa propre pile, sans mot en commun avec les autres.
- Au début de chaque manche, les 60 mots de la manche sont mélangés puis distribués.
- Si `équipes × mots par équipe` dépasse 60, l’app réduit automatiquement les mots par équipe pour que chaque équipe ait le même nombre, sans réutiliser un mot.
- Si le total est inférieur à 60, les mots en trop ne sont pas joués.

### Déroulement d’une manche

- Chaque équipe joue **un tour** par manche, dans l’ordre A, B, C…
- Seul le chrono de l’équipe en cours tourne. Les autres chronos sont en pause.
- Le mimeur voit le mot sur son téléphone. La télé n’affiche que le sous-thème.
- Un tour ne peut pas démarrer tant qu’aucun téléphone mimeur n’est connecté.
- Le chrono reste à l’arrêt jusqu’à ce que le mimeur appuie sur **C’est parti**.
- **Trouvé** : +1 mot pour l’équipe, mot suivant.
- **Passer** : le mot revient plus tard dans la pile de ce tour.
- L’animateur peut mettre le chrono en pause, puis le reprendre. Le temps de pause ne compte pas dans le temps utilisé.
- Si le chrono tombe à 0, le tour s’arrête. Les mots non trouvés ne rapportent rien.
- Si l’équipe vide sa pile avant la fin du chrono, le tour s’arrête et on enregistre le temps utilisé, hors pauses.

### Points de manche

À la fin de la manche, les équipes sont classées selon le nombre de mots trouvés pendant cette manche.

- 1 mot trouvé pendant le tour = 1 mot au classement de manche, pas encore le score final.
- Avec N équipes, la 1re place prend N points, la 2e N-1, etc.
- Égalité de mots : les équipes prennent les mêmes points, le rang suivant est sauté. Exemple à 4 équipes : deux 2es prennent 3 points chacune, la suivante prend 1 point.
- Exception : si des équipes à égalité ont **toutes vidé leur pile**, on les départage au temps utilisé. La plus rapide passe devant.
- Si elles sont à égalité de mots **sans** avoir toutes vidé leur pile, pas de départage au temps.

Le score de la partie est la somme des points de rang des 3 manches.

### Fin de partie

Après la manche 3, l’équipe avec le plus de points de rang gagne. En cas d’égalité finale, décision builder : victoire partagée, affichée clairement.

## Screens

### Accueil

- Créer une partie (animateur).
- Rejoindre une partie (téléphone), avec code.

### Animateur — réglages

- Nombre d’équipes, mots par équipe, chrono.
- Code de partie visible, pour que les téléphones rejoignent.
- Les réglages se font sur l’ordi de l’animateur.

### Télé — vue publique, visible de tous

- Manche en cours et consigne (mime / mime + bruitage / bruitage).
- Équipe en cours.
- Chrono de cette équipe.
- Sous-thème du mot en cours, ex. `(anime)`, sans le mot.
- Scores de points de rang.
- Mots trouvés dans le tour en cours.
- Journal : messages du type « Équipe B a trouvé un mot », « Mot passé ».
- Aucun contrôle de jeu. Aucun mot secret.

### Animateur — contrôles, sur l’ordi

- Tout ce que montre la télé, plus le mot en cours si l’ordi reste hors de vue. Si l’ordi est visible, le mot reste masqué comme sur la télé.
- Lancer un tour, pause / reprise, tour suivant, manche suivante.
- Boutons **+ / −** pour corriger les points de rang d’une équipe.
- Indicateur : téléphone mimeur connecté ou non.

### Animateur — fin de tour / fin de manche

- Fin de tour : mots trouvés, temps utilisé.
- Fin de manche : classement, points attribués, scores cumulés.
- L’animateur lance le tour suivant / la manche suivante depuis l’ordi.

### Téléphone mimeur

- Rejoindre avec le code.
- En attente hors tour.
- Au début de son tour : bouton **C’est parti**, puis le chrono démarre.
- Pendant son tour : mot en grand, sous-thème, boutons **Trouvé** et **Passer**.
- Un seul téléphone mimeur actif par tour. Décision : le premier téléphone qui rejoint devient le mimeur de la partie ; l’animateur peut le remplacer si besoin. Les autres téléphones restent en salle d’attente.

## Word banks

Chaque mot a un sous-thème affiché entre parenthèses.

### Manche 1 — Mime — sous-thèmes `film tamoul` / `film très connu`

Films tamouls : Baasha, Enthiran (Robot), Sivaji, Muthu, Padayappa, Kabali, Jailer, Leo, Vikram, Master, Mersal, Theri, Bigil, Ghilli, Thuppakki, Kaththi, Anniyan, Ghajini, Singam, Kaithi, Chandramukhi, Indian, Kanchana, Mankatha, Thalapathi, Asuran, Naan Ee, Coolie, Pokkiri, Aadukalam

Films très connus : Titanic, Avatar, Jurassic Park, Les Dents de la mer, King Kong, Spider-Man, Batman, Superman, Iron Man, Harry Potter, Star Wars, Matrix, Rocky, Terminator, Gladiator, Pirates des Caraïbes, Indiana Jones, James Bond, Transformers, Fast and Furious, Joker, Barbie, SOS Fantômes, Deadpool, Black Panther, Taxi, Hulk, Le Seigneur des anneaux, Hunger Games, Men in Black

### Manche 2 — Mime + bruitage

Anime : Naruto, Dragon Ball, One Piece, Pokémon, Death Note, L'Attaque des Titans, Demon Slayer, One Punch Man, Olive et Tom, Bleach, Détective Conan, My Hero Academia, Hunter x Hunter, Jujutsu Kaisen, Beyblade

Dessin animé : Tom et Jerry, Bob l'éponge, Scooby-Doo, Les Simpson, La Panthère rose, Titi et Grosminet, Foot 2 rue, Les Schtroumpfs, Inspecteur Gadget, Oggy et les Cafards, Bugs Bunny, Totally Spies, Les Tortues Ninja, La Pat' Patrouille, Les Minions, Dora l'exploratrice, My Little Pony, Trotro, Les Zinzins de l'espace

Disney : Le Roi Lion, La Reine des neiges, Aladdin, La Petite Sirène, Blanche-Neige, Cendrillon, Pinocchio, Peter Pan, Dumbo, Bambi, Le Livre de la jungle, Raiponce, Toy Story, Ratatouille, Le Monde de Nemo, Tarzan, Mulan, Vaiana, Cars, Les Indestructibles

DreamWorks : Shrek, Kung Fu Panda, Madagascar, Dragons, Baby Boss

Autre : L'Âge de glace (`dessin animé`)

### Manche 3 — Bruitage

Animaux : Coq, Moustique, Chien, Chat, Vache, Mouton, Cochon, Cheval, Âne, Canard, Lion, Loup, Singe, Serpent, Grenouille, Éléphant, Hibou, Corbeau, Pigeon, Dindon

Objets : Aspirateur, Micro-ondes, Klaxon, Réveil, Sèche-cheveux, Perceuse, Tronçonneuse, Marteau, Moto, Train, Hélicoptère, Ambulance, Sonnette, Téléphone, Machine à laver, Mixeur, Tondeuse à gazon, Sifflet, Horloge, Ballon qui se dégonfle, Porte qui grince, Feu d'artifice, Imprimante, Cloche, Tambour

Quotidien : Ronfler, Éternuer, Se brosser les dents, Se moucher, Tirer la chasse d'eau, Applaudir, Faire un bisou, Tousser, Se gargariser, Avoir le hoquet, Boire à la paille, Croquer une pomme, Frapper à la porte, Bébé qui pleure, Déboucher une bouteille

## Calls made during review

- Vue publique sur la télé, contrôles sur l’ordi.
- Mot uniquement sur le téléphone du mimeur ; la télé montre seulement le sous-thème.
- Chrono démarré par **C’est parti** sur le téléphone.
- Tour bloqué sans téléphone mimeur.
- Pause manuelle possible ; le temps de pause est exclu du temps utilisé.
- **+ / −** corrigent les points de rang, pas le nombre de mots du tour.
- En cas d’égalité finale, victoire partagée.

## Left to the builder

- Stack technique, tant que c’est une webapp locale simple.
- Style visuel, lisible sur téléphone et sur télé.
- Détail du code de partie.
- Rotation éventuelle de l’équipe qui commence chaque manche.
- Textes exacts du journal, tant que trouvé / passé restent clairs.
- Gestion d’une déconnexion en cours de tour : pause du chrono et reconnexion.

## Success

Une soirée à 4 équipes peut : créer la partie, rejoindre avec un téléphone, jouer les 3 manches, voir sur la télé le chrono, les scores, le journal et le sous-thème sans le mot, corriger un score, et obtenir un classement final cohérent avec les règles ci-dessus.
