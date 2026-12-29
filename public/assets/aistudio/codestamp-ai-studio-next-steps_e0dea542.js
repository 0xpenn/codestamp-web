// Run with: node codestamp-ai-studio-next-steps.js   (needs: npm install docx)
const fs = require("fs");
const path = require("path");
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
const PROMPT = (lines) =>
  lines.map((l) =>
    new Paragraph({
      spacing: { after: 70, line: 260 },
      shading: { type: ShadingType.CLEAR, fill: "EAF1FB" },
      border: { left: { style: BorderStyle.SINGLE, size: 18, color: "2F5496", space: 8 } },
      indent: { left: 200, right: 120 },
      children: runs(l, { size: 19 }),
    })
  ).concat([new Paragraph({ spacing: { after: 100 }, children: [] })]);

const c = [];
c.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: "CodeStamp: AI Studio Next Steps", font: FONT })] }));
c.push(P("Frontend plan, master prompt and checklists for the Stellar (Soroban) audit attestation registry", { run: { size: 24, color: "595959" } }));
c.push(P("Written Tuesday 22 December 2026. Hackathon deadline: Monday 28 December 2026 (confirm the exact time and timezone). Six working days left, Sunday 27 December is the safety buffer.", { run: { size: 20, color: "595959" } }));

// 1
c.push(H1("1. Status and decisions"));
c.push(table([2300, 6726], ["Item", "State"], [
  ["**Done**", "Registry v1 contract (6 functions, 7 errors, 10 passing tests), deployed to Stellar testnet. `demo-vault` deployed and attested as ID `0` on v1."],
  ["**Decided**", ["PuppyRaffle becomes the real, headline attestation. `demo-vault` is only an illustration of the live check (CURRENT versus CODE CHANGED).", "Registry v2 takes a `String` target instead of a Stellar `Address`, because PuppyRaffle is not on Stellar.", "Frontend is built in Google AI Studio as a static app: no backend, no Gemini calls."]],
  ["**Open checks**", ["Re-run `sha256sum report.md` for `demo-vault` and compare with the stored hash (the pasted value was 63 characters, so a character was lost).", "Push and tag the `demo-vault` repo as `audit-demo-vault-v1`.", "Finalise the PuppyRaffle report before hashing it (Section 3, Step B)."]],
  ["**Not yet built**", "The frontend. The exported AI Studio project has an empty `App.tsx`, no Stellar SDK, no Freighter, and unused `express`, `@google/genai` and Gemini-key scaffolding."],
]));
c.push(gap());
c.push(NOTE("**Order matters.** Settle and deploy contract v2 first. If AI Studio builds against the v1 interface (`Address` target) you will redo the frontend. Everything in Sections 3 to 5 comes before the master prompt in Section 7."));

// 2
c.push(H1("2. Schedule to the deadline"));
c.push(table([1700, 2300, 3426, 1600], ["Day", "Goal", "Work", "Done when"], [
  ["**Tue 22 Dec**", "Contract v2", ["Targeted edits for `String` target, new error, updated and new tests.", "Fix the `demo-vault` report-hash check."], "`cargo test` green."],
  ["**Wed 23 Dec**", "Deploy and attest", ["Deploy v2 to testnet.", "Freeze and tag the PuppyRaffle report; attest it.", "Re-attest `demo-vault` on v2. Save every id and hash."], "Two attestations on v2; constants table filled."],
  ["**Thu 24 Dec**", "Verify page in AI Studio", ["Paste the master prompt (Section 7).", "Test against the live data, fix with small prompts, export a zip."], "Verify page passes the core tests in Section 9."],
  ["**Fri 25 Dec** (holiday)", "Complete the demo", ["Report drop box, share links, auditor filter.", "Optional: upgradeable `demo-vault` for the red CODE CHANGED state.", "Deploy the static site."], "Public URL works end to end."],
  ["**Sat 26 Dec** (night)", "README and polish", ["Attacks tried, limitations, real ids and hashes.", "Optional Attest page with Freighter."], "README done; clean clone builds."],
  ["**Sun 27 Dec**", "Demo and submit", ["Record, trim and compress the 2 to 3 minute video.", "Final end-to-end check, then submit."], "Submitted with a day to spare."],
]));
c.push(gap());

// 3
c.push(H1("3. Before AI Studio: contract v2 and first entries"));
c.push(H2("Step A. Contract v2 (targeted edits)"));
c.push(P("I have not seen `lib.rs` or `test.rs`, so these are the edits to make. Share both files and I will turn them into exact line-level add and remove instructions."));
c.push(B("**Change the type** of `target` from `Address` to `String` in `attest`, `ids_by_target`, `target_count`, the stored `Attestation` struct, and the storage keys `TargetIdAt` and `TargetCount`. Keep the field name `target` to keep the diff small."));
c.push(B("**Duplicate key:** hash the XDR of the `target` string together with the auditor, `wasm_hash` and `report_hash`. XDR strings are length-prefixed, so different targets cannot collide by concatenation."));
c.push(B("**Add** a constant `MAX_TARGET_LEN = 128` and a new error `BadTarget = 8` (appended, so codes 1 to 7 keep their numbers). In `attest`, reject an empty target or one longer than the cap."));
c.push(B("**Case and whitespace:** strings are exact, so `\"CDBY...\"` and `\"cdby...\"` would be different targets. Define a canonical format (contract ids upper-case, no spaces; labels like `src:<name>@<tag>`) and make the frontend normalise before every query and before attesting."));
c.push(B("**Tests to update and add:** all calls use `String`; empty target fails; 128 bytes passes and 129 fails; two differently-cased strings are different targets; a contract-id string and a `src:` label both work; pagination and spam tests still pass."));
c.push(B("**Optional:** rename `wasm_hash` to `build_hash` since PuppyRaffle's value is a source hash. Skip it if it would cost time; the UI can label it \"Build hash\" either way."));
c.push(H2("Step B. Freeze and attest PuppyRaffle"));
c.push(B("**Make the report final first.** Finish the remaining PoCs or cut the report to the findings you have tested. The severity counts must match the frozen report exactly. Do not claim untested findings."));
c.push(B("**Freeze:** commit `report.md` (LF line endings), create and push an annotated tag such as `audit-puppyraffle-v1`, and never edit the file again."));
c.push(B("**Report hash:** `git show audit-puppyraffle-v1:report.md | sha256sum`. Copy the full 64 characters, and compare the first and last 8 characters after pasting."));
c.push(B("**Build hash (source tree):** from a clean checkout of the tag, hash the audited source files with a fixed recipe, for example `git ls-files -- <audited-src-dir> | LC_ALL=C sort | xargs sha256sum | sha256sum`. Run it twice and from two folders; it must give the same value. Write the exact recipe into the README."));
c.push(B("**Target string:** `src:puppyraffle@audit-puppyraffle-v1`. **Report URI:** the GitHub link to the tagged report (do not use an empty string; the CLI rejected one earlier, so use a real URL)."));
c.push(B("**Attest** with the CLI, then read it back with `get_attestation` and confirm every field against your notes."));
c.push(NOTE("**Be honest in the README:** PuppyRaffle is a well-known deliberately vulnerable training repository. It is a portfolio audit, not a new discovery, and it is an off-chain subject, so nothing on Stellar can verify its build hash. `demo-vault` is the purpose-built illustration that shows the live check."));
c.push(H2("Step C. Re-attest demo-vault on v2"));
c.push(B("Use the contract id as the target string and the report you already froze (after the hash re-check). The Wasm hash is the same as before."));
c.push(B("**Optional, for the red demo state:** `demo-vault` needs an `upgrade` function (it updates its own Wasm) to change code on the same contract id. If the deployed version has none, add one in a new build, deploy, attest that build, then upgrade to a modified Wasm during the demo. Do this only after everything else works."));
c.push(H2("Step D. Collect what the prompt needs"));
c.push(B("The registry v2 contract id, and the interface printed by the CLI (confirm with `stellar contract info interface --help`). Paste it into the prompt, so AI Studio uses the real function and argument names."));
c.push(B("The ids, hashes and counts for the two attestations."));

// 4
c.push(H1("4. Configuration values for the prompt"));
c.push(P("Put these in one `src/config.ts`. Fill every `[FILL]` from real terminal output; never guess."));
c.push(table([3000, 6026], ["Constant", "Value"], [
  ["Network passphrase", "`Test SDF Network ; September 2015`"],
  ["Soroban RPC URL", "`https://soroban-testnet.stellar.org`"],
  ["Registry v2 contract id", "[FILL after deploy]"],
  ["demo-vault contract id", "`CDBYBYF2IKAT2ZOPUZHRSTQTWK2UQONT2AH3CIWQZBTZVSHO3LE4PJTL`"],
  ["Auditor address (yours)", "`GAZ4V2PAL3PDB4CPUKFOJEHKA4UAE6YFSQV2THPVR43TIGCSCH7BDRTG`"],
  ["PuppyRaffle target string", "`src:puppyraffle@audit-puppyraffle-v1` (confirm after attesting)"],
  ["PuppyRaffle build-hash recipe", "[FILL: exact command from Step B]"],
  ["Explorer links", "Stellar Lab: `https://lab.stellar.org/r/testnet/contract/<id>`; Stellar Expert (testnet) for addresses"],
  ["Max page size", "The contract clamps to 100; use 10 in the UI"],
]));
c.push(gap());

// 5
c.push(H1("5. Interface the frontend must use"));
c.push(P("Confirm exact names with the CLI output from Step D. The prompt tells AI Studio to follow the pasted interface and not invent any."));
c.push(table([3300, 5726], ["Function", "Use in the app"], [
  ["`total_count()`", "Optional footer: total attestations on this registry."],
  ["`target_count(target)`", "How many records exist for the entered target."],
  ["`ids_by_target(target, offset, limit)`", "Paginated list of record ids for the target."],
  ["`get_attestation(id)`", "Auditor, target, build hash, report hash, five severity counts, timestamp, revoked flag. The `report_uri` is event-only and is not stored, so the UI cannot show it from `get_attestation`."],
  ["`attest(...)`", "Only for the optional Attest page, signed with Freighter."],
  ["`revoke(caller, id)`", "Not needed in the UI."],
]));
c.push(gap());
c.push(table([1100, 3400, 4526], ["Code", "Error", "Message the UI should show"], [
  ["1", "ZeroWasmHash", "The build hash cannot be all zeros."],
  ["2", "ZeroReportHash", "The report hash cannot be all zeros."],
  ["3", "CountTooHigh", "A severity count is above the maximum of 1000."],
  ["4", "DuplicateAttestation", "This exact attestation already exists."],
  ["5", "UnknownAttestation", "No attestation with that id."],
  ["6", "NotAuditor", "Only the original auditor can revoke."],
  ["7", "AlreadyRevoked", "This attestation is already revoked."],
  ["8", "BadTarget (v2)", "Target must be 1 to 128 characters."],
]));
c.push(gap());

// 6
c.push(H1("6. How to work in AI Studio efficiently"));
c.push(B("**One complete first prompt, then small ones.** The master prompt in Section 7 carries the full spec, so AI Studio does not guess. After that, send one change per prompt."));
c.push(B("**Build the Verify page first** and test it against the live data before adding anything else."));
c.push(B("**Paste real evidence into fix prompts:** the exact error, the browser console output, and a screenshot. \"It does not work\" wastes a round."));
c.push(B("**Save after every working milestone.** Download the zip, and use the GitHub export if your version has one (check its menu). You have already lost work once to an expired session. Name each save, for example `verify-v1`."));
c.push(B("**Check `package.json` after each prompt.** Make sure `express`, `@google/genai` and `dotenv` have not come back, and that only `@stellar/stellar-sdk` (and later the Freighter API) were added."));
c.push(B("**Never paste private keys, seed phrases or tokens** into AI Studio or any prompt. The Verify page needs no wallet; the Attest page signs only through Freighter."));
c.push(B("**Verify its claims yourself.** For every on-chain read, compare the page's output with the CLI (`stellar contract info hash --id <id> --network testnet`). If it shows a hash you cannot reproduce, do not demo it."));
c.push(B("**Ask it to state its assumptions** at the end of each reply, especially which SDK call it used for the live Wasm hash."));

// 7
c.push(H1("7. The master prompt (paste into AI Studio)"));
c.push(P("Replace each [FILL] with real values first. This is deliberately long: one complete prompt avoids many rounds."));
c.push(...PROMPT([
  "**Role and goal.** Build CodeStamp, a static single-page web app on Stellar (Soroban) **testnet** that lets anyone verify audit attestations stored in a registry contract. The main page is **Verify**. No wallet is needed to verify.",
  "**Hard constraints.** No backend, no server, no Gemini or other AI API calls, no environment secrets. Remove `express`, `@google/genai`, `dotenv` and any server code, and remove the server-side-Gemini capability from `metadata.json`. Use Vite, React and TypeScript. Add `@stellar/stellar-sdk`. Never invent contract function names, ids, hashes or RPC methods; use only the values below. Put all constants in `src/config.ts`.",
  "**Config.** Network passphrase `Test SDF Network ; September 2015`. RPC `https://soroban-testnet.stellar.org`. Registry id: [FILL]. demo-vault id: `CDBYBYF2IKAT2ZOPUZHRSTQTWK2UQONT2AH3CIWQZBTZVSHO3LE4PJTL`. PuppyRaffle target string: [FILL].",
  "**Contract interface (authoritative):** [PASTE the CLI interface output here]. Error codes: 1 ZeroWasmHash, 2 ZeroReportHash, 3 CountTooHigh, 4 DuplicateAttestation, 5 UnknownAttestation, 6 NotAuditor, 7 AlreadyRevoked, 8 BadTarget.",
  "**Verify page behaviour.** (1) A text input for a target and a Verify button; also read `?target=` from the URL and run automatically; update the URL after a search so links are shareable. Trim whitespace; if the input looks like a contract id (starts with C, 56 characters) upper-case it. (2) Call `target_count`, then `ids_by_target` with offset and limit 10 (page controls), then `get_attestation` for each id, using read-only simulation calls with a throwaway source account, not a wallet. (3) Show each record as a card: auditor address (shortened, copy button), target, severity counts, build hash, report hash, timestamp as a readable date, and a link to the contract on Stellar Lab. (4) **Status badge.** If the target is a contract id: read the contract's live Wasm hash from the network (the contract instance ledger entry through RPC getLedgerEntries; tell me exactly which SDK call you used) and compare it with the record's build hash. Matching and not revoked shows green **CURRENT**; different shows red **CODE CHANGED** and shows both hashes; revoked shows grey **REVOKED**. If the target is not a contract id (for example starts with `src:`), show blue **OFF-CHAIN SUBJECT** and the text: \"This build hash cannot be checked on-chain. Recompute it from the tagged source using the recipe in the README.\" (5) **Report check.** A drop zone per record: the user drops a file, the browser computes SHA-256 with `crypto.subtle.digest`, and the page says match or mismatch against the stored report hash, showing both. Add a note that CRLF line endings change the hash. (6) An auditor filter (paste an address to show only that auditor's records). (7) A permanent notice: \"Anyone can attest any target. A record shows who signed, not that the audit was good.\" (8) Loading, empty (\"No attestations found\") and error states; map contract error codes to plain messages; show a clear message if the RPC is unreachable.",
  "**Design.** Clean, trust-oriented, responsive down to 360px, light and dark mode, accessible contrast, badges that do not rely on colour alone (icon plus text). Use lucide-react icons. Show short examples under the input (the demo-vault id and the PuppyRaffle string) as clickable chips.",
  "**Do not build yet:** the Attest page. Leave a stubbed nav item.",
  "**Output.** Build the app, then list your assumptions, every npm dependency you added, and the exact SDK calls used for each RPC step.",
]));

// 8
c.push(H1("8. Follow-up prompts (one change each)"));
c.push(table([2500, 6526], ["Purpose", "Prompt"], [
  ["Dependencies check", "List `package.json` dependencies. Remove anything unused, especially express, @google/genai and dotenv, and confirm the app builds with `npm run build` and has no server code."],
  ["Live hash fix", "The live Wasm hash for [id] shows [value] in the page but the CLI shows [value]. Here is the code that reads it and the console output: [paste]. Fix only this."],
  ["Error mapping", "Make the page show the plain-language message for contract error codes 1 to 8 and for network failures. Show the raw code in small text."],
  ["Share links", "Add a Copy link button to each search result that copies the page URL with ?target= and keeps the current page number."],
  ["Mobile", "Fix layout at 360px width: hashes must wrap or truncate with a copy button, and nothing may scroll sideways."],
  ["Attest page", "Add an Attest page using the Freighter API. Fields: target, build hash, report file (hash it in the browser and show the value), five counts, report URI. Show all values for confirmation before signing, warn about typos in the target, and map error codes. Never ask for a secret key."],
  ["Demo mode", "Add three chips on the Verify page that load the demo-vault, PuppyRaffle and an unknown-target example."],
  ["About page", "Add a short About section: what the registry proves, what it does not (anyone can attest, build hash is declared by the auditor), and a link to the repository."],
]));
c.push(gap());

// 9
c.push(H1("9. Acceptance tests for the Verify page"));
c.push(P("Run these before exporting a milestone and again before submitting. Check each result against the CLI, not just the screen."));
c.push(table([3000, 3300, 2726], ["Case", "Expected result", "Check against"], [
  ["demo-vault id (code unchanged)", "Record shown, green CURRENT, hashes equal.", "`stellar contract info hash --id`"],
  ["demo-vault after an upgrade (optional)", "Red CODE CHANGED, both hashes shown.", "Same command, new hash"],
  ["PuppyRaffle target string", "Blue OFF-CHAIN SUBJECT with the recipe message, correct counts.", "`get_attestation` via CLI"],
  ["A revoked record (revoke a test record)", "Grey REVOKED.", "`get_attestation`"],
  ["Unknown target", "\"No attestations found\".", "`target_count`"],
  ["Correct `report.md` dropped", "Match.", "`sha256sum report.md`"],
  ["Wrong or edited file dropped", "Mismatch, both hashes shown.", "`sha256sum`"],
  ["CRLF copy of the report", "Mismatch with the CRLF note visible.", "`sha256sum`"],
  ["Lower-case or padded contract id", "Normalised, same result as the correct id.", "Manual"],
  ["More than 10 records for one target", "Pagination works; no duplicate or missing ids.", "`ids_by_target`"],
  ["RPC blocked (offline test)", "Clear error state, no crash.", "Browser dev tools"],
  ["360px wide screen", "No horizontal scroll; hashes copyable.", "Browser dev tools"],
]));
c.push(gap());

// 10
c.push(H1("10. Export and deployment"));
c.push(B("**Export** the project (zip or GitHub, whichever your AI Studio offers) after each milestone, then run `npm install` and `npm run build` locally in WSL to prove the exported code builds outside AI Studio."));
c.push(B("**Host as a static site.** Because there is no backend, deploy the `dist/` folder to a static host such as Vercel, Netlify or GitHub Pages. AI Studio's own deploy option runs the app on Google Cloud Run; that also works for a demo but is more than a static app needs. Pick one and keep it."));
c.push(B("**Keep secrets out.** The scaffold's example file mentions `GEMINI_API_KEY`; after removing the Gemini pieces, delete that setup so no key is ever needed or exposed."));
c.push(B("**Repository:** one public repository with the contract, tests, frontend and README, or two linked repositories. Tag the final commit."));

// 11
c.push(H1("11. Demo video and submission checklist"));
c.push(table([700, 5000, 3326], ["#", "Demo beat (2 to 3 minutes)", "Shows"], [
  ["1", "The problem in one sentence: is the code running on-chain the code that was audited?", "Voice only"],
  ["2", "Terminal: `sha256sum report.md` for PuppyRaffle, then the same hash on-chain via the Verify page.", "Report hash binds to real work"],
  ["3", "PuppyRaffle PoC test passing in the terminal.", "The finding is real"],
  ["4", "Verify page: demo-vault shows green CURRENT with live and attested hashes side by side.", "The live check"],
  ["5", "Optional: upgrade demo-vault, refresh, red CODE CHANGED.", "The point of the project"],
  ["6", "Test output: the attacks tried, then the Limitations paragraph on screen.", "Security mindset"],
]));
c.push(gap());
c.push(H2("Before submitting"));
c.push(B("Public URL opens on a phone and a laptop."));
c.push(B("README has: problem, how it works, attacks tried and how the contract stops them, Limitations, all ids and hashes, the PuppyRaffle hash recipe, how to verify an entry yourself, and credit for what already exists on Stellar."));
c.push(B("Every id and hash in the README and video matches terminal output. Remember the testnet can be reset, so keep screenshots and transaction hashes."));
c.push(B("Video trimmed and compressed with your usual ffmpeg workflow."));
c.push(B("Fresh clone builds and tests pass. No secrets in the repository."));
c.push(B("Submission form completed with time to spare before the deadline."));

// 12
c.push(H1("12. Risks and what to cut"));
c.push(table([3000, 6026], ["Risk", "Plan"], [
  ["v2 refactor takes longer than one evening", "Share `lib.rs` and `test.rs` for exact edits. If it still slips, keep v1 and put PuppyRaffle in the README as linked prior work, and say so plainly."],
  ["PuppyRaffle report not final in time", "Freeze only the tested findings. A smaller true report is better than a larger one with untested claims."],
  ["AI Studio cannot read the live Wasm hash", "Show the CLI hash in the demo as a fallback and fix the page afterwards. Do not show a number you cannot reproduce."],
  ["Time runs short", "Cut in this order: upgrade demo, Attest page, auditor filter, styling polish. Never cut the acceptance tests, README attacks section or Limitations."],
  ["AI Studio session expires", "Export after every milestone; keep the zip and a Git commit for each."],
  ["Testnet reset", "Keep a script or notes to redeploy and re-attest in minutes; keep screenshots in the repo."],
]));

const doc = new Document({
  creator: "0xpen",
  title: "CodeStamp - AI Studio Next Steps",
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
  numbering: { config: [{ reference: "bullets", levels: [
    { level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 560, hanging: 280 } } } },
    { level: 1, format: LevelFormat.BULLET, text: "\u2013", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1000, hanging: 280 } } } },
  ] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1200, left: 1440, right: 1440 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
      children: [new TextRun({ text: "CodeStamp \u2014 AI Studio next steps", font: FONT, size: 16, color: "7F7F7F" })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: "Page ", font: FONT, size: 16, color: "7F7F7F" }),
        new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: "7F7F7F" })] })] }) },
    children: c,
  }],
});
Packer.toBuffer(doc).then((buf) => {
  const outPath = path.resolve(process.cwd(), "codestamp-ai-studio-next-steps.docx");
  fs.writeFileSync(outPath, buf);
  console.log(`Generated: ${outPath}`);
});
