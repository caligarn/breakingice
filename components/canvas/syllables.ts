// Lightweight syllable estimation for the haiku counters. English syllable
// counting is genuinely ambiguous without a dictionary, so this is a vowel-
// group heuristic — good enough to guide a 5-7-5 instinct, presented in the
// UI as friendly guidance rather than enforcement.

export function countSyllablesInWord(raw: string): number {
  const word = raw.toLowerCase().replace(/[^a-z]/g, "");
  if (!word) return 0;
  if (word.length <= 3) return 1;
  // Drop a silent trailing e ("dance", "stripes") but keep "-le" syllables
  // ("table", "single").
  const stripped = word.replace(/(?:[^laeiouy]es?|[^laeiouy]e)$/, "");
  const groups = stripped.match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

export function countWords(line: string): number {
  return line.split(/\s+/).filter((w) => /[a-zA-Z0-9]/.test(w)).length;
}

export function countSyllables(line: string): number {
  return line
    .split(/\s+/)
    .reduce((sum, word) => sum + countSyllablesInWord(word), 0);
}
