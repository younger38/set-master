import type { CardCatalogItem } from "@prisma/client";
import type { CardBinderState } from "@/components/CardTile";

export function buildCardBinderStates(
  cards: CardCatalogItem[],
  ownedMap: Map<string, number>,
  wantedIds: Set<string>
): CardBinderState[] {
  return cards.map((card) => {
    const quantity = ownedMap.get(card.id) ?? 0;
    const owned = quantity > 0;
    return {
      catalogCardId: card.id,
      name: card.name,
      cardNumber: card.cardNumber,
      imageUrl: card.imageUrl,
      rarity: card.rarity,
      setName: card.setName,
      setId: card.setId,
      variantKey: card.variantKey,
      releaseDate: card.releaseDate?.toISOString() ?? null,
      owned,
      wanted: wantedIds.has(card.id),
      quantity,
      isDuplicate: quantity > 1,
    };
  });
}

export async function loadUserCardMaps(userId: string, prisma: {
  ownedCard: {
    findMany: (args: { where: { userId: string }; select: { catalogCardId: true; quantity: true } }) => Promise<
      { catalogCardId: string; quantity: number }[]
    >;
  };
  wantListItem: {
    findMany: (args: { where: { userId: string }; select: { catalogCardId: true } }) => Promise<
      { catalogCardId: string }[]
    >;
  };
}) {
  const [ownedRows, wantRows] = await Promise.all([
    prisma.ownedCard.findMany({
      where: { userId },
      select: { catalogCardId: true, quantity: true },
    }),
    prisma.wantListItem.findMany({
      where: { userId },
      select: { catalogCardId: true },
    }),
  ]);

  const ownedMap = new Map(ownedRows.map((r) => [r.catalogCardId, r.quantity]));
  const wantedIds = new Set(wantRows.map((r) => r.catalogCardId));
  return { ownedMap, wantedIds };
}
