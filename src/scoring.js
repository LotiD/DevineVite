function compareResults(a, b) {
  if (b.found !== a.found) return b.found - a.found;
  if (a.emptied && b.emptied && a.timeUsedMs !== b.timeUsedMs) {
    return a.timeUsedMs - b.timeUsedMs;
  }
  return 0;
}

function samePlace(a, b) {
  return compareResults(a, b) === 0;
}

export function rankRound(results, teamCount) {
  const sorted = results.slice().sort(compareResults);
  const ranked = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const rank = i > 0 && samePlace(sorted[i], sorted[i - 1]) ? ranked[i - 1].rank : i + 1;
    ranked.push({
      teamId: sorted[i].teamId,
      rank,
      points: teamCount - rank + 1,
    });
  }
  return ranked;
}

export function finalStandings(teams) {
  const best = Math.max(...teams.map((team) => team.rankPoints));
  const winners = teams.filter((team) => team.rankPoints === best);
  return teams.map((team) => ({
    teamId: team.teamId ?? team.id,
    rankPoints: team.rankPoints,
    sharedWin: team.rankPoints === best && winners.length > 1,
  }));
}
