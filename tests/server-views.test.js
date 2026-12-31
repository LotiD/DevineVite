import test from "node:test";
import assert from "node:assert/strict";
import { publicView } from "../src/views.js";
import { createGame, claimTeamPhone, prepareTurn, mimeurReady } from "../src/game.js";
import { assertJoinCode } from "../server.js";

test("broadcast payload for tv stays free of secret words", () => {
  const game = createGame({ random: () => 0.33 });
  claimTeamPhone(game, "phone-1", "A");
  prepareTurn(game);
  mimeurReady(game, 0);
  const message = { type: "state", role: "tv", state: publicView(game) };
  assert.equal(JSON.stringify(message).includes(game.currentWord.text), false);
});

test("unknown room code is rejected", () => {
  assert.throws(() => assertJoinCode(new Map(), "ZZZZ"), /introuvable/i);
  assert.throws(() => assertJoinCode(new Map(), ""), /code/i);
});
