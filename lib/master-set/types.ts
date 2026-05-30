/** Scope stored in MasterSet.scopeJson — discriminated by MasterSetKind. */

import type { CompletionMode } from "@/lib/master-set/completion-modes";

export type SetScopeJson = {
  setId: string;
  setName: string;
  completionMode?: CompletionMode;
};

export type PokemonScopeJson = {
  dexId: number;
  pokemonName: string;
  language: string;
  completionMode?: CompletionMode;
};

export type MasterSetScope = SetScopeJson | PokemonScopeJson;

export function isPokemonScope(scope: unknown): scope is PokemonScopeJson {
  return (
    typeof scope === "object" &&
    scope !== null &&
    "dexId" in scope &&
    typeof (scope as PokemonScopeJson).dexId === "number"
  );
}

export function isSetScope(scope: unknown): scope is SetScopeJson {
  return (
    typeof scope === "object" &&
    scope !== null &&
    "setId" in scope &&
    typeof (scope as SetScopeJson).setId === "string"
  );
}
