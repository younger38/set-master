import { CardTile, type CardBinderState } from "@/components/CardTile";
import {
  defaultGroupMode,
  groupBinderCards,
  type BinderGroupMode,
} from "@/lib/master-set/grouping";

type CardBinderGridProps = {
  cards: CardBinderState[];
  masterSetId?: string | null;
  pageSize?: number;
  groupMode?: BinderGroupMode;
  masterSetKind?: string;
  showSetName?: boolean;
};

/** Server-friendly binder grid — use BinderView for interactive filters. */
export function CardBinderGrid({
  cards,
  masterSetId,
  pageSize = 9,
  groupMode,
  masterSetKind,
  showSetName,
}: CardBinderGridProps) {
  const mode = groupMode ?? (masterSetKind ? defaultGroupMode(masterSetKind) : "pages");
  const sections = groupBinderCards(cards, mode, pageSize);
  const displaySetName = showSetName ?? (mode === "set" || masterSetKind === "pokemon");

  if (sections.length === 0) {
    return <p className="text-sm text-stone-600">No cards in this binder yet.</p>;
  }

  return (
    <div className="space-y-8">
      {sections.map((section) => {
        const nearlyDone = section.missing === 1;
        const complete = section.complete;
        return (
          <section
            key={section.key}
            className={`rounded-2xl border p-4 transition-all ${
              complete
                ? "border-emerald-300/80 bg-emerald-50/40 shadow-sm shadow-emerald-100/60 ring-1 ring-emerald-200/50"
                : nearlyDone
                  ? "border-amber-200/90 bg-amber-50/25 shadow-sm shadow-amber-100/50"
                  : "border-violet-200/70 bg-white/60"
            }`}
          >
            <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-violet-950">{section.title}</h3>
                  {complete ? (
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                      Complete
                    </span>
                  ) : null}
                </div>
                {section.subtitle ? (
                  <p
                    className={`mt-0.5 text-xs ${
                      nearlyDone ? "font-medium text-amber-700" : "text-stone-600"
                    }`}
                  >
                    {section.subtitle}
                  </p>
                ) : null}
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-violet-950">{section.percent}%</p>
                <p className="text-xs text-stone-600">
                  {section.owned}/{section.total} owned
                </p>
              </div>
            </div>
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-violet-100/80">
              <div
                className={`h-full rounded-full ${complete ? "bg-emerald-500" : nearlyDone ? "bg-amber-500" : "bg-violet-500"}`}
                style={{ width: `${section.percent}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              {section.cards.map((card) => (
                <CardTile
                  key={card.catalogCardId}
                  card={card}
                  masterSetId={masterSetId}
                  showSetName={displaySetName}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
