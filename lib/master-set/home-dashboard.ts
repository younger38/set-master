import type { BinderCoverTheme } from "@/lib/master-set/binder-cover";
import { resolveBinderCover } from "@/lib/master-set/binder-cover";
import { computeChaseInsights } from "@/lib/master-set/chase-insights";
import {
  collectEasyWinCandidates,
  curateEasyWins,
  type CuratedEasyWin,
} from "@/lib/master-set/easy-wins";
import { isReverseHolo } from "@/lib/master-set/queries";
import { getMasterSetCompletion } from "@/lib/master-set/service";
import { isPokemonScope } from "@/lib/master-set/types";
import { prisma } from "@/lib/prisma";

export type ActiveChaseCard = {
  id: string;
  name: string;
  cardNumber: string;
  setName: string;
  imageUrl: string | null;
  catalogCardId: string;
  masterSetId: string | null;
  masterSetName: string | null;
  milestoneHint: string | null;
  href: string;
};

export type EasyWinCard = CuratedEasyWin;

export type BinderProgressRow = {
  id: string;
  name: string;
  missing: number;
  owned: number;
  total: number;
  percent: number;
  onePageAway: boolean;
  cover: BinderCoverTheme;
};

export type HomeDashboard = {
  activeChases: ActiveChaseCard[];
  easyWins: EasyWinCard[];
  easyWinsHiddenCount: number;
  masterSetProgress: BinderProgressRow[];
};

function masterSetCardHref(masterSetId: string, catalogCardId: string): string {
  return `/master-sets/${masterSetId}?card=${encodeURIComponent(catalogCardId)}`;
}

function firstMissingOnPage(
  targets: { catalogCardId: string; catalogCard: { imageUrl: string | null; name: string } }[],
  ownedIds: Set<string>,
  pageIndex: number,
  pageSize = 9
): { imageUrl: string | null; name: string; catalogCardId: string } | null {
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

type Milestone = {
  hint: string;
  priority: number;
  featured: { imageUrl: string | null; name: string; catalogCardId: string } | null;
};

type MasterSetSnapshot = {
  id: string;
  name: string;
  percent: number;
  missing: number;
  total: number;
  pagesOneAway: number[];
  pagesTwoAway: number[];
  missingReverseCount: number;
  milestones: Milestone[];
  priority: number;
};

function firstMissingInRarity(
  targets: {
    catalogCardId: string;
    catalogCard: { imageUrl: string | null; name: string; rarity: string | null };
  }[],
  ownedIds: Set<string>,
  rarity: string
) {
  const missing = targets.find(
    (t) => !ownedIds.has(t.catalogCardId) && (t.catalogCard.rarity ?? "Unknown") === rarity
  );
  if (!missing) return null;
  return {
    imageUrl: missing.catalogCard.imageUrl,
    name: missing.catalogCard.name,
    catalogCardId: missing.catalogCardId,
  };
}

function buildMilestones(
  ms: { id: string; name: string },
  c: NonNullable<Awaited<ReturnType<typeof getMasterSetCompletion>>>,
  ownedIds: Set<string>,
  insights: ReturnType<typeof computeChaseInsights>
): Milestone[] {
  const pagesOneAway = insights.nearlyCompletePages
    .filter((p) => p.missing === 1)
    .map((p) => p.pageIndex);
  const pagesTwoAway = insights.nearlyCompletePages
    .filter((p) => p.missing === 2)
    .map((p) => p.pageIndex);

  const missingTargets = c.masterSet.targets.filter((t) => !ownedIds.has(t.catalogCardId));
  const missingReverseCount = missingTargets.filter((t) =>
    isReverseHolo(t.catalogCard.variantKey)
  ).length;

  const defaultFeatured = missingTargets[0]
    ? {
        imageUrl: missingTargets[0].catalogCard.imageUrl,
        name: missingTargets[0].catalogCard.name,
        catalogCardId: missingTargets[0].catalogCardId,
      }
    : null;

  const milestones: Milestone[] = [];

  if (pagesOneAway.length === 1) {
    const page = pagesOneAway[0]!;
    milestones.push({
      hint: `Page ${page + 1} · one left`,
      priority: 0,
      featured: firstMissingOnPage(c.masterSet.targets, ownedIds, page) ?? defaultFeatured,
    });
  } else if (pagesOneAway.length > 1) {
    milestones.push({
      hint: `${pagesOneAway.length} pages close`,
      priority: 1,
      featured: defaultFeatured,
    });
  }

  if (missingReverseCount > 0 && missingReverseCount === c.missing.length) {
    const reverseTarget = missingTargets.find((t) => isReverseHolo(t.catalogCard.variantKey));
    milestones.push({
      hint: "Reverses left",
      priority: 2,
      featured: reverseTarget
        ? {
            imageUrl: reverseTarget.catalogCard.imageUrl,
            name: reverseTarget.catalogCard.name,
            catalogCardId: reverseTarget.catalogCardId,
          }
        : defaultFeatured,
    });
  }

  for (const row of insights.completionByRarity) {
    const missingInRarity = row.total - row.owned;
    if (missingInRarity === 1) {
      milestones.push({
        hint: `One ${row.rarity} left`,
        priority: 3,
        featured: firstMissingInRarity(c.masterSet.targets, ownedIds, row.rarity) ?? defaultFeatured,
      });
    } else if (missingInRarity === 2) {
      milestones.push({
        hint: `Nearly there · ${row.owned}/${row.total} ${row.rarity}`,
        priority: 6,
        featured: firstMissingInRarity(c.masterSet.targets, ownedIds, row.rarity) ?? defaultFeatured,
      });
    }
  }

  if (c.missing.length === 1) {
    milestones.push({
      hint: "Nearly there · one left",
      priority: 4,
      featured: defaultFeatured,
    });
  } else if (c.missing.length <= 3 && c.percent >= 70) {
    milestones.push({
      hint: `${c.missing.length} cards to go`,
      priority: 5,
      featured: defaultFeatured,
    });
  }

  if (pagesTwoAway.length > 0) {
    const page = Math.min(...pagesTwoAway);
    milestones.push({
      hint: `Page ${page + 1} · 2 left`,
      priority: 7,
      featured: firstMissingOnPage(c.masterSet.targets, ownedIds, page) ?? defaultFeatured,
    });
  }

  return dedupeMilestones(milestones.sort((a, b) => a.priority - b.priority));
}

function dedupeMilestones(milestones: Milestone[]): Milestone[] {
  const seenCardIds = new Set<string>();
  return milestones.filter((m) => {
    const cardId = m.featured?.catalogCardId;
    if (!cardId) return true;
    if (seenCardIds.has(cardId)) return false;
    seenCardIds.add(cardId);
    return true;
  });
}

function dedupeByCatalogCardId<T extends { catalogCardId: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.catalogCardId)) return false;
    seen.add(item.catalogCardId);
    return true;
  });
}

type MasterSetChaseContext = {
  milestones: Milestone[];
  targets: NonNullable<Awaited<ReturnType<typeof getMasterSetCompletion>>>["masterSet"]["targets"];
  insights: ReturnType<typeof computeChaseInsights>;
  missingCount: number;
};

/** Milestone pill only when the hint applies to this specific chase card. */
function resolveCardMilestoneHint(
  catalogCardId: string,
  cardRarity: string | null,
  ctx: MasterSetChaseContext,
  ownedIds: Set<string>,
  pageSize = 9
): string | null {
  const direct = ctx.milestones.find((m) => m.featured?.catalogCardId === catalogCardId);
  if (direct) return direct.hint;

  if (ownedIds.has(catalogCardId)) return null;

  const targetIndex = ctx.targets.findIndex((t) => t.catalogCardId === catalogCardId);
  if (targetIndex >= 0) {
    const pageIndex = Math.floor(targetIndex / pageSize);
    const oneAway = ctx.insights.nearlyCompletePages.find(
      (p) => p.pageIndex === pageIndex && p.missing === 1
    );
    if (oneAway) return `Page ${pageIndex + 1} · one left`;

    const twoAway = ctx.insights.nearlyCompletePages.find(
      (p) => p.pageIndex === pageIndex && p.missing === 2
    );
    if (twoAway) return `Page ${pageIndex + 1} · 2 left`;
  }

  const rarity = cardRarity ?? "Unknown";
  const rarityRow = ctx.insights.completionByRarity.find((r) => r.rarity === rarity);
  if (rarityRow) {
    const missingInRarity = rarityRow.total - rarityRow.owned;
    if (missingInRarity === 1) return `One ${rarity} left`;
    if (missingInRarity === 2) {
      return `Nearly there · ${rarityRow.owned}/${rarityRow.total} ${rarity}`;
    }
  }

  if (ctx.missingCount === 1) return "Nearly there · one left";

  return null;
}

function buildMasterSetSnapshot(
  ms: { id: string; name: string },
  c: NonNullable<Awaited<ReturnType<typeof getMasterSetCompletion>>>,
  ownedIds: Set<string>,
  insights: ReturnType<typeof computeChaseInsights>
): MasterSetSnapshot {
  const pagesOneAway = insights.nearlyCompletePages
    .filter((p) => p.missing === 1)
    .map((p) => p.pageIndex);
  const pagesTwoAway = insights.nearlyCompletePages
    .filter((p) => p.missing === 2)
    .map((p) => p.pageIndex);
  const missingReverseCount = c.masterSet.targets.filter(
    (t) => !ownedIds.has(t.catalogCardId) && isReverseHolo(t.catalogCard.variantKey)
  ).length;

  const milestones = buildMilestones(ms, c, ownedIds, insights);

  return {
    id: ms.id,
    name: ms.name,
    percent: c.percent,
    missing: c.missing.length,
    total: c.requiredTotal,
    pagesOneAway,
    pagesTwoAway,
    missingReverseCount,
    milestones,
    priority: milestones[0]?.priority ?? 99,
  };
}

export async function buildHomeDashboard(userId: string): Promise<HomeDashboard> {
  const [masterSets, wantItems, ownedRows] = await Promise.all([
    prisma.masterSet.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.wantListItem.findMany({
      where: { userId },
      include: { catalogCard: true, masterSet: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.ownedCard.findMany({
      where: { userId },
      select: { catalogCardId: true, quantity: true },
    }),
  ]);

  const ownedIds = new Set(
    ownedRows.filter((o) => o.quantity > 0).map((o) => o.catalogCardId)
  );

  const catalogSetIds = [
    ...new Set(masterSets.map((ms) => ms.catalogSetId).filter(Boolean)),
  ] as string[];
  const catalogSets =
    catalogSetIds.length > 0
      ? await prisma.catalogSet.findMany({
          where: { id: { in: catalogSetIds } },
          select: { id: true, logoUrl: true, name: true },
        })
      : [];
  const catalogSetById = new Map(catalogSets.map((s) => [s.id, s]));
  const masterSetMeta = new Map(masterSets.map((ms) => [ms.id, ms]));

  const snapshots: MasterSetSnapshot[] = [];
  const chaseContextByMasterSet = new Map<string, MasterSetChaseContext>();
  const recentlyActiveIds = new Set(masterSets.slice(0, 2).map((ms) => ms.id));
  const easyWinCandidates: ReturnType<typeof collectEasyWinCandidates> = [];

  for (const ms of masterSets) {
    const c = await getMasterSetCompletion(userId, ms.id);
    if (!c || c.missing.length === 0) continue;

    const binderStates = c.masterSet.targets.map((t) => ({
      catalogCardId: t.catalogCardId,
      name: t.catalogCard.name,
      cardNumber: t.catalogCard.cardNumber,
      imageUrl: t.catalogCard.imageUrl,
      rarity: t.catalogCard.rarity,
      releaseDate: t.catalogCard.releaseDate?.toISOString() ?? null,
      owned: ownedIds.has(t.catalogCardId),
      wanted: c.wantedIds.has(t.catalogCardId),
      quantity: ownedIds.has(t.catalogCardId) ? 1 : 0,
      isDuplicate: false,
    }));

    const insights = computeChaseInsights(c.masterSet.targets, binderStates, ownedIds);
    snapshots.push(buildMasterSetSnapshot(ms, c, ownedIds, insights));

    chaseContextByMasterSet.set(ms.id, {
      milestones: snapshots[snapshots.length - 1]!.milestones,
      targets: c.masterSet.targets,
      insights,
      missingCount: c.missing.length,
    });

    const scope = c.masterSet.scopeJson;
    const pokemonName =
      isPokemonScope(scope) && typeof scope.pokemonName === "string"
        ? scope.pokemonName
        : undefined;

    easyWinCandidates.push(
      ...collectEasyWinCandidates({
        masterSetId: ms.id,
        binderName: ms.name,
        kind: c.masterSet.kind,
        pokemonName,
        recentlyActive: recentlyActiveIds.has(ms.id),
        wantedIds: c.wantedIds,
        targets: c.masterSet.targets,
        ownedIds,
        insights,
      })
    );
  }

  const activeChasesFromWant: ActiveChaseCard[] = wantItems.map((w) => {
    const ctx = w.masterSetId ? chaseContextByMasterSet.get(w.masterSetId) : undefined;
    return {
      id: w.id,
      name: w.catalogCard.name,
      cardNumber: w.catalogCard.cardNumber,
      setName: w.catalogCard.setName,
      imageUrl: w.catalogCard.imageUrl,
      catalogCardId: w.catalogCardId,
      masterSetId: w.masterSetId,
      masterSetName: w.masterSet?.name ?? null,
      milestoneHint:
        ctx && w.masterSetId
          ? resolveCardMilestoneHint(
              w.catalogCardId,
              w.catalogCard.rarity,
              ctx,
              ownedIds
            )
          : null,
      href: w.masterSetId
        ? masterSetCardHref(w.masterSetId, w.catalogCardId)
        : "/want-list",
    };
  });

  let activeChases = activeChasesFromWant;

  if (activeChases.length === 0 && snapshots.length > 0) {
    activeChases = snapshots.slice(0, 6).map((s) => {
      const featured = s.milestones[0]?.featured;
      const ctx = chaseContextByMasterSet.get(s.id);
      const catalogCardId = featured?.catalogCardId ?? s.id;
      return {
        id: s.id,
        name: featured?.name ?? s.name,
        cardNumber: "",
        setName: s.name,
        imageUrl: featured?.imageUrl ?? null,
        catalogCardId,
        masterSetId: s.id,
        masterSetName: s.name,
        milestoneHint:
          ctx && featured
            ? resolveCardMilestoneHint(
                featured.catalogCardId,
                ctx.targets.find((t) => t.catalogCardId === featured.catalogCardId)?.catalogCard
                  .rarity ?? null,
                ctx,
                ownedIds
              )
            : null,
        href: featured?.catalogCardId
          ? masterSetCardHref(s.id, featured.catalogCardId)
          : `/master-sets/${s.id}`,
      };
    });
  }

  const { visible: easyWins, hiddenCount: easyWinsHiddenCount } =
    curateEasyWins(easyWinCandidates);

  const masterSetProgress: BinderProgressRow[] = snapshots.map((s) => {
    const ms = masterSetMeta.get(s.id)!;
    const catalogSet = ms.catalogSetId ? catalogSetById.get(ms.catalogSetId) ?? null : null;
    return {
      id: s.id,
      name: s.name,
      missing: s.missing,
      owned: s.total - s.missing,
      total: s.total,
      percent: s.percent,
      onePageAway: s.pagesOneAway.length > 0,
      cover: resolveBinderCover({
        kind: ms.kind,
        name: ms.name,
        catalogSetId: ms.catalogSetId,
        catalogSet,
        scopeJson: ms.scopeJson,
      }),
    };
  });

  return {
    activeChases: dedupeByCatalogCardId(activeChases).slice(0, 6),
    easyWins,
    easyWinsHiddenCount,
    masterSetProgress,
  };
}
