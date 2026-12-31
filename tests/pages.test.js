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
