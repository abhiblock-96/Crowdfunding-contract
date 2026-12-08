import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sprout, Calendar, Coins, AlertCircle, Loader2 } from 'lucide-react';
import { formatDate } from '../lib/format';

const DURATION_PRESETS = [7, 14, 30, 60];
const GOAL_PRESETS = ['0.5', '1', '2.5', '5'];

export function CreateCampaignModal({
  isOpen,
  activeAccount,
  pendingAction,
  onClose,
  onCreate,
  onConnectWallet,
}) {
  const [title, setTitle] = useState('');
  const [targetEth, setTargetEth] = useState('1.5');
  const [durationDays, setDurationDays] = useState('30');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const daysNum = Number(durationDays);
  const validDays = Number.isInteger(daysNum) && daysNum >= 1 && daysNum <= 365;
  const previewEndTimestamp =
    Math.floor(Date.now() / 1000) + (validDays ? daysNum : 30) * 86400;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!activeAccount) {
      onConnectWallet();
      return;
    }
    try {
      await onCreate({ title, targetEth, durationDays });
      setTitle('');
      setTargetEth('1.5');
      setDurationDays('30');
      onClose();
    } catch (err) {
      setError(err.message);
    }
  };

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
          className="my-auto w-full max-w-lg rounded-[24px] border border-[#D6D4CA] bg-[#FAF9F6] p-6 shadow-2xl sm:p-7"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D6D4CA] bg-[#E9E8E2]">
                <Sprout className="h-5 w-5 text-[#536B83]" />
              </div>
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#242C35]">
                  Start a Campaign
                </h2>
                <p className="text-xs text-[#525D68]">
                  Published directly to the CrowdFunding smart contract
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D6D4CA] bg-[#E9E8E2] text-[#242C35] hover:bg-[#D6D4CA]/60 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* Title */}
            <div>
              <label
                htmlFor="campaign-title"
                className="block text-sm font-medium text-[#242C35]"
              >
                What are you raising funds for?
              </label>
              <input
                id="campaign-title"
                type="text"
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Community Tool Library & Weekend Repair Cafe"
                className="mt-1.5 w-full rounded-xl border border-[#D6D4CA] bg-[#E9E8E2]/45 px-4 py-2.5 text-sm text-[#242C35] placeholder:text-[#525D68]/70 focus:border-[#536B83] focus:bg-[#FAF9F6] focus:outline-none"
                required
              />
              <p className="mt-1 text-xs text-[#525D68]">
                Stored permanently on-chain. Keep it clear and descriptive.
              </p>
            </div>

            {/* Goal */}
            <div>
              <label
                htmlFor="campaign-goal"
                className="flex items-center gap-1.5 text-sm font-medium text-[#242C35]"
              >
                <Coins className="h-4 w-4 text-[#536B83]" />
                Funding goal (ETH)
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {GOAL_PRESETS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setTargetEth(g)}
                    className={`rounded-full border px-3 py-1 font-mono text-xs font-medium transition-colors cursor-pointer ${
                      targetEth === g
                        ? 'border-[#536B83] bg-[#536B83] text-[#FAF9F6]'
                        : 'border-[#D6D4CA] bg-[#E9E8E2]/65 text-[#242C35] hover:border-[#536B83]'
                    }`}
                  >
                    {g} ETH
                  </button>
                ))}
              </div>
              <div className="relative mt-2">
                <input
                  id="campaign-goal"
                  type="number"
                  step="any"
                  min="0.0001"
                  value={targetEth}
                  onChange={(e) => setTargetEth(e.target.value)}
                  className="w-full rounded-xl border border-[#D6D4CA] bg-[#E9E8E2]/45 py-2.5 pl-4 pr-14 font-mono text-sm text-[#242C35] focus:border-[#536B83] focus:bg-[#FAF9F6] focus:outline-none"
                  required
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs font-medium text-[#525D68]">
                  ETH
                </span>
              </div>
            </div>

            {/* Duration */}
            <div>
              <label
                htmlFor="campaign-days"
                className="flex items-center gap-1.5 text-sm font-medium text-[#242C35]"
              >
                <Calendar className="h-4 w-4 text-[#536B83]" />
                Campaign duration (1–365 days)
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {DURATION_PRESETS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDurationDays(String(d))}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      Number(durationDays) === d
                        ? 'border-[#536B83] bg-[#536B83] text-[#FAF9F6]'
                        : 'border-[#D6D4CA] bg-[#E9E8E2]/65 text-[#242C35] hover:border-[#536B83]'
                    }`}
                  >
                    {d} days
                  </button>
                ))}
              </div>
              <input
                id="campaign-days"
                type="number"
                min="1"
                max="365"
                step="1"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="mt-2 w-full rounded-xl border border-[#D6D4CA] bg-[#E9E8E2]/45 px-4 py-2.5 font-mono text-sm text-[#242C35] focus:border-[#536B83] focus:bg-[#FAF9F6] focus:outline-none"
                required
              />
            </div>

            {/* Plain-English Promise Summary */}
            <div className="rounded-2xl border border-[#A5B5A5]/70 bg-[#DCE4DC]/50 p-4 text-xs leading-relaxed text-[#242C35]">
              <p className="font-semibold">Before you publish:</p>
              <p className="mt-1 text-[#525D68]">
                Your campaign will close on{' '}
                <strong className="text-[#242C35]">
                  {formatDate(previewEndTimestamp)}
                </strong>
                . If it raises at least{' '}
                <strong className="font-mono text-[#242C35]">
                  {targetEth || '0'} ETH
                </strong>{' '}
                by then, you can withdraw the full amount. If it doesn&apos;t, supporters can claim full refunds.
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#B66A5A]/45 bg-[#F1E3DF] px-3.5 py-2.5 text-xs text-[#7D3E31]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-[#D6D4CA] bg-[#E9E8E2] px-4 py-2 text-sm font-medium text-[#242C35] hover:bg-[#D6D4CA]/70 cursor-pointer"
              >
                Cancel
              </button>
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={Boolean(pendingAction)}
                className="inline-flex items-center gap-2 rounded-full bg-[#536B83] px-6 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#44596E] disabled:opacity-60 cursor-pointer"
              >
                {pendingAction ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {pendingAction}
                  </>
                ) : !activeAccount ? (
                  'Connect Wallet to Publish'
                ) : (
                  'Publish Campaign'
                )}
              </motion.button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
