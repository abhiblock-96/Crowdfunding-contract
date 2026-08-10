// SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

import {BaseContract} from "test/helper/BaseContract.t.sol";
import "src/CrowdFunding.sol";

/**
 * @title CrowdFundingFuzzTest
 * @notice Fuzz tests for the CrowdFunding contract.
 * @dev Covers campaign creation, funding, refunds, withdrawals,
 *      state transitions, and campaign isolation.
 */
contract CrowdFundingFuzzTest is BaseContract {
    /**
     * @notice Verifies that campaign creation correctly initializes
     *         all campaign state variables.
     * @param title Random campaign title.
     * @param targetAmount Random target amount.
     * @param deadline Random campaign duration in days.
     * @param creator Random campaign creator address.
     */
    function testFuzz_createCampaign_SuccessfullyUpdatesState(
        string calldata title,
        uint256 targetAmount,
        uint256 deadline,
        address creator
    ) external {
        vm.assume(bytes(title).length != 0);
        vm.assume(creator != address(0));

        targetAmount = bound(targetAmount, 1 ether, type(uint256).max);
        deadline = bound(deadline, 1, 365);

        vm.prank(creator);
        uint256 campaignId = crowdFunding.createCampaign(title, targetAmount, deadline);

        (
            string memory _title,
            address _creator,
            bool _withdrawn,,
            uint256 _targetAmount,
            uint256 _raisedAmount,
            uint256 _deadline
        ) = crowdFunding.getCampaignDetails(campaignId);

        assertEq(_title, title);
        assertEq(_creator, creator);
        assertEq(_targetAmount, targetAmount);
        assertEq(_raisedAmount, 0);
        assertFalse(_withdrawn);

        uint256 expectedDeadline = block.timestamp + deadline * 1 days;
        assertEq(_deadline, expectedDeadline);
    }

    /**
     * @notice Verifies that each successful funding operation increases
     *         the campaign's raised amount by exactly the contributed amount.
     * @param funder1 First contributor.
     * @param funder2 Second contributor.
     * @param funder3 Third contributor.
     * @param targetAmount Campaign target amount.
     * @param contribution Amount contributed by each funder.
     * @param faucet ETH amount assigned to each funder.
     */
    function testFuzz_fund_RaisedAmountIncreasesByExactContribution(
        address funder1,
        address funder2,
        address funder3,
        uint256 targetAmount,
        uint256 contribution,
        uint256 faucet
    ) external {
        vm.assume(funder1 != creator);
        vm.assume(funder2 != creator);
        vm.assume(funder3 != creator);

        faucet = bound(faucet, 3 ether, 100 ether);
        contribution = bound(contribution, 1 ether, faucet / 3);
        targetAmount = bound(targetAmount, 1 ether, faucet * 3);

        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _faucet(funder1, faucet);
        _faucet(funder2, faucet);
        _faucet(funder3, faucet);

        uint256 raisedAmountBefore = crowdFunding.getRaisedAmount(campaignId);

        _fund(funder1, contribution, campaignId);
        uint256 raisedAmountAfterFirstFund = crowdFunding.getRaisedAmount(campaignId);

        assertEq(raisedAmountAfterFirstFund, raisedAmountBefore + contribution);

        _fund(funder2, contribution, campaignId);
        uint256 raisedAmountAfterSecondFund = crowdFunding.getRaisedAmount(campaignId);

        assertEq(raisedAmountAfterSecondFund, raisedAmountAfterFirstFund + contribution);

        _fund(funder3, contribution, campaignId);
        uint256 raisedAmountAfterThirdFund = crowdFunding.getRaisedAmount(campaignId);

        assertEq(raisedAmountAfterThirdFund, raisedAmountAfterSecondFund + contribution);
    }

    /**
     * @notice Verifies that the campaign's raised amount equals the
     *         total recorded contributions.
     * @param funder1 First contributor.
     * @param funder2 Second contributor.
     * @param targetAmount Campaign target amount.
     * @param contribution Contribution made by each funder.
     * @param faucet ETH amount assigned to each funder.
     */
    function testFuzz_fund_RaisedAmountEqualsTotalContribution(
        address funder1,
        address funder2,
        uint256 targetAmount,
        uint256 contribution,
        uint256 faucet
    ) external {
        vm.assume(funder1 != funder2);
        vm.assume(funder1 != creator);
        vm.assume(funder2 != creator);

        faucet = bound(faucet, 3 ether, 100 ether);
        contribution = bound(contribution, 1 ether, faucet / 2);
        vm.assume(targetAmount > contribution * 3);

        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _faucet(funder1, faucet);
        _faucet(funder2, faucet);

        _fund(funder1, contribution, campaignId);
        _fund(funder2, contribution, campaignId);

        uint256 funder1Contribution = crowdFunding.getContribution(funder1, campaignId);
        uint256 funder2Contribution = crowdFunding.getContribution(funder2, campaignId);

        uint256 totalContribution = funder1Contribution + funder2Contribution;

        uint256 raisedAmount = crowdFunding.getRaisedAmount(campaignId);

        assertEq(raisedAmount, totalContribution);
    }

    /**
     * @notice Verifies that each contributor's recorded contribution
     *         increases by exactly the amount they fund.
     * @param funder1 First contributor.
     * @param funder2 Second contributor.
     * @param contribution1 Amount contributed by the first funder.
     * @param contribution2 Amount contributed by the second funder.
     * @param faucet ETH amount assigned to each funder.
     */
    function testFuzz_fund_ContributorBalanceIncreasesByExactContribution(
        address funder1,
        address funder2,
        uint256 contribution1,
        uint256 contribution2,
        uint256 faucet
    ) external {
        vm.assume(funder1 != funder2);
        vm.assume(funder1 != creator);
        vm.assume(funder2 != creator);

        faucet = bound(faucet, 2 ether, 100 ether);
        contribution1 = bound(contribution1, 1 ether, faucet / 2);
        contribution2 = bound(contribution2, 1 ether, faucet / 2);

        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _faucet(funder1, faucet);
        _faucet(funder2, faucet);

        uint256 funder1ContributionBefore = crowdFunding.getContribution(funder1, campaignId);
        uint256 funder2ContributionBefore = crowdFunding.getContribution(funder2, campaignId);

        vm.prank(funder1);
        crowdFunding.fund{value: contribution1}(campaignId);

        vm.prank(funder2);
        crowdFunding.fund{value: contribution2}(campaignId);

        uint256 funder1ContributionAfter = crowdFunding.getContribution(funder1, campaignId);
        uint256 funder2ContributionAfter = crowdFunding.getContribution(funder2, campaignId);

        assertEq(funder1ContributionAfter, funder1ContributionBefore + contribution1);

        assertEq(funder2ContributionAfter, funder2ContributionBefore + contribution2);
    }

    /**
     * @notice Verifies that a contributor's contribution to one campaign
     *         is independent from their contribution to another campaign.
     * @param targetAmount1 Target amount of the first campaign.
     * @param targetAmount2 Target amount of the second campaign.
     * @param funder Contributor funding both campaigns.
     * @param faucet ETH amount assigned to the contributor.
     * @param contribution1 Amount contributed to the first campaign.
     * @param contribution2 Amount contributed to the second campaign.
     */
    function testFuzz_fund_ContributionsAreIndependentAcrossCampaigns(
        uint256 targetAmount1,
        uint256 targetAmount2,
        address funder,
        uint256 faucet,
        uint256 contribution1,
        uint256 contribution2
    ) external {
        vm.assume(funder != creator);

        faucet = bound(faucet, 4 ether, 100 ether);

        targetAmount1 = bound(targetAmount1, 1 ether, type(uint256).max);
        targetAmount2 = bound(targetAmount2, 1 ether, type(uint256).max);

        contribution1 = bound(contribution1, 1 ether, faucet / 2);
        contribution2 = bound(contribution2, 1 ether, faucet / 4);

        uint256 campaignId1 = _createCampaign(campaignTitle, targetAmount1, deadline);

        uint256 campaignId2 = _createCampaign("Base IPO", targetAmount2, deadline);

        _faucet(funder, faucet);

        vm.prank(funder);
        crowdFunding.fund{value: contribution1}(campaignId1);

        vm.prank(funder);
        crowdFunding.fund{value: contribution2}(campaignId2);

        assertEq(crowdFunding.getContribution(funder, campaignId1), contribution1);

        assertEq(crowdFunding.getContribution(funder, campaignId2), contribution2);
    }

    /**
     * @notice Verifies that funding an ended campaign reverts.
     * @param funder Contributor attempting to fund.
     * @param contribution Amount attempted to fund.
     * @param faucet ETH amount assigned to the contributor.
     */
    function testFuzz_fund_RevertsForEndedCampaign(address funder, uint256 contribution, uint256 faucet) external {
        faucet = bound(faucet, 2 ether, 100 ether);
        contribution = bound(contribution, 1 ether, faucet / 2);

        vm.assume(funder != creator);

        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _faucet(funder, faucet);
        _warpToEnd(campaignId);

        vm.expectRevert(CrowdFunding.CampaignNotActive.selector);

        vm.prank(funder);
        crowdFunding.fund{value: contribution}(campaignId);
    }

    /**
     * @notice Verifies that funding one campaign does not modify the
     *         state of another campaign.
     * @param targetAmount1 Target amount of the first campaign.
     * @param targetAmount2 Target amount of the second campaign.
     * @param funder Contributor.
     * @param faucet ETH amount assigned to the contributor.
     * @param contribution Amount funded into the first campaign.
     */
    function testFuzz_fund_DoesNotChangeAnotherCampaignState(
        uint256 targetAmount1,
        uint256 targetAmount2,
        address funder,
        uint256 faucet,
        uint256 contribution
    ) external {
        vm.assume(funder != creator);

        faucet = bound(faucet, 4 ether, 100 ether);

        targetAmount1 = bound(targetAmount1, 1 ether, type(uint256).max);
        targetAmount2 = bound(targetAmount2, 1 ether, type(uint256).max);

        contribution = bound(contribution, 1 ether, faucet / 2);

        uint256 campaignId1 = _createCampaign(campaignTitle, targetAmount1, deadline);

        uint256 campaignId2 = _createCampaign("Base IPO", targetAmount2, deadline);

        _faucet(funder, faucet);

        vm.prank(funder);
        crowdFunding.fund{value: contribution}(campaignId1);

        uint256 campaign1RaisedAmount = crowdFunding.getRaisedAmount(campaignId1);

        (,, bool withdrawn, bool cancelled, uint256 campaign2TargetAmount, uint256 campaign2RaisedAmount,) =
            crowdFunding.getCampaignDetails(campaignId2);

        assertEq(campaign1RaisedAmount, contribution);

        assertFalse(withdrawn);
        assertFalse(cancelled);
        assertEq(campaign2TargetAmount, targetAmount2);
        assertEq(campaign2RaisedAmount, 0);
    }

    /**
     * @notice Verifies that a contributor receives exactly their recorded
     *         contribution when refunding a failed campaign.
     * @param funder Contributor receiving the refund.
     * @param faucet ETH amount assigned to the contributor.
     * @param contribution Amount contributed per funding operation.
     * @param targetAmount Campaign target amount.
     */
    function testFuzz_refund_RefundsExactContribution(
        address funder,
        uint256 faucet,
        uint256 contribution,
        uint256 targetAmount
    ) external {
        vm.assume(funder.code.length == 0);
        vm.assume(uint160(funder) > 0x13);
        vm.assume(funder != creator);

        faucet = bound(faucet, 3 ether, 100 ether);
        contribution = bound(contribution, 1 ether, faucet / 3);
        targetAmount = bound(targetAmount, faucet + 1 ether, faucet * 3);

        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _faucet(funder, faucet);

        _fund(funder, contribution, campaignId);
        _fund(funder, contribution, campaignId);
        _fund(funder, contribution, campaignId);

        uint256 funderContribution = crowdFunding.getContribution(funder, campaignId);

        uint256 userBalanceBefore = funder.balance;

        _warpToEnd(campaignId);

        vm.prank(funder);
        crowdFunding.refund(campaignId);

        uint256 userBalanceAfter = funder.balance;

        assertEq(userBalanceAfter, userBalanceBefore + funderContribution);
    }

    /**
     * @notice Verifies that a successful refund removes the contributor's
     *         recorded contribution.
     * @param funder Contributor requesting the refund.
     * @param faucet ETH amount assigned to the contributor.
     * @param contribution Amount contributed per funding operation.
     * @param targetAmount Campaign target amount.
     */
    function testFuzz_refund_RemovesContributorBalance(
        address funder,
        uint256 faucet,
        uint256 contribution,
        uint256 targetAmount
    ) external {
        vm.assume(funder.code.length == 0);
        vm.assume(uint160(funder) > 0x13);
        vm.assume(funder != creator);

        faucet = bound(faucet, 2 ether, 100 ether);
        contribution = bound(contribution, 1 ether, faucet / 2);
        targetAmount = bound(targetAmount, contribution * 3, contribution * 4);

        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _faucet(funder, faucet);

        _fund(funder, contribution, campaignId);
        _fund(funder, contribution, campaignId);

        _warpToEnd(campaignId);

        vm.prank(funder);
        crowdFunding.refund(campaignId);

        uint256 contributionAfter = crowdFunding.getContribution(funder, campaignId);

        assertEq(contributionAfter, 0);
    }

    /**
     * @notice Verifies that refund does not modify the campaign's
     *         lifetime raised amount.
     * @param funder Contributor requesting the refund.
     * @param faucet ETH amount assigned to the contributor.
     * @param contribution Amount contributed per funding operation.
     * @param targetAmount Campaign target amount.
     */
    function testFuzz_refund_DoesNotChangeRaisedAmount(
        address funder,
        uint256 faucet,
        uint256 contribution,
        uint256 targetAmount
    ) external {
        vm.assume(funder.code.length == 0);
        vm.assume(uint160(funder) > 0x13);
        vm.assume(funder != creator);

        faucet = bound(faucet, 2 ether, 100 ether);
        contribution = bound(contribution, 1 ether, faucet / 2);
        targetAmount = bound(targetAmount, contribution * 3, contribution * 4);

        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _faucet(funder, faucet);

        _fund(funder, contribution, campaignId);
        _fund(funder, contribution, campaignId);

        _warpToEnd(campaignId);

        uint256 raisedAmountBefore = crowdFunding.getRaisedAmount(campaignId);

        vm.prank(funder);
        crowdFunding.refund(campaignId);

        uint256 raisedAmountAfter = crowdFunding.getRaisedAmount(campaignId);

        assertEq(raisedAmountAfter, raisedAmountBefore);
    }

    /**
     * @notice Verifies that refund reverts when the campaign is not failed.
     * @param funder Contributor attempting the refund.
     * @param faucet ETH amount assigned to the contributor.
     * @param contribution Amount contributed per funding operation.
     * @param targetAmount Campaign target amount.
     */
    function testFuzz_refund_RevertsForNonFailedCampaign(
        address funder,
        uint256 faucet,
        uint256 contribution,
        uint256 targetAmount
    ) external {
        vm.assume(funder.code.length == 0);
        vm.assume(uint160(funder) > 0x13);
        vm.assume(funder != creator);

        faucet = bound(faucet, 2 ether, 100 ether);
        contribution = bound(contribution, 1 ether, faucet / 2);
        targetAmount = bound(targetAmount, contribution, contribution * 2);

        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _faucet(funder, faucet);

        _fund(funder, contribution, campaignId);
        _fund(funder, contribution, campaignId);

        _warpToEnd(campaignId);

        vm.expectRevert(CrowdFunding.CampaignNotFailed.selector);

        vm.prank(funder);
        crowdFunding.refund(campaignId);
    }

    /**
     * @notice Verifies that the creator receives exactly the campaign's
     *         raised amount after a successful campaign.
     * @param funder Contributor funding the campaign.
     * @param faucet ETH amount assigned to the contributor.
     * @param targetAmount Campaign target amount.
     * @param contribution Amount contributed per funding operation.
     */
    function testFuzz_withdraw_TransfersExactRaisedAmountToCreator(
        address funder,
        uint256 faucet,
        uint256 targetAmount,
        uint256 contribution
    ) external {
        vm.assume(funder.code.length == 0);
        vm.assume(uint160(funder) > 0x13);
        vm.assume(funder != creator);

        faucet = bound(faucet, 3 ether, 100 ether);
        contribution = bound(contribution, 1 ether, faucet / 3);
        targetAmount = bound(targetAmount, contribution, contribution * 2);

        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        uint256 creatorBalanceBefore = creator.balance;

        _faucet(funder, faucet);

        _fund(funder, contribution, campaignId);
        _fund(funder, contribution, campaignId);
        _fund(funder, contribution, campaignId);

        _warpToEnd(campaignId);

        vm.prank(creator);
        crowdFunding.withdraw(campaignId);

        uint256 raisedAmount = crowdFunding.getRaisedAmount(campaignId);

        uint256 creatorBalanceAfter = creator.balance;

        assertEq(creatorBalanceAfter, creatorBalanceBefore + raisedAmount);
    }

    /**
     * @notice Verifies that an address other than the campaign creator
     *         cannot withdraw campaign funds.
     * @param funder Contributor funding the campaign.
     * @param faucet ETH amount assigned to the contributor.
     * @param targetAmount Campaign target amount.
     * @param contribution Amount contributed per funding operation.
     * @param campaignCreator Unauthorized withdrawal caller.
     */
    function testFuzz_withdraw_RevertsForNonCreator(
        address funder,
        uint256 faucet,
        uint256 targetAmount,
        uint256 contribution,
        address campaignCreator
    ) external {
        vm.assume(funder.code.length == 0);
        vm.assume(uint160(funder) > 0x13);

        vm.assume(campaignCreator != creator);
        vm.assume(funder != creator);

        faucet = bound(faucet, 3 ether, 100 ether);
        contribution = bound(contribution, 1 ether, faucet / 3);
        targetAmount = bound(targetAmount, contribution, contribution * 2);

        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _faucet(funder, faucet);

        _fund(funder, contribution, campaignId);
        _fund(funder, contribution, campaignId);
        _fund(funder, contribution, campaignId);

        _warpToEnd(campaignId);

        vm.expectRevert(CrowdFunding.OnlyCreatorCanWithdraw.selector);

        vm.prank(campaignCreator);
        crowdFunding.withdraw(campaignId);
    }

    /**
     * @notice Verifies that a campaign cannot be withdrawn from twice.
     * @param funder Contributor funding the campaign.
     * @param faucet ETH amount assigned to the contributor.
     * @param targetAmount Campaign target amount.
     * @param contribution Amount contributed per funding operation.
     */
    function testFuzz_withdraw_RevertsForAlreadyWithdrawnCampaign(
        address funder,
        uint256 faucet,
        uint256 targetAmount,
        uint256 contribution
    ) external {
        vm.assume(funder.code.length == 0);
        vm.assume(uint160(funder) > 0x13);
        vm.assume(funder != creator);

        faucet = bound(faucet, 3 ether, 100 ether);
        contribution = bound(contribution, 1 ether, faucet / 3);
        targetAmount = bound(targetAmount, contribution, contribution * 2);

        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _faucet(funder, faucet);

        _fund(funder, contribution, campaignId);
        _fund(funder, contribution, campaignId);
        _fund(funder, contribution, campaignId);

        _warpToEnd(campaignId);

        vm.startPrank(creator);

        crowdFunding.withdraw(campaignId);

        vm.expectRevert(CrowdFunding.CampaignNotSuccessful.selector);

        crowdFunding.withdraw(campaignId);

        vm.stopPrank();
    }
}
