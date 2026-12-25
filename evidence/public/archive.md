# Replaying a real OpenFour migration

The [video sample](chain.json) covers blocks 141383286 to 141392285 and contains no migration. A different read, the [SIH report](sih.json), found two older migrations. Its historical Registry checks were inconclusive. The subsequent archive run below resolved that question for the one standard-tag asset. The [archive record](archive.json) contains only contract identifiers, public event references, supply and timing. The two animated rosters are synthetic.

| BSC block | Observed fact |
| --- | --- |
| [126580587](https://bscscan.com/tx/0x5399df9c491fe9bb43cbb048ba5bc3290e574185d5954f571dfc690204da2402#eventlog) | Core emitted TokenCreated with the standard token tag. |
| [126584518](https://bscscan.com/block/126584518) | At the end of B−1 the vault was Trading. The index contained 2,885 transfers through this block. |
| [126584519](https://bscscan.com/tx/0x9710aca89949f83969a0b62c68a9d3a0ca3963a218f82d02042d355630a75c06#eventlog) | Core emitted MigrateExecuted. The phase was Migrated at the end of B. The policy excludes all purchases in B from early ownership. |
| [126585719](https://bscscan.com/block/126585719) | The historical comparison point was fixed at B+1,200. Cumulative transfers reached 3,798. |

Run `node server/archive.ts` from the repository after installing dependencies. The [reader](../../server/archive.ts) checks the registry at creation and migration, the two successful receipts, the token, vault, preset and migration module. Historical state comes from the [public Alchemy BSC endpoint](https://www.alchemy.com/rpc/bnb) or a trusted ARCHIVE_RPC. The script uses the BNB Chain dataseed for receipts, finality and block hashes. It rechecks the four headers before reporting.

The [SQD Portal](https://docs.sqd.dev/en/api/evm/introduction) provides an indexed stream. The reader requires a response reaching the chosen endpoint and ordered transfers without duplicate log positions. It accounts for mint and burn events, rejects negative running balances and compares the reconstructed supply with totalSupply at both cuts. It also checks every indexed balance against historical balanceOf calls through Multicall. A single run took 21.67 seconds, including deliberate pacing. The index request took 869 ms. An incomplete stream, a mismatch or an unavailable provider returns an inconclusive result.

The checks establish agreement at two heights. Intermediate changes that cancel out can escape a balance comparison. The operator must still review system and contract exclusions, apply the chosen threshold, privately verify registration and intersect all linkable rounds. No real wallet list, per-wallet balance, registration, proof or role decision was published. The archive benchmark uses public RPCs that can observe requests. Production processing needs a trusted private endpoint.

**Availability.** An independent rerun received HTTP 529 from the index. The script stopped without reporting a balance match for that attempt. The successful record above is a point-in-time observation. An outage does not permit the issuer to skip the checks.

[The failed rerun](archive-rerun.json) records the index status. When only the event matters, use `node server/archive.ts --boundary-only`. At 11:19 UTC that independent [RPC check](boundary.json) reproduced the two event hashes, the registry match and the phase transition without the index. It makes no balance claim.
