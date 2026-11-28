# Devnet receipt verifier — hackathon companion

Developed on 2026-11-28 for Dev3pack Global Hackathon 2026. This is a new, independent, read-only browser feature for inspecting public Devnet transactions associated with Handy Pro. It is **not** part of the deployed private Handy Pro marketplace and is **not** the deployed Rust escrow program source.

## What it verifies

1. The supplied value has the shape of a Solana base58 transaction signature.
2. Public Solana Devnet RPC reports the signature as finalized and successful.
3. Transaction details contain a top-level or inner instruction whose `programId` is Handy Pro's public program address.

The result includes the observed slot, block time when available, and an Explorer link. It never connects a wallet, signs, sends a transaction, or requests a private key. It does not determine whether the instruction was a deposit, release, or refund, whether token balances changed as intended, or whether the deployed binary matches private source code.

## Run locally

Requires Node.js 18+ and a browser. No package install, account, API key, database, or paid service is required.

```bash
cd receipt
python -m http.server 8000
```

Open `http://localhost:8000/`. Python is used only to serve static files; no backend is required. The browser sends read-only JSON-RPC requests to `https://api.devnet.solana.com`. Public RPC availability and browser CORS support are external dependencies.

## Test

```bash
node --test receipt/verify.test.mjs
```

Four dependency-free tests cover valid invocation, malformed input, unrelated transactions, pending/failed/unavailable responses, and inner instructions. On 2026-11-28, a live public RPC check confirmed program account `9Fru3GdBPi9Mv8SU1BrHPo5whdKsRz4zinbQihXiT7ro` executable under the upgradeable BPF loader at slot `527279589`.

A live verifier call returned `verified` for [this finalized Devnet program invocation](https://explorer.solana.com/tx/2VVfi6j3A3etAiAz1W18guATxdrReEQpbEPpj2XoBvGE9CDeCWPXiBrmyZWuM3U8uU9GLPZiDTCmJHjUycsxbJJF?cluster=devnet), observed at slot `507050551`. The public transaction's 8-byte Anchor discriminator matches `release`; [this other successful invocation](https://explorer.solana.com/tx/3r6gM8sQZHijBLZa4LFdJSxRFN7CiGrwwAC15BZ5fiYu5XZdpW4AhE5rVKkhjX9jq5Z23zS3RCEzREYBztbb9bwZ?cluster=devnet) matches `refund` at slot `507050298`. These are test-token Devnet transactions; they do not establish Mainnet or real-money operations.

## Existing versus new

- Before 2026-11-27: Handy Pro web beta, private Anchor escrow program, Supabase integration, and the public repository's `scripts/check-devnet.mjs` deployment-account checker.
- 2026-11-28: this separate transaction receipt UI and verifier. It checks actual program invocation, which the existing account checker does not.

The main application, its business logic, Supabase schemas, and the Rust escrow source remain unpublished. The hackathon FAQ says open source is mandatory, so eligibility of this limited companion scope is unresolved.
