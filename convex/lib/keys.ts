// Lightweight bearer keys for hosts and groups. Not cryptographic identity —
// just enough entropy that audience members can't guess each other's keys
// during a live event. Stored in localStorage on the client.
export function generateKey(): string {
  return crypto.randomUUID().replace(/-/g, "");
}
