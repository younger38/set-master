import type { CardBinderState } from "@/components/CardTile";

export type BinderGroupMode = "pages" | "set" | "rarity" | "era";

export type BinderSection = {
  key: string;
  title: string;
  subtitle?: string;
  cards: CardBinderState[];
  owned: number;
  total: number;
  missing: number;
  chasing: number;
  percent: number;
  complete: boolean;
};

export function groupBinderCards(
  cards: CardBinderState[],
  mode: BinderGroupMode,
  pageSize = 9
): BinderSection[] {
  switch (mode) {
    case "set":
      return groupBySet(cards, pageSize);
    case "rarity":
      return groupByRarity(cards, pageSize);
    case "era":
      return groupByEra(cards, pageSize);
    default:
      return groupByPages(cards, pageSize);
  }
}

function sectionStats(cards: CardBinderState[]) {
  const owned = cards.filter((c) => c.owned).length;
  const chasing = cards.filter((c) => c.wanted && !c.owned).length;
  const total = cards.length;
  const missing = total - owned;
  const percent = total ? Math.round((owned / total) * 100) : 0;
  return { owned, total, missing, chasing, percent, complete: missing === 0 };
}

function buildSection(
  key: string,
  title: string,
  subtitle: string | undefined,
  cards: CardBinderState[]
): BinderSection {
  const stats = sectionStats(cards);
  return { key, title, subtitle, cards, ...stats };
}

function groupByPages(cards: CardBinderState[], pageSize: number): BinderSection[] {
  const sections: BinderSection[] = [];
  for (let i = 0; i < cards.length; i += pageSize) {
    const pageCards = cards.slice(i, i + pageSize);
    const pageIndex = Math.floor(i / pageSize);
    const stats = sectionStats(pageCards);
    sections.push(
      buildSection(
        `page-${pageIndex}`,
        `Binder page ${pageIndex + 1}`,
        stats.complete
          ? "Page complete!"
          : stats.missing === 1
            ? "1 card left on this page"
            : stats.missing > 0
              ? `${stats.missing} to chase on this page`
              : undefined,
        pageCards
      )
    );
  }
  return sections;
}

function groupBySet(cards: CardBinderState[], pageSize: number): BinderSection[] {
  const bySet = new Map<string, CardBinderState[]>();
  for (const card of cards) {
    const setName = card.setName ?? "Unknown set";
    const list = bySet.get(setName) ?? [];
    list.push(card);
    bySet.set(setName, list);
  }

  const sections: BinderSection[] = [];
  for (const [setName, setCards] of bySet) {
    if (setCards.length <= pageSize) {
      sections.push(
        buildSection(
          setName,
          setName,
          `${sectionStats(setCards).owned}/${setCards.length} owned`,
          setCards
        )
      );
    } else {
      for (let i = 0; i < setCards.length; i += pageSize) {
        const chunk = setCards.slice(i, i + pageSize);
        const pageNum = Math.floor(i / pageSize) + 1;
        sections.push(
          buildSection(
            `${setName}-${pageNum}`,
            setName,
            `Page ${pageNum} · ${sectionStats(chunk).owned}/${chunk.length} owned`,
            chunk
          )
        );
      }
    }
  }
  return sections;
}

export function deriveEra(releaseDate: string | null): string {
  if (!releaseDate) return "Unknown era";
  const year = new Date(releaseDate).getFullYear();
  if (year >= 2020) return "2020s";
  if (year >= 2010) return "2010s";
  if (year >= 2000) return "2000s";
  if (year >= 1990) return "1990s";
  return "Classic";
}

function groupByEra(cards: CardBinderState[], pageSize: number): BinderSection[] {
  const byEra = new Map<string, CardBinderState[]>();
  for (const card of cards) {
    const era = deriveEra(card.releaseDate ?? null);
    const list = byEra.get(era) ?? [];
    list.push(card);
    byEra.set(era, list);
  }

  const eraOrder = ["1990s", "2000s", "2010s", "2020s", "Classic", "Unknown era"];
  const sections: BinderSection[] = [];

  for (const era of eraOrder) {
    const eraCards = byEra.get(era);
    if (!eraCards) continue;
    for (let i = 0; i < eraCards.length; i += pageSize) {
      const chunk = eraCards.slice(i, i + pageSize);
      const stats = sectionStats(chunk);
      sections.push(
        buildSection(
          `${era}-${i}`,
          era,
          stats.complete
            ? "Era section complete"
            : `${stats.owned}/${stats.total} owned · ${stats.missing} missing`,
          chunk
        )
      );
    }
  }
  return sections;
}

const RARITY_ORDER = [
  "Common",
  "Uncommon",
  "Rare",
  "Double rare",
  "Illustration rare",
  "Ultra Rare",
  "Special illustration rare",
  "Hyper rare",
];

function raritySortKey(rarity: string | null): number {
  if (!rarity) return 999;
  const idx = RARITY_ORDER.indexOf(rarity);
  return idx === -1 ? 500 : idx;
}

function groupByRarity(cards: CardBinderState[], pageSize: number): BinderSection[] {
  const byRarity = new Map<string, CardBinderState[]>();
  for (const card of cards) {
    const rarity = card.rarity ?? "Unknown";
    const list = byRarity.get(rarity) ?? [];
    list.push(card);
    byRarity.set(rarity, list);
  }

  const sortedRarities = [...byRarity.keys()].sort(
    (a, b) => raritySortKey(a) - raritySortKey(b)
  );

  const sections: BinderSection[] = [];
  for (const rarity of sortedRarities) {
    const rarityCards = byRarity.get(rarity)!;
    for (let i = 0; i < rarityCards.length; i += pageSize) {
      const chunk = rarityCards.slice(i, i + pageSize);
      const stats = sectionStats(chunk);
      sections.push(
        buildSection(
          `${rarity}-${i}`,
          rarity,
          `${stats.owned}/${stats.total} owned · ${stats.missing} to chase`,
          chunk
        )
      );
    }
  }
  return sections;
}

export function defaultGroupMode(kind: string): BinderGroupMode {
  switch (kind) {
    case "pokemon":
      return "set";
    case "set":
    default:
      return "pages";
  }
}

export type BinderCardFilter = "all" | "missing" | "chasing" | "owned";

export function filterBinderCards(cards: CardBinderState[], filter: BinderCardFilter): CardBinderState[] {
  switch (filter) {
    case "missing":
      return cards.filter((c) => !c.owned);
    case "chasing":
      return cards.filter((c) => c.wanted && !c.owned);
    case "owned":
      return cards.filter((c) => c.owned);
    default:
      return cards;
  }
}
