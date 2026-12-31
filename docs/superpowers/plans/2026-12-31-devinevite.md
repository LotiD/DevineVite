# DevineVite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construire une webapp locale de soirée où le mimeur joue sur téléphone et la télé affiche chrono, scores, journal et sous-thème, sans jamais montrer le mot.

**Architecture:** Un serveur Node local sert les pages et synchronise l’état par WebSocket. La logique de jeu vit dans des modules purs testables. Trois vues sanitizées sont dérivées du même état : `public` (télé, sans mot), `host` (ordi animateur), `mimeur` (téléphone, avec mot).

**Tech Stack:** Node.js 24, Express, `ws`, HTML/CSS/JS sans framework, tests `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-30-devinevite-design.md`

## Global Constraints

- Interface en français.
- Soirée locale : l’ordi animateur et les téléphones sont sur le même réseau.
- Listes actuelles : 60 mots par manche, prévues pour 4 équipes × 15 mots.
- Défauts : 4 équipes, 15 mots par équipe, 60 secondes.
- Manche 1 : Mime — Films tamouls / films très connus.
- Manche 2 : Mime + bruitage — Anime / dessins animés / Disney / DreamWorks.
- Manche 3 : Bruitage — Objets / quotidien / animaux.
- Le mot n’apparaît jamais dans la vue publique.
- Pas de commit tant que l’utilisateur ne l’a pas demandé.
- Pas de base de données.

## Review Focus

- Une payload télé ou un message WebSocket public ne doit jamais contenir le texte du mot ; le test de `publicView` l’épingle.
- Un code de partie faux ou vide doit être refusé avec un message clair, sans créer de partie fantôme.
- Si le mimeur se déconnecte pendant un tour, le chrono se met en pause tout seul et reprend après reconnexion.
- Un **Passer** alors qu’il ne reste qu’un mot doit réafficher ce même mot, sans bloquer le tour.
- Les boutons **+ / −** ne doivent pas faire descendre les points de rang sous 0.

## File map

- `package.json` — scripts `start` et `test`, dépendances Express et `ws`.
- `src/words.js` — banques de mots et sous-thèmes.
- `src/deal.js` — mélange et distribution des piles.
- `src/scoring.js` — classement de manche et vainqueur final.
- `src/game.js` — machine d’états de la partie.
- `src/views.js` — vues `public`, `host`, `mimeur`.
- `server.js` — HTTP, fichiers statiques, WebSocket, rooms.
- `public/index.html` — accueil créer / rejoindre.
- `public/host.html` — contrôles animateur.
- `public/tv.html` — vue publique.
- `public/play.html` — téléphone mimeur.
- `public/styles.css` — lisible téléphone et télé.
- `public/client.js` — connexion WebSocket et rendu.
- `tests/*.test.js` — tests unitaires de la logique.
- `README.md` — lancer la partie sur le réseau local.

---

### Task 1: Scaffold and word banks

**Files:**
- Create: `package.json`
- Create: `src/words.js`
- Create: `tests/words.test.js`
- Create: `.gitignore`

**Interfaces:**
- Consumes: nothing
- Produces: `ROUNDS` array of 3 items `{ id, mode, title, words: [{ text, subtheme }] }`; `getRound(roundIndex)` returns `ROUNDS[roundIndex]`.

- [ ] **Step 1: Write the failing test**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { ROUNDS, getRound } from "../src/words.js";

test("each round has 60 unique words with subthemes", () => {
  assert.equal(ROUNDS.length, 3);
  for (const round of ROUNDS) {
    assert.equal(round.words.length, 60);
    const texts = round.words.map((word) => word.text);
    assert.equal(new Set(texts).size, 60);
    for (const word of round.words) {
      assert.equal(typeof word.subtheme, "string");
      assert.ok(word.subtheme.length > 0);
    }
  }
});

test("round modes and sample subthemes match the spec", () => {
  assert.equal(getRound(0).mode, "mime");
  assert.equal(getRound(1).mode, "mime+bruitage");
  assert.equal(getRound(2).mode, "bruitage");
  assert.equal(getRound(0).words.find((w) => w.text === "Baasha").subtheme, "film tamoul");
  assert.equal(getRound(0).words.find((w) => w.text === "Titanic").subtheme, "film très connu");
  assert.equal(getRound(1).words.find((w) => w.text === "Naruto").subtheme, "anime");
  assert.equal(getRound(2).words.find((w) => w.text === "Coq").subtheme, "animal");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/words.test.js`
Expected: FAIL because `src/words.js` does not exist.

- [ ] **Step 3: Create `package.json`, `.gitignore`, and `src/words.js` with the exact spec lists**

`package.json` scripts: `"start": "node server.js"`, `"test": "node --test tests/*.test.js"`. Dependencies: `express`, `ws`. `.gitignore`: `node_modules/`. Copy every word and subtheme from the spec. `L'Âge de glace` uses subtheme `dessin animé`. Round 3 subthemes: `animal`, `objet`, `quotidien`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm install` then `node --test tests/words.test.js`
Expected: PASS

---

### Task 2: Deal piles

**Files:**
- Create: `src/deal.js`
- Create: `tests/deal.test.js`

**Interfaces:**
- Consumes: word objects `{ text, subtheme }` from Task 1
- Produces: `effectiveWordsPerTeam(teamCount, wordsPerTeam, bankSize = 60) -> number`; `dealRound(words, teamCount, wordsPerTeam, random = Math.random) -> { piles: Array<Array<{text, subtheme}>>, wordsPerTeam: number }`

- [ ] **Step 1: Write the failing test**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { dealRound, effectiveWordsPerTeam } from "../src/deal.js";

const bank = Array.from({ length: 60 }, (_, i) => ({ text: `M${i}`, subtheme: "x" }));

test("4 teams get 15 distinct words each", () => {
  const { piles, wordsPerTeam } = dealRound(bank, 4, 15, () => 0.5);
  assert.equal(wordsPerTeam, 15);
  assert.equal(piles.length, 4);
  const all = piles.flat().map((w) => w.text);
  assert.equal(all.length, 60);
  assert.equal(new Set(all).size, 60);
});

test("too many requested words shrinks evenly", () => {
  assert.equal(effectiveWordsPerTeam(5, 15, 60), 12);
  const { piles, wordsPerTeam } = dealRound(bank, 5, 15, () => 0.3);
  assert.equal(wordsPerTeam, 12);
  assert.equal(piles.every((pile) => pile.length === 12), true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/deal.test.js`
Expected: FAIL because `src/deal.js` does not exist.

- [ ] **Step 3: Implement `effectiveWordsPerTeam` and `dealRound`**

If `teamCount * wordsPerTeam > bankSize`, use `Math.floor(bankSize / teamCount)`. Shuffle a copy, then deal `wordsPerTeam` words to each team. Unused words are discarded.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/deal.test.js`
Expected: PASS

---

### Task 3: Round ranking and final winner

**Files:**
- Create: `src/scoring.js`
- Create: `tests/scoring.test.js`

**Interfaces:**
- Consumes: turn results `{ teamId, found, emptied, timeUsedMs }`
- Produces: `rankRound(results, teamCount) -> [{ teamId, rank, points }]`; `finalStandings(teams) -> [{ teamId, rankPoints, sharedWin }]` where `teams` is `[{ teamId, rankPoints }]`

- [ ] **Step 1: Write the failing test**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { rankRound, finalStandings } from "../src/scoring.js";

test("example ranking gives 4, 3, 2, 1", () => {
  const ranked = rankRound([
    { teamId: "A", found: 6, emptied: false, timeUsedMs: 60000 },
    { teamId: "B", found: 2, emptied: false, timeUsedMs: 60000 },
    { teamId: "C", found: 8, emptied: false, timeUsedMs: 60000 },
    { teamId: "D", found: 13, emptied: false, timeUsedMs: 60000 },
  ], 4);
  const byId = Object.fromEntries(ranked.map((row) => [row.teamId, row]));
  assert.equal(byId.D.points, 4);
  assert.equal(byId.C.points, 3);
  assert.equal(byId.A.points, 2);
  assert.equal(byId.B.points, 1);
});

test("tied teams share points and skip the next rank", () => {
  const ranked = rankRound([
    { teamId: "A", found: 10, emptied: false, timeUsedMs: 60000 },
    { teamId: "B", found: 7, emptied: false, timeUsedMs: 60000 },
    { teamId: "C", found: 7, emptied: false, timeUsedMs: 60000 },
    { teamId: "D", found: 1, emptied: false, timeUsedMs: 60000 },
  ], 4);
  const byId = Object.fromEntries(ranked.map((row) => [row.teamId, row]));
  assert.equal(byId.B.points, 3);
  assert.equal(byId.C.points, 3);
  assert.equal(byId.D.points, 1);
});

test("emptied piles break a found-count tie by faster time", () => {
  const ranked = rankRound([
    { teamId: "A", found: 15, emptied: true, timeUsedMs: 41000 },
    { teamId: "B", found: 15, emptied: true, timeUsedMs: 52000 },
    { teamId: "C", found: 4, emptied: false, timeUsedMs: 60000 },
    { teamId: "D", found: 3, emptied: false, timeUsedMs: 60000 },
  ], 4);
  const byId = Object.fromEntries(ranked.map((row) => [row.teamId, row]));
  assert.equal(byId.A.points, 4);
  assert.equal(byId.B.points, 3);
});

test("final tie is a shared win", () => {
  const standing = finalStandings([
    { teamId: "A", rankPoints: 8 },
    { teamId: "B", rankPoints: 8 },
    { teamId: "C", rankPoints: 5 },
  ]);
  assert.equal(standing.find((row) => row.teamId === "A").sharedWin, true);
  assert.equal(standing.find((row) => row.teamId === "B").sharedWin, true);
  assert.equal(standing.find((row) => row.teamId === "C").sharedWin, false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/scoring.test.js`
Expected: FAIL because `src/scoring.js` does not exist.

- [ ] **Step 3: Implement `rankRound` and `finalStandings`**

Sort by `found` descending. If two teams have the same `found` and both `emptied`, the smaller `timeUsedMs` ranks higher. Otherwise equal `found` means equal rank. Points = `teamCount - rank + 1` using competition ranking (1, 2, 2, 4). `sharedWin` is true for every team whose `rankPoints` equals the max.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/scoring.test.js`
Expected: PASS

---

### Task 4: Game state machine

**Files:**
- Create: `src/game.js`
- Create: `tests/game.test.js`

**Interfaces:**
- Consumes: `getRound`, `dealRound`, `rankRound`, `finalStandings`
- Produces:
  - `createGame({ teamCount = 4, wordsPerTeam = 15, turnSeconds = 60, random })`
  - `connectMimeur(game, clientId)`
  - `replaceMimeur(game, clientId)`
  - `prepareTurn(game)` — host starts a turn; fails if no mimeur
  - `mimeurReady(game, nowMs)`
  - `markFound(game, nowMs)`
  - `passWord(game)`
  - `pauseGame(game, nowMs)`
  - `resumeGame(game, nowMs)`
  - `tick(game, nowMs)`
  - `adjustRankPoints(game, teamId, delta)`
  - `finishTurnAndContinue(game)`
  - Game state fields later tasks rely on: `code`, `phase` (`lobby|ready|playing|paused|turnEnd|roundEnd|gameEnd`), `roundIndex`, `currentTeamIndex`, `teams`, `currentWord`, `remainingMs`, `log`, `mimeurId`, `mimeurConnected`

- [ ] **Step 1: Write the failing test**

```js
import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame, connectMimeur, prepareTurn, mimeurReady,
  markFound, passWord, pauseGame, resumeGame, tick, adjustRankPoints,
} from "../src/game.js";

test("turn cannot start without a mimeur", () => {
  const game = createGame({ random: () => 0.2 });
  assert.throws(() => prepareTurn(game), /mimeur/i);
});

test("ready starts the timer, found scores, pass recycles the last word", () => {
  const game = createGame({ teamCount: 2, wordsPerTeam: 1, turnSeconds: 60, random: () => 0.1 });
  connectMimeur(game, "phone-1");
  prepareTurn(game);
  assert.equal(game.phase, "ready");
  mimeurReady(game, 1000);
  assert.equal(game.phase, "playing");
  const only = game.currentWord.text;
  passWord(game);
  assert.equal(game.currentWord.text, only);
  markFound(game, 4000);
  assert.equal(game.teams[0].foundThisRound, 1);
  assert.equal(game.phase, "turnEnd");
  assert.equal(game.teams[0].emptied, true);
});

test("pause excludes idle time and rank points stay >= 0", () => {
  const game = createGame({ random: () => 0.4 });
  connectMimeur(game, "phone-1");
  prepareTurn(game);
  mimeurReady(game, 0);
  pauseGame(game, 5000);
  tick(game, 20000);
  assert.equal(game.remainingMs, 55000);
  resumeGame(game, 20000);
  tick(game, 25000);
  assert.equal(game.remainingMs, 50000);
  adjustRankPoints(game, game.teams[0].id, -3);
  assert.equal(game.teams[0].rankPoints, 0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/game.test.js`
Expected: FAIL because `src/game.js` does not exist.

- [ ] **Step 3: Implement the game functions in `src/game.js`**

`createGame` builds teams `Équipe A`… and a 4-letter room code. `prepareTurn` deals the round on first turn of that round, sets `phase` to `ready`, and requires `mimeurConnected`. `passWord` moves the current word to the end of the current pile; if it is the only remaining word, it stays current. `markFound` increments `foundThisRound`, logs `"{team} a trouvé un mot"`. `passWord` logs `"Mot passé"`. Timer expiry or empty pile sets `turnEnd` and stores `timeUsedMs`. After the last team of a round, `rankRound` adds points and sets `roundEnd`. After round 3, set `gameEnd`. `adjustRankPoints` clamps at 0. Disconnect handling can live in the server task by calling `pauseGame`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/game.test.js`
Expected: PASS

---

### Task 5: Sanitized views

**Files:**
- Create: `src/views.js`
- Create: `tests/views.test.js`

**Interfaces:**
- Consumes: game state from Task 4
- Produces: `publicView(game)`, `hostView(game)`, `mimeurView(game)`

- [ ] **Step 1: Write the failing test**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, connectMimeur, prepareTurn, mimeurReady } from "../src/game.js";
import { publicView, hostView, mimeurView } from "../src/views.js";

test("public view shows subtheme and never the word", () => {
  const game = createGame({ random: () => 0.25 });
  connectMimeur(game, "phone-1");
  prepareTurn(game);
  mimeurReady(game, 0);
  const view = publicView(game);
  const payload = JSON.stringify(view);
  assert.equal(view.currentSubtheme, game.currentWord.subtheme);
  assert.equal(payload.includes(game.currentWord.text), false);
  assert.equal("currentWord" in view, false);
});

test("mimeur view includes the word, host view includes controls", () => {
  const game = createGame({ random: () => 0.25 });
  connectMimeur(game, "phone-1");
  prepareTurn(game);
  mimeurReady(game, 0);
  assert.equal(mimeurView(game).currentWord, game.currentWord.text);
  assert.equal(hostView(game).canPause, true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/views.test.js`
Expected: FAIL because `src/views.js` does not exist.

- [ ] **Step 3: Implement the three views**

`publicView` copies scores, timer, log, round title, mode, team name, found count, `currentSubtheme`. It must omit every word text, including leftover piles. `hostView` may include `currentWord` plus control flags. `mimeurView` includes `currentWord` only when `phase` is `playing` or `paused`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/views.test.js`
Expected: PASS

---

### Task 6: Local server and realtime rooms

**Files:**
- Create: `server.js`
- Create: `tests/server-views.test.js`

**Interfaces:**
- Consumes: game functions and views
- Produces: HTTP server on port `3000`; routes `/`, `/host`, `/tv`, `/play`; WebSocket messages `{ type, ... }`

- [ ] **Step 1: Write the failing test**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { publicView } from "../src/views.js";
import { createGame, connectMimeur, prepareTurn, mimeurReady } from "../src/game.js";

test("broadcast payload for tv stays free of secret words", () => {
  const game = createGame({ random: () => 0.33 });
  connectMimeur(game, "phone-1");
  prepareTurn(game);
  mimeurReady(game, 0);
  const message = { type: "state", role: "tv", state: publicView(game) };
  assert.equal(JSON.stringify(message).includes(game.currentWord.text), false);
});
```

Also add a test that joining with an empty or unknown code is rejected. Put the reject helper in `server.js` as `assertJoinCode(rooms, code)`.

```js
import { assertJoinCode } from "../server.js";

test("unknown room code is rejected", () => {
  assert.throws(() => assertJoinCode(new Map(), "ZZZZ"), /introuvable/i);
  assert.throws(() => assertJoinCode(new Map(), ""), /code/i);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/server-views.test.js`
Expected: FAIL because `server.js` does not export `assertJoinCode`.

- [ ] **Step 3: Implement `server.js`**

Serve `public/`. Create a room on host create. Roles: `host`, `tv`, `play`. First `play` client becomes mimeur. If mimeur socket closes during `playing`, call `pauseGame`. On reconnect with same client id, restore mimeur and allow resume. Broadcast the matching sanitized view after every action. Reject unknown codes with `Partie introuvable` and empty codes with `Code requis`. Listen on `0.0.0.0:3000` and print the local URL.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/server-views.test.js`
Expected: PASS

---

### Task 7: Screens

**Files:**
- Create: `public/index.html`
- Create: `public/host.html`
- Create: `public/tv.html`
- Create: `public/play.html`
- Create: `public/styles.css`
- Create: `public/client.js`
- Create: `README.md`

**Interfaces:**
- Consumes: WebSocket protocol from Task 6
- Produces: playable UI in French

- [ ] **Step 1: Write a failing smoke check**

Create `tests/pages.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("tv page has no word placeholder", () => {
  const html = readFileSync(new URL("../public/tv.html", import.meta.url), "utf8");
  assert.match(html, /chrono/i);
  assert.equal(/id="word"/.test(html), false);
});

test("play page has ready, found and pass actions", () => {
  const html = readFileSync(new URL("../public/play.html", import.meta.url), "utf8");
  assert.match(html, /C'est parti/);
  assert.match(html, /Trouvé/);
  assert.match(html, /Passer/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/pages.test.js`
Expected: FAIL because the HTML files do not exist.

- [ ] **Step 3: Build the four pages and shared client**

Accueil: créer une partie / rejoindre avec code. Host: réglages, code, lien télé, lancer le tour, pause, +/−, mimeur connecté, mot visible seulement sur cette page. TV: gros chrono, scores, journal, sous-thème, jamais le mot. Play: attente, **C'est parti**, mot, **Trouvé**, **Passer**. `README.md` explique `npm start` et l’ouverture de `http://IP:3000` depuis la télé et le téléphone.

- [ ] **Step 4: Run all tests**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Verify the party flow in the browser**

Start `npm start`. Open host, TV, and play. Play one short turn: ready, found, pass, pause, score correction. Confirm the TV never shows the word and does show the subtheme.

---

## Self-review notes

- Spec screens, scoring, deal rules, secret word, pause, mimeur-ready, and 3 rounds each map to a task.
- Review Focus items are covered by Tasks 4, 5, and 6.
- Commit steps are omitted because the user has not asked for commits.
