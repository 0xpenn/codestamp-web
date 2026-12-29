export async function sha256HexFromBuffer(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export interface HashedFileResult {
  hash: string;
  fileName: string;
  sizeBytes: number;
  hasCrlf: boolean;
}

export async function hashReportFile(file: File): Promise<HashedFileResult> {
  const buffer = await file.arrayBuffer();
  const hash = await sha256HexFromBuffer(buffer);
  const view = new Uint8Array(buffer);
  let hasCrlf = false;
  for (let i = 0; i < view.length - 1; i++) {
    if (view[i] === 0x0d && view[i + 1] === 0x0a) {
      hasCrlf = true;
      break;
    }
  }
  return {
    hash,
    fileName: file.name,
    sizeBytes: file.size,
    hasCrlf,
  };
}

export function normalizeContractId(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidContractId(value: string): boolean {
  return /^C[A-Z2-7]{55}$/.test(normalizeContractId(value));
}

export function isValidAccountId(value: string): boolean {
  return /^G[A-Z2-7]{55}$/.test(value.trim().toUpperCase());
}

export function isValidHexHash(value: string): boolean {
  return /^[0-9a-fA-F]{64}$/.test(value.trim().replace(/^0x/i, ""));
}

export function normalizeHexHash(value: string): string {
  return value.trim().replace(/^0x/i, "").toLowerCase();
}

export function shortenMiddle(value: string, head = 6, tail = 6): string {
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function formatTimestamp(unixSeconds: number): string {
  if (!Number.isFinite(unixSeconds) || unixSeconds <= 0) return "Unknown";
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(unixSeconds * 1000));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function hexToUint8Array(hex: string): Uint8Array {
  const clean = normalizeHexHash(hex);
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function uint8ArrayToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
