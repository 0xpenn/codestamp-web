const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType,
  ShadingType, BorderStyle, AlignmentType, HeadingLevel, LevelFormat,
  Footer, Header, PageNumber,
} = require("docx");

const FONT = "Arial";
const MONO = "Courier New";
const W = 9026; // A4 content width with 1in margins

// ---------- helpers ----------
function runs(t, base = {}) {
  if (typeof t !== "string") return [t];
  return t.split(/(\*\*.+?\*\*|`.+?`)/g).filter(Boolean).map((s) => {
    if (s.startsWith("**")) return new TextRun({ text: s.slice(2, -2), bold: true, font: FONT, ...base });
    if (s.startsWith("`")) return new TextRun({ text: s.slice(1, -1), font: MONO, size: (base.size || 22) - 2, ...base, });
    return new TextRun({ text: s, font: FONT, ...base });
  });
}
const P = (t, o = {}) =>
  new Paragraph({ spacing: { after: 120, line: 276 }, ...o, children: runs(t, o.run || {}) });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t, font: FONT })] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t, font: FONT })] });
const B = (t, level = 0) =>
  new Paragraph({ numbering: { reference: "bullets", level }, spacing: { after: 60, line: 276 }, children: runs(t) });
const CODE = (lines) =>
  lines.map((l, i) =>
    new Paragraph({
      spacing: { after: 0, line: 240 },
      shading: { type: ShadingType.CLEAR, fill: "F2F2F2" },
      indent: { left: 120, right: 120 },
      children: [new TextRun({ text: l === "" ? " " : l, font: MONO, size: 18 })],
    })
  ).concat([new Paragraph({ spacing: { after: 120 }, children: [] })]);
const NOTE = (t) =>
  new Paragraph({
    spacing: { before: 60, after: 160, line: 276 },
    shading: { type: ShadingType.CLEAR, fill: "FFF4D6" },
    border: { left: { style: BorderStyle.SINGLE, size: 18, color: "E0A800", space: 8 } },
    indent: { left: 200, right: 120 },
    children: runs(t),
  });

const border = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
const borders = { top: border, bottom: border, left: border, right: border };
function cell(content, width, header = false) {
  const items = Array.isArray(content) ? content : [content];
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    shading: header ? { type: ShadingType.CLEAR, fill: "D9E2F3" } : undefined,
    margins: { top: 70, bottom: 70, left: 110, right: 110 },
    children: items.map((t) =>
      new Paragraph({ spacing: { after: 40, line: 252 }, children: runs(t, { size: 19, bold: header }) })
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
      ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i])) })),
    ],
  });
}
const gap = () => new Paragraph({ spacing: { after: 120 }, children: [] });

// ---------- content ----------
const c = [];

c.push(new Paragraph({
  heading: HeadingLevel.TITLE,
  children: [new TextRun({ text: "Audit Attestation Registry", font: FONT })],
}));
c.push(P("Project brief and 7-day build plan, written for Gemini", { run: { size: 26, color: "595959" } }));
c.push(P("Start date: Saturday 19 December 2026. Target finish: Friday 25 December 2026.", { run: { size: 20, color: "595959" } }));

// 1
c.push(H1("1. How to use this document"));
c.push(P("This is the single source of truth for the project. Paste it (or attach it) at the start of a Gemini chat, Gem or project, then work through the daily prompts in Section 12. Gemini, please follow these working rules for the whole project:"));
c.push(B("**Ask before building.** Before writing any code, restate the plan in your own words and ask up to five clarifying questions. Wait for answers."));
c.push(B("**Small pieces.** Produce one function, one test file or one component at a time, not the whole project."));
c.push(B("**Targeted edits after the first draft.** When changing code that already exists, say exactly what to add and what to remove, and where. Do not reprint whole functions or whole files."));
c.push(B("**Never invent facts.** Do not make up addresses, transaction hashes, severity counts, library APIs or compiler behaviour. If unsure, say so and tell me how to check."));
c.push(B("**Explain as you go.** The builder is learning Solidity. After each piece of code give a short explanation of why it is written that way, and what an auditor would check in it."));
c.push(B("**Be honest about limits.** Do not claim the registry proves more than it does (see Section 7). If a requirement in this document seems wrong, say so instead of silently working around it."));
c.push(B("**Flag your own uncertainty.** If you are not sure a Foundry command, flag or cheatcode exists, say so and give the command to run to confirm (for example `forge --help`)."));

// 2
c.push(H1("2. Project summary"));
c.push(P("An auditor signs an on-chain record that links three things: the code hash of a deployed contract, the hash of their audit report, and a count of findings by severity. Anyone can then check that this exact build was audited, and see whether the code at that address has changed since."));
c.push(P("**The problem it addresses:** after an audit, it is hard to know that the code running on-chain is the code that was reviewed. The registry makes that link public, checkable and timestamped."));
c.push(P("**The first real entry** is the builder's own PuppyRaffle audit report, attested on Sepolia. The demo is: run `sha256sum report.md`, show the same hash on-chain, show the PoC tests passing next to it, then show the Verify page turning green."));
c.push(P("**Where it fits:** the project is meant for a hackathon with a \"researcher\" story and combines with the builder's earlier disclosure work: find, disclose, fix, attest."));
c.push(NOTE("**Originality, stated honestly:** attestation registries already exist (the Ethereum Attestation Service is the best-known). This project is not claiming to invent attestations. What is specific here is the audit-specific record, the severity counts, and the binding to an exact on-chain build that the contract checks itself. The README must say this plainly."));
c.push(P("**Why this scope:** a finished project with a threat model beats an ambitious unfinished one. Every decision below favours finishing."));

// 3
c.push(H1("3. Builder context"));
c.push(B("Learning smart contract security auditing; long-term goal is professional auditing. Began from a beginner coding baseline with no prior Solidity, so explanations matter."));
c.push(B("Has a day job Monday to Friday. Work happens in evening sessions (roughly 1.5 to 3 hours) and on weekends. Sunday afternoon is the largest block. Plan each day so that one session is enough."));
c.push(B("Tooling: Foundry (forge, cast, anvil), Git and GitHub, Sepolia testnet, a browser wallet. Development is done in a Linux/WSL-style environment."));
c.push(B("Subscription: Gemini Plus. Keep chats focused to stay within usage limits: reuse this document instead of re-explaining the project."));
c.push(B("The security angle is the point. The submission should show what an auditor would insist on: tests that attack the contract, a threat model, and an honest limitations section."));

// 4
c.push(H1("4. Design decisions (locked)"));
c.push(table([2700, 6326], ["Decision", "Choice and reason"], [
  ["Contracts", "One contract, `AttestationRegistry`. No upgradeability, no owner, no admin keys, no fees. Fewer privileged roles means fewer things to audit."],
  ["Who can attest", "Anyone (permissionless). The auditor is `msg.sender`. Trust comes from who the address is, not from the contract (see Limitations)."],
  ["Build hash source", "The contract reads `target.codehash` itself (the EXTCODEHASH opcode). It is **not** self-declared. The caller also passes `expectedCodehash` and the call reverts if they differ, so an upgrade or redeploy between review and transaction cannot slip through."],
  ["Report hash", "SHA-256 of the exact `report.md` file, stored as `bytes32`. SHA-256 is used because anyone can reproduce it with `sha256sum` or in the browser with `crypto.subtle`. The code hash stays keccak256, because that is what EXTCODEHASH returns."],
  ["Mutability", "Append-only. No function overwrites or deletes a record. The only change allowed after creation is `revoke`, by the original auditor, and it is one-way."],
  ["Duplicates", "A duplicate key `keccak256(abi.encode(auditor, target, codehash, reportHash))` is stored once. The same exact record cannot be submitted twice, and a revoked record cannot be resurrected by resubmitting it."],
  ["Severity counts", "Five buckets: critical, high, medium, low, informational. Each `uint16`, with a sanity cap `MAX_COUNT` (suggest 500 per bucket; justify the number in the README). Zero is allowed, since a clean audit is legitimate."],
  ["Chain", "One deployment per chain. Chain is Sepolia for the demo. The chain id is not stored, because it is fixed per deployment; the frontend shows the chain."],
  ["Report location", "Optional `reportURI` string, **emitted in the event only, not stored**, to keep gas low. The hash is the source of truth; the URI is a convenience."],
  ["Solidity", "Pin one exact 0.8.x version in `foundry.toml` and the pragma. Use custom errors, not revert strings."],
  ["Frontend", "Vite, plain JavaScript or TypeScript, and viem. No backend. Two pages: Verify (primary) and Attest."],
]));
c.push(gap());

// 5
c.push(H1("5. Contract specification"));
c.push(H2("5.1 Data and interface sketch"));
c.push(P("This is a sketch to anchor the design, not final code. Gemini should write the real contract in small steps (Section 12) and may propose improvements, explaining each one."));
c.push(...CODE([
  "struct Attestation {",
  "    address auditor;",
  "    address target;",
  "    uint64  timestamp;",
  "    bytes32 codehash;      // read on-chain at attest time",
  "    bytes32 reportHash;    // sha256 of report.md",
  "    uint16  critical;",
  "    uint16  high;",
  "    uint16  medium;",
  "    uint16  low;",
  "    uint16  informational;",
  "    bool    revoked;",
  "}",
  "",
  "function attest(address target, bytes32 expectedCodehash, bytes32 reportHash,",
  "                uint16 critical, uint16 high, uint16 medium, uint16 low,",
  "                uint16 informational, string calldata reportURI) external returns (uint256 id);",
  "function revoke(uint256 id) external;",
  "function getAttestation(uint256 id) external view returns (Attestation memory);",
  "function idsByTarget(address target, uint256 offset, uint256 limit) external view returns (uint256[] memory);",
  "function targetCount(address target) external view returns (uint256);",
  "function isCurrent(uint256 id) external view returns (bool); // not revoked AND target.codehash == stored codehash",
]));
c.push(H2("5.2 Errors and events"));
c.push(table([2900, 6126], ["Item", "When it fires"], [
  ["`NotAContract`", "Target has no code: zero address, an EOA, or a self-destructed account. Check `target.code.length > 0`. Note that an empty account has codehash 0 and a code-less account has the hash of empty bytes, so do not rely on a single comparison."],
  ["`CodehashMismatch`", "`expectedCodehash` differs from `target.codehash`."],
  ["`ZeroReportHash`", "`reportHash == bytes32(0)`."],
  ["`CountTooHigh`", "Any severity count is greater than `MAX_COUNT`."],
  ["`DuplicateAttestation`", "Same auditor, target, codehash and report hash already recorded (including revoked ones)."],
  ["`UnknownAttestation`", "`id` does not exist."],
  ["`NotAuditor`", "Caller of `revoke` is not the original auditor."],
  ["`AlreadyRevoked`", "`revoke` called on a revoked record."],
  ["`event Attested`", "id, auditor (indexed), target (indexed), codehash, reportHash, the five counts, reportURI."],
  ["`event Revoked`", "id (indexed), auditor (indexed)."],
]));
c.push(gap());
c.push(H2("5.3 Invariants to test"));
c.push(B("Attestation ids only increase; no record is ever removed."));
c.push(B("`revoked` can go from false to true, never from true to false."));
c.push(B("Stored `auditor`, `target`, `codehash`, `reportHash` and counts never change after creation."));
c.push(B("At creation, the stored `codehash` equals `target.codehash`."));
c.push(B("Only the original auditor can revoke their own record."));
c.push(B("No state-changing function makes an external call other than reading `codehash`, so reentrancy is not reachable. Document this in the README rather than adding a guard that does nothing."));

// 6
c.push(H1("6. Attack surface: tests the contract must pass"));
c.push(P("This section is what makes the project an auditor's project. Every row becomes at least one Foundry test, and the README gets a short section called \"Attacks I tried and how the contract stops them\" built from this table. This section is worth more than extra features."));
c.push(table([500, 3000, 3000, 2526], ["#", "Attack or abuse", "Expected result", "Test idea"], [
  ["1", "Someone else tries to overwrite another auditor's attestation", "Impossible: no write path touches an existing record. A new attest creates a new id under the attacker's own address.", "Attacker attests the same target; assert the original record is unchanged."],
  ["2", "Someone tries to delete an attestation", "No delete function exists. Only `revoke` exists, and only for the original auditor.", "Assert record still readable after attacker calls revoke (reverts `NotAuditor`)."],
  ["3", "Non-auditor calls `revoke`", "Reverts `NotAuditor`.", "Call from a third address with `vm.prank`."],
  ["4", "Original auditor revokes twice", "Second call reverts `AlreadyRevoked`.", "Two calls in sequence."],
  ["5", "Same attestation submitted twice", "Second call reverts `DuplicateAttestation`.", "Identical arguments twice."],
  ["6", "Resubmit after revoking to bring it back", "Still reverts `DuplicateAttestation`; revoked stays revoked.", "Attest, revoke, attest again."],
  ["7", "Zero report hash", "Reverts `ZeroReportHash`.", "Pass `bytes32(0)`."],
  ["8", "Target is zero address or an EOA", "Reverts `NotAContract`.", "Both inputs."],
  ["9", "Wrong `expectedCodehash`", "Reverts `CodehashMismatch`.", "Pass a random hash."],
  ["10", "Severity count above cap", "Reverts `CountTooHigh`. Test the boundary: `MAX_COUNT` passes, `MAX_COUNT + 1` reverts, for each of the five buckets.", "Five boundary tests plus one fuzz test."],
  ["11", "Code at the address changes after attestation", "`isCurrent` returns false while the record stays readable.", "Attest, then `vm.etch` different bytecode at the target; assert `isCurrent == false`."],
  ["12", "Spam: strangers attest a target they never reviewed", "Allowed by design (permissionless). Mitigation is off-chain: pagination, frontend filter by auditor address, README Limitations.", "Many attestations from different addresses; assert pagination returns correct slices."],
  ["13", "Unbounded array read", "`idsByTarget` takes `offset` and `limit` and never loops over the whole array in a state-changing call.", "Offset beyond length returns empty; limit larger than remaining is clamped."],
  ["14", "Race between review and transaction (target upgraded in between)", "`expectedCodehash` makes the call revert.", "Etch new code, then attest with the old expected hash."],
  ["15", "Fuzz and invariants", "Invariants in 5.3 hold under random call sequences.", "Foundry invariant test with a handler contract."],
]));
c.push(gap());

// 7
c.push(H1("7. What the registry cannot prove (Limitations section)"));
c.push(P("Write this section in the README in plain language. It shows a security mindset, so do not soften it."));
c.push(B("**It proves a key said something, not that the audit was good.** A registry records that address X signed a statement. It says nothing about the quality of the review."));
c.push(B("**Anyone can attest a project they never reviewed.** The contract is permissionless by design."));
c.push(B("**It cannot stop a fake auditor from creating an account.** Identity is not solved on-chain."));
c.push(B("**How a reader should judge an attester:** look at the address history and the other attestations it has made, check that the linked public report exists and hashes to the stored value, look for the same address on the auditor's known public profiles, and read the report's findings against the code."));
c.push(B("**What the build hash does prove:** the contract itself reads the code hash of the target at attest time, so the hash is verified on-chain, not self-declared. It proves which bytecode was at that address at that moment."));
c.push(B("**What the build hash does not prove:** that the bytecode was compiled from the source files the auditor actually reviewed. Linking source to bytecode needs a reproducible build: a tagged commit, pinned compiler version and settings, and a comparison of compiled `deployedBytecode` to on-chain code. Even then, immutables, constructor arguments, library linking and the metadata hash can make the bytes differ, so document the exact procedure used for PuppyRaffle and its caveats. Do not imply the contract verifies this."));
c.push(B("**Proxies:** the code hash of a proxy covers only the proxy. Attest the implementation address too, and say so. A proxy whose implementation is switched keeps the same proxy code hash, so `isCurrent` will not notice; state this as a known gap."));
c.push(B("**Off-chain data:** the report file and any URI can disappear. The hash proves what the file was, not that it is still available."));
c.push(B("**Not original as a concept:** say that attestation services exist and explain what this adds."));

// 8
c.push(H1("8. First entry: the PuppyRaffle attestation"));
c.push(P("Use the real audit, not a dummy record. Follow this order exactly, because editing the report after hashing changes the hash and breaks the demo."));
c.push(B("**Freeze the report.** Finish `report.md`, commit it, then create and push an annotated tag, for example `audit-puppyraffle-v1`. Never edit that file again."));
c.push(B("**Hash from the tag, not the working copy.** Run `git show audit-puppyraffle-v1:report.md | sha256sum` and compare with `sha256sum report.md`. They must match. Line endings (CRLF versus LF) change the hash, so use the tagged file as the reference."));
c.push(B("**Check the pragma and constructor.** Read PuppyRaffle's `pragma` and constructor arguments before deploying. The registry may use a newer compiler than PuppyRaffle; compile each with its own settings. Ask Gemini to help but verify with `forge build`."));
c.push(B("**Deploy PuppyRaffle to Sepolia and verify the source on Etherscan.** It is a deliberately vulnerable training codebase: testnet only, and say so in the README."));
c.push(B("**Fill in the severity counts yourself** from the real report. Gemini must not guess them."));
c.push(B("**Read the on-chain codehash** with `cast codehash <address> --rpc-url sepolia`. Gemini should confirm the exact command or flag with `cast --help` rather than assume."));
c.push(B("**Call `attest`** with the target, that codehash as `expectedCodehash`, the report hash as `0x` plus the SHA-256 hex, the counts, and the URI of the tagged report on GitHub."));
c.push(B("**Record:** the tag name and commit, the report hash, the registry address, the PuppyRaffle address, the attestation transaction link. These go in the README and the demo."));
c.push(B("**Demo order:** terminal `sha256sum`, then the on-chain record, then the PoC test passing, then the Verify page showing CURRENT in green."));
c.push(NOTE("Optional second demo beat: deploy a slightly modified build of the target and show the Verify page reporting a code change. It is quick to do and shows the point of the project."));

// 9
c.push(H1("9. Frontend specification"));
c.push(H2("9.1 Verify page (primary)"));
c.push(B("Input: a contract address. The network is Sepolia."));
c.push(B("Read attestations through `idsByTarget` with pagination, then `getAttestation` for each."));
c.push(B("For each record show: auditor address, severity counts, report hash, timestamp, a link to the transaction, and a status badge."));
c.push(B("Status: **CURRENT** (green) when `isCurrent` is true; **CODE CHANGED** (red) when the live code hash differs; **REVOKED** (grey) when revoked."));
c.push(B("A \"check a report file\" box: the user drops a file, the browser computes SHA-256 with `crypto.subtle.digest`, and the page says whether it matches the stored report hash."));
c.push(B("A filter by auditor address, and a visible note that anyone can attest any address."));
c.push(H2("9.2 Attest page"));
c.push(B("Wallet connect with viem. Inputs: target address, report file, five counts, optional URI."));
c.push(B("The page computes the file's SHA-256 and fetches the target's current code hash, shows both for the user to confirm, then sends the transaction."));
c.push(B("Clear error messages mapped from the custom errors in Section 5.2."));
c.push(H2("9.3 Non-goals"));
c.push(P("No backend, no database, no indexer, no login, no multi-chain support, no signatures-based attesting (it would add attack surface and time). Mention these as future work."));

// 10
c.push(H1("10. Seven-day plan"));
c.push(P("Each day is sized for one evening session, except Sunday. The attack tests sit in the middle of the week on purpose so they do not get squeezed out at the end. If a day slips, use the cut list in Section 11, never the tests."));
c.push(table([1100, 2700, 3326, 1900], ["Day", "Goal", "Tasks", "Done when"], [
  ["**Day 1** Sat 19 Dec (night)", "Spec and setup", [
    "Create the repo and run `forge init`.",
    "Put this brief in the repo as `docs/brief.md`.",
    "Freeze `report.md`, then tag and push it (Section 8, first two steps).",
    "Set up the Gemini chat or Gem with this document.",
  ], "Repo on GitHub, report tag pushed, Gemini has answered its clarifying questions."],
  ["**Day 2** Sun 20 Dec (from 1pm)", "The contract", [
    "Write the struct, `attest`, `revoke`, views and events in small steps.",
    "Add custom errors and input checks.",
    "A few happy-path tests to prove it works.",
  ], "`forge build` clean and happy-path tests pass."],
  ["**Day 3** Mon 21 Dec", "Attack tests (middle of the week)", [
    "Implement every row of the Section 6 table.",
    "Add the fuzz test and the invariant test with a handler.",
    "Run the contract through a self-review as an auditor and write down anything you find.",
  ], "All 15 rows covered, `forge test` green, notes for the README."],
  ["**Day 4** Tue 22 Dec", "Deploy and first entry", [
    "Deploy the registry and PuppyRaffle to Sepolia and verify both on Etherscan.",
    "Attest the PuppyRaffle report (Section 8).",
    "Save every address, hash and transaction link.",
  ], "Real attestation on-chain; `sha256sum` matches the stored hash."],
  ["**Day 5** Wed 23 Dec", "Verify page", [
    "Scaffold Vite and viem.",
    "Read and display attestations with pagination and status badges.",
    "Add the report file hash checker.",
  ], "Verify page shows the PuppyRaffle entry as CURRENT."],
  ["**Day 6** Thu 24 Dec", "Attest page and README", [
    "Build the Attest page.",
    "Write the README: problem, how it works, attacks tried, Limitations, addresses.",
    "Deploy the frontend (Vercel or GitHub Pages).",
  ], "Live URL works; README has attacks and limitations sections."],
  ["**Day 7** Fri 25 Dec (holiday)", "Ship", [
    "Record a 2 to 3 minute demo (terminal hash, on-chain record, PoC test, Verify page).",
    "Trim and compress the video with your usual ffmpeg workflow.",
    "Final end-to-end check from a clean clone, then submit.",
  ], "Submission sent with repo, live URL and video."],
]));
c.push(gap());

// 11
c.push(H1("11. Definition of done and cut list"));
c.push(H2("Must have (ship nothing less)"));
c.push(B("Contract with the behaviour in Section 5, deployed and verified on Sepolia."));
c.push(B("Tests covering all 15 rows of Section 6, plus fuzz and invariant tests, passing."));
c.push(B("Real PuppyRaffle attestation on-chain, reproducible with `sha256sum`."));
c.push(B("Verify page working against that entry."));
c.push(B("README with \"Attacks I tried and how the contract stops them\" and \"Limitations\"."));
c.push(B("Demo video."));
c.push(H2("Cut first if time runs short (in this order)"));
c.push(B("1. The optional modified-build demo."));
c.push(B("2. Styling polish on the frontend."));
c.push(B("3. The Attest page (the attestation can be sent with `cast send` and shown in the demo)."));
c.push(B("4. The auditor filter on the Verify page."));
c.push(H2("Stretch only if everything above is done"));
c.push(B("A short note connecting this to the earlier disclosure work (find, disclose, fix, attest)."));
c.push(B("A script that automates the reproducible-build comparison from Section 7."));

// 12
c.push(H1("12. Prompt library for Gemini"));
c.push(P("Paste the prompt for the day you are on. Each assumes this document is already in the chat."));
const prompts = [
  ["Day 1: kickoff", "Read the project brief. Restate the plan in your own words, list any contradictions or risks you see in the design decisions, and ask me up to five clarifying questions. Do not write code yet."],
  ["Day 2: contract", "Write only the struct, state variables, errors and events for AttestationRegistry from Section 5. Then stop and explain each choice. After I confirm, we will add attest, then revoke, then the views, one at a time."],
  ["Day 2: review", "Here is my contract. List what to add or remove, line by line, to fix any problems. Do not rewrite the whole file. For each change, say which attack or invariant from the brief it relates to."],
  ["Day 3: tests", "Write the Foundry test for row [N] of the Section 6 table only. Use vm.prank, vm.expectRevert with the custom error selector, and vm.etch where relevant. Then tell me what a bug in the contract would look like that this test would catch."],
  ["Day 3: fuzz and invariants", "Write a fuzz test for the severity-count boundary and an invariant test with a handler contract for the invariants in Section 5.3. Explain how the handler guides the fuzzer."],
  ["Day 4: deploy", "Give me a step-by-step Foundry deployment and Etherscan verification procedure for Sepolia, using environment variables for keys. For any command or flag you are not sure about, tell me how to confirm it with --help before I run it."],
  ["Day 5: verify page", "Scaffold the Verify page with Vite and viem. Start with only: address input, read ids with pagination, display one record. Give me the file list first, then the code for one file at a time."],
  ["Day 6: README", "Using my test names and the Section 6 and Section 7 tables, draft the README sections 'Attacks I tried and how the contract stops them' and 'Limitations'. Keep claims strictly within what the contract and tests do."],
  ["Day 7: final check", "Act as a reviewer. Read my README and list every claim that is not backed by a test, a transaction or a command I can show in the demo. Then list what a judge is most likely to ask about, with a one-sentence honest answer for each."],
];
c.push(table([2300, 6726], ["When", "Prompt"], prompts.map((p) => [`**${p[0]}**`, p[1]])));
c.push(gap());

// 13
c.push(H1("13. Useful commands (confirm flags with --help)"));
c.push(...CODE([
  "forge init attestation-registry",
  "forge build",
  "forge test -vvv",
  "forge test --match-test testRevokeByNonAuditor -vvv",
  "forge coverage",
  "",
  "sha256sum report.md",
  "git show audit-puppyraffle-v1:report.md | sha256sum",
  "git tag -a audit-puppyraffle-v1 -m \"Report frozen for attestation\"",
  "git push origin audit-puppyraffle-v1",
  "",
  "cast codehash <TARGET_ADDRESS> --rpc-url $SEPOLIA_RPC_URL",
  "cast call <REGISTRY> \"isCurrent(uint256)(bool)\" 0 --rpc-url $SEPOLIA_RPC_URL",
]));
c.push(P("Never commit private keys or RPC keys. Use a throwaway wallet funded from a Sepolia faucet for deployment.", { run: { italics: true } }));

// ---------- document ----------
const doc = new Document({
  creator: "0xpen",
  title: "Audit Attestation Registry - Project Brief for Gemini",
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 52, bold: true, color: "1F3864" },
        paragraph: { spacing: { before: 0, after: 80 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 30, bold: true, color: "1F3864" },
        paragraph: { spacing: { before: 320, after: 120 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 24, bold: true, color: "2F5496" },
        paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: {
    config: [{
      reference: "bullets",
      levels: [
        { level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 560, hanging: 280 } } } },
        { level: 1, format: LevelFormat.BULLET, text: "\u2013", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 1000, hanging: 280 } } } },
      ],
    }],
  },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1200, left: 1440, right: 1440 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
      children: [new TextRun({ text: "Audit Attestation Registry \u2014 brief for Gemini", font: FONT, size: 16, color: "7F7F7F" })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: "Page ", font: FONT, size: 16, color: "7F7F7F" }),
        new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: "7F7F7F" })] })] }) },
    children: c,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.mkdirSync("/mnt/user-data/outputs", { recursive: true });
  fs.writeFileSync("/mnt/user-data/outputs/attestation-registry-gemini-brief.docx", buf);
  console.log("ok");
});
