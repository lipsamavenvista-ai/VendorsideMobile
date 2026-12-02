import React, { useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { VendorAccount, VendorUserProfile } from '../../types/vendx';
import { GlobalOverview } from './GlobalOverview';
import { AccountSelector } from './AccountSelector';

interface UnifiedHomeScreenProps {
  accounts: VendorAccount[];
  activeAccount: VendorAccount | null;
  userProfile: VendorUserProfile;
  unreadNotifications: number;
  isLoading: boolean;
  error: string | null;
  mobileDark: boolean;
  onToggleMobileDark: () => void;
  onRetry: () => Promise<void> | void;
  onSelectAccount: (account: VendorAccount) => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  onOpenAccountSwitcher: () => void;
}

export const UnifiedHomeScreen: React.FC<UnifiedHomeScreenProps> = ({
  accounts,
  activeAccount,
  userProfile,
  unreadNotifications,
  isLoading,
  error,
  mobileDark,
  onToggleMobileDark,
  onRetry,
  onSelectAccount,
  onOpenNotifications,
  onOpenProfile,
  onOpenAccountSwitcher,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartY = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const totalUnread = accounts.reduce(
    (sum, a) => sum + (a.unreadNotifications ?? 0),
    0
  ) || unreadNotifications;

  const triggerRefresh = async () => {
    if (isRefreshing || isLoading) return;
    setIsRefreshing(true);
    try {
      await onRetry();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if ((scrollRef.current?.scrollTop ?? 0) <= 0) {
      touchStartY.current = e.touches[0].clientY;
    } else {
      touchStartY.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartY.current === null) return;
    const delta = e.touches[0].clientY - touchStartY.current;
    if (delta > 0 && (scrollRef.current?.scrollTop ?? 0) <= 0) {
      setPullDistance(Math.min(delta * 0.45, 72));
    }
  };

  const handleTouchEnd = () => {
    if (pullDistance >= 52) {
      void triggerRefresh();
    }
    touchStartY.current = null;
    setPullDistance(0);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#f8fafc] dark:bg-slate-950 text-[#0f172a] dark:text-slate-100">
      {/* Unified Multi-Account Header */}
      <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 pt-3 pb-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 px-2.5 rounded-lg bg-[#1F3965] text-white flex items-center justify-center font-extrabold text-sm tracking-tight shrink-0">
              VEND<span className="text-sky-300">X</span>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-none">
                Good morning,
              </div>
              <div className="text-sm font-bold text-[#0f172a] dark:text-slate-100 truncate mt-0.5">
                {userProfile.fullName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMobileDark}
              aria-label={mobileDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 vendx-press"
            >
              {mobileDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={`Notifications, ${totalUnread} unread`}
              className="relative w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 vendx-press"
            >
              <Bell className="w-4 h-4" />
              {totalUnread > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#1F3965] dark:bg-blue-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums vendx-pop-in">
                  {totalUnread > 99 ? '99+' : totalUnread}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Open user profile"
              className="w-9 h-9 rounded-lg bg-[#1F3965] dark:bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0 vendx-press"
            >
              {userProfile.initials}
            </button>
          </div>
        </div>

        {/* Active Context Quick Switch Bar */}
        {activeAccount && (
          <button
            type="button"
            onClick={onOpenAccountSwitcher}
            className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-left vendx-press"
          >
            <div className="min-w-0 flex items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                Active
              </span>
              <span className="text-xs font-semibold text-[#0f172a] dark:text-slate-100 truncate">
                {activeAccount.buyerOrgName}
              </span>
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                {activeAccount.accountId}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>
        )}
      </header>

      {/* Scrollable Unified Home Feed */}
      <div
        ref={scrollRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4 thin-scrollbar"
      >
        {(pullDistance > 8 || isRefreshing) && (
          <div
            style={{ height: isRefreshing ? 32 : Math.max(22, pullDistance * 0.5) }}
            className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#1F3965] dark:text-blue-400 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>
              {isRefreshing
                ? 'Refreshing multi-account summary...'
                : pullDistance >= 52
                  ? 'Release to refresh'
                  : 'Pull to refresh'}
            </span>
          </div>
        )}

        <GlobalOverview
          accounts={accounts}
          isLoading={isLoading}
          onQuickOpenAccount={onSelectAccount}
        />

        <AccountSelector
          accounts={accounts}
          activeAccountId={activeAccount?.id ?? null}
          isLoading={isLoading}
          error={error}
          onRetry={() => void triggerRefresh()}
          onSelectAccount={onSelectAccount}
        />
      </div>
    </div>
  );
};
