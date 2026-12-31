import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame, claimTeamPhone, prepareTurn, mimeurReady, markFound,
  finishTurnAndContinue, disconnectMimeur, resumeGame,
} from "../src/game.js";
import { mimeurView, waitingView, hostView } from "../src/views.js";
import { finalStandings } from "../src/scoring.js";
import { canJoinHost } from "../server.js";

test("a second phone waiting view never includes the secret word", () => {
  const game = createGame({ random: () => 0.21 });
  claimTeamPhone(game, "phone-1", "A");
  prepareTurn(game);
  mimeurReady(game, 0);
  const waiting = waitingView(game);
  assert.equal(JSON.stringify(waiting).includes(game.currentWord.text), false);
  assert.equal(mimeurView(game).currentWord, game.currentWord.text);
});

test("host join requires the creator token", () => {
  assert.equal(canJoinHost({ hostToken: "secret" }, "secret"), true);
  assert.equal(canJoinHost({ hostToken: "secret" }, "nope"), false);
});

test("prepareTurn is blocked at turn end so ranking cannot be skipped", () => {
  const game = createGame({ teamCount: 2, wordsPerTeam: 1, turnSeconds: 60, random: () => 0.2 });
  claimTeamPhone(game, "phone-1", "A");
  prepareTurn(game);
  mimeurReady(game, 0);
  markFound(game, 1000);
  assert.equal(game.phase, "turnEnd");
  assert.equal(hostView(game).canPrepareTurn, false);
  assert.throws(() => prepareTurn(game), /valider/i);
});

test("mimeur reconnect resumes a disconnect pause", () => {
  const game = createGame({ random: () => 0.3 });
  claimTeamPhone(game, "phone-1", "A");
  prepareTurn(game);
  mimeurReady(game, 0);
  disconnectMimeur(game, "phone-1", 2000);
  assert.equal(game.phase, "paused");
  claimTeamPhone(game, "phone-1", "A");
  assert.equal(game.phase, "playing");
});

test("resume stays blocked while mimeur is disconnected", () => {
  const game = createGame({ random: () => 0.3 });
  claimTeamPhone(game, "phone-1", "A");
  prepareTurn(game);
  mimeurReady(game, 0);
  disconnectMimeur(game, "phone-1", 2000);
  resumeGame(game, 3000);
  assert.equal(game.phase, "paused");
});

test("final standings keep team ids from game teams", () => {
  const standing = finalStandings([
    { id: "A", rankPoints: 8 },
    { id: "B", rankPoints: 5 },
  ]);
  assert.equal(standing[0].teamId, "A");
});
