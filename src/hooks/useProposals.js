import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import GaslessDAOConfig from "../contracts/GaslessDAO.json";

export function useProposals(provider, signer) {
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchProposals = useCallback(async () => {
    if (!provider) return;
    setLoading(true);
    setError(null);
    try {
      const code = await provider.getCode(GaslessDAOConfig.address);
      if (code === "0x" || code === "0x00") {
        setError(`GaslessDAO contract is not deployed at ${GaslessDAOConfig.address} on the active network.`);
        setProposals([]);
        setLoading(false);
        return;
      }

      const contract = new ethers.Contract(
        GaslessDAOConfig.address,
        GaslessDAOConfig.abi,
        provider
      );

      const count = await contract.proposalCount();
      const countNum = Number(count);
      const fetched = [];

      for (let i = 0; i < countNum; i++) {
        const prop = await contract.getProposal(i);
        fetched.push({
          proposalId: Number(prop[0]),
          title: prop[1],
          descriptionCID: prop[2],
          category: prop[3],
          options: prop[4],
          voteCounts: prop[5].map((v) => Number(v)),
          deadline: Number(prop[6]),
          quorum: Number(prop[7]),
          status: Number(prop[8]), // 0: Active, 1: Closed, 2: Cancelled
          creator: prop[9]
        });
      }

      // Sort by proposalId descending (newest first)
      fetched.sort((a, b) => b.proposalId - a.proposalId);
      setProposals(fetched);
    } catch (err) {
      console.error("Error fetching proposals:", err);
      setError("Failed to load proposals from contract.");
    } finally {
      setLoading(false);
    }
  }, [provider]);

  const createProposal = useCallback(async (title, descriptionCID, category, options, deadlineUnix, quorum) => {
    if (!signer) throw new Error("Wallet not connected");
    const contract = new ethers.Contract(
      GaslessDAOConfig.address,
      GaslessDAOConfig.abi,
      signer
    );
    const tx = await contract.createProposal(title, descriptionCID, category, options, deadlineUnix, quorum);
    const receipt = await tx.wait();
    await fetchProposals();
    return receipt;
  }, [signer, fetchProposals]);

  const editProposal = useCallback(async (proposalId, title, descriptionCID, category) => {
    if (!signer) throw new Error("Wallet not connected");
    const contract = new ethers.Contract(
      GaslessDAOConfig.address,
      GaslessDAOConfig.abi,
      signer
    );
    const tx = await contract.editProposal(proposalId, title, descriptionCID, category);
    const receipt = await tx.wait();
    await fetchProposals();
    return receipt;
  }, [signer, fetchProposals]);

  const closeProposal = useCallback(async (proposalId) => {
    if (!signer) throw new Error("Wallet not connected");
    const contract = new ethers.Contract(
      GaslessDAOConfig.address,
      GaslessDAOConfig.abi,
      signer
    );
    const tx = await contract.closeProposal(proposalId);
    const receipt = await tx.wait();
    await fetchProposals();
    return receipt;
  }, [signer, fetchProposals]);

  const cancelProposal = useCallback(async (proposalId) => {
    if (!signer) throw new Error("Wallet not connected");
    const contract = new ethers.Contract(
      GaslessDAOConfig.address,
      GaslessDAOConfig.abi,
      signer
    );
    const tx = await contract.cancelProposal(proposalId);
    const receipt = await tx.wait();
    await fetchProposals();
    return receipt;
  }, [signer, fetchProposals]);

  const addMember = useCallback(async (memberAddress) => {
    if (!signer) throw new Error("Wallet not connected");
    const contract = new ethers.Contract(
      GaslessDAOConfig.address,
      GaslessDAOConfig.abi,
      signer
    );
    const tx = await contract.addMember(memberAddress);
    return await tx.wait();
  }, [signer]);

  const addMembers = useCallback(async (memberAddresses) => {
    if (!signer) throw new Error("Wallet not connected");
    const contract = new ethers.Contract(
      GaslessDAOConfig.address,
      GaslessDAOConfig.abi,
      signer
    );
    const tx = await contract.addMembers(memberAddresses);
    return await tx.wait();
  }, [signer]);

  const removeMember = useCallback(async (memberAddress) => {
    if (!signer) throw new Error("Wallet not connected");
    const contract = new ethers.Contract(
      GaslessDAOConfig.address,
      GaslessDAOConfig.abi,
      signer
    );
    const tx = await contract.removeMember(memberAddress);
    return await tx.wait();
  }, [signer]);

  useEffect(() => {
    if (provider) {
      fetchProposals();
    }
  }, [provider, fetchProposals]);

  return {
    proposals,
    loading,
    error,
    fetchProposals,
    createProposal,
    editProposal,
    closeProposal,
    cancelProposal,
    addMember,
    addMembers,
    removeMember
  };
}
