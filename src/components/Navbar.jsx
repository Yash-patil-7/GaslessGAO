import React from "react";
import { formatAddress } from "../utils/formatAddress";
import { Vote, User, ShieldAlert, History, Wallet, LogOut } from "lucide-react";

export default function Navbar({ 
  address, 
  isConnected, 
  isConnecting, 
  mockUSDBalance, 
  isAdmin, 
  connect, 
  disconnect,
  currentPage,
  setCurrentPage
}) {
  return (
    <nav className="sticky top-0 z-50 glass-panel border-b border-[#14b8a6]/20 px-6 py-4 flex items-center justify-between shadow-[0_10px_30px_-15px_rgba(0,0,0,0.8),0_0_20px_rgba(20,184,166,0.05)]">
      {/* Brand logo */}
      <div 
        onClick={() => setCurrentPage("home")} 
        className="flex items-center gap-3 cursor-pointer group"
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500 via-cyan-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-teal-500/20 group-hover:shadow-teal-500/40 group-hover:scale-105 transition-all duration-300">
          <Vote className="w-5 h-5 text-white" />
        </div>
        <div>
          <span className="font-extrabold text-xl tracking-tight text-white group-hover:text-teal-400 group-hover:text-glow-teal transition-all duration-300">
            Gasless<span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-cyan-400">DAO</span>
          </span>
          <span className="block text-[10px] text-slate-500 tracking-widest uppercase font-bold">
            Onchain Governance
          </span>
        </div>
      </div>

      {/* Navigation links */}
      {isConnected && (
        <div className="hidden md:flex items-center gap-1.5 bg-[#070b16]/60 border border-[#14203a] p-1 rounded-2xl">
          <button
            onClick={() => setCurrentPage("home")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 flex items-center gap-2 ${
              currentPage === "home"
                ? "bg-teal-500/10 text-teal-400 border border-teal-500/30 shadow-[0_0_15px_rgba(20,184,166,0.15)]"
                : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <Vote className="w-3.5 h-3.5" />
            Proposals
          </button>

          <button
            onClick={() => setCurrentPage("results")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 flex items-center gap-2 ${
              currentPage === "results"
                ? "bg-teal-500/10 text-teal-400 border border-teal-500/30 shadow-[0_0_15px_rgba(20,184,166,0.15)]"
                : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Archives
          </button>

          <button
            onClick={() => setCurrentPage("profile")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 flex items-center gap-2 ${
              currentPage === "profile"
                ? "bg-teal-500/10 text-teal-400 border border-teal-500/30 shadow-[0_0_15px_rgba(20,184,166,0.15)]"
                : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Profile
          </button>

          {isAdmin && (
            <button
              onClick={() => setCurrentPage("admin")}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 flex items-center gap-2 ${
                currentPage === "admin"
                  ? "bg-purple-500/10 text-purple-400 border border-purple-500/30 shadow-[0_0_15px_rgba(139,92,246,0.15)]"
                  : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Admin
            </button>
          )}
        </div>
      )}

      {/* Wallet Controls */}
      <div className="flex items-center gap-4">
        {isConnected ? (
          <div className="flex items-center gap-3 bg-[#050812] border border-[#14203a] rounded-2xl p-1.5 pl-3.5 shadow-inner">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-[9px] text-slate-500 font-extrabold uppercase tracking-widest">
                Gas Faucet Coin
              </span>
              <span className="text-xs font-black text-teal-400 text-glow-teal">
                {parseFloat(mockUSDBalance).toFixed(2)} MUSD
              </span>
            </div>

            <div className="w-px h-6 bg-[#14203a] hidden sm:block"></div>

            <div className="flex items-center gap-2.5">
              <div className="px-3.5 py-2 rounded-xl bg-[#090e1a] border border-[#1e2d4a] text-xs font-mono font-bold text-slate-300 flex items-center gap-2">
                <span className="neural-pulse-dot" />
                {formatAddress(address)}
              </div>
              
              <button
                onClick={disconnect}
                title="Disconnect Wallet"
                className="p-2 rounded-xl hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 border border-transparent hover:border-rose-500/20 transition-all duration-200"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={connect}
            disabled={isConnecting}
            className="btn-primary"
          >
            <Wallet className="w-4 h-4" />
            {isConnecting ? "Connecting Link..." : "Establish Neural Link"}
          </button>
        )}
      </div>
    </nav>
  );
}
