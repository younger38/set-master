import Image from "next/image";
import { removeWantItem } from "@/actions/want";
import { PageShell } from "@/components/PageShell";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

export default async function WantListPage() {
  const user = await getCurrentUser();
  const items = await prisma.wantListItem.findMany({
    where: { userId: user.id },
    include: { catalogCard: true, masterSet: true },
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
  });

  return (
    <PageShell
      title="Chase list"
      description="Cards you're actively chasing — added manually or bulk-filled from binder gaps."
    >
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-violet-300 bg-white/70 p-8 text-center">
          <p className="text-stone-600">Nothing on your chase list yet.</p>
          <p className="mt-2 text-sm text-stone-500">
            Open a master set and use bulk add to fill targets from missing slots.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex gap-4 rounded-xl border border-rose-200/80 bg-white p-3 shadow-sm"
            >
              <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                {item.catalogCard.imageUrl ? (
                  <Image
                    src={item.catalogCard.imageUrl}
                    alt={item.catalogCard.name}
                    fill
                    className="object-contain"
                    unoptimized
                  />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs text-stone-500">#{item.catalogCard.cardNumber}</p>
                <p className="font-semibold text-violet-950">{item.catalogCard.name}</p>
                <p className="text-xs text-stone-600">
                  {item.masterSet?.name ?? "General want"} · {item.source.replace("_", " ")}
                </p>
              </div>
              <form action={removeWantItem.bind(null, item.id)}>
                <button
                  type="submit"
                  className="rounded-md px-2 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100"
                >
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
