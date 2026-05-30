import Link from "next/link";
import { notFound } from "next/navigation";
import { BinderView } from "@/components/BinderView";
import { ChaseIntelligencePanel } from "@/components/ChaseIntelligencePanel";
import { BulkWantMenu } from "@/components/MasterSetActions";
import { PageShell } from "@/components/PageShell";
import { buildCardBinderStates, loadUserCardMaps } from "@/lib/collection/card-states";
import { completionModeLabel } from "@/lib/master-set/completion-modes";
import { computeChaseInsights, countMissingRarePlus } from "@/lib/master-set/chase-insights";
import { groupBinderCards, defaultGroupMode } from "@/lib/master-set/grouping";
import { getMasterSetCompletion } from "@/lib/master-set/service";
import { isPokemonScope, isSetScope } from "@/lib/master-set/types";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ card?: string }>;
};

export default async function MasterSetDetailPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { card: focusCardId } = await searchParams;
  const user = await getCurrentUser();
  const completion = await getMasterSetCompletion(user.id, id);
  if (!completion) notFound();

  const { masterSet, requiredTotal, ownedCount, missing, wantedIds, percent } = completion;

  const [{ ownedMap }] = await Promise.all([loadUserCardMaps(user.id, prisma)]);

  const cards = masterSet.targets.map((t) => t.catalogCard);
  const binderStates = buildCardBinderStates(cards, ownedMap, wantedIds);
  const ownedIds = new Set(
    [...ownedMap.entries()].filter(([, qty]) => qty > 0).map(([cid]) => cid)
  );

  const groupMode = defaultGroupMode(masterSet.kind);
  const sections = groupBinderCards(binderStates, groupMode);
  const insights = computeChaseInsights(
    masterSet.targets,
    binderStates,
    ownedIds,
    sections
  );

  const missingRarePlus = countMissingRarePlus(masterSet.targets, ownedIds);
  const pageCount = Math.ceil(binderStates.length / 9);

  const scope = masterSet.scopeJson;
  const modeLabel =
    (isSetScope(scope) || isPokemonScope(scope)) && scope.completionMode
      ? completionModeLabel(scope.completionMode)
      : null;

  const scopeLabel = isPokemonScope(scope)
    ? `#${scope.dexId} · all English printings${modeLabel ? ` · ${modeLabel}` : ""}`
    : modeLabel
      ? `${modeLabel} mode`
      : null;

  const isPokemon = masterSet.kind === "pokemon";

  return (
    <PageShell
      title={masterSet.name}
      description={
        scopeLabel ??
        `${ownedCount} of ${requiredTotal} slots filled · ${missing.length} still to chase`
      }
      actions={
        <>
          <BulkWantMenu
            masterSetId={id}
            missingCount={missing.length}
            missingRarePlus={missingRarePlus}
            pageCount={pageCount}
          />
          {masterSet.catalogSetId ? (
            <Link
              href={`/sets/${masterSet.catalogSetId}`}
              className="rounded-lg border border-violet-300 px-4 py-2 text-sm font-medium text-violet-900 hover:bg-violet-50"
            >
              Browse set
            </Link>
          ) : null}
          {isPokemon ? (
            <Link
              href="/pokemon"
              className="rounded-lg border border-violet-300 px-4 py-2 text-sm font-medium text-violet-900 hover:bg-violet-50"
            >
              Pokémon master sets
            </Link>
          ) : null}
        </>
      }
    >
      <ChaseIntelligencePanel
        insights={insights}
        percent={percent}
        ownedCount={ownedCount}
        masterSetId={id}
        masterSetKind={masterSet.kind}
      />

      <BinderView
        cards={binderStates}
        masterSetId={id}
        masterSetKind={masterSet.kind}
        showFilters={isPokemon}
        showGroupToggle={isPokemon}
        focusCardId={focusCardId ?? null}
      />
    </PageShell>
  );
}
