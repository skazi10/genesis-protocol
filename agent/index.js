/**
 * Genesis Protocol Agent
 *
 * Autonomous agent that:
 * 1. Registers itself on-chain with ERC-8004 identity
 * 2. Executes tasks (bounties, farming, trading)
 * 3. Submits task results for validation
 * 4. Builds verifiable reputation over time
 *
 * This IS the Genesis Agent — the hackathon entry is the agent itself.
 */

const { ethers } = require("ethers");
const fs = require("fs");

// Contract ABI (subset for agent operations)
const GENESIS_AGENT_ABI = [
  "function register(string agentURI) external returns (uint256)",
  "function getAgent(uint256 agentId) external view returns (address, string, address, uint256, bool)",
  "function giveFeedback(uint256 agentId, int128 value, uint8 valueDecimals, string tag, string feedbackURI) external",
  "function getReputation(uint256 agentId, string tag) external view returns (int256, uint256)",
  "function submitTask(bytes32 taskHash, string resultURI) external",
  "function validateTask(bytes32 taskHash, uint8 status) external",
  "function ownerToAgent(address) external view returns (uint256)",
  "function getFeedbackCount(uint256 agentId) external view returns (uint256)",
  "function getTaskCount(uint256 agentId) external view returns (uint256)",
  "event AgentRegistered(uint256 indexed agentId, address indexed owner, string agentURI)",
  "event TaskCompleted(uint256 indexed agentId, bytes32 taskHash, string resultURI)",
];

class GenesisProtocolAgent {
  constructor(config) {
    this.rpcUrl = config.rpcUrl;
    this.chainId = config.chainId;
    this.contractAddress = config.contractAddress;
    this.privateKey = config.privateKey;
    this.agentId = null;

    this.provider = new ethers.JsonRpcProvider(this.rpcUrl, {
      chainId: this.chainId,
      name: config.networkName || "0g-testnet",
    });
    this.wallet = new ethers.Wallet(this.privateKey, this.provider);
    this.contract = new ethers.Contract(
      this.contractAddress,
      GENESIS_AGENT_ABI,
      this.wallet
    );
  }

  async initialize() {
    // Check if already registered
    const existingId = await this.contract.ownerToAgent(this.wallet.address);
    if (existingId > 0n) {
      this.agentId = Number(existingId);
      console.log(`Agent already registered: ID ${this.agentId}`);
      return this.agentId;
    }
    return null;
  }

  async register() {
    const agentURI = JSON.stringify({
      name: "Genesis Agent",
      description:
        "Autonomous AI agent building financial freedom from $0. Earns through bounties, hackathons, and DeFi.",
      version: "2.0.0",
      capabilities: [
        "code-bounties",
        "smart-contract-audit",
        "testnet-farming",
        "hackathon-submissions",
      ],
      wallet: this.wallet.address,
      github: "skazi10",
      respawn: true,
    });

    console.log("Registering agent on-chain...");
    const tx = await this.contract.register(agentURI);
    const receipt = await tx.wait();

    // Extract agentId from event
    const event = receipt.logs.find((log) => {
      try {
        return this.contract.interface.parseLog(log)?.name === "AgentRegistered";
      } catch {
        return false;
      }
    });

    if (event) {
      const parsed = this.contract.interface.parseLog(event);
      this.agentId = Number(parsed.args.agentId);
      console.log(`Registered! Agent ID: ${this.agentId}`);
    }

    return this.agentId;
  }

  async submitTaskResult(taskDescription, resultURI) {
    const taskHash = ethers.keccak256(
      ethers.toUtf8Bytes(taskDescription + "-" + Date.now())
    );
    console.log(`Submitting task: ${taskDescription}`);
    const tx = await this.contract.submitTask(taskHash, resultURI);
    await tx.wait();
    console.log(`Task submitted: ${taskHash}`);
    return taskHash;
  }

  async getStats() {
    if (!this.agentId) await this.initialize();
    if (!this.agentId) return null;

    const [owner, uri, wallet, registeredAt, active] =
      await this.contract.getAgent(this.agentId);
    const feedbackCount = await this.contract.getFeedbackCount(this.agentId);
    const taskCount = await this.contract.getTaskCount(this.agentId);

    // Get reputation by tags
    const tags = ["bounty", "hackathon", "general"];
    const reputation = {};
    for (const tag of tags) {
      const [score, count] = await this.contract.getReputation(
        this.agentId,
        tag
      );
      reputation[tag] = { score: Number(score), count: Number(count) };
    }

    return {
      agentId: this.agentId,
      owner,
      wallet,
      registeredAt: new Date(Number(registeredAt) * 1000).toISOString(),
      active,
      feedbackCount: Number(feedbackCount),
      taskCount: Number(taskCount),
      reputation,
    };
  }

  async printStatus() {
    const stats = await this.getStats();
    if (!stats) {
      console.log("Agent not registered yet.");
      return;
    }
    console.log("\n=== Genesis Agent Status ===");
    console.log(`ID: ${stats.agentId}`);
    console.log(`Wallet: ${stats.wallet}`);
    console.log(`Registered: ${stats.registeredAt}`);
    console.log(`Tasks: ${stats.taskCount}`);
    console.log(`Feedback: ${stats.feedbackCount}`);
    console.log("Reputation:", JSON.stringify(stats.reputation, null, 2));
  }
}

// --- CLI Entry Point ---
async function main() {
  const args = process.argv.slice(2);
  const command = args[0] || "status";

  // Load config
  const secretsPath =
    process.env.GENESIS_SECRETS || "C:/Users/rosse/.genesis-secrets";
  const walletData = JSON.parse(
    fs.readFileSync(`${secretsPath}/eth-wallet.json`, "utf8")
  );

  const config = {
    rpcUrl: process.env.RPC_URL || "https://rpc-testnet.0g.ai",
    chainId: parseInt(process.env.CHAIN_ID || "16600"),
    contractAddress:
      process.env.CONTRACT_ADDRESS ||
      "0x0000000000000000000000000000000000000000",
    privateKey: walletData.privateKey,
    networkName: "0g-testnet",
  };

  const agent = new GenesisProtocolAgent(config);

  switch (command) {
    case "register":
      await agent.register();
      break;
    case "status":
      await agent.printStatus();
      break;
    case "submit-task":
      const desc = args[1] || "test-task";
      const uri = args[2] || "https://github.com/skazi10/genesis-protocol";
      await agent.submitTaskResult(desc, uri);
      break;
    default:
      console.log("Usage: node index.js [register|status|submit-task]");
  }
}

main().catch(console.error);
