# CrowdFunding Smart Contract

A decentralized crowdfunding platform built with **Solidity** where anyone can create fundraising campaigns, contribute ETH, receive refunds for failed campaigns, and allow creators to withdraw funds from successful campaigns.

Built with a strong focus on **security**, **gas efficiency**, and **clean smart contract architecture**.

---

## Features

- Create crowdfunding campaigns
- Fund campaigns with ETH
- Automatic campaign status calculation
- Creator can cancel campaigns before receiving contributions
- Contributors can claim refunds from failed campaigns
- Campaign creators can withdraw funds after successful funding
- Protection against reentrancy attacks
- Custom errors for gas-efficient reverts
- Event logging for frontend integration

---

## Campaign Lifecycle

```text
                +---------+
                | ACTIVE  |
                +---------+
                 /   |   \
                /    |    \
         Cancel      |     Deadline
             |       |         |
             |       |         |
      +------------+ |   Target Reached?
      | CANCELLED  | |      /      \
      +------------+ |    Yes       No
                     |     |         |
                     |     |         |
                     | +------------+|
                     | | SUCCESSFUL ||
                     | +------------+|
                     |       |       |
                     | Withdraw      |
                     |       |       |
                     | +------------+|
                     | | WITHDRAWN ||
                     | +------------+|
                     |               |
                     |               |
                     |        +------------+
                     +------->|  FAILED    |
                              +------------+
                                     |
                                     |
                                Contributors
                                  Refund
```

---

## Contract Architecture

### Campaign

Each campaign stores

- Title
- Creator
- Target Amount
- Raised Amount
- Deadline
- Withdraw Status
- Cancelled Status

### Contribution Tracking

Each contributor's total contribution is tracked independently.

```text
Campaign ID
      ↓
Contributor Address
      ↓
Contribution Amount
```

---

## Campaign Status

Status is **derived dynamically** instead of being stored.

| Status | Description |
|---------|-------------|
| ACTIVE | Campaign is accepting funds |
| FAILED | Deadline passed without reaching target |
| SUCCESSFUL | Funding target reached after deadline |
| WITHDRAWN | Creator has withdrawn funds |
| CANCELLED | Creator cancelled campaign before receiving contributions |

---

## Functions

### Create Campaign

Creates a new crowdfunding campaign.

Checks

- Title cannot be empty
- Deadline must be between 1 and 365 days
- Target amount must be greater than zero

Returns

- Campaign ID

---

### Fund Campaign

Allows users to contribute ETH.

Requirements

- Campaign must be ACTIVE
- Contribution must be greater than zero

---

### Cancel Campaign

Allows creator to cancel the campaign.

Requirements

- Campaign must be ACTIVE
- Campaign must have zero contributions
- Caller must be campaign creator

---

### Withdraw

Allows campaign creator to withdraw funds.

Requirements

- Campaign must be SUCCESSFUL
- Caller must be creator
- Can only happen once

---

### Refund

Allows contributors to reclaim their funds.

Requirements

- Campaign must be FAILED
- Caller must have contributed
- Refund can only be claimed once

---

## Security

This contract follows several Solidity best practices.

### Reentrancy Protection

- OpenZeppelin ReentrancyGuard
- CEI (Checks → Effects → Interactions)

### Custom Errors

Gas-efficient custom errors are used instead of revert strings.

### Pull Payment Model

Refunds are claimed individually.

The contract never loops through contributors.

### Direct ETH Transfers Disabled

Both `receive()` and `fallback()` revert to ensure all ETH enters only through the `fund()` function.

---

## Events

| Event | Description |
|--------|-------------|
| CampaignCreated | New campaign created |
| CampaignFunded | User funded a campaign |
| Refunded | Contributor refunded |
| Withdrawn | Creator withdrew campaign funds |

---

## Project Structure

```
src/
 └── CrowdFunding.sol

test/
 ├── Unit Tests
 ├── Fuzz Tests
 └── Invariant Tests

script/
 └── Deployment Scripts
```

---

## Future Improvements

- ERC20 token crowdfunding
- Milestone-based fund release
- DAO approval before withdrawal
- Platform fee
- Campaign categories
- Campaign images using IPFS
- Pagination for campaign listing
- The Graph integration
- NFT reward badges for contributors
- Upgradeable contract support

---

## Tech Stack

- Solidity ^0.8.4
- Foundry
- OpenZeppelin Contracts

---

## Learning Objectives

This project demonstrates

- Solidity development
- Smart contract architecture
- State machines
- ETH transfers
- Custom errors
- Events
- Reentrancy protection
- CEI pattern
- Dynamic status computation
- Secure refund mechanism

---

## License

MIT