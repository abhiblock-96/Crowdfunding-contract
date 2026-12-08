import React from 'react';
import { motion } from 'framer-motion';
import { Clock, ArrowUpRight, HeartHandshake, CheckCircle2, RotateCcw } from 'lucide-react';
import {
  shortenAddress,
  formatEth,
  formatProgressPercent,
  formatRawPercent,
  formatCountdown,
  STATUS_META,
} from '../lib/format';
import { CampaignCoverArt, CreatorAvatar } from './OrganicMotifs';

export function CampaignCard({
  campaign,
  activeAccount,
  nowSeconds,
  index = 0,
  onSelect,
}) {
  const statusMeta = STATUS_META[campaign.status] || STATUS_META.ACTIVE;
  const pct = formatProgressPercent(campaign.raisedAmount, campaign.targetAmount);
  const rawPct = formatRawPercent(campaign.raisedAmount, campaign.targetAmount);
  const isCreator =
    activeAccount &&
    campaign.creator.toLowerCase() === activeAccount.toLowerCase();
  const hasContribution = campaign.userContribution > 0n;
  const goalMet = campaign.raisedAmount >= campaign.targetAmount;

  const needsWithdraw = isCreator && campaign.status === 'SUCCESSFUL';
  const needsRefund = hasContribution && campaign.status === 'FAILED';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.04, 0.24) }}
      whileHover={{ y: -3 }}
      onClick={() => onSelect(campaign)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(campaign);
        }
      }}
      className="group flex cursor-pointer flex-col justify-between rounded-[20px] border border-[#D6D4CA] bg-[#E9E8E2] transition-shadow hover:border-[#536B83]/55 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#536B83]/40"
    >
      <div>
        {/* Warm deterministic cover art */}
        <div className="relative">
          <CampaignCoverArt id={campaign.id} title={campaign.title} />
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium backdrop-blur-xs ${statusMeta.pillClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
              {statusMeta.shortLabel}
            </span>
            <span className="rounded-full border border-[#D6D4CA] bg-[#FAF9F6]/90 px-2.5 py-0.5 font-mono text-[11px] text-[#525D68]">
              #{campaign.id}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-5">
          <h3 className="font-serif text-xl font-medium leading-snug text-[#242C35] transition-colors group-hover:text-[#536B83]">
            {campaign.title}
          </h3>

          {/* Creator pill */}
          <div className="mt-3 flex items-center gap-2 text-xs text-[#525D68]">
            <CreatorAvatar address={campaign.creator} size={22} />
            <span>Started by</span>
            <span className="font-mono font-medium text-[#242C35]">
              {isCreator ? 'You' : shortenAddress(campaign.creator)}
            </span>
            {isCreator && (
              <span className="rounded-full bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#536B83] border border-[#D6D4CA]">
                Creator
              </span>
            )}
          </div>

          {/* Progress */}
          <div className="mt-5 rounded-xl border border-[#D6D4CA]/80 bg-[#FAF9F6] p-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="font-mono text-base font-semibold text-[#242C35]">
                  {formatEth(campaign.raisedAmount, 3)} ETH
                </span>
                <span className="ml-1.5 text-xs text-[#525D68]">
                  of {formatEth(campaign.targetAmount, 3)} ETH goal
                </span>
              </div>
              <span
                className={`font-mono text-xs font-semibold ${
                  goalMet ? 'text-[#546E54]' : 'text-[#536B83]'
                }`}
              >
                {rawPct}%
              </span>
            </div>

            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E9E8E2]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className={`h-full rounded-full ${
                  campaign.status === 'FAILED'
                    ? 'bg-[#B66A5A]'
                    : goalMet
                    ? 'bg-[#7A947A]'
                    : 'bg-[#536B83]'
                }`}
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between text-xs text-[#525D68]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#536B83]" />
                {formatCountdown(campaign.deadline, nowSeconds)}
              </span>
              {goalMet && campaign.status === 'ACTIVE' && (
                <span className="font-medium text-[#546E54]">
                  Goal met · still open
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer / Contextual Hint */}
      <div className="flex items-center justify-between border-t border-[#D6D4CA]/80 px-5 py-3.5">
        {needsWithdraw ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B664B]">
            <CheckCircle2 className="h-4 w-4" />
            Ready to withdraw funds
          </span>
        ) : needsRefund ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8E4C3E]">
            <RotateCcw className="h-4 w-4" />
            Claim {formatEth(campaign.userContribution, 3)} ETH refund
          </span>
        ) : hasContribution ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#536B83]">
            <HeartHandshake className="h-4 w-4" />
            You backed {formatEth(campaign.userContribution, 3)} ETH
          </span>
        ) : (
          <span className="text-xs text-[#525D68]">
            {campaign.status === 'ACTIVE'
              ? isCreator
                ? 'Manage campaign'
                : 'Back this idea'
              : 'View details'}
          </span>
        )}

        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#536B83] transition-transform group-hover:translate-x-0.5">
          Open
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </motion.article>
  );
}
