import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  RefreshCw,
  ArrowUpDown,
  AlertCircle,
  Wallet,
  Sprout,
  HeartHandshake,
  ExternalLink,
} from 'lucide-react';
import {
  CONTRACT_ADDRESS,
  TARGET_CHAIN_ID,
  TARGET_CHAIN_NAME,
  EXPLORER_URL,
} from './lib/contract';
import { shortenAddress } from './lib/format';
import { useCrowdFunding } from './hooks/useCrowdFunding';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { CampaignCard } from './components/CampaignCard';
import { CampaignModal } from './components/CampaignModal';
import { CreateCampaignModal } from './components/CreateCampaignModal';
import { ToastStack } from './components/ToastStack';
import { HearthLogo } from './components/OrganicMotifs';

const STATUS_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'ACTIVE', label: 'Open' },
  { id: 'SUCCESSFUL', label: 'Ready to Withdraw' },
  { id: 'FAILED', label: 'Refunds Open' },
  { id: 'WITHDRAWN', label: 'Completed' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

export default function App() {
  const {
    activeAccount,
    activeBalance,
    walletChainId,
    isConnecting,
    connectWallet,
    disconnectWallet,
    switchToTargetNetwork,
    campaigns,
    events,
    isLoadingCampaigns,
    readError,
    refreshCampaigns,
    pendingAction,
    toasts,
    dismissToast,
    nowSeconds,
    createCampaign,
    fundCampaign,
    withdrawCampaign,
    refundCampaign,
    cancelCampaign,
  } = useCrowdFunding();

  const [activeTab, setActiveTab] = useState('explore');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const [selectedCampaignId, setSelectedCampaignId] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedCampaignId) || null,
    [campaigns, selectedCampaignId]
  );

  // Personal views & actionable items
  const myCreated = useMemo(() => {
    if (!activeAccount) return [];
    const lower = activeAccount.toLowerCase();
    return campaigns.filter((c) => c.creator.toLowerCase() === lower);
  }, [activeAccount, campaigns]);

  const myBacked = useMemo(() => {
    if (!activeAccount) return [];
    return campaigns.filter((c) => c.userContribution > 0n);
  }, [activeAccount, campaigns]);

  const actionNeededCount = useMemo(() => {
    const withdrawable = myCreated.filter((c) => c.status === 'SUCCESSFUL').length;
    const refundable = myBacked.filter((c) => c.status === 'FAILED').length;
    return withdrawable + refundable;
  }, [myCreated, myBacked]);

  // Filtered & sorted explore list
  const filteredCampaigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = campaigns.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.creator.toLowerCase().includes(q) ||
        String(c.id) === q
      );
    });

    const sorted = [...list];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => b.id - a.id);
    } else if (sortBy === 'ending') {
      sorted.sort((a, b) => {
        if (a.status === 'ACTIVE' && b.status !== 'ACTIVE') return -1;
        if (b.status === 'ACTIVE' && a.status !== 'ACTIVE') return 1;
        return a.deadline - b.deadline;
      });
    } else if (sortBy === 'most_funded') {
      sorted.sort((a, b) =>
        b.raisedAmount > a.raisedAmount ? 1 : b.raisedAmount < a.raisedAmount ? -1 : 0
      );
    } else if (sortBy === 'closest') {
      sorted.sort((a, b) => {
        const ratioA =
          a.targetAmount > 0n ? Number((a.raisedAmount * 1000n) / a.targetAmount) : 0;
        const ratioB =
          b.targetAmount > 0n ? Number((b.raisedAmount * 1000n) / b.targetAmount) : 0;
        return ratioB - ratioA;
      });
    }
    return sorted;
  }, [campaigns, searchQuery, sortBy, statusFilter]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#242C35] paper-grain">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        actionNeededCount={actionNeededCount}
        activeAccount={activeAccount}
        activeBalance={activeBalance}
        isConnecting={isConnecting}
        onConnectWallet={connectWallet}
        onDisconnectWallet={disconnectWallet}
      />

      <main className="flex-1 pb-16">
        <HeroSection
          campaigns={campaigns}
          onOpenCreate={() => setIsCreateOpen(true)}
        />

        {/* Wrong network prompt when connected wallet is not on Sepolia */}
        {activeAccount && walletChainId && Number(walletChainId) !== TARGET_CHAIN_ID && (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 mb-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#A5B5A5] bg-[#DCE4DC]/65 px-5 py-3.5 text-sm text-[#242C35]">
              <span>
                Your wallet is connected to chain <strong className="font-mono">{walletChainId}</strong>. Switch to{' '}
                <strong>{TARGET_CHAIN_NAME}</strong> to create or fund campaigns.
              </span>
              <button
                type="button"
                onClick={switchToTargetNetwork}
                className="rounded-full bg-[#536B83] px-4 py-1.5 text-xs font-medium text-[#FAF9F6] hover:bg-[#44596E] cursor-pointer"
              >
                Switch to {TARGET_CHAIN_NAME}
              </button>
            </div>
          </div>
        )}

        {/* Read error */}
        {readError && (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B66A5A]/45 bg-[#F1E3DF] px-5 py-4 text-sm text-[#7D3E31]">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{readError}</span>
              </div>
              <button
                type="button"
                onClick={refreshCampaigns}
                className="rounded-full bg-[#FAF9F6] px-3.5 py-1.5 text-xs font-medium text-[#242C35] border border-[#D6D4CA] cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* TAB 1: EXPLORE */}
        {activeTab === 'explore' && (
          <section className="mx-auto max-w-6xl px-4 sm:px-6">
            {/* Toolbar */}
            <div className="flex flex-col gap-4 rounded-2xl border border-[#D6D4CA] bg-[#E9E8E2]/65 p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                {/* Search */}
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525D68]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search campaigns by title, #ID, or creator..."
                    className="w-full rounded-full border border-[#D6D4CA] bg-[#FAF9F6] py-2 pl-10 pr-4 text-sm text-[#242C35] placeholder:text-[#525D68]/75 focus:border-[#536B83] focus:outline-none"
                  />
                </div>

                {/* Sort & Refresh */}
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-2 rounded-full border border-[#D6D4CA] bg-[#FAF9F6] px-3.5 py-1.5 text-xs text-[#242C35]">
                    <ArrowUpDown className="h-3.5 w-3.5 text-[#536B83]" />
                    <label htmlFor="sort-select" className="sr-only">
                      Sort campaigns
                    </label>
                    <select
                      id="sort-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="bg-transparent font-medium focus:outline-none cursor-pointer"
                    >
                      <option value="newest">Newest first</option>
                      <option value="ending">Ending soon</option>
                      <option value="most_funded">Most funded</option>
                      <option value="closest">Closest to goal</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={refreshCampaigns}
                    disabled={isLoadingCampaigns}
                    title="Refresh on-chain campaigns"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D6D4CA] bg-[#FAF9F6] text-[#536B83] hover:border-[#536B83] cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${isLoadingCampaigns ? 'animate-spin' : ''}`}
                    />
                  </button>
                </div>
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {STATUS_FILTERS.map((f) => {
                  const active = statusFilter === f.id;
                  const count =
                    f.id === 'ALL'
                      ? campaigns.length
                      : campaigns.filter((c) => c.status === f.id).length;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStatusFilter(f.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${active
                        ? 'border-[#536B83] bg-[#536B83] text-[#FAF9F6]'
                        : 'border-[#D6D4CA] bg-[#FAF9F6] text-[#525D68] hover:border-[#536B83]/60 hover:text-[#242C35]'
                        }`}
                    >
                      <span>{f.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] ${active
                          ? 'bg-[#FAF9F6]/20 text-[#FAF9F6]'
                          : 'bg-[#E9E8E2] text-[#525D68]'
                          }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grid */}
            {isLoadingCampaigns && campaigns.length === 0 ? (
              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-80 animate-pulse rounded-[20px] border border-[#D6D4CA] bg-[#E9E8E2]/60"
                  />
                ))}
              </div>
            ) : filteredCampaigns.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-8 rounded-[24px] border border-dashed border-[#D6D4CA] bg-[#E9E8E2]/45 px-6 py-14 text-center"
              >
                <Sprout className="mx-auto h-10 w-10 text-[#A5B5A5]" />
                <h3 className="mt-3 font-serif text-2xl font-medium text-[#242C35]">
                  No matching campaigns yet
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-[#525D68]">
                  Try clearing your search filter, or be the first to launch a community campaign right here.
                </p>
                <div className="mt-5 flex justify-center gap-3">
                  {statusFilter !== 'ALL' || searchQuery ? (
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('ALL');
                        setSearchQuery('');
                      }}
                      className="rounded-full border border-[#D6D4CA] bg-[#FAF9F6] px-4 py-2 text-sm font-medium text-[#242C35] cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(true)}
                    className="rounded-full bg-[#536B83] px-5 py-2 text-sm font-medium text-[#FAF9F6] hover:bg-[#44596E] cursor-pointer"
                  >
                    Start a Campaign
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                layout
                className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
              >
                <AnimatePresence mode="popLayout">
                  {filteredCampaigns.map((c, idx) => (
                    <CampaignCard
                      key={c.id}
                      campaign={c}
                      index={idx}
                      activeAccount={activeAccount}
                      nowSeconds={nowSeconds}
                      onSelect={(item) => setSelectedCampaignId(item.id)}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </section>
        )}

        {/* TAB 2: MY ACTIVITY */}
        {activeTab === 'activity' && (
          <section className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
            {!activeAccount ? (
              <div className="rounded-[24px] border border-[#D6D4CA] bg-[#E9E8E2]/65 p-10 text-center">
                <Wallet className="mx-auto h-10 w-10 text-[#536B83]" />
                <h2 className="mt-3 font-serif text-2xl font-medium text-[#242C35]">
                  Connect your wallet to see your activity
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-[#525D68]">
                  Track campaigns you&apos;ve started, withdraw completed goals, or claim refunds on missed campaigns.
                </p>
                <button
                  type="button"
                  onClick={connectWallet}
                  className="mt-5 rounded-full bg-[#536B83] px-6 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#44596E] cursor-pointer"
                >
                  Connect Wallet
                </button>
              </div>
            ) : (
              <>
                {actionNeededCount > 0 && (
                  <div className="rounded-2xl border border-[#A5B5A5] bg-[#DCE4DC]/65 px-5 py-4 text-sm text-[#242C35]">
                    <strong>{actionNeededCount} item{actionNeededCount > 1 ? 's' : ''} ready for you:</strong>{' '}
                    Open any highlighted campaign below to withdraw reached funds or claim your refund.
                  </div>
                )}

                {/* Created Campaigns */}
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="flex items-center gap-2 font-serif text-2xl font-medium text-[#242C35]">
                        <Sprout className="h-5 w-5 text-[#536B83]" />
                        Campaigns You Started
                      </h2>
                      <p className="text-sm text-[#525D68]">
                        Manage open goals, cancel before pledges arrive, or withdraw once funded.
                      </p>
                    </div>
                    <span className="rounded-full border border-[#D6D4CA] bg-[#E9E8E2] px-3 py-1 font-mono text-xs text-[#242C35]">
                      {myCreated.length}
                    </span>
                  </div>

                  {myCreated.length === 0 ? (
                    <div className="mt-4 rounded-2xl border border-dashed border-[#D6D4CA] bg-[#E9E8E2]/40 p-8 text-center">
                      <p className="text-sm text-[#525D68]">
                        You haven&apos;t started a campaign yet with this address.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsCreateOpen(true)}
                        className="mt-3 rounded-full bg-[#536B83] px-4 py-2 text-xs font-medium text-[#FAF9F6] cursor-pointer"
                      >
                        Launch your first campaign
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                      {myCreated.map((c, idx) => (
                        <CampaignCard
                          key={c.id}
                          campaign={c}
                          index={idx}
                          activeAccount={activeAccount}
                          nowSeconds={nowSeconds}
                          onSelect={(item) => setSelectedCampaignId(item.id)}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Backed Campaigns */}
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="flex items-center gap-2 font-serif text-2xl font-medium text-[#242C35]">
                        <HeartHandshake className="h-5 w-5 text-[#536B83]" />
                        Campaigns You Backed
                      </h2>
                      <p className="text-sm text-[#525D68]">
                        Every pledge you&apos;ve made and any refundable contributions.
                      </p>
                    </div>
                    <span className="rounded-full border border-[#D6D4CA] bg-[#E9E8E2] px-3 py-1 font-mono text-xs text-[#242C35]">
                      {myBacked.length}
                    </span>
                  </div>

                  {myBacked.length === 0 ? (
                    <div className="mt-4 rounded-2xl border border-dashed border-[#D6D4CA] bg-[#E9E8E2]/40 p-8 text-center">
                      <p className="text-sm text-[#525D68]">
                        You haven&apos;t backed any campaigns with this address yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('explore')}
                        className="mt-3 rounded-full border border-[#D6D4CA] bg-[#FAF9F6] px-4 py-2 text-xs font-medium text-[#242C35] cursor-pointer"
                      >
                        Browse open campaigns
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                      {myBacked.map((c, idx) => (
                        <CampaignCard
                          key={c.id}
                          campaign={c}
                          index={idx}
                          activeAccount={activeAccount}
                          nowSeconds={nowSeconds}
                          onSelect={(item) => setSelectedCampaignId(item.id)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        )}
      </main>

      {/* Signature Story Footer */}
      <footer className="border-t border-[#D6D4CA] bg-[#E9E8E2]/75 py-8">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">

          <p className="mt-3.5 font-serif text-base italic text-[#242C35]">
            &ldquo;Every pledge stays in the contract - never in a middleman&rsquo;s pocket.&rdquo;
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 border-t border-[#D6D4CA]/80 pt-4 text-xs text-[#525D68]">
            <span className="font-semibold text-[#242C35]">CrowdFi</span>
            <span aria-hidden="true">·</span>
            <span aria-hidden="true">·</span>
            <a
              href={`${EXPLORER_URL}/address/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[#536B83] hover:underline"
            >
              {shortenAddress(CONTRACT_ADDRESS)}
              <ExternalLink className="h-3 w-3" />
            </a>
            <span aria-hidden="true">·</span>
            <span>{TARGET_CHAIN_NAME}</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <CampaignModal
        campaign={selectedCampaign}
        events={events}
        activeAccount={activeAccount}
        nowSeconds={nowSeconds}
        pendingAction={pendingAction}
        onClose={() => setSelectedCampaignId(null)}
        onFund={fundCampaign}
        onWithdraw={withdrawCampaign}
        onRefund={refundCampaign}
        onCancel={cancelCampaign}
        onConnectWallet={connectWallet}
      />

      <CreateCampaignModal
        isOpen={isCreateOpen}
        activeAccount={activeAccount}
        pendingAction={pendingAction}
        onClose={() => setIsCreateOpen(false)}
        onCreate={createCampaign}
        onConnectWallet={connectWallet}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
