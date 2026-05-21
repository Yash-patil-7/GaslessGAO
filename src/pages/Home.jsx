import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import GaslessDAOConfig from "../contracts/GaslessDAO.json";
import ProposalCard from "../components/ProposalCard";
import { queryContractLogs } from "../utils/logQuerier";
import { Vote, ArrowRight, ShieldCheck, Flame, RefreshCw, BarChart2, Users, FolderKanban, Cpu, Terminal, Radio } from "lucide-react";

export default function Home({ 
  isConnected, 
  isConnecting, 
  connect, 
  proposals, 
  loading, 
  fetchProposals, 
  setCurrentPage, 
  setSelectedProposalId,
  provider
}) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [memberCount, setMemberCount] = useState(0);

  // Mock telemetry states for the landing preview screen
  const [mockVotes, setMockVotes] = useState(42);
  const [mockProgress, setMockProgress] = useState(65);

  const activeProposals = proposals.filter((p) => p.status === 0);
  
  // Calculate total votes cast all time across all proposals
  const totalVotesAllTime = proposals.reduce(
    (acc, p) => acc + p.voteCounts.reduce((vAcc, v) => vAcc + v, 0),
    0
  );

  // Fetch registered members count dynamically
  useEffect(() => {
    const fetchMemberCount = async () => {
      if (!provider) return;
      try {
        const code = await provider.getCode(GaslessDAOConfig.address);
        if (code === "0x" || code === "0x00") {
          console.warn("Home.jsx: GaslessDAO contract not deployed, skipping member count fetch.");
          setMemberCount(0);
          return;
        }

        const contract = new ethers.Contract(
          GaslessDAOConfig.address,
          GaslessDAOConfig.abi,
          provider
        );
        const addedFilter = contract.filters.MemberAdded();
        const removedFilter = contract.filters.MemberRemoved();
        
        const [addedLogs, removedLogs] = await Promise.all([
          queryContractLogs(contract, addedFilter, provider),
          queryContractLogs(contract, removedFilter, provider)
        ]);

        const activeMembers = new Set();
        addedLogs.forEach((log) => {
          if (log.args && log.args[0]) {
            activeMembers.add(log.args[0]);
          }
        });
        removedLogs.forEach((log) => {
          if (log.args && log.args[0]) {
            activeMembers.delete(log.args[0]);
          }
        });
        
        setMemberCount(activeMembers.size);
      } catch (err) {
        console.error("Error loading member count:", err);
      }
    };

    if (isConnected && provider) {
      fetchMemberCount();
    }
  }, [provider, isConnected]);

  // Simulate real-time mock voting activity on the landing screen
  useEffect(() => {
    if (isConnected) return;
    const interval = setInterval(() => {
      setMockVotes((prev) => {
        const next = prev + (Math.random() > 0.4 ? 1 : 0);
        const nextProg = Math.min(100, Math.floor((next / 60) * 100));
        setMockProgress(nextProg);
        return next > 58 ? 32 : next;
      });
    }, 4000);
    return () => clearInterval(interval);
  }, [isConnected]);

  const handleCardClick = (id) => {
    setSelectedProposalId(id);
    setCurrentPage("detail");
  };

  // Filter active proposals by category
  const filteredActiveProposals = activeProposals.filter(
    (p) => selectedCategory === "All" || p.category === selectedCategory
  );

  // 1. LANDING PAGE (Disconnected State)
  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-6 gap-16 max-w-6xl mx-auto">
        
        {/* Main Hero Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center w-full">
          
          {/* Left Column: Title & Mission */}
          <div className="lg:col-span-7 flex flex-col items-start text-left gap-6">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/25 text-teal-400 text-xs font-bold uppercase tracking-wider animate-pulse">
              <Radio className="w-3.5 h-3.5" /> Core Protocol V2 Live
            </div>
            
            <h1 className="text-5xl sm:text-7xl font-black text-white tracking-tight leading-none">
              One-Click. <br />
              Onchain. <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 via-cyan-400 to-indigo-400 text-glow-teal">
                Gasless Voting
              </span>
            </h1>
            
            <div className="w-24 cyber-line my-1"></div>
            
            <p className="text-slate-400 text-base sm:text-lg max-w-xl leading-relaxed">
              Participate in governance without gas. The Universal Gas Framework pays transaction fees using Mock USD, giving you true zero-friction voting directly on Base Sepolia.
            </p>

            <div className="flex flex-wrap gap-4 mt-2">
              <button 
                onClick={connect} 
                disabled={isConnecting}
                className="btn-primary px-8 py-4 text-sm rounded-2xl shadow-teal-500/15 group"
              >
                {isConnecting ? "Connecting Web3..." : "Establish Neural Link"}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
              </button>
            </div>
          </div>

          {/* Right Column: Holographic Terminal Mockup */}
          <div className="lg:col-span-5 w-full relative">
            {/* Background cyber glowing ambient aura */}
            <div className="absolute -inset-1 bg-gradient-to-r from-teal-500 to-indigo-500 rounded-3xl blur-2xl opacity-15 pointer-events-none"></div>
            
            {/* Holographic Panel Card */}
            <div className="glass-panel tech-corners p-6 rounded-3xl border-[#14b8a6]/20 shadow-2xl relative overflow-hidden flex flex-col gap-5">
              <div className="scanner-overlay"></div>
              
              {/* Telemetry Header */}
              <div className="flex items-center justify-between border-b border-white/5 pb-3.5">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-teal-400" />
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                    SYSTEM::PREVIEW_MODULE
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="neural-pulse-dot"></span>
                  <span className="text-[9px] font-mono text-teal-400 uppercase tracking-wider">LIVE DATA</span>
                </div>
              </div>

              {/* Mock Proposal Body */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="cyber-badge-cyan">TECHNICAL</span>
                  <span className="text-[9px] font-bold text-slate-500 tracking-wider">ID: #082</span>
                </div>
                <h3 className="text-lg font-bold text-white tracking-tight">
                  Integrate Base Gas Relayer v3.4
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Upgrading gas execution loops to batch signatures across all allowlisted smart accounts.
                </p>
              </div>

              {/* Interactive Radio Options Demonstration */}
              <div className="flex flex-col gap-2.5 my-2">
                <div className="border border-teal-500/35 bg-teal-500/5 p-3 rounded-xl flex items-center justify-between text-xs text-white">
                  <span className="font-semibold flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full border border-teal-500 flex items-center justify-center">
                      <span className="w-2 h-2 rounded-full bg-teal-400"></span>
                    </span>
                    Option A: Deploy Relayer contract
                  </span>
                  <span className="font-mono text-teal-400 font-bold">78%</span>
                </div>

                <div className="border border-white/5 bg-[#090D1A]/50 p-3 rounded-xl flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full border border-slate-600"></span>
                    Option B: Retain current router
                  </span>
                  <span className="font-mono text-slate-500">22%</span>
                </div>
              </div>

              {/* Progress Gauges */}
              <div className="border-t border-white/5 pt-3.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-500" />
                    Turnout: {mockVotes} / 60 votes (Quorum)
                  </span>
                  <span className="font-mono text-teal-400 font-extrabold">{mockProgress}%</span>
                </div>
                
                <div className="w-full h-1.5 bg-[#04060d] rounded-full overflow-hidden border border-white/5">
                  <div 
                    className="h-full rounded-full bg-gradient-to-r from-teal-400 via-cyan-400 to-indigo-500 shadow-[0_0_8px_rgba(20,184,166,0.4)] transition-all duration-700"
                    style={{ width: `${mockProgress}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-4">
          <div className="glass-panel glass-panel-hover tech-corners p-6 rounded-2xl text-left border-white/5 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
              <Flame className="w-5 h-5 text-teal-400" />
            </div>
            <h3 className="font-bold text-white text-base">Zero Gas Costs</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              No need to bridge or buy ETH for gas. GaslessDAO integrates UGF to settle gas fees in Mock USD.
            </p>
          </div>

          <div className="glass-panel glass-panel-hover tech-corners p-6 rounded-2xl text-left border-white/5 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
            </div>
            <h3 className="font-bold text-white text-base">100% Onchain Safety</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Every proposal, vote, and result calculations is enforced directly at the smart contract level on Base Sepolia.
            </p>
          </div>

          <div className="glass-panel glass-panel-hover tech-corners p-6 rounded-2xl text-left border-white/5 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
              <Vote className="w-5 h-5 text-cyan-400" />
            </div>
            <h3 className="font-bold text-white text-base">One-Click Interface</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Connect your MetaMask, pick your choice, and sign. We handle UGF allowance, quoting, and EVM executions.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 2. DASHBOARD PAGE (Connected State)
  return (
    <div className="max-w-6xl mx-auto py-8 px-6 flex flex-col gap-8">
      
      {/* Global Stats Panel - Cyber HUD Modules */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 glass-panel tech-corners p-6 rounded-3xl border-white/5 shadow-2xl relative overflow-hidden">
        {/* Subtle decorative grid overlay inside stats panel */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(20,184,166,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(20,184,166,0.02)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none"></div>
        
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <FolderKanban className="w-5 h-5 text-indigo-400" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Proposals Created</span>
            <span className="text-3xl font-black text-white text-glow-purple">{proposals.length}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4 sm:border-l sm:border-white/5 sm:pl-6 relative z-10">
          <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center shrink-0">
            <BarChart2 className="w-5 h-5 text-teal-400" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Global Votes Cast</span>
            <span className="text-3xl font-black text-teal-400 text-glow-teal">{totalVotesAllTime}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4 sm:border-l sm:border-white/5 sm:pl-6 relative z-10">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-cyan-400" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">DAO Members</span>
            <span className="text-3xl font-black text-cyan-400 text-glow-cyan">{memberCount}</span>
          </div>
        </div>
      </div>

      {/* Page Header */}
      <div className="flex items-center justify-between gap-4 border-t border-white/5 pt-6">
        <div>
          <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight">Active Proposals</h2>
          <p className="text-xs text-slate-400 mt-1">Cast your gasless vote on active governance items.</p>
        </div>

        <button
          onClick={fetchProposals}
          disabled={loading}
          className="btn-secondary px-3.5 py-3 rounded-xl border-white/5 hover:bg-white/5"
          title="Refresh proposals list"
        >
          <RefreshCw className={`w-4 h-4 text-slate-400 ${loading && "animate-spin text-teal-400"}`} />
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/5 pb-4">
        {["All", "Finance", "Operations", "Membership", "Technical"].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-5 py-2 rounded-xl text-xs font-bold transition-all duration-200 uppercase tracking-wider ${
              selectedCategory === cat
                ? "bg-teal-500/10 text-teal-400 border border-teal-500/30 shadow-[0_0_15px_rgba(20,184,166,0.15)]"
                : "text-slate-400 border border-[#14203a] hover:text-white hover:border-[#14b8a6]/40 bg-[#070b16]/40"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Proposals Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="glass-panel p-6 rounded-2xl h-[280px] flex flex-col justify-between animate-pulse-fast border-white/5">
              <div className="flex flex-col gap-3">
                <div className="h-4 w-12 bg-white/5 rounded-full"></div>
                <div className="h-6 w-3/4 bg-white/5 rounded-lg"></div>
                <div className="h-4 w-1/2 bg-white/5 rounded-lg"></div>
              </div>
              <div className="flex flex-col gap-3">
                <div className="h-1.5 w-full bg-white/5 rounded-full"></div>
                <div className="h-4 w-1/3 bg-white/5 rounded-lg"></div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredActiveProposals.length === 0 ? (
        <div className="glass-panel tech-corners p-12 rounded-3xl text-center border-white/5 flex flex-col items-center gap-4 max-w-xl mx-auto mt-4 w-full animate-pulse-fast">
          <div className="w-12 h-12 rounded-2xl bg-slate-500/10 border border-slate-500/20 flex items-center justify-center">
            <Vote className="w-6 h-6 text-slate-500" />
          </div>
          <div>
            <h3 className="font-bold text-white text-lg">No Active Proposals</h3>
            <p className="text-sm text-slate-400 mt-2">
              There are no {selectedCategory !== "All" && `${selectedCategory} `}proposals currently accepting votes.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredActiveProposals.map((proposal) => (
            <ProposalCard 
              key={proposal.proposalId}
              proposal={proposal}
              onClick={() => handleCardClick(proposal.proposalId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}


