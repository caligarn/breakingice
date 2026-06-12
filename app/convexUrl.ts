// Written by .github/workflows/convex-deploy.yml after each production deploy.
// Convex deployment URLs are public endpoints — every browser client must know
// them — so committing one is safe. Access control lives in the hostKey /
// groupKey gating, never in URL secrecy. NEXT_PUBLIC_CONVEX_URL still wins
// when set (e.g. pointing a preview at a dev deployment).
export const FALLBACK_CONVEX_URL = "https://dazzling-puma-184.convex.cloud";
