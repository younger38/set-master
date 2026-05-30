import { prisma } from "@/lib/prisma";

/** Stub auth: single demo user until cloud accounts ship. All user data is scoped by userId. */
export async function getCurrentUser() {
  const stubId = process.env.STUB_USER_ID?.trim();
  if (stubId) {
    const user = await prisma.user.findUnique({ where: { id: stubId } });
    if (user) return user;
  }

  const user = await prisma.user.findFirst({ orderBy: { createdAt: "asc" } });
  if (!user) {
    throw new Error("No user found. Run: npm run db:seed");
  }
  return user;
}
