import { CONFIG, ERROR_MESSAGES } from "./codestamp-core.js";

export const STELLAR_CONFIG = {
  networkName: "Stellar Testnet",
  networkPassphrase: CONFIG.networkPassphrase,
  rpcUrl: CONFIG.rpcUrl,
  defaultRegistryId: CONFIG.registryId,
  legacyRegistryId: CONFIG.legacyRegistryId,
  demoVaultId: CONFIG.demoVaultId,
  puppyRaffleTarget: CONFIG.puppyRaffleTarget,
  demoAuditorAddress: CONFIG.auditor,
  registryV2WasmHash:
    "678209c07601cc9d19075e169e116a9e93ed8c4fd4bead37a9ceda922818e000",
  registryV2UploadTx:
    "2b7fb18ef1d9617e2bcf37974645692f85d6645a52b837aedd21b0608563d1d7",
  registryV2DeployTx:
    "34a34dbda6a873c1429ef63c8dca5f9e230f156869ac6ded7a970a710d4716f6",
  v2PuppyRaffleAttestTx:
    "45cfdc602be1555868b9a83f971e218100177f1fcaa0b22891b2cef8042c293e",
  v2DemoVaultAttestTx:
    "9ff65cac217588f7b1d29ed8f06502573eaa629f50c6420993ada6f295dac9cd",
  demoRegistryV1WasmHash:
    "649d05a50879d60ab93471174e3a597a393c02046e44eeb54915253d95c1abee",
  demoVaultWasmHash:
    "d0ac15f8681bc75583314a89210684096b3462b2d37a77f91c88be24d849dcf9",
  demoAttestationV1Tx:
    "ecd559a0c8314c33a917a1993e886e7136fcac65073b8d868fefc65df7e8f8ba",
  demoAttestation0Tx:
    "227b18dfd6e99d34efc84bdb2e42a6b5c6fa2b20549d725f9d4d7d9a70471b42",
  demoAttestation0RevokeTx:
    "663faa1e98397d5980d327c6fb6ea11fb898fd3285898eabd1e87e88b67a1efd",
  registryV1UploadTx:
    "5781ae1083592018e6943a29fb1837f49282a0edf3a21f4517eccc8648d5231e",
  registryV1DeployTx:
    "867da9c1e6cfac61633b53c695603e17ff7508867fd939f39b772fcb35a857a7",
  demoVaultDeployTx:
    "b77dbc59793992b9c6a06b7ac5b7e74bf20c9dd092deb5d63ea7366d205e8549",
  maxSeverityCount: CONFIG.maxCount,
  maxTargetLen: CONFIG.maxTargetLen,
  pageSize: CONFIG.pageSize,
  maxPageLimit: 100,
} as const;

export const CONTRACT_ERROR_NAMES: Record<number, string> = {
  1: "ZeroWasmHash",
  2: "ZeroReportHash",
  3: "CountTooHigh",
  4: "DuplicateAttestation",
  5: "UnknownAttestation",
  6: "NotAuditor",
  7: "AlreadyRevoked",
  8: "BadTarget",
};

export const CONTRACT_ERRORS: Record<number, { name: string; message: string }> =
  Object.fromEntries(
    Object.entries(ERROR_MESSAGES).map(([code, message]) => [
      Number(code),
      {
        name: CONTRACT_ERROR_NAMES[Number(code)] ?? `Error${code}`,
        message,
      },
    ])
  );

export const PUPPYRAFFLE_SOURCE_URL =
  "https://github.com/0xpenn/audit-portfolio/tree/audit-puppyraffle-v1/puppyraffle";
export const DEMO_VAULT_SOURCE_URL =
  "https://github.com/0xpenn/codestamp/tree/audit-demo-vault-v1/examples/demo-vault";

export function stellarLabContractUrl(contractId: string): string {
  return CONFIG.labUrl(contractId);
}

export function stellarExpertAccountUrl(accountId: string): string {
  return `https://stellar.expert/explorer/testnet/account/${accountId}`;
}

export function stellarExpertContractUrl(contractId: string): string {
  return `https://stellar.expert/explorer/testnet/contract/${contractId}`;
}

export function stellarExpertTxUrl(txHash: string): string {
  return `https://stellar.expert/explorer/testnet/tx/${txHash}`;
}
