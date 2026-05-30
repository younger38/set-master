import Image from "next/image";
import { toggleOwned } from "@/actions/owned";
import { toggleWant } from "@/actions/want";

export type CardBinderState = {
  catalogCardId: string;
  name: string;
  cardNumber: string;
  imageUrl: string | null;
  rarity: string | null;
  setName?: string;
  setId?: string;
  variantKey?: string;
  releaseDate?: string | null;
  owned: boolean;
  wanted: boolean;
  quantity: number;
  isDuplicate: boolean;
};

type CardTileProps = {
  card: CardBinderState;
  masterSetId?: string | null;
  showSetName?: boolean;
  highlighted?: boolean;
};

function rarityAccent(rarity: string | null, owned: boolean, chasing: boolean): string {
  if (owned || chasing || !rarity) return "";
  if (/hyper|special illustration|ultra/i.test(rarity)) return "ring-1 ring-amber-300/80";
  if (/illustration|double rare/i.test(rarity)) return "ring-1 ring-violet-300/70";
  if (/rare/i.test(rarity)) return "ring-1 ring-sky-200/80";
  return "";
}

export function CardTile({
  card,
  masterSetId,
  showSetName = false,
  highlighted = false,
}: CardTileProps) {
  const chaseTarget = card.wanted && !card.owned;
  const missing = !card.owned && !card.wanted;
  const duplicate = card.isDuplicate;

  return (
    <article
      id={`binder-card-${card.catalogCardId}`}
      className={`group relative flex flex-col overflow-hidden rounded-xl border-2 transition-all duration-200 scroll-mt-28 ${
        highlighted
          ? "border-amber-400 bg-amber-50/30 shadow-lg shadow-amber-200/60 ring-2 ring-amber-400/70"
          : card.owned
          ? duplicate
            ? "border-emerald-400 bg-white shadow-lg shadow-emerald-200/60 ring-2 ring-amber-200/40"
            : "border-emerald-400 bg-white shadow-lg shadow-emerald-200/60 ring-2 ring-emerald-300/40"
          : chaseTarget
            ? "border-rose-400 bg-rose-50/50 shadow-md shadow-rose-200/70 ring-2 ring-rose-300/50"
            : "border-dashed border-stone-300/90 bg-stone-50/90"
      } ${rarityAccent(card.rarity, card.owned, chaseTarget)}`}
    >
      <div
        className={`relative aspect-[2.5/3.5] w-full ${
          card.owned
            ? "bg-gradient-to-b from-emerald-50/80 to-white"
            : chaseTarget
              ? "bg-gradient-to-b from-rose-50/70 to-stone-100/90"
              : "bg-gradient-to-b from-stone-100 to-stone-200/90"
        }`}
      >
        {duplicate ? (
          <div className="pointer-events-none absolute -right-1 top-3 z-10 h-[88%] w-[92%] rounded-lg border border-emerald-200/60 bg-white/40 shadow-sm" />
        ) : null}
        {card.imageUrl ? (
          <Image
            src={card.imageUrl}
            alt={card.name}
            fill
            className={`relative z-[1] object-contain p-1 transition-all duration-200 ${
              card.owned
                ? "drop-shadow-sm"
                : chaseTarget
                  ? "opacity-[0.65] saturate-[0.92] brightness-[0.98]"
                  : "opacity-30 grayscale contrast-75"
            }`}
            sizes="(max-width: 768px) 33vw, 150px"
            unoptimized
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-stone-400">No image</div>
        )}
        {chaseTarget ? (
          <>
            <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-rose-400/[0.08] via-transparent to-amber-200/[0.05]" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-8 bg-gradient-to-t from-rose-500/15 to-transparent" />
          </>
        ) : null}
        {missing ? (
          <div className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center bg-stone-900/[0.07]">
            <span className="rounded-md border border-stone-300/80 bg-white/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-stone-500">
              Missing
            </span>
          </div>
        ) : null}
        {chaseTarget ? (
          <span className="absolute right-1 top-1 z-[3] rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm ring-1 ring-rose-400/50">
            Chasing
          </span>
        ) : null}
        {card.owned ? (
          <span className="absolute left-1 top-1 z-[3] rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
            Owned{card.quantity > 1 ? ` ×${card.quantity}` : ""}
          </span>
        ) : null}
        {duplicate ? (
          <span className="absolute bottom-1 right-1 z-[3] rounded-md bg-amber-500/90 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
            Trade bait
          </span>
        ) : null}
      </div>
      <div className="space-y-1.5 p-2">
        {showSetName && card.setName ? (
          <p className="truncate text-[10px] font-medium uppercase tracking-wide text-violet-700/80">
            {card.setName}
          </p>
        ) : null}
        <p className="font-mono text-xs text-stone-500">#{card.cardNumber}</p>
        <p className="line-clamp-2 text-sm font-semibold leading-tight text-stone-900">{card.name}</p>
        {card.rarity ? (
          <p
            className={`text-xs ${
              /hyper|special illustration|ultra/i.test(card.rarity)
                ? "font-medium text-amber-700"
                : /illustration|double rare|rare/i.test(card.rarity)
                  ? "text-violet-700"
                  : "text-stone-500"
            }`}
          >
            {card.rarity}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-1 pt-1">
          <form action={toggleOwned.bind(null, card.catalogCardId)}>
            <button
              type="submit"
              className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                card.owned
                  ? "bg-emerald-100 text-emerald-900"
                  : "bg-stone-200 text-stone-800 hover:bg-emerald-100"
              }`}
            >
              {card.owned ? "Owned" : "Mark owned"}
            </button>
          </form>
          <form action={toggleWant.bind(null, card.catalogCardId, masterSetId ?? null)}>
            <button
              type="submit"
              className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                card.wanted
                  ? "bg-rose-100 text-rose-900"
                  : "bg-stone-200 text-stone-800 hover:bg-rose-100"
              }`}
            >
              {card.wanted ? "Chasing" : "Add to chase"}
            </button>
          </form>
        </div>
      </div>
    </article>
  );
}
