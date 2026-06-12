// Shared projector chrome (PRD §5.3): black field, generous margins,
// Fraunces display type, designed for a 16:9 big screen.
export default function ProjectorFrame({
  title,
  code,
  children,
}: {
  title: string;
  code?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-screen flex-col bg-ink px-12 py-8">
      <header className="flex items-baseline justify-between">
        <h1 className="font-display text-3xl font-light tracking-wide text-bone/80">
          {title}
        </h1>
        {code ? (
          <p className="font-display text-2xl tracking-[0.3em] text-gold/80">{code}</p>
        ) : null}
      </header>
      <div className="mt-6 flex flex-1 flex-col">{children}</div>
    </main>
  );
}
