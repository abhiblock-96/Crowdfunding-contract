import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Copy,
  Check,
  Clock,
  HeartHandshake,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ArrowDownToLine,
  RotateCcw,
  Ban,
  History,
} from 'lucide-react';
import {
  shortenAddress,
  formatEth,
  formatProgressPercent,
  formatRawPercent,
  formatCountdown,
  formatDate,
  formatRelativeTime,
  STATUS_META,
} from '../lib/format';
import { CampaignCoverArt, CreatorAvatar } from './OrganicMotifs';

const QUICK_AMOUNTS = ['0.05', '0.1', '0.25', '0.5'];

export function CampaignModal({
  campaign,
  events,
  activeAccount,
  nowSeconds,
  pendingAction,
  onClose,
  onFund,
  onWithdraw,
  onRefund,
  onCancel,
  onConnectWallet,
}) {
  const [pledgeAmount, setPledgeAmount] = useState('0.1');
  const [formError, setFormError] = useState('');
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    setFormError('');
    setConfirmCancel(false);
    setPledgeAmount('0.1');
  }, [campaign?.id]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!campaign) return null;

  const statusMeta = STATUS_META[campaign.status] || STATUS_META.ACTIVE;
  const pct = formatProgressPercent(campaign.raisedAmount, campaign.targetAmount);
  const rawPct = formatRawPercent(campaign.raisedAmount, campaign.targetAmount);
  const goalMet = campaign.raisedAmount >= campaign.targetAmount;

  const isCreator =
    activeAccount &&
    campaign.creator.toLowerCase() === activeAccount.toLowerCase();
  const hasContribution = campaign.userContribution > 0n;
  const canCancel =
    isCreator && campaign.status === 'ACTIVE' && campaign.raisedAmount === 0n;
  const canWithdraw = isCreator && campaign.status === 'SUCCESSFUL';
  const canRefund = hasContribution && campaign.status === 'FAILED';
  const canFund = !isCreator && campaign.status === 'ACTIVE';

  const campaignEvents = events.filter((e) => e.campaignId === campaign.id);

  const handleCopyCreator = async () => {
    try {
      await navigator.clipboard.writeText(campaign.creator);
      setCopiedAddr(true);
      setTimeout(() => setCopiedAddr(false), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleSubmitFund = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!activeAccount) {
      onConnectWallet();
      return;
    }
    try {
      await onFund(campaign.id, pledgeAmount);
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleWithdraw = async () => {
    setFormError('');
    try {
      await onWithdraw(campaign.id);
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleRefund = async () => {
    setFormError('');
    try {
      await onRefund(campaign.id);
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleCancel = async () => {
    setFormError('');
    try {
      await onCancel(campaign.id);
      setConfirmCancel(false);
    } catch (err) {
      setFormError(err.message);
    }
  };

  const deadlinePassed = nowSeconds >= campaign.deadline;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#242C35]/40 p-4 backdrop-blur-xs overflow-y-auto"
      >
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          className="relative my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[24px] border border-[#D6D4CA] bg-[#FAF9F6] shadow-2xl"
        >
          {/* Cover Banner */}
          <div className="relative">
            <CampaignCoverArt id={campaign.id} title={campaign.title} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close campaign details"
              className="absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-full border border-[#D6D4CA] bg-[#FAF9F6]/95 text-[#242C35] transition-colors hover:bg-[#E9E8E2] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="absolute top-3.5 left-4 flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${statusMeta.pillClass}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
                {statusMeta.label}
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-7">
            {/* Title & Creator */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="font-mono text-xs text-[#525D68]">
                  Campaign #{campaign.id}
                </span>
                <h2 className="mt-1 font-serif text-2xl font-medium leading-tight text-[#242C35] sm:text-3xl">
                  {campaign.title}
                </h2>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2.5 text-sm text-[#525D68]">
              <CreatorAvatar address={campaign.creator} size={26} />
              <span>Created by</span>
              <button
                type="button"
                onClick={handleCopyCreator}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D6D4CA] bg-[#E9E8E2] px-2.5 py-0.5 font-mono text-xs text-[#242C35] hover:border-[#536B83] cursor-pointer"
              >
                {isCreator ? `You (${shortenAddress(campaign.creator)})` : shortenAddress(campaign.creator)}
                {copiedAddr ? (
                  <Check className="h-3 w-3 text-[#546E54]" />
                ) : (
                  <Copy className="h-3 w-3 text-[#525D68]" />
                )}
              </button>
            </div>

            {/* Funding Progress Card */}
            <div className="mt-6 rounded-2xl border border-[#D6D4CA] bg-[#E9E8E2]/80 p-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-[#525D68]">
                    Pledged so far
                  </p>
                  <p className="mt-1 font-serif text-3xl font-medium text-[#242C35]">
                    {formatEth(campaign.raisedAmount, 4)} ETH
                    <span className="ml-2 font-sans text-sm font-normal text-[#525D68]">
                      of {formatEth(campaign.targetAmount, 4)} ETH goal
                    </span>
                  </p>
                </div>
                <span className="rounded-full bg-[#FAF9F6] px-3 py-1 font-mono text-sm font-semibold text-[#536B83] border border-[#D6D4CA]">
                  {rawPct}% funded
                </span>
              </div>

              <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-[#FAF9F6]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className={`h-full rounded-full ${
                    campaign.status === 'FAILED'
                      ? 'bg-[#B66A5A]'
                      : goalMet
                      ? 'bg-[#7A947A]'
                      : 'bg-[#536B83]'
                  }`}
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-[#FAF9F6] px-3.5 py-2.5 border border-[#D6D4CA]/70">
                  <span className="block text-[11px] uppercase tracking-wider text-[#525D68]">
                    Deadline
                  </span>
                  <span className="mt-0.5 block text-sm font-medium text-[#242C35]">
                    {formatDate(campaign.deadline)}
                  </span>
                </div>
                <div className="rounded-xl bg-[#FAF9F6] px-3.5 py-2.5 border border-[#D6D4CA]/70">
                  <span className="block text-[11px] uppercase tracking-wider text-[#525D68]">
                    Time Window
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-sm font-medium text-[#242C35]">
                    <Clock className="h-3.5 w-3.5 text-[#536B83]" />
                    {formatCountdown(campaign.deadline, nowSeconds)}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#FAF9F6] px-3.5 py-2.5 border border-[#D6D4CA]/70">
                  <span className="block text-[11px] uppercase tracking-wider text-[#525D68]">
                    Your Contribution
                  </span>
                  <span className="mt-0.5 block font-mono text-sm font-semibold text-[#536B83]">
                    {formatEth(campaign.userContribution, 4)} ETH
                  </span>
                </div>
              </div>
            </div>

            {/* Lifecycle Stepper */}
            <div className="mt-5 rounded-2xl border border-[#D6D4CA] bg-[#FAF9F6] p-4">
              <p className="text-xs font-medium text-[#525D68] mb-3">
                How this campaign resolves
              </p>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  {
                    step: '1. Collecting',
                    done: deadlinePassed || campaign.status === 'CANCELLED',
                    active: campaign.status === 'ACTIVE',
                    desc: 'Open until deadline',
                  },
                  {
                    step: '2. Deadline',
                    done: deadlinePassed,
                    active: false,
                    desc: formatDate(campaign.deadline),
                  },
                  {
                    step: '3. Settlement',
                    done: campaign.status === 'WITHDRAWN',
                    active:
                      campaign.status === 'SUCCESSFUL' ||
                      campaign.status === 'FAILED',
                    desc:
                      campaign.status === 'CANCELLED'
                        ? 'Cancelled early'
                        : goalMet
                        ? 'Creator withdraws'
                        : 'Full refunds open',
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className={`rounded-xl border p-2.5 ${
                      item.active
                        ? 'border-[#536B83] bg-[#536B83]/8'
                        : item.done
                        ? 'border-[#A5B5A5]/60 bg-[#A5B5A5]/15'
                        : 'border-[#D6D4CA] bg-[#E9E8E2]/45'
                    }`}
                  >
                    <p className="font-semibold text-[#242C35]">{item.step}</p>
                    <p className="mt-0.5 text-[11px] text-[#525D68]">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Error Banner */}
            {formError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#B66A5A]/40 bg-[#F1E3DF] px-4 py-3 text-sm text-[#7D3E31]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Contextual Action Area */}
            <div className="mt-5 space-y-3">
              {/* Supporter Fund Form */}
              {canFund && (
                <form
                  onSubmit={handleSubmitFund}
                  className="rounded-2xl border border-[#536B83]/30 bg-[#E9E8E2]/65 p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-serif text-lg font-medium text-[#242C35]">
                      <HeartHandshake className="h-5 w-5 text-[#536B83]" />
                      Back this campaign
                    </h3>
                    {goalMet && (
                      <span className="rounded-full bg-[#A5B5A5]/35 px-2.5 py-0.5 text-[11px] font-medium text-[#242C35]">
                        Goal met — extra support still welcome
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-[#525D68]">
                    Your ETH stays safely escrowed in the contract. If the goal isn&apos;t met by {formatDate(campaign.deadline)}, you can claim a full refund.
                  </p>

                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {QUICK_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setPledgeAmount(amt)}
                        className={`rounded-full border px-3 py-1 font-mono text-xs font-medium transition-colors cursor-pointer ${
                          pledgeAmount === amt
                            ? 'border-[#536B83] bg-[#536B83] text-[#FAF9F6]'
                            : 'border-[#D6D4CA] bg-[#FAF9F6] text-[#242C35] hover:border-[#536B83]'
                        }`}
                      >
                        {amt} ETH
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                    <div className="relative flex-1">
                      <input
                        type="number"
                        step="any"
                        min="0.0001"
                        value={pledgeAmount}
                        onChange={(e) => setPledgeAmount(e.target.value)}
                        placeholder="0.1"
                        className="w-full rounded-xl border border-[#D6D4CA] bg-[#FAF9F6] py-2.5 pl-4 pr-14 font-mono text-sm text-[#242C35] focus:border-[#536B83] focus:outline-none"
                        required
                      />
                      <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-medium text-[#525D68]">
                        ETH
                      </span>
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={Boolean(pendingAction)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#536B83] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#44596E] disabled:opacity-60 cursor-pointer"
                    >
                      {pendingAction ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {pendingAction}
                        </>
                      ) : !activeAccount ? (
                        'Connect Wallet to Pledge'
                      ) : (
                        'Send Pledge'
                      )}
                    </motion.button>
                  </div>
                </form>
              )}

              {/* Creator on Active Campaign */}
              {isCreator && campaign.status === 'ACTIVE' && (
                <div className="rounded-2xl border border-[#D6D4CA] bg-[#E9E8E2]/65 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#242C35]">
                        You&apos;re the creator of this campaign
                      </p>
                      <p className="mt-0.5 text-xs text-[#525D68]">
                        {goalMet
                          ? `Your goal is met! Funds will unlock for withdrawal once the deadline passes on ${formatDate(campaign.deadline)}.`
                          : 'Creators cannot contribute to their own campaign. Once the deadline passes and the goal is met, you can withdraw here.'}
                      </p>
                    </div>

                    {canCancel && !confirmCancel && (
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(true)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#B66A5A]/45 bg-[#FAF9F6] px-3.5 py-1.5 text-xs font-medium text-[#8E4C3E] hover:bg-[#F1E3DF] cursor-pointer"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Cancel Campaign
                      </button>
                    )}
                  </div>

                  {canCancel && confirmCancel && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B66A5A]/35 bg-[#F1E3DF] p-3">
                      <span className="text-xs text-[#7D3E31]">
                        Since no contributions have arrived yet, you can permanently cancel this campaign.
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmCancel(false)}
                          className="rounded-lg bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-[#242C35] cursor-pointer"
                        >
                          Keep Open
                        </button>
                        <button
                          type="button"
                          onClick={handleCancel}
                          disabled={Boolean(pendingAction)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#B66A5A] px-3 py-1 text-xs font-medium text-[#FAF9F6] hover:opacity-90 cursor-pointer"
                        >
                          {pendingAction && <Loader2 className="h-3 w-3 animate-spin" />}
                          Confirm Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Creator Withdraw */}
              {canWithdraw && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#A5B5A5] bg-[#DCE4DC]/65 p-5">
                  <div>
                    <p className="flex items-center gap-2 font-serif text-lg font-medium text-[#242C35]">
                      <ShieldCheck className="h-5 w-5 text-[#4B664B]" />
                      Goal reached — ready to withdraw
                    </p>
                    <p className="mt-0.5 text-xs text-[#525D68]">
                      Claim {formatEth(campaign.raisedAmount, 4)} ETH to your creator wallet.
                    </p>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={handleWithdraw}
                    disabled={Boolean(pendingAction)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#536B83] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#44596E] cursor-pointer disabled:opacity-60"
                  >
                    {pendingAction ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowDownToLine className="h-4 w-4" />
                    )}
                    Withdraw {formatEth(campaign.raisedAmount, 3)} ETH
                  </motion.button>
                </div>
              )}

              {/* Supporter Refund */}
              {canRefund && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#B66A5A]/45 bg-[#F1E3DF] p-5">
                  <div>
                    <p className="flex items-center gap-2 font-serif text-lg font-medium text-[#242C35]">
                      <RotateCcw className="h-5 w-5 text-[#8E4C3E]" />
                      Your refund is ready
                    </p>
                    <p className="mt-0.5 text-xs text-[#525D68]">
                      This campaign ended short of its goal. Reclaim your full{' '}
                      <span className="font-mono font-semibold text-[#242C35]">
                        {formatEth(campaign.userContribution, 4)} ETH
                      </span>
                      .
                    </p>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={handleRefund}
                    disabled={Boolean(pendingAction)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#B66A5A] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] hover:opacity-90 cursor-pointer disabled:opacity-60"
                  >
                    {pendingAction ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RotateCcw className="h-4 w-4" />
                    )}
                    Claim Refund
                  </motion.button>
                </div>
              )}
            </div>

            {/* Recent Ledger Events */}
            <div className="mt-7 border-t border-[#D6D4CA] pt-5">
              <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#525D68]">
                <History className="h-3.5 w-3.5 text-[#536B83]" />
                Recent Campaign Activity
              </h4>

              {campaignEvents.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-[#D6D4CA] bg-[#E9E8E2]/35 px-4 py-3 text-xs text-[#525D68]">
                  No on-chain activity recorded yet for this campaign.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {campaignEvents.slice(0, 8).map((evt) => {
                    const isSelf =
                      activeAccount &&
                      evt.actor &&
                      evt.actor.toLowerCase() === activeAccount.toLowerCase();
                    let label = 'Updated campaign';
                    if (evt.type === 'CampaignFunded') {
                      label = `pledged ${formatEth(evt.amount, 4)} ETH`;
                    } else if (evt.type === 'CampaignCreated') {
                      label = `launched this campaign with a ${formatEth(evt.amount, 3)} ETH goal`;
                    } else if (evt.type === 'WithdrawSuccessfull') {
                      label = `withdrew ${formatEth(evt.amount, 4)} ETH`;
                    } else if (evt.type === 'Refunded') {
                      label = `claimed a ${formatEth(evt.amount, 4)} ETH refund`;
                    } else if (evt.type === 'CampaignCancelled') {
                      label = 'cancelled the campaign';
                    }

                    return (
                      <li
                        key={evt.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#D6D4CA]/70 bg-[#E9E8E2]/45 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CreatorAvatar
                            address={evt.actor || campaign.creator}
                            size={22}
                          />
                          <p className="truncate text-[#242C35]">
                            <span className="font-mono font-medium">
                              {isSelf
                                ? 'You'
                                : shortenAddress(evt.actor || campaign.creator)}
                            </span>{' '}
                            <span className="text-[#525D68]">{label}</span>
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] text-[#525D68]">
                          {formatRelativeTime(evt.timestamp, nowSeconds)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
