import Image from "next/image";
import { PageShell } from "@/components/PageShell";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

export default async function MyCardsPage() {
  const user = await getCurrentUser();
  const owned = await prisma.ownedCard.findMany({
    where: { userId: user.id },
    include: { catalogCard: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <PageShell
      title="My binder"
      description="Cards you've marked owned — your collection progress, not a portfolio."
    >
      {owned.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-violet-300 bg-white/70 p-8 text-center">
          <p className="text-stone-600">No owned cards yet. Browse a set and tap Mark owned.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {owned.map((row) => (
            <li
              key={row.id}
              className="overflow-hidden rounded-xl border border-emerald-300/80 bg-white shadow-sm"
            >
              <div className="relative aspect-[2.5/3.5] bg-stone-100">
                {row.catalogCard.imageUrl ? (
                  <Image
                    src={row.catalogCard.imageUrl}
                    alt={row.catalogCard.name}
                    fill
                    className="object-contain p-1"
                    sizes="150px"
                    unoptimized
                  />
                ) : null}
              </div>
              <div className="p-2">
                <p className="font-mono text-xs text-stone-500">#{row.catalogCard.cardNumber}</p>
                <p className="line-clamp-2 text-sm font-semibold">{row.catalogCard.name}</p>
                {row.quantity > 1 ? (
                  <p className="text-xs text-emerald-700">×{row.quantity}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
