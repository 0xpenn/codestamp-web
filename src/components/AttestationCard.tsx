import { useRef, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  FileCode2,
  FileWarning,
  HelpCircle,
  Upload,
} from "lucide-react";
import {
  STATUS_TEXT,
  checkReportFile,
  classifyTarget,
  findReportByHash,
  statusFor,
} from "../codestamp-core.js";
import {
  DEMO_VAULT_SOURCE_URL,
  PUPPYRAFFLE_SOURCE_URL,
  STELLAR_CONFIG,
  stellarExpertAccountUrl,
  stellarLabContractUrl,
} from "../config";
import { formatBytes, formatTimestamp, shortenMiddle } from "../lib/crypto";
import type { AttestationRecord, LiveWasmCheck } from "../lib/stellar";
import { CopyButton } from "./CopyButton";

interface AttestationCardProps {
  record: AttestationRecord;
  liveCheck: LiveWasmCheck;
}

interface CheckedFileState {
  match: boolean;
  actual: string;
  fileName: string;
  sizeBytes: number;
  hasCrlf: boolean;
}

function sourceUrlForTarget(target: string): string | null {
  if (target === STELLAR_CONFIG.puppyRaffleTarget) return PUPPYRAFFLE_SOURCE_URL;
  if (target === STELLAR_CONFIG.demoVaultId) return DEMO_VAULT_SOURCE_URL;
  return null;
}

export function AttestationCard({ record, liveCheck }: AttestationCardProps) {
  const targetKind = classifyTarget(record.target);
  const status = statusFor(
    { revoked: record.revoked, wasm_hash_hex: record.wasmHash },
    targetKind,
    liveCheck.liveWasmHash
  );
  const knownReport = findReportByHash(record.reportHash);
  const sourceUrl = sourceUrlForTarget(record.target);

  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [fileResult, setFileResult] = useState<CheckedFileState | null>(null);
  const [hashError, setHashError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setHashError(null);
    try {
      const check = await checkReportFile(file, record.reportHash);
      const view = new Uint8Array(await file.arrayBuffer());
      let hasCrlf = false;
      for (let i = 0; i < view.length - 1; i++) {
        if (view[i] === 0x0d && view[i + 1] === 0x0a) {
          hasCrlf = true;
          break;
        }
      }
      setFileResult({
        match: check.match,
        actual: check.actual,
        fileName: file.name,
        sizeBytes: file.size,
        hasCrlf,
      });
    } catch {
      setHashError("Could not compute SHA-256 hash in this browser.");
    }
  };

  const severities = [
    { label: "Critical", value: record.critical },
    { label: "High", value: record.high },
    { label: "Medium", value: record.medium },
    { label: "Low", value: record.low },
    { label: "Info", value: record.informational },
  ];

  const isOffchain = targetKind === "offchain";

  return (
    <article className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Top row: Attestation metadata + provenance + explicit icon/text status */}
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-slate-600 dark:text-slate-400">
          <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            Attestation #{record.id}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatTimestamp(record.timestamp)}</span>
          {knownReport && (
            <span
              className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${
                knownReport.kind === "real-review"
                  ? "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                  : "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {knownReport.kind === "real-review" ? "REAL REVIEW" : "ILLUSTRATION"}
            </span>
          )}
        </div>

        <div className="shrink-0">
          {status === "CURRENT" && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold tracking-wide text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              CURRENT
            </span>
          )}
          {status === "CODE_CHANGED" && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-red-50 px-2.5 py-1 text-xs font-semibold tracking-wide text-red-800 dark:bg-red-950/60 dark:text-red-300">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              CODE CHANGED
            </span>
          )}
          {status === "REVOKED" && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold tracking-wide text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
              REVOKED
            </span>
          )}
          {status === "OFFCHAIN" && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold tracking-wide text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
              <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
              OFF-CHAIN SUBJECT
            </span>
          )}
          {status === "UNKNOWN" && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold tracking-wide text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              CHECK UNAVAILABLE
            </span>
          )}
          {status === "INVALID" && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-red-50 px-2.5 py-1 text-xs font-semibold tracking-wide text-red-800 dark:bg-red-950/60 dark:text-red-300">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              INVALID TARGET
            </span>
          )}
        </div>
      </div>

      {/* Main details */}
      <div className="grid gap-6 px-5 py-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {knownReport && (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {knownReport.label}
              {sourceUrl && (
                <>
                  {" · "}
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline dark:text-blue-400"
                  >
                    Tagged source
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </>
              )}
            </p>
          )}

          {/* Auditor & target */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Auditor address
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <a
                  href={stellarExpertAccountUrl(record.auditor)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-sm text-blue-700 hover:underline dark:text-blue-400"
                >
                  {shortenMiddle(record.auditor, 6, 6)}
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
                <CopyButton value={record.auditor} label="Copy auditor address" />
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {isOffchain ? "Off-chain target label" : "Target contract"}
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                {targetKind === "contract" ? (
                  <a
                    href={stellarLabContractUrl(record.target)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-sm text-blue-700 hover:underline dark:text-blue-400"
                  >
                    {shortenMiddle(record.target, 6, 6)}
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="break-all font-mono text-xs text-slate-900 dark:text-slate-100">
                    {record.target}
                  </span>
                )}
                <CopyButton value={record.target} label="Copy target" />
              </div>
            </div>
          </div>

          {/* Severity counts row */}
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Reported findings by severity
            </p>
            <dl className="mt-2 grid grid-cols-5 divide-x divide-slate-200 border-y border-slate-200 py-2.5 dark:divide-slate-800 dark:border-slate-800">
              {severities.map((sev) => (
                <div key={sev.label} className="px-2 text-center first:pl-0 last:pr-0">
                  <dt className="text-[11px] font-medium text-slate-500 sm:text-xs dark:text-slate-400">
                    {sev.label}
                  </dt>
                  <dd
                    className={`mt-0.5 font-mono text-base font-semibold tabular-nums ${
                      sev.label === "Critical" && sev.value > 0
                        ? "text-red-700 dark:text-red-400"
                        : sev.label === "High" && sev.value > 0
                          ? "text-amber-700 dark:text-amber-400"
                          : "text-slate-900 dark:text-slate-100"
                    }`}
                  >
                    {sev.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Hashes */}
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isOffchain
                    ? "Build hash (declared at attest time)"
                    : "Attested Wasm hash (declared at attest time)"}
                </span>
                <CopyButton
                  value={record.wasmHash}
                  label={isOffchain ? "Copy build hash" : "Copy attested Wasm hash"}
                />
              </div>
              <p className="mt-0.5 break-all font-mono text-xs text-slate-800 dark:text-slate-200">
                {record.wasmHash}
              </p>
            </div>

            {status === "CODE_CHANGED" && liveCheck.liveWasmHash && (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-red-700 dark:text-red-400">
                    Live Wasm hash on Stellar Testnet (mismatch)
                  </span>
                  <CopyButton
                    value={liveCheck.liveWasmHash}
                    label="Copy live Wasm hash"
                  />
                </div>
                <p className="mt-0.5 break-all font-mono text-xs text-red-700 dark:text-red-300">
                  {liveCheck.liveWasmHash}
                </p>
              </div>
            )}

            {status === "CURRENT" && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                {STATUS_TEXT.CURRENT}.
                {liveCheck.liveUntilLedgerSeq
                  ? ` Instance live until ledger ${liveCheck.liveUntilLedgerSeq.toLocaleString()}.`
                  : ""}
              </p>
            )}

            {status === "OFFCHAIN" && (
              <p className="text-xs text-indigo-800 dark:text-indigo-300">
                {STATUS_TEXT.OFFCHAIN}
              </p>
            )}

            {status === "REVOKED" && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {STATUS_TEXT.REVOKED}.
              </p>
            )}

            {status === "UNKNOWN" && (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                {liveCheck.error || STATUS_TEXT.UNKNOWN}
              </p>
            )}

            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Stored report SHA-256 hash
                </span>
                <CopyButton value={record.reportHash} label="Copy report hash" />
              </div>
              <p className="mt-0.5 break-all font-mono text-xs text-slate-800 dark:text-slate-200">
                {record.reportHash}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Note: the report URI is emitted in the on-chain event only and is not stored
            inside the contract record. Verify the exact file in the check panel.
          </p>
        </div>

        {/* Report SHA-256 checker */}
        <div className="flex flex-col justify-between lg:col-span-5 lg:border-l lg:border-slate-100 lg:pl-6 dark:lg:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Check report file
              </h3>
              {knownReport && (
                <a
                  href={knownReport.path}
                  download
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  Download report
                </a>
              )}
            </div>

            {knownReport ? (
              <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  Try it in 3 steps:
                </p>
                <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-[11px] leading-relaxed">
                  <li>Click Download report above to save the frozen file.</li>
                  <li>Drop it below — browser SHA-256 should match the record.</li>
                  <li>Edit one character and drop it again to see a mismatch.</li>
                </ol>
              </div>
            ) : (
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Drop <span className="font-mono">report.md</span> to compute its SHA-256
                hash locally in your browser. Nothing is uploaded.
              </p>
            )}

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`mt-3 flex min-h-[112px] w-full flex-col items-center justify-center rounded-lg border border-dashed px-4 py-5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                dragging
                  ? "border-blue-600 bg-blue-50/70 dark:border-blue-400 dark:bg-blue-950/30"
                  : "border-slate-300 bg-slate-50/70 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-slate-500"
              }`}
            >
              <Upload
                className="h-5 w-5 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
              <span className="mt-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                Drop a file here, or click to select
              </span>
              <span className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Uses Web Crypto SHA-256 locally
              </span>
            </button>

            <input
              ref={inputRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />

            {hashError && (
              <p className="mt-3 text-xs text-red-700 dark:text-red-400">
                {hashError}
              </p>
            )}

            {fileResult && (
              <div className="mt-3 space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    {fileResult.match ? (
                      <>
                        <FileCheck2
                          className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                        <span className="text-emerald-800 dark:text-emerald-300">
                          MATCH — identical to stored hash
                        </span>
                      </>
                    ) : (
                      <>
                        <FileWarning
                          className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
                          aria-hidden="true"
                        />
                        <span className="text-red-800 dark:text-red-300">
                          MISMATCH — file differs from stored hash
                        </span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setFileResult(null)}
                    className="text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    Clear
                  </button>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {fileResult.fileName} · {formatBytes(fileResult.sizeBytes)}
                </p>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Computed file SHA-256
                    </span>
                    <CopyButton
                      value={fileResult.actual}
                      label="Copy computed report hash"
                    />
                  </div>
                  <p
                    className={`break-all font-mono text-[11px] ${
                      fileResult.match
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-red-700 dark:text-red-300"
                    }`}
                  >
                    {fileResult.actual}
                  </p>
                </div>

                {!fileResult.match && fileResult.hasCrlf && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">
                    This file contains Windows (CRLF) line endings. If the report was
                    hashed with LF endings on Linux/WSL, convert to LF and retry.
                  </p>
                )}
              </div>
            )}
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            CRLF vs LF line endings change the SHA-256 hash. Compare against the
            frozen tagged commit (<span className="font-mono">sha256sum report.md</span>).
          </p>
        </div>
      </div>
    </article>
  );
}
