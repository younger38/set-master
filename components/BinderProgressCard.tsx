import Link from "next/link";
import Image from "next/image";
import type { BinderProgressRow } from "@/lib/master-set/home-dashboard";

type BinderProgressCardProps = {
  binder: BinderProgressRow;
};

export function BinderProgressCard({ binder }: BinderProgressCardProps) {
  const { cover } = binder;

  return (
    <Link
      href={`/master-sets/${binder.id}`}
      title={binder.name}
      className="group block w-[112px] shrink-0 sm:w-[124px]"
    >
      <div className="relative overflow-hidden rounded-lg shadow-sm ring-1 ring-black/10 transition-shadow group-hover:shadow-md group-hover:ring-black/15">
        <div className="relative flex aspect-[2.5/3.5]">
          <div
            className="w-2.5 shrink-0"
            style={{
              background: `linear-gradient(to bottom, ${cover.spineFrom}, ${cover.spineTo})`,
            }}
            aria-hidden
          />
          <div
            className="relative flex min-w-0 flex-1 flex-col items-center justify-center p-2"
            style={{
              background: `linear-gradient(145deg, ${cover.coverFrom}, ${cover.coverTo})`,
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-black/10" />
            {cover.logoUrl ? (
              <div
                className={`relative z-10 drop-shadow-md ${
                  cover.coverImageKind === "pokemon"
                    ? "h-[58%] w-[82%]"
                    : "h-[52%] w-[78%]"
                }`}
              >
                <Image
                  src={cover.logoUrl}
                  alt=""
                  fill
                  className={
                    cover.coverImageKind === "pokemon"
                      ? "object-contain object-bottom"
                      : "object-contain"
                  }
                  unoptimized
                />
              </div>
            ) : cover.emblem ? (
              <span className="relative z-10 text-lg font-bold tracking-tight text-white/90 drop-shadow-sm">
                {cover.emblem}
              </span>
            ) : null}
            <div
              className="absolute inset-x-0 bottom-0 z-10 h-1 bg-black/15"
              aria-hidden
            >
              <div
                className="h-full bg-white/50 transition-all"
                style={{ width: `${binder.percent}%` }}
              />
            </div>
          </div>
        </div>
        {binder.onePageAway ? (
          <span
            className="absolute right-1 top-1 z-20 rounded bg-amber-100/95 px-1 py-px text-[7px] font-semibold uppercase tracking-wide text-amber-900 ring-1 ring-amber-200/80"
            title="A binder page is one card away"
          >
            Close
          </span>
        ) : null}
      </div>
      <div className="mt-1.5 px-0.5">
        <p className="line-clamp-2 min-h-[2rem] text-center text-[10px] font-semibold leading-snug text-violet-950">
          {binder.name}
        </p>
        <p className="mt-0.5 text-center text-[9px] leading-snug text-stone-500">
          {binder.missing} missing · {binder.percent}%
        </p>
      </div>
    </Link>
  );
}
