import { ethers } from 'ethers';

export function shortenAddress(address) {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function formatEth(weiBigInt, maxDecimals = 4) {
  try {
    const formatted = ethers.formatEther(weiBigInt ?? 0n);
    const num = Number(formatted);
    if (!Number.isFinite(num)) return formatted;
    if (num === 0) return '0';
    if (num < 0.0001) return '<0.0001';
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxDecimals,
    });
  } catch {
    return '0';
  }
}

export function formatProgressPercent(raisedWei, targetWei) {
  if (!targetWei || targetWei <= 0n) return 0;
  const basisPoints = Number((raisedWei * 10000n) / targetWei);
  return Math.min(100, Math.max(0, Math.round(basisPoints / 100)));
}

export function formatRawPercent(raisedWei, targetWei) {
  if (!targetWei || targetWei <= 0n) return 0;
  const basisPoints = Number((raisedWei * 10000n) / targetWei);
  return Math.round(basisPoints / 100);
}

export function formatCountdown(deadlineSeconds, nowSeconds = Math.floor(Date.now() / 1000)) {
  const diff = deadlineSeconds - nowSeconds;
  if (diff <= 0) return 'Deadline passed';

  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  const mins = Math.floor((diff % 3600) / 60);

  if (days > 1) return `${days} days left`;
  if (days === 1) return `1 day, ${hours}h left`;
  if (hours >= 1) return `${hours}h ${mins}m left`;
  return `${Math.max(1, mins)}m left`;
}

export function formatDate(timestampSeconds) {
  return new Date(timestampSeconds * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(timestampSeconds, nowSeconds = Math.floor(Date.now() / 1000)) {
  const diff = Math.max(0, nowSeconds - timestampSeconds);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export const STATUS_META = {
  ACTIVE: {
    label: 'Open for Support',
    shortLabel: 'Active',
    pillClass: 'bg-[#536B83]/12 text-[#536B83] border-[#536B83]/25',
    dotClass: 'bg-[#536B83]',
    description: 'Accepting contributions until the deadline.',
  },
  SUCCESSFUL: {
    label: 'Goal Reached · Ready to Withdraw',
    shortLabel: 'Successful',
    pillClass: 'bg-[#A5B5A5]/30 text-[#242C35] border-[#A5B5A5]/60',
    dotClass: 'bg-[#6F886F]',
    description: 'Deadline passed and goal met. Creator can withdraw.',
  },
  WITHDRAWN: {
    label: 'Completed & Withdrawn',
    shortLabel: 'Withdrawn',
    pillClass: 'bg-[#A5B5A5]/22 text-[#242C35] border-[#A5B5A5]/50',
    dotClass: 'bg-[#7A907A]',
    description: 'Funds were safely delivered to the campaign creator.',
  },
  FAILED: {
    label: 'Goal Missed · Refunds Open',
    shortLabel: 'Refundable',
    pillClass: 'bg-[#F1E3DF] text-[#8E4C3E] border-[#B66A5A]/30',
    dotClass: 'bg-[#B66A5A]',
    description: 'Deadline passed below target. Supporters can claim full refunds.',
  },
  CANCELLED: {
    label: 'Cancelled by Creator',
    shortLabel: 'Cancelled',
    pillClass: 'bg-[#242C35]/8 text-[#525D68] border-[#242C35]/15',
    dotClass: 'bg-[#78828D]',
    description: 'Closed by the creator before any contributions were made.',
  },
};
