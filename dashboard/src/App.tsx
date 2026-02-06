import { useState, useEffect } from 'react';
import { useWallet } from './hooks/useWallet';
import { ethers } from 'ethers';
import { Wallet, Globe, PlusCircle, ShieldCheck } from 'lucide-react';

// Update with deployed address (Base Sepolia)
const ESCROW_ADDRESS = '0xd7F730d390a33db457afcC5e6b1003e94EFDb3Ad';

const ESCROW_ABI = [
  "function createJob(address worker, uint256 amount, string description) returns (uint256)",
  "function submitResult(uint256 jobId, string resultUri)",
  "function releasePayment(uint256 jobId)",
  "function raiseDispute(uint256 jobId, string reason)",
  "function resolveDispute(uint256 jobId, uint256 amountToHirer, uint256 amountToWorker)",
  "function getJob(uint256 jobId) view returns (address hirer, address worker, uint256 amount, string description, bool isCompleted, uint8 status, string resultUri, string disputeReason)",
  "function jobs(uint256) view returns (address hirer, address worker, uint256 amount, string description, bool isCompleted, uint8 status, string resultUri, string disputeReason)",
  "function usdcToken() view returns (address)",
  "function owner() view returns (address)",
  "event JobCreated(uint256 indexed jobId, address indexed hirer, address indexed worker, uint256 amount, string description)",
  "event DisputeRaised(uint256 indexed jobId, address indexed disputer, string reason)",
  "event DisputeResolved(uint256 indexed jobId, uint256 amountToHirer, uint256 amountToWorker)"
];
// Removed unused STATUS_MAP

function App() {
  const { address, isConnected, connect, signer, error } = useWallet();
  const [stats, setStats] = useState<any>({ jobsCompleted: 0, totalEarned: 0, score: 0 });
  const [jobs, setJobs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('view');

  // Forms
  const [workerAddr, setWorkerAddr] = useState('');
  const [jobAmount, setJobAmount] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [txnStatus, setTxnStatus] = useState<string | null>(null);

  // Arbiter State
  const [isArbiter, setIsArbiter] = useState(false);

  useEffect(() => {
    if (address && signer) {
      loadData(address);
      checkArbiter();
    }
  }, [address, signer]);

  const checkArbiter = async () => {
    if (!signer) return;
    try {
      const contract = new ethers.Contract(ESCROW_ADDRESS, ESCROW_ABI, signer);
      const owner = await contract.owner();
      if (owner.toLowerCase() === address?.toLowerCase()) {
        setIsArbiter(true);
      }
    } catch (e) {
      console.log("Failed to check owner", e);
    }
  };

  const loadData = async (userAddress: string) => {
    if (!window.ethereum) return;

    try {
      // Create provider for reading blockchain data
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(ESCROW_ADDRESS, ESCROW_ABI, provider);

      console.log(`Loading jobs for ${userAddress}...`);

      // Since Alchemy free tier limits event queries to 10 blocks,
      // we'll query job IDs directly. Start from job #0 and check until we hit a non-existent job
      const userJobs = [];
      let jobId = 0;
      let consecutiveFailures = 0;
      const maxFailures = 3; // Stop after 3 consecutive failures

      while (consecutiveFailures < maxFailures && jobId < 100) { // Max 100 jobs to prevent infinite loop
        try {
          const job = await contract.jobs(jobId);

          // Check if job exists (hirer is not zero address)
          if (job.hirer !== '0x0000000000000000000000000000000000000000') {
            consecutiveFailures = 0; // Reset counter

            // Check if user is hirer or worker
            if (job.hirer.toLowerCase() === userAddress.toLowerCase() ||
              job.worker.toLowerCase() === userAddress.toLowerCase()) {

              userJobs.push({
                jobId: jobId,
                hirer: job.hirer,
                worker: job.worker,
                amount: ethers.formatUnits(job.amount, 18),
                description: job.description,
                status: ['OPEN', 'SUBMITTED', 'RELEASED', 'DISPUTED', 'RESOLVED'][job.status],
                resultUri: job.resultUri || '',
                role: job.hirer.toLowerCase() === userAddress.toLowerCase() ? 'Hirer' : 'Worker'
              });

              console.log(`Found job #${jobId} (role: ${job.hirer.toLowerCase() === userAddress.toLowerCase() ? 'Hirer' : 'Worker'})`);
            }
          } else {
            consecutiveFailures++;
          }
        } catch (err) {
          // Job doesn't exist or error querying
          consecutiveFailures++;
        }
        jobId++;
      }

      console.log(`Loaded ${userJobs.length} jobs for user`);
      setJobs(userJobs);
    } catch (err: any) {
      console.error('Error loading jobs:', err);
      setTxnStatus(`Error loading jobs: ${err.message}`);
    }
  };

  const resolveDispute = async (jobId: string, amount: string) => {
    if (!signer) return;
    const split = prompt(`Resolving Job #${jobId}\nTotal Amount: ${amount} USDC\n\nEnter amount to refund to HIRER (remainder goes to worker):`);
    if (split === null) return;

    const hirerSplit = parseFloat(split);
    const total = parseFloat(amount);

    if (isNaN(hirerSplit) || hirerSplit < 0 || hirerSplit > total) {
      alert("Invalid amount");
      return;
    }

    const workerSplit = total - hirerSplit;

    setTxnStatus('Resolving dispute...');
    try {
      const contract = new ethers.Contract(ESCROW_ADDRESS, ESCROW_ABI, signer);
      const hirerWei = ethers.parseUnits(hirerSplit.toString(), 18);
      const workerWei = ethers.parseUnits(workerSplit.toString(), 18);

      const tx = await contract.resolveDispute(jobId, hirerWei, workerWei);
      await tx.wait();

      setTxnStatus(`Resolved: ${hirerSplit} to Hirer, ${workerSplit} to Worker`);
      loadData(address!);
      setTimeout(() => setTxnStatus(null), 5000);
    } catch (err: any) {
      console.error(err);
      setTxnStatus(`Error: ${err.message}`);
    }
  };


  const raiseDispute = async (jobId: string) => {
    if (!signer) return;
    const reason = prompt("Describe the issue with this job:");
    if (!reason) return;

    setTxnStatus('Raising dispute...');
    try {
      const contract = new ethers.Contract(ESCROW_ADDRESS, ESCROW_ABI, signer);
      const tx = await contract.raiseDispute(jobId, reason);
      await tx.wait();
      setTxnStatus('Dispute Raised');
      loadData(address!);
      setTimeout(() => setTxnStatus(null), 3000);
    } catch (err: any) {
      console.error(err);
      setTxnStatus(`Error: ${err.message}`);
    }
  };

  const getTestTokens = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!signer) return;
    setTxnStatus('Minting 100 TestUSDC...');
    try {
      const contract = new ethers.Contract(ESCROW_ADDRESS, ESCROW_ABI, signer);
      const usdcAddress = await contract.usdcToken();
      const usdc = new ethers.Contract(usdcAddress, ['function mint(address to, uint256 amount)', 'function balanceOf(address) view returns (uint256)'], signer);

      const tx = await usdc.mint(address, ethers.parseUnits("100", 18));
      await tx.wait();

      setTxnStatus('Minted! You can now create a job.');
      setTimeout(() => setTxnStatus(null), 3000);
    } catch (err: any) {
      console.error(err);
      setTxnStatus(`Error: ${err.message}`);
    }
  };

  const createJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signer) return;
    setTxnStatus('Approving transaction...');

    try {
      const contract = new ethers.Contract(ESCROW_ADDRESS, ESCROW_ABI, signer);
      const amountWei = ethers.parseUnits(jobAmount, 18);

      // 1. Approve USDC (Mock)
      const usdcAddress = await contract.usdcToken();
      // Minimal ABI for approve
      const usdc = new ethers.Contract(usdcAddress, ['function approve(address spender, uint256 amount) returns (bool)'], signer);

      setTxnStatus('Approving tokens...');
      const approveTx = await usdc.approve(ESCROW_ADDRESS, amountWei);
      await approveTx.wait();

      // 2. Create Job
      setTxnStatus('Creating job...');
      const tx = await contract.createJob(workerAddr, amountWei, jobDesc);
      const receipt = await tx.wait();

      setTxnStatus(`Job Created! Tx: ${receipt.hash.slice(0, 10)}...`);
      loadData(address!);
      setTimeout(() => setTxnStatus(null), 5000);

      // Reset form
      setWorkerAddr('');
      setJobAmount('');
      setJobDesc('');
    } catch (err: any) {
      console.error(err);
      setTxnStatus(`Error: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans p-8">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">

        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">ClawCommerce</h1>
            <p className="text-gray-500 text-sm">Escrow Protocol Dashboard</p>
          </div>

          <div className="flex items-center gap-3">
            {isConnected ? (
              <div className="flex items-center gap-2 bg-green-50 text-green-700 px-3 py-1.5 rounded-full text-sm font-medium border border-green-100">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                {address?.slice(0, 6)}...{address?.slice(-4)}
              </div>
            ) : (
              <button
                onClick={connect}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                <Wallet className="w-4 h-4" />
                Connect Wallet
              </button>
            )}
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="bg-red-50 text-red-700 p-4 text-sm border-b border-red-100">
            <strong>Connection Error:</strong> {error}
          </div>
        )}

        {/* content */}
        {isConnected ? (
          <div className="p-6">

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-center">
                <div className="text-2xl font-bold text-blue-700">{stats.jobsCompleted}</div>
                <div className="text-xs text-blue-600 uppercase tracking-wide font-medium mt-1">Jobs Done</div>
              </div>
              <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100 text-center">
                <div className="text-2xl font-bold text-indigo-700">{stats.totalEarned}</div>
                <div className="text-xs text-indigo-600 uppercase tracking-wide font-medium mt-1">Earned</div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-100 text-center">
                <div className="text-2xl font-bold text-purple-700">{stats.score}</div>
                <div className="text-xs text-purple-600 uppercase tracking-wide font-medium mt-1">Reputation</div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-200 mb-6">
              {[
                { id: 'view', label: 'My Jobs', icon: Globe },
                { id: 'create', label: 'Create Job', icon: PlusCircle },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-3 font-medium text-sm transition-colors border-b-2 -mb-px ${activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
              {isArbiter && (
                <button
                  onClick={() => setActiveTab('arbiter')}
                  className={`flex items-center gap-2 px-6 py-3 font-medium text-sm transition-colors border-b-2 -mb-px ${activeTab === 'arbiter'
                    ? 'border-purple-500 text-purple-600'
                    : 'border-transparent text-purple-700 hover:text-purple-900'
                    }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  Arbiter Panel
                </button>
              )}
            </div>

            {/* Info Banner about RPC Limitations */}
            {isConnected && (
              <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-blue-700">
                      <strong>Note for Judges:</strong> This dashboard queries jobs directly by ID (not events) to bypass Alchemy free tier limitations (10-block range for eth_getLogs).
                      All jobs are stored on-chain and fully verifiable on <a href={`https://sepolia.basescan.org/address/${ESCROW_ADDRESS}#events`} target="_blank" rel="noopener noreferrer" className="underline font-semibold">BaseScan</a>.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Main Dashboard */}
            {/* View Tab */}
            {activeTab === 'view' && (
              <div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-gray-500 border-b border-gray-100">
                      <th className="pb-3 text-left font-medium">Job ID</th>
                      <th className="pb-3 text-left font-medium">Role</th>
                      <th className="pb-3 text-left font-medium">Amount</th>
                      <th className="pb-3 text-left font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jobs.length === 0 ? (
                      <tr><td colSpan={5} className="py-8 text-center text-gray-400">No jobs found</td></tr>
                    ) : (
                      jobs.map((job, i) => (
                        <tr key={i} className="border-b border-gray-50 last:border-0 hover:bg-gray-50">
                          <td className="py-3 font-mono text-gray-600">#{job.jobId}</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded text-xs font-medium ${job.hirer?.toLowerCase() === address?.toLowerCase()
                              ? 'bg-purple-100 text-purple-700'
                              : 'bg-orange-100 text-orange-700'
                              }`}>
                              {job.hirer?.toLowerCase() === address?.toLowerCase() ? 'Hirer' : 'Worker'}
                            </span>
                          </td>
                          <td className="py-3 font-medium">{job.amount} USDC</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${job.status === 'DISPUTED' ? 'bg-red-100 text-red-700' :
                              job.status === 'RELEASED' ? 'bg-green-100 text-green-700' :
                                'bg-gray-100 text-gray-600'
                              }`}>
                              {job.status}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            {(job.status === 'OPEN' || job.status === 'SUBMITTED') && (
                              <button
                                onClick={() => raiseDispute(job.jobId)}
                                className="text-red-500 hover:text-red-700 text-xs font-medium underline"
                              >
                                Report Issue
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Create Tab */}
            {activeTab === 'create' && (
              <div className="max-w-lg mx-auto">
                {txnStatus && (
                  <div className="mb-6 bg-blue-50 text-blue-700 p-4 rounded-lg flex items-center gap-3">
                    <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin flex-shrink-0"></div>
                    {txnStatus}
                  </div>
                )}

                <form onSubmit={createJob} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Worker Address</label>
                    <input
                      type="text"
                      required
                      placeholder="0x..."
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      value={workerAddr}
                      onChange={e => setWorkerAddr(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Amount (USDC)</label>
                    <input
                      type="number"
                      required
                      step="0.01"
                      placeholder="100.00"
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      value={jobAmount}
                      onChange={e => setJobAmount(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <textarea
                      required
                      placeholder="Describe the task..."
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none h-24"
                      value={jobDesc}
                      onChange={e => setJobDesc(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={getTestTokens}
                      className="flex-1 bg-green-100 hover:bg-green-200 text-green-800 font-medium py-2.5 rounded-lg transition-colors flex justify-center items-center gap-2"
                    >
                      <PlusCircle className="w-4 h-4" />
                      Mint Test USDC
                    </button>

                    <button
                      type="submit"
                      disabled={!!txnStatus}
                      className="flex-[2] bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition-colors flex justify-center items-center gap-2 disabled:bg-blue-400"
                    >
                      <PlusCircle className="w-4 h-4" />
                      Create Job
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Arbiter Tab */}
            {activeTab === 'arbiter' && (
              <div>
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-purple-600" />
                  Pending Disputes
                </h3>

                <div className="space-y-4">
                  {jobs.filter(j => j.status === 'DISPUTED').length === 0 ? (
                    <p className="text-gray-400 italic">No disputed jobs pending resolution.</p>
                  ) : (
                    jobs.filter(j => j.status === 'DISPUTED').map((job) => (
                      <div key={job.jobId} className="border border-red-100 bg-red-50 p-4 rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <span className="font-mono font-bold text-gray-700">Job #{job.jobId}</span>
                            <div className="text-sm text-gray-600 mt-1">{job.description}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-lg">{job.amount} USDC</div>
                            <div className="text-xs text-red-600 font-medium bg-red-100 px-2 py-1 rounded">DISPUTED</div>
                          </div>
                        </div>

                        {job.disputeReason && (
                          <div className="bg-white p-3 rounded border border-red-100 text-sm text-gray-700 mb-4">
                            <strong>Issue Reported:</strong> "{job.disputeReason}"
                          </div>
                        )}

                        <button
                          onClick={() => resolveDispute(job.jobId, job.amount)}
                          className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2 rounded font-medium shadow-sm transition-colors"
                        >
                          Resolve / Split Funds
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

          </div>
        ) : (
          <div className="p-12 text-center text-gray-500">
            <ShieldCheck className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <p className="text-lg mb-2">Connect your wallet to access the dashboard</p>
            <p className="text-sm text-gray-400">Supports MetaMask and EIP-6963 compatible wallets</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
