import { PROGRAM_ID, RPC_URL, explorerUrl, verifyReceipt } from './verify.mjs';

const form = document.querySelector('#receipt-form');
const input = document.querySelector('#signature');
const result = document.querySelector('#result');
document.querySelector('#program-id').textContent = PROGRAM_ID;
document.querySelector('#rpc-url').textContent = RPC_URL;

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  result.replaceChildren();
  const heading = document.createElement('h2');
  heading.textContent = 'Checking Devnet…';
  result.append(heading);
  try {
    const receipt = await verifyReceipt(input.value);
    heading.textContent = receipt.verdict.toUpperCase();
    result.dataset.verdict = receipt.verdict;
    const reason = document.createElement('p');
    reason.textContent = receipt.reason;
    result.append(reason);
    if (receipt.slot != null) {
      const slot = document.createElement('p');
      slot.textContent = `Observed slot: ${receipt.slot}`;
      result.append(slot);
    }
    if (receipt.blockTime != null) {
      const time = document.createElement('p');
      time.textContent = `Block time: ${new Date(receipt.blockTime * 1000).toISOString()}`;
      result.append(time);
    }
    const link = document.createElement('a');
    link.href = explorerUrl(receipt.signature);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Open transaction in Solana Explorer';
    result.append(link);
  } catch (error) {
    heading.textContent = 'CHECK FAILED';
    result.dataset.verdict = 'error';
    const detail = document.createElement('p');
    detail.textContent = error instanceof Error ? error.message : 'Unknown error';
    result.append(detail);
  }
});
