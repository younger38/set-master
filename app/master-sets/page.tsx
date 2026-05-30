import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { getMasterSetCompletion } from "@/lib/master-set/service";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

export default async function MasterSetsPage() {
  const user = await getCurrentUser();
  const masterSets = await prisma.masterSet.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
  });

  const rows = await Promise.all(
    masterSets.map(async (ms) => {
      const c = await getMasterSetCompletion(user.id, ms.id);
      return { ms, completion: c };
    })
  );

  return (
    <PageShell
      title="Master sets"
      description="Your binder checklists — every slot you're chasing to completion."
      actions={
        <div className="flex flex-wrap gap-2">
          <Link
            href="/pokemon"
            className="rounded-lg border border-violet-300 px-4 py-2 text-sm font-medium text-violet-900 hover:bg-violet-50"
          >
            Pokémon master sets
          </Link>
          <Link
            href="/sets"
            className="rounded-lg border border-violet-300 px-4 py-2 text-sm font-medium text-violet-900 hover:bg-violet-50"
          >
            Browse sets
          </Link>
        </div>
      }
    >
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-violet-300 bg-white/70 p-8 text-center">
          <p className="text-stone-600">Create a master set from a catalog set to start chasing.</p>
          <Link
            href="/sets"
            className="mt-4 inline-block rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800"
          >
            Go to sets
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map(({ ms, completion }) => (
            <li key={ms.id}>
              <Link
                href={`/master-sets/${ms.id}`}
                className="block rounded-xl border border-violet-200/80 bg-white p-5 shadow-sm hover:border-violet-400"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-violet-950">{ms.name}</p>
                    <p className="text-xs uppercase tracking-wide text-stone-500">{ms.kind}</p>
                  </div>
                  {completion ? (
                    <span className="text-sm font-medium text-violet-800">
                      {completion.ownedCount}/{completion.requiredTotal} · {completion.percent}%
                    </span>
                  ) : null}
                </div>
                {completion ? (
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-violet-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${completion.percent}%` }}
                    />
                  </div>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
