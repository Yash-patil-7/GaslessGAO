import React, { useState, useEffect } from "react";
import { getRemainingTime } from "../utils/countdown";
import { formatAddress } from "../utils/formatAddress";
import { Users, Clock, CheckCircle2, AlertTriangle, HelpCircle } from "lucide-react";

export default function ProposalCard({ proposal, onClick }) {
  const [timeLeft, setTimeLeft] = useState("");

  const totalVotes = proposal.voteCounts.reduce((a, b) => a + b, 0);
  const quorumPct = Math.min(100, (totalVotes / proposal.quorum) * 100);

  // Update timer every second
  useEffect(() => {
    if (proposal.status !== 0) {
      setTimeLeft("Ended");
      return;
    }
    
    setTimeLeft(getRemainingTime(proposal.deadline));
    const timer = setInterval(() => {
      setTimeLeft(getRemainingTime(proposal.deadline));
    }, 1000);

    return () => clearInterval(timer);
  }, [proposal.deadline, proposal.status]);

  const getStatusBadge = () => {
    switch (proposal.status) {
      case 0:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20 flex items-center gap-1 animate-pulse">
            <Clock className="w-3 h-3" /> Active
          </span>
        );
      case 1:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Closed
          </span>
        );
      case 2:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> Cancelled
          </span>
        );
      default:
        return null;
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

  return (
    <div 
      onClick={onClick}
      className={`glass-panel glass-panel-hover tech-corners p-6 rounded-2xl cursor-pointer flex flex-col justify-between h-[280px] group/card ${
        proposal.status === 0 ? "cyber-card-active border-[#14b8a6]/20" : "border-white/5"
      }`}
    >
      <div>
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              ID: #{proposal.proposalId}
            </span>
            <span className={getCategoryBadgeClass(proposal.category)}>
              {proposal.category}
            </span>
          </div>
          {getStatusBadge()}
        </div>

        {/* Title */}
        <h3 className="text-lg font-bold text-white mb-2 line-clamp-2 group-hover/card:text-teal-400 group-hover/card:text-glow-teal transition-all duration-300">
          {proposal.title}
        </h3>

        {/* Creator */}
        <span className="text-xs text-slate-500 block mb-4">
          Created by: <span className="text-slate-400 font-semibold">{formatAddress(proposal.creator)}</span>
        </span>
      </div>

      {/* Progress & Metadata */}
      <div>
        {/* Quorum indicator */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-slate-500" />
              Turnout: <span className="text-slate-300 font-bold">{totalVotes}</span> / <span className="text-slate-400 font-bold">{proposal.quorum}</span> votes
            </span>
            <span className="font-extrabold text-teal-400">{quorumPct.toFixed(0)}%</span>
          </div>
          <div className="w-full h-1.5 bg-[#04060d] rounded-full overflow-hidden border border-white/5">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${
                totalVotes >= proposal.quorum
                  ? "bg-gradient-to-r from-teal-400 via-cyan-400 to-indigo-500 shadow-[0_0_10px_rgba(20,184,166,0.5)]"
                  : "bg-gradient-to-r from-slate-700 to-slate-500"
              }`}
              style={{ width: `${quorumPct}%` }}
            ></div>
          </div>
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between pt-3 border-t border-white/5 text-xs text-slate-500">
          <span className="flex items-center gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-slate-600" />
            {proposal.status === 0 ? `Ends in: ${timeLeft}` : "Voting closed"}
          </span>
          {proposal.status === 1 && (
            <span className="text-purple-400 font-bold bg-purple-500/5 px-2 py-0.5 rounded-lg border border-purple-500/10 uppercase text-[9px] tracking-wider">
              Results ready
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
