export default function CodeBadge({ code }: { code: string }) {
  return (
    <span className="inline-flex items-center rounded-lg border border-gold/40 bg-gold/10 px-4 py-1.5 font-display text-2xl tracking-[0.3em] text-gold">
      {code}
    </span>
  );
}
