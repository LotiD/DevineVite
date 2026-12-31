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
