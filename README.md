# GaslessDAO — One-Click Onchain Governance

GaslessDAO is a next-generation decentralized governance and voting platform built for the Base Sepolia Testnet. It addresses a major user experience bottleneck in Web3: **transaction gas costs**. By integrating the **Universal Gas Framework (UGF)**, GaslessDAO allows allowlisted members to cast secure onchain votes gaslessly, paying for network gas fees using `TYI_MOCK_USD` tokens instead of native Ether (ETH).

---

## 🛠️ Technology Stack & Core Integrations

- **Smart Contract**: Solidity `^0.8.20` deployed on **Base Sepolia (Chain ID: 84532)**. Includes custom quorum checks, role-based controls, safe winner selection, and reentrancy protections.
- **Frontend App**: React 18, Vite, and Tailwind CSS.
- **Web3 Connectivity**: `ethers.js` (v6) for EIP-1193 MetaMask wallet provider interaction.
- **Gasless Infrastructure**: `@tychilabs/react-ugf` and `@tychilabs/ugf-testnet-js` for fetching gas quotes, settling gas fees gaslessly using ERC-3009 (x402 signature authorization), and executing EVM transactions.

---

## ✨ Features

### ⛽ 100% Gasless Onchain Voting
Members are not required to hold or purchase ETH. The voting workflow automatically calculates the gas cost in Mock USD, requests permission to spend Mock USD for gas (via UGF authorization), and triggers a sponsored relayer transaction to cast the vote on-chain.

### 🛡️ Smart Contract Security & Integrity
- **Role-based Access Control**: Fine-grained roles (`SUPER_ADMIN`, `ADMIN`, `MEMBER`) manage operations.
- **Self-Sufficiency**: Quorum checks, voter validation, and winning option calculations are calculated entirely onchain in Solidity.
- **Abstain Option**: The contract enforces democratic options by automatically appending a neutral `"Abstain"` choice to every proposal. Abstain votes count towards the quorum threshold but are excluded from winning vote calculations.

### 📊 Real-time Dashboard & Archives
- **Active Governance Feed**: Displays active proposal cards with progress bars tracking quorum turnout and live remaining time.
- **Auto-Refresh Live Results**: Updates voting turnout and options distribution every 15 seconds in the background.
- **Archives**: Historic list of finalized (Closed or Cancelled) proposals displaying the official outcome and turnout.
- **Admin Close Actions**: Connected administrators can finalize proposals that have passed their deadline directly from the archives.

### 👥 Allowlist Console & Bulk Uploads
- **Single Registration**: Add individual member wallets to the DAO allowlist on-chain.
- **Bulk CSV Upload**: Parse and batch register up to 500 member addresses in a single contract execution to minimize deployment costs.
- **Dynamic Registry**: Builds the active members list dynamically by reading `MemberAdded` and `MemberRemoved` events from Base Sepolia.

---

## ⚙️ Environment Configuration

Create a `.env` file in the root directory based on `.env.example`:

```env
# RPC URL for Base Sepolia Testnet
BASE_SEPOLIA_RPC_URL="https://sepolia.base.org"

# Private key of the deployer wallet (do not share!)
DEPLOYER_PRIVATE_KEY="0x..."

# Universal Gas Framework API Key for testnet relayers
UGF_API_KEY="testnet_..."
```

---

## 🚀 Execution & Command Reference

### 📦 1. Installation
Install all dependencies (including Hardhat and Solidity tools) with peer dependencies enabled:
```bash
npm install --legacy-peer-deps
```

### 🧪 2. Unit Testing
Execute the Hardhat unit test suite checking access control, boundaries, double-voting protection, and timeline finalization:
```bash
npx hardhat test --config hardhat.config.cjs
```

### 🚀 3. Deploying Smart Contracts
Compile and deploy the contract to Base Sepolia testnet. This automatically writes the ABI and deployed address to the React frontend under `src/contracts/GaslessDAO.json`:
```bash
# Deploy to Base Sepolia
npx hardhat run scripts/deploy.cjs --network baseSepolia --config hardhat.config.cjs

# Or deploy locally for Mock development
npx hardhat run scripts/deploy.cjs --network hardhat --config hardhat.config.cjs
```

### 💻 4. Running the React App
Launch the Vite local development server:
```bash
npm run dev
```

### 🏗️ 5. Compiling a Production Build
Compile the application bundle into `dist/` with full Tailwind compilation and Rollup module packaging:
```bash
npm run build
```

---

## 🔒 Verification & Quality Controls

- **Reentrancy Protection**: Employs OpenZeppelin's `ReentrancyGuard` on state-modifying endpoints (`castVote`, `closeProposal`).
- **Input Sanitization**: Front-end forms enforce limits (titles restricted to 100 characters, deadlines must be at least 1 hour in the future, and options must be between 2 and 5).
- **Turnout Validation**: Turnout percentages are computed dynamically using turnout vs. quorum formulas. If the quorum is not met, the archive tags the proposal status as `Failed (Quorum not met)` rather than claiming a winning choice.
