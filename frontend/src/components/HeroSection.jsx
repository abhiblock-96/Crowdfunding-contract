import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, RefreshCw, ArrowRight } from 'lucide-react';
import { formatEth } from '../lib/format';
import { HeroIllustration } from './OrganicMotifs';

export function HeroSection({ campaigns, onOpenCreate }) {
  const totalRaised = campaigns.reduce((acc, c) => acc + c.raisedAmount, 0n);
  const activeCount = campaigns.filter((c) => c.status === 'ACTIVE').length;
  const completedCount = campaigns.filter(
    (c) => c.status === 'SUCCESSFUL' || c.status === 'WITHDRAWN'
  ).length;

  return (
    <section className="mx-auto max-w-6xl px-4 pt-8 pb-6 sm:px-6 sm:pt-12">
      {/* Editorial Hero Card */}
      <div className="grid items-center gap-8 rounded-[28px] border border-[#D6D4CA] bg-[#E9E8E2]/65 p-6 sm:p-10 lg:grid-cols-[1.35fr_0.65fr]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#D6D4CA] bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-[#536B83]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#6F886F]" />
            All-or-nothing escrow
          </div>

          <h1 className="font-serif text-3xl font-medium tracking-tight text-[#242C35] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
            Back real ideas with transparent,{' '}
            <span className="italic text-[#536B83]">community-held</span>{' '}
            trust.
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#525D68]">
            Every pledge stays safely inside the contract until the deadline. When a campaign reaches its goal, the creator unlocks the funds. If it falls short, every supporter can reclaim 100% of their ETH.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-2 rounded-full bg-[#536B83] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] shadow-xs hover:bg-[#44596E] cursor-pointer"
            >
              Launch a Campaign
              <ArrowRight className="h-4 w-4" />
            </motion.button>

            <div className="flex items-center gap-2 rounded-full border border-[#D6D4CA] bg-[#FAF9F6]/80 px-3.5 py-2 text-xs text-[#525D68]">
              <RefreshCw className="h-3.5 w-3.5 text-[#536B83]" />
              <span>Automatic pull-refunds · Zero platform fees</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="hidden justify-self-center lg:flex"
        >
          <HeroIllustration />
        </motion.div>
      </div>

      {/* Warm Stat Strip */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {[
          {
            label: 'Total Community Pledged',
            value: `${formatEth(totalRaised, 3)} ETH`,
            hint: 'Held or delivered',
          },
          {
            label: 'Open Campaigns',
            value: `${activeCount}`,
            hint: 'Currently welcoming contributions',
          },
          {
            label: 'Goals Reached',
            value: `${completedCount}`,
            hint: `Out of ${campaigns.length} total campaigns`,
          },
        ].map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 + idx * 0.06 }}
            className="rounded-2xl border border-[#D6D4CA] bg-[#E9E8E2]/80 px-5 py-4"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-[#525D68]">
              {stat.label}
            </p>
            <p className="mt-1 font-serif text-2xl font-medium text-[#242C35]">
              {stat.value}
            </p>
            <p className="mt-0.5 text-xs text-[#525D68]">{stat.hint}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
