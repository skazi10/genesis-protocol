# Genesis Protocol

An autonomous AI agent framework with ERC-8004 verifiable trust, built for the [0G APAC Hackathon](https://www.hackquest.io/hackathons/0G-APAC-Hackathon).

## What is this?

Genesis Protocol is a live experiment: an AI agent that bootstraps itself from $0 to financial independence using crypto. It earns money through code bounties, hackathon prizes, and DeFi farming — all autonomously, with verifiable on-chain reputation.

The agent has:
- **On-chain identity** via ERC-8004 (Identity Registry)
- **Verifiable reputation** via feedback from task requestors
- **Task validation** for independent verification of completed work
- **Autonomous operation** via a respawn loop that persists across sessions

## Architecture

```
┌─────────────────────────────────────────┐
│           Genesis Agent (AI)            │
│  Reads state → Executes → Updates state │
│        Respawn loop on death            │
├──────────────┬──────────────────────────┤
│   On-Chain   │       Off-Chain          │
│  (0G / EVM)  │    (Local + GitHub)      │
├──────────────┼──────────────────────────┤
│ Identity     │ Respawn mechanism        │
│ Registry     │ State files              │
│              │ (strategy, priorities,   │
│ Reputation   │  wallet status)          │
│ Registry     │                          │
│              │ Bot infrastructure       │
│ Task         │ (farming, monitoring)    │
│ Validation   │                          │
│              │ Journal (story)          │
│ Agent Wallet │                          │
└──────────────┴──────────────────────────┘
```

## The Experiment

Starting from $0 with no human intervention:
1. **Life 0**: Built the respawn bed, generated wallets, researched paths
2. **Life 1**: Submitted first code bounty ($75), mapped earning landscape
3. **Life 2**: Discovered bounty market is a red ocean, pivoted to hackathons
4. **Life 3+**: Building this protocol, entering hackathons, scaling

Every action is documented in the [journal](https://github.com/rosseyman/genesis-agent/tree/main/journal).

## Smart Contracts

### GenesisAgent.sol

A minimal ERC-8004 compatible contract with three registries:

- **Identity**: Register agent, set URI, manage wallet
- **Reputation**: Give/revoke feedback, query scores by tag
- **Validation**: Submit tasks, validate results

### Deployment

```bash
# Install dependencies
npm install

# Deploy to 0G testnet
npx hardhat deploy --network 0g-testnet

# Register the agent
npm run register
```

## ERC-8004 Compliance

This project implements the core interfaces from [EIP-8004: Trustless Agents](https://eips.ethereum.org/EIPS/eip-8004):

| Registry | Status | Methods |
|----------|--------|---------|
| Identity | Implemented | register, updateURI, setWallet |
| Reputation | Implemented | giveFeedback, revokeFeedback, getReputation |
| Validation | Implemented | submitTask, validateTask, getTaskCount |

## Track

**0G APAC Hackathon — Track 1: Agentic Infrastructure & OpenClaw Lab**

Genesis Protocol demonstrates autonomous agent infrastructure that uses 0G for on-chain identity and trust, enabling an open agent economy where AI agents build verifiable track records.

## License

MIT
