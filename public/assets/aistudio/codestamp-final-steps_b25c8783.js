// Run with: node codestamp-final-steps.js   (needs: npm install docx)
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
const c = [];
c.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: "CodeStamp: Final Steps", font: FONT })] }));
c.push(P("Frontend done. What is left, in order, to submit before 02:00 WAT on Tuesday 29 December 2026.", { run: { size: 24, color: "595959" } }));
c.push(NOTE("**Confirm the real deadline in WAT first.** \"Monday 28 December 23:59\" is 00:59 WAT on the 29th in UTC, 08:59 WAT in US Pacific time, and 12:59 WAT \"anywhere on Earth\". If the true cut-off is earlier than 02:00 WAT, move every time below earlier by the same amount."));

c.push(H1("1. Rules until you submit"));
c.push(B("**Never edit the frozen `report.md`.** A change means a new tag and a new hash. Corrections go in the README."));
c.push(B("**Every hash on screen must be reproducible** with `sha256sum` or the Stellar CLI. If it is not, leave it out of the demo."));
c.push(B("**64 characters, always.** `echo -n <hash> | wc -c` must print 64. Compare the first and last 8 characters after pasting."));
c.push(B("**No secrets in the repository.** No keys, seed phrases, tokens or `.env` files."));
c.push(B("**Commit after each step.** Keep your last working frontend deployed until the new one is proven."));

c.push(H1("2. Ordered steps"));
c.push(H2("Step 1. Finish the PuppyRaffle freeze (about 20 minutes)"));
c.push(P("You are at: `.gitattributes` and `puppyraffle/README.md` created. Now commit, tag, push and record the hashes. Run in `~/audit-portfolio`, in the same terminal where `HASH` is still set."));
c.push(...CODE([
  "git add .gitattributes puppyraffle/README.md puppyraffle/report.md puppyraffle/ReentrancyPoC.t.sol puppyraffle/FindingsPoC.t.sol",
  "git diff --cached --stat          # exactly these five files",
  "git commit -m \"docs(puppyraffle): add audit report v1 and PoC tests\"",
  "git tag -a audit-puppyraffle-v1 -m \"PuppyRaffle audit report v1 (frozen for attestation on CodeStamp)\"",
  "R=$(git remote | head -1); B=$(git branch --show-current); echo \"$R $B\"",
  "git push $R $B && git push $R audit-puppyraffle-v1",
  "",
  "{ echo \"commit      $HASH\"",
  "  echo \"report_hash $(git show audit-puppyraffle-v1:puppyraffle/report.md | sha256sum | cut -d' ' -f1)\"",
  "  echo \"build_hash  $(sha256sum ~/2023-10-Puppy-Raffle/src/PuppyRaffle.sol | cut -d' ' -f1)\"",
  "} | tee puppyraffle/hashes.txt",
  "git add puppyraffle/hashes.txt && git commit -m \"docs(puppyraffle): record hashes for audit-puppyraffle-v1\" && git push $R $B",
]));
c.push(P("**Done when:** `hashes.txt` shows a 40-character commit and two 64-character hashes, and the tag is on GitHub."));

c.push(H2("Step 2. Registry v2: deploy and attest (about 1 hour)"));
c.push(P("Check first whether v2 already exists: `stellar contract info hash --id registry-v2 --network testnet`. If it prints a hash, skip to the attest commands. If not, apply the v2 edits from the runbook (Section 4) and run `cargo test` until green, then deploy:"));
c.push(...CODE([
  "stellar contract build",
  "stellar contract upload --wasm <path-to-wasm> --source-account <identity> --network testnet",
  "stellar contract deploy --wasm-hash <HASH-from-upload> --alias registry-v2 --source-account <identity> --network testnet",
  "",
  "# PuppyRaffle (off-chain subject)",
  "stellar contract invoke --id registry-v2 --source-account <identity> --network testnet -- attest \\",
  "  --auditor <your G... address> --target \"src:puppyraffle@audit-puppyraffle-v1\" \\",
  "  --wasm_hash <build_hash> --report_hash <report_hash> \\",
  "  --critical 0 --high 3 --medium 3 --low 0 --informational 0 \\",
  "  --report_uri <GitHub URL of the tagged report>",
  "",
  "# demo-vault (live subject)",
  "stellar contract invoke --id registry-v2 --source-account <identity> --network testnet -- attest \\",
  "  --auditor <your G... address> --target CDBYBYF2IKAT2ZOPUZHRSTQTWK2UQONT2AH3CIWQZBTZVSHO3LE4PJTL \\",
  "  --wasm_hash <demo-vault Wasm hash> --report_hash <demo-vault report hash> \\",
  "  --critical <n> --high <n> --medium <n> --low <n> --informational <n> --report_uri <URL>",
  "",
  "# read each one back and compare every field with hashes.txt",
  "stellar contract invoke --id registry-v2 --source-account <identity> --network testnet -- get_attestation --id <id>",
]));
c.push(B("Confirm any rejected flag with `--help`. Use a real, non-empty URL for `report_uri`."));
c.push(B("If a stored value is wrong, do not try to fix it: revoke it and attest again with correct values."));
c.push(P("**Done when:** both records read back identically to your notes, and you have both transaction links."));

c.push(H2("Step 3. Fill the frontend module and ship the real report files (about 45 minutes)"));
c.push(B("In `src/codestamp-core.js` fill `registryId`, `legacyRegistryId` and the two report hashes. Check it: `cp codestamp-core.js /tmp/core.mjs && node /tmp/core.mjs --selftest && node /tmp/core.mjs --check`."));
c.push(B("Export the project. Add the real report bytes by hand (never through AI Studio):"));
c.push(...CODE([
  "git show audit-puppyraffle-v1:puppyraffle/report.md > public/reports/puppyraffle-report.md",
  "cp <your frozen demo-vault report> public/reports/demo-vault-report.md",
  "printf 'public/reports/*.md -text\\n' >> .gitattributes",
  "npm install && npm run build",
  "sha256sum dist/reports/*.md        # each must equal its attested report hash",
]));
c.push(B("Check `package.json`: no `express`, `@google/genai` or `dotenv`. Delete any `.env` and key setup left over from the scaffold."));
c.push(P("**Done when:** both `sha256sum` results equal the attested report hashes."));

c.push(H2("Step 4. Acceptance tests on the built site (about 30 minutes)"));
c.push(table([3600, 5426], ["Case", "Expected"], [
  ["demo-vault contract id", "Green CURRENT; live and attested hashes equal. Cross-check: `stellar contract info hash`."],
  ["`src:puppyraffle@audit-puppyraffle-v1`", "Blue OFF-CHAIN SUBJECT, counts 0/3/3/0/0, REAL REVIEW badge."],
  ["Download the PuppyRaffle report and drop it", "MATCH."],
  ["Same file with one character changed", "MISMATCH, both hashes shown."],
  ["Lower-case contract id", "Normalised to the correct id."],
  ["Unknown target", "\"No attestations found\"."],
  ["v1 history (`?registry=` with the v1 id)", "ID 0 shows REVOKED."],
  ["360px width and dark mode", "No sideways scroll; hashes copyable."],
  ["RPC unreachable (offline)", "Clear error, no crash."],
]));
c.push(gap());

c.push(H2("Step 5. Deploy and fill the README (about 1 hour)"));
c.push(B("Deploy `dist/` to a static host (Vercel, Netlify or GitHub Pages). Open the URL in a private window on your phone and your laptop."));
c.push(B("Fill the README: `grep -n \"FILL\" README.md` lists every placeholder; fix each from the sources below until it prints nothing."));
c.push(table([3400, 5626], ["README value", "Source"], [
  ["Commit, report hash, build hash", "`puppyraffle/hashes.txt`"],
  ["Registry v2 and v1 ids", "Deploy output / evidence ledger"],
  ["PuppyRaffle and demo-vault attestation ids and transactions", "Output of the attest commands"],
  ["demo-vault Wasm hash and report hash", "`stellar contract info hash`, `sha256sum` of the demo-vault report"],
  ["Live app URL, demo video URL", "Hosting dashboard, upload page"],
  ["Link to the tagged report, repo URLs", "GitHub (`https://github.com/<you>/audit-portfolio/blob/audit-puppyraffle-v1/puppyraffle/report.md`)"],
]));
c.push(gap());
c.push(B("Keep the two PuppyRaffle test names the README lists identical to your repo. Delete any README row whose test you did not add."));

c.push(H2("Step 6. Demo video (about 1.5 hours including upload)"));
c.push(B("Prepare tabs: the app, the README, the terminal in `~/audit-portfolio`, Stellar Lab. Pre-type the commands in a notes file; increase the terminal font size."));
c.push(B("Rehearse once, silently. Aim for 2:30 to 3:00."));
c.push(table([900, 5200, 2926], ["Time", "Say and show", "Proves"], [
  ["0:00", "The problem: how do you know the code on-chain is the code that was reviewed? Show the app.", "Why it exists"],
  ["0:25", "Two kinds of entries: an illustration I built and a real review of a known training repo. Show the README table.", "Honest framing"],
  ["0:45", "PuppyRaffle: six findings, each with a passing test. Run `forge test --match-path test/FindingsPoC.t.sol -vv`.", "Real work"],
  ["1:15", "`sha256sum` from the tag, then the same hash on the app card. Download the report, drop it: MATCH. Change one character: MISMATCH.", "Binding"],
  ["1:50", "PuppyRaffle is off-chain, so the page says the chain cannot check it. For a Stellar contract it can: demo-vault shows CURRENT; show `stellar contract info hash`.", "Live check, honest limits"],
  ["2:20", "Attacks I tried and the revoked ID 0. Show the test list and the revoked card.", "Security mindset"],
  ["2:45", "What it cannot prove: a key said something, not that the audit was good; the build hash is declared by the auditor. Links in the README.", "Honesty"],
]));
c.push(gap());
c.push(B("Trim and compress with your usual ffmpeg workflow, watch the whole file, and open the upload link in a private window."));
c.push(B("If the live app misbehaves while recording, use prepared screenshots and terminal logs instead; say the testnet can be reset."));

c.push(H2("Step 7. Submit"));
c.push(table([700, 8326], ["", "Final check"], [
  ["[ ]", "Tag `audit-puppyraffle-v1` is on GitHub; `git show` of the tag hashes to the attested report hash."],
  ["[ ]", "`sha256sum src/PuppyRaffle.sol` at the recorded commit equals the attested build hash."],
  ["[ ]", "Both attestations on v2 read back correctly."],
  ["[ ]", "`sha256sum dist/reports/*.md` equals the attested report hashes."],
  ["[ ]", "`grep -rn FILL .` prints nothing (README, core module, scripts)."],
  ["[ ]", "No secrets or unused AI keys anywhere in the repository."],
  ["[ ]", "Fresh clone: `cargo test`, `npm install && npm run build` and both `forge test` runs pass."],
  ["[ ]", "Live URL and video open in a private window."],
  ["[ ]", "Submission form complete; confirmation saved."],
]));
c.push(gap());

c.push(H1("3. Time plan (WAT)"));
c.push(table([2300, 4600, 2126], ["When", "Work", "Gate"], [
  ["Now to +1h", "Step 1 and Step 2 (freeze, v2, attest).", "Both records read back correctly."],
  ["+1h to +3h", "Steps 3 and 4 (core module, real reports, acceptance tests).", "`sha256sum dist/reports/*.md` matches."],
  ["Mon evening", "Step 5 (deploy, README).", "No `FILL` left; URL opens on a phone."],
  ["Mon 21:30", "**Feature freeze.** Re-run Step 4; fresh clone check.", "All green."],
  ["Mon 21:30 to 23:30", "Step 6 (video).", "Video plays from its link."],
  ["Mon 23:30 to 01:30", "Step 7 (submit).", "Confirmation received. Hard stop 02:00."],
]));
c.push(gap());

c.push(H1("4. If something fails"));
c.push(table([3200, 5826], ["Failure", "What to do"], [
  ["v2 not ready or tests will not pass", "Keep v1 and the working frontend. PuppyRaffle goes in the README as a linked, hashed audit and the README says it is not attested on-chain. The demo still shows the live demo-vault check."],
  ["A hash on the site does not match the CLI", "Do not demo it. Re-run the CLI, compare the first and last 8 characters, fix the copy; if an attested value is wrong, revoke and re-attest."],
  ["The new frontend breaks", "Redeploy the last working build and show the v2 attestation in the terminal in the video."],
  ["Testnet reset or RPC outage", "Record from screenshots and logs; state that testnet can be reset."],
  ["Out of time", "Cut in this order: upgradeable demo, Attest page polish, styling. Never cut the README attacks and Limitations, or the hash checks."],
]));

const doc = new Document({
  creator: "0xpen",
  title: "CodeStamp - Final Steps",
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 52, bold: true, color: "1F3864" }, paragraph: { spacing: { before: 0, after: 80 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 30, bold: true, color: "1F3864" }, paragraph: { spacing: { before: 320, after: 120 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 24, bold: true, color: "2F5496" }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [{ reference: "bullets", levels: [
    { level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 560, hanging: 280 } } } },
    { level: 1, format: LevelFormat.BULLET, text: "\u2013", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1000, hanging: 280 } } } },
  ] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1200, left: 1440, right: 1440 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
      children: [new TextRun({ text: "CodeStamp \u2014 final steps", font: FONT, size: 16, color: "7F7F7F" })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: "Page ", font: FONT, size: 16, color: "7F7F7F" }),
        new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: "7F7F7F" })] })] }) },
    children: c,
  }],
});
Packer.toBuffer(doc).then((buf) => {
  const outPath = path.resolve(process.cwd(), "codestamp-final-steps.docx");
  fs.writeFileSync(outPath, buf);
  console.log(`Generated: ${outPath}`);
});
