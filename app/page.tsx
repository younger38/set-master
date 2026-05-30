import Link from "next/link";
import Image from "next/image";
import { BinderProgressCard } from "@/components/BinderProgressCard";
import { PageShell } from "@/components/PageShell";
import { buildHomeDashboard } from "@/lib/master-set/home-dashboard";
import { getCurrentUser } from "@/lib/user";

export default async function HomePage() {
  const user = await getCurrentUser();
  const dashboard = await buildHomeDashboard(user.id);

  return (
    <PageShell
      title="What should you chase next?"
      description="Your active binders — card art first, a few exciting gaps."
    >
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-rose-700">
            Active chases
          </h2>
          <Link href="/want-list" className="text-xs font-medium text-violet-700 hover:underline">
            Chase list
          </Link>
        </div>
        {dashboard.activeChases.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-violet-300 bg-white/70 p-8 text-center">
            <p className="text-stone-600">Nothing on your chase list yet.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Link
                href="/sets"
                className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800"
              >
                Browse SV 151
              </Link>
              <Link
                href="/pokemon"
                className="rounded-lg border border-violet-300 px-4 py-2 text-sm font-medium text-violet-900 hover:bg-violet-50"
              >
                Pikachu master set
              </Link>
            </div>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {dashboard.activeChases.map((chase) => (
              <li key={chase.id}>
                <Link
                  href={chase.href}
                  className="group block overflow-hidden rounded-xl border border-rose-200/80 bg-white shadow-sm transition-shadow hover:border-rose-400 hover:shadow-md"
                >
                  <div className="relative aspect-[2.5/3.5] bg-gradient-to-b from-stone-100 to-stone-200/90">
                    {chase.imageUrl ? (
                      <Image
                        src={chase.imageUrl}
                        alt={chase.name}
                        fill
                        className="object-contain p-1 opacity-[0.72] saturate-[0.9] transition-opacity group-hover:opacity-90"
                        unoptimized
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-stone-400">
                        No image
                      </div>
                    )}
                    <span className="absolute right-1 top-1 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white shadow-sm">
                      Chase
                    </span>
                    {chase.milestoneHint ? (
                      <span className="absolute inset-x-1 bottom-1 rounded-md bg-white/90 px-1.5 py-1 text-center text-[9px] font-medium leading-tight text-amber-900 shadow-sm backdrop-blur-sm">
                        {chase.milestoneHint}
                      </span>
                    ) : null}
                  </div>
                  <div className="p-2">
                    <p className="line-clamp-2 text-xs font-semibold leading-tight text-violet-950">
                      {chase.name}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-stone-500">
                      {chase.masterSetName ?? chase.setName}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {dashboard.easyWins.length > 0 ? (
        <section className="mt-10">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-amber-700">
                Easy wins
              </h2>
              <p className="mt-0.5 text-xs text-stone-500">
                A few satisfying gaps in your binders
              </p>
            </div>
            {dashboard.easyWinsHiddenCount > 0 ? (
              <Link
                href="/master-sets"
                className="shrink-0 text-xs text-amber-800/80 hover:text-amber-900 hover:underline"
              >
                {dashboard.easyWinsHiddenCount} more close call
                {dashboard.easyWinsHiddenCount === 1 ? "" : "s"}
              </Link>
            ) : null}
          </div>
          <ul className="flex gap-3 overflow-x-auto pb-1">
            {dashboard.easyWins.map((win) => (
              <li key={win.id} className="w-[128px] shrink-0 sm:w-[144px]">
                <Link
                  href={win.href}
                  title={win.binderName}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-amber-200/70 bg-white shadow-sm hover:border-amber-400"
                >
                  <div className="relative aspect-[2.5/3.5] shrink-0 bg-stone-100">
                    {win.imageUrl ? (
                      <Image
                        src={win.imageUrl}
                        alt={win.cardName}
                        fill
                        className="object-contain p-1 opacity-50 grayscale-[30%] transition-all group-hover:opacity-70 group-hover:grayscale-0"
                        unoptimized
                      />
                    ) : null}
                    <span className="absolute inset-x-1 bottom-1 rounded bg-amber-50/95 px-1 py-0.5 text-center text-[8px] font-medium leading-snug text-amber-900">
                      {win.hint}
                    </span>
                  </div>
                  <p className="line-clamp-2 min-h-[2.25rem] px-2 py-1.5 text-center text-[10px] font-medium leading-snug text-violet-950">
                    {win.binderName}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {dashboard.masterSetProgress.length > 0 ? (
        <section className="mt-10">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-medium text-violet-950">Binder progress</h2>
            <Link href="/master-sets" className="text-xs text-violet-700 hover:underline">
              All binders
            </Link>
          </div>
          <ul className="flex gap-3 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
            {dashboard.masterSetProgress.map((binder) => (
              <li key={binder.id}>
                <BinderProgressCard binder={binder} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-10 rounded-2xl border border-violet-200/70 bg-white/80 p-6">
        <h2 className="text-sm font-semibold text-violet-950">Start a new chase</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link
            href="/sets"
            className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800"
          >
            Set binder
          </Link>
          <Link
            href="/pokemon"
            className="rounded-lg border border-violet-300 px-4 py-2 text-sm font-medium text-violet-900 hover:bg-violet-50"
          >
            Pokémon master set
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
