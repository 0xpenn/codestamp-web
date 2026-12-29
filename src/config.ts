export const STELLAR_CONFIG = {
  networkName: "Stellar Testnet",
  networkPassphrase: "Test SDF Network ; September 2015",
  rpcUrl: "https://soroban-testnet.stellar.org",
  defaultRegistryId:
    "CCSR5HOYALAJAOXB5GKHHV3KNIJTKHFZRPOVLZ4IL43QYPSIEDBZUEJV",
  demoVaultId:
    "CDBYBYF2IKAT2ZOPUZHRSTQTWK2UQONT2AH3CIWQZBTZVSHO3LE4PJTL",
  demoAuditorAddress:
    "GAZ4V2PAL3PDB4CPUKFOJEHKA4UAE6YFSQV2THPVR43TIGCSCH7BDRTG",
  demoRegistryWasmHash:
    "649d05a50879d60ab93471174e3a597a393c02046e44eeb54915253d95c1abee",
  demoVaultWasmHash:
    "d0ac15f8681bc75583314a89210684096b3462b2d37a77f91c88be24d849dcf9",
  demoAttestationTx:
    "ecd559a0c8314c33a917a1993e886e7136fcac65073b8d868fefc65df7e8f8ba",
  demoAttestation0Tx:
    "227b18dfd6e99d34efc84bdb2e42a6b5c6fa2b20549d725f9d4d7d9a70471b42",
  demoAttestation0RevokeTx:
    "663faa1e98397d5980d327c6fb6ea11fb898fd3285898eabd1e87e88b67a1efd",
  registryUploadTx:
    "5781ae1083592018e6943a29fb1837f49282a0edf3a21f4517eccc8648d5231e",
  registryDeployTx:
    "867da9c1e6cfac61633b53c695603e17ff7508867fd939f39b772fcb35a857a7",
  demoVaultDeployTx:
    "b77dbc59793992b9c6a06b7ac5b7e74bf20c9dd092deb5d63ea7366d205e8549",
  maxSeverityCount: 1000,
  pageSize: 10,
  maxPageLimit: 100,
} as const;

export const CONTRACT_ERRORS: Record<number, { name: string; message: string }> = {
  1: {
    name: "ZeroWasmHash",
    message: "The Wasm build hash cannot be all zeros.",
  },
  2: {
    name: "ZeroReportHash",
    message: "The SHA-256 report hash cannot be all zeros.",
  },
  3: {
    name: "CountTooHigh",
    message: `Each severity count must be between 0 and ${STELLAR_CONFIG.maxSeverityCount}.`,
  },
  4: {
    name: "DuplicateAttestation",
    message:
      "This exact attestation (same auditor, target, Wasm hash, and report hash) already exists—even if previously revoked.",
  },
  5: {
    name: "UnknownAttestation",
    message: "No attestation record exists with that ID.",
  },
  6: {
    name: "NotAuditor",
    message: "Only the original auditor address can revoke this attestation.",
  },
  7: {
    name: "AlreadyRevoked",
    message: "This attestation has already been revoked.",
  },
};

export function stellarLabContractUrl(contractId: string): string {
  return `https://lab.stellar.org/r/testnet/contract/${contractId}`;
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
