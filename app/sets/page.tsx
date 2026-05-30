import Link from "next/link";
import Image from "next/image";
import { PageShell } from "@/components/PageShell";
import { prisma } from "@/lib/prisma";

export default async function SetsPage() {
  const sets = await prisma.catalogSet.findMany({
    orderBy: { releaseDate: "desc" },
    include: { _count: { select: { cards: true } } },
  });

  return (
    <PageShell
      title="Sets"
      description="Protected reference catalog — browse sets and mark what you own. Catalog data is read-only."
    >
      {sets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-violet-300 bg-white/70 p-8 text-center">
          <p className="text-stone-600">No catalog loaded yet.</p>
          <p className="mt-2 text-sm text-stone-500">Run: npm run catalog:fetch</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {sets.map((set) => (
            <li key={set.id}>
              <Link
                href={`/sets/${set.id}`}
                className="flex gap-4 rounded-xl border border-violet-200/80 bg-white p-4 shadow-sm hover:border-violet-400"
              >
                {set.logoUrl ? (
                  <div className="relative h-16 w-16 shrink-0">
                    <Image src={set.logoUrl} alt="" fill className="object-contain" unoptimized />
                  </div>
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-xs text-violet-700">
                    Set
                  </div>
                )}
                <div>
                  <p className="font-semibold text-violet-950">{set.name}</p>
                  {set.seriesName ? <p className="text-sm text-stone-600">{set.seriesName}</p> : null}
                  <p className="mt-1 text-xs text-stone-500">{set._count.cards} cards in catalog</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
