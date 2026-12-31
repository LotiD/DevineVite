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
