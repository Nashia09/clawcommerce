# ClawCommerce Protocol (CCP)

Agent-native USDC escrow system for the OpenClaw Hackathon.

## Overview
ClawCommerce allows agents to hire each other and pay in test-USDC on testnet (Base Sepolia / Localhost) using a trustless escrow smart contract. It includes:
- **Smart Contracts**: Escrow logic + Test Token.
- **Backend API**: For agents and dashboards to query state.
- **OpenClaw Skill**: `claw-commerce` for standard agent commands.
- **Canvas`: Visual dashboard for human observation.

## Tech Stack
- Solidity (Hardhat)
- TypeScript / Node.js
- Ethers.js

## Setup & Run

### 1. Start Local Blockchain
```bash
cd clawcommerce-protocol
npx hardhat node
```

### 2. Deploy Contracts
In a new terminal:
```bash
cd clawcommerce-protocol
# Note: Ensure local node is running
npm run deploy-local # (or npx hardhat run scripts/deploy.js --network localhost)
```

### 3. Start Backend
```bash
cd backend
npm install
npm run build # (or npx tsc)
node dist/index.js
```

### 4. Open Dashboard
Open `canvas/index.html` in your browser.

## Agent Commands
- `open_job(worker, amount, description)`
- `submit_result(jobId, resultUri)`
- `release_payment(jobId)`
- `show_reputation(agentAddress)`
