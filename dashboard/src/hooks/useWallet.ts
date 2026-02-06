import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';

// EIP-6963 provider detection
const useEIP6963 = () => {
    const [providers, setProviders] = useState<any[]>([]);

    useEffect(() => {
        const onAnnounceProvider = (event: any) => {
            setProviders(prev => [...prev, event.detail]);
        };

        window.addEventListener('eip6963:announceProvider', onAnnounceProvider);
        window.dispatchEvent(new Event('eip6963:requestProvider'));

        return () => window.removeEventListener('eip6963:announceProvider', onAnnounceProvider);
    }, []);

    return providers;
};

export function useWallet() {
    const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
    const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
    const [address, setAddress] = useState<string | null>(null);
    const [chainId, setChainId] = useState<number | null>(null);
    const [isConnecting, setIsConnecting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const eip6963Providers = useEIP6963();

    const connect = useCallback(async () => {
        setIsConnecting(true);
        setError(null);

        try {
            let ethProvider = window.ethereum;

            // Prefer EIP-6963 MetaMask if available
            const metamaskDetail = eip6963Providers.find(p => p.info.name === 'MetaMask');
            if (metamaskDetail) {
                ethProvider = metamaskDetail.provider;
            }
            // Handle multiple injected providers (legacy)
            else if (window.ethereum?.providers) {
                ethProvider = window.ethereum.providers.find((p: any) => p.isMetaMask) || window.ethereum;
            }

            if (!ethProvider) {
                throw new Error('MetaMask not detected');
            }

            // Request accounts
            await ethProvider.request({ method: 'eth_requestAccounts' });

            const browserProvider = new ethers.BrowserProvider(ethProvider);
            const newSigner = await browserProvider.getSigner();
            const newAddress = await newSigner.getAddress();
            const network = await browserProvider.getNetwork();

            setProvider(browserProvider);
            setSigner(newSigner);
            setAddress(newAddress);
            setChainId(Number(network.chainId));

            // Setup listeners
            if (ethProvider.on) {
                ethProvider.on('accountsChanged', (accounts: string[]) => {
                    if (accounts.length === 0) disconnect();
                    else setAddress(accounts[0]);
                });
                ethProvider.on('chainChanged', () => window.location.reload());
            }

        } catch (err: any) {
            console.error(err);
            setError(err.message || 'Failed to connect wallet');
        } finally {
            setIsConnecting(false);
        }
    }, [eip6963Providers]);

    const disconnect = useCallback(() => {
        setProvider(null);
        setSigner(null);
        setAddress(null);
        setChainId(null);
    }, []);

    return {
        provider,
        signer,
        address,
        chainId,
        isConnecting,
        error,
        connect,
        disconnect,
        isConnected: !!address
    };
}
