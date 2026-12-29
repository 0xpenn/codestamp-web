export type ActivePage = "verify" | "attest" | "limitations";

interface HeaderProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  onPrimaryAction: () => void;
}

const NAV_ITEMS: { id: ActivePage; label: string }[] = [
  { id: "verify", label: "Verify" },
  { id: "attest", label: "Attest" },
  { id: "limitations", label: "Limitations" },
];

export function Header({ activePage, onNavigate, onPrimaryAction }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0B1120]/95">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
        {/* Zone 1: Brand mark + wordmark */}
        <button
          type="button"
          onClick={() => onNavigate("verify")}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-lg font-bold tracking-tight text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-50"
        >
          <img
            src="/assets/aistudio/codestamp-icon-512_49aaa034.png"
            alt=""
            className="h-7 w-7 rounded-md"
          />
          <span>CodeStamp</span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav aria-label="Primary" className="flex items-center gap-4 sm:gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? "border-blue-700 text-slate-950 dark:border-blue-400 dark:text-white"
                    : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-100"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="hidden shrink-0 sm:flex">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="shrink-0 whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            {activePage === "attest" ? "Verify a Contract" : "New Attestation"}
          </button>
        </div>
      </div>
    </header>
  );
}
