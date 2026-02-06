import { Router, Request, Response } from "express";
import { escrowService } from "../services/escrowService";
import { reputationService } from "../services/reputationService";

const router = Router();

// Get contract addresses
router.get("/contracts", (req: Request, res: Response) => {
    res.json(escrowService.getContractAddresses());
});

// Get contract ABI
router.get("/contracts/abi", (req: Request, res: Response) => {
    res.json(escrowService.getContractABI());
});

// Get USDC token address
router.get("/contracts/usdc", async (req: Request, res: Response) => {
    try {
        const address = await escrowService.getUSDCAddress();
        res.json({ address });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// Get job details from blockchain
router.get("/job/:jobId", async (req: Request, res: Response) => {
    try {
        const jobId = parseInt(req.params.jobId as string);
        const job = await escrowService.getJob(jobId);
        res.json(job);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// Get reputation
router.get("/reputation/:address", (req: Request, res: Response) => {
    const stats = reputationService.getReputation(req.params.address as string);
    res.json(stats);
});

// Get jobs by address (from database)
router.get("/jobs/:address", async (req: Request, res: Response) => {
    try {
        const { jobRepository } = await import("../db/jobRepository");
        const jobs = jobRepository.getJobsByAddress(req.params.address as string);
        res.json(jobs);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// Get job details (from database)
router.get("/jobs/details/:jobId", async (req: Request, res: Response) => {
    try {
        const { jobRepository } = await import("../db/jobRepository");
        const job = jobRepository.getJobById(parseInt(req.params.jobId as string));
        if (!job) {
            return res.status(404).json({ error: "Job not found" });
        }
        res.json(job);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

export default router;
