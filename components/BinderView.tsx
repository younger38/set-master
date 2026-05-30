"use client";

import { useEffect, useMemo, useState } from "react";
import { CardTile, type CardBinderState } from "@/components/CardTile";
import {
  defaultGroupMode,
  filterBinderCards,
  groupBinderCards,
  type BinderCardFilter,
  type BinderGroupMode,
} from "@/lib/master-set/grouping";

type BinderViewProps = {
  cards: CardBinderState[];
  masterSetId?: string | null;
  masterSetKind?: string;
  pageSize?: number;
  showFilters?: boolean;
  showGroupToggle?: boolean;
  focusCardId?: string | null;
};

const FILTERS: { id: BinderCardFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "chasing", label: "Chasing" },
  { id: "missing", label: "Missing" },
  { id: "owned", label: "Owned" },
];

const GROUP_MODES: { id: BinderGroupMode; label: string }[] = [
  { id: "pages", label: "Pages" },
  { id: "set", label: "By set" },
  { id: "era", label: "By era" },
  { id: "rarity", label: "By rarity" },
];

export function BinderView({
  cards,
  masterSetId,
  masterSetKind,
  pageSize = 9,
  showFilters = false,
  showGroupToggle = false,
  focusCardId = null,
}: BinderViewProps) {
  const [filter, setFilter] = useState<BinderCardFilter>("all");
  const [groupMode, setGroupMode] = useState<BinderGroupMode>(
    masterSetKind ? defaultGroupMode(masterSetKind) : "pages"
  );

  useEffect(() => {
    if (!focusCardId) return;
    setFilter("all");
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`binder-card-${focusCardId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [focusCardId]);

  const filtered = useMemo(() => filterBinderCards(cards, filter), [cards, filter]);
  const sections = useMemo(
    () => groupBinderCards(filtered, groupMode, pageSize),
    [filtered, groupMode, pageSize]
  );

  const displaySetName = groupMode === "set" || groupMode === "era" || masterSetKind === "pokemon";
  const availableGroupModes =
    masterSetKind === "pokemon"
      ? GROUP_MODES
      : GROUP_MODES.filter((m) => m.id !== "era");

  if (cards.length === 0) {
    return <p className="text-sm text-stone-600">No cards in this binder yet.</p>;
  }

  return (
    <div className="space-y-6">
      {(showFilters || showGroupToggle) && (
        <div className="flex flex-wrap gap-3">
          {showFilters ? (
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    filter === f.id
                      ? f.id === "chasing"
                        ? "bg-rose-600 text-white"
                        : "bg-violet-700 text-white"
                      : "bg-white text-violet-900 ring-1 ring-violet-200 hover:bg-violet-50"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          ) : null}
          {showGroupToggle ? (
            <div className="flex flex-wrap gap-1.5">
              {availableGroupModes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setGroupMode(m.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    groupMode === m.id
                      ? "bg-violet-100 text-violet-900 ring-1 ring-violet-300"
                      : "bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-violet-200 bg-white/60 p-6 text-center text-sm text-stone-600">
          No cards match this filter.
        </p>
      ) : (
        <div className="space-y-8">
          {sections.map((section) => (
            <BinderSectionBlock
              key={section.key}
              section={section}
              masterSetId={masterSetId}
              showSetName={displaySetName}
              focusCardId={focusCardId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function BinderSectionBlock({
  section,
  masterSetId,
  showSetName,
  focusCardId,
}: {
  section: ReturnType<typeof groupBinderCards>[number];
  masterSetId?: string | null;
  showSetName?: boolean;
  focusCardId?: string | null;
}) {
  const nearlyDone = section.missing === 1;
  const complete = section.complete;

  return (
    <section
      className={`rounded-2xl border p-4 transition-all ${
        complete
          ? "border-emerald-300/80 bg-emerald-50/40 shadow-sm shadow-emerald-100/60 ring-1 ring-emerald-200/50"
          : nearlyDone
            ? "border-amber-200/90 bg-amber-50/25 shadow-sm shadow-amber-100/50"
            : "border-violet-200/70 bg-white/60"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-violet-950">{section.title}</h3>
            {complete ? (
              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                Complete
              </span>
            ) : null}
            {section.chasing > 0 ? (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-800">
                {section.chasing} chasing
              </span>
            ) : null}
          </div>
          {section.subtitle ? (
            <p
              className={`mt-0.5 text-xs ${
                complete
                  ? "font-medium text-emerald-700"
                  : nearlyDone
                    ? "font-medium text-amber-700"
                    : "text-stone-600"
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
          className={`h-full rounded-full transition-all ${
            complete ? "bg-emerald-500" : nearlyDone ? "bg-amber-500" : "bg-violet-500"
          }`}
          style={{ width: `${section.percent}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        {section.cards.map((card) => (
          <CardTile
            key={card.catalogCardId}
            card={card}
            masterSetId={masterSetId}
            showSetName={showSetName}
            highlighted={focusCardId === card.catalogCardId}
          />
        ))}
      </div>
    </section>
  );
}
