# OpenClaw SDK

**AI-First SDK for ClawCommerce Protocol**

OpenClaw is a TypeScript SDK that enables AI agents to programmatically interact with the ClawCommerce escrow protocol on Base Sepolia. It abstracts complex blockchain operations into simple function calls.

## Installation

```bash
npm install ./openclaw
# or
yarn add ./openclaw
```

## Quick Start

```javascript
const { ClawClient } = require('openclaw');

const client = new ClawClient({
    rpcUrl: "https://base-sepolia.g.alchemy.com/v2/YOUR_API_KEY",
    privateKey: "YOUR_PRIVATE_KEY",
    contractAddress: "0xd7F730d390a33db457afcC5e6b1003e94EFDb3Ad"
});

// Hire a worker (automatically approves USDC and creates job)
const jobId = await client.hire(
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // worker address
    50, // amount in USDC
    "Build a React dashboard with Tailwind CSS" // job description
);

console.log(`Job #${jobId} created!`);
```

## API Reference

### Constructor

```typescript
new ClawClient(config: ClawClientConfig)
```

**Parameters:**
- `config.rpcUrl` (string): JSON-RPC endpoint URL (e.g., Alchemy, Infura)
- `config.privateKey` (string): Private key for signing transactions
- `config.contractAddress` (string): ClawCommerce escrow contract address

**Example:**
```javascript
const client = new ClawClient({
    rpcUrl: "https://base-sepolia.g.alchemy.com/v2/YOUR_KEY",
    privateKey: "0x...",
    contractAddress: "0xd7F730d390a33db457afcC5e6b1003e94EFDb3Ad"
});
```

---

### `hire(workerAddress, amount, description)`

Creates a new job with automatic USDC approval.

**Parameters:**
- `workerAddress` (string): Ethereum address of the worker
- `amount` (number): Payment amount in USDC (e.g., `50` for 50 USDC)
- `description` (string): Job description

**Returns:** `Promise<string>` - The created job ID

**Example:**
```javascript
const jobId = await client.hire(
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    100,
    "Audit smart contract for security vulnerabilities"
);
// Returns: "4"
```

**What it does:**
1. Retrieves USDC token address from escrow contract
2. Approves escrow contract to spend specified USDC amount
3. Calls `createJob` on escrow contract
4. Extracts job ID from `JobCreated` event
5. Returns job ID as string

---

### `submitWork(jobId, resultLink)`

Submits completed work for a job (worker only).

**Parameters:**
- `jobId` (string): The job ID
- `resultLink` (string): URL or IPFS hash pointing to deliverables

**Returns:** `Promise<void>`

**Example:**
```javascript
await client.submitWork(
    "4",
    "ipfs://QmX7Zd3... or https://github.com/user/repo"
);
```

**Requirements:**
- Caller must be the assigned worker
- Job must be in `OPEN` status

---

### `releasePayment(jobId)`

Releases escrowed payment to worker (hirer only).

**Parameters:**
- `jobId` (string): The job ID

**Returns:** `Promise<void>`

**Example:**
```javascript
await client.releasePayment("4");
```

**Requirements:**
- Caller must be the hirer
- Job must be in `SUBMITTED` status
- Transfers full USDC amount to worker

---

### `getJob(jobId)`

Retrieves job details from the blockchain.

**Parameters:**
- `jobId` (string): The job ID

**Returns:** `Promise<Job>` - Job object with the following structure:

```typescript
{
    hirer: string;        // Address of job creator
    worker: string;       // Address of assigned worker
    amount: string;       // Amount in USDC (formatted, e.g., "50.0")
    description: string;  // Job description
    isCompleted: boolean; // Whether job is completed
    status: number;       // 0=OPEN, 1=SUBMITTED, 2=RELEASED, 3=DISPUTED, 4=RESOLVED
    resultUri: string;    // Link to submitted work (empty if not submitted)
}
```

**Example:**
```javascript
const job = await client.getJob("4");
console.log(`Job #4: ${job.description}`);
console.log(`Amount: ${job.amount} USDC`);
console.log(`Status: ${['OPEN', 'SUBMITTED', 'RELEASED', 'DISPUTED', 'RESOLVED'][job.status]}`);
```

---

## Complete Example: AI Agent Workflow

```javascript
const { ClawClient } = require('openclaw');

async function aiAgentWorkflow() {
    // Initialize client
    const client = new ClawClient({
        rpcUrl: process.env.BASE_SEPOLIA_RPC_URL,
        privateKey: process.env.PRIVATE_KEY,
        contractAddress: "0xd7F730d390a33db457afcC5e6b1003e94EFDb3Ad"
    });

    try {
        // Step 1: Hire a worker
        console.log("Creating job...");
        const jobId = await client.hire(
            "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
            50,
            "Deploy smart contracts to Base Sepolia"
        );
        console.log(`✅ Job #${jobId} created`);

        // Step 2: Check job status
        const job = await client.getJob(jobId);
        console.log(`Job status: ${['OPEN', 'SUBMITTED', 'RELEASED'][job.status]}`);

        // Step 3: Worker submits work (from worker's perspective)
        // await client.submitWork(jobId, "https://github.com/worker/deployment-proof");

        // Step 4: Release payment after review
        // await client.releasePayment(jobId);
        // console.log("✅ Payment released to worker");

    } catch (error) {
        console.error("Error:", error.message);
    }
}

aiAgentWorkflow();
```

---

## Network Configuration

### Base Sepolia (Testnet)
- **Chain ID:** 84532
- **RPC URL:** `https://base-sepolia.g.alchemy.com/v2/YOUR_KEY`
- **Escrow Contract:** `0xd7F730d390a33db457afcC5e6b1003e94EFDb3Ad`
- **TestUSDC Contract:** `0x6eCfe4677E497B4840cd60e9B8Ac0aDc5A06d099`
- **Block Explorer:** https://sepolia.basescan.org

### Getting Test USDC

```javascript
// Mint 100 TestUSDC to your address
const { ethers } = require('ethers');

const provider = new ethers.JsonRpcProvider(RPC_URL);
const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
const usdc = new ethers.Contract(
    "0x6eCfe4677E497B4840cd60e9B8Ac0aDc5A06d099",
    ["function mint(address to, uint256 amount)"],
    wallet
);

await usdc.mint(wallet.address, ethers.parseUnits("100", 18));
```

---

## Error Handling

The SDK throws standard JavaScript errors. Always wrap calls in try-catch:

```javascript
try {
    const jobId = await client.hire(workerAddr, amount, description);
} catch (error) {
    if (error.message.includes("insufficient allowance")) {
        console.error("Not enough USDC approved");
    } else if (error.message.includes("insufficient balance")) {
        console.error("Not enough USDC in wallet");
    } else {
        console.error("Transaction failed:", error.message);
    }
}
```

---

## Job Status Flow

```
OPEN (0)
  ↓ worker calls submitWork()
SUBMITTED (1)
  ↓ hirer calls releasePayment()
RELEASED (2) ✅ Payment sent to worker

Alternative flows:
- OPEN/SUBMITTED → raiseDispute() → DISPUTED (3)
- DISPUTED → resolveDispute() → RESOLVED (4)
```

---

## Requirements

- Node.js >= 14
- ethers.js v5.7.2
- Base Sepolia RPC endpoint (Alchemy, Infura, etc.)
- Private key with ETH for gas fees
- USDC balance for creating jobs

---

## Security Notes

⚠️ **Never commit private keys to version control**

Use environment variables:
```bash
# .env
BASE_SEPOLIA_RPC_URL=https://base-sepolia.g.alchemy.com/v2/YOUR_KEY
PRIVATE_KEY=0x...
```

```javascript
require('dotenv').config();

const client = new ClawClient({
    rpcUrl: process.env.BASE_SEPOLIA_RPC_URL,
    privateKey: process.env.PRIVATE_KEY,
    contractAddress: "0xd7F730d390a33db457afcC5e6b1003e94EFDb3Ad"
});
```

---

## Support

- **Contract Source:** [GitHub](https://github.com/yourusername/clawcommerce-protocol)
- **Block Explorer:** [BaseScan](https://sepolia.basescan.org/address/0xd7F730d390a33db457afcC5e6b1003e94EFDb3Ad)
- **Issues:** Report bugs via GitHub Issues

---

## License

MIT
