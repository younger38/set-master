# Set Master

Binder-style Pokémon master set chase tracker — focused on what you own, what's missing, and what to target next.

**Not** a portfolio tracker, spreadsheet, or marketplace.

## Stack

- Next.js App Router + TypeScript
- Prisma (SQLite local dev; schema is PostgreSQL-ready)
- TCGdex API for protected catalog snapshots

## Quick start

```powershell
cd c:\set-master
npm install
npm run setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Setup steps

| Command | Purpose |
|---------|---------|
| `npm run db:push` | Apply Prisma schema |
| `npm run db:seed` | Create demo user |
| `npm run catalog:fetch` | Load Scarlet & Violet 151 (`sv03.5`) from TCGdex |
| `npm run catalog:fetch -- sv03.5` | Fetch a specific set ID |

## Core flow

1. **Sets** — browse the SV 151 catalog (read-only reference)
2. **Mark owned** — tap cards you have in your binder
3. **Create master set** — turns every catalog card into a checklist slot
4. **Bulk want missing** — add all missing slots to your want list
5. **Export** — download portable JSON of your collection data

## Routes

- `/` — chase dashboard
- `/sets` — catalog sets
- `/sets/[id]` — binder grid for a set
- `/master-sets` — your chase targets
- `/master-sets/[id]` — master set binder with completion
- `/my-cards` — owned inventory
- `/want-list` — wanted cards
- `/export` — JSON backup

## Cloud-ready design

- All user data is scoped by `userId` (stub demo user for now)
- Catalog is protected reference — user actions never mutate it
- Export portability is first-class
- Pricing fields exist on owned cards but are not central to the UI

## Environment

```env
DATABASE_URL="file:./dev.db"
# Optional: pin stub user after seed
# STUB_USER_ID="..."
```

## Data source

Initial catalog: [TCGdex](https://tcgdex.dev/) — Scarlet & Violet 151 (`sv03.5`).

Prepared for future Pikachu / cross-set master sets via `MasterSetKind` and `scopeJson`.
