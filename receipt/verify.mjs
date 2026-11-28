/** Independent, read-only Solana Devnet transaction receipt verification. */
export const PROGRAM_ID = '9Fru3GdBPi9Mv8SU1BrHPo5whdKsRz4zinbQihXiT7ro';
export const RPC_URL = 'https://api.devnet.solana.com';

const BASE58_SIGNATURE = /^[1-9A-HJ-NP-Za-km-z]{80,90}$/;

export function explorerUrl(signature) {
  return `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
}

export function validateSignature(signature) {
  const trimmed = String(signature ?? '').trim();
  if (!BASE58_SIGNATURE.test(trimmed)) {
    throw new Error('Enter a Solana transaction signature (base58, 80–90 characters).');
  }
  return trimmed;
}

export async function rpc(method, params, fetchImpl = fetch) {
  const response = await fetchImpl(RPC_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Devnet RPC returned HTTP ${response.status}.`);
  const body = await response.json();
  if (body.error) throw new Error(`Devnet RPC ${method}: ${body.error.message ?? 'unknown error'}`);
  return body.result;
}

export function invokesProgram(transaction) {
  const topLevel = transaction?.transaction?.message?.instructions ?? [];
  const inner = (transaction?.meta?.innerInstructions ?? []).flatMap((group) => group.instructions ?? []);
  return [...topLevel, ...inner].some((instruction) => instruction.programId === PROGRAM_ID);
}

/**
 * Returns evidence only. It does not infer deposit, release, refund, amounts,
 * ownership, source/build equivalence, or any commercial payment outcome.
 */
export async function verifyReceipt(input, call = rpc) {
  const signature = validateSignature(input);
  const statusResult = await call('getSignatureStatuses', [[signature], { searchTransactionHistory: true }]);
  const status = statusResult?.value?.[0] ?? null;
  if (!status) return { signature, verdict: 'unavailable', reason: 'Signature status is unavailable from this public RPC endpoint.' };
  if (status.err !== null) return { signature, verdict: 'failed', reason: 'The transaction has an on-chain error.', slot: status.slot };
  if (status.confirmationStatus !== 'finalized') {
    return { signature, verdict: 'pending', reason: `Confirmation: ${status.confirmationStatus ?? 'unknown'}.`, slot: status.slot };
  }

  const transaction = await call('getTransaction', [signature, {
    commitment: 'finalized', encoding: 'jsonParsed', maxSupportedTransactionVersion: 0,
  }]);
  if (!transaction) return { signature, verdict: 'unavailable', reason: 'Finalized status exists, but transaction details are unavailable from this RPC endpoint.', slot: status.slot };
  if (transaction.meta?.err !== null) return { signature, verdict: 'failed', reason: 'Transaction details report an on-chain error.', slot: transaction.slot };
  if (!invokesProgram(transaction)) {
    return { signature, verdict: 'unrelated', reason: 'No instruction invokes the Handy Pro Devnet program.', slot: transaction.slot };
  }
  return {
    signature,
    verdict: 'verified',
    reason: 'Finalized successful Devnet transaction invoking the Handy Pro program.',
    slot: transaction.slot,
    blockTime: transaction.blockTime ?? null,
  };
}
