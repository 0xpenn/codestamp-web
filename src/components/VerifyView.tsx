import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  History,
  Link2,
  Search,
  Settings2,
  ShieldAlert,
} from "lucide-react";
import { classifyTarget, normaliseTarget } from "../codestamp-core.js";
import {
  PUPPYRAFFLE_SOURCE_URL,
  STELLAR_CONFIG,
  stellarLabContractUrl,
} from "../config";
import {
  copyToClipboard,
  isValidContractId,
  normalizeContractId,
  shortenMiddle,
} from "../lib/crypto";
import {
  fetchAttestation,
  fetchIdsByTarget,
  fetchLiveWasmHash,
  fetchTargetCount,
  fetchTotalCount,
  parseContractError,
  type AttestationRecord,
  type LiveWasmCheck,
  type ParsedError,
} from "../lib/stellar";
import { AttestationCard } from "./AttestationCard";

interface VerifyViewProps {
  registryId: string;
  onRegistryChange: (id: string) => void;
}

const UNKNOWN_SAMPLE_ID =
  "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSC4";

export function VerifyView({ registryId, onRegistryChange }: VerifyViewProps) {
  const [targetInput, setTargetInput] = useState("");
  const [activeTarget, setActiveTarget] = useState("");
  const [activeTargetKind, setActiveTargetKind] = useState<
    "contract" | "offchain" | "invalid"
  >("invalid");
  const [page, setPage] = useState(0);
  const [totalForTarget, setTotalForTarget] = useState(0);
  const [registryTotal, setRegistryTotal] = useState<number | null>(null);
  const [records, setRecords] = useState<AttestationRecord[]>([]);
  const [liveCheck, setLiveCheck] = useState<LiveWasmCheck>({
    liveWasmHash: null,
    liveUntilLedgerSeq: null,
    error: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ParsedError | null>(null);
  const [auditorFilter, setAuditorFilter] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  const [showConfig, setShowConfig] = useState(false);
  const [registryDraft, setRegistryDraft] = useState(registryId);
  const [registryError, setRegistryError] = useState<string | null>(null);

  const isLegacyRegistry = registryId === STELLAR_CONFIG.legacyRegistryId;
  const isCustomRegistry =
    registryId !== STELLAR_CONFIG.defaultRegistryId && !isLegacyRegistry;

  const syncUrl = useCallback((target: string, pageNum: number, regId: string) => {
    const url = new URL(window.location.href);
    if (target) {
      url.searchParams.set("target", target);
      if (pageNum > 0) {
        url.searchParams.set("page", String(pageNum + 1));
      } else {
        url.searchParams.delete("page");
      }
    } else {
      url.searchParams.delete("target");
      url.searchParams.delete("page");
    }
    if (regId !== STELLAR_CONFIG.defaultRegistryId) {
      url.searchParams.set("registry", regId);
    } else {
      url.searchParams.delete("registry");
    }
    window.history.replaceState({}, "", url.toString());
  }, []);

  const runVerify = useCallback(
    async (rawTarget: string, nextPage = 0, regId = registryId) => {
      const normalized = normaliseTarget(rawTarget);
      const kind = classifyTarget(normalized);
      if (kind === "invalid") {
        setError({
          code: null,
          name: "InvalidTarget",
          message:
            "Enter a Stellar contract ID (C..., 56 base32 chars) or an off-chain label like src:project@tag (lowercase, 1–128 bytes).",
          raw: normalized,
        });
        return;
      }

      if (regId === STELLAR_CONFIG.legacyRegistryId && kind === "offchain") {
        setError({
          code: null,
          name: "LegacyRegistryLimit",
          message:
            "Legacy registry v1 only supports C... Soroban contract IDs. Switch to registry v2 to inspect off-chain labels.",
          raw: normalized,
        });
        return;
      }

      setLoading(true);
      setError(null);
      setActiveTarget(normalized);
      setActiveTargetKind(kind);
      setPage(nextPage);
      setTargetInput(normalized);
      syncUrl(normalized, nextPage, regId);

      try {
        const [count, live] = await Promise.all([
          fetchTargetCount(regId, normalized),
          kind === "contract"
            ? fetchLiveWasmHash(normalized)
            : Promise.resolve<LiveWasmCheck>({
                liveWasmHash: null,
                liveUntilLedgerSeq: null,
                error: null,
              }),
        ]);

        setTotalForTarget(count);
        setLiveCheck(live);

        if (count === 0) {
          setRecords([]);
          setLoading(false);
          return;
        }

        const remaining = count - nextPage * STELLAR_CONFIG.pageSize;
        if (remaining <= 0) {
          setRecords([]);
          setLoading(false);
          return;
        }
        const limit = Math.min(STELLAR_CONFIG.pageSize, remaining);
        const offset = Math.max(0, remaining - limit);
        const ids = await fetchIdsByTarget(regId, normalized, offset, limit);
        const fetched = await Promise.all(
          [...ids].reverse().map((id) => fetchAttestation(regId, id))
        );
        setRecords(fetched);
      } catch (err) {
        setRecords([]);
        setTotalForTarget(0);
        setError(parseContractError(err));
      } finally {
        setLoading(false);
      }
    },
    [registryId, syncUrl]
  );

  // Load registry total count on mount / registry change
  useEffect(() => {
    setRegistryDraft(registryId);
    let cancelled = false;
    fetchTotalCount(registryId)
      .then((n) => {
        if (!cancelled) setRegistryTotal(n);
      })
      .catch(() => {
        if (!cancelled) setRegistryTotal(null);
      });
    return () => {
      cancelled = true;
    };
  }, [registryId]);

  // Read initial ?target= & ?page= from URL on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialTarget = params.get("target");
    const pageParam = Number(params.get("page") ?? "1");
    const zeroPage = Number.isFinite(pageParam) && pageParam > 0 ? pageParam - 1 : 0;
    if (initialTarget) {
      void runVerify(initialTarget, zeroPage, registryId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApplyRegistry = () => {
    const clean = normalizeContractId(registryDraft);
    if (!isValidContractId(clean)) {
      setRegistryError("Enter a valid 56-character C... contract ID.");
      return;
    }
    setRegistryError(null);
    onRegistryChange(clean);
    setShowConfig(false);
    if (activeTarget) {
      void runVerify(activeTarget, 0, clean);
    } else {
      syncUrl("", 0, clean);
    }
  };

  const handleResetToV2 = () => {
    onRegistryChange(STELLAR_CONFIG.defaultRegistryId);
    setRegistryDraft(STELLAR_CONFIG.defaultRegistryId);
    setRegistryError(null);
    if (activeTarget) {
      void runVerify(activeTarget, 0, STELLAR_CONFIG.defaultRegistryId);
    } else {
      syncUrl("", 0, STELLAR_CONFIG.defaultRegistryId);
    }
  };

  const handleCopyShareLink = async () => {
    const ok = await copyToClipboard(window.location.href);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1600);
    }
  };

  const trimmedFilter = auditorFilter.trim().toUpperCase();
  const visibleRecords = trimmedFilter
    ? records.filter((r) => r.auditor.toUpperCase().includes(trimmedFilter))
    : records;

  const totalPages = Math.max(
    1,
    Math.ceil(totalForTarget / STELLAR_CONFIG.pageSize)
  );

  return (
    <div className="space-y-8">
      {/* Intro & primary search anchor */}
      <section className="pt-2">
        <div className="max-w-3xl">
          <h1
            className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white"
            style={{ textWrap: "balance" }}
          >
            Verify whether audited code matches its on-chain record
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Read attestations directly from Stellar Testnet. Check live Soroban Wasm
            hashes via RPC, or verify frozen report SHA-256 digests for both on-chain
            contracts and off-chain source reviews. No wallet required.
          </p>
        </div>

        {/* Search form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runVerify(targetInput, 0);
          }}
          className="mt-6 flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              placeholder="Contract ID (C...) or off-chain label (src:project@tag)"
              aria-label="Target contract ID or off-chain label"
              spellCheck={false}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white pr-4 pl-10 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-blue-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {loading ? "Checking…" : "Verify target"}
          </button>
        </form>

        {/* Functional example triggers & registry toolbar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Load example:</span>
            <button
              type="button"
              onClick={() => void runVerify(STELLAR_CONFIG.demoVaultId, 0)}
              className="whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              demo-vault ({shortenMiddle(STELLAR_CONFIG.demoVaultId, 4, 4)})
            </button>
            <button
              type="button"
              onClick={() => {
                if (isLegacyRegistry) {
                  onRegistryChange(STELLAR_CONFIG.defaultRegistryId);
                  void runVerify(
                    STELLAR_CONFIG.puppyRaffleTarget,
                    0,
                    STELLAR_CONFIG.defaultRegistryId
                  );
                } else {
                  void runVerify(STELLAR_CONFIG.puppyRaffleTarget, 0);
                }
              }}
              className="whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              PuppyRaffle (off-chain)
            </button>
            <button
              type="button"
              onClick={() => void runVerify(UNKNOWN_SAMPLE_ID, 0)}
              className="whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Unattested target
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowConfig((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            Registry settings
          </button>
        </div>

        {/* Collapsible registry contract switcher */}
        {showConfig && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="registry-id-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  CodeStamp registry contract ID (Stellar Testnet)
                </label>
                <input
                  id="registry-id-input"
                  type="text"
                  value={registryDraft}
                  onChange={(e) => setRegistryDraft(e.target.value)}
                  spellCheck={false}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {registryError && (
                  <p className="mt-1 text-xs text-red-700 dark:text-red-400">
                    {registryError}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleApplyRegistry}
                  className="h-10 whitespace-nowrap rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  Apply
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRegistryChange(STELLAR_CONFIG.legacyRegistryId);
                    setRegistryDraft(STELLAR_CONFIG.legacyRegistryId);
                    setRegistryError(null);
                    setShowConfig(false);
                    void runVerify(
                      STELLAR_CONFIG.demoVaultId,
                      0,
                      STELLAR_CONFIG.legacyRegistryId
                    );
                  }}
                  className="h-10 whitespace-nowrap rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  View legacy v1
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRegistryDraft(STELLAR_CONFIG.defaultRegistryId);
                    setRegistryError(null);
                  }}
                  className="h-10 whitespace-nowrap rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Reset to v2
                </button>
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              Network: {STELLAR_CONFIG.networkName} · RPC:{" "}
              <span className="font-mono">{STELLAR_CONFIG.rpcUrl}</span>
              {registryTotal !== null
                ? ` · Total registry entries: ${registryTotal}`
                : ""}
            </p>
          </div>
        )}
      </section>

      {/* Legacy v1 registry notice */}
      {isLegacyRegistry && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-lg border border-slate-300 bg-slate-100 px-4 py-3 text-xs leading-relaxed text-slate-800 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <div className="flex items-start gap-2.5">
            <History className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              <strong className="font-semibold">Legacy v1 registry active:</strong>{" "}
              Viewing historical <span className="font-mono">target: Address</span>{" "}
              records (<span className="break-all font-mono">{registryId}</span>),
              preserved for the revoked ID <span className="font-mono">#0</span> typo
              incident.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetToV2}
            className="h-8 shrink-0 whitespace-nowrap rounded-md border border-slate-400 bg-white px-3 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            Back to v2 registry
          </button>
        </div>
      )}

      {/* Anti-spoofing banner when an unknown custom ?registry= contract ID is active */}
      {isCustomRegistry && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950 sm:flex-row sm:items-center sm:justify-between dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              <strong className="font-semibold">Custom registry active:</strong>{" "}
              You are querying{" "}
              <span className="break-all font-mono">{registryId}</span> instead of
              the default CodeStamp v2 registry. A malicious link could point to a fake
              registry that returns spoofed attestations.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetToV2}
            className="h-8 shrink-0 whitespace-nowrap rounded-md border border-amber-400 bg-white px-3 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-100 dark:hover:bg-amber-900/70"
          >
            Use v2 registry
          </button>
        </div>
      )}

      {/* Permanent honesty notice */}
      <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-100/70 px-4 py-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
        <ShieldAlert
          className="mt-0.5 h-4 w-4 shrink-0 text-slate-600 dark:text-slate-400"
          aria-hidden="true"
        />
        <p>
          <strong className="font-semibold text-slate-900 dark:text-slate-100">
            Anyone can attest any target.
          </strong>{" "}
          A record proves which Stellar key signed a statement, not that the audit was
          good. Because Soroban contracts cannot read another contract's Wasm hash
          on-chain, the live hash check runs against Soroban RPC in your browser.
        </p>
      </div>

      {/* Results section */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">{error.message}</p>
            {(error.name || error.code !== null) && (
              <p className="mt-1 font-mono text-xs text-red-700 dark:text-red-300">
                {error.code !== null ? `Error #${error.code}` : ""}
                {error.name ? `${error.code !== null ? " · " : ""}${error.name}` : ""}
              </p>
            )}
          </div>
        </div>
      )}

      {loading && (
        <div className="space-y-4" aria-label="Loading attestations">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      )}

      {!loading && !error && !activeTarget && (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Ready to inspect an attestation
          </p>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-600 dark:text-slate-400">
            Paste a Stellar Testnet contract ID or off-chain label above, or load one
            of the two live records on registry v2.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void runVerify(STELLAR_CONFIG.demoVaultId, 0)}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-slate-900 px-5 text-sm font-medium text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              Load demo-vault (on-chain)
            </button>
            <button
              type="button"
              onClick={() => void runVerify(STELLAR_CONFIG.puppyRaffleTarget, 0)}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Load PuppyRaffle (off-chain)
            </button>
          </div>
        </div>
      )}

      {!loading && !error && activeTarget && (
        <section className="space-y-4">
          {/* Result summary toolbar */}
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {totalForTarget === 0
                    ? "No attestations found"
                    : `${totalForTarget} attestation${totalForTarget === 1 ? "" : "s"}`}
                </h2>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                {activeTargetKind === "contract" ? (
                  <a
                    href={stellarLabContractUrl(activeTarget)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs text-blue-700 hover:underline dark:text-blue-400"
                  >
                    {shortenMiddle(activeTarget, 6, 6)}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : activeTarget === STELLAR_CONFIG.puppyRaffleTarget ? (
                  <a
                    href={PUPPYRAFFLE_SOURCE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 break-all font-mono text-xs text-blue-700 hover:underline dark:text-blue-400"
                  >
                    {activeTarget}
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="break-all font-mono text-xs text-slate-700 dark:text-slate-300">
                    {activeTarget}
                  </span>
                )}
              </div>
              <p className="mt-1 break-all font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {activeTargetKind === "offchain"
                  ? "Off-chain source subject — live on-chain Wasm check does not apply"
                  : liveCheck.liveWasmHash
                    ? `Live Wasm hash: ${liveCheck.liveWasmHash}`
                    : liveCheck.error || "Live Wasm hash unavailable"}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {totalForTarget > 0 && (
                <div className="flex flex-col items-start gap-1 sm:items-end">
                  <input
                    type="text"
                    value={auditorFilter}
                    onChange={(e) => setAuditorFilter(e.target.value)}
                    placeholder={
                      totalForTarget > STELLAR_CONFIG.pageSize
                        ? "Filter this page by auditor (G...)"
                        : "Filter by auditor (G...)"
                    }
                    aria-label="Filter by auditor address"
                    spellCheck={false}
                    className="h-9 w-56 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  {trimmedFilter && totalForTarget > STELLAR_CONFIG.pageSize && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Filtering page {page + 1} only ({records.length} of{" "}
                      {totalForTarget} records)
                    </span>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copiedLink ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    Link copied
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy link
                  </>
                )}
              </button>
            </div>
          </div>

          {totalForTarget === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No attestations are recorded for this target on registry{" "}
                <span className="font-mono text-xs">
                  {shortenMiddle(registryId, 6, 6)}
                </span>
                .
              </p>
              <button
                type="button"
                onClick={() => void runVerify(STELLAR_CONFIG.demoVaultId, 0)}
                className="mt-4 inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Inspect demo-vault instead
              </button>
            </div>
          )}

          {totalForTarget > 0 && visibleRecords.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              No records on this page match auditor filter{" "}
              <span className="font-mono text-xs">{auditorFilter}</span>.
            </div>
          )}

          <div className="space-y-4">
            {visibleRecords.map((record) => (
              <AttestationCard
                key={record.id}
                record={record}
                liveCheck={liveCheck}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalForTarget > STELLAR_CONFIG.pageSize && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                Page {page + 1} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => void runVerify(activeTarget, page - 1)}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page + 1 >= totalPages}
                  onClick={() => void runVerify(activeTarget, page + 1)}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
