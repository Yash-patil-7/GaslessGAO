import React, { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import StatusToast from "./components/StatusToast";
import Home from "./pages/Home";
import ProposalDetail from "./pages/ProposalDetail";
import AdminPanel from "./pages/AdminPanel";
import Results from "./pages/Results";
import Profile from "./pages/Profile";

import { useWallet } from "./hooks/useWallet";
import { useProposals } from "./hooks/useProposals";

export default function App() {
  const [currentPage, setCurrentPage] = useState("home");
  const [selectedProposalId, setSelectedProposalId] = useState(null);
  const [toast, setToast] = useState({ message: "", type: "info" });

  const wallet = useWallet();
  const proposalsHook = useProposals(wallet.provider, wallet.signer);

  // Sync wallet connection error messages to toast notifications
  useEffect(() => {
    if (wallet.error) {
      setToast({ message: wallet.error, type: "error" });
    }
  }, [wallet.error]);

  // Sync proposals errors to toast
  useEffect(() => {
    if (proposalsHook.error) {
      setToast({ message: proposalsHook.error, type: "error" });
    }
  }, [proposalsHook.error]);

  const showToast = (message, type = "info") => {
    setToast({ message, type });
  };

  const closeToast = () => {
    setToast({ message: "", type: "info" });
  };

  const renderPage = () => {
    switch (currentPage) {
      case "home":
        return (
          <Home
            isConnected={wallet.isConnected}
            isConnecting={wallet.isConnecting}
            connect={wallet.connect}
            proposals={proposalsHook.proposals}
            loading={proposalsHook.loading}
            fetchProposals={proposalsHook.fetchProposals}
            setCurrentPage={setCurrentPage}
            setSelectedProposalId={setSelectedProposalId}
            provider={wallet.provider}
            isLocalDev={wallet.isLocalDev}
          />
        );
      case "detail":
        return (
          <ProposalDetail
            proposalId={selectedProposalId}
            provider={wallet.provider}
            signer={wallet.signer}
            address={wallet.address}
            isConnected={wallet.isConnected}
            isMember={wallet.isMember}
            isAdmin={wallet.isAdmin}
            proposals={proposalsHook.proposals}
            fetchProposals={proposalsHook.fetchProposals}
            editProposal={proposalsHook.editProposal}
            setCurrentPage={setCurrentPage}
            isLocalDev={wallet.isLocalDev}
          />
        );
      case "admin":
        return (
          <AdminPanel
            provider={wallet.provider}
            signer={wallet.signer}
            isAdmin={wallet.isAdmin}
            createProposal={proposalsHook.createProposal}
            addMember={proposalsHook.addMember}
            addMembers={proposalsHook.addMembers}
            removeMember={proposalsHook.removeMember}
          />
        );
      case "results":
        return (
          <Results
            proposals={proposalsHook.proposals}
            isConnected={wallet.isConnected}
            isAdmin={wallet.isAdmin}
            closeProposal={proposalsHook.closeProposal}
            loading={proposalsHook.loading}
            fetchProposals={proposalsHook.fetchProposals}
            setCurrentPage={setCurrentPage}
            setSelectedProposalId={setSelectedProposalId}
          />
        );
      case "profile":
        return (
          <Profile
            address={wallet.address}
            isConnected={wallet.isConnected}
            mockUSDBalance={wallet.mockUSDBalance}
            isAdmin={wallet.isAdmin}
            isMember={wallet.isMember}
            proposals={proposalsHook.proposals}
            provider={wallet.provider}
          />
        );
      default:
        return (
          <div className="text-center py-12">
            <h2 className="text-xl font-bold text-white">Page Not Found</h2>
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Sticky Top Header */}
      <Navbar
        address={wallet.address}
        isConnected={wallet.isConnected}
        isConnecting={wallet.isConnecting}
        mockUSDBalance={wallet.mockUSDBalance}
        isAdmin={wallet.isAdmin}
        connect={wallet.connect}
        disconnect={wallet.disconnect}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
      />

      {/* Main Page Area */}
      <main className="flex-1 pb-16">
        {renderPage()}
      </main>

      {/* Footer */}
      <footer className="w-full py-6 border-t border-white/5 bg-[#070A13] text-center text-xs text-slate-500 font-semibold tracking-wide">
        GaslessDAO Onchain Governance © {new Date().getFullYear()} — Powered by Universal Gas Framework (UGF) on Base Sepolia.
      </footer>

      {/* Global Notification Toast */}
      <StatusToast
        message={toast.message}
        type={toast.type}
        onClose={closeToast}
      />
    </div>
  );
}
