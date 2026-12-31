function pack(subtheme, texts) {
  return texts.map((text) => ({ text, subtheme }));
}

export const ROUNDS = [
  {
    id: 1,
    mode: "mime",
    title: "Mime — Films tamouls / films très connus",
    words: [
      ...pack("film tamoul", [
        "Baasha", "Enthiran (Robot)", "Sivaji", "Muthu", "Padayappa", "Kabali", "Jailer", "Leo",
        "Vikram", "Master", "Mersal", "Theri", "Bigil", "Ghilli", "Thuppakki", "Kaththi", "Anniyan",
        "Ghajini", "Singam", "Kaithi", "Chandramukhi", "Indian", "Kanchana", "Mankatha", "Thalapathi",
        "Asuran", "Naan Ee", "Coolie", "Pokkiri", "Aadukalam",
      ]),
      ...pack("film très connu", [
        "Titanic", "Avatar", "Jurassic Park", "Les Dents de la mer", "King Kong", "Spider-Man",
        "Batman", "Superman", "Iron Man", "Harry Potter", "Star Wars", "Matrix", "Rocky",
        "Terminator", "Gladiator", "Pirates des Caraïbes", "Indiana Jones", "James Bond",
        "Transformers", "Fast and Furious", "Joker", "Barbie", "SOS Fantômes", "Deadpool",
        "Black Panther", "Taxi", "Hulk", "Le Seigneur des anneaux", "Hunger Games", "Men in Black",
      ]),
    ],
  },
  {
    id: 2,
    mode: "mime+bruitage",
    title: "Mime + bruitage — Anime / dessins animés / Disney / DreamWorks",
    words: [
      ...pack("anime", [
        "Naruto", "Dragon Ball", "One Piece", "Pokémon", "Death Note", "L'Attaque des Titans",
        "Demon Slayer", "One Punch Man", "Olive et Tom", "Bleach", "Détective Conan",
        "My Hero Academia", "Hunter x Hunter", "Jujutsu Kaisen", "Beyblade",
      ]),
      ...pack("dessin animé", [
        "Tom et Jerry", "Bob l'éponge", "Scooby-Doo", "Les Simpson", "La Panthère rose",
        "Titi et Grosminet", "Foot 2 rue", "Les Schtroumpfs", "Inspecteur Gadget",
        "Oggy et les Cafards", "Bugs Bunny", "Totally Spies", "Les Tortues Ninja",
        "La Pat' Patrouille", "Les Minions", "Dora l'exploratrice", "My Little Pony", "Trotro",
        "Les Zinzins de l'espace", "L'Âge de glace",
      ]),
      ...pack("Disney", [
        "Le Roi Lion", "La Reine des neiges", "Aladdin", "La Petite Sirène", "Blanche-Neige",
        "Cendrillon", "Pinocchio", "Peter Pan", "Dumbo", "Bambi", "Le Livre de la jungle",
        "Raiponce", "Toy Story", "Ratatouille", "Le Monde de Nemo", "Tarzan", "Mulan", "Vaiana",
        "Cars", "Les Indestructibles",
      ]),
      ...pack("DreamWorks", [
        "Shrek", "Kung Fu Panda", "Madagascar", "Dragons", "Baby Boss",
      ]),
    ],
  },
  {
    id: 3,
    mode: "bruitage",
    title: "Bruitage — Objets / quotidien / animaux",
    words: [
      ...pack("animal", [
        "Coq", "Moustique", "Chien", "Chat", "Vache", "Mouton", "Cochon", "Cheval", "Âne", "Canard",
        "Lion", "Loup", "Singe", "Serpent", "Grenouille", "Éléphant", "Hibou", "Corbeau", "Pigeon",
        "Dindon",
      ]),
      ...pack("objet", [
        "Aspirateur", "Micro-ondes", "Klaxon", "Réveil", "Sèche-cheveux", "Perceuse", "Tronçonneuse",
        "Marteau", "Moto", "Train", "Hélicoptère", "Ambulance", "Sonnette", "Téléphone",
        "Machine à laver", "Mixeur", "Tondeuse à gazon", "Sifflet", "Horloge",
        "Ballon qui se dégonfle", "Porte qui grince", "Feu d'artifice", "Imprimante", "Cloche",
        "Tambour",
      ]),
      ...pack("quotidien", [
        "Ronfler", "Éternuer", "Se brosser les dents", "Se moucher", "Tirer la chasse d'eau",
        "Applaudir", "Faire un bisou", "Tousser", "Se gargariser", "Avoir le hoquet",
        "Boire à la paille", "Croquer une pomme", "Frapper à la porte", "Bébé qui pleure",
        "Déboucher une bouteille",
      ]),
    ],
  },
];

export function getRound(roundIndex) {
  return ROUNDS[roundIndex];
}
