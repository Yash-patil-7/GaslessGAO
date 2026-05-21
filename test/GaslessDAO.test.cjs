const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("GaslessDAO Contract", function () {
  let GaslessDAO;
  let dao;
  let owner;
  let admin;
  let member;
  let member2;
  let nonMember;

  async function getBlockTime() {
    const block = await ethers.provider.getBlock("latest");
    return block.timestamp;
  }

  beforeEach(async function () {
    [owner, admin, member, member2, nonMember] = await ethers.getSigners();

    GaslessDAO = await ethers.getContractFactory("GaslessDAO");
    dao = await GaslessDAO.deploy();
    await dao.waitForDeployment();

    // Set up roles
    await dao.addAdmin(admin.address);
    await dao.addMember(member.address);
    await dao.addMember(member2.address);
  });

  describe("Deployment & Access Control", function () {
    it("Should set the deployer as SUPER_ADMIN and ADMIN", async function () {
      expect(await dao.isAdmin(owner.address)).to.be.true;
      expect(await dao.isMember(owner.address)).to.be.true;
    });

    it("Should allow SUPER_ADMIN to add and remove admins", async function () {
      await expect(dao.connect(owner).addAdmin(nonMember.address))
        .to.emit(dao, "AdminAdded")
        .withArgs(nonMember.address, owner.address);

      expect(await dao.isAdmin(nonMember.address)).to.be.true;

      await expect(dao.connect(owner).removeAdmin(nonMember.address))
        .to.emit(dao, "AdminRemoved")
        .withArgs(nonMember.address, owner.address);

      expect(await dao.isAdmin(nonMember.address)).to.be.false;
    });

    it("Should prevent non-super-admins from adding or removing admins", async function () {
      await expect(dao.connect(admin).addAdmin(nonMember.address))
        .to.be.revertedWith("GaslessDAO: Access restricted to super admin");
    });

    it("Should allow admins to add and remove members", async function () {
      await expect(dao.connect(admin).addMember(nonMember.address))
        .to.emit(dao, "MemberAdded")
        .withArgs(nonMember.address, admin.address);

      expect(await dao.isMember(nonMember.address)).to.be.true;

      await expect(dao.connect(admin).removeMember(nonMember.address))
        .to.emit(dao, "MemberRemoved")
        .withArgs(nonMember.address, admin.address);

      expect(await dao.isMember(nonMember.address)).to.be.false;
    });

    it("Should prevent non-members and non-admins from adding members", async function () {
      await expect(dao.connect(nonMember).addMember(member2.address))
        .to.be.revertedWith("GaslessDAO: Access restricted to admins");
    });
  });

  describe("Proposal Creation", function () {
    it("Should allow admins to create proposals and append Abstain automatically", async function () {
      const currentBlockTime = await getBlockTime();
      const title = "Proposal 1";
      const descriptionCID = "QmHash123";
      const category = "Technical";
      const options = ["Option A", "Option B"];
      const deadline = currentBlockTime + 3600 * 2; // 2 hours from now
      const quorum = 10;

      await expect(dao.connect(admin).createProposal(title, descriptionCID, category, options, deadline, quorum))
        .to.emit(dao, "ProposalCreated")
        .withArgs(0, admin.address, title, category, deadline);

      const prop = await dao.getProposal(0);
      expect(prop.title).to.equal(title);
      expect(prop.descriptionCID).to.equal(descriptionCID);
      expect(prop.category).to.equal(category);
      expect(prop.deadline).to.equal(deadline);
      expect(prop.quorum).to.equal(quorum);
      expect(prop.creator).to.equal(admin.address);
      expect(prop.status).to.equal(0); // ProposalStatus.Active

      // Check if "Abstain" was appended
      expect(prop.options).to.have.lengthOf(3);
      expect(prop.options[0]).to.equal("Option A");
      expect(prop.options[1]).to.equal("Option B");
      expect(prop.options[2]).to.equal("Abstain");
      
      const voteCounts = await dao.getVoteCounts(0);
      expect(voteCounts).to.have.lengthOf(3);
      expect(voteCounts[0]).to.equal(0);
      expect(voteCounts[1]).to.equal(0);
      expect(voteCounts[2]).to.equal(0);
    });

    it("Should enforce proposal constraints", async function () {
      const currentBlockTime = await getBlockTime();
      const deadline = currentBlockTime + 3600 * 2;
      const invalidDeadline = currentBlockTime + 1800; // 30 mins from now

      // Empty title
      await expect(dao.connect(admin).createProposal("", "QmHash", "Finance", ["A", "B"], deadline, 5))
        .to.be.revertedWith("GaslessDAO: Title length must be between 1 and 100 characters");

      // Too few options
      await expect(dao.connect(admin).createProposal("Title", "QmHash", "Finance", ["A"], deadline, 5))
        .to.be.revertedWith("GaslessDAO: Options array must contain between 2 and 5 items");

      // Too many options
      await expect(dao.connect(admin).createProposal("Title", "QmHash", "Finance", ["A", "B", "C", "D", "E", "F"], deadline, 5))
        .to.be.revertedWith("GaslessDAO: Options array must contain between 2 and 5 items");

      // Invalid deadline (less than 1 hour in future)
      await expect(dao.connect(admin).createProposal("Title", "QmHash", "Finance", ["A", "B"], invalidDeadline, 5))
        .to.be.revertedWith("GaslessDAO: Deadline must be at least 1 hour in the future");
    });
  });

  describe("Proposal Editing", function () {
    let deadline;
    beforeEach(async function () {
      const currentBlockTime = await getBlockTime();
      deadline = currentBlockTime + 3600 * 2;
      await dao.connect(admin).createProposal("Initial Title", "InitialCID", "Technical", ["Option A", "Option B"], deadline, 2);
    });

    it("Should allow admins to edit proposals and emit event before any votes", async function () {
      await expect(dao.connect(admin).editProposal(0, "New Title", "NewCID", "Finance"))
        .to.emit(dao, "ProposalEdited")
        .withArgs(0, "New Title", "Finance");

      const prop = await dao.getProposal(0);
      expect(prop.title).to.equal("New Title");
      expect(prop.descriptionCID).to.equal("NewCID");
      expect(prop.category).to.equal("Finance");
    });

    it("Should prevent non-admins from editing", async function () {
      await expect(dao.connect(member).editProposal(0, "New Title", "NewCID", "Finance"))
        .to.be.revertedWith("GaslessDAO: Access restricted to admins");
    });

    it("Should prevent editing after a vote is cast", async function () {
      await dao.connect(member).castVote(0, 0);
      await expect(dao.connect(admin).editProposal(0, "New Title", "NewCID", "Finance"))
        .to.be.revertedWith("GaslessDAO: Cannot edit proposal after votes have been cast");
    });
  });

  describe("Voting Process", function () {
    let deadline;

    beforeEach(async function () {
      const currentBlockTime = await getBlockTime();
      deadline = currentBlockTime + 3600 * 2; // 2 hours from now
      await dao.connect(admin).createProposal("Vesting Contract", "QmHash", "Technical", ["Option A", "Option B"], deadline, 2);
    });

    it("Should allow members to vote and track participation", async function () {
      await expect(dao.connect(member).castVote(0, 0))
        .to.emit(dao, "VoteCast")
        .withArgs(0, member.address, 0);

      expect(await dao.hasVotedOnProposal(0, member.address)).to.be.true;
      expect(await dao.voteChoice(0, member.address)).to.equal(0);

      const voteCounts = await dao.getVoteCounts(0);
      expect(voteCounts[0]).to.equal(1);
    });

    it("Should prevent double voting", async function () {
      await dao.connect(member).castVote(0, 1);
      await expect(dao.connect(member).castVote(0, 0))
        .to.be.revertedWith("GaslessDAO: Address has already cast a vote");
    });

    it("Should reject votes from non-members", async function () {
      await expect(dao.connect(nonMember).castVote(0, 0))
        .to.be.revertedWith("GaslessDAO: Access restricted to DAO members");
    });

    it("Should reject votes with out of bounds option index", async function () {
      await expect(dao.connect(member).castVote(0, 3))
        .to.be.revertedWith("GaslessDAO: Option index out of bounds");
    });

    it("Should enforce voting deadlines", async function () {
      // Fast forward time past the deadline
      await ethers.provider.send("evm_increaseTime", [3600 * 2 + 10]);
      await ethers.provider.send("evm_mine");

      await expect(dao.connect(member).castVote(0, 0))
        .to.be.revertedWith("GaslessDAO: Voting deadline has passed");
    });
  });

  describe("Proposal Closure & Winner Selection", function () {
    let deadline;

    beforeEach(async function () {
      const currentBlockTime = await getBlockTime();
      deadline = currentBlockTime + 3600 * 2;
      await dao.connect(admin).createProposal("Fund Grant", "QmHash", "Finance", ["Option A", "Option B"], deadline, 2);
    });

    it("Should prevent closing a proposal before the deadline", async function () {
      await expect(dao.connect(admin).closeProposal(0))
        .to.be.revertedWith("GaslessDAO: Voting deadline has not yet passed");
    });

    it("Should close proposal, count votes, and correctly pick the winner (ignoring Abstain)", async function () {
      // 1 vote for Option A (index 0)
      // 2 votes for Option B (index 1)
      // 1 vote for Abstain (index 2)
      await dao.connect(member).castVote(0, 1); // Option B
      await dao.connect(member2).castVote(0, 2); // Abstain
      await dao.connect(owner).castVote(0, 1); // Option B

      // Fast forward time past the deadline
      await ethers.provider.send("evm_increaseTime", [3600 * 2 + 10]);
      await ethers.provider.send("evm_mine");

      await expect(dao.connect(admin).closeProposal(0))
        .to.emit(dao, "ProposalClosed")
        .withArgs(0, 1, [0, 2, 1]); // winning index 1 (Option B), vote counts [0, 2, 1]

      const prop = await dao.getProposal(0);
      expect(prop.status).to.equal(1); // Closed
    });
  });

  describe("Proposal Cancellation", function () {
    let deadline;

    beforeEach(async function () {
      const currentBlockTime = await getBlockTime();
      deadline = currentBlockTime + 3600 * 2;
      await dao.connect(admin).createProposal("Fund Grant", "QmHash", "Finance", ["Option A", "Option B"], deadline, 2);
    });

    it("Should allow admins to cancel proposals and block further voting", async function () {
      await expect(dao.connect(admin).cancelProposal(0))
        .to.emit(dao, "ProposalCancelled")
        .withArgs(0, admin.address);

      const prop = await dao.getProposal(0);
      expect(prop.status).to.equal(2); // Cancelled

      // Try voting on cancelled proposal
      await expect(dao.connect(member).castVote(0, 0))
        .to.be.revertedWith("GaslessDAO: Proposal is not active");
    });

    it("Should prevent non-admins from cancelling a proposal", async function () {
      await expect(dao.connect(member).cancelProposal(0))
        .to.be.revertedWith("GaslessDAO: Access restricted to admins");
    });

    it("Should prevent cancelling a proposal after its deadline has passed", async function () {
      // Fast forward time past the deadline
      await ethers.provider.send("evm_increaseTime", [3600 * 2 + 10]);
      await ethers.provider.send("evm_mine");

      await expect(dao.connect(admin).cancelProposal(0))
        .to.be.revertedWith("GaslessDAO: Cannot cancel after deadline");
    });
  });
});
