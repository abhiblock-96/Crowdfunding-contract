// SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

import {ReentrancyGuard} from "openzeppelin-contracts/contract/ReentrancyGuard.sol";

/**
 * @title CrowdFunding
 * @author Abhishek Maurya
 * @notice A decentralized crowdfunding platform where users can create,
 * fund, cancel, refund, and withdraw campaign funds.
 * @dev Campaign status is computed dynamically from campaign state.
 */
contract CrowdFunding is ReentrancyGuard {
    /// @notice Stores all information related to a crowdfunding campaign.
    struct CampaignDetail {
        string title;
        address creator;
        bool withdrawn;
        bool cancelled;
        uint256 targetAmount;
        uint256 raisedAmount;
        uint256 deadline;
    }
    /// @notice Represents the lifecycle state of a campaign.
    enum CampaignStatus {
        ACTIVE,
        FAILED,
        SUCCESSFUL,
        WITHDRAWN,
        CANCELLED
    }

    /// @notice Maps a campaign ID to its campaign details.
    mapping(uint256 => CampaignDetail) private s_campaign;

    /// @notice Tracks each contributor's total contribution per campaign.
    mapping(uint256 => mapping(address => uint256)) private s_contribution;

    /// @notice Stores the next campaign ID to be assigned.
    uint256 private s_campaignId = 1;

    /// @notice Stores the IDs of all created campaigns.
    uint256[] private s_campaignIdlist;

    /// @notice Emitted when a new campaign is created.
    event CampaignCreated(uint256 indexed campaignId, address indexed creator, uint256 targetAmount, uint256 deadline);

    /// @notice Emitted when a user funds a campaign.
    event CampaignFunded(uint256 indexed campaignId, address indexed contributor, uint256 amount);

    /// @notice Emitted when a contributor receives a refund.
    event Refunded(uint256 indexed campaignId, address indexed contributor, uint256 amount);

    /// @notice Emitted when a creator withdraws campaign funds.
    event WithdrawSuccessfull(uint256 indexed campaignId, address indexed creator, uint256 amount);

    /// @notice Emitted when a creator cancels a campaign.
    event CampaignCancelled(uint256 indexed campaignId);

    error EmptyTitleNotAllowed();
    error InvalidDeadline();
    error InvalidTargetAmount();
    error CampaignNotFound();
    error OnlyCreatorCanCancel();
    error CannotBeCancelled();
    error InvalidAmount();
    error CampaignNotActive();
    error CampaignNotFailed();
    error RefundFailed();
    error NoContribution();
    error CampaignNotSuccessful();
    error WithdrawFailed();
    error OnlyCreatorCanWithdraw();
    error DirectEtherNotAllowed();
    error CreatorCannotContribute();

    /// @notice Rejects direct ETH transfers to the contract.
    receive() external payable {
        revert DirectEtherNotAllowed();
    }

    /// @notice Rejects calls to non-existent functions and direct ETH transfers with calldata.
    fallback() external payable {
        revert DirectEtherNotAllowed();
    }

    /// @notice Returns the current status of a campaign.
    /// @dev Status is computed using deadline, withdrawn, cancelled,
    /// and target amount.
    /// @param campaignId The ID of the campaign.
    /// @return The current campaign status.
    function getCampaignStatus(uint256 campaignId) internal view returns (CampaignStatus) {
        CampaignDetail storage campaign = s_campaign[campaignId];
        if (campaign.creator == address(0)) revert CampaignNotFound();

        if (campaign.cancelled) {
            return CampaignStatus.CANCELLED;
        }
        if (block.timestamp < campaign.deadline) {
            return CampaignStatus.ACTIVE;
        }

        if (campaign.raisedAmount >= campaign.targetAmount) {
            if (campaign.withdrawn) {
                return CampaignStatus.WITHDRAWN;
            }
            return CampaignStatus.SUCCESSFUL;
        }
        return CampaignStatus.FAILED;
    }

    /// @notice Creates a new crowdfunding campaign.
    /// @param title Title of the campaign.
    /// @param targetAmt Target amount in wei.
    /// @param deadline Campaign duration in days.
    /// @return campaignId The newly created campaign ID.
    function createCampaign(string memory title, uint256 targetAmt, uint256 deadline) external returns (uint256) {
        if (bytes(title).length == 0) revert EmptyTitleNotAllowed();
        if (deadline == 0 || deadline > 365) revert InvalidDeadline();
        if (targetAmt == 0) revert InvalidTargetAmount();

        uint256 deadlineInDays = block.timestamp + deadline * 1 days;
        uint256 campaignId = s_campaignId;
        s_campaignIdlist.push(campaignId);

        s_campaign[s_campaignId] = CampaignDetail({
            title: title,
            creator: msg.sender,
            withdrawn: false,
            cancelled: false,
            targetAmount: targetAmt,
            raisedAmount: 0,
            deadline: deadlineInDays
        });

        s_campaignId++;
        emit CampaignCreated(campaignId, msg.sender, targetAmt, deadlineInDays);

        return (campaignId);
    }

    /// @notice Cancels an active campaign with no contributions.
    /// @dev Only the campaign creator can cancel.
    /// @param campaignId The campaign ID.
    function cancelCampaign(uint256 campaignId) external {
        CampaignDetail storage campaign = s_campaign[campaignId];
        if (getCampaignStatus(campaignId) != CampaignStatus.ACTIVE || campaign.raisedAmount != 0) {
            revert CannotBeCancelled();
        }
        if (msg.sender != campaign.creator) revert OnlyCreatorCanCancel();

        campaign.cancelled = true;

        emit CampaignCancelled(campaignId);
    }

    /// @notice Contribute ETH to a campaign.
    /// @dev Campaign must be active.
    /// @dev Creator cannot contibute to Campaign.
    /// @param campaignId The campaign ID.
    function fund(uint256 campaignId) external payable {
        CampaignDetail storage campaign = s_campaign[campaignId];

        if (getCampaignStatus(campaignId) != CampaignStatus.ACTIVE) revert CampaignNotActive();
        if (msg.value == 0) revert InvalidAmount();
        if (msg.sender == campaign.creator) revert CreatorCannotContribute();

        campaign.raisedAmount += msg.value;
        s_contribution[campaignId][msg.sender] += msg.value;
        emit CampaignFunded(campaignId, msg.sender, msg.value);
    }

    /// @notice Refunds a contributor after a failed campaign.
    /// @dev Refund can only be claimed once.
    /// @param campaignId The campaign ID.
    function refund(uint256 campaignId) external nonReentrant {
        if (getCampaignStatus(campaignId) != CampaignStatus.FAILED) revert CampaignNotFailed();

        uint256 userBal = s_contribution[campaignId][msg.sender];
        if (userBal == 0) revert NoContribution();

        s_contribution[campaignId][msg.sender] = 0;

        (bool success,) = payable(msg.sender).call{value: userBal}("");
        if (!success) revert RefundFailed();
        emit Refunded(campaignId, msg.sender, userBal);
    }

    /// @notice Withdraws campaign funds after reaching the funding goal.
    /// @dev Can only be called once by the campaign creator.
    /// @param campaignId The campaign ID.
    function withdraw(uint256 campaignId) external nonReentrant {
        CampaignDetail storage campaign = s_campaign[campaignId];

        if (getCampaignStatus(campaignId) != CampaignStatus.SUCCESSFUL) revert CampaignNotSuccessful();
        if (msg.sender != campaign.creator) revert OnlyCreatorCanWithdraw();

        uint256 amount = campaign.raisedAmount;
        campaign.withdrawn = true;

        (bool success,) = payable(msg.sender).call{value: amount}("");
        if (!success) revert WithdrawFailed();
        emit WithdrawSuccessfull(campaignId, msg.sender, amount);
    }

    /// @notice Returns all created campaign IDs.
    /// @return Array of campaign IDs.
    function getCampaignIdList() external view returns (uint256[] memory) {
        return s_campaignIdlist;
    }

    /// @notice Returns the total amount raised by a campaign.
    /// @param campaignId The campaign ID.
    /// @return Total amount raised in wei.
    function getRaisedAmount(uint256 campaignId) external view returns (uint256) {
        CampaignDetail storage campaign = s_campaign[campaignId];
        if (campaign.creator == address(0)) revert CampaignNotFound();

        return campaign.raisedAmount;
    }

    /// @notice Returns campaign details.
    /// @param campaignId The campaign ID.
    /// @return Campaign information.
    function getCampaign(uint256 campaignId) external view returns (CampaignDetail memory) {
        CampaignDetail storage campaign = s_campaign[campaignId];
        if (campaign.creator == address(0)) revert CampaignNotFound();

        return campaign;
    }

    /// @notice Returns a contributor's total contribution.
    /// @param contributor Address of the contributor.
    /// @param campaignId The campaign ID.
    /// @return Total contributed amount in wei.
    function getContribution(address contributor, uint256 campaignId) external view returns (uint256) {
        CampaignDetail storage campaign = s_campaign[campaignId];
        if (campaign.creator == address(0)) revert CampaignNotFound();

        return s_contribution[campaignId][contributor];
    }

    /// @notice Returns the total number of campaigns created.
    /// @return The number of campaigns created.
    function totalCampaigns() external view returns (uint256) {
        return s_campaignIdlist.length;
    }

    /**
     * @notice Returns the complete details of a campaign.
     * @dev Reverts if the campaign does not exist. The campaign is considered
     *      non-existent when its creator address is the zero address.
     * @param campaignId The unique identifier of the campaign.
     * @return title The title of the campaign.
     * @return creator The address that created the campaign.
     * @return withdrawn Whether the campaign funds have been withdrawn.
     * @return cancelled Whether the campaign has been cancelled.
     * @return targetAmount The funding target of the campaign.
     * @return raisedAmount The total amount of ETH raised by the campaign.
     * @return deadline The timestamp after which the campaign can no longer be funded.
     */
    function getCampaignDetails(uint256 campaignId)
        external
        view
        returns (
            string memory title,
            address creator,
            bool withdrawn,
            bool cancelled,
            uint256 targetAmount,
            uint256 raisedAmount,
            uint256 deadline
        )
    {
        CampaignDetail storage campaign = s_campaign[campaignId];
        if (campaign.creator == address(0)) revert CampaignNotFound();

        title = campaign.title;
        creator = campaign.creator;
        withdrawn = campaign.withdrawn;
        cancelled = campaign.cancelled;
        targetAmount = campaign.targetAmount;
        raisedAmount = campaign.raisedAmount;
        deadline = campaign.deadline;
    }
}
