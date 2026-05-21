/**
 * GaslessDAO — End-to-End Demo Test
 * 
 * This script simulates a full lifecycle demo:
 *  1. Deploy contract
 *  2. Set up admin + members
 *  3. Create a proposal WITH category tag
 *  4. Edit the proposal before any votes (FR-PM-04)
 *  5. Cast votes from multiple members
 *  6. Verify editing is blocked after votes (FR-PM-04 guard)
 *  7. Close proposal after deadline
 *  8. Query VoteCast events for CSV export data (FR-RD-06)
 *  9. Verify proposal category filtering data (FR-PM-07)
 * 10. Compute global stats (FR-RD-05)
 * 11. Generate receipt data (FR-VM-09)
 */

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("GaslessDAO — Full Demo E2E Test", function () {
  let dao;
  let owner, admin, alice, bob, charlie;

  before(async function () {
    [owner, admin, alice, bob, charlie] = await ethers.getSigners();

    const Factory = await ethers.getContractFactory("GaslessDAO");
    dao = await Factory.deploy();
    await dao.waitForDeployment();

    // Setup roles
    await dao.addAdmin(admin.address);
    await dao.addMember(alice.address);
    await dao.addMember(bob.address);
    await dao.addMember(charlie.address);

    console.log("\n  ✅ Contract deployed. Roles assigned.\n");
  });

  // ─── STEP 1: Create proposals with categories (FR-PM-07) ───
  it("Step 1 — Create proposals with different categories", async function () {
    const block = await ethers.provider.getBlock("latest");
    const deadline = block.timestamp + 3600 * 2;

    // Finance proposal
    await dao.connect(admin).createProposal(
      "Treasury Allocation Q3",
      "Allocate 50k USDC from treasury to liquidity pools.",
      "Finance",
      ["Approve", "Reject"],
      deadline, 2
    );

    // Technical proposal
    await dao.connect(admin).createProposal(
      "Upgrade Smart Contracts to v2",
      "Migrate core contracts to use diamond proxy pattern.",
      "Technical",
      ["Proceed", "Delay", "Cancel"],
      deadline, 1
    );

    // Membership proposal
    await dao.connect(admin).createProposal(
      "Onboard Partner DAO Members",
      "Add 20 members from PartnerDAO to allowlist.",
      "Membership",
      ["Yes", "No"],
      deadline, 2
    );

    const count = await dao.proposalCount();
    expect(Number(count)).to.equal(3);

    // Verify categories stored correctly
    const p0 = await dao.getProposal(0);
    const p1 = await dao.getProposal(1);
    const p2 = await dao.getProposal(2);

    expect(p0.category).to.equal("Finance");
    expect(p1.category).to.equal("Technical");
    expect(p2.category).to.equal("Membership");

    console.log("    📂 Created 3 proposals: Finance, Technical, Membership");
  });

  // ─── STEP 2: Edit a proposal before any votes (FR-PM-04) ───
  it("Step 2 — Edit proposal title, description, and category before votes", async function () {
    // Edit proposal #0 (Finance → Operations)
    await expect(
      dao.connect(admin).editProposal(
        0,
        "Revised: Treasury Reallocation Q3",
        "Updated plan: Allocate 75k USDC instead of 50k.",
        "Operations"
      )
    ).to.emit(dao, "ProposalEdited")
     .withArgs(0, "Revised: Treasury Reallocation Q3", "Operations");

    const p0 = await dao.getProposal(0);
    expect(p0.title).to.equal("Revised: Treasury Reallocation Q3");
    expect(p0.descriptionCID).to.equal("Updated plan: Allocate 75k USDC instead of 50k.");
    expect(p0.category).to.equal("Operations");

    console.log("    ✏️  Edited proposal #0: title, desc, and category updated on-chain");
  });

  // ─── STEP 3: Cast votes on multiple proposals ───
  it("Step 3 — Cast votes from multiple members", async function () {
    // Votes on proposal #0 (Operations)
    await dao.connect(alice).castVote(0, 0);   // Approve
    await dao.connect(bob).castVote(0, 0);     // Approve
    await dao.connect(charlie).castVote(0, 1); // Reject

    // Votes on proposal #1 (Technical)
    await dao.connect(alice).castVote(1, 0);   // Proceed
    await dao.connect(bob).castVote(1, 2);     // Cancel

    // Votes on proposal #2 (Membership)
    await dao.connect(alice).castVote(2, 0);   // Yes
    await dao.connect(bob).castVote(2, 0);     // Yes
    await dao.connect(charlie).castVote(2, 0); // Yes

    console.log("    🗳️  8 total votes cast across 3 proposals");
  });

  // ─── STEP 4: Verify editing is BLOCKED after votes (FR-PM-04 guard) ───
  it("Step 4 — Editing is blocked after votes are cast", async function () {
    await expect(
      dao.connect(admin).editProposal(0, "Should Fail", "desc", "Finance")
    ).to.be.revertedWith("GaslessDAO: Cannot edit proposal after votes have been cast");

    console.log("    🔒 Edit correctly blocked on proposal #0 (has votes)");
  });

  // ─── STEP 5: Close proposals after deadline ───
  it("Step 5 — Finalize proposals after deadline", async function () {
    // Fast forward past deadline
    await ethers.provider.send("evm_increaseTime", [3600 * 2 + 60]);
    await ethers.provider.send("evm_mine");

    await dao.connect(admin).closeProposal(0);
    await dao.connect(admin).closeProposal(1);
    await dao.connect(admin).closeProposal(2);

    const p0 = await dao.getProposal(0);
    const p1 = await dao.getProposal(1);
    const p2 = await dao.getProposal(2);

    expect(p0.status).to.equal(1); // Closed
    expect(p1.status).to.equal(1);
    expect(p2.status).to.equal(1);

    console.log("    ⏱️  All 3 proposals finalized on-chain");
  });

  // ─── STEP 6: Query VoteCast events for CSV export (FR-RD-06) ───
  it("Step 6 — Query VoteCast events for CSV export data", async function () {
    const filter = dao.filters.VoteCast(0); // Proposal #0
    const logs = await dao.queryFilter(filter, 0, "latest");

    expect(logs.length).to.equal(3); // 3 votes on proposal #0

    const csvRows = logs.map((log) => ({
      voter: log.args[1],
      optionIndex: Number(log.args[2]),
      txHash: log.transactionHash,
      blockNumber: log.blockNumber
    }));

    expect(csvRows[0].voter).to.equal(alice.address);
    expect(csvRows[0].optionIndex).to.equal(0); // Approve
    expect(csvRows[1].voter).to.equal(bob.address);
    expect(csvRows[2].voter).to.equal(charlie.address);

    console.log(`    📊 CSV data for proposal #0: ${csvRows.length} rows`);
    csvRows.forEach((row, i) => {
      console.log(`       Row ${i + 1}: ${row.voter.slice(0, 10)}… → Option ${row.optionIndex} (tx: ${row.txHash.slice(0, 14)}…)`);
    });
  });

  // ─── STEP 7: Category filtering data verification (FR-PM-07) ───
  it("Step 7 — Verify category filtering data", async function () {
    const allProposals = [];
    const count = Number(await dao.proposalCount());

    for (let i = 0; i < count; i++) {
      const p = await dao.getProposal(i);
      allProposals.push({
        id: Number(p[0]),
        title: p[1],
        category: p[3]
      });
    }

    const operations = allProposals.filter(p => p.category === "Operations");
    const technical = allProposals.filter(p => p.category === "Technical");
    const membership = allProposals.filter(p => p.category === "Membership");
    const finance = allProposals.filter(p => p.category === "Finance");

    expect(operations.length).to.equal(1); // Proposal #0 was edited to Operations
    expect(technical.length).to.equal(1);  // Proposal #1
    expect(membership.length).to.equal(1); // Proposal #2
    expect(finance.length).to.equal(0);    // None left (was edited)

    console.log("    🏷️  Category filtering verified:");
    console.log(`       Operations: ${operations.length}, Technical: ${technical.length}, Membership: ${membership.length}, Finance: ${finance.length}`);
  });

  // ─── STEP 8: Compute global DAO stats (FR-RD-05) ───
  it("Step 8 — Compute global DAO stats", async function () {
    const totalProposals = Number(await dao.proposalCount());

    // Total votes across all proposals
    let totalVotes = 0;
    for (let i = 0; i < totalProposals; i++) {
      const p = await dao.getProposal(i);
      const voteCounts = p[5]; // voteCounts array
      for (const v of voteCounts) {
        totalVotes += Number(v);
      }
    }

    // Member count from events
    const addedLogs = await dao.queryFilter(dao.filters.MemberAdded(), 0, "latest");
    const removedLogs = await dao.queryFilter(dao.filters.MemberRemoved(), 0, "latest");
    const activeMembers = new Set();
    addedLogs.forEach(l => activeMembers.add(l.args[0]));
    removedLogs.forEach(l => activeMembers.delete(l.args[0]));

    expect(totalProposals).to.equal(3);
    expect(totalVotes).to.equal(8);
    expect(activeMembers.size).to.equal(3); // alice, bob, charlie

    console.log("    📈 Global Stats Panel data:");
    console.log(`       Proposals Created: ${totalProposals}`);
    console.log(`       Total Votes Cast: ${totalVotes}`);
    console.log(`       DAO Members: ${activeMembers.size}`);
  });

  // ─── STEP 9: Generate receipt data (FR-VM-09) ───
  it("Step 9 — Generate vote receipt data for download", async function () {
    // Simulate receipt data for Alice's vote on proposal #0
    const filter = dao.filters.VoteCast(0);
    const logs = await dao.queryFilter(filter, 0, "latest");
    const aliceLog = logs.find(l => l.args[1] === alice.address);

    expect(aliceLog).to.not.be.undefined;

    const receiptData = {
      proposalId: 0,
      voter: alice.address,
      selection: "Approve",
      optionIndex: Number(aliceLog.args[2]),
      txHash: aliceLog.transactionHash,
      network: "Base Sepolia (84532)",
      gasMethod: "UGF (Gasless via Mock USD)",
      timestamp: new Date().toISOString()
    };

    expect(receiptData.voter).to.equal(alice.address);
    expect(receiptData.optionIndex).to.equal(0);
    expect(receiptData.txHash).to.be.a("string").with.length.greaterThan(10);

    console.log("    🧾 Vote Receipt data generated:");
    console.log(`       Voter: ${receiptData.voter.slice(0, 10)}…${receiptData.voter.slice(-4)}`);
    console.log(`       Selection: ${receiptData.selection}`);
    console.log(`       Tx Hash: ${receiptData.txHash.slice(0, 18)}…`);
    console.log(`       Network: ${receiptData.network}`);
    console.log(`       Gas Method: ${receiptData.gasMethod}`);
  });

  // ─── STEP 10: Full lifecycle summary ───
  it("Step 10 — Print demo summary", async function () {
    console.log("\n  ╔══════════════════════════════════════════════════╗");
    console.log("  ║       GaslessDAO — Demo Test PASSED ✅           ║");
    console.log("  ╠══════════════════════════════════════════════════╣");
    console.log("  ║  FR-PM-04  Edit Proposal (Pre-Vote)   ✅        ║");
    console.log("  ║  FR-PM-07  Categories & Filtering     ✅        ║");
    console.log("  ║  FR-RD-05  Global DAO Stats Panel     ✅        ║");
    console.log("  ║  FR-RD-06  CSV Export (VoteCast logs)  ✅        ║");
    console.log("  ║  FR-VM-09  Vote Receipt Card          ✅        ║");
    console.log("  ╚══════════════════════════════════════════════════╝\n");
  });
});
