import type { CardCatalogItem } from "@prisma/client";

export type CompletionMode = "casual" | "master" | "grandmaster" | "custom";

export const COMPLETION_MODES: {
  id: CompletionMode;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: "casual",
    label: "Casual set",
    shortLabel: "Casual",
    description: "One of each standard card — the relaxed binder goal.",
  },
  {
    id: "master",
    label: "Master set",
    shortLabel: "Master",
    description: "Standard + reverse holo slots for the full set experience.",
  },
  {
    id: "grandmaster",
    label: "Grandmaster",
    shortLabel: "Grandmaster",
    description: "Every variant, promo, and stamped printing in the catalog.",
  },
  {
    id: "custom",
    label: "Custom",
    shortLabel: "Custom",
    description: "All catalog entries — you define what counts later.",
  },
];

export function completionModeLabel(mode: CompletionMode | undefined): string {
  return COMPLETION_MODES.find((m) => m.id === mode)?.shortLabel ?? "Master";
}

function isReverseVariant(variantKey: string): boolean {
  return /reverse/i.test(variantKey);
}

export function isPromoCard(
  card: Pick<CardCatalogItem, "setId" | "setName">
): boolean {
  return /promo/i.test(card.setId) || /promo/i.test(card.setName);
}

/** Filter catalog cards to match the chosen completion personality. */
export function filterCardsForCompletionMode(
  cards: CardCatalogItem[],
  mode: CompletionMode = "master"
): CardCatalogItem[] {
  switch (mode) {
    case "casual":
      return cards.filter((c) => c.variantKey === "standard" && !isPromoCard(c));
    case "master":
      return cards.filter((c) => c.variantKey === "standard" || isReverseVariant(c.variantKey));
    case "grandmaster":
    case "custom":
    default:
      return cards;
  }
}
