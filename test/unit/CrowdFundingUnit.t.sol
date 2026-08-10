// SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

import {BaseContract} from "test/helper/BaseContract.t.sol";
import "src/CrowdFunding.sol";

contract CrowdFundingUnitTest is BaseContract {
    ////////////////////////////////////////////////////////////////
    ///                createCampaign
    ////////////////////////////////////////////////////////////////

    /**
     * @notice Ensures campaign creation reverts when the title is empty.
     */
    function test_createCampaign_EmptyTitleNotAllowed() external {
        vm.expectRevert(CrowdFunding.EmptyTitleNotAllowed.selector);

        _createCampaign("", targetAmount, deadline);
    }

    /**
     * @notice Ensures campaign creation reverts when the deadline is zero.
     */
    function test_createCampaign_ZeroDeadlineNotAllowed() external {
        vm.expectRevert(CrowdFunding.InvalidDeadline.selector);

        _createCampaign(campaignTitle, targetAmount, 0);
    }

    /**
     * @notice Ensures campaign creation reverts when the deadline exceeds one year.
     */
    function test_createCampaign_RevertIfDeadlineExceedsOneYear() external {
        vm.expectRevert(CrowdFunding.InvalidDeadline.selector);

        _createCampaign(campaignTitle, targetAmount, 366);
    }

    /**
     * @notice Ensures campaign creation reverts when the target amount is zero.
     */
    function test_createCampaign_RevertIfZeroTargetAmount() external {
        vm.expectRevert(CrowdFunding.InvalidTargetAmount.selector);

        _createCampaign(campaignTitle, 0, 2);
    }

    /**
     * @notice Ensures the target amount is correctly stored when a campaign is created.
     */
    function test_createCampaign_SetsTargetAmount() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        CrowdFunding.CampaignDetail memory campaign = crowdFunding.getCampaign(campaignId);

        assertEq(campaign.targetAmount, targetAmount);
    }

    /**
     * @notice Ensures the campaign creator is correctly stored when a campaign is created.
     */
    function test_createCampaign_SetsCreator() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        CrowdFunding.CampaignDetail memory campaign = crowdFunding.getCampaign(campaignId);

        assertEq(campaign.creator, creator);
    }

    /**
     * @notice Ensures the newly created campaign ID is stored in the campaign ID list.
     */
    function test_createCampaign_StoresCampaignId() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        uint256[] memory campaignIdList = crowdFunding.getCampaignIdList();

        assertEq(campaignIdList.length, 1);
        assertEq(campaignIdList[0], campaignId);
    }

    /**
     * @notice Ensures the campaign deadline is correctly calculated and stored.
     */
    function test_createCampaign_SetsDeadline() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        CrowdFunding.CampaignDetail memory campaign = crowdFunding.getCampaign(campaignId);

        uint256 expectedDeadline = block.timestamp + deadline * 1 days;

        assertEq(campaign.deadline, expectedDeadline);
    }

    /**
     * @notice Ensures the campaign ID increments sequentially for each new campaign.
     */
    function test_createCampaign_IncrementsCampaignId() external {
        uint256 campaignId1 = _createCampaign(campaignTitle, targetAmount, deadline);

        uint256 campaignId2 = _createCampaign("FTX ICO", targetAmount + 2 ether, deadline);

        assertEq(campaignId2, campaignId1 + 1);
    }

    /**
     * @notice Ensures the CampaignCreated event is emitted with the expected values.
     */
    function test_createCampaign_EmitsCampaignCreatedEvent() external {
        uint256 deadlineInDays = block.timestamp + deadline * 1 days;

        vm.expectEmit(true, true, false, true);

        emit CrowdFunding.CampaignCreated(1, creator, targetAmount, deadlineInDays);

        _createCampaign(campaignTitle, targetAmount, deadline);
    }

    ////////////////////////////////////////////////////////////////
    ///                cancelCampaign
    ////////////////////////////////////////////////////////////////

    /**
     * @notice Ensures an active campaign cannot be cancelled after its deadline.
     */
    function test_cancelCampaign_RevertIfCampaignNotActive() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _warpToEnd(campaignId);

        vm.expectRevert(CrowdFunding.CannotBeCancelled.selector);

        _cancelCampaign(campaignId);
    }

    /**
     * @notice Ensures a campaign cannot be cancelled after receiving funds.
     */
    function test_cancelCampaign_RevertIfCampaignAlreadyFunded() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _fund(campaignId, funder1);

        vm.expectRevert(CrowdFunding.CannotBeCancelled.selector);

        _cancelCampaign(campaignId);
    }

    /**
     * @notice Ensures cancellation reverts when the specified campaign does not exist.
     */
    function test_cancelCampaign_RevertIfCampaignDoesNotExist() external {
        vm.expectRevert(CrowdFunding.CampaignNotFound.selector);

        _cancelCampaign(999);
    }

    /**
     * @notice Ensures only the campaign creator can cancel a campaign.
     */
    function test_cancelCampaign_RevertIfNonCreatorCancels() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        vm.prank(funder1);

        vm.expectRevert(CrowdFunding.OnlyCreatorCanCancel.selector);

        crowdFunding.cancelCampaign(campaignId);
    }

    /**
     * @notice Ensures cancelling a campaign updates its cancelled status.
     */
    function test_cancelCampaign_SetsCampaignCancelled() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _cancelCampaign(campaignId);

        (,,, bool cancelled,,,) = crowdFunding.getCampaignDetails(campaignId);

        assertTrue(cancelled);
    }

    /**
     * @notice Ensures the CampaignCancelled event is emitted when a campaign is cancelled.
     */
    function test_cancelCampaign_EmitsCampaignCancelledEvent() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        vm.expectEmit(true, false, false, false);

        emit CrowdFunding.CampaignCancelled(campaignId);

        _cancelCampaign(campaignId);
    }

    ////////////////////////////////////////////////////////////////
    ///                Fund Campaign
    ////////////////////////////////////////////////////////////////

    /**
     * @notice Ensures funding reverts when the campaign deadline has passed.
     */
    function test_fund_RevertIfCampaignHasEnded() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _warpToEnd(campaignId);

        vm.expectRevert(CrowdFunding.CampaignNotActive.selector);

        _fund(campaignId, funder1);
    }

    /**
     * @notice Ensures funding reverts when the campaign has been cancelled.
     */
    function test_fund_RevertIfCampaignIsCancelled() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _cancelCampaign(campaignId);

        vm.expectRevert(CrowdFunding.CampaignNotActive.selector);

        _fund(campaignId, funder1);
    }

    /**
     * @notice Ensures funding reverts when no ETH is sent with the transaction.
     */
    function test_fund_RevertIfZeroAmount() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        vm.prank(funder1);

        vm.expectRevert(CrowdFunding.InvalidAmount.selector);

        crowdFunding.fund{value: 0}(campaignId);
    }

    /**
     * @notice Ensures the campaign raised amount increases by each funding contribution.
     */
    function test_fund_UpdatesRaisedAmount() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _fund(campaignId, funder1);
        _fund(campaignId, funder2);

        (,,,,, uint256 raisedAmount,) = crowdFunding.getCampaignDetails(campaignId);

        assertEq(raisedAmount, 6 ether);
    }

    /**
     * @notice Ensures a funder's contribution is correctly stored for the campaign.
     */
    function test_fund_SetsFunderContribution() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _fund(campaignId, funder1);

        uint256 contribution = crowdFunding.getContribution(funder1, campaignId);

        assertEq(contribution, 3 ether);
    }

    /**
     * @notice Ensures the fund function can be successfully called through a low-level external call.
     * @dev Encodes the fund function selector and campaign ID manually and sends ETH with the call.
     */
    function test_fund_FundThroughExternalLowLevelCall() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        vm.prank(funder1);

        (bool success,) =
            payable(address(crowdFunding)).call{value: 2 ether}(abi.encodeWithSignature("fund(uint256)", campaignId));

        assertTrue(success);

        assertEq(crowdFunding.getContribution(funder1, campaignId), 2 ether);
    }

    /**
     * @notice Verifies that the campaign creator cannot contribute funds to their own campaign.
     */
    function test_fund_CreatorCannotContribute() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _faucet(creator, 5 ether);
        vm.prank(creator);
        vm.expectRevert(CrowdFunding.CreatorCannotContribute.selector);
        crowdFunding.fund{value: contribution}(campaignId);
    }

    /**
     * @notice Ensures the CampaignFunded event is emitted with the expected values.
     */
    function test_fund_EmitsCampaignFundedEvent() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        vm.expectEmit(true, true, false, true);

        emit CrowdFunding.CampaignFunded(campaignId, funder1, contribution);

        _fund(campaignId, funder1);
    }

    ////////////////////////////////////////////////////////////////
    ///                refund Campaign
    ////////////////////////////////////////////////////////////////

    /**
     * @notice Ensures refunds revert when the campaign successfully reaches its target.
     */
    function test_refund_RevertIfCampaignIsSuccessful() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _makeCampaignSuccessful(campaignId);

        vm.expectRevert(CrowdFunding.CampaignNotFailed.selector);

        _refund(campaignId);
    }

    /**
     * @notice Ensures refunds revert after the campaign funds have already been withdrawn.
     */
    function test_refund_RevertIfCampaignIsCompleted() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _withdraw(campaignId);

        vm.expectRevert(CrowdFunding.CampaignNotFailed.selector);

        _refund(campaignId);
    }

    /**
     * @notice Ensures refunds revert when the caller has no contribution in the campaign.
     */
    function test_refund_RevertIfUserHasNoContribution() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _fund(campaignId, funder1);
        _warpToEnd(campaignId);

        vm.prank(funder2);

        vm.expectRevert(CrowdFunding.NoContribution.selector);

        crowdFunding.refund(campaignId);
    }

    /**
     * @notice Ensures refunds revert when the contributor cannot receive the refunded ETH.
     * @dev Uses the mock contract to simulate a recipient that rejects ETH transfers.
     */
    function test_refund_RevertIfRefundTransferFails() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _fund(campaignId, address(mockContract));
        _warpToEnd(campaignId);

        vm.prank(address(mockContract));

        vm.expectRevert(CrowdFunding.RefundFailed.selector);

        crowdFunding.refund(campaignId);
    }

    /**
     * @notice Ensures a contributor can successfully receive their refund after a failed campaign.
     */
    function test_refund_RefundsContribution() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _fund(campaignId, funder1);
        _warpToEnd(campaignId);

        _refund(campaignId);

        uint256 contribution = crowdFunding.getContribution(funder1, campaignId);

        assertEq(contribution, 0);
        assertEq(funder1.balance, 10 ether);
    }

    /**
     * @notice Ensures the Refunded event is emitted with the expected values.
     */
    function test_refund_EmitsRefundedEvent() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _fund(campaignId, funder1);
        _warpToEnd(campaignId);

        vm.expectEmit(true, true, false, true);

        emit CrowdFunding.Refunded(campaignId, funder1, contribution);

        _refund(campaignId);
    }

    ////////////////////////////////////////////////////////////////
    ///                    Withdraw Campaign
    ////////////////////////////////////////////////////////////////

    /**
     * @notice Ensures withdrawal reverts when the campaign has been cancelled.
     */
    function test_withdraw_RevertIfCampaignIsCancelled() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _cancelCampaign(campaignId);

        vm.expectRevert(CrowdFunding.CampaignNotSuccessful.selector);

        crowdFunding.withdraw(campaignId);
    }

    /**
     * @notice Ensures withdrawal reverts when the campaign fails to reach its target.
     */
    function test_withdraw_RevertIfCampaignHasFailed() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _warpToEnd(campaignId);

        vm.expectRevert(CrowdFunding.CampaignNotSuccessful.selector);

        crowdFunding.withdraw(campaignId);
    }

    /**
     * @notice Ensures withdrawal reverts while the campaign is still active.
     */
    function test_withdraw_RevertIfCampaignIsActive() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        vm.expectRevert(CrowdFunding.CampaignNotSuccessful.selector);

        crowdFunding.withdraw(campaignId);
    }

    /**
     * @notice Ensures only the campaign creator can withdraw campaign funds.
     */
    function test_withdraw_RevertIfNonCreatorWithdraws() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _makeCampaignSuccessful(campaignId);

        vm.prank(funder1);

        vm.expectRevert(CrowdFunding.OnlyCreatorCanWithdraw.selector);

        crowdFunding.withdraw(campaignId);
    }

    /**
     * @notice Ensures withdrawal reverts when the campaign creator cannot receive ETH.
     * @dev Uses the mock contract as the campaign creator to simulate a failed ETH transfer.
     */
    function test_withdraw_RevertIfCreatorCannotReceiveEther() external {
        vm.prank(address(mockContract));

        uint256 campaignId = crowdFunding.createCampaign(campaignTitle, targetAmount, deadline);

        _makeCampaignSuccessful(campaignId);

        vm.prank(address(mockContract));

        vm.expectRevert(CrowdFunding.WithdrawFailed.selector);

        crowdFunding.withdraw(campaignId);
    }

    /**
     * @notice Ensures the campaign creator successfully receives the raised funds.
     */
    function test_withdraw_CreatorReceivesCampaignFunds() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _withdraw(campaignId);

        uint256 raisedAmount = crowdFunding.getContribution(funder1, campaignId)
            + crowdFunding.getContribution(funder2, campaignId) + crowdFunding.getContribution(funder3, campaignId);

        assertEq(creator.balance, raisedAmount);
    }

    /**
     * @notice Ensures the campaign is marked as withdrawn after a successful withdrawal.
     */
    function test_withdraw_SetsCampaignWithdrawn() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _withdraw(campaignId);

        (,, bool withdrawn,,,,) = crowdFunding.getCampaignDetails(campaignId);

        assertTrue(withdrawn);
    }

    /**
     * @notice Ensures the WithdrawSuccessful event is emitted with the expected values.
     */
    function test_withdraw_EmitsWithdrawSuccessfulEvent() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _makeCampaignSuccessful(campaignId);

        (,,,,, uint256 raisedAmount,) = crowdFunding.getCampaignDetails(campaignId);

        vm.expectEmit(true, true, false, true);

        emit CrowdFunding.WithdrawSuccessfull(campaignId, creator, raisedAmount);

        vm.prank(creator);
        crowdFunding.withdraw(campaignId);
    }

    ////////////////////////////////////////////////////////////////
    ///                View Functions
    ////////////////////////////////////////////////////////////////

    /**
     * @notice Ensures getCampaignIdList returns all created campaign IDs.
     */
    function test_getCampaignIdList_ReturnsCampaignIds() external {
        _createCampaign(campaignTitle, targetAmount, deadline);
        _createCampaign("Base IPO", 5 ether, 10);
        _createCampaign("BNB ICO", 8 ether, 4);
        _createCampaign("ETH ICO", 6 ether, 6);

        uint256[] memory ids = crowdFunding.getCampaignIdList();

        assertEq(ids.length, 4);
        assertEq(ids[1], 2);
    }

    /**
     * @notice Ensures getRaisedAmount returns the total amount raised by a campaign.
     */
    function test_getRaisedAmount_ReturnsAmountRaised() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);
        _makeCampaignSuccessful(campaignId);

        uint256 raisedAmount = crowdFunding.getRaisedAmount(campaignId);
        assertEq(raisedAmount, 12 ether);
    }

    /**
     * @notice Ensures getRaisedAmount reverts for a non-existent campaign.
     */
    function test_getRaisedAmount_RevertIfCampaignDoesNotExist() external {
        vm.expectRevert(CrowdFunding.CampaignNotFound.selector);
        crowdFunding.getRaisedAmount(999);
    }

    /**
     * @notice Ensures getCampaign reverts for a non-existent campaign.
     */
    function test_getCampaign_RevertIfCampaignDoesNotExist() external {
        vm.expectRevert(CrowdFunding.CampaignNotFound.selector);
        crowdFunding.getCampaign(999);
    }

    /**
     * @notice Ensures getCampaign returns the stored campaign details.
     */
    function test_getCampaign_ReturnsCampaignDetails() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        CrowdFunding.CampaignDetail memory campaign = crowdFunding.getCampaign(campaignId);
        assertEq(campaign.creator, creator);
    }

    /**
     * @notice Ensures getContribution returns the contribution made by a funder.
     */
    function test_getContribution_ReturnsFunderContribution() external {
        uint256 campaignId = _createCampaign(campaignTitle, targetAmount, deadline);

        _fund(campaignId, funder1);

        uint256 contribution = crowdFunding.getContribution(funder1, campaignId);

        assertEq(contribution, 3 ether);
    }

    /**
     * @notice Ensures getContribution reverts for a non-existent campaign.
     */
    function test_getContribution_RevertIfCampaignDoesNotExist() external {
        vm.expectRevert(CrowdFunding.CampaignNotFound.selector);

        crowdFunding.getContribution(funder1, 999);
    }

    /**
     * @notice Ensures totalCampaigns returns the total number of created campaigns.
     */
    function test_totalCampaigns_ReturnsTotalNumberOfCampaigns() external {
        _createMultipleCampaign();

        uint256 numberOfCampaign = crowdFunding.totalCampaigns();

        assertEq(numberOfCampaign, 4);
    }

    /**
     * @notice Ensures getCampaignDetails reverts for a non-existent campaign.
     */
    function test_getCampaignDetails_RevertIfCampaignDoesNotExist() external {
        vm.expectRevert(CrowdFunding.CampaignNotFound.selector);

        crowdFunding.getCampaignDetails(999);
    }

    ////////////////////////////////////////////////////////////////
    ///                  Receive & Fallback
    ////////////////////////////////////////////////////////////////

    /**
     * @notice Ensures directly sending ETH to the contract reverts through receive().
     * @dev Uses an empty calldata payload, causing Solidity to route the call to receive().
     */
    function test_receive_RevertIfETHIsSentDirectly() external {
        (bool success,) = payable(address(crowdFunding)).call{value: 2 ether}("");

        assertFalse(success);
    }

    /**
     * @notice Ensures sending unknown calldata with ETH reverts through fallback().
     * @dev Uses an unrecognized function signature to trigger the fallback function.
     */
    function test_fallback_RevertIfETHIsSentDirectly() external {
        (bool success,) =
            payable(address(crowdFunding)).call{value: 2 ether}(abi.encodeWithSignature("transfer(address,uint256)"));

        assertFalse(success);
    }
}
