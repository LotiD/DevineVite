# DevineVite

Jeu de mime / bruitage pour une soirée, sur le réseau local.

## Lancer

```bash
npm install
npm start
```

Ouvre `http://localhost:3000` sur l’ordi de l’animateur.

Depuis la télé et les téléphones, utilise l’adresse IP de l’ordi, par exemple `http://192.168.1.20:3000`.

## Écrans

- `/` : créer ou rejoindre une partie
- `/host` : contrôles animateur
- `/tv?code=ABCD` : vue publique, sans le mot
- `/play?code=ABCD` : téléphone du mimeur

## Tests

```bash
npm test
```
