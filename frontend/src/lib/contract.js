import { ethers } from 'ethers';
import CrowdFundingAbi from '../abi/CrowdFunding.json';

export const CROWDFUNDING_ABI = CrowdFundingAbi;

export const CONTRACT_ADDRESS =
  import.meta.env.VITE_CONTRACT_ADDRESS?.trim() ||
  '0x00C4F1e5169D84Bf0ac772cAE48aaa1e469c50EE';

export const TARGET_CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID || 11155111);
export const TARGET_CHAIN_NAME = 'Sepolia';
export const READ_RPC_URL =
  import.meta.env.VITE_RPC_URL?.trim() ||
  'https://ethereum-sepolia-rpc.publicnode.com';
export const EXPLORER_URL = 'https://sepolia.etherscan.io';

export const CONTRACT_INTERFACE = new ethers.Interface(CROWDFUNDING_ABI);

const ERROR_MESSAGES = {
  EmptyTitleNotAllowed: 'Please give your campaign a clear, non-empty title.',
  InvalidDeadline: 'Campaign duration must be between 1 and 365 days.',
  InvalidTargetAmount: 'Your funding goal must be greater than 0 ETH.',
  CampaignNotFound: "We couldn't find that campaign on the contract.",
  OnlyCreatorCanCancel: 'Only the person who started this campaign can cancel it.',
  CannotBeCancelled: 'Campaigns can only be cancelled while open and before any pledges arrive.',
  InvalidAmount: 'Please enter a contribution greater than 0 ETH.',
  CampaignNotActive: 'This campaign has already closed and is no longer accepting pledges.',
  CampaignNotFailed: 'Refunds are only available if a campaign finishes below its goal.',
  RefundFailed: 'The refund transfer could not be completed by your wallet.',
  NoContribution: "You don't have an unclaimed contribution on this campaign.",
  CampaignNotSuccessful: 'Funds unlock for withdrawal only after the deadline passes with the goal met.',
  WithdrawFailed: 'The withdrawal transfer could not be completed.',
  OnlyCreatorCanWithdraw: 'Only the campaign creator can withdraw these funds.',
  DirectEtherNotAllowed: 'Direct ETH transfers are blocked — please pledge through a campaign.',
  CreatorCannotContribute: "Campaign creators can't contribute to their own campaigns.",
  ReentrancyGuardReentrantCall: 'Transaction blocked to protect against a duplicate call.',
};

/**
 * Computes campaign status identically to CrowdFunding.sol's getCampaignStatus.
 */
export function deriveCampaignStatus(campaign, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (campaign.cancelled) return 'CANCELLED';
  if (nowSeconds < campaign.deadline) return 'ACTIVE';
  if (campaign.raisedAmount >= campaign.targetAmount) {
    return campaign.withdrawn ? 'WITHDRAWN' : 'SUCCESSFUL';
  }
  return 'FAILED';
}

/**
 * Decodes Solidity custom errors and common wallet errors into calm, human-readable text.
 */
export function parseContractError(err) {
  if (!err) return 'Something unexpected happened. Please try again.';

  if (err.code === 'ACTION_REJECTED' || err.code === 4001) {
    return 'No worries — you cancelled the transaction in your wallet.';
  }

  const rawData = err?.data || err?.info?.error?.data || err?.error?.data;
  if (typeof rawData === 'string' && rawData.startsWith('0x') && rawData.length >= 10) {
    try {
      const parsed = CONTRACT_INTERFACE.parseError(rawData);
      if (parsed?.name && ERROR_MESSAGES[parsed.name]) {
        return ERROR_MESSAGES[parsed.name];
      }
    } catch {
      // Fall through to string matching
    }
  }

  const message = String(err?.shortMessage || err?.reason || err?.message || '');
  for (const [errorName, friendly] of Object.entries(ERROR_MESSAGES)) {
    if (message.includes(errorName)) return friendly;
  }

  if (message.toLowerCase().includes('insufficient funds')) {
    return "Your wallet doesn't have enough ETH to cover this pledge plus gas.";
  }

  if (message.toLowerCase().includes('user rejected')) {
    return 'No worries — you declined the wallet request.';
  }

  return message || 'The transaction could not be completed.';
}
