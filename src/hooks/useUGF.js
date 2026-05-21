import { useState, useEffect, useCallback, useRef } from "react";
import { ethers } from "ethers";
import { UGFClient } from "@tychilabs/ugf-testnet-js";
import GaslessDAOConfig from "../contracts/GaslessDAO.json";

const MOCK_USD_ADDRESS = "0x27DC1C167AeF232bb1e21073304B526726a8727e";
const CHAIN_ID = "84532";
const PAYMENT_COIN = "TYI_MOCK_USD";

const ERC20_ABI = [
  "function allowance(address owner, address spender) view returns (uint256)",
  "function balanceOf(address owner) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function decimals() view returns (uint8)"
];

export function useUGF(proposalId, optionIndex, provider, signer) {
  const [quote, setQuote] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | quoting | awaiting_confirmation | submitting | pending | confirmed | error
  const [txHash, setTxHash] = useState(null);
  const [error, setError] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");

  const clientRef = useRef(null);
  const timerRef = useRef(null);

  // Initialize UGFClient
  if (!clientRef.current) {
    clientRef.current = new UGFClient();
  }

  // Clear timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const getQuote = useCallback(async (customPropId = proposalId, customOptIndex = optionIndex) => {
    if (!provider || !signer) {
      setError("Wallet is not connected.");
      return null;
    }

    setStatus("quoting");
    setError(null);
    setStatusMessage("Fetching UGF gas quote...");

    try {
      const client = clientRef.current;
      const userAddress = await signer.getAddress();

      // 1. Ensure UGF Login / Auth session is active
      if (!client.auth.getToken()) {
        setStatusMessage("Authenticating with UGF...");
        await client.auth.login(signer);
      }

      // 2. Encode vote transaction data
      const daoContract = new ethers.Contract(
        GaslessDAOConfig.address,
        GaslessDAOConfig.abi,
        signer
      );
      const data = daoContract.interface.encodeFunctionData("castVote", [
        customPropId,
        customOptIndex
      ]);

      const txObject = {
        to: GaslessDAOConfig.address,
        data: data,
        value: "0"
      };

      // 3. Fetch Gas Quote from UGF
      setStatusMessage("Requesting gas quote...");
      const quoteRequest = {
        payer_address: userAddress,
        tx_object: JSON.stringify(txObject),
        payment_coin: PAYMENT_COIN,
        payment_chain: CHAIN_ID
      };

      const quoteResponse = await client.quote.get(quoteRequest);
      setQuote(quoteResponse);
      setStatus("awaiting_confirmation");
      setStatusMessage("");

      // 4. Setup auto-refresh on expiration
      if (timerRef.current) clearInterval(timerRef.current);
      const expireTimeMs = quoteResponse.expires_at * 1000;
      const refreshBuffer = 5000; // Refresh 5s before actual expiry
      const delay = Math.max(0, expireTimeMs - Date.now() - refreshBuffer);

      timerRef.current = setTimeout(() => {
        console.log("UGF quote expired, auto-refreshing...");
        getQuote(customPropId, customOptIndex);
      }, delay);

      return quoteResponse;
    } catch (err) {
      console.error("UGF Quoting Error:", err);
      setStatus("error");
      setError(err.message || "Failed to retrieve UGF gas quote.");
      setStatusMessage("");
      return null;
    }
  }, [proposalId, optionIndex, provider, signer]);

  const submitVote = useCallback(async (customPropId = proposalId, customOptIndex = optionIndex) => {
    if (!signer || !provider) {
      setStatus("error");
      setError("Signer and Provider are required.");
      return;
    }

    let activeQuote = quote;
    // Get fresh quote if not available or expired
    if (!activeQuote || activeQuote.expires_at * 1000 <= Date.now()) {
      activeQuote = await getQuote(customPropId, customOptIndex);
      if (!activeQuote) return;
    }

    setStatus("submitting");
    setError(null);

    try {
      const client = clientRef.current;
      const userAddress = await signer.getAddress();
      const spenderAddress = activeQuote.payment_to;
      const requiredAmount = ethers.toBigInt(activeQuote.payment_amount);

      // 1. Verify User's Mock USD Balance
      const tokenContract = new ethers.Contract(MOCK_USD_ADDRESS, ERC20_ABI, signer);
      const balance = await tokenContract.balanceOf(userAddress);
      
      if (balance < requiredAmount) {
        setStatus("error");
        setError(`Insufficient Mock USD balance. Required: ${ethers.formatUnits(requiredAmount, 6)} Mock USD. Get tokens from the UGF Faucet.`);
        return;
      }

      // 2. Spender Allowance / Approval Gate
      setStatusMessage("Checking payment authorization...");
      const allowance = await tokenContract.allowance(userAddress, spenderAddress);

      if (allowance < requiredAmount) {
        setStatusMessage("Authorizing Mock USD spending for gas (Gasless)...");
        
        // Encode ERC20 approve transaction
        const approveData = tokenContract.interface.encodeFunctionData("approve", [
          spenderAddress,
          ethers.MaxUint256
        ]);

        const approveTxObj = {
          to: MOCK_USD_ADDRESS,
          data: approveData,
          value: "0"
        };

        // Fetch quote for gasless approval
        const approveQuote = await client.quote.get({
          payer_address: userAddress,
          tx_object: JSON.stringify(approveTxObj),
          payment_coin: PAYMENT_COIN,
          payment_chain: CHAIN_ID
        });

        // Settle approval quote
        setStatusMessage("Signing approval payment...");
        await client.payment.x402.execute({
          quote: approveQuote,
          signer
        });

        // Execute approval transaction
        setStatusMessage("Submitting authorization on-chain...");
        const approveResult = await client.chains.evm.sponsorAndExecute(
          approveQuote.digest,
          signer,
          async () => ({
            to: MOCK_USD_ADDRESS,
            data: approveData,
            value: 0n
          })
        );

        // Wait for approval tx to confirm on-chain
        setStatusMessage("Waiting for authorization confirmation...");
        const approvalReceipt = await provider.waitForTransaction(approveResult.userTxHash);
        if (approvalReceipt.status === 0) {
          throw new Error("Authorization transaction failed on-chain.");
        }
        
        // Refresh quote for vote transaction in case it expired during approval wait
        setStatusMessage("Refreshing vote gas quote...");
        activeQuote = await getQuote(customPropId, customOptIndex);
        if (!activeQuote) return;
      }

      // 3. Settle Vote Quote via x402 Payment
      setStatus("pending");
      setStatusMessage("Signing gas payment for vote...");
      await client.payment.x402.execute({
        quote: activeQuote,
        signer
      });

      // 4. EVM Execution (sponsorAndExecute)
      setStatusMessage("Submitting vote transaction gaslessly...");
      const daoContract = new ethers.Contract(
        GaslessDAOConfig.address,
        GaslessDAOConfig.abi,
        signer
      );
      const voteData = daoContract.interface.encodeFunctionData("castVote", [
        customPropId,
        customOptIndex
      ]);

      const executeResult = await client.chains.evm.sponsorAndExecute(
        activeQuote.digest,
        signer,
        async () => ({
          to: GaslessDAOConfig.address,
          data: voteData,
          value: 0n
        })
      );

      setTxHash(executeResult.userTxHash);
      setStatus("confirmed");
      setStatusMessage("");
      if (timerRef.current) clearInterval(timerRef.current);
    } catch (err) {
      console.error("Voting submission error:", err);
      setStatus("error");
      setError(err.message || "Failed to submit gasless vote.");
      setStatusMessage("");
    }
  }, [proposalId, optionIndex, quote, provider, signer, getQuote]);

  const resetState = useCallback(() => {
    setQuote(null);
    setStatus("idle");
    setTxHash(null);
    setError(null);
    setStatusMessage("");
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  return {
    quote,
    status,
    statusMessage,
    txHash,
    error,
    getQuote,
    submitVote,
    resetState
  };
}
