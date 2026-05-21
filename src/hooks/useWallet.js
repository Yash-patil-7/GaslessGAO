import { useState, useEffect, useCallback, useRef } from "react";
import { ethers } from "ethers";
import GaslessDAOConfig from "../contracts/GaslessDAO.json";

// Supported chains: Base Sepolia (production) and Hardhat local (development)
const BASE_SEPOLIA_CHAIN_ID = 84532;
const HARDHAT_CHAIN_ID = 31337;
const SUPPORTED_CHAIN_IDS = [BASE_SEPOLIA_CHAIN_ID, HARDHAT_CHAIN_ID];

const BASE_SEPOLIA_CHAIN_ID_HEX = "0x14a34";
const HARDHAT_CHAIN_ID_HEX = "0x7a69";

const MOCK_USD_ADDRESS = "0x27DC1C167AeF232bb1e21073304B526726a8727e";

const ERC20_MINIMAL_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)"
];

function isSupportedChain(chainId) {
  return SUPPORTED_CHAIN_IDS.includes(chainId);
}

export function useWallet() {
  const [address, setAddress] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [mockUSDBalance, setMockUSDBalance] = useState("0.0");
  const [isAdmin, setIsAdmin] = useState(false);
  const [isMember, setIsMember] = useState(false);
  const [error, setError] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [chainId, setChainId] = useState(null);

  // Use state (not ref) for provider/signer so child components re-render when they change
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);

  const fetchOnChainData = useCallback(async (userAddress, prov, currentChainId) => {
    try {
      if (!userAddress || !prov) return;

      // Only fetch Mock USD balance on Base Sepolia (Mock USD doesn't exist on local Hardhat)
      if (currentChainId === BASE_SEPOLIA_CHAIN_ID) {
        try {
          const mockUSDContract = new ethers.Contract(MOCK_USD_ADDRESS, ERC20_MINIMAL_ABI, prov);
          const [balance, decimals] = await Promise.all([
            mockUSDContract.balanceOf(userAddress),
            mockUSDContract.decimals()
          ]);
          setMockUSDBalance(ethers.formatUnits(balance, decimals));
        } catch (err) {
          console.warn("Mock USD contract not available on this network:", err.message);
          setMockUSDBalance("N/A (Local)");
        }
      } else {
        // On Hardhat local node, show ETH balance instead
        const ethBal = await prov.getBalance(userAddress);
        setMockUSDBalance(parseFloat(ethers.formatEther(ethBal)).toFixed(2) + " ETH");
      }

      // Fetch DAO Membership and Admin states
      if (GaslessDAOConfig.address && GaslessDAOConfig.address !== ethers.ZeroAddress) {
        const code = await prov.getCode(GaslessDAOConfig.address);
        if (code === "0x" || code === "0x00") {
          console.warn(`GaslessDAO contract bytecode not found at address ${GaslessDAOConfig.address} on chain ${currentChainId}.`);
          setError(`GaslessDAO contract is not deployed at ${GaslessDAOConfig.address} on the active network.`);
          setIsMember(false);
          setIsAdmin(false);
          return;
        }

        const daoContract = new ethers.Contract(GaslessDAOConfig.address, GaslessDAOConfig.abi, prov);
        const [memberStatus, adminStatus] = await Promise.all([
          daoContract.isMember(userAddress),
          daoContract.isAdmin(userAddress)
        ]);
        setIsMember(memberStatus);
        setIsAdmin(adminStatus);
      }
    } catch (err) {
      console.error("Error fetching user data from chain:", err);
    }
  }, []);

  const switchNetwork = useCallback(async () => {
    if (!window.ethereum) return false;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: BASE_SEPOLIA_CHAIN_ID_HEX }]
      });
      return true;
    } catch (switchError) {
      // 4902: Chain not added yet
      if (switchError.code === 4902) {
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: BASE_SEPOLIA_CHAIN_ID_HEX,
                chainName: "Base Sepolia Testnet",
                nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
                rpcUrls: ["https://sepolia.base.org"],
                blockExplorerUrls: ["https://sepolia.basescan.org"]
              }
            ]
          });
          return true;
        } catch (addError) {
          console.error("Failed to add Base Sepolia network:", addError);
          setError("Please add Base Sepolia testnet to your wallet.");
          return false;
        }
      }
      console.error("Failed to switch network:", switchError);
      setError("Please switch to Base Sepolia testnet in your wallet.");
      return false;
    }
  }, []);

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setError("MetaMask or compatible Web3 wallet not detected.");
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      // 1. Check current network — allow both Base Sepolia and local Hardhat
      const currentChainIdHex = await window.ethereum.request({ method: "eth_chainId" });
      const currentChainId = parseInt(currentChainIdHex, 16);

      if (!isSupportedChain(currentChainId)) {
        // Try switching to Base Sepolia
        const switched = await switchNetwork();
        if (!switched) {
          setIsConnecting(false);
          return;
        }
      }

      // Re-read the chain after potential switch
      const finalChainIdHex = await window.ethereum.request({ method: "eth_chainId" });
      const finalChainId = parseInt(finalChainIdHex, 16);
      setChainId(finalChainId);

      // 2. Request account connection
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      if (accounts.length === 0) {
        throw new Error("No accounts connected.");
      }

      const userAddress = accounts[0];
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      const userSigner = await browserProvider.getSigner();

      setProvider(browserProvider);
      setSigner(userSigner);
      setAddress(userAddress);
      setIsConnected(true);

      // 3. Load user balances and DAO roles
      await fetchOnChainData(userAddress, browserProvider, finalChainId);
    } catch (err) {
      console.error("Wallet connection failed:", err);
      setError(err.message || "Failed to connect wallet.");
    } finally {
      setIsConnecting(false);
    }
  }, [switchNetwork, fetchOnChainData]);

  const disconnect = useCallback(() => {
    setAddress(null);
    setIsConnected(false);
    setMockUSDBalance("0.0");
    setIsAdmin(false);
    setIsMember(false);
    setProvider(null);
    setSigner(null);
    setChainId(null);
  }, []);

  // Listen for wallet accounts/network changes
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = async (accounts) => {
      if (accounts.length === 0) {
        disconnect();
      } else {
        const userAddress = accounts[0];
        setAddress(userAddress);
        
        const browserProvider = new ethers.BrowserProvider(window.ethereum);
        const userSigner = await browserProvider.getSigner();
        setProvider(browserProvider);
        setSigner(userSigner);
        
        const currentChainIdHex = await window.ethereum.request({ method: "eth_chainId" });
        const currentChainId = parseInt(currentChainIdHex, 16);
        await fetchOnChainData(userAddress, browserProvider, currentChainId);
      }
    };

    const handleChainChanged = async (chainIdHex) => {
      const newChainId = parseInt(chainIdHex, 16);
      setChainId(newChainId);

      if (!isSupportedChain(newChainId)) {
        setError("Unsupported network. Please switch to Base Sepolia or Hardhat Local.");
      } else {
        setError(null);
        const accounts = await window.ethereum.request({ method: "eth_accounts" });
        if (accounts.length > 0) {
          const userAddress = accounts[0];
          const browserProvider = new ethers.BrowserProvider(window.ethereum);
          const userSigner = await browserProvider.getSigner();
          setProvider(browserProvider);
          setSigner(userSigner);
          setAddress(userAddress);
          setIsConnected(true);
          await fetchOnChainData(userAddress, browserProvider, newChainId);
        }
      }
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    // Auto connect if already authorized on a supported chain (once on mount)
    window.ethereum.request({ method: "eth_accounts" })
      .then(async (accounts) => {
        if (accounts.length > 0) {
          const currentChainIdHex = await window.ethereum.request({ method: "eth_chainId" });
          const currentChainId = parseInt(currentChainIdHex, 16);
          if (isSupportedChain(currentChainId)) {
            const userAddress = accounts[0];
            const browserProvider = new ethers.BrowserProvider(window.ethereum);
            const userSigner = await browserProvider.getSigner();
            setProvider(browserProvider);
            setSigner(userSigner);
            setAddress(userAddress);
            setIsConnected(true);
            setChainId(currentChainId);
            await fetchOnChainData(userAddress, browserProvider, currentChainId);
          }
        }
      })
      .catch(console.error);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [disconnect, fetchOnChainData]);

  return {
    address,
    isConnected,
    isConnecting,
    mockUSDBalance,
    isAdmin,
    isMember,
    error,
    chainId,
    isLocalDev: chainId === HARDHAT_CHAIN_ID,
    connect,
    disconnect,
    refetch: () => fetchOnChainData(address, provider, chainId),
    provider,
    signer
  };
}
