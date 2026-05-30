import type { CardBinderState } from "@/components/CardTile";
import type { MasterSetTarget, CardCatalogItem } from "@prisma/client";
import { isRarePlus } from "@/lib/master-set/queries";
import type { BinderSection } from "@/lib/master-set/grouping";

type TargetWithCard = MasterSetTarget & { catalogCard: CardCatalogItem };

export type SuggestedChase = {
  catalogCardId: string;
  name: string;
  imageUrl: string | null;
  cardNumber: string;
  hint: string | null;
  wanted: boolean;
};

export type ChaseInsights = {
  cardsRemaining: number;
  activeChases: number;
  nearlyCompletePages: { pageIndex: number; owned: number; total: number; missing: number; percent: number }[];
  suggestedChases: SuggestedChase[];
  closestSections: { title: string; percent: number; missing: number }[];
  completionByRarity: { rarity: string; owned: number; total: number; percent: number }[];
  completionByVariant: { variant: string; owned: number; total: number; percent: number }[];
  completionBySet: { setName: string; owned: number; total: number; percent: number }[];
  hardestCardsOwned: boolean;
  encouragement: string | null;
};

export function computeChaseInsights(
  targets: TargetWithCard[],
  binderStates: CardBinderState[],
  ownedIds: Set<string>,
  sections?: BinderSection[],
  pageSize = 9
): ChaseInsights {
  const required = targets.filter((t) => t.isRequired);
  const cardsRemaining = required.filter((t) => !ownedIds.has(t.catalogCardId)).length;
  const activeChases = binderStates.filter((c) => c.wanted && !c.owned).length;

  const pages: CardBinderState[][] = [];
  for (let i = 0; i < binderStates.length; i += pageSize) {
    pages.push(binderStates.slice(i, i + pageSize));
  }

  const nearlyCompletePages = pages
    .map((pageCards, pageIndex) => {
      const owned = pageCards.filter((c) => c.owned).length;
      const total = pageCards.length;
      const missing = total - owned;
      const percent = total ? Math.round((owned / total) * 100) : 0;
      return { pageIndex, owned, total, missing, percent };
    })
    .filter((p) => p.missing > 0 && p.missing <= 2);

  const easiestWinsPages = nearlyCompletePages;

  const suggestedChases = buildSuggestedChases(
    binderStates,
    pages,
    easiestWinsPages
  );

  const closestSections = (sections ?? [])
    .filter((s) => !s.complete && s.percent >= 50)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 3)
    .map((s) => ({ title: s.title, percent: s.percent, missing: s.missing }));

  const rarityMap = new Map<string, { owned: number; total: number }>();
  for (const t of required) {
    const rarity = t.catalogCard.rarity ?? "Unknown";
    const entry = rarityMap.get(rarity) ?? { owned: 0, total: 0 };
    entry.total += 1;
    if (ownedIds.has(t.catalogCardId)) entry.owned += 1;
    rarityMap.set(rarity, entry);
  }

  const completionByRarity = [...rarityMap.entries()]
    .map(([rarity, { owned, total }]) => ({
      rarity,
      owned,
      total,
      percent: total ? Math.round((owned / total) * 100) : 0,
    }))
    .sort((a, b) => a.percent - b.percent);

  const variantMap = new Map<string, { owned: number; total: number }>();
  for (const t of required) {
    const variant = t.catalogCard.variantLabel ?? t.catalogCard.variantKey ?? "Standard";
    const entry = variantMap.get(variant) ?? { owned: 0, total: 0 };
    entry.total += 1;
    if (ownedIds.has(t.catalogCardId)) entry.owned += 1;
    variantMap.set(variant, entry);
  }

  const completionByVariant = [...variantMap.entries()]
    .map(([variant, { owned, total }]) => ({
      variant,
      owned,
      total,
      percent: total ? Math.round((owned / total) * 100) : 0,
    }))
    .sort((a, b) => a.percent - b.percent);

  const setMap = new Map<string, { owned: number; total: number }>();
  for (const t of required) {
    const setName = t.catalogCard.setName;
    const entry = setMap.get(setName) ?? { owned: 0, total: 0 };
    entry.total += 1;
    if (ownedIds.has(t.catalogCardId)) entry.owned += 1;
    setMap.set(setName, entry);
  }

  const completionBySet = [...setMap.entries()]
    .map(([setName, { owned, total }]) => ({
      setName,
      owned,
      total,
      percent: total ? Math.round((owned / total) * 100) : 0,
    }))
    .sort((a, b) => b.percent - a.percent);

  const missingRarePlus = required.filter(
    (t) => !ownedIds.has(t.catalogCardId) && isRarePlus(t.catalogCard.rarity)
  );
  const ownedRarePlus = required.filter(
    (t) => ownedIds.has(t.catalogCardId) && isRarePlus(t.catalogCard.rarity)
  );
  const totalRarePlus = required.filter((t) => isRarePlus(t.catalogCard.rarity));
  const hardestCardsOwned =
    totalRarePlus.length > 0 && missingRarePlus.length === 0 && ownedRarePlus.length > 0;

  let encouragement: string | null = null;
  if (cardsRemaining === 0) {
    encouragement = "Binder complete — every slot filled!";
  } else if (hardestCardsOwned) {
    encouragement = "You already own the hardest cards — the rest is within reach.";
  } else if (nearlyCompletePages.some((p) => p.missing === 1)) {
    encouragement = "A binder page is one card away — finish it next!";
  } else if (activeChases > 0) {
    encouragement = `${activeChases} card${activeChases === 1 ? "" : "s"} actively on your chase list.`;
  }

  return {
    cardsRemaining,
    activeChases,
    nearlyCompletePages,
    suggestedChases,
    closestSections,
    completionByRarity,
    completionByVariant,
    completionBySet,
    hardestCardsOwned,
    encouragement,
  };
}

function toSuggestedChase(
  card: CardBinderState,
  hint: string | null
): SuggestedChase {
  return {
    catalogCardId: card.catalogCardId,
    name: card.name,
    imageUrl: card.imageUrl,
    cardNumber: card.cardNumber,
    hint,
    wanted: card.wanted && !card.owned,
  };
}

function buildSuggestedChases(
  binderStates: CardBinderState[],
  pages: CardBinderState[][],
  nearlyCompletePages: ChaseInsights["nearlyCompletePages"],
  limit = 4
): SuggestedChase[] {
  const out: SuggestedChase[] = [];
  const seen = new Set<string>();

  const add = (card: CardBinderState, hint: string | null) => {
    if (card.owned || seen.has(card.catalogCardId)) return;
    seen.add(card.catalogCardId);
    out.push(toSuggestedChase(card, hint));
  };

  const sortedPages = [...nearlyCompletePages].sort((a, b) => a.missing - b.missing);

  for (const page of sortedPages) {
    const hint =
      page.missing === 1
        ? `Page ${page.pageIndex + 1} · one left`
        : `Page ${page.pageIndex + 1} · ${page.missing} left`;
    for (const card of pages[page.pageIndex]!.filter((c) => !c.owned)) {
      add(card, hint);
    }
  }

  const wantedMissing = binderStates.filter((c) => c.wanted && !c.owned);
  for (const card of wantedMissing) {
    add(card, card.wanted ? "Chasing" : null);
  }

  if (out.length === 0) {
    const nextMissing = binderStates.find((c) => !c.owned);
    if (nextMissing) add(nextMissing, null);
  }

  return out.slice(0, limit);
}

export function countMissingRarePlus(targets: TargetWithCard[], ownedIds: Set<string>): number {
  return targets.filter(
    (t) => t.isRequired && !ownedIds.has(t.catalogCardId) && isRarePlus(t.catalogCard.rarity)
  ).length;
}
