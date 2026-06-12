"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { useMemo } from "react";
import { FALLBACK_CONVEX_URL } from "./convexUrl";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL || FALLBACK_CONVEX_URL;

export default function ConvexClientProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const client = useMemo(
    () => (convexUrl ? new ConvexReactClient(convexUrl) : null),
    []
  );

  if (!client) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8">
        <div className="card max-w-md text-center">
          <h1 className="font-display text-2xl">Almost there</h1>
          <p className="mt-3 text-bone/60">
            Set <code className="text-gold">NEXT_PUBLIC_CONVEX_URL</code> (run{" "}
            <code className="text-gold">npx convex dev</code> locally, or add it
            to your Vercel env) and reload.
          </p>
        </div>
      </main>
    );
  }

  return <ConvexProvider client={client}>{children}</ConvexProvider>;
}
