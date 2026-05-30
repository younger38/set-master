import { prisma } from "@/lib/prisma";

export async function buildUserExport(userId: string) {
  const [user, owned, wants, masterSets, catalogRelease] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.ownedCard.findMany({
      where: { userId },
      include: { catalogCard: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.wantListItem.findMany({
      where: { userId },
      include: { catalogCard: true, masterSet: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.masterSet.findMany({
      where: { userId },
      include: {
        targets: {
          include: { catalogCard: true },
          orderBy: { sortOrder: "asc" },
        },
      },
    }),
    prisma.catalogRelease.findFirst({ orderBy: { seededAt: "desc" } }),
  ]);

  return {
    app: "Set Master",
    version: "0.1.0",
    exported_at: new Date().toISOString(),
    user: { id: user.id, email: user.email, name: user.name },
    catalog_release: catalogRelease,
    owned_cards: owned.map((row) => ({
      catalog_external_id: row.catalogCard.externalId,
      name: row.catalogCard.name,
      set_id: row.catalogCard.setId,
      card_number: row.catalogCard.cardNumber,
      quantity: row.quantity,
      condition: row.condition,
      is_graded: row.isGraded,
      grading_company: row.gradingCompany,
      grade: row.grade,
      notes: row.notes,
      location: row.location,
    })),
    want_list: wants.map((row) => ({
      catalog_external_id: row.catalogCard.externalId,
      name: row.catalogCard.name,
      master_set_id: row.masterSetId,
      master_set_name: row.masterSet?.name ?? null,
      source: row.source,
      priority: row.priority,
      notes: row.notes,
    })),
    master_sets: masterSets.map((ms) => ({
      id: ms.id,
      name: ms.name,
      kind: ms.kind,
      scope: ms.scopeJson,
      targets: ms.targets.map((t) => ({
        catalog_external_id: t.catalogCard.externalId,
        card_number: t.catalogCard.cardNumber,
        name: t.catalogCard.name,
        sort_order: t.sortOrder,
        is_required: t.isRequired,
      })),
    })),
  };
}
