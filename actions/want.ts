"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

export async function toggleWant(catalogCardId: string, masterSetId?: string | null) {
  const user = await getCurrentUser();
  const existing = await prisma.wantListItem.findFirst({
    where: {
      userId: user.id,
      catalogCardId,
      masterSetId: masterSetId ?? null,
    },
  });

  if (existing) {
    await prisma.wantListItem.delete({ where: { id: existing.id } });
  } else {
    await prisma.wantListItem.create({
      data: {
        userId: user.id,
        catalogCardId,
        masterSetId: masterSetId ?? null,
        source: "manual",
      },
    });
  }

  revalidatePath("/want-list");
  revalidatePath("/master-sets", "layout");
  revalidatePath("/sets", "layout");
}

export async function removeWantItem(wantId: string) {
  const user = await getCurrentUser();
  await prisma.wantListItem.deleteMany({ where: { id: wantId, userId: user.id } });
  revalidatePath("/want-list");
}
