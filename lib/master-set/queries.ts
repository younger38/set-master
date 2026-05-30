import type { Prisma } from "@prisma/client";

/** Match a Pokédex id in comma-separated dexIds catalog field. */
export function dexIdWhere(dexId: number): Prisma.CardCatalogItemWhereInput {
  const s = String(dexId);
  return {
    OR: [
      { dexIds: s },
      { dexIds: { startsWith: `${s},` } },
      { dexIds: { endsWith: `,${s}` } },
      { dexIds: { contains: `,${s},` } },
    ],
  };
}

const RARE_PLUS = new Set([
  "Rare",
  "Double rare",
  "Illustration rare",
  "Ultra Rare",
  "Special illustration rare",
  "Hyper rare",
  "Amazing Rare",
  "Secret Rare",
  "ACE SPEC Rare",
]);

export function isRarePlus(rarity: string | null | undefined): boolean {
  if (!rarity) return false;
  return RARE_PLUS.has(rarity);
}

export function isReverseHolo(variantKey: string | null | undefined): boolean {
  if (!variantKey) return false;
  return /reverse/i.test(variantKey);
}

/** Sort cross-set cards: release date → set name → card number. */
export function compareCatalogCards<
  T extends { releaseDate: Date | null; setName: string; cardNumber: string },
>(a: T, b: T): number {
  const da = a.releaseDate?.getTime() ?? 0;
  const db = b.releaseDate?.getTime() ?? 0;
  if (da !== db) return da - db;
  const setCmp = a.setName.localeCompare(b.setName);
  if (setCmp !== 0) return setCmp;
  return a.cardNumber.localeCompare(b.cardNumber, undefined, { numeric: true });
}
