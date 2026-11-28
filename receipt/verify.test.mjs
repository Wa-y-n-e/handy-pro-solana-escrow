import test from 'node:test';
import assert from 'node:assert/strict';
import { PROGRAM_ID, invokesProgram, validateSignature, verifyReceipt } from './verify.mjs';

const signature = '1'.repeat(88);
const tx = (programId = PROGRAM_ID, err = null) => ({
  slot: 100, blockTime: 1790000000, meta: { err, innerInstructions: [] },
  transaction: { message: { instructions: [{ programId }] } },
});
const call = (status, transaction) => async (method) => method === 'getSignatureStatuses'
  ? { value: [status] } : transaction;

test('rejects malformed input before any RPC call', async () => {
  assert.throws(() => validateSignature('https://example.com'), /signature/);
  await assert.rejects(verifyReceipt('bad', () => { throw new Error('called'); }), /signature/);
});
test('verifies only finalized successful program invocations', async () => {
  const receipt = await verifyReceipt(signature, call({ err: null, confirmationStatus: 'finalized', slot: 100 }, tx()));
  assert.equal(receipt.verdict, 'verified');
  assert.equal(receipt.slot, 100);
});
test('rejects unrelated, pending, failed and unavailable transactions', async () => {
  const final = { err: null, confirmationStatus: 'finalized', slot: 100 };
  assert.equal((await verifyReceipt(signature, call(final, tx('OtherProgram')))).verdict, 'unrelated');
  assert.equal((await verifyReceipt(signature, call({ ...final, confirmationStatus: 'confirmed' }, tx()))).verdict, 'pending');
  assert.equal((await verifyReceipt(signature, call({ ...final, err: { InstructionError: [0, 'Custom'] } }, tx()))).verdict, 'failed');
  assert.equal((await verifyReceipt(signature, call(null, tx()))).verdict, 'unavailable');
  assert.equal((await verifyReceipt(signature, call(final, null))).verdict, 'unavailable');
});
test('counts inner instructions but never mere account mentions', () => {
  const nested = tx('OtherProgram');
  nested.meta.innerInstructions = [{ instructions: [{ programId: PROGRAM_ID }] }];
  assert.equal(invokesProgram(nested), true);
  assert.equal(invokesProgram(tx('OtherProgram')), false);
});
