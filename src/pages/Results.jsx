import React, { useState } from "react";
import { formatAddress } from "../utils/formatAddress";
import { 
  CheckCircle2, 
  AlertTriangle, 
  Users, 
  Award, 
  ShieldAlert, 
  Loader2, 
  ArrowRight, 
  Archive, 
  Clock, 
  Cpu, 
  FolderKanban, 
  TrendingUp 
} from "lucide-react";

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

export default function Results({
  proposals,
  isConnected,
  isAdmin,
  closeProposal,
  loading,
  fetchProposals,
  setCurrentPage,
  setSelectedProposalId
}) {
  const [finalizingId, setFinalizingId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All");

  const now = Math.floor(Date.now() / 1000);

  // Filter proposals
  // 1. Awaiting Tally: Active status (0) but deadline has passed
  const awaitingTally = proposals.filter((p) => p.status === 0 && now >= p.deadline);
  
  // 2. Finalized: Status is Closed (1) or Cancelled (2)
  const finalized = proposals.filter((p) => p.status === 1 || p.status === 2);

  const filteredFinalized = finalized.filter(
    (p) => selectedCategory === "All" || p.category === selectedCategory
  );

  const handleTallyClick = async (proposalId) => {
    setActionError(null);
    setFinalizingId(proposalId);
    try {
      await closeProposal(proposalId);
      await fetchProposals();
    } catch (err) {
      console.error("Finalization error:", err);
      setActionError(err.reason || err.message || "Failed to finalize proposal on-chain.");
    } finally {
      setFinalizingId(null);
    }
  };

  const handleCardClick = (id) => {
    setSelectedProposalId(id);
    setCurrentPage("detail");
  };

  // Helper to compute winner
  const getWinnerInfo = (proposal) => {
    if (proposal.status === 2) return { text: "Cancelled", isCancelled: true };
    const numCoreOptions = proposal.options.length - 1;
    let winningIndex = 0;
    let maxVotes = -1;
    for (let i = 0; i < numCoreOptions; i++) {
      if (proposal.voteCounts[i] > maxVotes) {
        maxVotes = proposal.voteCounts[i];
        winningIndex = i;
      }
    }
    const totalVotes = proposal.voteCounts.reduce((a, b) => a + b, 0);
    const meetsQuorum = totalVotes >= proposal.quorum;

    if (!meetsQuorum) {
      return { text: "Failed (Quorum not met)", failed: true };
    }
    return { text: proposal.options[winningIndex], index: winningIndex };
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 flex flex-col gap-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center shrink-0">
            <Archive className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Governance Archives</h2>
            <p className="text-xs text-slate-400 mt-1">Review finalized proposals, voting distribution, and on-chain winners.</p>
          </div>
        </div>
        <div className="w-full cyber-line"></div>
      </div>

      {actionError && (
        <div className="bg-rose-500/5 border border-rose-500/15 p-4 rounded-xl flex items-start gap-3 text-xs text-rose-400 font-mono max-w-xl">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" />
          <div>
            <span className="text-rose-500 font-bold block mb-1 uppercase">[TRANSACTION_FAILURE]</span>
            <span>{actionError}</span>
          </div>
        </div>
      )}

      {/* SECTION 1: AWAITING FINAL TALLY */}
      {awaitingTally.length > 0 && (
        <div className="flex flex-col gap-4">
          <h3 className="text-sm font-bold text-amber-400 uppercase tracking-widest flex items-center gap-2">
            <ShieldAlert className="w-4.5 h-4.5 text-amber-500 animate-pulse" />
            Awaiting On-Chain Finalization ({awaitingTally.length})
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {awaitingTally.map((proposal) => {
              const totalVotes = proposal.voteCounts.reduce((a, b) => a + b, 0);
              const hasQuorum = totalVotes >= proposal.quorum;

              return (
                <div 
                  key={proposal.proposalId} 
                  className="glass-panel tech-corners p-6 rounded-3xl border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.05)] bg-[#1F170E]/10 flex flex-col justify-between gap-5 relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(245,158,11,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(245,158,11,0.01)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none"></div>
                  
                  <div className="relative z-10 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[10px] text-slate-500 uppercase tracking-wider">
                      <span className="font-bold">ID: #{proposal.proposalId}</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-600" />
                        Ended: {new Date(proposal.deadline * 1000).toLocaleDateString()}
                      </span>
                    </div>
                    <h4 className="font-black text-white text-lg tracking-tight line-clamp-1">{proposal.title}</h4>
                    <span className="text-xs text-slate-400">
                      Created by: <span className="text-slate-300 font-medium">{formatAddress(proposal.creator)}</span>
                    </span>
                  </div>

                  <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-white/5">
                    <span className={`text-xs font-bold flex items-center gap-1.5 ${hasQuorum ? "text-teal-400 text-glow-teal" : "text-amber-500 text-glow-amber"}`}>
                      <TrendingUp className="w-4 h-4 shrink-0" />
                      Turnout: {totalVotes} / {proposal.quorum} votes ({hasQuorum ? "Quorum Met" : "Quorum Not Met"})
                    </span>

                    {isAdmin ? (
                      <button
                        onClick={() => handleTallyClick(proposal.proposalId)}
                        disabled={finalizingId !== null}
                        className="btn-primary py-2 px-4 text-xs rounded-xl shadow-teal-500/5 shrink-0"
                      >
                        {finalizingId === proposal.proposalId ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Finalizing...
                          </>
                        ) : (
                          <>
                            <Cpu className="w-3.5 h-3.5" />
                            Finalize Tally
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-pulse"></span>
                        Awaiting Admin
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: FINALIZED ARCHIVE */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <FolderKanban className="w-5 h-5 text-indigo-400" />
              Finalized Proposals
            </h3>
            <p className="text-xs text-slate-400 mt-1">Browse all historical proposals and archive nodes.</p>
          </div>

          {/* Category Selector Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {["All", "Finance", "Operations", "Membership", "Technical"].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 uppercase tracking-wider ${
                  selectedCategory === cat
                    ? "bg-teal-500/10 text-teal-400 border border-teal-500/30 shadow-[0_0_15px_rgba(20,184,166,0.15)]"
                    : "text-slate-400 border border-[#14203a] hover:text-white hover:border-[#14b8a6]/40 bg-[#070b16]/40"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredFinalized.length === 0 ? (
          <div className="glass-panel tech-corners p-12 rounded-3xl text-center border-white/5 max-w-xl mx-auto w-full flex flex-col items-center gap-4 animate-pulse-fast mt-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-500/10 border border-slate-500/20 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-slate-500" />
            </div>
            <div>
              <h3 className="font-bold text-white text-lg">Archive Empty</h3>
              <p className="text-sm text-slate-400 mt-2">
                No finalized proposals found {selectedCategory !== "All" && `under category "${selectedCategory}"`}.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFinalized.map((proposal) => {
              const totalVotes = proposal.voteCounts.reduce((a, b) => a + b, 0);
              const winner = getWinnerInfo(proposal);

              return (
                <div 
                  key={proposal.proposalId}
                  onClick={() => handleCardClick(proposal.proposalId)}
                  className="glass-panel glass-panel-hover tech-corners p-6 rounded-3xl cursor-pointer flex flex-col justify-between h-[280px] border-white/5 group"
                >
                  <div>
                    {/* Header */}
                    <div className="flex items-center justify-between text-[10px] text-slate-500 mb-3 uppercase tracking-wider font-bold">
                      <span>ID: #{proposal.proposalId}</span>
                      <div className="flex items-center gap-1.5">
                        <span className={getCategoryBadgeClass(proposal.category)}>
                          {proposal.category}
                        </span>
                        {proposal.status === 2 ? (
                          <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 border border-rose-500/30 text-[9px] font-bold uppercase text-glow-rose">
                            Cancelled
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 text-[9px] font-bold uppercase text-glow-indigo">
                            Closed
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Title */}
                    <h4 className="font-black text-white text-base leading-snug line-clamp-2 mb-2 group-hover:text-teal-400 transition-colors duration-200">
                      {proposal.title}
                    </h4>
                  </div>

                  {/* Turnout & Winner info */}
                  <div className="flex flex-col gap-3">
                    <div className="bg-[#060a16] border border-[#1e2d4a] rounded-xl p-3 flex flex-col gap-1.5 hover:border-teal-500/30 transition-all duration-200">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Winner / Outcome</span>
                      <div className="flex items-center gap-1.5">
                        {proposal.status === 2 ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        ) : winner.failed ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        ) : (
                          <Award className="w-3.5 h-3.5 text-emerald-400 shrink-0 animate-pulse" />
                        )}
                        <span className={`text-xs font-black truncate uppercase tracking-wide ${
                          proposal.status === 2 
                            ? "text-rose-400 text-glow-rose" 
                            : winner.failed 
                            ? "text-amber-500 text-glow-amber" 
                            : "text-emerald-400 text-glow-teal"
                        }`}>
                          {winner.text}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-white/5 pt-2">
                      <span className="flex items-center gap-1 font-mono">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        {totalVotes} VOTES
                      </span>
                      <span className="text-slate-400 group-hover:text-teal-400 flex items-center gap-1 font-bold text-[10px] uppercase tracking-wider transition-colors">
                        Query Logs
                        <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

