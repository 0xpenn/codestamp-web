import { ExternalLink } from "lucide-react";
import {
  CONTRACT_ERRORS,
  STELLAR_CONFIG,
  stellarExpertAccountUrl,
  stellarExpertTxUrl,
  stellarLabContractUrl,
} from "../config";
import { CopyButton } from "./CopyButton";

interface LimitationsViewProps {
  onInspectLegacy?: () => void;
}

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
  "Target string validation: empty and >128-byte targets return BadTarget; off-chain labels accepted",
  "Permissionless bump(id) extends record and instance TTL without auth; unknown ID returns UnknownAttestation",
];

const V2_DEPLOYMENTS = [
  {
    label: "CodeStamp Registry (v2)",
    value: STELLAR_CONFIG.defaultRegistryId,
    href: stellarLabContractUrl(STELLAR_CONFIG.defaultRegistryId),
  },
  {
    label: "v2 Upload Transaction",
    value: STELLAR_CONFIG.registryV2UploadTx,
    href: stellarExpertTxUrl(STELLAR_CONFIG.registryV2UploadTx),
  },
  {
    label: "v2 Deploy Transaction",
    value: STELLAR_CONFIG.registryV2DeployTx,
    href: stellarExpertTxUrl(STELLAR_CONFIG.registryV2DeployTx),
  },
  {
    label: "v2 ID #0 — PuppyRaffle (off-chain)",
    value: STELLAR_CONFIG.v2PuppyRaffleAttestTx,
    href: stellarExpertTxUrl(STELLAR_CONFIG.v2PuppyRaffleAttestTx),
  },
  {
    label: "v2 ID #1 — DemoVault (on-chain)",
    value: STELLAR_CONFIG.v2DemoVaultAttestTx,
    href: stellarExpertTxUrl(STELLAR_CONFIG.v2DemoVaultAttestTx),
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
];

const LEGACY_V1_DEPLOYMENTS = [
  {
    label: "Legacy Registry (v1, Address targets)",
    value: STELLAR_CONFIG.legacyRegistryId,
    href: stellarLabContractUrl(STELLAR_CONFIG.legacyRegistryId),
  },
  {
    label: "v1 ID #0 Revoke Transaction",
    value: STELLAR_CONFIG.demoAttestation0RevokeTx,
    href: stellarExpertTxUrl(STELLAR_CONFIG.demoAttestation0RevokeTx),
  },
  {
    label: "v1 ID #1 Transaction (corrected)",
    value: STELLAR_CONFIG.demoAttestationV1Tx,
    href: stellarExpertTxUrl(STELLAR_CONFIG.demoAttestationV1Tx),
  },
];

export function LimitationsView({ onInspectLegacy }: LimitationsViewProps) {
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
              For on-chain Soroban targets, whether the contract&apos;s live Wasm hash
              on Stellar Testnet still matches the declared build hash (checked
              client-side via Soroban RPC).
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
              Anyone can create a fresh wallet and attest any target as zero bugs.
              Verify the auditor&apos;s history, public profiles, and actual report.
            </li>
            <li>
              <strong className="font-medium text-slate-900 dark:text-slate-200">
                On-chain Wasm inspection at attest time:
              </strong>{" "}
              Soroban sandboxes contracts from reading another contract&apos;s ledger
              entries, so <span className="font-mono text-xs">wasm_hash</span> is
              declared on-chain and checked via RPC on the Verify page.
            </li>
            <li>
              <strong className="font-medium text-slate-900 dark:text-slate-200">
                Off-chain source build hashes:
              </strong>{" "}
              Labels such as{" "}
              <span className="font-mono text-xs">
                src:puppyraffle@audit-puppyraffle-v1
              </span>{" "}
              cannot be checked against a live ledger entry. Recompute the SHA-256
              hash from the tagged source commit yourself.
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
                Storage archival &amp; <span className="font-mono text-xs">bump(id)</span> scope:
              </strong>{" "}
              Anyone can call <span className="font-mono text-xs">bump(id)</span> to
              extend an attestation record and the instance{" "}
              <span className="font-mono text-xs">NextId</span> TTL. It does{" "}
              <em>not</em> extend the{" "}
              <span className="font-mono text-xs">Duplicate</span>,{" "}
              <span className="font-mono text-xs">TargetCount</span>, or{" "}
              <span className="font-mono text-xs">TargetIdAt</span> index keys.
            </li>
          </ul>
        </div>
      </section>

      {/* Verified Testnet addresses — Registry v2 */}
      <section className="space-y-6 border-t border-slate-200 pt-8 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Verified Stellar Testnet deployment (v2)
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Registry v2 accepts both Soroban contract IDs and off-chain source labels
            up to 128 bytes. DemoVault is an intentionally vulnerable training
            contract—Testnet only. PuppyRaffle is a Cyfrin third-party training repo,
            hand-audited against tag{" "}
            <span className="font-mono text-xs">audit-puppyraffle-v1</span>.
          </p>

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Entry</th>
                  <th className="px-4 py-2.5 font-medium">Address / Tx</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {V2_DEPLOYMENTS.map((row) => (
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
        </div>

        {/* Legacy v1 reference */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Legacy Registry v1 (preserved history)
            </h3>
            {onInspectLegacy && (
              <button
                type="button"
                onClick={onInspectLegacy}
                className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
              >
                Inspect legacy v1 records →
              </button>
            )}
          </div>
          <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[560px] text-left text-xs">
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {LEGACY_V1_DEPLOYMENTS.map((row) => (
                  <tr key={row.label}>
                    <td className="whitespace-nowrap px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                      {row.label}
                    </td>
                    <td className="break-all px-4 py-2.5 font-mono text-slate-700 dark:text-slate-300">
                      {row.value}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right">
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
          <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            On legacy v1, attestation <span className="font-mono">#0</span> is
            intentionally revoked: the last character (<span className="font-mono">7</span>)
            of <span className="font-mono">report.md</span>&apos;s SHA-256 hash was
            dropped when pasting into the Stellar CLI, which silently left-padded the
            63-char string with a leading <span className="font-mono">0</span>.
            Because records are immutable, <span className="font-mono">#0</span> was
            revoked and replaced by <span className="font-mono">#1</span> with the
            exact 64-char digest. This app rejects non-64-char hashes before signing.
          </p>
        </div>
      </section>

      {/* Attack test coverage & custom errors */}
      <section className="grid gap-8 border-t border-slate-200 pt-8 md:grid-cols-2 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Contract tests covered (12 passing)
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-400">
            {PASSING_TESTS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Contract error codes (v2)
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
          General-purpose attestation services (such as EAS on Ethereum) and
          Stellar&apos;s own documentation on contract build attestations already
          exist. CodeStamp does not claim to invent attestations—it focuses on
          minimal audit records, severity counts, non-resurrectable revocations,
          client-side SHA-256 report checking, and supporting both live Soroban
          contracts and off-chain source targets in one registry.
        </p>
      </section>
    </div>
  );
}
