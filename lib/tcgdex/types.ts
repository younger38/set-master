export type TcgdexSetCardBrief = {
  id: string;
  localId: string;
  name: string;
  image?: string;
};

export type TcgdexSetResponse = {
  id: string;
  name: string;
  releaseDate?: string;
  logo?: string;
  symbol?: string;
  serie?: { id: string; name: string };
  cardCount?: { official?: number; total?: number };
  cards: TcgdexSetCardBrief[];
};

export type TcgdexCardDetail = {
  id: string;
  localId: string;
  name: string;
  image?: string;
  rarity?: string;
  illustrator?: string;
  types?: string[];
  dexId?: number[];
  set?: { id: string; name: string };
  releaseDate?: string;
};
