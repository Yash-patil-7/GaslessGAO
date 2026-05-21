const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Deploying GaslessDAO smart contract...");

  const GaslessDAO = await hre.ethers.getContractFactory("GaslessDAO");
  const dao = await GaslessDAO.deploy();
  await dao.waitForDeployment();

  const contractAddress = await dao.getAddress();
  console.log(`GaslessDAO deployed successfully to: ${contractAddress}`);

  // Create src/contracts directory if it doesn't exist
  const dirPath = path.join(__dirname, "../src/contracts");
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }

  // Get contract artifact for ABI
  const artifact = await hre.artifacts.readArtifact("GaslessDAO");

  const contractData = {
    address: contractAddress,
    abi: artifact.abi
  };

  fs.writeFileSync(
    path.join(dirPath, "GaslessDAO.json"),
    JSON.stringify(contractData, null, 2)
  );

  console.log(`Saved contract ABI and address to src/contracts/GaslessDAO.json`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
