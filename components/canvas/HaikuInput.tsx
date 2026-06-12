"use client";

import { countSyllables, countWords } from "./syllables";

const LINE_MAX = 40;
const TARGETS = [5, 7, 5];

function countTone(syllables: number, target: number): string {
  if (syllables === 0) return "text-bone/30";
  if (syllables === target) return "text-moss";
  if (Math.abs(syllables - target) === 1) return "text-gold";
  return "text-bone/50";
}

export default function HaikuInput({
  lines,
  onChange,
  disabled,
}: {
  lines: [string, string, string];
  onChange: (lines: [string, string, string]) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-3">
      {lines.map((line, i) => {
        const words = countWords(line);
        const syllables = countSyllables(line);
        const target = TARGETS[i];
        return (
          <div key={i}>
            <input
              className="input font-display text-lg"
              placeholder={`line ${i + 1} — aim for ${target} syllables`}
              value={line}
              maxLength={LINE_MAX}
              disabled={disabled}
              onChange={(e) => {
                const next = [...lines] as [string, string, string];
                next[i] = e.target.value;
                onChange(next);
              }}
            />
            <div className="mt-1 flex items-baseline justify-between text-xs">
              <span className="text-bone/30">target {target}</span>
              <span className="tabular-nums">
                <span className="text-bone/50">
                  {words} {words === 1 ? "word" : "words"}
                </span>
                <span className="text-bone/25"> · </span>
                <span className={countTone(syllables, target)}>
                  {syllables} {syllables === 1 ? "syllable" : "syllables"}
                </span>
              </span>
            </div>
          </div>
        );
      })}
      <p className="text-xs text-bone/40">
        5 / 7 / 5 — syllable counts are a friendly estimate, don&apos;t stress.
      </p>
    </div>
  );
}
