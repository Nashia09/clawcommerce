// Wallet connection and management
class WalletManager {
    constructor() {
        this.provider = null;
        this.signer = null;
        this.address = null;
        this.chainId = null;
    }

    async connect() {
        // Robust detection logic
        const provider = await this.detectProvider();

        if (!provider) {
            throw new Error('MetaMask is not installed. Please install MetaMask extension and refresh the page.');
        }

        try {
            // Request account access
            const accounts = await provider.request({
                method: 'eth_requestAccounts'
            });

            this.provider = new ethers.providers.Web3Provider(provider);
            this.signer = this.provider.getSigner();
            this.address = accounts[0];

            // For ethers v5, getNetwork returns a promise
            const network = await this.provider.getNetwork();
            this.chainId = Number(network.chainId);

            // Setup event listeners
            this.setupEventListeners();

            return {
                address: this.address,
                chainId: this.chainId
            };
        } catch (error) {
            console.error('Error connecting wallet:', error);
            throw error;
        }
    }

    detectProvider() {
        return new Promise((resolve) => {
            // 0. Check for EIP-6963 (Multi-Injected Providers)
            // This is the modern way to handle multiple wallets
            // We listen for the announcement event
            const handleAnnouncement = (event) => {
                if (event.detail && event.detail.info && event.detail.info.name === 'MetaMask') {
                    console.log('WalletManager: Detected MetaMask via EIP-6963');
                    resolve(event.detail.provider);
                }
            };
            window.addEventListener('eip6963:announceProvider', handleAnnouncement);
            window.dispatchEvent(new Event('eip6963:requestProvider'));

            // 1. Check window.ethereum directly
            if (window.ethereum) {
                // Handle multiple providers (e.g. MetaMask + Coinbase + Phantom)
                if (window.ethereum.providers) {
                    console.log('WalletManager: Multiple providers detected');
                    const metamask = window.ethereum.providers.find(p => p.isMetaMask);
                    if (metamask) return resolve(metamask);
                }

                if (window.ethereum.isMetaMask) {
                    console.log('WalletManager: standard MetaMask detected');
                    return resolve(window.ethereum);
                }

                // Fallback to whatever is there
                console.log('WalletManager: Generic provider detected');
                return resolve(window.ethereum);
            }

            // 2. Listen for injection event (Legacy)
            const handleInitialized = () => {
                window.removeEventListener('ethereum#initialized', handleInitialized);
                resolve(window.ethereum);
            };
            window.addEventListener('ethereum#initialized', handleInitialized, { once: true });

            // 3. Timeout
            setTimeout(() => {
                window.removeEventListener('eip6963:announceProvider', handleAnnouncement);
                window.removeEventListener('ethereum#initialized', handleInitialized);

                // Final check
                if (window.ethereum) resolve(window.ethereum);
                else resolve(null);
            }, 1000);
        });
    }

    setupEventListeners() {
        if (!window.ethereum) return;

        window.ethereum.on('accountsChanged', (accounts) => {
            if (accounts.length === 0) {
                this.disconnect();
            } else {
                this.address = accounts[0];
                window.dispatchEvent(new CustomEvent('walletAccountChanged', {
                    detail: { address: this.address }
                }));
            }
        });

        window.ethereum.on('chainChanged', (chainId) => {
            // MetaMask returns hex string for chainId
            this.chainId = parseInt(chainId, 16);
            window.dispatchEvent(new CustomEvent('walletChainChanged', {
                detail: { chainId: this.chainId }
            }));
            window.location.reload();
        });
    }

    disconnect() {
        this.provider = null;
        this.signer = null;
        this.address = null;
        this.chainId = null;
        window.dispatchEvent(new CustomEvent('walletDisconnected'));
    }

    async switchNetwork(chainId) {
        try {
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: `0x${chainId.toString(16)}` }],
            });
        } catch (error) {
            // Chain not added to MetaMask
            if (error.code === 4902) {
                throw new Error('Please add this network to MetaMask first');
            }
            throw error;
        }
    }

    getNetworkName(chainId) {
        const networks = {
            31337: 'Localhost',
            84532: 'Base Sepolia',
            1: 'Ethereum Mainnet',
        };
        return networks[chainId] || `Unknown (${chainId})`;
    }

    isConnected() {
        return this.address !== null;
    }
}

// Export singleton instance
const walletManager = new WalletManager();
