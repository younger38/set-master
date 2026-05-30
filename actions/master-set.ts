"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { bulkAddFilteredToWantList, type BulkWantFilter } from "@/lib/master-set/bulk-want";
import type { CompletionMode } from "@/lib/master-set/completion-modes";
import {
  bulkAddMissingToWantList,
  createMasterSetForCatalogSet,
  createMasterSetForPokemon,
} from "@/lib/master-set/service";
import { getCurrentUser } from "@/lib/user";

export async function ensureMasterSetForSet(formData: FormData) {
  const user = await getCurrentUser();
  const setId = String(formData.get("setId") ?? "");
  const completionMode = (String(formData.get("completionMode") || "master")) as CompletionMode;
  const masterSet = await createMasterSetForCatalogSet(user.id, setId, completionMode);
  revalidatePath("/master-sets");
  redirect(`/master-sets/${masterSet.id}`);
}

export async function ensureMasterSetForPokemon(dexId: number, pokemonName: string) {
  const user = await getCurrentUser();
  const masterSet = await createMasterSetForPokemon(user.id, { dexId, pokemonName });
  revalidatePath("/master-sets");
  redirect(`/master-sets/${masterSet.id}`);
}

export async function bulkWantMissing(masterSetId: string) {
  const user = await getCurrentUser();
  await bulkAddMissingToWantList(user.id, masterSetId);
  revalidatePath("/want-list");
  revalidatePath("/master-sets", "layout");
}

export async function bulkWantFiltered(
  masterSetId: string,
  filterType: BulkWantFilter["type"],
  pageIndex?: number
) {
  const user = await getCurrentUser();
  let filter: BulkWantFilter;
  switch (filterType) {
    case "rare_plus":
      filter = { type: "rare_plus" };
      break;
    case "reverse_holo":
      filter = { type: "reverse_holo" };
      break;
    case "page":
      filter = { type: "page", pageIndex: pageIndex ?? 0 };
      break;
    default:
      filter = { type: "all_missing" };
  }
  await bulkAddFilteredToWantList(user.id, masterSetId, filter);
  revalidatePath("/want-list");
  revalidatePath("/master-sets", "layout");
}
