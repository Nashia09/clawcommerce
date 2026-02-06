// Contract interaction using user's wallet
class ContractInterface {
    constructor(contractAddress, abi, walletManager) {
        this.contractAddress = contractAddress;
        this.abi = abi;
        this.walletManager = walletManager;
        this.contract = null;
    }

    async initialize() {
        if (!this.walletManager.isConnected()) {
            throw new Error('Wallet not connected');
        }

        this.contract = new ethers.Contract(
            this.contractAddress,
            this.abi,
            this.walletManager.signer
        );
    }

    async createJob(workerAddress, amount, description) {
        if (!this.contract) await this.initialize();

        try {
            // Amount should be in token units (e.g., "100" for 100 tokens)
            const amountWei = ethers.parseUnits(amount, 18);

            // First approve the escrow contract to spend tokens
            const tokenAddress = await this.contract.usdcToken();
            const tokenContract = new ethers.Contract(
                tokenAddress,
                ['function approve(address spender, uint256 amount) returns (bool)'],
                this.walletManager.signer
            );

            console.log('Approving token spend...');
            const approveTx = await tokenContract.approve(this.contractAddress, amountWei);
            await approveTx.wait();
            console.log('Approval confirmed');

            // Create the job
            console.log('Creating job...');
            const tx = await this.contract.createJob(workerAddress, amountWei, description);
            const receipt = await tx.wait();

            // Find JobCreated event
            const event = receipt.logs.find(log => {
                try {
                    return this.contract.interface.parseLog(log)?.name === 'JobCreated';
                } catch (e) {
                    return false;
                }
            });

            const parsedLog = event ? this.contract.interface.parseLog(event) : null;
            const jobId = parsedLog?.args[0];

            return {
                jobId: jobId.toString(),
                txHash: receipt.hash
            };
        } catch (error) {
            console.error('Error creating job:', error);
            throw error;
        }
    }

    async submitResult(jobId, resultUri) {
        if (!this.contract) await this.initialize();

        try {
            const tx = await this.contract.submitResult(jobId, resultUri);
            const receipt = await tx.wait();
            return { txHash: receipt.hash };
        } catch (error) {
            console.error('Error submitting result:', error);
            throw error;
        }
    }

    async releasePayment(jobId) {
        if (!this.contract) await this.initialize();

        try {
            const tx = await this.contract.releasePayment(jobId);
            const receipt = await tx.wait();
            return { txHash: receipt.hash };
        } catch (error) {
            console.error('Error releasing payment:', error);
            throw error;
        }
    }

    async getJob(jobId) {
        if (!this.contract) await this.initialize();

        try {
            const job = await this.contract.jobs(jobId);
            return {
                hirer: job.hirer,
                worker: job.worker,
                amount: ethers.formatUnits(job.amount, 18),
                description: job.description,
                status: job.status,
                resultUri: job.resultUri
            };
        } catch (error) {
            console.error('Error getting job:', error);
            throw error;
        }
    }
}
