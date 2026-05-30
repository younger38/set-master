import { getMasterSetCompletion } from "@/lib/master-set/service";
import { isRarePlus, isReverseHolo } from "@/lib/master-set/queries";
import { prisma } from "@/lib/prisma";

export type BulkWantFilter =
  | { type: "all_missing" }
  | { type: "rare_plus" }
  | { type: "reverse_holo" }
  | { type: "page"; pageIndex: number; pageSize?: number };

function targetMatchesFilter(
  target: { catalogCard: { rarity: string | null; variantKey: string } },
  filter: BulkWantFilter,
  sortIndex: number,
  pageSize: number
): boolean {
  const card = target.catalogCard;
  const pageIndex = Math.floor(sortIndex / pageSize);

  switch (filter.type) {
    case "all_missing":
      return true;
    case "rare_plus":
      return isRarePlus(card.rarity);
    case "reverse_holo":
      return isReverseHolo(card.variantKey);
    case "page":
      return pageIndex === filter.pageIndex;
    default:
      return false;
  }
}

export async function bulkAddFilteredToWantList(
  userId: string,
  masterSetId: string,
  filter: BulkWantFilter
): Promise<number> {
  const completion = await getMasterSetCompletion(userId, masterSetId);
  if (!completion) throw new Error("Master set not found");

  const pageSize = filter.type === "page" ? (filter.pageSize ?? 9) : 9;
  const sortIndexByCard = new Map(
    completion.masterSet.targets.map((t, i) => [t.catalogCardId, i])
  );

  let added = 0;

  for (const target of completion.missing) {
    if (completion.wantedIds.has(target.catalogCardId)) continue;

    const sortIndex = sortIndexByCard.get(target.catalogCardId) ?? 0;
    if (!targetMatchesFilter(target, filter, sortIndex, pageSize)) continue;

    await prisma.wantListItem.create({
      data: {
        userId,
        catalogCardId: target.catalogCardId,
        masterSetId,
        source: "bulk_missing",
      },
    });
    added += 1;
  }

  return added;
}

/** Remove want-list entries once the card is owned (any master set scope). */
export async function removeFulfilledWants(userId: string, catalogCardId: string): Promise<number> {
  const result = await prisma.wantListItem.deleteMany({
    where: { userId, catalogCardId },
  });
  return result.count;
}
