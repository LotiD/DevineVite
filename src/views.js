import { getRound } from "./words.js";

function sharedView(game) {
  const round = getRound(game.roundIndex) ?? getRound(2);
  const team = game.teams[game.currentTeamIndex];
  return {
    code: game.code,
    phase: game.phase,
    roundIndex: game.roundIndex,
    roundTitle: round?.title ?? "",
    mode: round?.mode ?? "",
    currentTeamId: team?.id ?? null,
    currentTeamName: team?.name ?? "",
    remainingMs: game.remainingMs,
    turnSeconds: game.turnSeconds,
    currentSubtheme: game.currentWord?.subtheme ?? null,
    foundThisTurn: team?.foundThisRound ?? 0,
    mimeurConnected: game.mimeurConnected,
    log: game.log.map((entry) => entry.message),
    lastRoundRanking: game.lastRoundRanking,
    standings: game.standings ?? null,
    teams: game.teams.map((item) => ({
      id: item.id,
      name: item.name,
      rankPoints: item.rankPoints,
      foundThisRound: item.foundThisRound,
      emptied: item.emptied,
      timeUsedMs: item.timeUsedMs,
      lastRoundPoints: item.lastRoundPoints ?? 0,
      phoneConnected: Boolean(item.phoneConnected),
    })),
  };
}

export function publicView(game) {
  return sharedView(game);
}

export function hostView(game) {
  return {
    ...sharedView(game),
    currentWord: game.currentWord?.text ?? null,
    canPrepareTurn: ["lobby", "roundEnd"].includes(game.phase) && game.mimeurConnected,
    canPause: game.phase === "playing",
    canResume: game.phase === "paused" && game.mimeurConnected,
    hostToken: game.hostToken,
    canFinishTurn: game.phase === "turnEnd",
    canAdjustPoints: true,
  };
}

export function waitingView(game) {
  return {
    ...sharedView(game),
    currentWord: null,
    canReady: false,
    canPlay: false,
    waiting: true,
  };
}

export function mimeurView(game, clientId = game.mimeurId) {
  const team = game.teams.find((item) => item.phoneId === clientId);
  const isCurrent = team?.id === game.teams[game.currentTeamIndex]?.id;
  const showWord = isCurrent && (game.phase === "playing" || game.phase === "paused");
  return {
    ...sharedView(game),
    teamId: team?.id ?? null,
    teamName: team?.name ?? null,
    currentWord: showWord ? game.currentWord?.text ?? null : null,
    canReady: isCurrent && game.phase === "ready",
    canPlay: isCurrent && game.phase === "playing",
    waiting: !isCurrent,
  };
}
