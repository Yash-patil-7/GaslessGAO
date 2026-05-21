import React, { useState, useEffect } from "react";
import { Clock, Coins, ShieldCheck, Check, Loader2, ExternalLink, AlertCircle, ThumbsUp, X, Download } from "lucide-react";

export default function VoteModal({
  isOpen,
  onClose,
  optionText,
  optionIndex,
  proposalId,
  ugfHook,
  address
}) {
  const { quote, status, statusMessage, txHash, error, submitVote, resetState, getQuote } = ugfHook;
  const [quoteSecondsLeft, setQuoteSecondsLeft] = useState(0);

  // Quote Expiry Timer
  useEffect(() => {
    if (!quote || status !== "awaiting_confirmation") return;

    const updateTimer = () => {
      const remaining = Math.max(0, Math.floor((quote.expires_at * 1000 - Date.now()) / 1000));
      setQuoteSecondsLeft(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [quote, status]);

  if (!isOpen) return null;

  const handleClose = () => {
    resetState();
    onClose();
  };

  const getModalContent = () => {
    switch (status) {
      case "quoting":
        return (
          <div className="flex flex-col items-center justify-center py-10 gap-4 text-center">
            <Loader2 className="w-10 h-10 text-teal-400 animate-spin" />
            <div>
              <p className="font-bold text-white text-lg">Fetching Gas Quote</p>
              <p className="text-sm text-slate-400 mt-1">{statusMessage || "Estimating network fees..."}</p>
            </div>
          </div>
        );

      case "awaiting_confirmation":
        return (
          <div className="flex flex-col gap-6">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                Confirm Selection
              </span>
              <p className="text-white text-lg font-extrabold">
                Vote <span className="text-teal-400">"{optionText}"</span>
              </p>
            </div>

            {/* UGF Fee Card */}
            {quote && (
              <div className="bg-[#090D1A] border border-[#1E293B] rounded-2xl p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Coins className="w-5 h-5 text-teal-400" />
                    <span className="text-sm font-semibold text-slate-300">Gas Cost (Mock USD)</span>
                  </div>
                  <span className="text-lg font-black text-white">
                    {parseFloat(quote.payment_amount / 1e6).toFixed(4)} MUSD
                  </span>
                </div>
                
                <div className="w-full h-px bg-white/5"></div>
                
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    Quote expires in:
                  </span>
                  <span className={`font-bold ${quoteSecondsLeft < 10 ? "text-rose-400 animate-pulse" : "text-teal-400"}`}>
                    {quoteSecondsLeft}s
                  </span>
                </div>
              </div>
            )}

            {/* UGF Benefit explanation */}
            <div className="flex items-start gap-3 bg-teal-500/5 border border-teal-500/10 rounded-2xl p-4">
              <ShieldCheck className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-300 leading-relaxed">
                <strong className="text-white">Gasless transaction enabled.</strong> Your vote is sponsored by the Universal Gas Framework (UGF). The transaction fee is paid in Mock USD directly from your balance; no ether (ETH) is required.
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-3 border-t border-white/5">
              <button 
                onClick={handleClose} 
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button 
                onClick={() => submitVote(proposalId, optionIndex)} 
                className="btn-primary flex-1"
              >
                <ThumbsUp className="w-4 h-4" />
                Submit Vote
              </button>
            </div>
          </div>
        );

      case "submitting":
      case "pending":
        return (
          <div className="flex flex-col gap-6 py-4">
            <div className="flex items-center gap-3 justify-center text-center">
              <Loader2 className="w-6 h-6 text-teal-400 animate-spin" />
              <span className="font-bold text-white text-lg">Processing Transaction</span>
            </div>

            {/* Status Steps */}
            <div className="flex flex-col gap-4 bg-[#090D1A] border border-[#1E293B] rounded-2xl p-5 text-sm">
              <p className="text-slate-300 font-semibold mb-2">{statusMessage || "Please sign transaction in your wallet..."}</p>
              
              {/* Fake stepper list */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    statusMessage.includes("checking") || statusMessage.includes("Authorizing") || statusMessage.includes("Waiting for authorization")
                      ? "bg-teal-500 text-black animate-pulse"
                      : statusMessage.includes("Signing") || statusMessage.includes("Submitting vote")
                      ? "bg-teal-500/20 text-teal-400 border border-teal-500/20"
                      : "bg-[#1E293B] text-slate-500"
                  }`}>
                    1
                  </div>
                  <span className="text-slate-300">Authorize UGF allowance (if required)</span>
                </div>
                
                <div className="flex items-center gap-2.5">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    statusMessage.includes("Signing gas payment")
                      ? "bg-teal-500 text-black animate-pulse"
                      : statusMessage.includes("Submitting vote")
                      ? "bg-teal-500/20 text-teal-400 border border-teal-500/20"
                      : "bg-[#1E293B] text-slate-500"
                  }`}>
                    2
                  </div>
                  <span className="text-slate-300">Sign gas fee payment (x402 signature)</span>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    statusMessage.includes("Submitting vote")
                      ? "bg-teal-500 text-black animate-pulse"
                      : "bg-[#1E293B] text-slate-500"
                  }`}>
                    3
                  </div>
                  <span className="text-slate-300">Submit and execute vote on-chain</span>
                </div>
              </div>
            </div>
          </div>
        );

      case "confirmed":
        const shortAddr = address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "Unknown";
        const shortHash = txHash ? `${txHash.slice(0, 10)}…${txHash.slice(-6)}` : "—";
        const ugfScanUrl = txHash ? `https://sepolia.ugfscan.com/tx/${txHash}` : "#";
        const baseScanUrl = txHash ? `https://sepolia.basescan.org/tx/${txHash}` : "#";

        const handleDownloadReceipt = () => {
          const svgContent = `
<svg xmlns="http://www.w3.org/2000/svg" width="440" height="320" viewBox="0 0 440 320">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0A0E1A"/>
      <stop offset="100%" stop-color="#0E1528"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#14b8a6"/>
      <stop offset="100%" stop-color="#06b6d4"/>
    </linearGradient>
  </defs>
  <rect width="440" height="320" rx="24" fill="url(#bg)" stroke="#1E293B" stroke-width="1"/>
  <rect x="20" y="20" width="400" height="4" rx="2" fill="url(#accent)"/>
  <text x="30" y="56" font-family="monospace" font-size="11" fill="#64748b" font-weight="bold">GASLESSDAO — VOTE RECEIPT</text>
  <text x="30" y="80" font-family="sans-serif" font-size="9" fill="#475569">Proposal #${proposalId}</text>
  <line x1="30" y1="95" x2="410" y2="95" stroke="#1E293B" stroke-width="1"/>
  <text x="30" y="120" font-family="monospace" font-size="10" fill="#94a3b8">Voter</text>
  <text x="130" y="120" font-family="monospace" font-size="11" fill="#e2e8f0">${address || "N/A"}</text>
  <text x="30" y="150" font-family="monospace" font-size="10" fill="#94a3b8">Selection</text>
  <text x="130" y="150" font-family="monospace" font-size="11" fill="#14b8a6" font-weight="bold">${optionText || "N/A"}</text>
  <text x="30" y="180" font-family="monospace" font-size="10" fill="#94a3b8">Tx Hash</text>
  <text x="130" y="180" font-family="monospace" font-size="9" fill="#e2e8f0">${txHash || "N/A"}</text>
  <text x="30" y="210" font-family="monospace" font-size="10" fill="#94a3b8">Network</text>
  <text x="130" y="210" font-family="monospace" font-size="11" fill="#e2e8f0">Base Sepolia (84532)</text>
  <text x="30" y="240" font-family="monospace" font-size="10" fill="#94a3b8">Gas Method</text>
  <text x="130" y="240" font-family="monospace" font-size="11" fill="#14b8a6">UGF (Gasless via Mock USD)</text>
  <line x1="30" y1="260" x2="410" y2="260" stroke="#1E293B" stroke-width="1" stroke-dasharray="4 4"/>
  <text x="30" y="285" font-family="monospace" font-size="8" fill="#475569">Verified on-chain · ${new Date().toISOString().slice(0, 19)}Z</text>
  <text x="30" y="300" font-family="monospace" font-size="8" fill="#334155">basescan.org · ugfscan.com</text>
</svg>`.trim();
          const blob = new Blob([svgContent], { type: "image/svg+xml" });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = `gaslessdao-receipt-proposal-${proposalId}.svg`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        };

        return (
          <div className="flex flex-col items-center text-center gap-5 py-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shadow-lg shadow-emerald-500/5 animate-bounce">
              <Check className="w-8 h-8 text-emerald-400" />
            </div>

            <div>
              <h3 className="font-extrabold text-white text-xl">Vote Submitted!</h3>
              <p className="text-sm text-slate-400 mt-1">Your gasless vote has been recorded on-chain.</p>
            </div>

            {/* Receipt Ticket Card */}
            <div className="w-full bg-[#090D1A] border border-[#1E293B] rounded-2xl p-5 text-left flex flex-col gap-3">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-white/5 pb-2">
                Vote Receipt
              </span>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Wallet</span>
                <span className="font-mono text-slate-300">{shortAddr}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Selection</span>
                <span className="font-bold text-teal-400">{optionText}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Tx Hash</span>
                <span className="font-mono text-slate-300">{shortHash}</span>
              </div>
              <div className="w-full h-px bg-white/5"></div>
              <div className="flex items-center gap-2 justify-center">
                <a
                  href={baseScanUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
                >
                  BaseScan <ExternalLink className="w-2.5 h-2.5" />
                </a>
                <span className="text-slate-600 text-[10px]">|</span>
                <a
                  href={ugfScanUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] text-teal-400 hover:text-teal-300 font-semibold flex items-center gap-1"
                >
                  UGF Scan <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 w-full">
              <button
                onClick={handleDownloadReceipt}
                className="btn-secondary flex-1 py-2.5 text-xs rounded-xl inline-flex items-center justify-center gap-1.5 border-teal-500/20 text-teal-400 hover:bg-teal-500/5"
              >
                <Download className="w-3.5 h-3.5" />
                Download Receipt
              </button>
              <button onClick={handleClose} className="btn-primary flex-1 py-2.5 text-xs rounded-xl">
                Done
              </button>
            </div>
          </div>
        );

      case "error":
        const isFaucetError = error.includes("Faucet") || error.includes("balance");
        return (
          <div className="flex flex-col gap-6">
            <div className="flex items-start gap-3 bg-rose-500/5 border border-rose-500/15 rounded-2xl p-4">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-white">Transaction Failed</p>
                <p className="text-xs text-slate-300 leading-relaxed mt-1">{error}</p>
              </div>
            </div>

            {isFaucetError && (
              <div className="flex flex-col gap-2 p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl text-xs text-slate-300">
                <p className="font-semibold text-white">Need Mock USD?</p>
                <p>Since this transaction consumes Mock USD for gas costs, you need a positive balance to vote.</p>
                <a 
                  href="https://universalgasframework.com/faucets" 
                  target="_blank" 
                  rel="noreferrer"
                  className="text-blue-400 hover:text-blue-300 font-bold flex items-center gap-1 mt-1.5 self-start"
                >
                  Visit UGF Mock USD Faucet
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 pt-3 border-t border-white/5">
              <button 
                onClick={handleClose} 
                className="btn-secondary flex-1"
              >
                Close
              </button>
              <button 
                onClick={() => getQuote(proposalId, optionIndex)} 
                className="btn-primary flex-1"
              >
                Retry
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div 
        onClick={status === "submitting" || status === "pending" ? undefined : handleClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
      ></div>

      {/* Modal Dialog */}
      <div className="relative glass-panel w-full max-w-md rounded-3xl p-6 shadow-2xl border-white/10 animate-in zoom-in-95 duration-250 z-10 overflow-hidden">
        {/* Close Button */}
        {status !== "submitting" && status !== "pending" && (
          <button 
            onClick={handleClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        
        {getModalContent()}
      </div>
    </div>
  );
}
