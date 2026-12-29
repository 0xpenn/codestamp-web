const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType,
  ShadingType, BorderStyle, AlignmentType, HeadingLevel, LevelFormat,
  Footer, Header, PageNumber,
} = require("docx");

const FONT = "Arial";
const MONO = "Courier New";

// ---------- helpers (matching original build.js style) ----------
function runs(t, base = {}) {
  if (typeof t !== "string") return [t];
  return t.split(/(\*\*.+?\*\*|`.+?`)/g).filter(Boolean).map((s) => {
    if (s.startsWith("**")) return new TextRun({ text: s.slice(2, -2), bold: true, font: FONT, ...base });
    if (s.startsWith("`")) return new TextRun({ text: s.slice(1, -1), font: MONO, size: (base.size || 20) - 2, ...base });
    return new TextRun({ text: s, font: FONT, ...base });
  });
}

const P = (t, o = {}) =>
  new Paragraph({ spacing: { after: 110, line: 270 }, ...o, children: runs(t, o.run || { size: 20 }) });
const H1 = (t) =>
  new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t, font: FONT })] });
const H2 = (t) =>
  new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t, font: FONT })] });
const B = (t, level = 0) =>
  new Paragraph({ numbering: { reference: "bullets", level }, spacing: { after: 55, line: 264 }, children: runs(t, { size: 20 }) });
const CODE = (lines) =>
  lines.map((l) =>
    new Paragraph({
      spacing: { after: 0, line: 232 },
      shading: { type: ShadingType.CLEAR, fill: "F2F4F7" },
      indent: { left: 120, right: 120 },
      children: [new TextRun({ text: l === "" ? " " : l, font: MONO, size: 16 })],
    })
  ).concat([new Paragraph({ spacing: { after: 100 }, children: [] })]);
const NOTE = (t, fill = "FFF4D6", bar = "E0A800") =>
  new Paragraph({
    spacing: { before: 60, after: 140, line: 264 },
    shading: { type: ShadingType.CLEAR, fill },
    border: { left: { style: BorderStyle.SINGLE, size: 18, color: bar, space: 8 } },
    indent: { left: 180, right: 120 },
    children: runs(t, { size: 19 }),
  });

const border = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
const borders = { top: border, bottom: border, left: border, right: border };
function cell(content, width, header = false, fillOverride = undefined) {
  const items = Array.isArray(content) ? content : [content];
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    shading: header
      ? { type: ShadingType.CLEAR, fill: "1F3864" }
      : fillOverride
        ? { type: ShadingType.CLEAR, fill: fillOverride }
        : undefined,
    margins: { top: 65, bottom: 65, left: 100, right: 100 },
    children: items.map((t) =>
      new Paragraph({
        spacing: { after: 30, line: 245 },
        children: runs(t, { size: 18, bold: header, color: header ? "FFFFFF" : "1F2937" }),
      })
    ),
  });
}
function table(widths, head, rows) {
  const total = widths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: head.map((h, i) => cell(h, widths[i], true)) }),
      ...rows.map((r, idx) =>
        new TableRow({
          cantSplit: true,
          children: r.map((c, i) => cell(c, widths[i], false, idx % 2 === 1 ? "F8FAFC" : undefined)),
        })
      ),
    ],
  });
}
const gap = () => new Paragraph({ spacing: { after: 100 }, children: [] });

// ---------- content ----------
const c = [];

// Title block
c.push(new Paragraph({
  heading: HeadingLevel.TITLE,
  children: [new TextRun({ text: "CodeStamp — Detailed Progress Report", font: FONT })],
}));
c.push(P("Audit Attestation Registry on Stellar (Soroban) Testnet", { run: { size: 24, color: "2F5496", bold: true } }));
c.push(P("Snapshot date: Tuesday 22 December 2026  |  Started: Saturday 19 December 2026  |  Hackathon deadline: Monday 28 December 2026 (6 days remaining)", { run: { size: 19, color: "595959" } }));
c.push(NOTE("**Executive summary:** Core smart contract, Testnet deployment, tagged `demo-vault` example, and the **Verify + Attest + Limitations** web frontend are all **built and passing live RPC smoke tests**. A real CLI paste mistake on **ID `0`** was caught by checking the tagged `report.md` hash, revoked on-chain, and superseded by **ID `1`** (`28fcc546…da07`), proving immutability and one-way revocation live on Stellar Testnet. Remaining work before 28 December: browser UI smoke checks (file drop, mobile, Freighter), public **`README.md`**, optional polish (`verify-build.sh`, upgradeable `demo-vault` v2, newest-first sort), and the 2–3 minute demo video.", "E8F5E9", "2E7D32"));

// 1. Project Identity & Stack Pivot
c.push(H1("1. Project identity and locked architecture"));
c.push(P("The original brief (`build.js`) targeted Ethereum/Sepolia (Solidity, Foundry, `EXTCODEHASH`, `viem`, PuppyRaffle). On Day 1 we pivoted cleanly to **Stellar (Soroban) Testnet** while preserving the same security-first workflow. A later proposal (`codestamp-ai-studio-next-steps.js`) outlined an optional Registry v2 (`target: String`); we explicitly locked the frontend to the **live deployed Registry v1** (`target: Address`)."));
c.push(table([2500, 3100, 3426], ["Area", "Original Brief (build.js)", "Actual CodeStamp Build (Locked)"], [
  ["Project name", "Audit Attestation Registry", "**CodeStamp**"],
  ["Network", "Ethereum Sepolia", "**Stellar Testnet** (`Test SDF Network ; September 2015`)"],
  ["Smart contract", "Solidity + Foundry", "**Rust + `soroban-sdk = \"30\"` → Wasm (`wasm32v1-none`) via Stellar CLI `30.1.0`**"],
  ["Caller auth", "`msg.sender`", "`auditor: Address` + **`auditor.require_auth()`**"],
  ["Code hash check", "On-chain `EXTCODEHASH`", "**Honest Soroban adaptation:** Soroban sandboxes cross-contract ledger reads; `attest` stores declared `wasm_hash`, and the **Verify page** reads live Wasm hash via **Soroban RPC** (`getLedgerEntries`)."],
  ["Integer width", "`uint16` (cap `500`)", "**`u32`**, **`MAX_COUNT = 1000`**"],
  ["Storage safety", "Permanent EVM storage", "**Persistent storage + TTL extension** (`~30d` threshold → `~120d` bump) + O(1) `TargetIdAt` index"],
  ["Unknown IDs", "Unspecified for views", "Both `get_attestation` and `revoke` explicitly return **`Error::UnknownAttestation`**"],
  ["Explorer links", "Event scan / Etherscan", "Direct **Stellar Lab** and **Stellar Expert (Testnet)** links (no RPC event-log scanning)"],
  ["Demo target", "PuppyRaffle (Solidity/EVM)", "**`demo-vault`** embedded at `examples/demo-vault/` (tagged **`audit-demo-vault-v1`**)"],
  ["Frontend stack", "Vite + TS + `viem`", "**Vite + React + TS + `@stellar/stellar-sdk` `17.5.0` + `@stellar/freighter-api` `6.0.2`**"],
  ["Workspace split", "Single repo", "Local WSL repo (`~/codestamp`, pushed to GitHub) + web frontend in AI Studio"],
]));
c.push(gap());

// 2. Verified Toolchain & Repositories
c.push(H1("2. Verified toolchain and repositories"));
c.push(table([2700, 6326], ["Item", "Verified value"], [
  ["Environment", "WSL (Ubuntu/Linux), VS Code with WSL extension (`LF` line endings for `report.md`)"],
  ["Rust toolchain", "Rust stable (`x86_64-unknown-linux-gnu`) via `rustup` + `wasm32v1-none` target"],
  ["Stellar CLI / XDR", "`stellar 30.1.0` (`91ab0ef30cfe5c01264433970f496d54fac70b7a`), `stellar-xdr 30.0.0` (`3c2aa43d2ab54d429ae44aa5143d805bf5dba7e2`), `xdr (4f524bbac80c781c06e4fb5fc93a2d0d331d6705)`"],
  ["SDK versions", "Contract: `soroban-sdk = \"30\"`  |  Web: `@stellar/stellar-sdk` `17.5.0`, `@stellar/freighter-api` `6.0.2`"],
  ["GitHub repository", "`https://github.com/0xpenn/codestamp.git` (branch `main`, crate renamed `hello-world` → **`codestamp`**)"],
  ["Embedded demo tag", "`examples/demo-vault/` (`Cargo.toml`, `src`, frozen `report.md`) committed and pushed under tag **`audit-demo-vault-v1`**"],
  ["Ignore / privacy", "`.gitignore` ignores `target/`, `.env`, `.env.*`, `*.key`, `*.pem`, `.DS_Store`. Private `notes.md` excluded locally via `.git/info/exclude` (never committed)."],
  ["Key management", "Throwaway Testnet key `deployer` stored outside repo in `~/.config/stellar/identity/`"],
  ["Local `demo-target`", "`/home/moyin/codestamp-demo-target` (source copy; canonical public version is now `examples/demo-vault/` in `codestamp`)"],
]));
c.push(gap());

// 3. Verified On-Chain Stellar Testnet State
c.push(H1("3. Verified on-chain Stellar Testnet state"));
c.push(NOTE("**Integrity note:** Every address, hash, transaction ID, ledger sequence, and timestamp below was verified directly from terminal output and live Soroban RPC reads on `https://soroban-testnet.stellar.org` (22 Dec 2026).", "E3F2FD", "1565C0"));
c.push(table([2750, 6276], ["Record", "Exact verified value (Testnet)"], [
  ["Auditor / deployer (`G...`)", "`GAZ4V2PAL3PDB4CPUKFOJEHKA4UAE6YFSQV2THPVR43TIGCSCH7BDRTG`"],
  ["**CodeStamp Registry v1 ID**", "`CCSR5HOYALAJAOXB5GKHHV3KNIJTKHFZRPOVLZ4IL43QYPSIEDBZUEJV`"],
  ["Registry Wasm hash", "`649d05a50879d60ab93471174e3a597a393c02046e44eeb54915253d95c1abee`"],
  ["Registry upload tx", "`5781ae1083592018e6943a29fb1837f49282a0edf3a21f4517eccc8648d5231e`"],
  ["Registry deploy tx", "`867da9c1e6cfac61633b53c695603e17ff7508867fd939f39b772fcb35a857a7`"],
  ["**DemoVault Target ID**", "`CDBYBYF2IKAT2ZOPUZHRSTQTWK2UQONT2AH3CIWQZBTZVSHO3LE4PJTL` *(Testnet only — deliberately vulnerable)*"],
  ["DemoVault Wasm hash (live)", "`d0ac15f8681bc75583314a89210684096b3462b2d37a77f91c88be24d849dcf9`"],
  ["DemoVault upload tx", "`d5cbda58423a021bc027eb6870f20fe9d62f2f4ddbed8cea79aede5d07f88c39`"],
  ["DemoVault deploy tx", "`b77dbc59793992b9c6a06b7ac5b7e74bf20c9dd092deb5d63ea7366d205e8549`"],
  ["DemoVault live until ledger", "`6,494,165`"],
  ["Global `total_count()`", "`2`  |  `target_count(demo-vault)`: `2`  |  `ids_by_target`: `[0, 1]`"],
  ["**ID `0` — Attest tx (revoked)**", "`227b18dfd6e99d34efc84bdb2e42a6b5c6fa2b20549d725f9d4d7d9a70471b42` (`timestamp: 1797892787`)"],
  ["ID `0` stored `report_hash`", "`028fcc546c78665415c05523fd9efcc5167e347082406b8c0a9558fadf5c1da0` *(63-char paste typo, CLI left-padded `0`)*"],
  ["**ID `0` — Revoke tx**", "`663faa1e98397d5980d327c6fb6ea11fb898fd3285898eabd1e87e88b67a1efd` (`revoked: true`)"],
  ["**ID `1` — Attest tx (active)**", "`ecd559a0c8314c33a917a1993e886e7136fcac65073b8d868fefc65df7e8f8ba` (`timestamp: 1797977392`)"],
  ["ID `1` stored `report_hash`", "`28fcc546c78665415c05523fd9efcc5167e347082406b8c0a9558fadf5c1da07` *(exact match to `audit-demo-vault-v1`)*"],
  ["Severity counts (ID `0` & `1`)", "Critical: `0`  |  High: `1`  |  Medium: `0`  |  Low: `1`  |  Informational: `1` (`report_uri: \"none\"`, event-only)"],
]));
c.push(gap());

// 4. Real-World Incident: ID 0 -> ID 1
c.push(H1("4. Real Testnet incident & recovery (ID 0 → ID 1)"));
c.push(P("When submitting the initial `demo-vault` attestation via Stellar CLI, the final character (`7`) of the SHA-256 hash was dropped during paste. Instead of failing, Stellar CLI silently left-padded the 63-character hex string with a leading `0` to form 32 bytes. We caught the mismatch by running:"));
c.push(...CODE([
  "git show audit-demo-vault-v1:examples/demo-vault/report.md | sha256sum",
  "# -> 28fcc546c78665415c05523fd9efcc5167e347082406b8c0a9558fadf5c1da07",
]));
c.push(B("**Immutable fix:** Because records cannot be edited or deleted, we revoked **ID `0`** and attested **ID `1`** with the full 64-character digest."));
c.push(B("**Product lesson:** This incident directly motivated strict **64-character hex validation** and local Web Crypto SHA-256 hashing of `report.md` in the CodeStamp web UI so silent CLI padding cannot happen there."));
c.push(B("**Judge takeaway:** Leave ID `0` documented in the public `README.md`—it demonstrates real-world operational recovery and proves one-way revocation live on Testnet."));

// 5. Smart Contract & Tests Summary
c.push(H1("5. Smart contract & security test summary"));
c.push(P("Implemented in `contracts/codestamp/src/lib.rs` (no admin key, no owner, no upgradeability, no fees). Contract signatures verified live from deployed `contractspecv0` custom section on Testnet."));
c.push(table([3100, 5926], ["Component", "Details"], [
  ["Exported functions (6)", "`attest(auditor, target, wasm_hash, report_hash, critical, high, medium, low, informational, report_uri)`, `revoke(caller, id)`, `get_attestation(id)`, `target_count(target)`, `total_count()`, `ids_by_target(target, offset, limit)`"],
  ["Custom errors (`1..=7`)", "`ZeroWasmHash (1)`, `ZeroReportHash (2)`, `CountTooHigh (3)`, `DuplicateAttestation (4)`, `UnknownAttestation (5)`, `NotAuditor (6)`, `AlreadyRevoked (7)`"],
  ["Duplicate protection", "SHA-256 over full XDR-encoded `(auditor, target)` addresses + raw `wasm_hash` + `report_hash` bytes (survives revocation)"],
  ["Indexing & TTL", "O(1) `TargetIdAt(Address, u64)` + `TargetCount(Address)`, `MAX_PAGE_LIMIT = 100`, TTL threshold `30d` → extend `120d` on writes"],
  ["DemoVault bugs attested", "**High:** missing `user.require_auth()` in `withdraw`  |  **Low:** no positive-amount check in `deposit`  |  **Info:** no `extend_ttl` on persistent balances"],
  ["Unit / attack tests (10/10)", "`test_attest_happy_path_and_clean_zero_counts`, `test_other_auditor_cannot_overwrite_original`, `test_non_auditor_cannot_revoke`, `test_spoofing_auditor_without_auth_fails`, `test_double_revoke_reverts_already_revoked`, `test_duplicate_attestation_and_no_resurrect_after_revoke`, `test_zero_hashes_and_unknown_id`, `test_severity_count_boundaries_all_five_buckets`, `test_spam_and_bounded_pagination`, `test_invariants_across_mixed_sequences`"],
]));
c.push(gap());

// 6. Web Frontend Status & Self-Audit
c.push(H1("6. Web frontend status & live smoke test"));
c.push(P("Built in AI Studio (React + Vite + TypeScript + Tailwind CSS), zero backend/AI calls, zero secret-key inputs. `compile_applet` and `lint_applet` (`tsc --noEmit`) both pass with zero errors."));
c.push(table([2600, 1400, 5026], ["Module", "Status", "Implemented behavior"], [
  ["`src/config.ts`", "UPDATED", "Live Testnet IDs, error codes `1..=7`, Stellar Lab/Expert helpers; updated with ID `1` active tx + ID `0` attest & revoke txs."],
  ["`src/lib/crypto.ts`", "DONE", "Web Crypto `SHA-256`, CRLF detection, strict 64-hex & `C...` validation/normalization, formatting, clipboard helper."],
  ["`src/lib/stellar.ts`", "VERIFIED", "Typed for `@stellar/stellar-sdk` `17.5.0`; `getLedgerEntries` live Wasm decode (spread key arg + `scvContractInstance`), read simulations, Freighter tx builder, error parser."],
  ["`VerifyView.tsx`", "PATCHED", "No-wallet lookup, `?target=`/`?page=`/`?registry=` URL sync, clickable examples, collapsible registry switcher, **anti-spoofing amber banner** when custom `?registry=` differs from default (with reset button), page-local auditor filter label, pagination (`10`/page), honesty notice."],
  ["`AttestationCard.tsx`", "DONE", "Status badges (`CURRENT`, `CODE CHANGED`, `REVOKED`, `CHECK UNAVAILABLE`), tabular severity grid, copyable hashes, live vs. attested comparison, embedded local SHA-256 dropzone with CRLF warning."],
  ["`AttestView.tsx`", "PATCHED", "Freighter connect (`6.0.2`), Testnet check, **custom-registry warning banner**, `Fetch live Wasm hash`, local `report.md` dropzone, validated counts, strict pre-sign review screen + permanent duplicate-key checkbox, error mapping `1..=7`."],
  ["`LimitationsView.tsx`", "UPDATED", "Honest proof boundaries, verified Testnet deployment table (now showing **Attestation #1 active** & **Attestation #0 revoke** txs), 10 passing tests, error codes `1..=7`, EAS prior-art credit."],
  ["`App.tsx` / `Header.tsx`", "DONE", "3-zone top bar (`Verify` · `Attest` · `Limitations`), persisted light/dark mode toggle in footer."],
]));
c.push(gap());

c.push(H2("6.1 Live RPC smoke test results (22 Dec 2026)"));
c.push(B("**PASS — `total_count()`:** returned `2` from `CCSR5…ZUEJV`."));
c.push(B("**PASS — `target_count(demo_vault)` / `ids_by_target`:** returned `2` and `[0, 1]` *(note: oldest-first, so `#0 REVOKED` appears above `#1 CURRENT` unless we flip to newest-first)*."));
c.push(B("**PASS — `get_attestation(0)`:** `revoked: true`, `report_hash: 028fcc54…1da0`, counts `0/1/0/1/1` → card badge **`REVOKED`**. "));
c.push(B("**PASS — `get_attestation(1)`:** `revoked: false`, `report_hash: 28fcc546…da07`, counts `0/1/0/1/1` → live Wasm matches → card badge **`CURRENT`** (live until ledger `6,494,165`)."));
c.push(B("**PASS — `getLedgerEntries(demo_vault)`:** decoded live Wasm hash `d0ac15f8681bc75583314a89210684096b3462b2d37a77f91c88be24d849dcf9`."));
c.push(B("**PASS — unattested target (`registryId`):** `target_count == 0`, `ids_by_target == []` → **`No attestations found`**. "));
c.push(B("**PENDING (browser-only checks):** Drag-and-drop real `report.md` (green match on `#1`, red mismatch on `#0`), CRLF file warning, `?target=` link reload, custom `?registry=` banner click-test, `360px` mobile width, light/dark toggle, Freighter signing in a standalone tab."));

// 7. Cross-Reference Progress Table
c.push(H1("7. Milestone progress (19 Dec → 28 Dec 2026)"));
c.push(table([1700, 1800, 5526], ["Milestone", "Status", "Notes"], [
  ["Day 1 — Setup & pivot", "DONE", "Stellar/Soroban pivot, toolchain, GitHub repo, `.git/info/exclude` for private notes."],
  ["Day 2 — Registry contract", "DONE", "Full `CodeStamp` v1 written, renamed `hello-world` → `codestamp`, built cleanly."],
  ["Day 3 — Attack tests", "DONE", "10/10 security & invariant tests passing."],
  ["Day 4 — Live deploy & tag", "DONE", "Registry + `demo-vault` deployed, `examples/demo-vault/` pushed & tagged `audit-demo-vault-v1`, ID `0` revoked, ID `1` attested matching real `report.md`."],
  ["Days 5–6 — Web frontend", "BUILT / SELF-AUDITED", "Verify, Attest, Limitations complete, self-audit bugs patched, live RPC smoke test passing. Manual browser check remaining."],
  ["Public `README.md`", "NEXT", "Problem, Soroban RPC model, 10 attacks tested, ID `0` → `1` recovery story, honest limitations, PuppyRaffle prior-work note, all verified Testnet IDs (omit internal Section 8)."],
  ["Optional polish", "OPTIONAL", "Newest-first sort on Verify page; `verify-build.sh`; upgradeable `demo-vault` v2 (`CURRENT` → `CODE CHANGED` demo); Registry v2 (`target: String`) for PuppyRaffle if desired."],
  ["Final submission (28 Dec)", "PENDING", "Publish static frontend (remove unused template `express`, `@google/genai`, `dotenv` on export), record 2–3 min demo video, fresh-clone check, zero-secrets check, submit."],
]));
c.push(gap());

// 8. Honest Limitations & Self-Audit Backlog
c.push(H1("8. Self-audit findings & inherent limitations"));
c.push(B("**Patched in frontend:** Added anti-spoofing amber warning banner (+ one-click reset) when a custom `?registry=` URL override is active on Verify or Attest; clarified page-local auditor filter label."));
c.push(B("**Open Info items (documented):** No permissionless `bump_ttl(id)` in v1 (~120d TTL bumped only on writes); uncapped event-only `report_uri`; single public Testnet RPC endpoint (`CHECK UNAVAILABLE` fallback); auditor filter is page-local (`10`/page); AI Studio template still has unused `express`, `@google/genai`, `dotenv` in `package.json` (strip on standalone static export)."));
c.push(B("**Inherent limitations (never soften):** Proves which key signed—not audit quality or identity; Soroban sandboxes cross-contract Wasm inspection at `attest` time; source-to-Wasm requires a separate reproducible build; proxy/delegated logic can change without altering outer Wasm hash; off-chain `report_uri` can disappear; PuppyRaffle is Solidity/EVM prior-work context only (not attested on Registry v1)."));

// 9. Immediate Next Steps
c.push(H1("9. Immediate next steps (23–28 Dec 2026)"));
c.push(...CODE([
  "1. Finish browser smoke test (drop real report.md on ID #1 & #0, CRLF file, ?target=, custom ?registry=, 360px, dark mode, Freighter)",
  "2. Optionally flip VerifyView record display to newest-first (ID #1 above revoked ID #0)",
  "3. Write & push polished public README.md to ~/codestamp (include ID 0 -> ID 1 mistake & recovery; exclude internal WSL notes)",
  "4. Optional high-impact demos: verify-build.sh and/or upgradeable demo-vault v2 (CURRENT -> CODE CHANGED)",
  "5. Publish clean static frontend URL (strip unused express/@google/genai/dotenv if exporting outside AI Studio)",
  "6. Record 2-3 min demo video, run fresh-clone build/test check, confirm zero secrets, submit by Mon 28 Dec 2026",
]));

// ---------- document ----------
const doc = new Document({
  creator: "CodeStamp Builder",
  title: "CodeStamp — Detailed Progress Report (22 Dec 2026)",
  styles: {
    default: { document: { run: { font: FONT, size: 20 } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 48, bold: true, color: "1F3864" },
        paragraph: { spacing: { before: 0, after: 60 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 28, bold: true, color: "1F3864" },
        paragraph: { spacing: { before: 280, after: 100 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 22, bold: true, color: "2F5496" },
        paragraph: { spacing: { before: 170, after: 70 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: {
    config: [{
      reference: "bullets",
      levels: [
        { level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 480, hanging: 240 } } } },
      ],
    }],
  },
  sections: [{
    properties: {
      page: {
        size: { width: 11906, height: 16838 },
        margin: { top: 1200, bottom: 1100, left: 1300, right: 1300 },
      },
    },
    headers: {
      default: new Header({
        children: [new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [new TextRun({ text: "CodeStamp \u2014 Stellar (Soroban) Progress Report \u2022 22 Dec 2026", font: FONT, size: 15, color: "7F7F7F" })],
        })],
      }),
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ text: "Page ", font: FONT, size: 15, color: "7F7F7F" }),
            new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 15, color: "7F7F7F" }),
          ],
        })],
      }),
    },
    children: c,
  }],
});

const outPath = path.resolve(process.cwd(), "codestamp-progress-report.docx");
Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(outPath, buf);
  console.log(`Generated: ${outPath}`);
});
