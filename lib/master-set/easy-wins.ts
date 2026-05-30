import type { CardCatalogItem, MasterSetTarget } from "@prisma/client";
import { isPromoCard } from "@/lib/master-set/completion-modes";
import type { ChaseInsights } from "@/lib/master-set/chase-insights";
import { deriveEra } from "@/lib/master-set/grouping";
import { isReverseHolo } from "@/lib/master-set/queries";

export type EasyWinBucket =
  | "page"
  | "rarity"
  | "promo"
  | "character"
  | "variant"
  | "set-section";

export type FeaturedCard = {
  imageUrl: string | null;
  name: string;
  catalogCardId: string;
};

export type EasyWinCandidate = {
  bucket: EasyWinBucket;
  emotionalScore: number;
  masterSetId: string;
  binderName: string;
  hint: string;
  featured: FeaturedCard;
};

export type CuratedEasyWin = {
  id: string;
  binderName: string;
  hint: string;
  imageUrl: string | null;
  cardName: string;
  catalogCardId: string;
  href: string;
};

export type CuratedEasyWinsResult = {
  visible: CuratedEasyWin[];
  hiddenCount: number;
};

type TargetWithCard = MasterSetTarget & { catalogCard: CardCatalogItem };

const VISIBLE_LIMIT = 4;
const MAX_PER_BUCKET = 2;
const MAX_PER_BINDER = 2;

const BUCKET_BASE: Record<EasyWinBucket, number> = {
  page: 0,
  rarity: 8,
  variant: 18,
  promo: 20,
  character: 24,
  "set-section": 28,
};

const BUCKET_VARIETY_ORDER: EasyWinBucket[] = [
  "page",
  "rarity",
  "variant",
  "promo",
  "character",
  "set-section",
];

function firstMissingOnPage(
  targets: TargetWithCard[],
  ownedIds: Set<string>,
  pageIndex: number,
  pageSize: number
): FeaturedCard | null {
  const start = pageIndex * pageSize;
  const page = targets.slice(start, start + pageSize);
  const missing = page.find((t) => !ownedIds.has(t.catalogCardId));
  if (!missing) return null;
  return {
    imageUrl: missing.catalogCard.imageUrl,
    name: missing.catalogCard.name,
    catalogCardId: missing.catalogCardId,
  };
}

function firstMissingMatching(
  targets: TargetWithCard[],
  ownedIds: Set<string>,
  match: (t: TargetWithCard) => boolean
): FeaturedCard | null {
  const missing = targets.find((t) => !ownedIds.has(t.catalogCardId) && match(t));
  if (!missing) return null;
  return {
    imageUrl: missing.catalogCard.imageUrl,
    name: missing.catalogCard.name,
    catalogCardId: missing.catalogCardId,
  };
}

function scoreCandidate(
  bucket: EasyWinBucket,
  missing: number,
  wanted: boolean,
  recentlyActive: boolean
): number {
  let score = BUCKET_BASE[bucket] + Math.max(0, missing - 1) * 4;
  if (wanted) score -= 8;
  if (recentlyActive) score -= 4;
  return score;
}

function pushCandidate(
  out: EasyWinCandidate[],
  input: Omit<EasyWinCandidate, "emotionalScore"> & { missing: number; wanted?: boolean; recentlyActive: boolean }
) {
  out.push({
    bucket: input.bucket,
    masterSetId: input.masterSetId,
    binderName: input.binderName,
    hint: input.hint,
    featured: input.featured,
    emotionalScore: scoreCandidate(
      input.bucket,
      input.missing,
      input.wanted ?? false,
      input.recentlyActive
    ),
  });
}

function rarityHint(rarity: string, owned: number, total: number, missing: number): string {
  if (missing === 1) return `One ${rarity} left`;
  return `Nearly there · ${owned}/${total} ${rarity}`;
}

export type CollectEasyWinCandidatesInput = {
  masterSetId: string;
  binderName: string;
  kind: string;
  pokemonName?: string;
  recentlyActive: boolean;
  wantedIds: Set<string>;
  targets: TargetWithCard[];
  ownedIds: Set<string>;
  insights: ChaseInsights;
  pageSize?: number;
};

export function collectEasyWinCandidates(input: CollectEasyWinCandidatesInput): EasyWinCandidate[] {
  const pageSize = input.pageSize ?? 9;
  const required = input.targets.filter((t) => t.isRequired);
  const missingTargets = required.filter((t) => !input.ownedIds.has(t.catalogCardId));
  const candidates: EasyWinCandidate[] = [];

  const base = {
    masterSetId: input.masterSetId,
    binderName: input.binderName,
    recentlyActive: input.recentlyActive,
  };

  for (const page of input.insights.nearlyCompletePages) {
    if (page.missing > 2) continue;
    const featured =
      firstMissingOnPage(required, input.ownedIds, page.pageIndex, pageSize) ??
      firstMissingMatching(required, input.ownedIds, () => true);
    if (!featured) continue;

    const wanted = input.wantedIds.has(featured.catalogCardId);
    pushCandidate(candidates, {
      ...base,
      bucket: "page",
      missing: page.missing,
      wanted,
      hint:
        page.missing === 1
          ? `Finish page ${page.pageIndex + 1}`
          : `Page ${page.pageIndex + 1} · ${page.missing} left`,
      featured,
    });
  }

  for (const row of input.insights.completionByRarity) {
    const missingInRarity = row.total - row.owned;
    if (missingInRarity === 0 || missingInRarity > 2) continue;
    if (row.percent < 50 && missingInRarity > 1) continue;

    const featured = firstMissingMatching(
      required,
      input.ownedIds,
      (t) => (t.catalogCard.rarity ?? "Unknown") === row.rarity
    );
    if (!featured) continue;

    pushCandidate(candidates, {
      ...base,
      bucket: "rarity",
      missing: missingInRarity,
      wanted: input.wantedIds.has(featured.catalogCardId),
      hint: rarityHint(row.rarity, row.owned, row.total, missingInRarity),
      featured,
    });
  }

  const promoTargets = required.filter((t) => isPromoCard(t.catalogCard));
  const missingPromos = promoTargets.filter((t) => !input.ownedIds.has(t.catalogCardId));
  if (missingPromos.length > 0 && missingPromos.length <= 2 && promoTargets.length >= 2) {
    const ownedPromos = promoTargets.length - missingPromos.length;
    if (ownedPromos / promoTargets.length >= 0.4) {
      const featured = {
        imageUrl: missingPromos[0]!.catalogCard.imageUrl,
        name: missingPromos[0]!.catalogCard.name,
        catalogCardId: missingPromos[0]!.catalogCardId,
      };
      pushCandidate(candidates, {
        ...base,
        bucket: "promo",
        missing: missingPromos.length,
        wanted: input.wantedIds.has(featured.catalogCardId),
        hint:
          missingPromos.length === 1
            ? "One promo left"
            : `Close on promos · ${missingPromos.length} left`,
        featured,
      });
    }
  }

  const missingReverses = missingTargets.filter((t) => isReverseHolo(t.catalogCard.variantKey));
  if (
    missingReverses.length > 0 &&
    missingReverses.length <= 3 &&
    missingReverses.length < missingTargets.length
  ) {
    const featured = {
      imageUrl: missingReverses[0]!.catalogCard.imageUrl,
      name: missingReverses[0]!.catalogCard.name,
      catalogCardId: missingReverses[0]!.catalogCardId,
    };
    pushCandidate(candidates, {
      ...base,
      bucket: "variant",
      missing: missingReverses.length,
      wanted: input.wantedIds.has(featured.catalogCardId),
      hint:
        missingReverses.length === 1
          ? "One reverse left"
          : `${missingReverses.length} reverse holos left`,
      featured,
    });
  }

  for (const row of input.insights.completionBySet) {
    const missingInSet = row.total - row.owned;
    if (missingInSet === 0 || missingInSet > 3 || row.percent < 65) continue;

    const featured = firstMissingMatching(
      required,
      input.ownedIds,
      (t) => t.catalogCard.setName === row.setName
    );
    if (!featured) continue;

    const bucket: EasyWinBucket =
      input.kind === "pokemon" && input.pokemonName ? "character" : "set-section";
    const hint =
      bucket === "character"
        ? `Close on ${row.setName}`
        : `Nearly there · ${row.setName}`;

    pushCandidate(candidates, {
      ...base,
      bucket,
      missing: missingInSet,
      wanted: input.wantedIds.has(featured.catalogCardId),
      hint,
      featured,
    });
  }

  const eraMap = new Map<string, { owned: number; total: number; cards: TargetWithCard[] }>();
  for (const t of required) {
    const era = deriveEra(t.catalogCard.releaseDate?.toISOString() ?? null);
    const entry = eraMap.get(era) ?? { owned: 0, total: 0, cards: [] };
    entry.total += 1;
    entry.cards.push(t);
    if (input.ownedIds.has(t.catalogCardId)) entry.owned += 1;
    eraMap.set(era, entry);
  }

  for (const [era, stats] of eraMap) {
    const missingInEra = stats.total - stats.owned;
    const percent = stats.total ? Math.round((stats.owned / stats.total) * 100) : 0;
    if (missingInEra === 0 || missingInEra > 2 || percent < 70) continue;
    if (input.kind !== "pokemon") continue;

    const featured = firstMissingMatching(required, input.ownedIds, (t) => {
      const cardEra = deriveEra(t.catalogCard.releaseDate?.toISOString() ?? null);
      return cardEra === era;
    });
    if (!featured) continue;

    pushCandidate(candidates, {
      ...base,
      bucket: "character",
      missing: missingInEra,
      wanted: input.wantedIds.has(featured.catalogCardId),
      hint: `Close on ${era} cards`,
      featured,
    });
  }

  return dedupeCandidates(candidates);
}

function dedupeCandidates(candidates: EasyWinCandidate[]): EasyWinCandidate[] {
  const byCard = new Map<string, EasyWinCandidate>();
  for (const c of candidates) {
    const existing = byCard.get(c.featured.catalogCardId);
    if (!existing || c.emotionalScore < existing.emotionalScore) {
      byCard.set(c.featured.catalogCardId, c);
    }
  }
  return [...byCard.values()].sort((a, b) => a.emotionalScore - b.emotionalScore);
}

export function curateEasyWins(
  candidates: EasyWinCandidate[],
  limit = VISIBLE_LIMIT
): CuratedEasyWinsResult {
  const sorted = [...candidates].sort((a, b) => a.emotionalScore - b.emotionalScore);
  const selected: EasyWinCandidate[] = [];
  const bucketCounts = new Map<EasyWinBucket, number>();
  const binderCounts = new Map<string, number>();
  const seenCards = new Set<string>();

  function canAdd(c: EasyWinCandidate): boolean {
    if (seenCards.has(c.featured.catalogCardId)) return false;
    if ((bucketCounts.get(c.bucket) ?? 0) >= MAX_PER_BUCKET) return false;
    if ((binderCounts.get(c.masterSetId) ?? 0) >= MAX_PER_BINDER) return false;
    return true;
  }

  function add(c: EasyWinCandidate) {
    selected.push(c);
    seenCards.add(c.featured.catalogCardId);
    bucketCounts.set(c.bucket, (bucketCounts.get(c.bucket) ?? 0) + 1);
    binderCounts.set(c.masterSetId, (binderCounts.get(c.masterSetId) ?? 0) + 1);
  }

  for (const bucket of BUCKET_VARIETY_ORDER) {
    if (selected.length >= limit) break;
    const best = sorted.find((c) => c.bucket === bucket && canAdd(c));
    if (best) add(best);
  }

  for (const c of sorted) {
    if (selected.length >= limit) break;
    if (!canAdd(c)) continue;
    add(c);
  }

  const visible = selected.map(toCuratedEasyWin);
  const hiddenCount = Math.max(0, sorted.length - visible.length);

  return { visible, hiddenCount };
}

function masterSetCardHref(masterSetId: string, catalogCardId: string): string {
  return `/master-sets/${masterSetId}?card=${encodeURIComponent(catalogCardId)}`;
}

function toCuratedEasyWin(c: EasyWinCandidate): CuratedEasyWin {
  return {
    id: c.featured.catalogCardId,
    binderName: c.binderName,
    hint: c.hint,
    imageUrl: c.featured.imageUrl,
    cardName: c.featured.name,
    catalogCardId: c.featured.catalogCardId,
    href: masterSetCardHref(c.masterSetId, c.featured.catalogCardId),
  };
}
