import Link from "next/link";
import Image from "next/image";
import type { ChaseInsights } from "@/lib/master-set/chase-insights";

type ChaseIntelligencePanelProps = {
  insights: ChaseInsights;
  percent: number;
  ownedCount: number;
  masterSetId: string;
  masterSetKind?: string;
};

export function ChaseIntelligencePanel({
  insights,
  percent,
  ownedCount,
  masterSetId,
  masterSetKind,
}: ChaseIntelligencePanelProps) {
  const isPokemonBinder = masterSetKind === "pokemon";
  const suggestions = insights.suggestedChases;

  return (
    <div className="mb-8 grid gap-3 lg:grid-cols-3">
      <div className="rounded-2xl border border-violet-200/70 bg-white p-4 lg:col-span-1">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-2xl font-bold text-violet-950">{percent}%</p>
            <p className="text-sm text-stone-600">Binder progress</p>
          </div>
          <div className="text-right text-xs text-stone-600">
            <p>{ownedCount} owned</p>
            <p>{insights.cardsRemaining} to chase</p>
            {insights.activeChases > 0 ? (
              <p className="font-medium text-rose-700">{insights.activeChases} actively chasing</p>
            ) : null}
          </div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-violet-100">
          <div
            className="h-full rounded-full bg-violet-600 transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
        {insights.encouragement ? (
          <p className="mt-2 text-sm font-medium text-violet-800">{insights.encouragement}</p>
        ) : null}
      </div>

      <div className="rounded-2xl border border-violet-200/70 bg-white p-4 lg:col-span-2">
        <h2 className="text-sm font-semibold text-violet-950">What to chase next</h2>
        {suggestions.length === 0 ? (
          <p className="mt-2 text-sm text-stone-600">
            {insights.cardsRemaining === 0
              ? "Binder complete — nice work!"
              : "Scroll your binder below — tap a gap to add it to your chase list."}
          </p>
        ) : (
          <ul className="mt-3 flex gap-3 overflow-x-auto pb-1">
            {suggestions.map((card) => (
              <li key={card.catalogCardId} className="w-[88px] shrink-0 sm:w-[96px]">
                <Link
                  href={`/master-sets/${masterSetId}?card=${encodeURIComponent(card.catalogCardId)}`}
                  title={card.name}
                  className="group block overflow-hidden rounded-xl border border-amber-200/70 bg-stone-50 shadow-sm hover:border-amber-400"
                >
                  <div className="relative aspect-[2.5/3.5] bg-stone-100">
                    {card.imageUrl ? (
                      <Image
                        src={card.imageUrl}
                        alt={card.name}
                        fill
                        className="object-contain p-0.5 opacity-55 grayscale-[25%] transition-all group-hover:opacity-85 group-hover:grayscale-0"
                        unoptimized
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center px-1 text-center text-[9px] text-stone-400">
                        No image
                      </div>
                    )}
                    {card.wanted ? (
                      <span className="absolute right-0.5 top-0.5 rounded bg-rose-600 px-1 py-px text-[7px] font-bold uppercase text-white">
                        Chase
                      </span>
                    ) : null}
                    {card.hint ? (
                      <span className="absolute inset-x-0.5 bottom-0.5 rounded bg-amber-50/95 px-1 py-0.5 text-center text-[7px] font-medium leading-snug text-amber-900">
                        {card.hint}
                      </span>
                    ) : null}
                  </div>
                  <p className="line-clamp-2 px-1 py-1 text-center text-[9px] font-medium leading-snug text-violet-950">
                    {isPokemonBinder ? `#${card.cardNumber}` : card.name}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {insights.completionByRarity.length > 1 ? (
        <div className="rounded-2xl border border-violet-200/70 bg-white p-4 lg:col-span-3">
          <h2 className="text-sm font-semibold text-violet-950">Completion by rarity</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {insights.completionByRarity.map((row) => (
              <div key={row.rarity} className="rounded-lg bg-violet-50/50 px-3 py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-xs font-medium text-violet-900">{row.rarity}</span>
                  <span className="text-xs text-stone-600">
                    {row.owned}/{row.total}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-violet-100">
                  <div
                    className="h-full rounded-full bg-violet-500"
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {isPokemonBinder && insights.completionBySet.length > 1 ? (
        <div className="rounded-2xl border border-violet-200/70 bg-white p-4 lg:col-span-3">
          <h2 className="text-sm font-semibold text-violet-950">Sets in this chase</h2>
          <p className="mt-0.5 text-xs text-stone-500">
            Printings grouped by set — progress within this Pokémon binder only.
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {insights.completionBySet.map((row) => (
              <div key={row.setName} className="rounded-lg bg-stone-50 px-3 py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="line-clamp-2 text-xs font-medium leading-snug text-stone-800">
                    {row.setName}
                  </span>
                  <span className="shrink-0 text-xs text-stone-600">
                    {row.owned}/{row.total}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
