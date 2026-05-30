import type { TcgdexCardDetail, TcgdexSetResponse } from "@/lib/tcgdex/types";

const BASE = "https://api.tcgdex.net/v2/en";

export function tcgImageUrl(base?: string | null): string | null {
  if (!base) return null;
  if (/\.(webp|png|jpg)$/i.test(base)) return base;
  // Set logos/symbols use {base}.{ext}; cards use {base}/{quality}.{ext}
  if (/\/(logo|symbol)$/i.test(base)) return `${base}.webp`;
  return `${base}/high.webp`;
}

export async function fetchSet(setId: string): Promise<TcgdexSetResponse> {
  const res = await fetch(`${BASE}/sets/${setId}`, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`TCGdex set ${setId}: ${res.status}`);
  return res.json();
}

export async function fetchCard(cardId: string): Promise<TcgdexCardDetail> {
  const res = await fetch(`${BASE}/cards/${cardId}`, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`TCGdex card ${cardId}: ${res.status}`);
  return res.json();
}
