# CodeStamp Web

Frontend for [CodeStamp](https://github.com/0xpenn/codestamp), an audit attestation registry on **Stellar (Soroban) Testnet**.

Live site: https://codestamp-web.vercel.app

## What it does

- **Verify** any Soroban contract ID (`C...`) or off-chain source label (`src:project@tag`) directly against Stellar Testnet RPC — no wallet required.
- Compares a Soroban contract's live Wasm hash (via `getLedgerEntries`) with the declared build hash stored on-chain.
- Computes SHA-256 hashes of dropped `report.md` files locally in the browser using Web Crypto (nothing is uploaded).
- **Attest** new audit records using Freighter on Stellar Testnet with strict pre-sign checks (exact 64-character hashes, severity ceiling `1000`, target format validation).
- **Limitations** documents what the registry proves, what it cannot prove, the `bump(id)` TTL scope, all contract error codes (`1..=8`), and legacy v1 history.

## Related repositories

- **Contracts & tests (`codestamp`):** https://github.com/0xpenn/codestamp
- **Hand-audited sample report (`audit-portfolio`):** https://github.com/0xpenn/audit-portfolio (tag `audit-puppyraffle-v1`)

## Stellar Testnet deployments

- **Registry v2 (`target: String`):** `CAIG3JJPPQDUCKH2RREKQLXLIPWNZBKXEJ6ORLLTJEUTJTLI6FDMDIAS`
  - Attestation `#0` — `src:puppyraffle@audit-puppyraffle-v1` (off-chain review, Cyfrin training repo)
  - Attestation `#1` — `CDBYBYF2IKAT2ZOPUZHRSTQTWK2UQONT2AH3CIWQZBTZVSHO3LE4PJTL` (`demo-vault`, Testnet only)
- **Legacy Registry v1 (`target: Address`):** `CCSR5HOYALAJAOXB5GKHHV3KNIJTKHFZRPOVLZ4IL43QYPSIEDBZUEJV` (kept for historical reference, including revoked ID `#0`)

## How to run

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

No API keys or backend secrets are required. All reads and transaction simulations go directly to `https://soroban-testnet.stellar.org`.

## Report downloads

The frozen report files linked by the "Download report" button live in `public/reports/` (`demo-vault-report.md` and `puppyraffle-report.md`). Keep `public/reports/*.md -text` in `.gitattributes` so Git preserves exact LF bytes and SHA-256 hashes remain valid.

## Honest notes

- Anyone can attest any target. A record proves which Stellar key signed a statement, not audit quality.
- Soroban contracts cannot read another contract's Wasm hash on-chain during `attest`; live comparison runs client-side via RPC on the Verify page.
- `src/codestamp-core.js` runs its own Node checks via `cp src/codestamp-core.js /tmp/core.mjs && node /tmp/core.mjs --selftest && node /tmp/core.mjs --check`.
- A few unused starter-template packages remain in `package.json` for preview compatibility and are not imported by the app.

## Future work: signals for audit quality

You cannot prove audit quality purely on-chain — finding bugs requires human judgment. Rather than claiming a trustless score, future iterations can add verifiable accountability signals:

- **Bound auditor identity:** link signing keys (`G...`) to verifiable domains or GitHub handles (e.g. `stellar.toml` or signed proofs) so readers know who stands behind a record, plus track history (prior attestations, revocations, later incidents).
- **Peer cross-attestations & disputes:** allow a second independent key to reference an existing attestation ID to confirm findings, flag missing scope, or challenge a clean-report claim.
- **Proof-of-work artifacts:** anchor hashes of runnable PoC test suites and reproducible build configs (pinned compiler, commit, flags) alongside `report_hash` so findings can be re-executed, not just taken on faith.
- **Optional staking (with clear trade-offs):** auditors could lock a bond during a disclosure window to raise the cost of spam or rubber-stamping, noting that dispute resolution introduces its own governance assumptions.
- **Automated baseline runs:** optionally attach static-analysis or fuzzing output hashes (explicitly labeled as automated, separate from manual review).
