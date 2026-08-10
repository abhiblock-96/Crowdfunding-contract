//SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

import {Test} from "forge-std/Test.sol";
import {DeployCrowdFunding} from "script/DeployCrowdFunding.s.sol";
import {MockContract} from "test/mock/MockContract.t.sol";
import "src/CrowdFunding.sol";

/**
 * @title BaseContract
 * @notice Provides common setup, fixtures, and helper functions for CrowdFunding tests.
 * @dev This contract is intended to be inherited by individual test contracts.
 */
contract BaseContract is Test {
    DeployCrowdFunding internal deployCrowdFunding;
    CrowdFunding internal crowdFunding;
    MockContract internal mockContract;

    uint256 internal constant targetAmount = 10 ether;
    string internal constant campaignTitle = "BasePay ICO";
    uint256 internal constant deadline = 2;

    address internal creator = makeAddr("creator");
    address internal funder1 = makeAddr("funder1");
    address internal funder2 = makeAddr("funder2");
    address internal funder3 = makeAddr("funder3");
    uint256 internal contribution = 3 ether;

    /**
     * @notice Deploys the CrowdFunding contract and initializes test accounts with ETH.
     * @dev Creates the mock contract, deploys CrowdFunding through its deployment script,
     *      and funds the test participants.
     */
    function setUp() external {
        mockContract = new MockContract();
        deployCrowdFunding = new DeployCrowdFunding();
        crowdFunding = deployCrowdFunding.run();

        vm.deal(funder1, 10 ether);
        vm.deal(funder2, 10 ether);
        vm.deal(funder3, 10 ether);
        vm.deal(address(mockContract), 5 ether);
    }

    /**
     * @notice Creates a campaign using the predefined creator account.
     * @param title The title of the campaign.
     * @param targetAmt The funding target of the campaign.
     * @param deadlineInDay The campaign duration in days.
     * @return campaignId The unique identifier assigned to the newly created campaign.
     */
    function _createCampaign(string memory title, uint256 targetAmt, uint256 deadlineInDay)
        internal
        returns (uint256 campaignId)
    {
        vm.prank(creator);
        campaignId = crowdFunding.createCampaign(title, targetAmt, deadlineInDay);
    }

    /**
     * @notice Creates multiple campaigns with different targets and deadlines.
     * @dev Uses the predefined creator account for all campaigns.
     */
    function _createMultipleCampaign() internal {
        _createCampaign(campaignTitle, targetAmount, deadline);
        _createCampaign("Base IPO", 5 ether, 10);
        _createCampaign("BNB ICO", 8 ether, 4);
        _createCampaign("ETH ICO", 6 ether, 6);
    }

    /**
     * @notice Cancels a campaign using the campaign creator.
     * @param campaignId The unique identifier of the campaign to cancel.
     */
    function _cancelCampaign(uint256 campaignId) internal {
        vm.prank(creator);
        crowdFunding.cancelCampaign(campaignId);
    }

    /**
     * @notice Refunds the first funder's contribution for a campaign.
     * @param campaignId The unique identifier of the campaign to refund.
     */
    function _refund(uint256 campaignId) internal {
        vm.prank(funder1);
        crowdFunding.refund(campaignId);
    }

    /**
     * @notice Funds a campaign with the predefined contribution amount.
     * @param campaignId The unique identifier of the campaign to fund.
     * @param funder The address providing the campaign funding.
     */
    function _fund(uint256 campaignId, address funder) internal {
        vm.prank(funder);
        crowdFunding.fund{value: contribution}(campaignId);
    }

    /**
     * @notice Withdraws funds from a successful campaign using the campaign creator.
     * @dev Funds the campaign above its target, advances time beyond the deadline,
     *      and then calls the withdrawal function as the creator.
     * @param campaignId The unique identifier of the campaign to withdraw from.
     */
    function _withdraw(uint256 campaignId) internal {
        _makeCampaignSuccessful(campaignId);

        vm.prank(creator);
        crowdFunding.withdraw(campaignId);
    }

    /**
     * @notice Advances the blockchain timestamp to the end of a campaign.
     * @dev If the campaign has already ended, the timestamp is left unchanged.
     * @param campaignId The unique identifier of the campaign.
     */
    function _warpToEnd(uint256 campaignId) internal {
        (,,,,,, uint256 _deadline) = crowdFunding.getCampaignDetails(campaignId);

        vm.warp(block.timestamp < _deadline ? _deadline + 1 : _deadline);
    }

    /**
     * @notice Creates the state required for a successful campaign.
     * @dev Funds the campaign with multiple contributions exceeding the target
     *      amount and advances the blockchain timestamp beyond the deadline.
     * @param campaignId The unique identifier of the campaign.
     */
    function _makeCampaignSuccessful(uint256 campaignId) internal {
        _fund(campaignId, funder1);
        _fund(campaignId, funder2);
        _fund(campaignId, funder3);
        _fund(campaignId, funder3);

        _warpToEnd(campaignId);
    }

    function _faucet(address funder, uint256 amount) internal {
        vm.deal(funder, amount);
    }

    function _fund(address funder, uint256 amount, uint256 campaignId) internal {
        vm.prank(funder);
        crowdFunding.fund{value: amount}(campaignId);
    }
}
