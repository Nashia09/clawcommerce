import { ethers } from 'ethers';

export class ClawClient {
    private provider: ethers.providers.Provider;
    private wallet?: ethers.Wallet;
    private escrow: ethers.Contract;
    private token: ethers.Contract;

    constructor(config: {
        rpcUrl: string,
        privateKey?: string,
        contractAddress: string,
        usdcAddress?: string
    }) {
        this.provider = new ethers.providers.JsonRpcProvider(config.rpcUrl);

        const abi = [
            "function createJob(address worker, uint256 amount, string description) returns (uint256)",
            "function submitResult(uint256 jobId, string resultUri)",
            "function releasePayment(uint256 jobId)",
            "function raiseDispute(uint256 jobId, string reason)",
            "function jobs(uint256) view returns (address hirer, address worker, uint256 amount, string description, bool isCompleted, uint8 status, string resultUri, string disputeReason)",
            "function usdcToken() view returns (address)",
            "event JobCreated(uint256 indexed jobId, address indexed hirer, address indexed worker, uint256 amount, string description)"
        ];

        // If private key provided, creating signing wallet
        if (config.privateKey) {
            this.wallet = new ethers.Wallet(config.privateKey, this.provider);
            this.escrow = new ethers.Contract(config.contractAddress, abi, this.wallet);
        } else {
            this.escrow = new ethers.Contract(config.contractAddress, abi, this.provider);
        }

        // Initialize token contract (read-only valid for now until we know address)
        // We'll fetch it dynamically if needed
        this.token = new ethers.Contract(config.usdcAddress || ethers.constants.AddressZero, [
            "function approve(address spender, uint256 amount) returns (bool)",
            "function balanceOf(address account) view returns (uint256)"
        ], this.wallet || this.provider);
    }

    /**
     * Create a new job offer (Must approve USDC first!)
     */
    async hire(workerAddress: string, amount: number, description: string): Promise<string> {
        if (!this.wallet) throw new Error("Private key required for signing");
        console.log(`[OpenClaw] Hiring ${workerAddress} for ${amount} USDC...`);

        // 1. Check/Approve Token
        const usdcAddress = await this.escrow.usdcToken();
        const usdc = new ethers.Contract(usdcAddress, ["function approve(address, uint256) returns (bool)"], this.wallet);

        const weiAmount = ethers.utils.parseUnits(amount.toString(), 18);

        const approveTx = await usdc.approve(this.escrow.address, weiAmount);
        await approveTx.wait();
        console.log(`[OpenClaw] Approved USDC`);

        // 2. Create Job
        const tx = await this.escrow.createJob(workerAddress, weiAmount, description);
        const receipt = await tx.wait();

        // Find event for JobId
        const event = receipt.events?.find((e: any) => e.event === 'JobCreated');
        const jobId = event?.args?.jobId.toString();

        console.log(`[OpenClaw] Job Created: #${jobId}`);
        return jobId;
    }

    /**
     * Submit work for a job
     */
    async submitWork(jobId: string, resultLink: string) {
        if (!this.wallet) throw new Error("Private key required");

        const tx = await this.escrow.submitResult(jobId, resultLink);
        await tx.wait();
        console.log(`[OpenClaw] Work submitted for Job #${jobId}`);
    }

    /**
     * Release payment to worker
     */
    async releasePayment(jobId: string) {
        if (!this.wallet) throw new Error("Private key required");

        const tx = await this.escrow.releasePayment(jobId);
        await tx.wait();
        console.log(`[OpenClaw] Payment released for Job #${jobId}`);
    }

    /**
     * Get job details
     */
    async getJob(jobId: string) {
        return await this.escrow.jobs(jobId);
    }
}
