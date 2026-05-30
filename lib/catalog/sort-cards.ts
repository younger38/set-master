type CardNumberLike = { cardNumber: string };

export function compareCardNumbers(a: CardNumberLike, b: CardNumberLike): number {
  return a.cardNumber.localeCompare(b.cardNumber, undefined, { numeric: true });
}

export function sortByCardNumber<T extends CardNumberLike>(cards: T[]): T[] {
  return [...cards].sort(compareCardNumbers);
}
