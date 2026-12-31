import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame, claimTeamPhone, prepareTurn, mimeurReady, markFound, finishTurnAndContinue,
} from "../src/game.js";
import { mimeurView, waitingView } from "../src/views.js";

test("a phone claims one team and another phone cannot take it", () => {
  const game = createGame({ teamCount: 2, random: () => 0.2 });
  claimTeamPhone(game, "phone-a", "A");
  assert.equal(game.teams[0].phoneId, "phone-a");
  assert.throws(() => claimTeamPhone(game, "phone-b", "A"), /déjà/i);
});

test("only the current team's phone can start the turn", () => {
  const game = createGame({ teamCount: 2, wordsPerTeam: 1, turnSeconds: 60, random: () => 0.2 });
  claimTeamPhone(game, "phone-b", "B");
  assert.throws(() => prepareTurn(game), /équipe A/i);
  claimTeamPhone(game, "phone-a", "A");
  prepareTurn(game);
  mimeurReady(game, 0);
  assert.equal(mimeurView(game, "phone-a").currentWord, game.currentWord.text);
  assert.equal(waitingView(game).currentWord, null);
});

test("after team A finishes, team B needs its own phone", () => {
  const game = createGame({ teamCount: 2, wordsPerTeam: 1, turnSeconds: 60, random: () => 0.2 });
  claimTeamPhone(game, "phone-a", "A");
  prepareTurn(game);
  mimeurReady(game, 0);
  markFound(game, 1000);
  finishTurnAndContinue(game);
  assert.throws(() => prepareTurn(game), /équipe B/i);
  claimTeamPhone(game, "phone-b", "B");
  prepareTurn(game);
  assert.equal(game.currentTeamIndex, 1);
});
