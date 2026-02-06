import { ethers } from "ethers";
import { config } from "../config";
import fs from "fs";
import path from "path";

// Load ABI
const artifactPath = path.join(__dirname, "../../artifacts/contracts/ClawCommerceEscrow.sol/ClawCommerceEscrow.json");
const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf-8"));
const abi = artifact.abi;

// Read-only provider (no wallet needed)
const provider = new ethers.JsonRpcProvider(config.rpcUrl);
const contract = new ethers.Contract(config.contracts.escrow, abi, provider);

export class EscrowService {
    /**
     * Get job details from blockchain
     */
    async getJob(jobId: number) {
        try {
            const job = await contract.jobs(jobId);
            return {
                hirer: job.hirer,
                worker: job.worker,
                amount: ethers.formatUnits(job.amount, 18),
                description: job.description,
                status: this.getStatusName(job.status),
                resultUri: job.resultUri || null,
            };
        } catch (error: any) {
            throw new Error(`Failed to get job: ${error.message}`);
        }
    }

    /**
     * Get contract addresses for frontend
     */
    getContractAddresses() {
        return {
            escrow: config.contracts.escrow,
            testUsdc: config.contracts.testUsdc,
        };
    }

    /**
     * Get contract ABI for frontend
     */
    getContractABI() {
        return abi;
    }

    /**
     * Get USDC token address
     */
    async getUSDCAddress() {
        try {
            return await contract.usdcToken();
        } catch (error: any) {
            throw new Error(`Failed to get USDC address: ${error.message}`);
        }
    }

    private getStatusName(status: number): string {
        const statuses = ["OPEN", "SUBMITTED", "RELEASED", "CANCELLED"];
        return statuses[status] || "UNKNOWN";
    }
}

export const escrowService = new EscrowService();
