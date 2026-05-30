import { prisma } from "@/lib/prisma";
import {
  filterCardsForCompletionMode,
  type CompletionMode,
} from "@/lib/master-set/completion-modes";
import { compareCatalogCards, dexIdWhere } from "@/lib/master-set/queries";
import type { PokemonScopeJson, SetScopeJson } from "@/lib/master-set/types";

function buildTargets(cards: { id: string; variantKey: string }[]) {
  return cards.map((card, index) => ({
    catalogCardId: card.id,
    variantKey: card.variantKey,
    sortOrder: index + 1,
    isRequired: true,
  }));
}

export async function createMasterSetForCatalogSet(
  userId: string,
  setId: string,
  completionMode: CompletionMode = "master"
) {
  const catalogSet = await prisma.catalogSet.findUnique({
    where: { id: setId },
    include: { cards: { orderBy: { cardNumber: "asc" } } },
  });
  if (!catalogSet) throw new Error("Set not found in catalog");

  const existing = await prisma.masterSet.findFirst({
    where: { userId, catalogSetId: setId },
  });
  if (existing) return existing;

  const filtered = filterCardsForCompletionMode(catalogSet.cards, completionMode);
  const modeLabel = completionMode === "casual" ? "Casual" : completionMode === "grandmaster" ? "Grandmaster" : "Master";
  const name = `${catalogSet.seriesName ? `${catalogSet.seriesName} ` : ""}${catalogSet.name} ${modeLabel}`;

  const scopeJson: SetScopeJson = {
    setId: catalogSet.id,
    setName: catalogSet.name,
    completionMode,
  };

  const masterSet = await prisma.masterSet.create({
    data: {
      userId,
      name,
      kind: "set",
      catalogSetId: catalogSet.id,
      scopeJson,
      targets: { create: buildTargets(filtered) },
    },
  });

  return masterSet;
}

export type CreatePokemonMasterSetInput = {
  dexId: number;
  pokemonName: string;
  language?: string;
  completionMode?: CompletionMode;
};

export async function createMasterSetForPokemon(
  userId: string,
  input: CreatePokemonMasterSetInput
) {
  const language = input.language ?? "en";
  const completionMode = input.completionMode ?? "grandmaster";
  const scopeJson: PokemonScopeJson = {
    dexId: input.dexId,
    pokemonName: input.pokemonName,
    language,
    completionMode,
  };

  const existingSets = await prisma.masterSet.findMany({
    where: { userId, kind: "pokemon" },
  });
  const existing = existingSets.find(
    (ms) =>
      typeof ms.scopeJson === "object" &&
      ms.scopeJson !== null &&
      "dexId" in ms.scopeJson &&
      (ms.scopeJson as PokemonScopeJson).dexId === input.dexId &&
      (ms.scopeJson as PokemonScopeJson).language === language
  );
  if (existing) return existing;

  const cards = await prisma.cardCatalogItem.findMany({
    where: dexIdWhere(input.dexId),
    orderBy: [{ releaseDate: "asc" }, { setName: "asc" }, { cardNumber: "asc" }],
  });
  cards.sort(compareCatalogCards);
  const filtered = filterCardsForCompletionMode(cards, completionMode);

  if (filtered.length === 0) {
    throw new Error(`No catalog cards found for #${input.dexId} ${input.pokemonName}`);
  }

  const name = `English ${input.pokemonName} Master Set`;

  const masterSet = await prisma.masterSet.create({
    data: {
      userId,
      name,
      kind: "pokemon",
      catalogSetId: null,
      scopeJson,
      targets: { create: buildTargets(filtered) },
    },
  });

  return masterSet;
}

export async function getMasterSetCompletion(userId: string, masterSetId: string) {
  const masterSet = await prisma.masterSet.findFirst({
    where: { id: masterSetId, userId },
    include: {
      targets: {
        include: { catalogCard: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  if (!masterSet) return null;

  const owned = await prisma.ownedCard.findMany({
    where: { userId },
    select: { catalogCardId: true, quantity: true },
  });
  const ownedIds = new Set(owned.filter((o) => o.quantity > 0).map((o) => o.catalogCardId));

  const wants = await prisma.wantListItem.findMany({
    where: { userId, masterSetId },
    select: { catalogCardId: true },
  });
  const wantedIds = new Set(wants.map((w) => w.catalogCardId));

  const required = masterSet.targets.filter((t) => t.isRequired);
  const ownedCount = required.filter((t) => ownedIds.has(t.catalogCardId)).length;
  const missing = required.filter((t) => !ownedIds.has(t.catalogCardId));

  return {
    masterSet,
    requiredTotal: required.length,
    ownedCount,
    missing,
    wantedIds,
    percent: required.length ? Math.round((ownedCount / required.length) * 100) : 0,
  };
}

export async function bulkAddMissingToWantList(userId: string, masterSetId: string) {
  const completion = await getMasterSetCompletion(userId, masterSetId);
  if (!completion) throw new Error("Master set not found");

  let added = 0;
  for (const target of completion.missing) {
    if (completion.wantedIds.has(target.catalogCardId)) continue;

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
