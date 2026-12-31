import {
  Account,
  Address,
  Contract,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import {
  bytesToHex,
  contractErrorCode,
  errorText,
  normaliseTarget,
} from "../codestamp-core.js";
import { CONTRACT_ERROR_NAMES, STELLAR_CONFIG } from "../config";
import { hexToUint8Array, normalizeContractId } from "./crypto";

export interface AttestationRecord {
  id: number;
  auditor: string;
  target: string;
  timestamp: number;
  wasmHash: string;
  reportHash: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
  informational: number;
  revoked: boolean;
}

export interface LiveWasmCheck {
  liveWasmHash: string | null;
  liveUntilLedgerSeq: number | null;
  error: string | null;
}

export interface ParsedError {
  code: number | null;
  name: string | null;
  message: string;
  raw: string;
}

function createServer(): rpc.Server {
  return new rpc.Server(STELLAR_CONFIG.rpcUrl);
}

export function parseContractError(err: unknown): ParsedError {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === "string"
        ? err
        : JSON.stringify(err);

  const code = contractErrorCode(err);
  if (code !== null && CONTRACT_ERROR_NAMES[code]) {
    return {
      code,
      name: CONTRACT_ERROR_NAMES[code],
      message: errorText(err),
      raw,
    };
  }

  if (/Failed to fetch|NetworkError|ERR_NETWORK|timeout|ECONN/i.test(raw)) {
    return {
      code: null,
      name: "NetworkError",
      message:
        "Could not reach the Stellar Testnet RPC endpoint. Check your connection and retry.",
      raw,
    };
  }

  if (/rejected|declined|denied|cancelled/i.test(raw)) {
    return {
      code: null,
      name: "WalletRejected",
      message: "Transaction signature was cancelled in Freighter.",
      raw,
    };
  }

  if (/host error|Auth/i.test(raw) && /auth/i.test(raw)) {
    return {
      code: null,
      name: "AuthError",
      message:
        "Authorization failed: the signing wallet must match the auditor address.",
      raw,
    };
  }

  return {
    code,
    name: code !== null ? `ContractError#${code}` : null,
    message: raw || "An unexpected error occurred while contacting Stellar Testnet.",
    raw,
  };
}

function toHexHash(value: unknown): string {
  if (typeof value === "string") {
    return value.replace(/^0x/i, "").toLowerCase();
  }
  if (value instanceof Uint8Array) {
    return bytesToHex(value);
  }
  if (Array.isArray(value)) {
    return bytesToHex(Uint8Array.from(value));
  }
  return String(value ?? "").toLowerCase();
}

async function simulateRead(
  registryId: string,
  method: string,
  args: xdr.ScVal[]
): Promise<unknown> {
  const server = createServer();
  const contract = new Contract(normalizeContractId(registryId));
  // Read-only simulation requires a valid G-address source; no wallet or signing is used.
  const simAccount = new Account(STELLAR_CONFIG.demoAuditorAddress, "0");

  const tx = new TransactionBuilder(simAccount, {
    fee: "100",
    networkPassphrase: STELLAR_CONFIG.networkPassphrase,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  const response = await server.simulateTransaction(tx);

  if (rpc.Api.isSimulationError(response)) {
    throw new Error(response.error);
  }

  if (!rpc.Api.isSimulationSuccess(response) || !response.result) {
    throw new Error(`Simulation for ${method} returned no result.`);
  }

  return scValToNative(response.result.retval);
}

export async function fetchTotalCount(registryId: string): Promise<number> {
  const result = await simulateRead(registryId, "total_count", []);
  return Number(result);
}

function encodeTargetScVal(registryId: string, targetInput: string): xdr.ScVal {
  const cleanRegistry = normalizeContractId(registryId);
  const target = normaliseTarget(targetInput);
  // Legacy v1 registry expects target: Address; v2 registry expects target: String.
  if (cleanRegistry === STELLAR_CONFIG.legacyRegistryId) {
    return nativeToScVal(normalizeContractId(target), { type: "address" });
  }
  return nativeToScVal(target, { type: "string" });
}

export async function fetchTargetCount(
  registryId: string,
  targetInput: string
): Promise<number> {
  const result = await simulateRead(registryId, "target_count", [
    encodeTargetScVal(registryId, targetInput),
  ]);
  return Number(result);
}

export async function fetchIdsByTarget(
  registryId: string,
  targetInput: string,
  offset: number,
  limit: number
): Promise<number[]> {
  const result = await simulateRead(registryId, "ids_by_target", [
    encodeTargetScVal(registryId, targetInput),
    nativeToScVal(BigInt(offset), { type: "u64" }),
    nativeToScVal(BigInt(limit), { type: "u64" }),
  ]);
  if (!Array.isArray(result)) return [];
  return result.map((item) => Number(item));
}

export async function fetchAttestation(
  registryId: string,
  id: number
): Promise<AttestationRecord> {
  const raw = (await simulateRead(registryId, "get_attestation", [
    nativeToScVal(BigInt(id), { type: "u64" }),
  ])) as Record<string, unknown>;

  return {
    id,
    auditor: String(raw.auditor ?? ""),
    target: String(raw.target ?? ""),
    timestamp: Number(raw.timestamp ?? 0),
    wasmHash: toHexHash(raw.wasm_hash),
    reportHash: toHexHash(raw.report_hash),
    critical: Number(raw.critical ?? 0),
    high: Number(raw.high ?? 0),
    medium: Number(raw.medium ?? 0),
    low: Number(raw.low ?? 0),
    informational: Number(raw.informational ?? 0),
    revoked: Boolean(raw.revoked),
  };
}

/**
 * Reads a Soroban contract's live Wasm hash directly from the network
 * using `rpc.Server.getLedgerEntries` on its contract instance entry.
 */
export async function fetchLiveWasmHash(
  targetContractId: string
): Promise<LiveWasmCheck> {
  try {
    const server = createServer();
    const target = normalizeContractId(targetContractId);

    const ledgerKey = xdr.LedgerKey.contractData(
      new xdr.LedgerKeyContractData({
        contract: Address.fromString(target).toScAddress(),
        key: xdr.ScVal.scvLedgerKeyContractInstance(),
        durability: xdr.ContractDataDurability.persistent,
      })
    );

    const response = await server.getLedgerEntries(ledgerKey);
    const entry = response.entries?.[0];

    if (!entry) {
      return {
        liveWasmHash: null,
        liveUntilLedgerSeq: null,
        error: "No live contract instance found on Stellar Testnet for this ID.",
      };
    }

    if (entry.val.type !== "contractData") {
      return {
        liveWasmHash: null,
        liveUntilLedgerSeq: entry.liveUntilLedgerSeq ?? null,
        error: "Unexpected ledger entry type returned by Soroban RPC.",
      };
    }

    const val = entry.val.contractData.val;
    if (val.type !== "scvContractInstance") {
      return {
        liveWasmHash: null,
        liveUntilLedgerSeq: entry.liveUntilLedgerSeq ?? null,
        error: "Ledger entry did not contain a Soroban contract instance.",
      };
    }

    const executable = val.instance.executable;
    if (executable.type !== "contractExecutableWasm") {
      return {
        liveWasmHash: null,
        liveUntilLedgerSeq: entry.liveUntilLedgerSeq ?? null,
        error: `Contract executable is not a Wasm module (${executable.type}).`,
      };
    }

    return {
      liveWasmHash: executable.wasmHash.toString().toLowerCase(),
      liveUntilLedgerSeq: entry.liveUntilLedgerSeq ?? null,
      error: null,
    };
  } catch (err) {
    const parsed = parseContractError(err);
    return {
      liveWasmHash: null,
      liveUntilLedgerSeq: null,
      error: parsed.message,
    };
  }
}

export interface SubmitAttestationParams {
  registryId: string;
  auditor: string;
  target: string;
  wasmHash: string;
  reportHash: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
  informational: number;
  reportUri: string;
  signTx: (unsignedXdr: string) => Promise<string>;
}

export interface SubmitAttestationResult {
  txHash: string;
  attestationId: number | null;
}

export async function buildAndSubmitAttestation(
  params: SubmitAttestationParams
): Promise<SubmitAttestationResult> {
  const server = createServer();
  const sourceAccount = await server.getAccount(params.auditor.trim().toUpperCase());
  const contract = new Contract(normalizeContractId(params.registryId));

  const uriValue = params.reportUri.trim() || "none";

  const rawTx = new TransactionBuilder(sourceAccount, {
    fee: "10000",
    networkPassphrase: STELLAR_CONFIG.networkPassphrase,
  })
    .addOperation(
      contract.call(
        "attest",
        nativeToScVal(params.auditor.trim().toUpperCase(), { type: "address" }),
        encodeTargetScVal(params.registryId, params.target),
        nativeToScVal(hexToUint8Array(params.wasmHash), { type: "bytes" }),
        nativeToScVal(hexToUint8Array(params.reportHash), { type: "bytes" }),
        nativeToScVal(params.critical, { type: "u32" }),
        nativeToScVal(params.high, { type: "u32" }),
        nativeToScVal(params.medium, { type: "u32" }),
        nativeToScVal(params.low, { type: "u32" }),
        nativeToScVal(params.informational, { type: "u32" }),
        nativeToScVal(uriValue, { type: "string" })
      )
    )
    .setTimeout(60)
    .build();

  const preparedTx = await server.prepareTransaction(rawTx);
  const signedXdr = await params.signTx(preparedTx.toXDR());
  const signedTx = TransactionBuilder.fromXDR(
    signedXdr,
    STELLAR_CONFIG.networkPassphrase
  );

  const sendRes = await server.sendTransaction(signedTx);
  if (sendRes.status === "ERROR") {
    throw new Error(
      sendRes.errorResult
        ? `Transaction rejected: ${JSON.stringify(sendRes.errorResult.toXdrObject())}`
        : "Transaction rejected by Soroban RPC."
    );
  }

  let txRes = await server.getTransaction(sendRes.hash);
  let attempts = 0;
  while (txRes.status === "NOT_FOUND" && attempts < 20) {
    await new Promise((r) => setTimeout(r, 1500));
    txRes = await server.getTransaction(sendRes.hash);
    attempts++;
  }

  if (txRes.status === "FAILED") {
    throw new Error("Transaction failed on-chain after submission.");
  }

  let attestationId: number | null = null;
  if (txRes.status === "SUCCESS" && txRes.returnValue) {
    const val = scValToNative(txRes.returnValue);
    if (val !== null && val !== undefined) {
      attestationId = Number(val);
    }
  }

  return { txHash: sendRes.hash, attestationId };
}
