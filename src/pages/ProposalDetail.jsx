import React, { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import QuorumBar from "../components/QuorumBar";
import LiveResults from "../components/LiveResults";
import VoteModal from "../components/VoteModal";
import { getRemainingTime } from "../utils/countdown";
import { formatAddress } from "../utils/formatAddress";
import GaslessDAOConfig from "../contracts/GaslessDAO.json";
import { queryContractLogs } from "../utils/logQuerier";
import { useUGF } from "../hooks/useUGF";
import { ArrowLeft, Clock, Calendar, CheckCircle2, AlertTriangle, AlertCircle, Sparkles, Pencil, FileDown, Loader2, Database, Shield } from "lucide-react";

export default function ProposalDetail({
  proposalId,
  provider,
  signer,
  address,
  isConnected,
  isMember,
  isAdmin,
  proposals,
  fetchProposals,
  editProposal,
  setCurrentPage,
  isLocalDev
}) {
  const proposal = proposals.find((p) => p.proposalId === Number(proposalId));
  const [timeLeft, setTimeLeft] = useState("");
  
  // Local state for voter info
  const [hasVoted, setHasVoted] = useState(false);
  const [voteChoiceIndex, setVoteChoiceIndex] = useState(-1);
  const [loadingVoteStatus, setLoadingVoteStatus] = useState(false);

  // Voting Selection State
  const [selectedOption, setSelectedOption] = useState(-1);
  const [isVoteModalOpen, setIsVoteModalOpen] = useState(false);

  // Editing State
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editCategory, setEditCategory] = useState("Technical");
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [editError, setEditError] = useState(null);

  // Export State
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(null);

  // Direct vote state (for local dev without UGF)
  const [directVoting, setDirectVoting] = useState(false);
  const [directVoteTxHash, setDirectVoteTxHash] = useState(null);
  const [directVoteError, setDirectVoteError] = useState(null);

  // Instantiate UGF hook
  const ugfHook = useUGF(proposal?.proposalId, selectedOption, provider, signer);

  const totalVotes = proposal ? proposal.voteCounts.reduce((a, b) => a + b, 0) : 0;
  const canEdit = proposal && proposal.status === 0 && totalVotes === 0 && isAdmin;

  // Fetch voter state
  const checkUserVote = useCallback(async () => {
    if (!provider || !address || !proposal) return;
    setLoadingVoteStatus(true);
    try {
      const contract = new ethers.Contract(
        GaslessDAOConfig.address,
        GaslessDAOConfig.abi,
        provider
      );
      const voted = await contract.hasVotedOnProposal(proposal.proposalId, address);
      setHasVoted(voted);
      if (voted) {
        const choice = await contract.voteChoice(proposal.proposalId, address);
        setVoteChoiceIndex(Number(choice));
      }
    } catch (err) {
      console.error("Error checking user vote choice:", err);
    } finally {
      setLoadingVoteStatus(false);
    }
  }, [provider, address, proposal]);

  // Sync Timer and Voter Status
  useEffect(() => {
    if (!proposal) return;

    if (proposal.status !== 0) {
      setTimeLeft("Ended");
    } else {
      setTimeLeft(getRemainingTime(proposal.deadline));
      const interval = setInterval(() => {
        setTimeLeft(getRemainingTime(proposal.deadline));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [proposal]);

  useEffect(() => {
    if (isConnected && address && proposal) {
      checkUserVote();
    }
  }, [isConnected, address, proposal, checkUserVote]);

  // Auto-refresh proposal data (every 15 seconds)
  useEffect(() => {
    if (!proposal || proposal.status !== 0) return;

    const timer = setInterval(() => {
      console.log("Auto-refreshing proposal details...");
      fetchProposals();
      if (isConnected) checkUserVote();
    }, 15000);

    return () => clearInterval(timer);
  }, [proposal, fetchProposals, isConnected, checkUserVote]);

  if (!proposal) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-6 text-center">
        <AlertTriangle className="w-12 h-12 text-rose-400 mx-auto mb-4 animate-bounce" />
        <h3 className="text-xl font-bold text-white">Proposal Not Found</h3>
        <p className="text-sm text-slate-400 mt-2">The requested proposal could not be retrieved from the contract.</p>
        <button onClick={() => setCurrentPage("home")} className="btn-secondary mt-6 mx-auto">
          Back to Dashboard
        </button>
      </div>
    );
  }

  // Winning option for closed proposals
  const numCoreOptions = proposal.options.length - 1;
  let computedWinnerIndex = 0;
  let maxVotes = -1;
  for (let i = 0; i < numCoreOptions; i++) {
    if (proposal.voteCounts[i] > maxVotes) {
      maxVotes = proposal.voteCounts[i];
      computedWinnerIndex = i;
    }
  }

  const handleVoteSubmitClick = () => {
    if (selectedOption === -1) return;
    setIsVoteModalOpen(true);
    ugfHook.getQuote(proposal.proposalId, selectedOption);
  };

  const handleModalClose = () => {
    setIsVoteModalOpen(false);
    if (ugfHook.status === "confirmed") {
      fetchProposals();
      checkUserVote();
    }
  };

  // Direct voting for local dev (no UGF)
  const handleDirectVote = async () => {
    if (selectedOption === -1 || !signer) return;
    setDirectVoting(true);
    setDirectVoteError(null);
    setDirectVoteTxHash(null);
    try {
      const contract = new ethers.Contract(
        GaslessDAOConfig.address,
        GaslessDAOConfig.abi,
        signer
      );
      const tx = await contract.castVote(proposal.proposalId, selectedOption);
      const receipt = await tx.wait();
      setDirectVoteTxHash(receipt.hash);
      await fetchProposals();
      await checkUserVote();
    } catch (err) {
      console.error("Direct vote error:", err);
      setDirectVoteError(err.reason || err.message || "Failed to cast vote.");
    } finally {
      setDirectVoting(false);
    }
  };

  // Edit Submission Handler
  const handleStartEditing = () => {
    setEditTitle(proposal.title);
    setEditDesc(proposal.descriptionCID);
    setEditCategory(proposal.category || "Technical");
    setEditError(null);
    setIsEditing(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditError(null);
    if (!editTitle.trim() || editTitle.length > 100) {
      setEditError("Title is required and must be under 100 characters.");
      return;
    }
    if (!editDesc.trim()) {
      setEditError("Description is required.");
      return;
    }
    setSubmittingEdit(true);
    try {
      await editProposal(proposal.proposalId, editTitle, editDesc, editCategory);
      setIsEditing(false);
      await fetchProposals();
    } catch (err) {
      console.error("Edit proposal error:", err);
      setEditError(err.reason || err.message || "Failed to update proposal on-chain.");
    } finally {
      setSubmittingEdit(false);
    }
  };

  const getCategoryBadgeClass = (category) => {
    switch (category) {
      case "Finance":
        return "cyber-badge-amber";
      case "Operations":
        return "cyber-badge-purple";
      case "Membership":
        return "cyber-badge-indigo";
      case "Technical":
        return "cyber-badge-cyan";
      default:
        return "cyber-badge-teal";
    }
  };

  // CSV Exporter
  const handleExportCSV = async () => {
    setExportError(null);
    setExporting(true);
    try {
      const code = await provider.getCode(GaslessDAOConfig.address);
      if (code === "0x" || code === "0x00") {
        throw new Error("GaslessDAO contract is not deployed on this network.");
      }

      const contract = new ethers.Contract(
        GaslessDAOConfig.address,
        GaslessDAOConfig.abi,
        provider
      );
      const filter = contract.filters.VoteCast(proposal.proposalId);
      const logs = await queryContractLogs(contract, filter, provider);
      
      const rows = [["Voter Address", "Choice", "Option Index", "Transaction Hash", "Block Number"]];
      
      for (const log of logs) {
        const voter = log.args[1];
        const optionIndex = Number(log.args[2]);
        const choiceName = proposal.options[optionIndex] || `Option #${optionIndex}`;
        const txHash = log.transactionHash;
        const blockNumber = log.blockNumber;
        rows.push([voter, choiceName, optionIndex, txHash, blockNumber]);
      }

      // Convert array of arrays to CSV string
      const csvContent = "data:text/csv;charset=utf-8," 
        + rows.map(e => e.map(val => `"${val}"`).join(",")).join("\n");
      
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `proposal-${proposal.proposalId}-results.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("CSV Export error:", err);
      setExportError("Failed to fetch vote logs for export.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-6 flex flex-col gap-6">
      {/* Back button & Action row */}
      <div className="flex items-center justify-between gap-4">
        <button 
          onClick={() => setCurrentPage("home")}
          className="btn-secondary px-3.5 py-2 hover:bg-[#1a2642]/60 border-white/5 inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        {/* Edit Proposal toggle button (for Admin when 0 votes) */}
        {canEdit && !isEditing && (
          <button 
            onClick={handleStartEditing}
            className="btn-secondary px-3.5 py-2 border-teal-500/20 hover:bg-teal-500/5 text-teal-400 inline-flex items-center gap-1.5"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit Proposal (Pre-Vote)
          </button>
        )}
      </div>

      {/* Grid Layout: Detail Panel (Left) + Results/Quorum (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Side: Proposal Metadata & voting */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="glass-panel tech-corners p-8 rounded-3xl border-[#14b8a6]/20 shadow-2xl flex flex-col gap-6">
            
            {isEditing ? (
              /* Inline Proposal Editor Form */
              <form onSubmit={handleEditSubmit} className="flex flex-col gap-5">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Database className="w-4 h-4 text-teal-400" />
                    Edit Proposal Details
                  </h3>
                  <span className="text-xs text-amber-500 font-bold bg-amber-500/10 px-2.5 py-0.5 rounded-md border border-amber-500/20 animate-pulse">
                    No votes cast yet
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Proposal Title</label>
                  <input
                    type="text"
                    maxLength={100}
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="form-input"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Category</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="form-input bg-[#060a16] text-white border-[#1e2d4a] cursor-pointer"
                  >
                    <option value="Finance">Finance</option>
                    <option value="Operations">Operations</option>
                    <option value="Membership">Membership</option>
                    <option value="Technical">Technical</option>
                  </select>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Detailed Description</label>
                  <textarea
                    rows={6}
                    required
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="form-input font-mono text-sm leading-relaxed"
                  />
                </div>

                {editError && (
                  <div className="bg-rose-500/5 border border-rose-500/15 p-3.5 rounded-xl text-xs text-rose-400 font-mono">
                    <span className="text-rose-500 font-bold uppercase block mb-1">[ERROR_LOG]</span>
                    {editError}
                  </div>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={submittingEdit}
                    className="btn-primary py-2 px-4 text-xs rounded-xl"
                  >
                    {submittingEdit ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save On-Chain"
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="btn-secondary py-2 px-4 text-xs rounded-xl"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              /* Regular View Panel */
              <>
                {/* Header info */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                      Proposal ID: #{proposal.proposalId}
                    </span>
                    <span className={getCategoryBadgeClass(proposal.category)}>
                      {proposal.category}
                    </span>
                  </div>
                  
                  {proposal.status === 0 ? (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20 flex items-center gap-1.5 animate-pulse">
                      <Clock className="w-3.5 h-3.5" /> Active (Ends: {timeLeft})
                    </span>
                  ) : proposal.status === 1 ? (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Closed
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" /> Cancelled
                    </span>
                  )}
                </div>

                {/* Title */}
                <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                  {proposal.title}
                </h2>

                {/* Metadata row */}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400 border-b border-white/5 pb-5">
                  <span>
                    Created by: <span className="text-slate-300 font-medium">{formatAddress(proposal.creator)}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    Deadline: {new Date(proposal.deadline * 1000).toLocaleString()}
                  </span>
                </div>

                {/* Description */}
                <div className="text-slate-300 text-sm sm:text-base leading-relaxed whitespace-pre-wrap">
                  {proposal.descriptionCID}
                </div>
              </>
            )}
          </div>

          {/* Voting Action Card */}
          {proposal.status === 0 && !isEditing && (
            <div className="glass-panel tech-corners p-8 rounded-3xl border-white/5 shadow-2xl flex flex-col gap-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-teal-400" />
                Cast Your Gasless Vote
              </h3>

              {!isConnected ? (
                <div className="bg-blue-500/5 border border-blue-500/15 rounded-2xl p-5 flex flex-col items-center gap-4 text-center">
                  <AlertCircle className="w-8 h-8 text-blue-400 animate-pulse" />
                  <div>
                    <p className="text-white font-bold">Wallet Disconnected</p>
                    <p className="text-xs text-slate-400 mt-1">Please connect your MetaMask wallet using the header button to vote.</p>
                  </div>
                </div>
              ) : !isMember ? (
                <div className="bg-rose-500/5 border border-rose-500/15 rounded-2xl p-5 flex items-start gap-4 text-left">
                  <Shield className="w-8 h-8 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-white font-bold text-sm">Not an Allowlisted Member</p>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Your address is not added to the member allowlist. Voting is restricted to registered members. Contact the DAO administrator to add your wallet address.
                    </p>
                  </div>
                </div>
              ) : loadingVoteStatus ? (
                <div className="flex items-center justify-center gap-2 py-6">
                  <Loader2 className="w-5 h-5 text-teal-400 animate-spin" />
                  <span className="text-sm text-slate-400 font-semibold">Retrieving voting records...</span>
                </div>
              ) : hasVoted ? (
                <div className="bg-emerald-500/5 border border-emerald-500/25 rounded-2xl p-6 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Vote Recorded On-Chain</span>
                  </div>
                  <p className="text-xs text-slate-300">
                    You have already cast a vote for this proposal. You voted for:{" "}
                    <strong className="text-teal-400 font-bold">
                      {proposal.options[voteChoiceIndex] || `Option #${voteChoiceIndex}`}
                    </strong>.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {/* List of radio choices */}
                  <div className="flex flex-col gap-3">
                    {proposal.options.map((option, index) => (
                      <div 
                        key={index}
                        onClick={() => setSelectedOption(index)}
                        className={`border p-4 rounded-2xl cursor-pointer flex items-center gap-3 transition-all duration-200 ${
                          selectedOption === index
                            ? "bg-teal-500/10 border-teal-500/50 text-white shadow-[0_0_15px_rgba(20,184,166,0.15)]"
                            : "bg-[#090D1A]/50 border-[#1E293B] hover:border-slate-500 text-slate-300"
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          selectedOption === index
                            ? "border-teal-500 text-teal-400"
                            : "border-slate-600"
                        }`}>
                          {selectedOption === index && (
                            <div className="w-2.5 h-2.5 rounded-full bg-teal-400 animate-pulse"></div>
                          )}
                        </div>
                        <span className="text-sm font-semibold">{option}</span>
                      </div>
                    ))}
                  </div>

                  {/* Direct vote error */}
                  {directVoteError && (
                    <div className="bg-rose-500/5 border border-rose-500/15 p-3.5 rounded-xl text-xs text-rose-400 font-mono">
                      <span className="text-rose-500 font-bold uppercase block mb-1">[ERROR_LOG]</span>
                      {directVoteError}
                    </div>
                  )}

                  {/* Direct vote success */}
                  {directVoteTxHash && (
                    <div className="bg-emerald-500/5 border border-emerald-500/20 p-3.5 rounded-xl text-xs text-emerald-400 font-mono">
                      <span className="text-emerald-400 font-bold uppercase block mb-1">[TX_SUCCESS]</span>
                      Submitted! Hash: <span className="select-all">{directVoteTxHash}</span>
                    </div>
                  )}

                  {isLocalDev ? (
                    /* Local dev: direct vote without UGF */
                    <button
                      onClick={handleDirectVote}
                      disabled={selectedOption === -1 || directVoting}
                      className="btn-primary w-full py-3.5 text-base rounded-2xl disabled:opacity-40 disabled:scale-100 disabled:cursor-not-allowed mt-2 shadow-teal-500/10"
                    >
                      {directVoting ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Submitting Vote...
                        </>
                      ) : (
                        "Vote Directly (Local Dev)"
                      )}
                    </button>
                  ) : (
                    /* Production: UGF gasless vote */
                    <button
                      onClick={handleVoteSubmitClick}
                      disabled={selectedOption === -1}
                      className="btn-primary w-full py-3.5 text-base rounded-2xl disabled:opacity-40 disabled:scale-100 disabled:cursor-not-allowed mt-2 shadow-teal-500/10"
                    >
                      Confirm & Vote Gaslessly
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* End notice */}
          {proposal.status === 1 && (
            <div className="glass-panel p-8 rounded-3xl border-white/5 shadow-2xl flex items-center gap-4 bg-purple-500/5 border-purple-500/10">
              <CheckCircle2 className="w-10 h-10 text-purple-400 shrink-0" />
              <div>
                <h4 className="text-white font-bold text-base">Voting Ended</h4>
                <p className="text-xs text-slate-400 mt-1">
                  The voting deadline was reached and results were finalized by the administrator. The winning option was:{" "}
                  <strong className="text-purple-400 font-bold">{proposal.options[computedWinnerIndex]}</strong>.
                </p>
              </div>
            </div>
          )}

          {/* Cancelled notice */}
          {proposal.status === 2 && (
            <div className="glass-panel p-8 rounded-3xl border-white/5 shadow-2xl flex items-center gap-4 bg-rose-500/5 border-rose-500/10">
              <AlertTriangle className="w-10 h-10 text-rose-400 shrink-0" />
              <div>
                <h4 className="text-white font-bold text-base">Proposal Cancelled</h4>
                <p className="text-xs text-slate-400 mt-1">
                  This proposal was cancelled by a DAO administrator. No further votes are accepted and results are discarded.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Quorum Turnout + Live Results + CSV Exporter */}
        <div className="flex flex-col gap-6">
          <QuorumBar 
            voteCounts={proposal.voteCounts} 
            quorum={proposal.quorum} 
          />
          <LiveResults 
            options={proposal.options} 
            voteCounts={proposal.voteCounts} 
            status={proposal.status}
            winningOptionIndex={computedWinnerIndex}
          />

          {/* Export Results button (For Admins) */}
          {isAdmin && (
            <div className="glass-panel p-6 rounded-3xl border-white/5 shadow-xl flex flex-col gap-3">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Governance Actions</h4>
              
              <button
                onClick={handleExportCSV}
                disabled={exporting}
                className="btn-secondary w-full py-2.5 rounded-xl text-xs inline-flex items-center justify-center gap-1.5 border-teal-500/20 hover:bg-teal-500/5 text-teal-400"
              >
                {exporting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Querying logs...
                  </>
                ) : (
                  <>
                    <FileDown className="w-3.5 h-3.5" />
                    Export Voter List (CSV)
                  </>
                )}
              </button>

              {exportError && (
                <span className="text-[10px] text-rose-400 font-semibold text-center font-mono">{exportError}</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Gasless Vote Confirmation Modal */}
      <VoteModal
        isOpen={isVoteModalOpen}
        onClose={handleModalClose}
        optionText={proposal.options[selectedOption]}
        optionIndex={selectedOption}
        proposalId={proposal.proposalId}
        ugfHook={ugfHook}
        address={address}
      />
    </div>
  );
}
