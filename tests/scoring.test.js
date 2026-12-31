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
