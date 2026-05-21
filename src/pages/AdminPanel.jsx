import React, { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { formatAddress } from "../utils/formatAddress";
import GaslessDAOConfig from "../contracts/GaslessDAO.json";
import { queryContractLogs } from "../utils/logQuerier";
import { Plus, Trash2, Users, Upload, FileSpreadsheet, UserPlus, Loader2, Check, AlertCircle, Cpu, Calendar, ShieldAlert } from "lucide-react";

export default function AdminPanel({
  provider,
  signer,
  isAdmin,
  createProposal,
  addMember,
  addMembers,
  removeMember
}) {
  // Navigation inside Admin Panel
  const [activeTab, setActiveTab] = useState("create"); // create | members

  // State: Create Proposal Form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Technical");
  const [options, setOptions] = useState(["", ""]); // start with 2 empty options
  const [deadline, setDeadline] = useState("");
  const [quorum, setQuorum] = useState("");
  
  const [submittingProposal, setSubmittingProposal] = useState(false);
  const [proposalSuccess, setProposalSuccess] = useState(false);
  const [proposalError, setProposalError] = useState(null);

  // State: Members management
  const [singleMemberAddress, setSingleMemberAddress] = useState("");
  const [membersList, setMembersList] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [submittingMemberAction, setSubmittingMemberAction] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [csvAddresses, setCsvAddresses] = useState([]);
  
  const [memberSuccessMessage, setMemberSuccessMessage] = useState("");
  const [memberErrorMessage, setMemberErrorMessage] = useState("");

  // 1. Fetch Allowlisted Members from On-chain Events
  const loadMembers = useCallback(async () => {
    if (!provider) return;
    setLoadingMembers(true);
    setMemberErrorMessage("");
    try {
      const code = await provider.getCode(GaslessDAOConfig.address);
      if (code === "0x" || code === "0x00") {
        setMembersList([]);
        setMemberErrorMessage("GaslessDAO contract is not deployed on this network.");
        setLoadingMembers(false);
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

      setMembersList(Array.from(activeMembers));
    } catch (err) {
      console.error("Error loading members from events:", err);
      setMemberErrorMessage("Failed to load allowlisted members from logs.");
    } finally {
      setLoadingMembers(false);
    }
  }, [provider]);

  useEffect(() => {
    if (activeTab === "members" && provider) {
      loadMembers();
    }
  }, [activeTab, provider, loadMembers]);

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto py-16 px-6 text-center">
        <div className="glass-panel tech-corners p-8 rounded-3xl border-rose-500/20 shadow-2xl flex flex-col items-center gap-4">
          <ShieldAlert className="w-12 h-12 text-rose-500 animate-pulse" />
          <h2 className="text-xl font-bold text-white">Access Denied</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            This dashboard is restricted to GaslessDAO administrators. Connect an administrator wallet to access these controls.
          </p>
        </div>
      </div>
    );
  }

  // 2. Options list management
  const handleAddOptionField = () => {
    if (options.length < 5) {
      setOptions([...options, ""]);
    }
  };

  const handleRemoveOptionField = (index) => {
    if (options.length > 2) {
      const copy = [...options];
      copy.splice(index, 1);
      setOptions(copy);
    }
  };

  const handleOptionChange = (value, index) => {
    const copy = [...options];
    copy[index] = value;
    setOptions(copy);
  };

  // 3. Create Proposal Submit
  const handleCreateProposalSubmit = async (e) => {
    e.preventDefault();
    setProposalError(null);
    setProposalSuccess(false);

    // Validations
    if (!title.trim() || title.length > 100) {
      setProposalError("Title is required and must be under 100 characters.");
      return;
    }
    if (!description.trim()) {
      setProposalError("Proposal description is required.");
      return;
    }
    const cleanOptions = options.map((o) => o.trim()).filter((o) => o !== "");
    if (cleanOptions.length < 2 || cleanOptions.length > 5) {
      setProposalError("Please provide between 2 and 5 options.");
      return;
    }
    const deadlineTimestamp = Math.floor(new Date(deadline).getTime() / 1000);
    const minFuture = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
    if (isNaN(deadlineTimestamp) || deadlineTimestamp < minFuture) {
      setProposalError("Deadline must be at least 1 hour in the future.");
      return;
    }
    const qNum = parseInt(quorum);
    if (isNaN(qNum) || qNum <= 0) {
      setProposalError("Quorum must be a positive integer.");
      return;
    }

    setSubmittingProposal(true);
    try {
      await createProposal(title, description, category, cleanOptions, deadlineTimestamp, qNum);
      setProposalSuccess(true);
      // Reset form
      setTitle("");
      setDescription("");
      setCategory("Technical");
      setOptions(["", ""]);
      setDeadline("");
      setQuorum("");
    } catch (err) {
      console.error(err);
      setProposalError(err.reason || err.message || "Smart contract transaction failed.");
    } finally {
      setSubmittingProposal(false);
    }
  };

  // 4. Add Member Action
  const handleAddMemberSubmit = async (e) => {
    e.preventDefault();
    setMemberErrorMessage("");
    setMemberSuccessMessage("");

    if (!ethers.isAddress(singleMemberAddress)) {
      setMemberErrorMessage("Please enter a valid Ethereum address.");
      return;
    }

    setSubmittingMemberAction(true);
    try {
      await addMember(singleMemberAddress);
      setMemberSuccessMessage(`Successfully added member ${singleMemberAddress}`);
      setSingleMemberAddress("");
      loadMembers();
    } catch (err) {
      console.error(err);
      setMemberErrorMessage(err.reason || err.message || "Failed to add member on-chain.");
    } finally {
      setSubmittingMemberAction(false);
    }
  };

  // 5. Remove Member Action
  const handleRemoveMemberClick = async (addressToRemove) => {
    setMemberErrorMessage("");
    setMemberSuccessMessage("");
    setSubmittingMemberAction(true);
    try {
      await removeMember(addressToRemove);
      setMemberSuccessMessage(`Successfully removed member ${addressToRemove}`);
      loadMembers();
    } catch (err) {
      console.error(err);
      setMemberErrorMessage(err.reason || err.message || "Failed to remove member on-chain.");
    } finally {
      setSubmittingMemberAction(false);
    }
  };

  // 6. CSV Bulk Upload Parsing
  const handleCsvChange = (e) => {
    setMemberErrorMessage("");
    setMemberSuccessMessage("");
    const file = e.target.files[0];
    if (!file) return;

    setCsvFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      // Extract valid address patterns
      const regex = /0x[a-fA-F0-9]{40}/g;
      const foundAddresses = text.match(regex) || [];
      // Remove duplicates
      const uniqueAddresses = Array.from(new Set(foundAddresses));
      
      if (uniqueAddresses.length === 0) {
        setMemberErrorMessage("No valid Ethereum addresses found in the CSV.");
        setCsvAddresses([]);
        return;
      }
      
      if (uniqueAddresses.length > 500) {
        setMemberErrorMessage("CSV exceeds maximum batch limit of 500 addresses.");
        setCsvAddresses([]);
        return;
      }

      setCsvAddresses(uniqueAddresses);
    };
    reader.readAsText(file);
  };

  // 7. Bulk Submit
  const handleBulkSubmit = async () => {
    setMemberErrorMessage("");
    setMemberSuccessMessage("");
    if (csvAddresses.length === 0) return;

    setSubmittingMemberAction(true);
    try {
      await addMembers(csvAddresses);
      setMemberSuccessMessage(`Successfully added ${csvAddresses.length} members in batch.`);
      setCsvFile(null);
      setCsvAddresses([]);
      loadMembers();
    } catch (err) {
      console.error(err);
      setMemberErrorMessage(err.reason || err.message || "Batch on-chain upload failed.");
    } finally {
      setSubmittingMemberAction(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-6 flex flex-col gap-6">
      {/* Header tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-white">Admin Console</h2>
          <p className="text-sm text-slate-400 mt-1">DAO creation and membership management on Base Sepolia.</p>
        </div>

        <div className="flex bg-[#070b16]/80 border border-[#1e2d4a] rounded-xl p-1 shrink-0 glass-panel">
          <button
            onClick={() => setActiveTab("create")}
            className={`px-4 py-2 rounded-lg text-xs font-bold tracking-wider uppercase transition-all duration-300 ${
              activeTab === "create" 
                ? "bg-gradient-to-r from-teal-500 to-cyan-500 text-black font-extrabold shadow-lg shadow-teal-500/20" 
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            Create Proposal
          </button>
          <button
            onClick={() => setActiveTab("members")}
            className={`px-4 py-2 rounded-lg text-xs font-bold tracking-wider uppercase transition-all duration-300 ${
              activeTab === "members" 
                ? "bg-gradient-to-r from-teal-500 to-cyan-500 text-black font-extrabold shadow-lg shadow-teal-500/20" 
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            Manage Members
          </button>
        </div>
      </div>

      {/* Content tabs */}
      {activeTab === "create" ? (
        /* TAB 1: CREATE PROPOSAL */
        <div className="glass-panel tech-corners p-8 rounded-3xl border-white/5 shadow-2xl max-w-3xl mx-auto w-full">
          <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
            <Cpu className="w-5 h-5 text-teal-400 animate-pulse" />
            Launch New Proposal
          </h3>

          <form onSubmit={handleCreateProposalSubmit} className="flex flex-col gap-5">
            {/* Title */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Proposal Title (Max 100 characters)
              </label>
              <input
                type="text"
                placeholder="e.g. Funding for Liquidity Pools V2"
                maxLength={100}
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="form-input"
              />
            </div>

            {/* Category */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Proposal Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="form-input bg-[#060a16] text-white border-[#1e2d4a] cursor-pointer"
              >
                <option value="Finance">Finance</option>
                <option value="Operations">Operations</option>
                <option value="Membership">Membership</option>
                <option value="Technical">Technical</option>
              </select>
            </div>

            {/* Description */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Detailed Description (Markdown Supported)
              </label>
              <textarea
                placeholder="Provide detailed description of the proposal and funding details..."
                rows={5}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="form-input font-mono text-sm leading-relaxed"
              />
            </div>

            {/* Dynamic Options List */}
            <div className="flex flex-col gap-3">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Voting Options (2 to 5 options. "Abstain" is appended automatically)
              </label>
              
              <div className="flex flex-col gap-2.5">
                {options.map((option, index) => (
                  <div key={index} className="flex items-center gap-2.5 animate-pulse-fast">
                    <input
                      type="text"
                      placeholder={`Option #${index + 1} text`}
                      required
                      value={option}
                      onChange={(e) => handleOptionChange(e.target.value, index)}
                      className="form-input flex-grow"
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOptionField(index)}
                        className="p-3 bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/15 hover:border-rose-500/30 text-rose-400 rounded-xl transition-all duration-200"
                        title="Remove option"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {options.length < 5 && (
                <button
                  type="button"
                  onClick={handleAddOptionField}
                  className="btn-secondary self-start py-2 text-xs border-dashed"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Option Field
                </button>
              )}
            </div>

            {/* Row: Deadline & Quorum */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  Voting Deadline Date/Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="form-input text-slate-300 cursor-pointer"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-slate-500" />
                  Quorum Threshold (Votes required)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 50"
                  required
                  min={1}
                  value={quorum}
                  onChange={(e) => setQuorum(e.target.value)}
                  className="form-input"
                />
              </div>
            </div>

            {/* Error / Success Alert Box */}
            {proposalError && (
              <div className="bg-rose-500/5 border border-rose-500/10 p-4 rounded-xl flex items-start gap-3 text-xs text-rose-400 font-mono">
                <AlertCircle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" />
                <div>
                  <span className="text-rose-500 font-bold block mb-1 uppercase">[TRANSACTION_FAILURE]</span>
                  <span>{proposalError}</span>
                </div>
              </div>
            )}

            {proposalSuccess && (
              <div className="bg-emerald-500/5 border border-emerald-500/15 p-4 rounded-xl flex items-center gap-3 text-xs text-emerald-400">
                <Check className="w-5 h-5 shrink-0 text-emerald-400" />
                <span>Governance proposal launched successfully on-chain!</span>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={submittingProposal}
              className="btn-primary w-full py-3.5 text-base rounded-2xl disabled:opacity-40 disabled:scale-100 mt-2"
            >
              {submittingProposal ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Broadcasting Tx to Base Sepolia...
                </>
              ) : (
                "Launch On-Chain Proposal"
              )}
            </button>
          </form>
        </div>
      ) : (
        /* TAB 2: MANAGE MEMBERS ALLOWLIST */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Controls: Left Panel */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {/* Action 1: Add single member */}
            <div className="glass-panel p-6 rounded-3xl border-white/5 shadow-xl">
              <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-teal-400" />
                Add Single Member
              </h3>
              
              <form onSubmit={handleAddMemberSubmit} className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="e.g. 0x0000..."
                  value={singleMemberAddress}
                  onChange={(e) => setSingleMemberAddress(e.target.value)}
                  className="form-input"
                  required
                />
                <button
                  type="submit"
                  disabled={submittingMemberAction}
                  className="btn-primary shrink-0 py-3 rounded-xl px-5"
                >
                  {submittingMemberAction ? <Loader2 className="w-4 h-4 animate-spin" /> : "Add Address"}
                </button>
              </form>
            </div>

            {/* Action 2: Bulk CSV Upload */}
            <div className="glass-panel p-6 rounded-3xl border-white/5 shadow-xl flex flex-col gap-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-cyan-400" />
                Bulk Allowlist Upload
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Upload a CSV file containing wallet addresses (one per line, up to 500 total). This will batch addition into a single on-chain transaction.
              </p>

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-center border-2 border-dashed border-[#1e2d4a] hover:border-teal-500/50 rounded-2xl p-6 bg-[#060a16] transition-all cursor-pointer relative overflow-hidden group">
                  {csvFile && <div className="scanner-overlay"></div>}
                  
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleCsvChange}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  />
                  <div className="flex flex-col items-center gap-2 text-center relative z-0">
                    <Upload className="w-6 h-6 text-slate-500 group-hover:text-teal-400 transition-colors" />
                    <span className="text-xs font-bold text-slate-300">
                      {csvFile ? csvFile.name : "Select or drag CSV allowlist file"}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      CSV format: 0xAddress1, 0xAddress2 (one per line)
                    </span>
                  </div>
                </div>

                {csvAddresses.length > 0 && (
                  <div className="flex items-center justify-between bg-teal-500/5 border border-teal-500/10 rounded-xl px-4 py-3 text-xs text-teal-400">
                    <span className="font-semibold font-mono">Parsed {csvAddresses.length} unique addresses</span>
                    <button
                      type="button"
                      onClick={handleBulkSubmit}
                      disabled={submittingMemberAction}
                      className="btn-primary py-1.5 px-3 text-[10px] rounded-lg shadow-none"
                    >
                      {submittingMemberAction ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        "Upload Batch"
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Error / Success box */}
            {memberErrorMessage && (
              <div className="bg-rose-500/5 border border-rose-500/10 p-4 rounded-xl flex items-start gap-3 text-xs text-rose-400 font-mono">
                <AlertCircle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" />
                <div>
                  <span className="text-rose-500 font-bold block mb-1 uppercase">[ERROR_LOG]</span>
                  <span>{memberErrorMessage}</span>
                </div>
              </div>
            )}
            {memberSuccessMessage && (
              <div className="bg-emerald-500/5 border border-emerald-500/15 p-4 rounded-xl flex items-center gap-3 text-xs text-emerald-400">
                <Check className="w-5 h-5 shrink-0 text-emerald-400" />
                <span>{memberSuccessMessage}</span>
              </div>
            )}
          </div>

          {/* Members List Panel: Right Side */}
          <div className="glass-panel tech-corners p-6 rounded-3xl border-white/5 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-500" />
                Allowlisted ({membersList.length})
              </h3>
            </div>

            <div className="w-full h-px bg-white/5"></div>

            {loadingMembers ? (
              <div className="flex items-center justify-center gap-2 py-8">
                <Loader2 className="w-4 h-4 text-teal-400 animate-spin" />
                <span className="text-xs text-slate-500 font-semibold">Loading logs...</span>
              </div>
            ) : membersList.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">No member addresses found on-chain.</p>
            ) : (
              <div className="flex flex-col gap-2 max-h-[350px] overflow-y-auto pr-1">
                {membersList.map((addr) => (
                  <div 
                    key={addr}
                    className="flex items-center justify-between gap-3 p-2 bg-[#060a16] border border-[#1e2d4a] rounded-xl hover:border-teal-500/30 transition-all duration-200"
                  >
                    <span className="text-xs font-mono text-slate-300 select-all">
                      {formatAddress(addr)}
                    </span>
                    <button
                      onClick={() => handleRemoveMemberClick(addr)}
                      disabled={submittingMemberAction}
                      className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-500/5 rounded-lg transition-colors"
                      title="Remove member from allowlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

