import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "demo@setmaster.local" },
    create: {
      email: "demo@setmaster.local",
      name: "Demo Collector",
    },
    update: {},
  });

  console.log(`Demo user ready: ${user.email} (${user.id})`);
  console.log("Next: npm run catalog:fetch");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
