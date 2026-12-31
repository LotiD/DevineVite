import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame, claimTeamPhone, prepareTurn, mimeurReady, markFound, finishTurnAndContinue,
} from "../src/game.js";

test("validating a turn hands the next turn to the following team", () => {
  const game = createGame({ teamCount: 2, wordsPerTeam: 1, turnSeconds: 60, random: () => 0.2 });
  claimTeamPhone(game, "phone-a", "A");
  claimTeamPhone(game, "phone-b", "B");
  prepareTurn(game);
  mimeurReady(game, 0);
  markFound(game, 1000);
  finishTurnAndContinue(game);
  assert.equal(game.currentTeamIndex, 1);
  prepareTurn(game);
  assert.equal(game.teams[game.currentTeamIndex].id, "B");
});
