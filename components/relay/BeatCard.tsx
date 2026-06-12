export default function BeatCard({
  beatName,
  beatGuidance,
  characterDesc,
  stylePreset,
  groupName,
}: {
  beatName: string;
  beatGuidance: string;
  characterDesc: string;
  stylePreset: string;
  groupName?: string;
}) {
  return (
    <div className="card border-gold/30">
      <p className="text-xs uppercase tracking-widest text-gold/70">
        Your beat{groupName ? ` · ${groupName}` : ""}
      </p>
      <h2 className="mt-2 font-display text-3xl">{beatName}</h2>
      <p className="mt-3 leading-relaxed text-bone/70">{beatGuidance}</p>
      <div className="mt-5 space-y-1 border-t border-bone/10 pt-4 text-sm text-bone/50">
        <p>
          <span className="text-bone/70">Star of every frame:</span> {characterDesc}
        </p>
        <p>
          <span className="text-bone/70">Style (locked):</span> {stylePreset}
        </p>
        <p className="pt-1 text-xs text-bone/35">
          You only describe the scene — character and style are added automatically.
          No peeking at other groups: it all comes together at the reveal.
        </p>
      </div>
    </div>
  );
}
