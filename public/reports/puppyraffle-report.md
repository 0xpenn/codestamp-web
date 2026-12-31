# PuppyRaffle Security Review

**Auditor:** 0xpen
**Scope:** `src/PuppyRaffle.sol` (single file)
**Commit reviewed:** `[FILL: output of git log -1 --format=%H in 2023-10-Puppy-Raffle]`
**Compiler:** Solidity 0.7.6 (no built-in overflow checks)
**Tooling:** manual review against a personal checklist (reentrancy, forced ETH, weak randomness, integer overflow and unsafe casts, access control, denial of service), plus Foundry for every proof of concept.

> **Context, stated plainly.** PuppyRaffle is a well-known, deliberately vulnerable training codebase. This is a portfolio review of it, not a new discovery. The list below is not exhaustive: it contains only findings that I proved with a passing test.

## Summary of findings

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 3 |
| Medium | 3 |
| Low | 0 |
| Informational | 0 |

| ID | Title | Test |
|---|---|---|
| H-1 | Reentrancy in `refund()` lets an attacker drain the raffle | `test_refundReentrancy` (`ReentrancyPoC.t.sol`) |
| H-2 | `totalFees` truncation locks protocol fees | `test_totalFeesTruncation` (`FindingsPoC.t.sol`) |
| H-3 | Weak randomness lets the caller choose the winner | `test_randomnessPredictable` (`FindingsPoC.t.sol`) |
| M-1 | Quadratic duplicate check makes entry cost explode | `test_duplicateCheckDoS` (`FindingsPoC.t.sol`) |
| M-2 | Strict balance check lets 1 wei of forced ETH lock fees | `test_forcedEthLocksFees` (`FindingsPoC.t.sol`) |
| M-3 | Two refunds block every new entry | `test_twoRefundsBlockEntries` (`FindingsPoC.t.sol`) |

Severity follows impact times likelihood. A High means real loss of funds or control with a cheap, realistic attack. A Medium means denial of service or locked protocol funds without loss of player funds.

---

## [H-1] Reentrancy in `refund()` lets an attacker drain the raffle

### Summary
`refund()` sends ETH to the caller before it clears the caller's slot in `players` (L96–104). A malicious contract can call `refund()` again from its `receive()` function until the raffle is empty.

### Description
`refund()` pays the entrance fee with `sendValue` first, and only afterwards runs `players[playerIndex] = address(0)` (L103). While the ETH is being sent the slot is still filled, so an attacker's `receive()` can call `refund()` again and both `require` checks still pass.

### Impact
An attacker with a single entry can take every other player's entrance fee.

### Proof of Concept
`test_refundReentrancy` in `ReentrancyPoC.t.sol`:
1. Four honest players enter (4 ETH).
2. `ReentrancyAttacker`, a contract with a `receive()` function, enters with 1 ETH and calls `refund()`.
3. Each time the raffle pays it, `receive()` calls `refund()` again while the raffle still holds funds.

Result: the raffle held 5 ETH (4 honest plus the attacker's 1) before the `refund` call and 0 after. The attacker ended with 5 ETH: its own 1 ETH plus the 4 ETH of honest players.

Run: `forge test --match-test test_refundReentrancy -vvv`

### Recommendation
Follow Checks-Effects-Interactions: clear the slot before sending ETH. A reentrancy guard on top is optional extra protection.

```diff
 function refund(uint256 playerIndex) public {
     address playerAddress = players[playerIndex];
     require(playerAddress == msg.sender, "PuppyRaffle: Only the player can refund");
     require(playerAddress != address(0), "PuppyRaffle: Player already refunded, or is not active");
-    payable(msg.sender).sendValue(entranceFee);
-    players[playerIndex] = address(0);
-    emit RaffleRefunded(playerAddress);
+    players[playerIndex] = address(0);
+    emit RaffleRefunded(playerAddress);
+    payable(msg.sender).sendValue(entranceFee);
 }
```

---

## [H-2] `totalFees` truncation permanently locks protocol fees

### Summary
`totalFees` is a `uint64` (L30) and `selectWinner` adds `uint64(fee)` to it (L134). Solidity 0.7.6 does not check overflow or casts, so a large fee silently truncates, and `withdrawFees` then reverts forever.

### Description
The fee is 20% of the round's entrance fees. A `uint64` holds at most 18,446,744,073,709,551,615 wei (about 18.45 ETH). In a round with 100 players at 1 ETH, the fee is 20 ETH, which is above that limit, so the stored value wraps. `withdrawFees` requires `address(this).balance == uint256(totalFees)` (L158). The truncated `totalFees` no longer matches the balance, so the check fails in normal operation.

### Impact
All accrued and future protocol fees become unwithdrawable. User funds are not affected.

### Proof of Concept
`test_totalFeesTruncation`: 100 players enter at 1 ETH, the raffle ends and `selectWinner` runs. `totalFees` equals `20 ether - 2**64` (about 1.55 ETH) instead of 20 ETH, and `withdrawFees` reverts with "PuppyRaffle: There are currently players active!" even though no players are active.

Run: `forge test --match-test test_totalFeesTruncation -vv`

### Recommendation
```diff
-    uint64 public totalFees = 0;
+    uint256 public totalFees = 0;
 ...
-    totalFees = totalFees + uint64(fee);
+    totalFees = totalFees + fee;
```

---

## [H-3] Weak randomness lets the caller choose the winner

### Summary
The winner index (L129) and the puppy's rarity (L139) are derived from `msg.sender`, `block.timestamp` and `block.difficulty`. All three are known or controllable by the caller of `selectWinner`.

### Description
`selectWinner` is permissionless. An attacker who is a player can compute, off-chain and at no cost, which calling address makes the hash resolve to their own index, and then call from that address. The same applies to rarity.

### Impact
The attacker wins the prize pool and can pick a rare puppy, instead of the winner being random.

### Proof of Concept
`test_randomnessPredictable`: four players enter, the raffle ends, and the test searches caller addresses until one maps to player index 2. It calls `selectWinner` from that address, and `previousWinner` equals player 2.

Run: `forge test --match-test test_randomnessPredictable -vv`

### Recommendation
Use a verifiable randomness source such as Chainlink VRF, or a commit-reveal scheme. Do not use block fields or `msg.sender` as randomness.

---

## [M-1] Quadratic duplicate check makes entry cost explode

### Summary
`enterRaffle` checks for duplicates with a nested loop over all pairs of players (L86–88), so the cost of entering grows with the square of the number of existing players.

### Impact
Late entrants pay far more gas than early ones, and the raffle becomes too expensive to enter well before it is full. An attacker can fill the raffle with cheap addresses to price out honest players.

### Proof of Concept
`test_duplicateCheckDoS` measured:
- First entrant: **59,830 gas**
- 201st entrant: **16,861,609 gas** (about 282 times more)

Because the loop dominates, a single entry would exceed a 30M gas block limit at roughly 268 players (an estimate extrapolated from the measured point, not measured directly; check the current block gas limit).

Run: `forge test --match-test test_duplicateCheckDoS -vv`

### Recommendation
Replace the nested loop with a mapping that records each address's raffle round or active status, so duplicate checks cost O(1) per entrant.

---

## [M-2] Strict balance check lets 1 wei of forced ETH lock fees

### Summary
`withdrawFees` requires `address(this).balance == uint256(totalFees)` (L158). Anyone can break that equality by force-sending ETH with `selfdestruct`, which the contract cannot refuse.

### Impact
After one round (balance and `totalFees` equal), sending 1 wei makes `withdrawFees` revert although no players are active. By reading the code, the gap does not close on its own: each later round adds the same fee to both the balance and `totalFees`, so the 1 wei difference persists. The test proves the first revert. Only protocol fees are locked, not player funds.

### Proof of Concept
`test_forcedEthLocksFees`: after a normal round the balance equals `totalFees`. A contract created with 1 wei calls `selfdestruct` towards the raffle, and `withdrawFees` then reverts.

Run: `forge test --match-test test_forcedEthLocksFees -vv`

### Recommendation
Do not gate `withdrawFees` on the contract's balance. Track fees through explicit accounting and send `totalFees` to `feeAddress`.

---

## [M-3] Two refunds block every new entry

### Summary
`refund` writes `address(0)` into the player's slot (L103) instead of removing it. The duplicate check (L86–88) compares every pair of slots, including those, so two refunded slots count as duplicates of each other.

### Impact
Once two players have refunded, every later call to `enterRaffle` reverts for the rest of the round. A refund returns the full entrance fee, so an attacker can do this for the cost of gas. It happens by accident too, if any two honest players refund. No funds are lost, and the block lasts until the round ends and the players array is cleared.

### Proof of Concept
`test_twoRefundsBlockEntries`: a control entry succeeds. Four players enter, two of them refund, and the next `enterRaffle` reverts with "PuppyRaffle: Duplicate player".

Run: `forge test --match-test test_twoRefundsBlockEntries -vv`

### Recommendation
Remove the refunded slot instead of blanking it, or skip `address(0)` in the duplicate check. Moving to the mapping suggested in M-1 fixes both findings.

```diff
-    players[playerIndex] = address(0);
+    players[playerIndex] = players[players.length - 1];
+    players.pop();
```
Note that removing by swap-and-pop changes the indices of other players, so any index-based logic has to be reviewed.

---

## Reproducing the results

```
cd 2023-10-Puppy-Raffle
git checkout <commit reviewed>
forge test --match-path test/ReentrancyPoC.t.sol -vv
forge test --match-path test/FindingsPoC.t.sol -vv
```

## Notes on scope and limits

- Only `src/PuppyRaffle.sol` was reviewed.
- Findings without a passing proof of concept were left out on purpose, so this report understates what a longer review would find.
