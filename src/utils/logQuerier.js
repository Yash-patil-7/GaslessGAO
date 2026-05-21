import { ethers } from "ethers";

/**
 * Robustly queries event logs from a smart contract, automatically falling back
 * to a smaller block range (the last 1999 blocks) if the initial search from block 0
 * fails due to block range limit restrictions (common on public RPCs like Base Sepolia).
 * 
 * @param {ethers.Contract} contract The ethers.js Contract instance.
 * @param {ethers.DeferredTopicFilter} filter The event filter.
 * @param {ethers.Provider} provider The provider to fetch block height if fallback is needed.
 * @returns {Promise<Array>} List of log events.
 */
export async function queryContractLogs(contract, filter, provider) {
  if (!contract || !filter || !provider) {
    console.warn("queryContractLogs: Missing contract, filter, or provider");
    return [];
  }

  try {
    // Attempt to query from block 0 to capture complete history
    return await contract.queryFilter(filter, 0, "latest");
  } catch (error) {
    console.warn(
      `queryContractLogs: Querying from block 0 failed (likely RPC block range limits). ` +
      `Attempting fallback to last 1999 blocks. Error: ${error.message || error}`
    );

    try {
      const latestBlock = await provider.getBlockNumber();
      const fromBlock = Math.max(0, latestBlock - 1999);
      return await contract.queryFilter(filter, fromBlock, "latest");
    } catch (fallbackError) {
      console.error("queryContractLogs: Fallback query also failed:", fallbackError);
      return [];
    }
  }
}
