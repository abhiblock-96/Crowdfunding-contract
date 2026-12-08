import React from 'react';
import { motion } from 'framer-motion';
import {
  Wallet,
  Compass,
  BookmarkCheck,
  LogOut,
  Loader2,
} from 'lucide-react';
import { shortenAddress, formatEth } from '../lib/format';
import { CreatorAvatar, HearthLogo } from './OrganicMotifs';

export function Header({
  activeTab,
  setActiveTab,
  actionNeededCount,
  activeAccount,
  activeBalance,
  isConnecting,
  onConnectWallet,
  onDisconnectWallet,
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#D6D4CA] bg-[#FAF9F6]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => setActiveTab('explore')}
          className="group flex items-center gap-3 text-left focus:outline-none"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D6D4CA] bg-[#E9E8E2] transition-colors group-hover:border-[#536B83]/50">
            <HearthLogo size={22} />
          </div>
          <div>
            <span className="block font-serif text-lg font-medium leading-tight tracking-tight text-[#242C35]">
              CrowdFi
            </span>
            <span className="block text-xs text-[#525D68]">
              Community Crowdfunding
            </span>
          </div>
        </button>

        {/* Center Tabs */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-full border border-[#D6D4CA] bg-[#E9E8E2]/80 p-1 md:flex"
        >
          {[
            { id: 'explore', label: 'Explore', icon: Compass },
            {
              id: 'activity',
              label: 'My Activity',
              icon: BookmarkCheck,
              badge: actionNeededCount,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                  isActive ? 'text-[#242C35]' : 'text-[#525D68] hover:text-[#242C35]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="header-tab-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#FAF9F6] shadow-xs border border-[#D6D4CA]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Icon className="h-4 w-4 text-[#536B83]" />
                  {tab.label}
                  {tab.badge > 0 && (
                    <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#536B83] px-1.5 text-[11px] font-semibold text-[#FAF9F6]">
                      {tab.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          {/* Wallet Pill */}
          {activeAccount ? (
            <div className="flex items-center gap-2 rounded-full border border-[#D6D4CA] bg-[#E9E8E2] py-1 pl-1.5 pr-2.5">
              <CreatorAvatar address={activeAccount} size={26} />
              <div className="hidden text-left leading-tight lg:block">
                <span className="block font-mono text-xs font-medium text-[#242C35]">
                  {shortenAddress(activeAccount)}
                </span>
                <span className="block font-mono text-[11px] text-[#525D68]">
                  {formatEth(activeBalance ?? 0n, 3)} ETH
                </span>
              </div>
              <span className="font-mono text-xs font-medium text-[#242C35] lg:hidden">
                {shortenAddress(activeAccount)}
              </span>
              <button
                type="button"
                onClick={onDisconnectWallet}
                title="Disconnect wallet"
                className="ml-0.5 rounded-full p-1 text-[#525D68] hover:bg-[#FAF9F6] hover:text-[#242C35] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={onConnectWallet}
              disabled={isConnecting}
              className="inline-flex items-center gap-2 rounded-full border border-[#536B83]/35 bg-[#FAF9F6] px-3.5 py-2 text-sm font-medium text-[#242C35] transition-colors hover:border-[#536B83] hover:bg-[#E9E8E2] cursor-pointer disabled:opacity-60"
            >
              {isConnecting ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#536B83]" />
              ) : (
                <Wallet className="h-4 w-4 text-[#536B83]" />
              )}
              <span>{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
            </motion.button>
          )}
        </div>
      </div>

      {/* Mobile Tabs */}
      <div className="flex items-center justify-between gap-2 border-t border-[#D6D4CA]/70 px-4 py-2 md:hidden">
        <div className="flex items-center gap-1">
          {[
            { id: 'explore', label: 'Explore' },
            { id: 'activity', label: 'My Activity', badge: actionNeededCount },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#E9E8E2] text-[#242C35] border border-[#D6D4CA]'
                  : 'text-[#525D68]'
              }`}
            >
              {tab.label}
              {tab.badge > 0 ? ` (${tab.badge})` : ''}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
