GaslessDAO
One-Click Onchain Voting
Software Requirements Document (SRD)
Document Version
1.0
Prepared For
Hackathon Judges & Development Team
Blockchain Network
Base Sepolia Testnet
Gas Abstraction
Universal Gas Framework (UGF)
SDK Used
@tychilabs/react-ugf  |  @tychilabs/ugf-testnet-js
Status
Draft — Hackathon Submission
Date
Wed May 20 2026



1. Introduction
1.1 Purpose
This Software Requirements Document (SRD) defines the complete functional, non-functional, technical, and integration requirements for GaslessDAO — a decentralized autonomous organization (DAO) voting application built on Base Sepolia. The application leverages the Universal Gas Framework (UGF) to eliminate the need for ETH in users' wallets when performing on-chain actions.
This document serves as the authoritative reference for the development team, hackathon judges, and any future contributors. It covers every aspect of the system: user roles, system behavior, data flows, smart contract requirements, UI/UX expectations, and integration specifications.

1.2 Project Overview
GaslessDAO solves a critical UX barrier in Web3: users are required to hold native gas tokens (ETH) to execute any transaction, even if they already hold stablecoins. This requirement has historically excluded non-technical users from participating in on-chain governance.
GaslessDAO changes this. Community members — college clubs, hackathon committees, DAOs, and professional organizations — can create proposals and vote on them without ever needing ETH. The gas cost is abstracted away via UGF. Users pay with Mock USD (testnet stablecoin), and UGF handles all the gas mechanics silently in the background.

1.3 Scope
The scope of this SRD covers:
Frontend dApp: A React-based web application that allows users to connect their wallet, view proposals, vote gaslessly, and see live on-chain vote tallies.
Smart Contracts: Solidity contracts on Base Sepolia for proposal creation, vote recording, and result aggregation.
UGF Integration: Complete integration with the UGF Testnet SDK or React-UGF for gasless transaction execution.
Admin Panel: A simple interface allowing authorized users (organization admins) to create and manage proposals.
Live Results Dashboard: Real-time vote results fetched from on-chain state.

1.4 Definitions, Acronyms, and Abbreviations
DAO
Decentralized Autonomous Organization — a member-owned community governed via smart contracts.
UGF
Universal Gas Framework — an execution layer that removes the need for ETH to pay for gas.
dApp
Decentralized Application — a frontend application connected to a blockchain backend.
Base Sepolia
Ethereum Layer-2 testnet by Coinbase, used for deploying and testing smart contracts.
Mock USD
Testnet stablecoin provided by UGF faucet; used as the gas payment currency.
Gas
Fee paid in a chain's native token (ETH on Ethereum/Base) to execute transactions.
Gasless Tx
A transaction whose gas is covered by UGF, requiring no ETH from the user.
EOA
Externally Owned Account — a standard wallet like MetaMask.
Proposal
A governance item created by an admin for community members to vote on.
Quorum
Minimum number of votes required for a proposal to be considered valid.
SDK
Software Development Kit — pre-built libraries for integrating UGF.
RPC
Remote Procedure Call — method used to communicate with a blockchain node.


2. Overall System Description
2.1 Product Perspective
GaslessDAO is a standalone dApp that interfaces with:
Base Sepolia blockchain — for storing proposals, votes, and results on-chain.
UGF Protocol — for routing gasless transactions so users pay Mock USD instead of ETH.
MetaMask / EIP-1193 Wallets — for user authentication and transaction signing.
UGF Faucet — for providing test Mock USD to users during hackathon demos.

2.2 Product Functions (High-Level)
User connects their wallet (MetaMask or compatible EIP-1193 wallet).
System checks if user has sufficient Mock USD balance for gas via UGF.
Admin creates a proposal with title, description, options, and voting deadline.
Member views all active proposals from the DAO dashboard.
Member selects a proposal and casts a vote (for/against/abstain or custom options).
UGF intercepts the transaction, requests a gas quote, settles via Mock USD.
The vote is recorded on-chain on Base Sepolia without the user spending ETH.
Live results are fetched from the smart contract and displayed in real time.
Admin can close a proposal and emit a final result event.

2.3 User Classes and Characteristics
Guest
Any unauthenticated visitor. Can browse public proposals but cannot vote.
Member
Wallet-connected user who is registered with an organization. Can vote on proposals gaslessly.
Admin
Privileged wallet address. Can create, manage, and close proposals. Can add/remove members.
Super Admin
Contract deployer. Has special privileges: can transfer ownership, upgrade contracts, and set UGF config.

2.4 Operating Environment
Platform: Web browser (Chrome, Brave, Firefox with MetaMask extension installed).
Frontend Framework: React 18+ with Vite or CRA.
Blockchain: Base Sepolia Testnet (Chain ID: 84532).
UGF SDK: @tychilabs/react-ugf or @tychilabs/ugf-testnet-js.
Smart Contract Language: Solidity ^0.8.20.
Development Tools: Hardhat or Foundry for contract compilation and deployment.
Wallet: MetaMask or any EIP-1193 compatible browser wallet.

2.5 Assumptions and Dependencies
Users have MetaMask (or equivalent) installed and configured for Base Sepolia.
Users have Mock USD obtained from the UGF Faucet (https://universalgasframework.com/faucets).
The UGF Testnet SDK is operational and accessible via npm.
Base Sepolia RPC endpoints are available and functional.
Users have approved the UGF contract to spend their Mock USD (ERC-20 approval step).
The app is hosted on a publicly accessible URL for demo purposes (Vercel, Netlify, or similar).


3. Functional Requirements
Functional requirements are organized by module. Each requirement is assigned a unique ID, a short name, a detailed description, and a priority level (High / Medium / Low).

3.1 Wallet Connection Module
This module handles all user authentication. GaslessDAO does not use username/password login. Authentication is performed entirely via the user's Web3 wallet.

Req ID
Requirement Name
Description
Priority
FR-WC-01
Connect Wallet Button
A 'Connect Wallet' button must be prominently visible on the top navigation bar and the landing page. When clicked, it must trigger the wallet connection flow via window.ethereum (EIP-1193). The app must support MetaMask and any injected EIP-1193 provider.
High
FR-WC-02
Network Validation
Upon connection, the app must check the connected wallet's chain ID. If it is not Base Sepolia (84532), the app must display a clear modal asking the user to switch networks. The app should provide a one-click 'Switch to Base Sepolia' button that programmatically switches the network.
High
FR-WC-03
Wallet State Persistence
The connected wallet address must be stored in component state and optionally in localStorage so that the user does not need to reconnect on page refresh. The wallet address must be displayed in truncated form (e.g., 0xAbCd...1234) in the nav bar after connection.
Medium
FR-WC-04
Disconnect Wallet
A 'Disconnect' option must be available from the wallet UI. Disconnecting must clear all user state from the app including voting eligibility and profile data.
Medium
FR-WC-05
Mock USD Balance Display
After wallet connection, the app must fetch and display the user's Mock USD balance (the UGF gas currency) alongside their wallet address. This serves as a visual cue that they are ready to vote gaslessly.
High
FR-WC-06
ERC-20 Approval Check
Before allowing a gasless vote, the system must check if the user has approved the UGF contract to spend their Mock USD. If not approved, the app must prompt the user to approve, with a clear explanation of why this step is needed.
High

3.2 Proposal Management Module (Admin)
Admins are the only users who can create and manage proposals. This module defines all requirements related to proposal lifecycle management.

Req ID
Requirement Name
Description
Priority
FR-PM-01
Create Proposal
An admin must be able to create a new proposal by filling in: (a) Proposal Title (max 100 chars), (b) Detailed Description (max 2000 chars, supports markdown), (c) Voting Options (minimum 2, maximum 5 custom options OR a standard Yes/No/Abstain preset), (d) Voting Deadline (date-time picker, minimum 1 hour from now), (e) Quorum (minimum votes required for the proposal to be valid).
High
FR-PM-02
On-Chain Proposal Storage
Every created proposal must be stored on-chain in the GaslessDAO smart contract. The contract must emit a ProposalCreated event with the proposal ID, creator address, title hash, and deadline timestamp. The full description may be stored off-chain (IPFS or event log) if gas costs are a concern, with the IPFS CID stored on-chain.
High
FR-PM-03
Admin Access Control
Only wallet addresses registered as admin in the smart contract must be able to call the createProposal function. The UI must hide the admin panel entirely from non-admin wallets. On-chain, the smart contract must revert with a clear error if a non-admin address tries to call admin functions.
High
FR-PM-04
Edit Proposal (Pre-Vote)
Admin must be able to edit a proposal's title and description before any votes are cast. Once the first vote is recorded on-chain, the proposal must become immutable. The contract must enforce this at the smart contract level.
Medium
FR-PM-05
Cancel Proposal
Admin must be able to cancel a proposal before the voting deadline. A cancelled proposal must be marked on-chain with a 'Cancelled' status and must no longer accept votes. The UI must visually differentiate cancelled proposals.
Medium
FR-PM-06
Close Proposal and Announce Result
Once the voting deadline has passed, the admin (or an automated trigger) can call a closeProposal function on the smart contract. This function must finalize results, mark the proposal as closed, and emit a ProposalClosed event with the winning option and vote counts.
High
FR-PM-07
Proposal Categories / Tags
Admin must be able to assign a category tag to each proposal (e.g., Finance, Operations, Membership, Technical). The UI must support filtering proposals by category.
Low

3.3 Voting Module (Member — Gasless via UGF)
This is the core module of GaslessDAO. It defines how members vote on proposals without holding ETH, using UGF for gas abstraction.

Req ID
Requirement Name
Description
Priority
FR-VM-01
View Active Proposals
Any connected wallet must be able to view all active proposals. Each proposal card must display: title, brief description excerpt, voting deadline countdown, number of votes cast so far, and the user's voting status (Not Voted / Voted).
High
FR-VM-02
Proposal Detail Page
Clicking a proposal card must navigate to a detail page showing the full description, all voting options with current vote counts, a vote progress bar per option, the deadline, quorum status, and the voting action area.
High
FR-VM-03
Cast Vote (Gasless)
A member must be able to select their preferred voting option and click 'Vote.' The app must then execute the gasless vote flow: (1) Call UGF SDK to get a gas quote in Mock USD. (2) Display the estimated gas cost to the user for transparency. (3) On user confirmation, UGF settles the gas via Mock USD and submits the transaction to Base Sepolia. (4) The vote is recorded on-chain without the user spending ETH.
High
FR-VM-04
UGF Quote Display
Before confirming a vote, the app must display the UGF gas quote clearly: estimated gas cost in Mock USD, transaction validity window, and a disclaimer that the user consents to spending Mock USD for this transaction. This must be shown in a confirmation modal.
High
FR-VM-05
Transaction Status Feedback
After a vote is submitted, the app must show a real-time status indicator: Pending > Submitted to UGF > Confirmed on Base Sepolia. The transaction hash must be displayed and linked to the Base Sepolia block explorer.
High
FR-VM-06
Prevent Double Voting
The smart contract must record each voter's address and prevent them from voting more than once on the same proposal. The UI must also reflect this by disabling the vote button and showing 'You already voted' for proposals where the user has voted.
High
FR-VM-07
Vote Eligibility Check
Before showing the vote button, the app must check: (a) Is the user's wallet connected? (b) Is the user a registered member? (c) Is the proposal still active (deadline not passed)? (d) Has the user already voted? If any check fails, the UI must display a clear, specific reason instead of a generic error.
High
FR-VM-08
Abstain Option
Every proposal must include an 'Abstain' option in addition to the admin-defined voting options. Abstain votes are counted toward quorum but are not counted as votes for any option.
Medium
FR-VM-09
Vote Confirmation Receipt
After a successful vote, the app must display a confirmation screen showing: the option voted for, the transaction hash, a link to UGF Scan for verifiable proof, and a shareable summary card (PNG image) the user can download or share on social media.
Medium

3.4 Live Results Dashboard
Vote results must be visible in real-time. This module defines requirements for result display and aggregation.

Req ID
Requirement Name
Description
Priority
FR-RD-01
Live Vote Tally
The proposal detail page must show live vote counts per option. Counts must be fetched directly from the smart contract (via ethers.js or wagmi) and must refresh automatically every 15 seconds or on each new block.
High
FR-RD-02
Progress Bar Visualization
Each voting option must have a horizontal progress bar showing its percentage of total votes cast. The leading option must be visually highlighted (distinct color or badge).
High
FR-RD-03
Quorum Progress Indicator
A quorum progress bar must be shown on each proposal card and detail page, indicating how many votes have been cast versus the quorum threshold. A clear label must indicate whether quorum has been reached.
Medium
FR-RD-04
Results History
Closed proposals must remain visible with their final results. A 'Closed' badge must replace the countdown timer. Final results must be immutable and read directly from the smart contract's closed state.
High
FR-RD-05
Global DAO Stats Panel
A summary panel on the dashboard must show: total proposals created, total votes cast (all time), total Mock USD spent on gas (via UGF event logs), and number of unique participating wallets.
Low
FR-RD-06
Export Results
Admin must be able to export proposal results as a CSV file containing: voter address, option chosen, timestamp, and transaction hash. This export must be generated client-side from on-chain data.
Low

3.5 Member Management Module
This module defines how the admin manages which wallet addresses are allowed to vote.

Req ID
Requirement Name
Description
Priority
FR-MM-01
Member Allowlist
The smart contract must maintain an allowlist (mapping) of wallet addresses that are authorized to vote. Only allowlisted addresses can cast votes. The UI must clearly communicate to non-members that they are not eligible to vote.
High
FR-MM-02
Add Member
Admin must be able to add wallet addresses to the allowlist via the admin panel. The UI must accept a single address input or a bulk CSV upload (up to 500 addresses). Each addition must be recorded on-chain via a MemberAdded event.
High
FR-MM-03
Remove Member
Admin must be able to remove a wallet address from the allowlist. Removal must take effect immediately for future votes but must not invalidate past votes already cast by that address.
Medium
FR-MM-04
Self-Registration (Optional)
If the admin enables open membership, users must be able to self-register by connecting their wallet and clicking 'Join DAO.' A one-time gasless registration transaction must be submitted via UGF to add the user to the allowlist.
Low


4. Non-Functional Requirements
4.1 Performance Requirements
Page load time must be under 3 seconds on a standard broadband connection.
Proposal list must render within 1 second of wallet connection.
Vote submission (from user click to UGF confirmation) must complete within 30 seconds under normal network conditions.
Live vote tally must refresh with no more than 15-second delay from the actual on-chain state.
The application must support at least 100 concurrent active sessions without degradation.

4.2 Security Requirements
All on-chain voting logic must be enforced at the smart contract level. The frontend must never be the only line of defense against unauthorized actions.
The smart contract must use the Checks-Effects-Interactions pattern to prevent reentrancy attacks.
Admin functions in the smart contract must use OpenZeppelin's Ownable or AccessControl patterns.
The smart contract must emit events for all state changes (proposal creation, voting, membership changes) to ensure a complete and verifiable audit trail.
Frontend must sanitize all user input before passing to smart contract calls to prevent injection of malformed calldata.
The UGF approval transaction (ERC-20 allowance) must only be requested for the minimum required amount, not unlimited approval.

4.3 Usability Requirements
The application must be usable by a non-technical user who has never interacted with a dApp before. All Web3 concepts (gas, transactions, chain) must be abstracted or explained in plain language.
Every action that triggers a blockchain transaction must show a loading state with a human-readable status message.
Error messages must be specific and actionable — never display raw Solidity revert strings to the user.
The application must be fully responsive and usable on mobile devices (screen widths >= 375px).
All interactive elements (buttons, inputs) must meet WCAG 2.1 AA contrast and accessibility standards.

4.4 Reliability and Availability
The frontend must be hosted on a CDN-backed platform (Vercel or Netlify) ensuring 99.9% uptime.
The app must handle RPC failures gracefully by falling back to a secondary Base Sepolia RPC endpoint.
If UGF is temporarily unavailable, the app must display a clear maintenance message rather than failing silently.
All smart contract functions must include input validation and revert with descriptive error messages on failure.

4.5 Maintainability
Code must be modular with clear separation of concerns: smart contracts, UGF integration layer, React components, and utility functions must be in separate directories.
Smart contract functions must be documented with NatSpec comments.
A README.md must be provided with complete setup, deployment, and usage instructions.
Environment variables (RPC URLs, contract addresses, UGF API keys) must be managed via .env files and never hardcoded.


5. Smart Contract Requirements
5.1 GaslessDAO.sol — Core Contract
The primary smart contract must be deployed on Base Sepolia and must implement the following:

5.1.1 Data Structures
struct Proposal: proposalId (uint256), title (string), descriptionCID (string — IPFS CID), options (string[]), voteCounts (uint256[]), deadline (uint256 timestamp), quorum (uint256), status (enum: Active / Closed / Cancelled), creator (address).
mapping(uint256 => mapping(address => bool)) hasVoted: tracks whether an address has voted on a specific proposal.
mapping(uint256 => mapping(address => uint8)) voteChoice: records which option the voter chose.
mapping(address => bool) isMember: the allowlist of eligible voters.
mapping(address => bool) isAdmin: the allowlist of admin wallets.

5.1.2 Functions
Req ID
Requirement Name
Description
Priority
SC-FN-01
createProposal()
Admin-only function. Accepts title, descriptionCID, options array, deadline, and quorum. Stores a new Proposal struct and emits ProposalCreated(proposalId, creator, title, deadline).
High
SC-FN-02
castVote(proposalId, optionIndex)
Member-only function. Validates eligibility, deadline, and double-vote prevention. Records the vote and emits VoteCast(proposalId, voter, optionIndex). This is the function called via UGF for gasless voting.
High
SC-FN-03
closeProposal(proposalId)
Admin-only. Marks proposal as Closed and emits ProposalClosed(proposalId, winningOption, finalVoteCounts).
High
SC-FN-04
addMember(address)
Admin-only. Adds address to the member allowlist. Emits MemberAdded(address).
High
SC-FN-05
removeMember(address)
Admin-only. Removes address from allowlist. Emits MemberRemoved(address).
Medium
SC-FN-06
getProposal(proposalId)
Public view function. Returns the full Proposal struct.
High
SC-FN-07
getVoteCounts(proposalId)
Public view function. Returns an array of vote counts per option for a given proposal.
High
SC-FN-08
hasVotedOnProposal(proposalId, addr)
Public view function. Returns true if the given address has voted on the given proposal.
High

5.2 Access Control
The contract must use OpenZeppelin AccessControl or a custom admin mapping for role management.
The deployer address must automatically receive the SUPER_ADMIN role.
Admin role can be granted or revoked by the SUPER_ADMIN only.

5.3 Events
ProposalCreated
Emitted when a new proposal is created. Params: proposalId, creator, title, deadline.
VoteCast
Emitted when a vote is successfully recorded. Params: proposalId, voter, optionIndex.
ProposalClosed
Emitted when a proposal is finalized. Params: proposalId, winningOption, totalVotes.
ProposalCancelled
Emitted when a proposal is cancelled. Params: proposalId, admin.
MemberAdded
Emitted when a wallet is allowlisted. Params: member, addedBy.
MemberRemoved
Emitted when a wallet is removed. Params: member, removedBy.


6. UGF Integration Requirements
6.1 SDK Selection
The application must use either @tychilabs/react-ugf (React SDK) or @tychilabs/ugf-testnet-js (vanilla JS SDK). The React SDK is preferred for tighter component integration.

6.2 Integration Flow
The gasless voting flow must follow the UGF quote-settle-execute pattern:
User clicks 'Vote' on a proposal.
Frontend calls UGF SDK to request a gas quote for the castVote() transaction.
UGF returns a quote: estimated Mock USD cost and expiry timestamp.
Frontend displays the quote in a confirmation modal.
User confirms. Frontend calls UGF to settle (deduct Mock USD from user) and execute (submit tx to Base Sepolia).
UGF broadcasts the transaction and returns a transaction hash.
Frontend polls for transaction confirmation and updates UI accordingly.

6.3 UGF-Specific Requirements
Req ID
Requirement Name
Description
Priority
FR-UGF-01
Quote Before Every Vote
A UGF gas quote must be obtained and shown to the user before every vote transaction. The app must never submit a UGF transaction without first displaying the cost.
High
FR-UGF-02
Quote Expiry Handling
If the UGF quote expires before the user confirms, the app must automatically fetch a fresh quote and inform the user that the quote was refreshed.
High
FR-UGF-03
Mock USD Approval Gate
If the user has not approved Mock USD spending for UGF, the app must first submit a gasless ERC-20 approval transaction before proceeding to the vote. The app must handle this seamlessly as part of the vote flow.
High
FR-UGF-04
UGF Scan Link
Every confirmed transaction must include a link to UGF Scan (if available) for verifiable on-chain proof, in addition to the Base Sepolia block explorer link.
Medium
FR-UGF-05
Insufficient Mock USD Handling
If the user's Mock USD balance is too low to cover the UGF quote, the app must display a clear message with a direct link to the UGF Faucet so the user can top up.
High
FR-UGF-06
UGF Error Recovery
If UGF returns an error, the app must categorize it (network error, insufficient balance, quote expired, unknown) and display an appropriate, human-readable message with a retry option.
High


7. UI/UX Requirements
7.1 Application Pages & Navigation
/ (Home / Dashboard)
Landing page. Shows DAO name, description, and active proposal cards. Wallet connect prompt if not connected.
/proposals/:id
Proposal detail page. Full description, voting options, live results, vote action.
/admin
Admin panel. Create/edit/close proposals. Manage members. Only visible to admin wallets.
/results
Public results archive. All closed proposals with final vote counts.
/profile
User profile page. Shows voting history, Mock USD balance, and membership status.

7.2 Design Requirements
The UI must use a dark or neutral-dark theme that evokes a professional, trustworthy governance tool.
Primary accent color must be blue or teal. Voting options must use distinct colors (green/red/grey for Yes/No/Abstain).
All proposal cards must display a countdown timer showing time remaining to vote, updating every second client-side.
A skeleton loading state must be shown while blockchain data is being fetched.
Toast notifications must appear for: successful vote, failed vote, wallet connection, network switch required.
The UGF gas quote modal must clearly show: amount in Mock USD, estimated confirmation time, and a brief explanation of what UGF is for new users.

7.3 Mobile Responsiveness
All pages must render correctly on screen widths of 375px (iPhone SE) through 1440px (desktop).
Proposal cards must stack vertically on mobile.
The admin panel must be accessible on tablet (768px+).
Wallet connection and voting flows must be fully operable on mobile browsers with MetaMask mobile app.


8. System Architecture Overview
8.1 Architecture Layers
Frontend Layer
React 18 + Vite. Handles all UI rendering, wallet connection (ethers.js / wagmi), and UGF SDK calls.
UGF Integration Layer
React-UGF SDK. Handles gas quoting, Mock USD settlement, and transaction submission to Base Sepolia.
Smart Contract Layer
Solidity ^0.8.20 on Base Sepolia. Stores proposals, votes, and membership. Enforces all access control.
Data Layer
On-chain: all vote data and proposal metadata. IPFS (optional): long-form proposal descriptions.
Infrastructure Layer
Vercel/Netlify for hosting. Alchemy/Infura for RPC. UGF Testnet infrastructure for gasless relay.

8.2 Data Flow Summary
User opens app → React fetches proposals from smart contract via ethers.js.
User connects MetaMask → app reads wallet address and checks membership/balance.
User votes → React-UGF SDK gets quote → shows user confirmation modal.
User confirms → UGF settles Mock USD → UGF relayer submits castVote() to Base Sepolia.
Smart contract processes vote → emits VoteCast event.
Frontend polls for confirmation → updates live tally on screen.


9. Testing Requirements
9.1 Smart Contract Testing
Unit tests must be written for every public and external smart contract function using Hardhat + Chai or Foundry.
Test coverage must include: happy path, access control violations, double-vote prevention, deadline enforcement, proposal cancellation.
Tests must run against a local Hardhat/Anvil fork of Base Sepolia.

9.2 Frontend Testing
Component tests must be written for: wallet connection flow, proposal list rendering, vote confirmation modal, and error states.
Integration tests must cover the full vote flow with a mocked UGF SDK.
Manual end-to-end testing must be performed on Base Sepolia testnet before demo.

9.3 UGF Integration Testing
The full gasless vote flow must be tested on Base Sepolia with real Mock USD from the UGF Faucet.
Quote expiry scenarios must be tested by artificially delaying confirmation.
Insufficient balance scenarios must be tested and error messages verified.


10. External Interfaces and Dependencies

@tychilabs/react-ugf
React SDK for UGF gasless transaction execution. npm install @tychilabs/react-ugf
@tychilabs/ugf-testnet-js
Vanilla JS UGF SDK alternative. npm install @tychilabs/ugf-testnet-js
ethers.js v6 / wagmi v2
Ethereum wallet integration and smart contract interaction library.
OpenZeppelin Contracts
Battle-tested smart contract libraries for access control and ERC-20 interfaces. ^5.0.0
Hardhat / Foundry
Smart contract development, testing, and deployment toolchain.
Base Sepolia RPC
Alchemy or Infura endpoint for Base Sepolia (Chain ID 84532).
UGF Faucet
https://universalgasframework.com/faucets — source of testnet Mock USD.
UGF Docs
https://universalgasframework.com/docs — integration reference documentation.
IPFS (Optional)
Pinata or NFT.Storage for storing long-form proposal descriptions off-chain.
Vercel / Netlify
Frontend hosting and deployment platform.


11. Project Constraints and Limitations
This application is a hackathon prototype built for Base Sepolia testnet only. It must not be used with real funds on mainnet.
Mock USD used for gas is a testnet-only token with no real monetary value.
UGF on testnet may have rate limits or reliability constraints not present on mainnet.
Smart contracts must not be audited for production use without a full security audit.
The member allowlist approach limits scale; a production version would need a more sophisticated identity or token-gating mechanism.
IPFS storage of proposal descriptions is optional due to hackathon time constraints; on-chain storage of truncated descriptions is an acceptable fallback.

12. Appendix
12.1 Useful Links
UGF Docs
https://universalgasframework.com/docs
UGF Testnet Quickstart
https://universalgasframework.com/docs/testnet
UGF Faucet
https://universalgasframework.com/faucets
React-UGF on npm
https://www.npmjs.com/package/@tychilabs/react-ugf
UGF JS SDK on npm
https://www.npmjs.com/package/@tychilabs/ugf-testnet-js
UGF GitHub
https://github.com/TychiWallet/ugf-testnet-js
Base Sepolia Explorer
https://sepolia.basescan.org
Base Sepolia RPC (public)
https://sepolia.base.org
OpenZeppelin Contracts
https://github.com/OpenZeppelin/openzeppelin-contracts
Contact (Hackathon)
rishi@tychilabs.com / yash@tychilabs.com

12.2 Priority Legend
High
Must be implemented for the hackathon submission to be considered complete.
Medium
Should be implemented if time permits; significantly improves quality.
Low
Nice-to-have feature for future iterations or bonus points.


— End of Document —
GaslessDAO SRD v1.0  |  Built for the UGF Hackathon