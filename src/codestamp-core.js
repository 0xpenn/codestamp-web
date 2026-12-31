// codestamp-core.js
// Drop into the AI Studio project as src/codestamp-core.js and import from it. Do not rewrite it.
// Fill every FILL_ value from terminal output (see your evidence ledger), then run:
//   cp codestamp-core.js /tmp/core.mjs && node /tmp/core.mjs --selftest
//   node /tmp/core.mjs --check        (fails while any FILL_ value is left)

export const CONFIG = {
  networkPassphrase: "Test SDF Network ; September 2015",
  rpcUrl: "https://soroban-testnet.stellar.org",
  registryId: "CAIG3JJPPQDUCKH2RREKQLXLIPWNZBKXEJ6ORLLTJEUTJTLI6FDMDIAS",          // registry v2 (string targets)
  legacyRegistryId: "CCSR5HOYALAJAOXB5GKHHV3KNIJTKHFZRPOVLZ4IL43QYPSIEDBZUEJV",    // v1, footer link only (ID 0 incident)
  demoVaultId: "CDBYBYF2IKAT2ZOPUZHRSTQTWK2UQONT2AH3CIWQZBTZVSHO3LE4PJTL",
  auditor: "GAZ4V2PAL3PDB4CPUKFOJEHKA4UAE6YFSQV2THPVR43TIGCSCH7BDRTG",
  puppyRaffleTarget: "src:puppyraffle@audit-puppyraffle-v1",
  pageSize: 10,
  maxTargetLen: 128,
  maxCount: 1000,
  labUrl: (id) => `https://lab.stellar.org/r/testnet/contract/${id}`,
};

// Known reports hosted with the site (files are copied into public/reports/ by hand after export).
export const REPORTS = [
  {
    kind: "illustration",
    label: "ILLUSTRATION: purpose-built demo contract",
    path: "/reports/demo-vault-report.md",
    hash: "28fcc546c78665415c05523fd9efcc5167e347082406b8c0a9558fadf5c1da07",
  },
  {
    kind: "real-review",
    label: "REAL REVIEW: third-party training repo, hand-audited",
    path: "/reports/puppyraffle-report.md",
    hash: "5ae9cf4e71869ca471e36d058e4cef8da20fa26b152b3eeff4e6d7d5459c9c86",
  },
];

export const ERROR_MESSAGES = {
  1: "The build hash cannot be all zeros.",
  2: "The report hash cannot be all zeros.",
  3: "A severity count is above the maximum of 1000.",
  4: "This exact attestation already exists.",
  5: "No attestation with that id.",
  6: "Only the original auditor can revoke.",
  7: "This attestation is already revoked.",
  8: "Target must be 1 to 128 characters.",
};

// ---------- targets ----------
const CONTRACT_ID = /^C[A-Z2-7]{55}$/;
const OFFCHAIN = /^src:[a-z0-9._-]+@[a-z0-9._-]+$/;

/** Trim; upper-case anything that looks like a contract id. Labels are left exactly as typed. */
export function normaliseTarget(input) {
  const t = String(input ?? "").trim();
  if (/^c[a-z2-7]{55}$/i.test(t)) return t.toUpperCase();
  return t;
}

/** 'contract' | 'offchain' | 'invalid' (invalid also covers empty and over-long input). */
export function classifyTarget(target) {
  const t = String(target ?? "");
  if (t.length === 0 || new TextEncoder().encode(t).length > CONFIG.maxTargetLen) return "invalid";
  if (CONTRACT_ID.test(t)) return "contract";
  if (OFFCHAIN.test(t)) return "offchain";
  return "invalid";
}

// ---------- hashes ----------
export function isHex64(s) { return /^[0-9a-fA-F]{64}$/.test(String(s ?? "")); }

export function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(arrayBuffer) {
  const digest = await crypto.subtle.digest("SHA-256", arrayBuffer);
  return bytesToHex(new Uint8Array(digest));
}

/** Compare a dropped file with a stored report hash. Returns { match, actual, expected }. */
export async function checkReportFile(file, expectedHex) {
  const actual = await sha256Hex(await file.arrayBuffer());
  const expected = String(expectedHex).toLowerCase();
  return { match: actual === expected, actual, expected };
}

export function findReportByHash(hex) {
  const h = String(hex ?? "").toLowerCase();
  return REPORTS.find((r) => r.hash.toLowerCase() === h) || null;
}

// ---------- status badges ----------
/**
 * record: { revoked: boolean, wasm_hash_hex: string } (the stored build hash, as 64 hex chars)
 * liveHashHex: live Wasm hash read from the network for contract targets, or null if unavailable.
 * Returns REVOKED | OFFCHAIN | CURRENT | CODE_CHANGED | UNKNOWN | INVALID
 */
export function statusFor(record, targetKind, liveHashHex) {
  if (record.revoked) return "REVOKED";
  if (targetKind === "offchain") return "OFFCHAIN";
  if (targetKind !== "contract") return "INVALID";
  if (!liveHashHex) return "UNKNOWN";
  return String(liveHashHex).toLowerCase() === String(record.wasm_hash_hex).toLowerCase()
    ? "CURRENT"
    : "CODE_CHANGED";
}

export const STATUS_TEXT = {
  CURRENT: "CURRENT: live code matches the attested build hash",
  CODE_CHANGED: "CODE CHANGED: live code differs from the attested build hash",
  REVOKED: "REVOKED: the auditor withdrew this attestation",
  OFFCHAIN: "OFF-CHAIN SUBJECT: this build hash cannot be checked on-chain. Recompute it from the tagged source using the recipe in the README.",
  UNKNOWN: "UNKNOWN: could not read the live Wasm hash from the network",
  INVALID: "INVALID TARGET",
};

// ---------- errors ----------
/** Pull a contract error code out of a Soroban error message, or null. */
export function contractErrorCode(err) {
  const m = /Error\(Contract, #(\d+)\)/.exec(String(err?.message ?? err ?? ""));
  return m ? Number(m[1]) : null;
}

export function errorText(err) {
  const code = contractErrorCode(err);
  if (code !== null && ERROR_MESSAGES[code]) return `${ERROR_MESSAGES[code]} (error ${code})`;
  return "Could not complete the request. Check your connection and try again.";
}

// ---------- config check ----------
export function unfilledValues() {
  const bad = [];
  for (const [k, v] of Object.entries(CONFIG)) if (typeof v === "string" && v.startsWith("FILL_")) bad.push(`CONFIG.${k}`);
  REPORTS.forEach((r, i) => { if (r.hash.startsWith("FILL_")) bad.push(`REPORTS[${i}].hash`); });
  return bad;
}

// ---------- self-test (Node only) ----------
if (typeof process !== "undefined" && process.argv && process.argv.includes("--check")) {
  const bad = unfilledValues();
  if (bad.length) { console.error("Unfilled values:\n  " + bad.join("\n  ")); process.exit(1); }
  console.log("Config complete.");
}

if (typeof process !== "undefined" && process.argv && process.argv.includes("--selftest")) {
  const assert = (cond, msg) => { if (!cond) { console.error("FAIL:", msg); process.exit(1); } };
  assert(CONFIG.demoVaultId.length === 56 && classifyTarget(CONFIG.demoVaultId) === "contract", "demo-vault id is a valid contract id");
  assert(normaliseTarget("  " + CONFIG.demoVaultId.toLowerCase() + " ") === CONFIG.demoVaultId, "lower-case contract id is normalised");
  assert(classifyTarget(CONFIG.puppyRaffleTarget) === "offchain", "PuppyRaffle target is an off-chain subject");
  assert(classifyTarget("") === "invalid", "empty target is invalid");
  assert(classifyTarget("a".repeat(129)) === "invalid", "129 characters is invalid");
  assert(classifyTarget("src:Bad Label") === "invalid", "bad label is invalid");
  assert(normaliseTarget("src:puppyraffle@audit-puppyraffle-v1 ") === "src:puppyraffle@audit-puppyraffle-v1", "labels are only trimmed");
  const rec = { revoked: false, wasm_hash_hex: "ab".repeat(32) };
  assert(statusFor(rec, "contract", "AB".repeat(32)) === "CURRENT", "equal hashes (any case) are CURRENT");
  assert(statusFor(rec, "contract", "cd".repeat(32)) === "CODE_CHANGED", "different hashes are CODE_CHANGED");
  assert(statusFor(rec, "contract", null) === "UNKNOWN", "missing live hash is UNKNOWN");
  assert(statusFor(rec, "offchain", null) === "OFFCHAIN", "off-chain subject");
  assert(statusFor({ ...rec, revoked: true }, "contract", "ab".repeat(32)) === "REVOKED", "revoked wins");
  assert(contractErrorCode(new Error("HostError: Error(Contract, #4)")) === 4, "error code parsed");
  assert(errorText(new Error("Error(Contract, #8)")).includes("1 to 128"), "BadTarget message");
  assert(isHex64("a".repeat(64)) && !isHex64("a".repeat(63)) && !isHex64("a".repeat(65)), "hash length check");
  const known = await sha256Hex(new TextEncoder().encode("abc").buffer);
  assert(known === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", "sha256 of 'abc'");
  const f = { arrayBuffer: async () => new TextEncoder().encode("abc").buffer };
  assert((await checkReportFile(f, known.toUpperCase())).match, "report check is case-insensitive");
  assert(!(await checkReportFile(f, "00".repeat(32))).match, "wrong hash does not match");
  console.log("All self-tests passed.");
}
