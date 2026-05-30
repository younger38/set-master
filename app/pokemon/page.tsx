import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { CreatePokemonMasterSetButton } from "@/components/MasterSetActions";
import { dexIdWhere } from "@/lib/master-set/queries";
import type { PokemonScopeJson } from "@/lib/master-set/types";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

const POKEMON_PROTOTYPES = [
  {
    dexId: 25,
    name: "Pikachu",
    blurb: "Every English Pikachu printing in your catalog — the cross-set chase prototype.",
  },
] as const;

export default async function PokemonMasterSetsPage() {
  const user = await getCurrentUser();
  const pokemonMasterSets = await prisma.masterSet.findMany({
    where: { userId: user.id, kind: "pokemon" },
  });

  const prototypes = await Promise.all(
    POKEMON_PROTOTYPES.map(async (pokemon) => {
      const cardCount = await prisma.cardCatalogItem.count({ where: dexIdWhere(pokemon.dexId) });
      const masterSet =
        pokemonMasterSets.find(
          (ms) =>
            typeof ms.scopeJson === "object" &&
            ms.scopeJson !== null &&
            (ms.scopeJson as PokemonScopeJson).dexId === pokemon.dexId
        ) ?? null;

      return { pokemon, cardCount, masterSet };
    })
  );

  return (
    <PageShell
      title="Pokémon master sets"
      description="Chase every printing of a Pokémon across sets and promos — not a checklist for one booster box."
    >
      <ul className="space-y-4">
        {prototypes.map(({ pokemon, cardCount, masterSet }) => (
          <li
            key={pokemon.dexId}
            className="rounded-2xl border border-violet-200/80 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-violet-600">
                  #{pokemon.dexId}
                </p>
                <h2 className="text-xl font-bold text-violet-950">{pokemon.name}</h2>
                <p className="mt-1 max-w-lg text-sm text-stone-600">{pokemon.blurb}</p>
                <p className="mt-2 text-xs text-stone-500">
                  {cardCount} printing{cardCount === 1 ? "" : "s"} in catalog
                  {cardCount === 0 ? " — ingest more sets to expand this chase" : ""}
                </p>
              </div>
              <div>
                {masterSet ? (
                  <Link
                    href={`/master-sets/${masterSet.id}`}
                    className="inline-block rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800"
                  >
                    Open binder
                  </Link>
                ) : cardCount > 0 ? (
                  <CreatePokemonMasterSetButton dexId={pokemon.dexId} pokemonName={pokemon.name} />
                ) : (
                  <span className="text-sm text-stone-500">No catalog cards yet</span>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-sm text-stone-500">
        More Pokémon master sets will appear here as the catalog grows. Each uses dexId matching —
        no hardcoded card lists.
      </p>
    </PageShell>
  );
}
