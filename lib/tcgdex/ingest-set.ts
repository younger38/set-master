import { computeSortedKeyChecksum } from "@/lib/catalog/checksum";
import { fetchCard, fetchSet, tcgImageUrl } from "@/lib/tcgdex/client";
import { prisma } from "@/lib/prisma";

const DETAIL_BATCH = 8;

async function mapPool<T, R>(items: T[], concurrency: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += concurrency) {
    const batch = items.slice(i, i + concurrency);
    const batchResults = await Promise.all(batch.map(fn));
    results.push(...batchResults);
  }
  return results;
}

export type IngestSetResult = {
  setId: string;
  setName: string;
  cardsUpserted: number;
  checksum: string;
};

/** Fetch TCGdex set + card details and upsert protected catalog snapshot. */
export async function ingestSetFromTcgdex(setId: string): Promise<IngestSetResult> {
  const setData = await fetchSet(setId);
  const releaseDate = setData.releaseDate ? new Date(setData.releaseDate) : null;

  await prisma.catalogSet.upsert({
    where: { id: setData.id },
    create: {
      id: setData.id,
      name: setData.name,
      seriesName: setData.serie?.name ?? null,
      releaseDate,
      logoUrl: tcgImageUrl(setData.logo),
      symbolUrl: tcgImageUrl(setData.symbol),
      officialCount: setData.cardCount?.official ?? null,
      totalCount: setData.cardCount?.total ?? setData.cards.length,
    },
    update: {
      name: setData.name,
      seriesName: setData.serie?.name ?? null,
      releaseDate,
      logoUrl: tcgImageUrl(setData.logo),
      symbolUrl: tcgImageUrl(setData.symbol),
      officialCount: setData.cardCount?.official ?? null,
      totalCount: setData.cardCount?.total ?? setData.cards.length,
    },
  });

  const details = await mapPool(setData.cards, DETAIL_BATCH, async (brief) => {
    try {
      return await fetchCard(brief.id);
    } catch {
      return {
        id: brief.id,
        localId: brief.localId,
        name: brief.name,
        image: brief.image,
        set: { id: setData.id, name: setData.name },
      };
    }
  });

  for (const card of details) {
    const cardRelease = card.releaseDate ? new Date(card.releaseDate) : releaseDate;
    await prisma.cardCatalogItem.upsert({
      where: { externalId: card.id },
      create: {
        externalId: card.id,
        name: card.name,
        setId: setData.id,
        setName: setData.name,
        cardNumber: card.localId,
        localId: card.localId,
        rarity: card.rarity ?? null,
        artist: card.illustrator ?? null,
        types: card.types?.join(", ") ?? null,
        dexIds: card.dexId?.join(",") ?? null,
        imageUrl: tcgImageUrl(card.image),
        variantKey: "standard",
        variantLabel: "Standard",
        releaseDate: cardRelease,
        rawMetadata: card as object,
      },
      update: {
        name: card.name,
        rarity: card.rarity ?? null,
        artist: card.illustrator ?? null,
        types: card.types?.join(", ") ?? null,
        dexIds: card.dexId?.join(",") ?? null,
        imageUrl: tcgImageUrl(card.image),
        releaseDate: cardRelease,
        rawMetadata: card as object,
      },
    });
  }

  const externalIds = details.map((c) => c.id);
  const checksum = computeSortedKeyChecksum(externalIds);

  await prisma.catalogRelease.create({
    data: {
      version: new Date().toISOString().slice(0, 10),
      source: "tcgdex",
      setId: setData.id,
      entryCount: externalIds.length,
      checksum,
    },
  });

  return {
    setId: setData.id,
    setName: setData.name,
    cardsUpserted: externalIds.length,
    checksum,
  };
}
