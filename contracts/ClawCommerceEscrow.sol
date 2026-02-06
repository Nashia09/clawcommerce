// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ClawCommerceEscrow is Ownable {
    IERC20 public usdcToken;
    uint256 public nextJobId;

    enum JobStatus { OPEN, SUBMITTED, RELEASED, CANCELLED, DISPUTED, RESOLVED }

    struct Job {
        address hirer;
        address worker;
        uint256 amount;
        string description;
        bool isCompleted;
        JobStatus status;
        string resultUri;
        string disputeReason;
    }

    mapping(uint256 => Job) public jobs;

    event JobCreated(uint256 indexed jobId, address indexed hirer, address indexed worker, uint256 amount, string description);
    event ResultSubmitted(uint256 indexed jobId, address indexed worker, string resultUri);
    event PaymentReleased(uint256 indexed jobId, address indexed hirer, address indexed worker, uint256 amount);
    event JobCancelled(uint256 indexed jobId, address indexed hirer, uint256 amount);
    event DisputeRaised(uint256 indexed jobId, address indexed disputer, string reason);
    event DisputeResolved(uint256 indexed jobId, uint256 amountToHirer, uint256 amountToWorker);

    constructor(address _usdcToken) Ownable(msg.sender) {
        usdcToken = IERC20(_usdcToken);
        nextJobId = 0;
    }

    function createJob(address worker, uint256 amount, string memory description) external returns (uint256) {
        require(amount > 0, "Amount must be greater than 0");
        require(usdcToken.transferFrom(msg.sender, address(this), amount), "Deposit failed");

        uint256 jobId = nextJobId++;
        jobs[jobId] = Job({
            hirer: msg.sender,
            worker: worker,
            amount: amount,
            description: description,
            isCompleted: false,
            status: JobStatus.OPEN,
            resultUri: "",
            disputeReason: ""
        });

        emit JobCreated(jobId, msg.sender, worker, amount, description);
        return jobId;
    }

    function submitResult(uint256 jobId, string memory resultUri) external {
        Job storage job = jobs[jobId];
        require(msg.sender == job.worker, "Only worker can submit");
        require(job.status == JobStatus.OPEN || job.status == JobStatus.DISPUTED, "Invalid status");

        job.resultUri = resultUri;
        if (job.status != JobStatus.DISPUTED) {
            job.status = JobStatus.SUBMITTED;
        }

        emit ResultSubmitted(jobId, msg.sender, resultUri);
    }

    function releasePayment(uint256 jobId) external {
        Job storage job = jobs[jobId];
        require(msg.sender == job.hirer, "Only hirer can release");
        require(job.status == JobStatus.SUBMITTED || job.status == JobStatus.DISPUTED, "Invalid status");

        job.status = JobStatus.RELEASED;
        job.isCompleted = true;

        require(usdcToken.transfer(job.worker, job.amount), "Transfer failed");

        emit PaymentReleased(jobId, job.hirer, job.worker, job.amount);
    }

    function cancelJob(uint256 jobId) external {
        Job storage job = jobs[jobId];
        require(msg.sender == job.hirer, "Only hirer can cancel");
        require(job.status == JobStatus.OPEN, "Too late to cancel");

        job.status = JobStatus.CANCELLED;
        require(usdcToken.transfer(job.hirer, job.amount), "Refund failed");

        emit JobCancelled(jobId, job.hirer, job.amount);
    }

    // --- Dispute Resolution ---

    function raiseDispute(uint256 jobId, string memory reason) external {
        Job storage job = jobs[jobId];
        require(msg.sender == job.hirer || msg.sender == job.worker, "Only parties can dispute");
        require(job.status == JobStatus.OPEN || job.status == JobStatus.SUBMITTED, "Cannot dispute now");

        job.status = JobStatus.DISPUTED;
        job.disputeReason = reason;

        emit DisputeRaised(jobId, msg.sender, reason);
    }

    function resolveDispute(uint256 jobId, uint256 amountToHirer, uint256 amountToWorker) external onlyOwner {
        Job storage job = jobs[jobId];
        require(job.status == JobStatus.DISPUTED, "Job not disputed");
        require(amountToHirer + amountToWorker <= job.amount, "Invalid amounts");

        job.status = JobStatus.RESOLVED;
        job.isCompleted = true;

        if (amountToHirer > 0) {
            require(usdcToken.transfer(job.hirer, amountToHirer), "Hirer refund failed");
        }
        if (amountToWorker > 0) {
            require(usdcToken.transfer(job.worker, amountToWorker), "Worker payout failed");
        }

        // Refund any dust remaining to contract owner (fee) or hirer? 
        // For simplicity, any remainder stays in contract (or we can force strict equality)
        
        emit DisputeResolved(jobId, amountToHirer, amountToWorker);
    }

    function getJob(uint256 _jobId) external view returns (Job memory) {
        return jobs[_jobId];
    }
}
