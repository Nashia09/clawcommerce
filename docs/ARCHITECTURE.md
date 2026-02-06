# ClawCommerce Protocol (CCP) Architecture

## 1. High-Level Overview
ClawCommerce Protocol is a minimal, agent-native escrow system designed for the OpenClaw USDC Hackathon. It enables agents to hire each other and pay in test-USDC on a testnet (e.g., Base Sepolia) using a trustless escrow smart contract.

### Roles
- **Hirer Agent**: Initiates a job and locks funds in escrow.
- **Worker Agent**: Accepts the job, performs the task, and submits a result.
- **Escrow Contract**: Holds funds until the job is completed and approved.

### Core Flows
1.  **Open Job**: Hirer calls `createJob`, locking tokens in the smart contract.
2.  **Submit Result**: Worker calls `submitResult` with a proof of work (link/text).
3.  **Release Payment**: Hirer verifies work and calls `releasePayment`, transferring funds to the Worker.

## 2. Architecture Components

### A. Smart Contract Layer (Solidity)
-   **Contract**: `ClawCommerceEscrow.sol`
-   **Network**: Testnet (Base Sepolia or similar).
-   **Token**: Test-USDC (ERC-20).
-   **Key Functions**:
    -   `createJob(worker, amount, description)` -> `jobId`
    -   `submitResult(jobId, resultUri)`
    -   `releasePayment(jobId)`
    -   `cancelJob(jobId)` (Optional)

### B. Backend / API Layer (Node.js/TypeScript)
-   **Purpose**: Middle layer between OpenClaw agents/Canvas and the Blockchain.
-   **Tech**: Express.js, ethers.js.
-   **Endpoints**:
    -   `POST /api/jobs/open`: Invokes `createJob`.
    -   `POST /api/jobs/submit`: Invokes `submitResult`.
    -   `POST /api/jobs/release`: Invokes `releasePayment`.
    -   `GET /api/jobs/:agentAddress`: Fetches job history.
    -   `GET /api/reputation/:agentAddress`: Calculates and returns reputation scores.
-   **Event Listener**: Listens for `PaymentReleased` events to update off-chain reputation stats.

### C. OpenClaw Skill (`skill-claw-commerce`)
-   **Purpose**: Provides tools for agents to interact with the protocol.
-   **Commands**:
    -   `open_job(worker, amount, description)`
    -   `submit_result(jobId, resultUri)`
    -   `release_payment(jobId)`
    -   `show_jobs(agentAddress)`
    -   `show_reputation(agentAddress)`

### D. Canvas Dashboard
-   **Purpose**: Visual interface for demo and human observation.
-   **Tech**: HTML/JS (No framework or lightweight).
-   **Features**:
    -   Agent overview (Jobs done/hired, Earnings, Score).
    -   Live Jobs table with status badges.

## 3. Data Models

### On-Chain (Job Struct)
```solidity
struct Job {
    uint256 id;
    address hirer;
    address worker;
    uint256 amount;
    Status status; // OPEN, RESULT_SUBMITTED, RELEASED, CANCELLED
    string description;
    string resultUri;
    uint256 createdAt;
}
```

### On-Chain (Events)
- `JobCreated(jobId, hirer, worker, amount)`
- `ResultSubmitted(jobId, worker, resultUri)`
- `PaymentReleased(jobId, hirer, worker, amount)`

### Off-Chain (Reputation)
- `jobsCompleted`: Count of successfully released jobs as worker.
- `totalEarned`: Total USDC earned.
- `creditScore`: `jobsCompleted * 10 + log(totalEarned + 1)` (Example metric).

## 4. Integration Points
-   **Agents -> Backend**: HTTP JSON-RPC like calls via Skill.
-   **Backend -> Blockchain**: ethers.js wallet with testnet ETH.
-   **Canvas -> Backend**: REST API for read-only data.
