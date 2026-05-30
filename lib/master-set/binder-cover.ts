import { pokemonDexArtUrl } from "@/lib/pokemon/dex-art";
import { isPokemonScope } from "@/lib/master-set/types";

export type BinderCoverTheme = {
  coverFrom: string;
  coverTo: string;
  spineFrom: string;
  spineTo: string;
  logoUrl: string | null;
  emblem: string | null;
  /** How the center cover image should be framed. */
  coverImageKind: "logo" | "pokemon";
};

type CatalogSetRef = {
  id: string;
  logoUrl: string | null;
  name: string;
};

const SET_COVER_THEMES: Record<string, Omit<BinderCoverTheme, "logoUrl" | "emblem" | "coverImageKind">> = {
  "sv03.5": {
    coverFrom: "#f2b5a0",
    coverTo: "#e07a5a",
    spineFrom: "#b84a32",
    spineTo: "#8f3828",
  },
  sv1: {
    coverFrom: "#c73659",
    coverTo: "#7b2cbf",
    spineFrom: "#8a1f45",
    spineTo: "#4a1578",
  },
  sv2: {
    coverFrom: "#e85d4c",
    coverTo: "#c1121f",
    spineFrom: "#9e2a22",
    spineTo: "#6b0f18",
  },
};

const POKEMON_COVER_THEMES: Record<number, Omit<BinderCoverTheme, "logoUrl" | "emblem" | "coverImageKind">> = {
  25: {
    coverFrom: "#fde68a",
    coverTo: "#fbbf24",
    spineFrom: "#d97706",
    spineTo: "#b45309",
  },
};

function hashHue(input: string | number): number {
  const str = String(input);
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash % 360;
}

function hsl(h: number, s: number, l: number): string {
  return `hsl(${h} ${s}% ${l}%)`;
}

function themeFromHue(hue: number): Omit<BinderCoverTheme, "logoUrl" | "emblem" | "coverImageKind"> {
  return {
    coverFrom: hsl(hue, 55, 62),
    coverTo: hsl(hue, 60, 48),
    spineFrom: hsl(hue, 55, 34),
    spineTo: hsl(hue, 60, 24),
  };
}

function themeFromKey(key: string | number): Omit<BinderCoverTheme, "logoUrl" | "emblem" | "coverImageKind"> {
  return themeFromHue(hashHue(key));
}

function setEmblem(name: string): string {
  const match = name.match(/\b151\b/);
  if (match) return "151";
  const words = name.replace(/master|casual|grandmaster/gi, "").trim().split(/\s+/);
  if (words.length === 1) return words[0]!.slice(0, 3).toUpperCase();
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function resolveBinderCover(input: {
  kind: string;
  name: string;
  catalogSetId: string | null;
  catalogSet: CatalogSetRef | null;
  scopeJson: unknown;
}): BinderCoverTheme {
  if (input.kind === "pokemon" && isPokemonScope(input.scopeJson)) {
    const dexId = input.scopeJson.dexId;
    const palette = POKEMON_COVER_THEMES[dexId] ?? themeFromKey(dexId);
    return {
      ...palette,
      logoUrl: pokemonDexArtUrl(dexId),
      emblem: `#${dexId}`,
      coverImageKind: "pokemon",
    };
  }

  const setId = input.catalogSetId ?? input.catalogSet?.id;
  const palette =
    (setId && SET_COVER_THEMES[setId]) || themeFromKey(setId ?? input.name);

  return {
    ...palette,
    logoUrl: input.catalogSet?.logoUrl ?? null,
    emblem: input.catalogSet ? setEmblem(input.catalogSet.name) : setEmblem(input.name),
    coverImageKind: "logo",
  };
}
