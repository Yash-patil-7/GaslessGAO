import React from "react";
import { Check, Vote, Award } from "lucide-react";

export default function LiveResults({ options, voteCounts, status, winningOptionIndex }) {
  const totalVotes = voteCounts.reduce((a, b) => a + b, 0);

  // Find leading option index (excluding Abstain, which is the last option)
  const numCoreOptions = options.length - 1;
  let leadingIndex = -1;
  let maxVotes = -1;

  if (totalVotes > 0) {
    for (let i = 0; i < numCoreOptions; i++) {
      if (voteCounts[i] > maxVotes) {
        maxVotes = voteCounts[i];
        leadingIndex = i;
      }
    }
  }

  return (
    <div className="glass-panel tech-corners p-6 rounded-2xl shadow-[0_15px_30px_-15px_rgba(0,0,0,0.8)] flex flex-col gap-5 border-[#14b8a6]/10">
      <div>
        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2 mb-1">
          <Vote className="w-4 h-4 text-slate-500" />
          {status === 0 ? "Live telemetry" : "Final tally summary"}
        </h4>
        <span className="text-[9px] text-slate-500 font-extrabold uppercase tracking-widest block">
          Auto-updates in background
        </span>
      </div>

      <div className="flex flex-col gap-4">
        {options.map((option, index) => {
          const votes = voteCounts[index] || 0;
          const percentage = totalVotes > 0 ? (votes / totalVotes) * 100 : 0;

          // Determine styling
          const isAbstain = index === options.length - 1;
          const isClosed = status === 1;
          const isWinner = isClosed && Number(winningOptionIndex) === index && !isAbstain;
          const isLeader = !isClosed && index === leadingIndex && votes > 0;

          let barColorClass = "bg-[#1E293B]";
          let borderClass = "border-[#1E293B]";
          let textHighlightClass = "text-slate-300";

          if (isWinner) {
            barColorClass = "bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 shadow-[0_0_12px_rgba(16,185,129,0.4)]";
            borderClass = "border-emerald-500/35";
            textHighlightClass = "text-emerald-400 font-bold text-glow-teal";
          } else if (isLeader) {
            barColorClass = "bg-gradient-to-r from-teal-500 via-cyan-400 to-indigo-600 shadow-[0_0_12px_rgba(20,184,166,0.3)]";
            borderClass = "border-teal-500/25";
            textHighlightClass = "text-teal-400 font-bold text-glow-cyan";
          } else if (isAbstain) {
            barColorClass = "bg-[#0f172a]";
            borderClass = "border-[#1e2d4a]/40";
            textHighlightClass = "text-slate-500";
          }

          return (
            <div 
              key={index}
              className={`border p-4 rounded-xl relative overflow-hidden transition-all duration-300 ${borderClass} bg-[#050812]/50`}
            >
              {/* Progress bar background fill */}
              <div 
                className={`absolute left-0 top-0 bottom-0 opacity-[0.06] transition-all duration-500 ${barColorClass}`}
                style={{ width: `${percentage}%` }}
              ></div>

              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {/* Badge */}
                  {isWinner && (
                    <span className="p-1 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/20">
                      <Award className="w-4 h-4" />
                    </span>
                  )}
                  {isLeader && (
                    <span className="p-1 rounded-lg bg-teal-500/10 text-teal-400 border border-teal-500/10">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                  
                  <span className={`text-sm font-semibold ${textHighlightClass}`}>
                    {option}
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-sm font-bold text-white block">
                    {votes} <span className="text-xs font-semibold text-slate-500">vote{votes !== 1 && "s"}</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold">
                    {percentage.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Underlying bar */}
              <div className="w-full h-1 bg-[#090D1A] rounded-full overflow-hidden mt-3">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${barColorClass}`}
                  style={{ width: `${percentage}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
