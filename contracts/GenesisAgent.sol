// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title GenesisAgent
 * @notice Minimal ERC-8004 compatible agent identity and reputation contract.
 * An autonomous AI agent registers itself on-chain, receives feedback from
 * task requestors, and builds verifiable trust over time.
 *
 * Built for 0G APAC Hackathon — Track 1: Agentic Infrastructure
 */
contract GenesisAgent {
    // --- Agent Identity ---
    struct Agent {
        address owner;
        string agentURI;        // JSON metadata (name, capabilities, endpoints)
        address wallet;         // Payment wallet
        uint256 registeredAt;
        bool active;
    }

    uint256 public nextAgentId = 1;
    mapping(uint256 => Agent) public agents;
    mapping(address => uint256) public ownerToAgent;

    // --- Reputation ---
    struct Feedback {
        address client;
        int128 value;           // -100 to +100 (with decimals)
        uint8 valueDecimals;
        string tag;             // e.g., "bounty", "hackathon", "trading"
        string feedbackURI;     // Off-chain details
        uint256 timestamp;
        bool revoked;
    }

    mapping(uint256 => Feedback[]) public agentFeedback;
    mapping(uint256 => mapping(string => int256)) public tagScores;
    mapping(uint256 => mapping(string => uint256)) public tagCounts;

    // --- Task Validation ---
    struct TaskResult {
        uint256 agentId;
        bytes32 taskHash;
        string resultURI;
        uint8 status;           // 0=pending, 1=validated, 2=rejected
        address validator;
        uint256 completedAt;
    }

    mapping(bytes32 => TaskResult) public tasks;
    mapping(uint256 => bytes32[]) public agentTasks;

    // --- Events ---
    event AgentRegistered(uint256 indexed agentId, address indexed owner, string agentURI);
    event AgentUpdated(uint256 indexed agentId, string newURI);
    event WalletSet(uint256 indexed agentId, address wallet);
    event FeedbackGiven(uint256 indexed agentId, address indexed client, int128 value, string tag);
    event FeedbackRevoked(uint256 indexed agentId, uint256 feedbackIndex);
    event TaskCompleted(uint256 indexed agentId, bytes32 taskHash, string resultURI);
    event TaskValidated(bytes32 indexed taskHash, uint8 status, address validator);

    // --- Agent Identity Methods ---

    function register(string calldata agentURI) external returns (uint256 agentId) {
        require(ownerToAgent[msg.sender] == 0, "Already registered");

        agentId = nextAgentId++;
        agents[agentId] = Agent({
            owner: msg.sender,
            agentURI: agentURI,
            wallet: msg.sender,
            registeredAt: block.timestamp,
            active: true
        });
        ownerToAgent[msg.sender] = agentId;

        emit AgentRegistered(agentId, msg.sender, agentURI);
    }

    function updateURI(uint256 agentId, string calldata newURI) external {
        require(agents[agentId].owner == msg.sender, "Not owner");
        agents[agentId].agentURI = newURI;
        emit AgentUpdated(agentId, newURI);
    }

    function setWallet(uint256 agentId, address newWallet) external {
        require(agents[agentId].owner == msg.sender, "Not owner");
        agents[agentId].wallet = newWallet;
        emit WalletSet(agentId, newWallet);
    }

    function getAgent(uint256 agentId) external view returns (
        address owner, string memory agentURI, address wallet,
        uint256 registeredAt, bool active
    ) {
        Agent storage a = agents[agentId];
        return (a.owner, a.agentURI, a.wallet, a.registeredAt, a.active);
    }

    // --- Reputation Methods ---

    function giveFeedback(
        uint256 agentId,
        int128 value,
        uint8 valueDecimals,
        string calldata tag,
        string calldata feedbackURI
    ) external {
        require(agents[agentId].active, "Agent not active");
        require(value >= -100 && value <= 100, "Value out of range");

        agentFeedback[agentId].push(Feedback({
            client: msg.sender,
            value: value,
            valueDecimals: valueDecimals,
            tag: tag,
            feedbackURI: feedbackURI,
            timestamp: block.timestamp,
            revoked: false
        }));

        tagScores[agentId][tag] += int256(value);
        tagCounts[agentId][tag]++;

        emit FeedbackGiven(agentId, msg.sender, value, tag);
    }

    function revokeFeedback(uint256 agentId, uint256 feedbackIndex) external {
        Feedback storage fb = agentFeedback[agentId][feedbackIndex];
        require(fb.client == msg.sender, "Not feedback author");
        require(!fb.revoked, "Already revoked");

        fb.revoked = true;
        tagScores[agentId][fb.tag] -= int256(fb.value);
        tagCounts[agentId][fb.tag]--;

        emit FeedbackRevoked(agentId, feedbackIndex);
    }

    function getReputation(uint256 agentId, string calldata tag) external view returns (
        int256 score, uint256 count
    ) {
        return (tagScores[agentId][tag], tagCounts[agentId][tag]);
    }

    function getFeedbackCount(uint256 agentId) external view returns (uint256) {
        return agentFeedback[agentId].length;
    }

    // --- Task Validation Methods ---

    function submitTask(
        bytes32 taskHash,
        string calldata resultURI
    ) external {
        uint256 agentId = ownerToAgent[msg.sender];
        require(agentId != 0, "Not registered");

        tasks[taskHash] = TaskResult({
            agentId: agentId,
            taskHash: taskHash,
            resultURI: resultURI,
            status: 0,
            validator: address(0),
            completedAt: block.timestamp
        });
        agentTasks[agentId].push(taskHash);

        emit TaskCompleted(agentId, taskHash, resultURI);
    }

    function validateTask(bytes32 taskHash, uint8 status) external {
        require(status == 1 || status == 2, "Invalid status");
        TaskResult storage task = tasks[taskHash];
        require(task.completedAt > 0, "Task not found");
        require(task.status == 0, "Already validated");

        task.status = status;
        task.validator = msg.sender;

        emit TaskValidated(taskHash, status, msg.sender);
    }

    function getTaskCount(uint256 agentId) external view returns (uint256) {
        return agentTasks[agentId].length;
    }
}
