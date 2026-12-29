import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { STELLAR_CONFIG } from "./config";
import { isValidContractId, normalizeContractId } from "./lib/crypto";
import { Header, type ActivePage } from "./components/Header";
import { VerifyView } from "./components/VerifyView";
import { AttestView } from "./components/AttestView";
import { LimitationsView } from "./components/LimitationsView";

function getInitialRegistryId(): string {
  const param = new URLSearchParams(window.location.search).get("registry");
  if (param && isValidContractId(param)) {
    return normalizeContractId(param);
  }
  return STELLAR_CONFIG.defaultRegistryId;
}

function getInitialDark(): boolean {
  const saved = localStorage.getItem("codestamp-theme");
  if (saved === "dark") return true;
  if (saved === "light") return false;
  return false;
}

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>("verify");
  const [registryId, setRegistryId] = useState<string>(getInitialRegistryId);
  const [dark, setDark] = useState<boolean>(getInitialDark);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("codestamp-theme", dark ? "dark" : "light");
  }, [dark]);

  const handleInspectTarget = (targetId: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set("target", normalizeContractId(targetId));
    url.searchParams.delete("page");
    window.history.replaceState({}, "", url.toString());
    setActivePage("verify");
    // Reload VerifyView with the URL param by forcing a fresh remount via key
    setVerifyKey((k) => k + 1);
  };

  const [verifyKey, setVerifyKey] = useState(0);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-[#0B1120] dark:text-slate-100">
      <Header
        activePage={activePage}
        onNavigate={setActivePage}
        onPrimaryAction={() =>
          setActivePage(activePage === "attest" ? "verify" : "attest")
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {activePage === "verify" && (
          <VerifyView
            key={verifyKey}
            registryId={registryId}
            onRegistryChange={setRegistryId}
          />
        )}
        {activePage === "attest" && (
          <AttestView
            registryId={registryId}
            onInspectTarget={handleInspectTarget}
          />
        )}
        {activePage === "limitations" && <LimitationsView />}
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1120]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:text-slate-400">
          <p>
            CodeStamp · {STELLAR_CONFIG.networkName} · Read-only verification requires no
            wallet
          </p>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="inline-flex w-fit items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {dark ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                Light mode
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                Dark mode
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
