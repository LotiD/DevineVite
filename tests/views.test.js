import test from "node:test";
import assert from "node:assert/strict";
import { createGame, claimTeamPhone, prepareTurn, mimeurReady } from "../src/game.js";
import { publicView, hostView, mimeurView } from "../src/views.js";

test("public view shows subtheme and never the word", () => {
  const game = createGame({ random: () => 0.25 });
  claimTeamPhone(game, "phone-1", "A");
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
  claimTeamPhone(game, "phone-1", "A");
  prepareTurn(game);
  mimeurReady(game, 0);
  assert.equal(mimeurView(game).currentWord, game.currentWord.text);
  assert.equal(hostView(game).canPause, true);
});
