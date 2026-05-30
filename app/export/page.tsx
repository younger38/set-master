import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

export default async function ExportPage() {
  const user = await getCurrentUser();
  const [ownedCount, wantCount, masterSetCount, catalogRelease] = await Promise.all([
    prisma.ownedCard.count({ where: { userId: user.id } }),
    prisma.wantListItem.count({ where: { userId: user.id } }),
    prisma.masterSet.count({ where: { userId: user.id } }),
    prisma.catalogRelease.findFirst({ orderBy: { seededAt: "desc" } }),
  ]);

  return (
    <PageShell
      title="Export"
      description="Download a portable JSON backup of your collection data. Catalog reference stays separate."
    >
      <div className="max-w-xl rounded-2xl border border-violet-200/80 bg-white p-6 shadow-sm">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-stone-600">User</dt>
            <dd className="font-medium">{user.email}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-stone-600">Owned cards</dt>
            <dd className="font-medium">{ownedCount}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-stone-600">Want list items</dt>
            <dd className="font-medium">{wantCount}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-stone-600">Master sets</dt>
            <dd className="font-medium">{masterSetCount}</dd>
          </div>
          {catalogRelease ? (
            <div className="flex justify-between border-t border-stone-100 pt-2">
              <dt className="text-stone-600">Catalog snapshot</dt>
              <dd className="text-right font-mono text-xs">
                {catalogRelease.setId} · {catalogRelease.entryCount} cards
              </dd>
            </div>
          ) : null}
        </dl>

        <a
          href="/api/export"
          download
          className="mt-6 inline-flex rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800"
        >
          Download JSON export
        </a>

        <p className="mt-4 text-xs text-stone-500">
          Export includes owned cards, want list, and master set definitions with catalog external IDs for
          re-import later.
        </p>
      </div>

      <p className="mt-6 text-sm text-stone-600">
        <Link href="/" className="text-violet-700 hover:underline">
          ← Back home
        </Link>
      </p>
    </PageShell>
  );
}
