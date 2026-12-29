import { ExternalLink } from "lucide-react";
import {
  CONTRACT_ERRORS,
  STELLAR_CONFIG,
  stellarExpertAccountUrl,
  stellarExpertTxUrl,
  stellarLabContractUrl,
} from "../config";
import { CopyButton } from "./CopyButton";

const PASSING_TESTS = [
  "Happy path attest with clean all-zero counts allowed",
  "Another auditor cannot overwrite an existing attestation",
  "Non-auditor calling revoke returns NotAuditor; record stays intact",
  "Spoofing an auditor without host require_auth() fails",
  "Double revoke returns AlreadyRevoked",
  "Exact duplicate and resubmit after revoke both return DuplicateAttestation",
  "Zero Wasm hash, zero report hash, and unknown ID return explicit errors",
  "All five severity buckets pass at MAX_COUNT (1000) and reject 1001",
  "Spam resilience and bounded pagination (clamped at 100)",
  "Mixed-sequence invariant test (monotonic IDs, one-way revoke, immutable fields)",
];

const DEPLOYMENTS = [
  {
    label: "CodeStamp Registry (v1)",
    value: STELLAR_CONFIG.defaultRegistryId,
    href: stellarLabContractUrl(STELLAR_CONFIG.defaultRegistryId),
  },
  {
    label: "DemoVault Target (Testnet only)",
    value: STELLAR_CONFIG.demoVaultId,
    href: stellarLabContractUrl(STELLAR_CONFIG.demoVaultId),
  },
  {
    label: "Auditor / Deployer",
    value: STELLAR_CONFIG.demoAuditorAddress,
    href: stellarExpertAccountUrl(STELLAR_CONFIG.demoAuditorAddress),
  },
  {
    label: "Attestation #1 Transaction (active)",
    value: STELLAR_CONFIG.demoAttestationTx,
    href: stellarExpertTxUrl(STELLAR_CONFIG.demoAttestationTx),
  },
  {
    label: "Attestation #0 Revoke Transaction",
    value: STELLAR_CONFIG.demoAttestation0RevokeTx,
    href: stellarExpertTxUrl(STELLAR_CONFIG.demoAttestation0RevokeTx),
  },
];

export function LimitationsView() {
  return (
    <div className="mx-auto max-w-4xl space-y-10 pt-2">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Limitations and verification model
        </h1>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
          CodeStamp is deliberately minimal: no admin key, no upgradeability, no fees,
          and no backend. These are the exact boundaries of what it proves—and what it
          does not.
        </p>
      </div>

      {/* Honest boundaries */}
      <section className="grid gap-8 border-t border-slate-200 pt-8 md:grid-cols-2 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            What CodeStamp proves
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            <li>
              Which Stellar key (<span className="font-mono text-xs">auditor</span>)
              signed an immutable, timestamped statement.
            </li>
            <li>
              Whether a report file you hold matches the stored SHA-256{" "}
              <span className="font-mono text-xs">report_hash</span> byte-for-byte.
            </li>
            <li>
              Whether a contract's live Wasm hash on Stellar Testnet still matches the
              declared build hash (checked client-side via Soroban RPC).
            </li>
            <li>
              That an entry can never be deleted, overwritten, or resurrected after a
              one-way revocation by the original auditor.
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            What CodeStamp cannot prove
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            <li>
              <strong className="font-medium text-slate-900 dark:text-slate-200">
                Audit quality or identity:
              </strong>{" "}
              Anyone can create a fresh wallet and attest any contract as zero bugs.
              Verify the auditor's history, public profiles, and actual report.
            </li>
            <li>
              <strong className="font-medium text-slate-900 dark:text-slate-200">
                On-chain Wasm inspection at attest time:
              </strong>{" "}
              Soroban sandboxes contracts from reading another contract's ledger
              entries, so <span className="font-mono text-xs">wasm_hash</span> is
              declared on-chain and checked via RPC on this Verify page.
            </li>
            <li>
              <strong className="font-medium text-slate-900 dark:text-slate-200">
                Source-to-Wasm equivalence:
              </strong>{" "}
              Matching bytecode to Rust source requires a separate reproducible build
              with a pinned compiler, commit, and build flags.
            </li>
            <li>
              <strong className="font-medium text-slate-900 dark:text-slate-200">
                Delegated logic &amp; report availability:
              </strong>{" "}
              Proxies can swap inner target logic without altering the outer Wasm hash,
              and off-chain report URIs can disappear.
            </li>
            <li>
              <strong className="font-medium text-slate-900 dark:text-slate-200">
                Storage archival:
              </strong>{" "}
              Persistent entries extend TTL on writes, but inactive entries can archive
              if nobody extends them.
            </li>
          </ul>
        </div>
      </section>

      {/* Verified Testnet addresses */}
      <section className="border-t border-slate-200 pt-8 dark:border-slate-800">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Verified Stellar Testnet deployment
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Live addresses from the current Testnet deployment. DemoVault is an
          intentionally vulnerable training contract—Testnet only.
        </p>

        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5 font-medium">Entry</th>
                <th className="px-4 py-2.5 font-medium">Address / Hash</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {DEPLOYMENTS.map((row) => (
                <tr key={row.label}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                    {row.label}
                  </td>
                  <td className="break-all px-4 py-3 font-mono text-slate-700 dark:text-slate-300">
                    {row.value}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <CopyButton value={row.value} label={`Copy ${row.label}`} />
                      <a
                        href={row.href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${row.label} on explorer`}
                        className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Attestation <span className="font-mono">#0</span> is intentionally revoked:
          the last character (<span className="font-mono">7</span>) of{" "}
          <span className="font-mono">report.md</span>&apos;s SHA-256 hash was dropped
          when pasting into the Stellar CLI, which silently left-padded the 63-char
          string with a leading <span className="font-mono">0</span>. Because records
          are immutable, <span className="font-mono">#0</span> was revoked and
          replaced by <span className="font-mono">#1</span> with the exact 64-char
          digest. This app rejects non-64-char hashes before signing.
        </p>
      </section>

      {/* Attack test coverage & custom errors */}
      <section className="grid gap-8 border-t border-slate-200 pt-8 md:grid-cols-2 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Attack tests covered (10 passing)
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-400">
            {PASSING_TESTS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Contract error codes
          </h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2 font-medium">Code</th>
                  <th className="px-3 py-2 font-medium">Variant</th>
                  <th className="px-3 py-2 font-medium">Meaning</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {Object.entries(CONTRACT_ERRORS).map(([code, info]) => (
                  <tr key={code}>
                    <td className="px-3 py-2 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {code}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-800 dark:text-slate-200">
                      {info.name}
                    </td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                      {info.message}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200 pt-6 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <p>
          <strong className="font-medium text-slate-700 dark:text-slate-300">
            Prior art:
          </strong>{" "}
          General-purpose attestation services (such as EAS on Ethereum) already exist.
          CodeStamp does not claim to invent attestations—it focuses specifically on
          audit records, severity counts, non-resurrectable revocations, and verifying
          deployed Soroban Wasm builds against SHA-256 reports.
        </p>
      </section>
    </div>
  );
}
