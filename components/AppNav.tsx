import Link from "next/link";

const links = [
  { href: "/", label: "Home" },
  { href: "/sets", label: "Sets" },
  { href: "/pokemon", label: "Pokémon" },
  { href: "/master-sets", label: "Master sets" },
  { href: "/my-cards", label: "My binder" },
  { href: "/want-list", label: "Chase list" },
  { href: "/export", label: "Export" },
];

export function AppNav() {
  return (
    <header className="border-b border-violet-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="text-lg font-bold tracking-tight text-violet-950">
          Set Master
        </Link>
        <nav className="flex flex-wrap gap-2 text-sm">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-1.5 font-medium text-violet-900/90 ring-1 ring-violet-200/80 hover:bg-violet-50"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
