export function effectiveWordsPerTeam(teamCount, wordsPerTeam, bankSize = 60) {
  if (teamCount * wordsPerTeam > bankSize) {
    return Math.floor(bankSize / teamCount);
  }
  return wordsPerTeam;
}

function shuffle(items, random) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function dealRound(words, teamCount, wordsPerTeam, random = Math.random) {
  const count = effectiveWordsPerTeam(teamCount, wordsPerTeam, words.length);
  const shuffled = shuffle(words, random);
  const piles = Array.from({ length: teamCount }, (_, teamIndex) =>
    shuffled.slice(teamIndex * count, teamIndex * count + count),
  );
  return { piles, wordsPerTeam: count };
}
