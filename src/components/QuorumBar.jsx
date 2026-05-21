import React from "react";
import { CheckCircle2, AlertCircle, Users } from "lucide-react";

export default function QuorumBar({ voteCounts, quorum }) {
  const totalVotes = voteCounts.reduce((a, b) => a + b, 0);
  const quorumPct = (totalVotes / quorum) * 100;
  const isReached = totalVotes >= quorum;
  
  return (
    <div className="glass-panel tech-corners p-6 rounded-2xl border-[#14b8a6]/10 shadow-[0_15px_30px_-15px_rgba(0,0,0,0.8)]">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
          <Users className="w-4 h-4 text-slate-500" />
          Quorum Turnout
        </h4>
        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1.5 uppercase tracking-wider ${
          isReached 
            ? "bg-teal-500/10 text-teal-400 border-teal-500/20 text-glow-teal" 
            : "bg-amber-500/10 text-amber-400 border-amber-500/20 text-glow-amber animate-pulse"
        }`}>
          {isReached ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
          {isReached ? "Quorum Met" : "Awaiting Quorum"}
        </span>
      </div>

      {/* Progress bar details */}
      <div className="flex items-baseline justify-between mb-3">
        <span className="text-2xl font-black text-white">
          {totalVotes} <span className="text-slate-500 text-xs font-bold uppercase tracking-wide">/ {quorum} votes cast</span>
        </span>
        <span className={`text-lg font-black ${isReached ? "text-teal-400 text-glow-teal animate-pulse" : "text-slate-400"}`}>
          {quorumPct.toFixed(1)}%
        </span>
      </div>

      <div className="w-full h-3 bg-[#050812] rounded-full overflow-hidden mb-4 border border-[#14203a] p-[2px]">
        <div 
          className={`h-full rounded-full transition-all duration-500 ${
            isReached 
              ? "bg-gradient-to-r from-teal-500 via-cyan-400 to-indigo-600 shadow-[0_0_12px_rgba(20,184,166,0.6)]" 
              : "bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 shadow-[0_0_12px_rgba(245,158,11,0.4)]"
          }`}
          style={{ width: `${Math.min(100, quorumPct)}%` }}
        ></div>
      </div>

      <p className="text-xs text-slate-400 leading-relaxed">
        {isReached 
          ? "This proposal has passed the quorum gate. Voting is valid and eligible for final settlement." 
          : `DAO protocol telemetry requires ${quorum - totalVotes} more active member signature${quorum - totalVotes > 1 ? "s" : ""} to reach quorum.`}
      </p>
    </div>
  );
}
