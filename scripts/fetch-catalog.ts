import "dotenv/config";
import { ingestSetFromTcgdex } from "@/lib/tcgdex/ingest-set";

const DEFAULT_SET = "sv03.5";

async function main() {
  const setId = process.argv[2]?.trim() || DEFAULT_SET;
  console.log(`Fetching TCGdex set: ${setId}…`);
  const result = await ingestSetFromTcgdex(setId);
  console.log(
    `Catalog loaded: ${result.setName} (${result.setId}) — ${result.cardsUpserted} cards, checksum ${result.checksum}`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
