const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ClawCommerceEscrow", function () {
    async function deployFixture() {
        const [deployer, hirer, worker, otherAccount] = await ethers.getSigners();

        const TestUSDC = await ethers.getContractFactory("TestUSDC");
        const token = await TestUSDC.deploy();

        // Mint tokens for hirer
        await token.mint(hirer.address, ethers.parseUnits("1000", 18));

        const Escrow = await ethers.getContractFactory("ClawCommerceEscrow");
        const escrow = await Escrow.deploy(await token.getAddress());

        return { escrow, token, deployer, hirer, worker, otherAccount };
    }

    describe("Deployment", function () {
        it("Should set the right token address", async function () {
            const { escrow, token } = await loadFixture(deployFixture);
            expect(await escrow.token()).to.equal(await token.getAddress());
        });
    });

    describe("Job Flow", function () {
        it("Should create a job", async function () {
            const { escrow, token, hirer, worker } = await loadFixture(deployFixture);
            const amount = ethers.parseUnits("100", 18);

            await token.connect(hirer).approve(await escrow.getAddress(), amount);

            await expect(escrow.connect(hirer).createJob(worker.address, amount, "Test Job"))
                .to.emit(escrow, "JobCreated")
                .withArgs(0, hirer.address, worker.address, amount);

            const job = await escrow.jobs(0);
            expect(job.amount).to.equal(amount);
            expect(job.status).to.equal(0); // OPEN
        });

        it("Should submit a result", async function () {
            const { escrow, token, hirer, worker } = await loadFixture(deployFixture);
            const amount = ethers.parseUnits("100", 18);

            await token.connect(hirer).approve(await escrow.getAddress(), amount);
            await escrow.connect(hirer).createJob(worker.address, amount, "Test Job");

            await expect(escrow.connect(worker).submitResult(0, "http://result.com"))
                .to.emit(escrow, "ResultSubmitted")
                .withArgs(0, worker.address, "http://result.com");

            const job = await escrow.jobs(0);
            expect(job.status).to.equal(1); // RESULT_SUBMITTED
        });

        it("Should release payment", async function () {
            const { escrow, token, hirer, worker } = await loadFixture(deployFixture);
            const amount = ethers.parseUnits("100", 18);

            await token.connect(hirer).approve(await escrow.getAddress(), amount);
            await escrow.connect(hirer).createJob(worker.address, amount, "Test Job");
            await escrow.connect(worker).submitResult(0, "http://result.com");

            await expect(escrow.connect(hirer).releasePayment(0))
                .to.emit(escrow, "PaymentReleased")
                .withArgs(0, hirer.address, worker.address, amount);

            expect(await token.balanceOf(worker.address)).to.equal(amount);
            const job = await escrow.jobs(0);
            expect(job.status).to.equal(2); // RELEASED
        });

        it("Should cancel job", async function () {
            const { escrow, token, hirer, worker } = await loadFixture(deployFixture);
            const amount = ethers.parseUnits("100", 18);

            await token.connect(hirer).approve(await escrow.getAddress(), amount);
            await escrow.connect(hirer).createJob(worker.address, amount, "Test Job");

            const initialBalance = await token.balanceOf(hirer.address);

            await expect(escrow.connect(hirer).cancelJob(0))
                .to.emit(escrow, "JobCancelled")
                .withArgs(0, hirer.address);

            expect(await token.balanceOf(hirer.address)).to.equal(initialBalance + amount);
            const job = await escrow.jobs(0);
            expect(job.status).to.equal(3); // CANCELLED
        });
    });
});
