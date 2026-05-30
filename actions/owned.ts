"use server";

import { revalidatePath } from "next/cache";
import { removeFulfilledWants } from "@/lib/master-set/bulk-want";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

export async function toggleOwned(catalogCardId: string) {
  const user = await getCurrentUser();
  const existing = await prisma.ownedCard.findUnique({
    where: { userId_catalogCardId: { userId: user.id, catalogCardId } },
  });

  if (existing) {
    await prisma.ownedCard.delete({ where: { id: existing.id } });
  } else {
    await prisma.ownedCard.create({
      data: { userId: user.id, catalogCardId, quantity: 1 },
    });
    await removeFulfilledWants(user.id, catalogCardId);
  }

  revalidatePath("/");
  revalidatePath("/sets", "layout");
  revalidatePath("/my-cards");
  revalidatePath("/master-sets", "layout");
  revalidatePath("/want-list");
}

export async function setOwnedQuantity(catalogCardId: string, quantity: number) {
  const user = await getCurrentUser();
  const qty = Math.max(0, Math.min(99, quantity));

  if (qty === 0) {
    await prisma.ownedCard.deleteMany({
      where: { userId: user.id, catalogCardId },
    });
  } else {
    await prisma.ownedCard.upsert({
      where: { userId_catalogCardId: { userId: user.id, catalogCardId } },
      create: { userId: user.id, catalogCardId, quantity: qty },
      update: { quantity: qty },
    });
    await removeFulfilledWants(user.id, catalogCardId);
  }

  revalidatePath("/");
  revalidatePath("/my-cards");
  revalidatePath("/master-sets");
}
