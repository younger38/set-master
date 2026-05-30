import { createHash } from "node:crypto";

export function computeSortedKeyChecksum(keys: readonly string[]): string {
  const payload = [...keys].sort().join("\n");
  return createHash("sha256").update(payload).digest("hex").slice(0, 16);
}
