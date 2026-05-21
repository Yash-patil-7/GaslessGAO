import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import { formatAddress } from "../utils/formatAddress";
import GaslessDAOConfig from "../contracts/GaslessDAO.json";
import { Wallet, UserCheck, Shield, Award, HelpCircle, ExternalLink, Copy, Check, Loader2, Cpu, CheckCircle2 } from "lucide-react";

export default function Profile({
  address,
  isConnected,
  mockUSDBalance,
  isAdmin,
  isMember,
  proposals,
  provider
}) {
  const [voteHistory, setVoteHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const loadVoteHistory = async () => {
      if (!provider || !address || proposals.length === 0) return;
      setLoadingHistory(true);
      try {
        const contract = new ethers.Contract(
          GaslessDAOConfig.address,
          GaslessDAOConfig.abi,
          provider
        );

        const history = [];
        
        await Promise.all(
          proposals.map(async (p) => {
            try {
              const voted = await contract.hasVotedOnProposal(p.proposalId, address);
              if (voted) {
                const choice = await contract.voteChoice(p.proposalId, address);
                history.push({
                  proposalId: p.proposalId,
                  title: p.title,
                  choiceIndex: Number(choice),
                  choiceText: p.options[Number(choice)] || `Option #${choice}`,
                  status: p.status
                });
              }
            } catch (err) {
              console.error(`Error querying vote history for proposal ${p.proposalId}:`, err);
            }
          })
        );

        history.sort((a, b) => b.proposalId - a.proposalId);
        setVoteHistory(history);
      } catch (err) {
        console.error("Error fetching vote history:", err);
      } finally {
        setLoadingHistory(false);
      }
    };

    if (isConnected && address && proposals.length > 0) {
      loadVoteHistory();
    }
  }, [provider, address, proposals, isConnected]);

  const handleCopyAddress = () => {
    if (!address) return;
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isConnected) {
    return (
      <div className="max-w-md mx-auto py-16 px-6 text-center">
        <div className="glass-panel tech-corners p-8 rounded-3xl border-white/5 shadow-2xl flex flex-col items-center gap-4">
          <Wallet className="w-12 h-12 text-slate-500 animate-pulse" />
          <h2 className="text-xl font-bold text-white">Connect Wallet</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Please connect your wallet using the top header button to view your member profile, roles, and voting history.
          </p>
        </div>
      </div>
    );
  }

  // Determine user role text
  let roleTitle = "DAO Guest";
  if (isAdmin) {
    roleTitle = "DAO Administrator";
  } else if (isMember) {
    roleTitle = "DAO Member";
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-6 flex flex-col gap-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl sm:text-3xl font-black text-white">My Profile</h2>
        <p className="text-sm text-slate-400 mt-1">Manage governance roles, token balances, and view your on-chain participation.</p>
      </div>

      {/* Grid: Profile Details + Balance Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        
        {/* Holographic Access Passcard details */}
        <div className="glass-panel tech-corners p-6 rounded-3xl border-[#14b8a6]/25 shadow-xl md:col-span-2 flex flex-col justify-between gap-5 relative overflow-hidden">
          {/* Hologram scan sweep and circuitry decor */}
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-teal-500/10 to-transparent rounded-full blur-xl pointer-events-none"></div>
          <div className="absolute bottom-2 right-2 font-mono text-[9px] text-slate-700 tracking-widest pointer-events-none select-none">
            SECURE::ID_VERIFIED
          </div>
          
          <div className="flex flex-col gap-4 relative z-10">
            {/* Address */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">SECURE LINK ADDRESS</span>
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-mono text-teal-400 select-all break-all bg-[#060a16] border border-[#1e2d4a] px-3.5 py-2.5 rounded-xl flex-grow">
                  {address}
                </span>
                <button
                  onClick={handleCopyAddress}
                  className="p-3 bg-[#060a16] border border-[#1e2d4a] hover:bg-[#1e2d4a] text-slate-400 hover:text-white rounded-xl transition-colors shrink-0"
                  title="Copy full address"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400 animate-pulse" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Role / Allowlist badge */}
            <div className="flex flex-wrap items-center gap-4 mt-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Role:</span>
                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-all duration-300 ${
                  isAdmin 
                    ? "bg-purple-500/15 text-purple-400 border-purple-500/30 text-glow-purple" 
                    : isMember 
                    ? "bg-teal-500/15 text-teal-400 border-teal-500/30 text-glow-teal"
                    : "bg-slate-500/15 text-slate-400 border-slate-500/30"
                }`}>
                  {isAdmin ? <Shield className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                  {roleTitle}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Allowlist:</span>
                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${
                  isMember 
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                    : "bg-amber-500/15 text-amber-400 border-amber-500/30 animate-pulse"
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${isMember ? "bg-emerald-400" : "bg-amber-400"}`}></span>
                  {isMember ? "Registered" : "Unallowlisted"}
                </span>
              </div>
            </div>
          </div>

          {!isMember && (
            <div className="bg-amber-500/5 border border-amber-500/15 rounded-2xl p-4 text-xs text-slate-300 leading-relaxed flex items-start gap-2.5 relative z-10">
              <HelpCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <p>
                Your wallet is not registered on the DAO member allowlist. While you can view proposals and archives, you cannot cast votes. Ask the DAO administrator to add your wallet address to enable voting access.
              </p>
            </div>
          )}
        </div>

        {/* Balance Card */}
        <div className="glass-panel tech-corners p-6 rounded-3xl border-white/5 shadow-xl bg-gradient-to-br from-[#0e1628]/80 to-[#050811]/90 flex flex-col justify-between gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-indigo-500/5 rounded-full blur-lg"></div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-slate-600" />
              UGF ENERGY BALANCE
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-black text-white text-glow-teal">{parseFloat(mockUSDBalance).toFixed(2)}</span>
              <span className="text-sm font-bold text-teal-400 tracking-wider">MUSD</span>
            </div>
            <span className="text-[10px] text-slate-500 block mt-1">Universal Gas Token (Base Sepolia)</span>
          </div>

          <div className="flex flex-col gap-2">
            <a 
              href="https://universalgasframework.com/faucets" 
              target="_blank" 
              rel="noreferrer"
              className="btn-primary w-full py-2.5 text-xs rounded-xl flex items-center justify-center gap-1.5"
            >
              Get Mock USD Faucet
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Voting History Section */}
      <div className="glass-panel tech-corners p-6 rounded-3xl border-white/5 shadow-xl mt-2 flex flex-col gap-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Award className="w-4.5 h-4.5 text-teal-400" />
          My Voting Participation
        </h3>

        <div className="w-full h-px bg-white/5"></div>

        {loadingHistory ? (
          <div className="flex items-center justify-center gap-2 py-8">
            <Loader2 className="w-4 h-4 text-teal-400 animate-spin" />
            <span className="text-xs text-slate-500 font-semibold">Scanning transaction history...</span>
          </div>
        ) : voteHistory.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">You have not cast any votes in GaslessDAO proposals yet.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {voteHistory.map((item) => (
              <div 
                key={item.proposalId}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-[#060a16] border border-[#1e2d4a] rounded-2xl hover:border-teal-500/25 hover:shadow-[0_0_15px_rgba(20,184,166,0.05)] transition-all duration-200"
              >
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                    Proposal ID: #{item.proposalId}
                  </span>
                  <h4 className="text-sm font-extrabold text-white line-clamp-1">{item.title}</h4>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-left sm:text-right">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Your Choice</span>
                    <span className="text-xs font-bold text-teal-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-500" />
                      {item.choiceText}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

