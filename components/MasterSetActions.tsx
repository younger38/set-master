"use client";

import { useFormStatus } from "react-dom";
import {
  bulkWantFiltered,
  bulkWantMissing,
  ensureMasterSetForPokemon,
  ensureMasterSetForSet,
} from "@/actions/master-set";
import { COMPLETION_MODES } from "@/lib/master-set/completion-modes";

function PendingButton({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? "Working…" : children}
    </button>
  );
}

export function CreateMasterSetButton({ setId }: { setId: string }) {
  return (
    <form action={ensureMasterSetForSet} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="setId" value={setId} />
      <select
        name="completionMode"
        defaultValue="master"
        className="rounded-lg border border-violet-200 bg-white px-2 py-2 text-sm text-violet-950"
        aria-label="Completion mode"
      >
        {COMPLETION_MODES.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}
          </option>
        ))}
      </select>
      <PendingButton className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800 disabled:opacity-50">
        Start binder
      </PendingButton>
    </form>
  );
}

export function CreatePokemonMasterSetButton({
  dexId,
  pokemonName,
}: {
  dexId: number;
  pokemonName: string;
}) {
  return (
    <form action={ensureMasterSetForPokemon.bind(null, dexId, pokemonName)}>
      <PendingButton className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800 disabled:opacity-50">
        Start {pokemonName} master set
      </PendingButton>
    </form>
  );
}

export function BulkWantMissingButton({
  masterSetId,
  missingCount,
}: {
  masterSetId: string;
  missingCount: number;
}) {
  if (missingCount === 0) return null;
  return (
    <form action={bulkWantMissing.bind(null, masterSetId)}>
      <PendingButton className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50">
        Chase all {missingCount} missing
      </PendingButton>
    </form>
  );
}

export function BulkWantMenu({
  masterSetId,
  missingCount,
  missingRarePlus,
  pageCount,
}: {
  masterSetId: string;
  missingCount: number;
  missingRarePlus: number;
  pageCount: number;
}) {
  if (missingCount === 0) return null;

  return (
    <details className="relative">
      <summary className="cursor-pointer list-none rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-900 hover:bg-rose-100 [&::-webkit-details-marker]:hidden">
        Bulk add to chase ▾
      </summary>
      <div className="absolute right-0 z-10 mt-1 min-w-[220px] rounded-xl border border-violet-200 bg-white p-2 shadow-lg">
        <BulkWantAction masterSetId={masterSetId} filterType="all_missing" label={`All missing (${missingCount})`} />
        {missingRarePlus > 0 ? (
          <BulkWantAction
            masterSetId={masterSetId}
            filterType="rare_plus"
            label={`Rares+ only (${missingRarePlus})`}
          />
        ) : null}
        <BulkWantAction
          masterSetId={masterSetId}
          filterType="reverse_holo"
          label="Reverse holos only"
        />
        {pageCount > 1 ? (
          <div className="border-t border-violet-100 pt-1 mt-1">
            <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
              By binder page
            </p>
            {Array.from({ length: pageCount }, (_, i) => (
              <BulkWantAction
                key={i}
                masterSetId={masterSetId}
                filterType="page"
                pageIndex={i}
                label={`Page ${i + 1}`}
              />
            ))}
          </div>
        ) : null}
      </div>
    </details>
  );
}

function BulkWantAction({
  masterSetId,
  filterType,
  pageIndex,
  label,
}: {
  masterSetId: string;
  filterType: "all_missing" | "rare_plus" | "reverse_holo" | "page";
  pageIndex?: number;
  label: string;
}) {
  return (
    <form
      action={bulkWantFiltered.bind(null, masterSetId, filterType, pageIndex)}
      className="block"
    >
      <PendingButton className="w-full rounded-lg px-3 py-2 text-left text-sm text-violet-950 hover:bg-violet-50 disabled:opacity-50">
        {label}
      </PendingButton>
    </form>
  );
}
