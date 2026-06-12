export default function RegenCounter({
  regenCount,
  maxRegens,
}: {
  regenCount: number;
  maxRegens: number;
}) {
  const left = Math.max(0, maxRegens - regenCount);
  return (
    <div className="flex items-center gap-2 text-sm">
      <div className="flex gap-1">
        {Array.from({ length: maxRegens }).map((_, i) => (
          <span
            key={i}
            className={`h-2.5 w-2.5 rounded-full ${
              i < left ? "bg-gold" : "bg-bone/15"
            }`}
          />
        ))}
      </div>
      <span className={left === 0 ? "text-ember" : "text-bone/60"}>
        {left === 0
          ? "Out of regens — lock your favorite!"
          : `${left} regen${left === 1 ? "" : "s"} left`}
      </span>
    </div>
  );
}
