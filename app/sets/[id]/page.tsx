import Link from "next/link";
import { notFound } from "next/navigation";
import { CardBinderGrid } from "@/components/CardBinderGrid";
import { CreateMasterSetButton } from "@/components/MasterSetActions";
import { PageShell } from "@/components/PageShell";
import { buildCardBinderStates, loadUserCardMaps } from "@/lib/collection/card-states";
import { sortByCardNumber } from "@/lib/catalog/sort-cards";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

type Props = { params: Promise<{ id: string }> };

export default async function SetDetailPage({ params }: Props) {
  const { id } = await params;
  const user = await getCurrentUser();

  const catalogSet = await prisma.catalogSet.findUnique({
    where: { id },
    include: { cards: true },
  });
  if (!catalogSet) notFound();

  const [masterSet, { ownedMap, wantedIds }] = await Promise.all([
    prisma.masterSet.findFirst({ where: { userId: user.id, catalogSetId: id } }),
    loadUserCardMaps(user.id, prisma),
  ]);

  const cards = sortByCardNumber(catalogSet.cards);
  const binderStates = buildCardBinderStates(cards, ownedMap, wantedIds);
  const ownedCount = binderStates.filter((c) => c.owned).length;

  return (
    <PageShell
      title={catalogSet.name}
      description={
        catalogSet.seriesName
          ? `${catalogSet.seriesName} · ${ownedCount}/${cards.length} owned in your binder`
          : `${ownedCount}/${cards.length} owned in your binder`
      }
      actions={
        masterSet ? (
          <Link
            href={`/master-sets/${masterSet.id}`}
            className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800"
          >
            Open master set
          </Link>
        ) : (
          <CreateMasterSetButton setId={id} />
        )
      }
    >
      <CardBinderGrid cards={binderStates} masterSetId={masterSet?.id ?? null} />
    </PageShell>
  );
}
