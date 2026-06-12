"use client";

const LINE_MAX = 40;
const HINTS = ["5-ish syllables", "7-ish syllables", "5-ish syllables"];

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
      {lines.map((line, i) => (
        <div key={i}>
          <input
            className="input font-display text-lg"
            placeholder={HINTS[i]}
            value={line}
            maxLength={LINE_MAX}
            disabled={disabled}
            onChange={(e) => {
              const next = [...lines] as [string, string, string];
              next[i] = e.target.value;
              onChange(next);
            }}
          />
          <p className="mt-1 text-right text-xs text-bone/30">
            {line.length}/{LINE_MAX}
          </p>
        </div>
      ))}
      <p className="text-xs text-bone/40">5-ish / 7-ish / 5-ish — don&apos;t stress the count.</p>
    </div>
  );
}
