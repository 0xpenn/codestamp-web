import { useRef, useState } from "react";
import {
  getAddress,
  getNetworkDetails,
  isConnected,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Upload,
  Wallet,
} from "lucide-react";
import { classifyTarget, isHex64, normaliseTarget } from "../codestamp-core.js";
import { STELLAR_CONFIG, stellarExpertTxUrl } from "../config";
import {
  formatBytes,
  hashReportFile,
  normalizeHexHash,
  shortenMiddle,
  type HashedFileResult,
} from "../lib/crypto";
import {
  buildAndSubmitAttestation,
  fetchLiveWasmHash,
  parseContractError,
  type ParsedError,
} from "../lib/stellar";
import { CopyButton } from "./CopyButton";

interface AttestViewProps {
  registryId: string;
  onInspectTarget: (targetId: string) => void;
}

interface CountFields {
  critical: string;
  high: string;
  medium: string;
  low: string;
  informational: string;
}

export function AttestView({ registryId, onInspectTarget }: AttestViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletNetwork, setWalletNetwork] = useState<string | null>(null);
  const [walletPassphrase, setWalletPassphrase] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  const [target, setTarget] = useState("");
  const [wasmHash, setWasmHash] = useState("");
  const [fetchingWasm, setFetchingWasm] = useState(false);
  const [reportFile, setReportFile] = useState<HashedFileResult | null>(null);
  const [reportHash, setReportHash] = useState("");
  const [counts, setCounts] = useState<CountFields>({
    critical: "0",
    high: "0",
    medium: "0",
    low: "0",
    informational: "0",
  });
  const [reportUri, setReportUri] = useState("");

  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirmedAccurate, setConfirmedAccurate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ParsedError | null>(null);
  const [submitted, setSubmitted] = useState<{
    txHash: string;
    attestationId: number | null;
    target: string;
  } | null>(null);

  const connectFreighter = async () => {
    setConnecting(true);
    setError(null);
    try {
      const conn = await isConnected();
      if (conn.error || !conn.isConnected) {
        setError({
          code: null,
          name: "WalletNotFound",
          message:
            "Freighter wallet extension was not detected. Install Freighter on this browser (or open this app in its own tab if using a preview frame).",
          raw: conn.error?.message ?? "",
        });
        return;
      }

      const access = await requestAccess();
      if (access.error) {
        setError({
          code: null,
          name: "WalletAccessDenied",
          message: access.error.message || "Freighter access request was denied.",
          raw: access.error.message || "",
        });
        return;
      }

      const addrRes = await getAddress();
      if (addrRes.error || !addrRes.address) {
        setError({
          code: null,
          name: "WalletAddressError",
          message: addrRes.error?.message || "Could not read your Freighter address.",
          raw: addrRes.error?.message || "",
        });
        return;
      }

      const netRes = await getNetworkDetails();
      setWalletAddress(addrRes.address);
      if (!netRes.error) {
        setWalletNetwork(netRes.network);
        setWalletPassphrase(netRes.networkPassphrase);
      }
    } catch (err) {
      setError(parseContractError(err));
    } finally {
      setConnecting(false);
    }
  };

  const normalizedTarget = normaliseTarget(target);
  const targetKind = classifyTarget(normalizedTarget);
  const isOffchainTarget = targetKind === "offchain";
  const isLegacyRegistry = registryId === STELLAR_CONFIG.legacyRegistryId;

  const handleFetchWasm = async () => {
    setError(null);
    if (targetKind !== "contract") {
      setError({
        code: null,
        name: "InvalidTarget",
        message:
          "Enter a valid 56-character C... contract ID to fetch its live Wasm hash. Off-chain targets must supply a build hash manually.",
        raw: normalizedTarget,
      });
      return;
    }
    setTarget(normalizedTarget);
    setFetchingWasm(true);
    const res = await fetchLiveWasmHash(normalizedTarget);
    setFetchingWasm(false);
    if (res.liveWasmHash) {
      setWasmHash(res.liveWasmHash);
    } else {
      setError({
        code: null,
        name: "WasmFetchFailed",
        message: res.error || "Could not fetch the live Wasm hash from Testnet.",
        raw: "",
      });
    }
  };

  const handleReportFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const hashed = await hashReportFile(file);
      setReportFile(hashed);
      setReportHash(hashed.hash);
    } catch {
      setError({
        code: null,
        name: "HashError",
        message: "Could not compute SHA-256 hash in this browser.",
        raw: "",
      });
    }
  };

  const parsedCounts = {
    critical: Number(counts.critical),
    high: Number(counts.high),
    medium: Number(counts.medium),
    low: Number(counts.low),
    informational: Number(counts.informational),
  };

  const validateBeforeReview = (): string | null => {
    if (!walletAddress) return "Connect your Freighter wallet first.";
    if (
      walletPassphrase &&
      walletPassphrase !== STELLAR_CONFIG.networkPassphrase
    ) {
      return `Switch Freighter to Stellar Testnet (${STELLAR_CONFIG.networkPassphrase}). Currently on ${walletNetwork || "another network"}.`;
    }
    if (targetKind === "invalid") {
      return "Target must be a 56-character Stellar contract ID (C...) or an off-chain label like src:project@tag (lowercase, 1–128 bytes).";
    }
    if (isLegacyRegistry && targetKind === "offchain") {
      return "Legacy registry v1 only accepts C... contract IDs. Switch to registry v2 to attest off-chain labels.";
    }
    const cleanWasm = normalizeHexHash(wasmHash);
    if (!isHex64(cleanWasm) || /^0+$/.test(cleanWasm)) {
      return isOffchainTarget
        ? "Build hash must be 64 non-zero hex characters (32 bytes)."
        : "Wasm hash must be 64 non-zero hex characters (32 bytes).";
    }
    const cleanReport = normalizeHexHash(reportHash);
    if (!isHex64(cleanReport) || /^0+$/.test(cleanReport)) {
      return "Report SHA-256 hash must be 64 non-zero hex characters (32 bytes).";
    }
    for (const [label, val] of Object.entries(parsedCounts)) {
      if (!Number.isInteger(val) || val < 0 || val > STELLAR_CONFIG.maxSeverityCount) {
        return `Severity count "${label}" must be an integer between 0 and ${STELLAR_CONFIG.maxSeverityCount}.`;
      }
    }
    return null;
  };

  const handleOpenReview = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(null);
    const issue = validateBeforeReview();
    if (issue) {
      setError({ code: null, name: "ValidationError", message: issue, raw: issue });
      return;
    }
    setError(null);
    setConfirmedAccurate(false);
    setReviewOpen(true);
  };

  const handleSubmit = async () => {
    if (!walletAddress || !confirmedAccurate) return;
    setSubmitting(true);
    setError(null);

    try {
      const cleanTarget = normaliseTarget(target);
      const result = await buildAndSubmitAttestation({
        registryId,
        auditor: walletAddress,
        target: cleanTarget,
        wasmHash: normalizeHexHash(wasmHash),
        reportHash: normalizeHexHash(reportHash),
        critical: parsedCounts.critical,
        high: parsedCounts.high,
        medium: parsedCounts.medium,
        low: parsedCounts.low,
        informational: parsedCounts.informational,
        reportUri: reportUri.trim() || "none",
        signTx: async (unsignedXdr: string) => {
          const signed = await signTransaction(unsignedXdr, {
            networkPassphrase: STELLAR_CONFIG.networkPassphrase,
            address: walletAddress,
          });
          if (signed.error || !signed.signedTxXdr) {
            throw new Error(
              signed.error?.message || "Transaction signing was cancelled in Freighter."
            );
          }
          return signed.signedTxXdr;
        },
      });

      setSubmitted({
        txHash: result.txHash,
        attestationId: result.attestationId,
        target: cleanTarget,
      });
      setReviewOpen(false);
    } catch (err) {
      setError(parseContractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const wrongNetwork =
    walletPassphrase !== null &&
    walletPassphrase !== STELLAR_CONFIG.networkPassphrase;

  return (
    <div className="mx-auto max-w-3xl space-y-6 pt-2">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Submit an audit attestation
        </h1>
        <p className="mt-2 text-base leading-relaxed text-slate-600 dark:text-slate-400">
          Sign an append-only record with Freighter on Stellar Testnet. CodeStamp
          never asks for a secret key or seed phrase.
        </p>
      </div>

      {/* Wallet bar */}
      <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        {walletAddress ? (
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                {shortenMiddle(walletAddress, 6, 6)}
              </span>
              <CopyButton value={walletAddress} label="Copy connected address" />
              <span aria-hidden="true" className="text-slate-400">
                ·
              </span>
              <span
                className={`text-xs font-medium ${
                  wrongNetwork
                    ? "text-red-700 dark:text-red-400"
                    : "text-emerald-700 dark:text-emerald-400"
                }`}
              >
                {wrongNetwork
                  ? `Wrong network (${walletNetwork || "unknown"}) — switch to Testnet`
                  : "Stellar Testnet"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Registry:{" "}
              <span className="font-mono">{shortenMiddle(registryId, 6, 6)}</span>
            </p>
          </div>
        ) : (
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Connect Freighter wallet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Only needed to sign an attestation. Make sure Freighter is on Testnet.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => void connectFreighter()}
          disabled={connecting}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
        >
          <Wallet className="h-4 w-4" aria-hidden="true" />
          {connecting
            ? "Connecting…"
            : walletAddress
              ? "Refresh wallet"
              : "Connect Freighter"}
        </button>
      </section>

      {/* Custom registry warning before signing */}
      {registryId !== STELLAR_CONFIG.defaultRegistryId && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong className="font-semibold">Custom registry active:</strong>{" "}
            Submitting will sign a transaction against{" "}
            <span className="break-all font-mono">{registryId}</span> instead of the
            default CodeStamp registry. Confirm you trust this contract ID before
            signing.
          </p>
        </div>
      )}

      {/* Success state */}
      {submitted && (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-2">
              <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                Attestation submitted on Stellar Testnet
                {submitted.attestationId !== null
                  ? ` (ID #${submitted.attestationId})`
                  : ""}
              </p>
              <p className="break-all font-mono text-xs text-emerald-800 dark:text-emerald-300">
                Tx: {submitted.txHash}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={stellarExpertTxUrl(submitted.txHash)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-900 underline dark:text-emerald-200"
                >
                  View on Stellar Expert
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => onInspectTarget(submitted.target)}
                  className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  Verify this target now
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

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

      {/* Permanent warning notice */}
      <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          <strong className="font-semibold">Check every field before signing.</strong>{" "}
          The duplicate key locks{" "}
          <span className="font-mono">(auditor, target, wasm_hash, report_hash)</span>{" "}
          permanently—even after revoking. If you mistype a severity count, the same
          wallet cannot re-submit corrected counts for that exact report and build.
        </p>
      </div>

      {/* Form or strict pre-sign review */}
      {!reviewOpen ? (
        <form
          onSubmit={handleOpenReview}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <label
              htmlFor="attest-target"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Target contract ID or off-chain label
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                id="attest-target"
                type="text"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="C... or src:project@tag"
                spellCheck={false}
                className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => void handleFetchWasm()}
                disabled={fetchingWasm || isOffchainTarget}
                title={
                  isOffchainTarget
                    ? "Off-chain targets have no live Soroban Wasm hash to fetch"
                    : "Fetch live Wasm hash from Stellar Testnet RPC"
                }
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${fetchingWasm ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                {fetchingWasm ? "Fetching…" : "Fetch live Wasm hash"}
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Accepts a 56-character Soroban contract ID (<span className="font-mono">C...</span>) or
              an off-chain label (<span className="font-mono">src:project@tag</span>, lowercase, 1–128 bytes).
            </p>
          </div>

          <div>
            <label
              htmlFor="attest-wasm"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              {isOffchainTarget
                ? "Build hash (64 hex chars)"
                : "Target Wasm hash (64 hex chars)"}
            </label>
            <input
              id="attest-wasm"
              type="text"
              value={wasmHash}
              onChange={(e) => setWasmHash(e.target.value)}
              placeholder={
                isOffchainTarget
                  ? "Paste the 32-byte SHA-256 build/source hash"
                  : "Paste or fetch the 32-byte Wasm hash"
              }
              spellCheck={false}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isOffchainTarget ? (
                "Off-chain build hashes are declared by the auditor and cannot be checked on-chain."
              ) : (
                <>
                  Soroban cannot verify this on-chain during{" "}
                  <span className="font-mono">attest</span>—double-check against{" "}
                  <span className="font-mono">stellar contract info hash</span>.
                </>
              )}
            </p>
          </div>

          <div>
            <label
              htmlFor="attest-report-hash"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Audit report SHA-256 hash
            </label>
            <div className="mt-1.5 space-y-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-200"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {reportFile
                  ? `${reportFile.fileName} (${formatBytes(reportFile.sizeBytes)}) — click to replace`
                  : "Select report.md to hash locally in your browser"}
              </button>
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  void handleReportFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {reportFile?.hasCrlf && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  Warning: this file contains Windows CRLF line endings, which produce a
                  different SHA-256 than LF.
                </p>
              )}
              <input
                id="attest-report-hash"
                type="text"
                value={reportHash}
                onChange={(e) => setReportHash(e.target.value)}
                placeholder="64-character SHA-256 hex"
                spellCheck={false}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Findings by severity (0 to {STELLAR_CONFIG.maxSeverityCount} each)
            </p>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {(
                [
                  ["critical", "Critical"],
                  ["high", "High"],
                  ["medium", "Medium"],
                  ["low", "Low"],
                  ["informational", "Info"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label
                    htmlFor={`sev-${key}`}
                    className="block text-xs text-slate-600 dark:text-slate-400"
                  >
                    {label}
                  </label>
                  <input
                    id={`sev-${key}`}
                    type="number"
                    min={0}
                    max={STELLAR_CONFIG.maxSeverityCount}
                    step={1}
                    value={counts[key]}
                    onChange={(e) =>
                      setCounts((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="attest-uri"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Report URI (optional, emitted in event only)
            </label>
            <input
              id="attest-uri"
              type="text"
              value={reportUri}
              onChange={(e) => setReportUri(e.target.value)}
              placeholder="https://github.com/... (leave blank to emit 'none')"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Review before signing
            </button>
          </div>
        </form>
      ) : (
        <section className="space-y-5 rounded-xl border border-slate-300 bg-white p-5 sm:p-6 dark:border-slate-700 dark:bg-slate-900">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Confirm attestation details
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Double-check every character below. Once signed, these values cannot be
              edited or overwritten, and resubmitting the same hashes is blocked even
              after revoking.
            </p>
          </div>

          <dl className="divide-y divide-slate-200 border-y border-slate-200 text-xs dark:divide-slate-800 dark:border-slate-800">
            <div className="py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">Auditor</dt>
              <dd className="mt-0.5 break-all font-mono text-slate-900 dark:text-slate-100">
                {walletAddress}
              </dd>
            </div>
            <div className="py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">
                {isOffchainTarget ? "Off-chain target label" : "Target contract"}
              </dt>
              <dd className="mt-0.5 break-all font-mono text-slate-900 dark:text-slate-100">
                {normalizedTarget}
              </dd>
            </div>
            <div className="py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">
                {isOffchainTarget ? "Build hash" : "Wasm hash"}
              </dt>
              <dd className="mt-0.5 break-all font-mono text-slate-900 dark:text-slate-100">
                {normalizeHexHash(wasmHash)}
              </dd>
            </div>
            <div className="py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">Report SHA-256</dt>
              <dd className="mt-0.5 break-all font-mono text-slate-900 dark:text-slate-100">
                {normalizeHexHash(reportHash)}
              </dd>
            </div>
            <div className="py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">Severity counts</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                Critical {parsedCounts.critical} · High {parsedCounts.high} · Medium{" "}
                {parsedCounts.medium} · Low {parsedCounts.low} · Info{" "}
                {parsedCounts.informational}
              </dd>
            </div>
            <div className="py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">
                Report URI (event only)
              </dt>
              <dd className="mt-0.5 break-all font-mono text-slate-900 dark:text-slate-100">
                {reportUri.trim() || "none"}
              </dd>
            </div>
          </dl>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={confirmedAccurate}
              onChange={(e) => setConfirmedAccurate(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <span>
              I verified the target, {isOffchainTarget ? "build hash" : "Wasm hash"}, report
              hash, and severity counts. I understand typos in severity counts cannot be
              overwritten later by this wallet.
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setReviewOpen(false)}
              className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Back to edit
            </button>
            <button
              type="button"
              disabled={!confirmedAccurate || submitting}
              onClick={() => void handleSubmit()}
              className="h-10 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {submitting ? "Waiting for Freighter…" : "Sign & submit with Freighter"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
