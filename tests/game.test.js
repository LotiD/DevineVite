import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame, claimTeamPhone, prepareTurn, mimeurReady,
  markFound, passWord, pauseGame, resumeGame, tick, adjustRankPoints,
} from "../src/game.js";

test("turn cannot start without a mimeur", () => {
  const game = createGame({ random: () => 0.2 });
  assert.throws(() => prepareTurn(game), /téléphone/i);
});

test("ready starts the timer, found scores, pass recycles the last word", () => {
  const game = createGame({ teamCount: 2, wordsPerTeam: 1, turnSeconds: 60, random: () => 0.1 });
  claimTeamPhone(game, "phone-1", "A");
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
  claimTeamPhone(game, "phone-1", "A");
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
