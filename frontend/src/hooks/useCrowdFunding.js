import { useState, useEffect, useCallback, useMemo } from 'react';
import { ethers } from 'ethers';
import {
  CROWDFUNDING_ABI,
  CONTRACT_ADDRESS,
  TARGET_CHAIN_ID,
  TARGET_CHAIN_NAME,
  READ_RPC_URL,
  EXPLORER_URL,
  deriveCampaignStatus,
  parseContractError,
} from '../lib/contract';

export function useCrowdFunding() {
  const [walletAddress, setWalletAddress] = useState('');
  const [walletChainId, setWalletChainId] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const [rawCampaigns, setRawCampaigns] = useState([]);
  const [events, setEvents] = useState([]);
  const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(false);
  const [readError, setReadError] = useState('');

  const [pendingAction, setPendingAction] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [nowSeconds, setNowSeconds] = useState(() => Math.floor(Date.now() / 1000));

  // Tick every 30s so countdowns & deadline transitions stay fresh
  useEffect(() => {
    const timer = setInterval(() => {
      setNowSeconds(Math.floor(Date.now() / 1000));
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const pushToast = useCallback((toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, ...toast }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Read wallet state if already connected
  const syncWallet = useCallback(async () => {
    if (typeof window === 'undefined' || !window.ethereum) return;
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send('eth_accounts', []);
      if (accounts && accounts.length > 0) {
        const addr = ethers.getAddress(accounts[0]);
        const [network, bal] = await Promise.all([
          provider.getNetwork(),
          provider.getBalance(addr),
        ]);
        setWalletAddress(addr);
        setWalletChainId(Number(network.chainId));
        setWalletBalance(bal);
      } else {
        setWalletAddress('');
        setWalletBalance(null);
      }
    } catch {
      // Wallet may be locked or unavailable
    }
  }, []);

  useEffect(() => {
    syncWallet();
    if (typeof window === 'undefined' || !window.ethereum) return;

    const handleAccountsChanged = (accounts) => {
      if (!accounts || accounts.length === 0) {
        setWalletAddress('');
        setWalletBalance(null);
      } else {
        syncWallet();
      }
    };
    const handleChainChanged = () => {
      syncWallet();
    };

    window.ethereum.on?.('accountsChanged', handleAccountsChanged);
    window.ethereum.on?.('chainChanged', handleChainChanged);
    return () => {
      window.ethereum.removeListener?.('accountsChanged', handleAccountsChanged);
      window.ethereum.removeListener?.('chainChanged', handleChainChanged);
    };
  }, [syncWallet]);

  const connectWallet = useCallback(async () => {
    if (typeof window === 'undefined' || !window.ethereum) {
      pushToast({
        tone: 'error',
        title: 'No browser wallet found',
        message: 'Install MetaMask or Rabby to connect and interact with campaigns.',
      });
      return;
    }

    setIsConnecting(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send('eth_requestAccounts', []);
      await syncWallet();
      pushToast({
        tone: 'success',
        title: 'Wallet connected',
        message: 'Your Ethereum account is ready.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not connect wallet',
        message: parseContractError(err),
      });
    } finally {
      setIsConnecting(false);
    }
  }, [pushToast, syncWallet]);

  const disconnectWallet = useCallback(() => {
    setWalletAddress('');
    setWalletBalance(null);
    pushToast({
      tone: 'info',
      title: 'Wallet disconnected',
      message: 'You can reconnect anytime from the top bar.',
    });
  }, [pushToast]);

  const switchToTargetNetwork = useCallback(async () => {
    if (typeof window === 'undefined' || !window.ethereum) return;
    const hexChainId = `0x${TARGET_CHAIN_ID.toString(16)}`;
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: hexChainId }],
      });
      await syncWallet();
    } catch (err) {
      if (err?.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: hexChainId,
                chainName: `${TARGET_CHAIN_NAME} Testnet`,
                rpcUrls: [READ_RPC_URL],
                nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
                blockExplorerUrls: [EXPLORER_URL],
              },
            ],
          });
          await syncWallet();
        } catch (addErr) {
          pushToast({
            tone: 'error',
            title: 'Network switch cancelled',
            message: parseContractError(addErr),
          });
        }
      } else {
        pushToast({
          tone: 'error',
          title: 'Could not switch network',
          message: parseContractError(err),
        });
      }
    }
  }, [pushToast, syncWallet]);

  const getReadProvider = useCallback(() => {
    if (
      typeof window !== 'undefined' &&
      window.ethereum &&
      walletAddress &&
      Number(walletChainId) === TARGET_CHAIN_ID
    ) {
      return new ethers.BrowserProvider(window.ethereum);
    }
    return new ethers.JsonRpcProvider(READ_RPC_URL);
  }, [walletAddress, walletChainId]);

  const fetchCampaigns = useCallback(async () => {
    const provider = getReadProvider();
    setIsLoadingCampaigns(true);
    setReadError('');

    try {
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CROWDFUNDING_ABI, provider);
      const ids = await contract.getCampaignIdList();
      const numericIds = ids.map((id) => Number(id));

      const details = await Promise.all(
        numericIds.map(async (id) => {
          const [c, contribution] = await Promise.all([
            contract.getCampaign(id),
            walletAddress ? contract.getContribution(walletAddress, id) : Promise.resolve(0n),
          ]);
          return {
            id,
            title: c.title,
            creator: ethers.getAddress(c.creator),
            withdrawn: Boolean(c.withdrawn),
            cancelled: Boolean(c.cancelled),
            targetAmount: BigInt(c.targetAmount),
            raisedAmount: BigInt(c.raisedAmount),
            deadline: Number(c.deadline),
            userContribution: BigInt(contribution),
          };
        })
      );

      setRawCampaigns(details);

      // Fetch recent contract events safely (last ~4,500 blocks)
      try {
        const latestBlock = await provider.getBlockNumber();
        const fromBlock = Math.max(0, latestBlock - 4500);
        const [fundedLogs, createdLogs, refundLogs, withdrawLogs, cancelLogs] = await Promise.all([
          contract.queryFilter(contract.filters.CampaignFunded(), fromBlock, latestBlock),
          contract.queryFilter(contract.filters.CampaignCreated(), fromBlock, latestBlock),
          contract.queryFilter(contract.filters.Refunded(), fromBlock, latestBlock),
          contract.queryFilter(contract.filters.WithdrawSuccessfull(), fromBlock, latestBlock),
          contract.queryFilter(contract.filters.CampaignCancelled(), fromBlock, latestBlock),
        ]);

        const allLogs = [
          ...fundedLogs.map((l) => ({
            id: `${l.transactionHash}-${l.index}`,
            type: 'CampaignFunded',
            campaignId: Number(l.args[0]),
            actor: l.args[1],
            amount: BigInt(l.args[2]),
            blockNumber: l.blockNumber,
            txHash: l.transactionHash,
          })),
          ...createdLogs.map((l) => ({
            id: `${l.transactionHash}-${l.index}`,
            type: 'CampaignCreated',
            campaignId: Number(l.args[0]),
            actor: l.args[1],
            amount: BigInt(l.args[2]),
            blockNumber: l.blockNumber,
            txHash: l.transactionHash,
          })),
          ...refundLogs.map((l) => ({
            id: `${l.transactionHash}-${l.index}`,
            type: 'Refunded',
            campaignId: Number(l.args[0]),
            actor: l.args[1],
            amount: BigInt(l.args[2]),
            blockNumber: l.blockNumber,
            txHash: l.transactionHash,
          })),
          ...withdrawLogs.map((l) => ({
            id: `${l.transactionHash}-${l.index}`,
            type: 'WithdrawSuccessfull',
            campaignId: Number(l.args[0]),
            actor: l.args[1],
            amount: BigInt(l.args[2]),
            blockNumber: l.blockNumber,
            txHash: l.transactionHash,
          })),
          ...cancelLogs.map((l) => ({
            id: `${l.transactionHash}-${l.index}`,
            type: 'CampaignCancelled',
            campaignId: Number(l.args[0]),
            actor: '',
            amount: 0n,
            blockNumber: l.blockNumber,
            txHash: l.transactionHash,
          })),
        ];

        const uniqueBlocks = [...new Set(allLogs.map((e) => e.blockNumber))].slice(0, 25);
        const blockTimes = {};
        await Promise.all(
          uniqueBlocks.map(async (bn) => {
            const block = await provider.getBlock(bn);
            if (block) blockTimes[bn] = Number(block.timestamp);
          })
        );

        const enriched = allLogs
          .map((e) => ({ ...e, timestamp: blockTimes[e.blockNumber] || nowSeconds }))
          .sort((a, b) => b.blockNumber - a.blockNumber);
        setEvents(enriched);
      } catch {
        // Event querying is optional if RPC restricts getLogs
      }
    } catch (err) {
      setReadError('Could not load campaigns from the deployed contract right now. Please try again.');
      console.error(err);
    } finally {
      setIsLoadingCampaigns(false);
    }
  }, [getReadProvider, nowSeconds, walletAddress]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const getSignerContract = useCallback(async () => {
    if (typeof window === 'undefined' || !window.ethereum) {
      throw new Error('Please connect a browser wallet to sign this transaction.');
    }
    const browserProvider = new ethers.BrowserProvider(window.ethereum);
    const currentNet = await browserProvider.getNetwork();
    if (Number(currentNet.chainId) !== TARGET_CHAIN_ID) {
      await switchToTargetNetwork();
    }
    const updatedProvider = new ethers.BrowserProvider(window.ethereum);
    const signer = await updatedProvider.getSigner();
    return new ethers.Contract(CONTRACT_ADDRESS, CROWDFUNDING_ABI, signer);
  }, [switchToTargetNetwork]);

  // --- Contract Write Actions ---
  const createCampaign = useCallback(
    async ({ title, targetEth, durationDays }) => {
      const cleanTitle = title.trim();
      if (!cleanTitle) throw new Error('Please give your campaign a clear title.');
      const daysNum = Number(durationDays);
      if (!Number.isInteger(daysNum) || daysNum < 1 || daysNum > 365) {
        throw new Error('Duration must be a whole number between 1 and 365 days.');
      }
      let targetWei;
      try {
        targetWei = ethers.parseEther(String(targetEth));
      } catch {
        throw new Error('Please enter a valid ETH goal.');
      }
      if (targetWei <= 0n) throw new Error('Funding goal must be greater than 0 ETH.');

      setPendingAction('Waiting for wallet confirmation...');
      try {
        const contract = await getSignerContract();
        const tx = await contract.createCampaign(cleanTitle, targetWei, BigInt(daysNum));
        setPendingAction('Confirming on-chain...');
        await tx.wait();
        await Promise.all([fetchCampaigns(), syncWallet()]);
        pushToast({
          tone: 'success',
          title: 'Campaign published',
          message: `"${cleanTitle}" is now open for contributions.`,
        });
      } catch (err) {
        const msg = parseContractError(err);
        pushToast({ tone: 'error', title: 'Could not launch campaign', message: msg });
        throw new Error(msg);
      } finally {
        setPendingAction(null);
      }
    },
    [fetchCampaigns, getSignerContract, pushToast, syncWallet]
  );

  const fundCampaign = useCallback(
    async (campaignId, amountEth) => {
      let valueWei;
      try {
        valueWei = ethers.parseEther(String(amountEth));
      } catch {
        throw new Error('Please enter a valid ETH amount.');
      }
      if (valueWei <= 0n) throw new Error('Contribution must be greater than 0 ETH.');

      setPendingAction('Confirming pledge in wallet...');
      try {
        const contract = await getSignerContract();
        const tx = await contract.fund(BigInt(campaignId), { value: valueWei });
        setPendingAction('Recording pledge on-chain...');
        await tx.wait();
        await Promise.all([fetchCampaigns(), syncWallet()]);
        pushToast({
          tone: 'success',
          title: 'Contribution confirmed',
          message: `Successfully pledged ${amountEth} ETH.`,
        });
      } catch (err) {
        const msg = parseContractError(err);
        pushToast({ tone: 'error', title: 'Contribution failed', message: msg });
        throw new Error(msg);
      } finally {
        setPendingAction(null);
      }
    },
    [fetchCampaigns, getSignerContract, pushToast, syncWallet]
  );

  const withdrawCampaign = useCallback(
    async (campaignId) => {
      setPendingAction('Confirm withdrawal in wallet...');
      try {
        const contract = await getSignerContract();
        const tx = await contract.withdraw(BigInt(campaignId));
        setPendingAction('Transferring funds...');
        await tx.wait();
        await Promise.all([fetchCampaigns(), syncWallet()]);
        pushToast({
          tone: 'success',
          title: 'Withdrawal complete',
          message: 'Campaign funds have been sent to your creator address.',
        });
      } catch (err) {
        const msg = parseContractError(err);
        pushToast({ tone: 'error', title: 'Withdrawal failed', message: msg });
        throw new Error(msg);
      } finally {
        setPendingAction(null);
      }
    },
    [fetchCampaigns, getSignerContract, pushToast, syncWallet]
  );

  const refundCampaign = useCallback(
    async (campaignId) => {
      setPendingAction('Confirm refund claim in wallet...');
      try {
        const contract = await getSignerContract();
        const tx = await contract.refund(BigInt(campaignId));
        setPendingAction('Returning your contribution...');
        await tx.wait();
        await Promise.all([fetchCampaigns(), syncWallet()]);
        pushToast({
          tone: 'success',
          title: 'Refund received',
          message: 'Your full contribution has been returned to your wallet.',
        });
      } catch (err) {
        const msg = parseContractError(err);
        pushToast({ tone: 'error', title: 'Refund failed', message: msg });
        throw new Error(msg);
      } finally {
        setPendingAction(null);
      }
    },
    [fetchCampaigns, getSignerContract, pushToast, syncWallet]
  );

  const cancelCampaign = useCallback(
    async (campaignId) => {
      setPendingAction('Confirm cancellation in wallet...');
      try {
        const contract = await getSignerContract();
        const tx = await contract.cancelCampaign(BigInt(campaignId));
        setPendingAction('Closing campaign...');
        await tx.wait();
        await Promise.all([fetchCampaigns(), syncWallet()]);
        pushToast({
          tone: 'info',
          title: 'Campaign cancelled',
          message: 'Your campaign has been marked as cancelled.',
        });
      } catch (err) {
        const msg = parseContractError(err);
        pushToast({ tone: 'error', title: 'Cancellation failed', message: msg });
        throw new Error(msg);
      } finally {
        setPendingAction(null);
      }
    },
    [fetchCampaigns, getSignerContract, pushToast, syncWallet]
  );

  const campaigns = useMemo(
    () =>
      rawCampaigns.map((c) => ({
        ...c,
        status: deriveCampaignStatus(c, nowSeconds),
      })),
    [rawCampaigns, nowSeconds]
  );

  return {
    activeAccount: walletAddress,
    activeBalance: walletBalance,
    walletChainId,
    isConnecting,
    connectWallet,
    disconnectWallet,
    switchToTargetNetwork,
    campaigns,
    events,
    isLoadingCampaigns,
    readError,
    refreshCampaigns: fetchCampaigns,
    pendingAction,
    toasts,
    dismissToast,
    nowSeconds,
    createCampaign,
    fundCampaign,
    withdrawCampaign,
    refundCampaign,
    cancelCampaign,
  };
}
