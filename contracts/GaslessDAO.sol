// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title GaslessDAO
 * @notice Governance contract allowing members to vote gaslessly via UGF.
 * @dev Employs AccessControl for role management and ReentrancyGuard for security.
 */
contract GaslessDAO is AccessControl, ReentrancyGuard {
    bytes32 public constant SUPER_ADMIN_ROLE = DEFAULT_ADMIN_ROLE;
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    enum ProposalStatus { Active, Closed, Cancelled }

    struct Proposal {
        uint256 proposalId;
        string title;
        string descriptionCID;
        string category;
        string[] options;
        uint256[] voteCounts;
        uint256 deadline;
        uint256 quorum;
        ProposalStatus status;
        address creator;
    }

    uint256 public proposalCount;

    // proposalId => Proposal struct
    mapping(uint256 => Proposal) private _proposals;

    // proposalId => voterAddress => hasVoted boolean
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    // proposalId => voterAddress => optionIndex chosen
    mapping(uint256 => mapping(address => uint256)) public voteChoice;

    // voterAddress => is allowlisted member boolean
    mapping(address => bool) public isMember;

    // adminAddress => is administrator boolean
    mapping(address => bool) public isAdmin;

    // Events
    event ProposalCreated(uint256 indexed proposalId, address indexed creator, string title, string category, uint256 deadline);
    event ProposalEdited(uint256 indexed proposalId, string title, string category);
    event VoteCast(uint256 indexed proposalId, address indexed voter, uint256 optionIndex);
    event ProposalClosed(uint256 indexed proposalId, uint256 winningOptionIndex, uint256[] voteCounts);
    event ProposalCancelled(uint256 indexed proposalId, address indexed admin);
    event MemberAdded(address indexed member, address indexed addedBy);
    event MemberRemoved(address indexed member, address indexed removedBy);
    event AdminAdded(address indexed admin, address indexed addedBy);
    event AdminRemoved(address indexed admin, address indexed removedBy);

    // Modifiers
    modifier onlyAdmin() {
        require(hasRole(ADMIN_ROLE, msg.sender), "GaslessDAO: Access restricted to admins");
        _;
    }

    modifier onlySuperAdmin() {
        require(hasRole(SUPER_ADMIN_ROLE, msg.sender), "GaslessDAO: Access restricted to super admin");
        _;
    }

    modifier onlyMember() {
        require(isMember[msg.sender], "GaslessDAO: Access restricted to DAO members");
        _;
    }

    constructor() {
        // Deployer gets both Super Admin (DEFAULT_ADMIN_ROLE) and Admin roles
        _grantRole(SUPER_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        
        isAdmin[msg.sender] = true;
        isMember[msg.sender] = true; // Constructor deployer is also a member by default
    }

    /**
     * @notice Grants the ADMIN_ROLE to an address.
     * @param admin The address to be made admin.
     */
    function addAdmin(address admin) external onlySuperAdmin {
        require(admin != address(0), "GaslessDAO: Invalid address");
        require(!isAdmin[admin], "GaslessDAO: Address is already admin");
        isAdmin[admin] = true;
        _grantRole(ADMIN_ROLE, admin);
        emit AdminAdded(admin, msg.sender);
    }

    /**
     * @notice Revokes the ADMIN_ROLE from an address.
     * @param admin The address to be removed from admin.
     */
    function removeAdmin(address admin) external onlySuperAdmin {
        require(isAdmin[admin], "GaslessDAO: Address is not admin");
        isAdmin[admin] = false;
        _revokeRole(ADMIN_ROLE, admin);
        emit AdminRemoved(admin, msg.sender);
    }

    /**
     * @notice Adds an address to the member allowlist.
     * @param member The address to add.
     */
    function addMember(address member) external onlyAdmin {
        require(member != address(0), "GaslessDAO: Invalid address");
        require(!isMember[member], "GaslessDAO: Address is already a member");
        isMember[member] = true;
        emit MemberAdded(member, msg.sender);
    }

    /**
     * @notice Bulk adds addresses to the member allowlist.
     * @param members Array of addresses to add.
     */
    function addMembers(address[] calldata members) external onlyAdmin {
        for (uint256 i = 0; i < members.length; i++) {
            address member = members[i];
            if (member != address(0) && !isMember[member]) {
                isMember[member] = true;
                emit MemberAdded(member, msg.sender);
            }
        }
    }

    /**
     * @notice Removes an address from the member allowlist.
     * @param member The address to remove.
     */
    function removeMember(address member) external onlyAdmin {
        require(isMember[member], "GaslessDAO: Address is not a member");
        isMember[member] = false;
        emit MemberRemoved(member, msg.sender);
    }

    /**
     * @notice Creates a new voting proposal.
     * @dev Appends "Abstain" as the last option automatically to meet UGF and DAO specifications.
     * @param title Title of the proposal.
     * @param descriptionCID The IPFS hash or URI containing the detailed description.
     * @param category The category/tag of the proposal (e.g. Finance, Technical).
     * @param options The option strings for the vote.
     * @param deadline Unix timestamp for proposal deadline.
     * @param quorum Minimum vote count required.
     */
    function createProposal(
        string calldata title,
        string calldata descriptionCID,
        string calldata category,
        string[] calldata options,
        uint256 deadline,
        uint256 quorum
    ) external onlyAdmin returns (uint256) {
        require(bytes(title).length > 0 && bytes(title).length <= 100, "GaslessDAO: Title length must be between 1 and 100 characters");
        require(options.length >= 2 && options.length <= 5, "GaslessDAO: Options array must contain between 2 and 5 items");
        require(deadline > block.timestamp + 1 hours, "GaslessDAO: Deadline must be at least 1 hour in the future");
        require(quorum > 0, "GaslessDAO: Quorum must be greater than zero");

        uint256 proposalId = proposalCount++;
        Proposal storage proposal = _proposals[proposalId];
        proposal.proposalId = proposalId;
        proposal.title = title;
        proposal.descriptionCID = descriptionCID;
        proposal.category = category;
        proposal.deadline = deadline;
        proposal.quorum = quorum;
        proposal.status = ProposalStatus.Active;
        proposal.creator = msg.sender;

        // Allocate option array and copy, then append "Abstain"
        uint256 numOptions = options.length;
        proposal.options = new string[](numOptions + 1);
        for (uint256 i = 0; i < numOptions; i++) {
            proposal.options[i] = options[i];
        }
        proposal.options[numOptions] = "Abstain";
        proposal.voteCounts = new uint256[](numOptions + 1);

        emit ProposalCreated(proposalId, msg.sender, title, category, deadline);
        return proposalId;
    }

    /**
     * @notice Edits an active proposal's title, description and category before any votes have been cast.
     * @param proposalId The ID of the proposal.
     * @param newTitle The new title of the proposal.
     * @param newDescriptionCID The new description CID or string.
     * @param newCategory The new category tag.
     */
    function editProposal(
        uint256 proposalId,
        string calldata newTitle,
        string calldata newDescriptionCID,
        string calldata newCategory
    ) external onlyAdmin {
        Proposal storage proposal = _proposals[proposalId];
        
        require(proposal.status == ProposalStatus.Active, "GaslessDAO: Proposal is not active");
        require(block.timestamp < proposal.deadline, "GaslessDAO: Voting deadline has passed");

        // Validate that no votes have been cast yet
        uint256 totalVotes = 0;
        uint256 numOptions = proposal.voteCounts.length;
        for (uint256 i = 0; i < numOptions; i++) {
            totalVotes += proposal.voteCounts[i];
        }
        require(totalVotes == 0, "GaslessDAO: Cannot edit proposal after votes have been cast");
        require(bytes(newTitle).length > 0 && bytes(newTitle).length <= 100, "GaslessDAO: Title length must be between 1 and 100 characters");

        proposal.title = newTitle;
        proposal.descriptionCID = newDescriptionCID;
        proposal.category = newCategory;

        emit ProposalEdited(proposalId, newTitle, newCategory);
    }

    /**
     * @notice Casts a vote on a proposal.
     * @dev Follows Checks-Effects-Interactions to prevent reentrancy.
     * @param proposalId The ID of the proposal.
     * @param optionIndex The index of the selected option in the options array.
     */
    function castVote(uint256 proposalId, uint256 optionIndex) external onlyMember nonReentrant {
        Proposal storage proposal = _proposals[proposalId];
        
        require(proposal.status == ProposalStatus.Active, "GaslessDAO: Proposal is not active");
        require(block.timestamp < proposal.deadline, "GaslessDAO: Voting deadline has passed");
        require(!hasVoted[proposalId][msg.sender], "GaslessDAO: Address has already cast a vote");
        require(optionIndex < proposal.options.length, "GaslessDAO: Option index out of bounds");

        // Effects
        hasVoted[proposalId][msg.sender] = true;
        voteChoice[proposalId][msg.sender] = optionIndex;
        proposal.voteCounts[optionIndex]++;

        // Interactions
        emit VoteCast(proposalId, msg.sender, optionIndex);
    }

    /**
     * @notice Finalizes a proposal after its deadline has passed.
     * @param proposalId The ID of the proposal to close.
     */
    function closeProposal(uint256 proposalId) external onlyAdmin {
        Proposal storage proposal = _proposals[proposalId];
        
        require(proposal.status == ProposalStatus.Active, "GaslessDAO: Proposal is not active");
        require(block.timestamp >= proposal.deadline, "GaslessDAO: Voting deadline has not yet passed");

        // Calculate the winning option index excluding the "Abstain" option at the end
        uint256 winningOptionIndex = 0;
        uint256 maxVotes = 0;
        
        // proposal.options.length - 1 excludes the "Abstain" index
        uint256 numCoreOptions = proposal.options.length - 1;
        for (uint256 i = 0; i < numCoreOptions; i++) {
            if (proposal.voteCounts[i] > maxVotes) {
                maxVotes = proposal.voteCounts[i];
                winningOptionIndex = i;
            }
        }

        // Effect
        proposal.status = ProposalStatus.Closed;

        emit ProposalClosed(proposalId, winningOptionIndex, proposal.voteCounts);
    }

    /**
     * @notice Cancels an active proposal.
     * @param proposalId The ID of the proposal to cancel.
     */
    function cancelProposal(uint256 proposalId) external onlyAdmin {
        Proposal storage proposal = _proposals[proposalId];
        
        require(proposal.status == ProposalStatus.Active, "GaslessDAO: Proposal is not active");
        require(block.timestamp < proposal.deadline, "GaslessDAO: Cannot cancel after deadline");

        // Effect
        proposal.status = ProposalStatus.Cancelled;

        emit ProposalCancelled(proposalId, msg.sender);
    }

    /**
     * @notice Returns the full details of a proposal.
     */
    function getProposal(uint256 proposalId) external view returns (
        uint256 id,
        string memory title,
        string memory descriptionCID,
        string memory category,
        string[] memory options,
        uint256[] memory voteCounts,
        uint256 deadline,
        uint256 quorum,
        ProposalStatus status,
        address creator
    ) {
        Proposal storage proposal = _proposals[proposalId];
        return (
            proposal.proposalId,
            proposal.title,
            proposal.descriptionCID,
            proposal.category,
            proposal.options,
            proposal.voteCounts,
            proposal.deadline,
            proposal.quorum,
            proposal.status,
            proposal.creator
        );
    }

    /**
     * @notice Returns the array of vote counts for a proposal.
     */
    function getVoteCounts(uint256 proposalId) external view returns (uint256[] memory) {
        return _proposals[proposalId].voteCounts;
    }

    /**
     * @notice Helper to check if an address has voted on a proposal.
     */
    function hasVotedOnProposal(uint256 proposalId, address addr) external view returns (bool) {
        return hasVoted[proposalId][addr];
    }
}
