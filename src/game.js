import { getRound } from "./words.js";
import { dealRound } from "./deal.js";
import { rankRound, finalStandings } from "./scoring.js";

const TEAM_NAMES = ["A", "B", "C", "D", "E", "F", "G", "H"];

function makeCode(random) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "";
  for (let i = 0; i < 4; i += 1) {
    code += alphabet[Math.floor(random() * alphabet.length)];
  }
  return code;
}

function currentTeam(game) {
  return game.teams[game.currentTeamIndex];
}

function syncMimeur(game) {
  const team = currentTeam(game);
  game.mimeurId = team?.phoneId ?? null;
  game.mimeurConnected = Boolean(team?.phoneConnected);
}

function teamByPhone(game, clientId) {
  return game.teams.find((team) => team.phoneId === clientId) ?? null;
}

function log(game, message) {
  game.log.unshift({ at: Date.now(), message });
  game.log = game.log.slice(0, 30);
}

function dealCurrentRound(game) {
  const round = getRound(game.roundIndex);
  const dealt = dealRound(round.words, game.teamCount, game.wordsPerTeam, game.random);
  game.wordsPerTeam = dealt.wordsPerTeam;
  game.teams.forEach((team, index) => {
    team.pile = dealt.piles[index].slice();
    team.foundThisRound = 0;
    team.emptied = false;
    team.timeUsedMs = 0;
  });
  game.roundDealt = true;
}

function showNextWord(game) {
  const team = currentTeam(game);
  game.currentWord = team.pile[0] ?? null;
}

function endTurn(game, nowMs) {
  const team = currentTeam(game);
  const elapsed = game.turnSeconds * 1000 - game.remainingMs;
  team.timeUsedMs = Math.max(0, elapsed);
  team.emptied = team.pile.length === 0;
  game.phase = "turnEnd";
  game.currentWord = null;
  game.pausedAt = null;
  game.runningSince = null;
  if (nowMs != null) game.lastTickAt = nowMs;
}

export function createGame({
  teamCount = 4,
  wordsPerTeam = 15,
  turnSeconds = 60,
  random = Math.random,
} = {}) {
  const teams = Array.from({ length: teamCount }, (_, index) => ({
    id: TEAM_NAMES[index] ?? String(index + 1),
    name: `Équipe ${TEAM_NAMES[index] ?? index + 1}`,
    rankPoints: 0,
    foundThisRound: 0,
    emptied: false,
    timeUsedMs: 0,
    pile: [],
    phoneId: null,
    phoneConnected: false,
  }));

  return {
    code: makeCode(random),
    phase: "lobby",
    teamCount,
    wordsPerTeam,
    turnSeconds,
    random,
    roundIndex: 0,
    currentTeamIndex: 0,
    teams,
    currentWord: null,
    remainingMs: turnSeconds * 1000,
    log: [],
    mimeurId: null,
    mimeurConnected: false,
    hostToken: makeCode(random) + makeCode(random),
    pausedByDisconnect: false,
    roundDealt: false,
    runningSince: null,
    pausedAt: null,
    lastTickAt: null,
    lastRoundRanking: null,
  };
}

export function claimTeamPhone(game, clientId, teamId) {
  const team = game.teams.find((item) => item.id === teamId);
  if (!team) throw new Error("Équipe introuvable");
  const already = teamByPhone(game, clientId);
  if (already && already.id !== teamId) {
    throw new Error("Ce téléphone est déjà lié à une autre équipe");
  }
  if (team.phoneId && team.phoneId !== clientId && team.phoneConnected) {
    throw new Error(`${team.name} a déjà un téléphone`);
  }
  team.phoneId = clientId;
  team.phoneConnected = true;
  syncMimeur(game);
  if (team.id === currentTeam(game)?.id && game.pausedByDisconnect && game.phase === "paused") {
    game.pausedByDisconnect = false;
    resumeGame(game, Date.now());
  }
}

export function connectMimeur(game, clientId) {
  const existing = teamByPhone(game, clientId);
  if (existing) claimTeamPhone(game, clientId, existing.id);
}

export function replaceMimeur(game, teamId = currentTeam(game)?.id) {
  const team = game.teams.find((item) => item.id === teamId);
  if (!team) return;
  team.phoneId = null;
  team.phoneConnected = false;
  syncMimeur(game);
}

export function disconnectMimeur(game, clientId, nowMs = Date.now()) {
  const team = teamByPhone(game, clientId);
  if (!team) return;
  team.phoneConnected = false;
  syncMimeur(game);
  if (team.id === currentTeam(game)?.id && game.phase === "playing") {
    pauseGame(game, nowMs);
    game.pausedByDisconnect = true;
  }
}

export function prepareTurn(game) {
  syncMimeur(game);
  if (!game.mimeurConnected) {
    throw new Error(`Le téléphone de l'${currentTeam(game).name} n'est pas connecté`);
  }
  if (game.phase === "turnEnd") {
    throw new Error("Valider le tour avant de continuer");
  }
  if (game.phase === "roundEnd") {
    game.roundIndex += 1;
    game.currentTeamIndex = 0;
    game.roundDealt = false;
  }
  if (!game.roundDealt) dealCurrentRound(game);
  game.phase = "ready";
  game.remainingMs = game.turnSeconds * 1000;
  game.runningSince = null;
  game.pausedAt = null;
  showNextWord(game);
}

export function mimeurReady(game, nowMs) {
  if (game.phase !== "ready") throw new Error("Le tour n'est pas prêt");
  game.phase = "playing";
  game.runningSince = nowMs;
  game.lastTickAt = nowMs;
}

export function tick(game, nowMs) {
  if (game.phase !== "playing" || game.runningSince == null) return;
  const delta = nowMs - game.lastTickAt;
  game.remainingMs = Math.max(0, game.remainingMs - delta);
  game.lastTickAt = nowMs;
  if (game.remainingMs === 0) endTurn(game, nowMs);
}

export function markFound(game, nowMs) {
  if (game.phase !== "playing") return;
  tick(game, nowMs);
  if (game.phase !== "playing") return;
  const team = currentTeam(game);
  team.pile.shift();
  team.foundThisRound += 1;
  log(game, `${team.name} a trouvé un mot`);
  if (team.pile.length === 0) {
    endTurn(game, nowMs);
    return;
  }
  showNextWord(game);
}

export function passWord(game) {
  if (game.phase !== "playing") return;
  const team = currentTeam(game);
  if (team.pile.length === 0) return;
  const word = team.pile.shift();
  team.pile.push(word);
  log(game, "Mot passé");
  showNextWord(game);
}

export function pauseGame(game, nowMs) {
  if (game.phase !== "playing") return;
  tick(game, nowMs);
  if (game.phase !== "playing") return;
  game.phase = "paused";
  game.pausedAt = nowMs;
}

export function resumeGame(game, nowMs) {
  if (game.phase !== "paused") return;
  if (!game.mimeurConnected) return;
  game.phase = "playing";
  game.lastTickAt = nowMs;
  game.pausedAt = null;
  game.pausedByDisconnect = false;
}

export function adjustRankPoints(game, teamId, delta) {
  const team = game.teams.find((item) => item.id === teamId);
  if (!team) return;
  team.rankPoints = Math.max(0, team.rankPoints + delta);
}

export function finishTurnAndContinue(game) {
  if (game.phase !== "turnEnd") return;
  const lastTeam = game.currentTeamIndex === game.teams.length - 1;
  if (!lastTeam) {
    game.currentTeamIndex += 1;
    game.phase = "lobby";
    syncMimeur(game);
    return;
  }
  const ranking = rankRound(
    game.teams.map((team) => ({
      teamId: team.id,
      found: team.foundThisRound,
      emptied: team.emptied,
      timeUsedMs: team.timeUsedMs,
    })),
    game.teamCount,
  );
  ranking.forEach((row) => {
    const team = game.teams.find((item) => item.id === row.teamId);
    team.rankPoints += row.points;
    team.lastRoundPoints = row.points;
    team.lastRoundRank = row.rank;
  });
  game.lastRoundRanking = ranking;
  if (game.roundIndex === 2) {
    game.phase = "gameEnd";
    game.standings = finalStandings(game.teams);
    return;
  }
  game.phase = "roundEnd";
}
