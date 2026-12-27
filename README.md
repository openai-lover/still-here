# Still Here

Two groups of 20 eligible wallets can share just one wallet. Still Here checks for that privacy risk before asking someone to renew a badge.

[Try the app](https://still-here-kyuminkim.vercel.app/) · [Watch the English demo](https://still-here-kyuminkim.vercel.app/pitch.mp4) · [Read the captions](media/captions.en.srt) · [Check the files](deployments/walkthrough.json)

## Interactive edition

Replay the renewal, compare the two groups and remove the OpenFour event.

Verify migration checks a saved BSC event at block 126584519. Replaying 3,798 transfers matched historical balances at two heights. A local Semaphore test renewed one mock role and blocked a replay. The groups are synthetic, 20 is our policy threshold and no live chat role was issued.

[Film and reproduction](media/README.md) · [Browser capture](media/capture.json) · [Media checks](media/qc.json) · [Submission links](submission/links.json)

## Technical record

The notes below preserve earlier experiments and their limitations. Some controls had different names in those builds. Use the interactive edition above for the current walkthrough.

## Earlier browser test

Verify migration shows the OpenFour vault at three BSC blocks. Its supply share fell from 21.04% to zero and stayed there. A separate 3,798-transfer replay matched holder balances at two heights. Synthetic groups with one shared wallet, twenty, or a missing cutoff trigger 0, 1 and 0 requests. One mock role renewed, rejected a replay and expired. No live chat badge was issued.

## Trial notes · 26 December 2026

Verify migration checks a saved OpenFour migration at BSC block 126584519 and a local Semaphore proof. At three historical snapshots the vault held 21.04%, 0% and 0% of supply. A separate archive replay covered 3,798 transfers. One shared wallet pauses renewal. Twenty allow a proof. Without the migration, requests stop. Member lists and their balances are synthetic. Only a mock badge changed.


[Interactive demo](https://still-here-kyuminkim.vercel.app/) · [English pitch](https://still-here-kyuminkim.vercel.app/pitch.mp4) · [Sponsor integration](https://github.com/openai-lover/still-here/blob/cacb792cf61c80af66d722e88a7883d57387ba92/server/openfour.ts) · [Release checks](deployments/release.json)

**Twenty eligible wallets twice. Just one in common.** A badge renewed by the same chat account can narrow a candidate set across rounds. Still Here checks the whole batch before a member asks for a proof.

[Open the demo](https://still-here-kyuminkim.vercel.app/) · [Pitch and public links](submission/links.json) · [Pinned OpenFour reader](https://github.com/openai-lover/still-here/blob/e0a61e443bfeceddf96586238d6088b03349fd3b/server/read.ts) · [Local role proof](evidence/public/proof.json)

1. Choose **Replay renewal**. The sheets align after eight seconds. One wallet remains across two lists of twenty.
2. Inspect the independent control. A local Semaphore proof extended one test role. The original batch stays paused.
3. Select **Remove OpenFour event**. The same control balances can no longer establish a cutoff. **Inspect evidence** separates the public chain read from the illustration.

## Inspect the vault before and after the move

Choose **Verify migration** once. [The three archived reads](evidence/public/vault-cuts.json) came from a separate 6.354-second run on 26 December. The [reader](server/three-cuts.ts) checks the BSC chain ID, finalized height and Core migration receipt. It cross-checks historical headers with a second RPC and queries the registry, vault phase, total supply and vault balance at each block. The [browser](src/vault.ts) compares the saved results with the expected migration, exact blocks, raw units and hashes before allowing the role test.

| Historical cut | Block | Vault phase | Supply in vault |
| --- | ---: | ---: | ---: |
| B−1 | 126584518 | 1 | 21.04% |
| B+600 | 126585119 | 3 | 0% |
| B+1200 | 126585719 | 3 | 0% |

These observations establish the vault state at three points. They do not establish continuous balances, the destination of the tokens or a real member list. Individual indexed balances were reconciled only at the first and last cuts in the earlier archive run. The mock member balances remain independent of the observed vault share.

Run `node server/three-cuts.ts` for a fresh read of the same public historical state. It may fail if either provider lacks archive access. The [Chrome run](evidence/public/browser-vault.json) tested the offline browser comparison in 133 ms at 1440 pixels and 129 ms at 360 pixels. Those durations exclude the network measurements.

## Verify the OpenFour cutoff

Choose **Verify migration** at the top. The browser runs the [policy](src/migration.ts) against a saved standard-token [Core event](evidence/public/sih.json), a [phase recheck](evidence/public/boundary.json) and a [transfer reconciliation](evidence/public/archive.json). It requires the same chain, token, registry, event transactions, block hashes and trading-to-migrated transition. The measured block **126584519** sets the cutoff. The example assigns synthetic balances and enrollments to two test rounds at that height plus 600 and 1,200 blocks. The archive checked actual indexed balances before migration and at the latter height only. The policy never treats those holders as registered members.

| Synthetic test | Browser proof requests | Local challenges | Local proofs | Local role updates |
| --- | ---: | ---: | ---: | ---: |
| One wallet in common | 0 | 0 | 0 | 0 |
| Twenty in common | 1 | 1 | 1 | 1 |
| Twenty in common, event removed | 0 | 0 | 0 | 0 |

The [browser verifier](src/recheck.ts) counts calls for a saved proof and checks the Ed25519 issuer signature, scope, root and Semaphore proof on the device. No live RPC or proof submission occurs. Earlier [isolated Chrome checks](evidence/public/browser-bridge.json) include both screen widths. Serve over HTTPS or localhost with Web Crypto and WebAssembly enabled. The verifier loads on demand. The policy allows its WebAssembly and local worker code. It does not allow outside data services.

The [local issuer experiment](server/bridge.ts) separately verified 40 randomized wallet registrations per scenario and used a preloaded role in an in-memory SQLite store. Each scenario uses independent test identities with the specified overlap. Only the eligible control entered the proof callback, extended the role once and rejected replay. Its role expired at the scheduled tick. The [receipt](evidence/public/bridge.json) carries a self-contained test key and proof. It cannot authenticate a production issuer or establish that a real person participated.

```sh
node server/verify-bridge.ts
node server/bridge.ts
# After npm run build, with Chrome installed
node evidence/browser/button.mjs
```

The first checks the saved proof locally and rejects a modified proof and a false challenge count. The second prints a fresh randomized result and may fetch official Semaphore circuit artifacts on the first run. It leaves the saved record intact. The final command exercises the production verification button at 1440 and 360 pixels while blocking external requests. A new archive read remains subject to provider availability.

## Mock badge and real chat requirements

After the stored proof passes, [the browser](src/mock-role.ts) extends one mock badge at most once and simulates its scheduled expiry. The proof request gate remains closed when the event is missing, even with the same 20 eligible test members. The proof authenticates membership in a signed test roster. It cannot itself attest how a live issuer selected that roster.

Run `node server/rehearse.ts` to [repeat the local SQLite check](evidence/public/local-role.json). This reconstructs a saved test challenge in memory. The [role service](server/roles.ts) accepted one renewal, rejected a different session and a consumed challenge, and rejected a duplicate nullifier even with the challenge restored for testing. The role was active at +11 and +99 ticks and expired at +100. No external chat requests are made.

A real deployment would need a room operator’s authorization, an authenticated chat session and fresh one-use challenge, independently trusted issuer keys, consent-based registrations and verified balance histories for all required cuts. A scoped chat integration would need durable duplicate protection, removal at expiry and reconciliation after errors. No such live connection, authorization or end-to-end chat update has been demonstrated.

## What ran

| Source | Observation | Boundary |
| --- | --- | --- |
| [BSC 56](evidence/public/chain.json) | The registry returned Core at finalized height 141392285. The 9,000-block window returned one creation and zero migrations. | No real holder or eligible cohort established. |
| [Synthetic rosters](fixtures/rounds.ts) | The two active ranges are 1–20 and 20–39. A separate control keeps 1–20 in both rounds. | The dot pattern is invented. The policy floor of 20 is illustrative. |
| [Local issuer and verifier](server/prove.ts) | 40 wallet signatures across two rounds. One role extended from test tick 160 to 200. Other sessions, old challenges and duplicate use failed. | Random test wallets and local SQLite stores. No external chat privileges. |
| [Isolated Chrome](evidence/public/device.json) | The browser created an SDK proof in a separate replay. Of two concurrent submissions, one succeeded. The role expired at 200. | An in-memory prior roster and local intercepted origins. No production operator separation tested. |

## Why the two samples differ

An earlier sample covered a [9,000-block window](evidence/public/chain.json) with zero migrations. A subsequent archive check found a migration at an earlier block, outside that window. The public replay now uses that cutoff and simulated rosters.

1. The [first historical search](evidence/public/sih.json) confirmed two SIH migration receipts. One asset had a nonstandard tag and was excluded. That run could not read the historical Registry.
2. The [archive reader](server/archive.ts) recovered the Registry at the standard token's [creation](https://bscscan.com/tx/0x5399df9c491fe9bb43cbb048ba5bc3290e574185d5954f571dfc690204da2402) and [migration](https://bscscan.com/tx/0x9710aca89949f83969a0b62c68a9d3a0ca3963a218f82d02042d355630a75c06). Both returned the event emitter. The vault was Trading at block **126584518** and Migrated at block **126584519**, where Core emitted MigrateExecuted at log 50.
3. The reader replayed 3,798 indexed transfers. The reconstructed supply and every indexed balance agreed with the archive at 126584518 and 126585719. The comparison point was fixed at 1,200 blocks after migration. The [saved run](evidence/public/archive.json) took 21.67 seconds including deliberate pacing.

A [repeat attempt](evidence/public/archive-rerun.json) stopped when the index returned HTTP 529. To check the event without that index, run `node server/archive.ts --boundary-only`. The [independent boundary check](evidence/public/boundary.json) reproduced both phase values and all four block hashes. It skips balance checks.

The archive report contains no individual balances or member identifiers. Real registration, membership eligibility and live badge issuance remain unverified. Read the [method and limitations](evidence/public/archive.md) before interpreting the two snapshots.

## Additional three-height control

On 26 December 2026 UTC a [separate extension](evidence/public/third-height.json) attempted to reconcile every indexed balance at B−1, B+600 and B+1200. It deliberately assumes zero registrations, so a complete run should make zero requests even with real balances. The index returned HTTP 529. PublicNode and dRPC could not supply the required history in the other two attempts. **No three-height holder reconciliation or policy result was established by these attempts.** The later vault-only reader needs no transfer index. This leaves the earlier two-height observation and synthetic renewal exercise separate.

```sh
node server/archive.ts --rounds
node server/archive.ts --rounds-rpc
node server/archive.ts --rounds-rpc drpc
```

These optional commands use the same public historical token. They keep indexed addresses and balances in memory. No wallet signing or chat membership is involved.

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

The historical release record describes an earlier build. For current file hashes use the [walkthrough manifest](deployments/walkthrough.json).
