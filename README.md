# Still Here

[Interactive demo](https://still-here-kyuminkim.vercel.app/) · [English pitch](https://still-here-kyuminkim.vercel.app/pitch.mp4) · [Sponsor integration](https://github.com/openai-lover/still-here/blob/cacb792cf61c80af66d722e88a7883d57387ba92/server/openfour.ts) · [Release checks](deployments/release.json)

**Twenty eligible wallets twice. Just one in common.** A badge renewed by the same chat account can narrow a candidate set across rounds. Still Here checks the whole batch before a member asks for a proof.

[Open the demo](https://still-here-kyuminkim.vercel.app/) · [Pitch and public links](submission/links.json) · [Pinned OpenFour reader](https://github.com/openai-lover/still-here/blob/e0a61e443bfeceddf96586238d6088b03349fd3b/server/read.ts) · [Local role proof](evidence/public/proof.json)

1. Choose **Replay renewal**. The sheets align after eight seconds. One wallet remains across two lists of twenty.
2. Inspect the independent control. A local Semaphore proof extended one test role. The original batch stays paused.
3. Select **Remove OpenFour event**. The same control balances can no longer establish a cutoff. **Inspect evidence** separates the public chain read from the illustration.

## What ran

| Source | Observation | Boundary |
| --- | --- | --- |
| [BSC 56](evidence/public/chain.json) | The registry returned Core at finalized height 141392285. The 9,000-block window returned one creation and zero migrations. | No real holder or eligible cohort established. |
| [Synthetic rosters](fixtures/rounds.ts) | The two active ranges are 1–20 and 20–39. A separate control keeps 1–20 in both rounds. | The dot pattern is invented. The policy floor of 20 is illustrative. |
| [Local issuer and verifier](server/prove.ts) | 40 wallet signatures across two rounds. One role extended from test tick 160 to 200. Other sessions, old challenges and duplicate use failed. | Random test wallets and local SQLite stores. No external chat privileges. |
| [Isolated Chrome](evidence/public/device.json) | The browser created an SDK proof in a separate replay. Of two concurrent submissions, one succeeded. The role expired at 200. | An in-memory prior roster and local intercepted origins. No production operator separation tested. |

## What changed after the video sample

At 00:53 the [pitch](https://still-here-kyuminkim.vercel.app/pitch.mp4) describes a [9,000-block window](evidence/public/chain.json) with zero migrations. The public replay uses simulated rosters. A **later archive check** found a migration at an earlier block, outside that window. The demonstration and the mainnet evidence are separate cases.

1. The [first historical search](evidence/public/sih.json) confirmed two SIH migration receipts. One asset had a nonstandard tag and was excluded. That run could not read the historical Registry.
2. The [archive reader](server/archive.ts) recovered the Registry at the standard token's [creation](https://bscscan.com/tx/0x5399df9c491fe9bb43cbb048ba5bc3290e574185d5954f571dfc690204da2402) and [migration](https://bscscan.com/tx/0x9710aca89949f83969a0b62c68a9d3a0ca3963a218f82d02042d355630a75c06). Both returned the event emitter. The vault was Trading at block **126584518** and Migrated at block **126584519**, where Core emitted MigrateExecuted at log 50.
3. The reader replayed 3,798 indexed transfers. The reconstructed supply and every indexed balance agreed with the archive at 126584518 and 126585719. The comparison point was fixed at 1,200 blocks after migration. The [saved run](evidence/public/archive.json) took 21.67 seconds including deliberate pacing.

A [repeat attempt](evidence/public/archive-rerun.json) stopped when the index returned HTTP 529. To check the event without that index, run `node server/archive.ts --boundary-only`. The [independent boundary check](evidence/public/boundary.json) reproduced both phase values and all four block hashes. It skips balance checks.

The archive report contains no individual balances or member identifiers. Real registration, membership eligibility and live badge issuance remain unverified. Read the [method and limitations](evidence/public/archive.md) before interpreting the two snapshots.

## Run the checks

Use Node 25.9.0 or a compatible Node 24.12+ installation, npm 11 and Chrome for the device check.

```sh
npm ci --ignore-scripts
npm run lint
npm test
npm run verify:case
npm run build
npm run preview
```

The read-only verifier recomputes the fixtures, checks the signed test roster and verifies the Semaphore proof using the SDK. An alternate proof JSON can follow the command after `--`. The included test issuer key is self-contained. It cannot establish issuer identity, actual balances, freshness on today's network or historical control of a private key.

```sh
node server/bench.ts
node server/prove.ts
node server/device.ts
node server/read.ts
node server/creation.ts
node server/sih.ts
node server/archive.ts
```

The three historical commands examine different records. The creation reader checks one token that was still trading. The SIH reader checks two migration receipts. The archive reader reconciles the standard SIH case. They need public network access and can return inconclusive when a provider is unavailable. The offline tests check event order, cutoffs, tampering and saved record consistency.

The prover uses the official Semaphore SDK 4.14.5 and downloads its selected depth-five artifacts on first use. Run it before the browser lab. The latter pins both artifact SHA-256 values and serves them to an isolated test page. The device test uses a fresh browser identity. It sends its commitment and proof to the local harness. It never requires a user's wallet. The public page makes no calls to either service. Its 37-second sequence is an edited replay.

One local run measured 260.9 ms to prove in Node and 7.0 ms for verification plus role update. The separate Chrome proof and challenge took 729.5 ms. [Raw local timings](evidence/public/performance.json) show 30 warmed batches of 1,000 synthetic decisions, median 7.19 ms and p95 10.62 ms with no failed batches. These measurements say nothing about RPC reliability.

## OpenFour and history

A separate historical check found [a standard-token creation transaction](https://bscscan.com/tx/0xab2a8b8f68ef32344bf8879774cef61ce5dc40357bfd3889170d986b22ba85a6) at block 134673490. The canonical receipt and its module fields were checked against the address returned by the current registry. Its vault was in phase 1 (Trading) at finalized block 141394229. The [record](evidence/public/creation.json) therefore provides no migration cutoff. Historical registry state at creation could not be re-read. The reader uses BSC_RPC for finalized state and ARCHIVE_RPC for the receipt and block.

The [integration guide](https://github.com/four-meme-community/openfour-docs/blob/079a45e9c3358c9f357c84f336c7d915c9f0e9fc/docs/integration-guide.md), [lifecycle](https://github.com/four-meme-community/openfour-docs/blob/079a45e9c3358c9f357c84f336c7d915c9f0e9fc/docs/developer-guide.md) and [Core interface](https://github.com/four-meme-community/openfour-docs/blob/079a45e9c3358c9f357c84f336c7d915c9f0e9fc/contracts/interfaces/IOpenFourCore.sol) pin the registry, event types and phase. The registry at [0x912C…Ab94](https://bscscan.com/address/0x912CEf0C3aE9Ab6eB3Ec87cab69371cFb317Ab94) returned [0xebe7…27f3](https://bscscan.com/address/0xebe7b6C1089D9F72aD07f34E36d898e44E5e27f3). Matching proxy bytecode alone cannot attest to identical implementations.

Set BSC_RPC to a trusted archival HTTPS endpoint. The discovery utilities `node server/discover.ts` and `node server/scan.ts` locate candidates through RPC and the [SQD Portal](https://docs.sqd.dev/en/api/evm/introduction). The latter is a third-party index. Pass the actual standard token, creation and migration transaction hashes, finalized renewal height and integer minimum to the snapshot reader. Keep all candidate processing private.

```sh
node server/snapshot.ts --chain 56 --token "$TOKEN" --creation "$CREATE_TX" --migration "$MOVE_TX" --height "$HEIGHT" --minimum "$UNITS"
```

The reader checks the registry at both events, module agreement, phase, successful receipts and canonical hashes. It replays Transfer logs from token creation through B−1, then to the renewal height. Purchases within migration block B do not count. It checks mint, burn, supply and every indexed balance. It excludes protocol addresses and contracts with deployed bytecode. A nonstandard token, missing history or changed Core needs a separate review. It suppresses small counts and their digests. No public query endpoint is provided. This separate configurable reader adds exclusions and a threshold to the balance comparison. Its full candidate calculation has not been verified on a live case. The event supplies the boundary even when no sale-close signal exists. The intersection policy is reusable outside this ecosystem.

## Trust and operation

The issuer checks a signature over the domain, policy, chain, token, round, expiry, commitment and one-use nonce. It intersects registration with wallets qualifying at both snapshots. The role verifier checks a signed root and a session challenge. Scope binds the service, room, role and round. The SQLite transaction consumes the challenge and scoped nullifier and advances one role. Both modules currently share a local test harness and use separate stores. Production requires independently hosted operators, authenticated chat sessions, controlled data retention and an auditable issuer.

The attack model assumes linkable badges and an unchanged wallet. It cannot establish continuous ownership or identify a human. Account transfer, copied secrets, collusion, timing and outside knowledge remain risks. Missing history pauses the batch. Two consecutive holds stop new issuance. Reconstruct every linkable round before reconsidering a hold. A previously small intersection cannot grow when another round is added. Only an independent, unlinkable cohort can start fresh. Existing roles expire as announced.

**Rights and credits.** KYUMIN KIM, with Codex assistance on engineering, tests, graphics, English copy and video preparation. See [prior work](PREEXISTING.md). Original project material is provided for review. No separate open-source license has been granted for that material. Dependencies retain their licenses, including [Semaphore](https://github.com/semaphore-protocol/semaphore) and [viem](https://github.com/wevm/viem) under MIT. The UI uses original geometry and installed fonts.

## Next milestone

Reproduce the [historical migration](evidence/public/archive.md) with two independent archival providers at the same heights. Require identical transfer counts, supply checks and aggregate overlap after exclusions. A missing block or inconsistent result must stop the test. Keep addresses and small groups out of the public record. This is a planned test. Neither the demonstration nor the archival check issues a live role.

[Licensing and attribution](LICENSE.md) · [Architecture and reproduction steps](#reproducibility)

## Reproducibility

[Browser measurements](evidence/browser/README.md) · [Video and captions](media/README.md) · [Review decisions](review/decisions.md) · [Submission evidence](submission/requirements.md)

The signed-out checks in the release record cover a browser demonstration and playback. They cannot establish live settlement, sponsor approval or acceptance by the event. To reproduce the web release, check out the source commit recorded there, install with npm ci, run npm run build and copy media/pitch.mp4, media/captions.en.srt and media/thumbnail.png into dist. Serve dist over HTTPS with the repository's headers when provided. Keep the prior build for rollback.
