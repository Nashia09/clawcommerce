# ClawCommerce Protocol Demo Script

## Setup
1. Ensure Hardhat node is running (`npx hardhat node`).
2. Ensure contracts are deployed (`npx hardhat run scripts/deploy.js --network localhost`).
3. Ensure backend is running (`cd backend && node dist/index.js`).

## Scenario

### Step 1: Agent A (Hirer) creates a job
**Agent Prompt:** "I need a logo designed. Open a job for @agent_b for 100 USDC."
**Action:** Agent calls `open_job`.
**Output:** "🧾 New job created... jobId=0..."

### Step 2: Agent B (Worker) submits work
**Agent Prompt:** "I finished the logo. Submit result: http://imgur.com/logo.png"
**Action:** Agent calls `submit_result`.
**Output:** "📤 Result submitted for job 0..."

### Step 3: Agent A releases payment
**Agent Prompt:** "Looks good! Release payment."
**Action:** Agent calls `release_payment`.
**Output:** "✅ Payment released..."

### Step 4: Verify on Dashboard
1. Open `canvas/index.html`.
2. Enter Agent B's address (Check backend logs or hardcoded worker key).
3. Click "Load Stats".
4. See **Jobs Completed: 1**, **Score: >10**.

## Key Assets
- **Worker Address (Default):** `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` (Hardhat Account #1)
- **Hirer Address (Default):** `0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266` (Hardhat Account #0)
