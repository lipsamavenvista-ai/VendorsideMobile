import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { VendorAccount, VendorUserProfile } from '../../types/vendx';
import { AccountCard } from './AccountCard';
import { WorkspaceAnalyticsCard } from './WorkspaceAnalyticsCard';

interface VendorWorkspaceScreenProps {
  accounts: VendorAccount[];
  activeAccountId: string | null;
  userProfile: VendorUserProfile;
  isLoading: boolean;
  error: string | null;
  switchingAccountId: string | null;
  mobileDark?: boolean;
  onToggleMobileDark?: () => void;
  onRetry: () => void;
  onSelectAccount: (account: VendorAccount) => void;
}

export const VendorWorkspaceScreen: React.FC<VendorWorkspaceScreenProps> = ({
  accounts,
  activeAccountId,
  userProfile,
  isLoading,
  error,
  switchingAccountId,
  onRetry,
  onSelectAccount,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [profileOpen, setProfileOpen] = useState(false);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((acc) => {
      const matchesSearch =
        !q ||
        acc.vendorCompanyName.toLowerCase().includes(q) ||
        acc.buyerOrgName.toLowerCase().includes(q) ||
        acc.plantLocation.toLowerCase().includes(q) ||
        acc.accountId.toLowerCase().includes(q);

      const matchesStatus = selectedStatus === 'All' || acc.status === selectedStatus;
      return matchesSearch && matchesStatus;
    });
  }, [accounts, searchQuery, selectedStatus]);

  const overviewStats = useMemo(() => {
    const total = accounts.length;
    const active = accounts.filter((a) => a.status === 'Active').length;
    const withPendingActions = accounts.filter((a) => a.activity.pendingActions > 0).length;
    return { total, active, withPendingActions };
  }, [accounts]);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#EBEEF2] dark:bg-slate-950 text-[#405267] dark:text-slate-100">
      {/* Top App Bar + Search Toolbar — matches TR & OTG */}
      <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e9f2] dark:border-slate-800 px-4 pt-3 pb-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          {/* Screen Title */}
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8091a7] dark:text-slate-400 leading-none">
              Multi-Account Access
            </div>
            <h1 className="text-[16px] font-bold text-[#1f2b3a] dark:text-slate-100 truncate mt-0.5 leading-tight">
              Your Workspaces
            </h1>
          </div>

          {/* Profile Avatar */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              aria-expanded={profileOpen}
              aria-label="Open user profile details"
              className={`h-9 pl-1.5 pr-2.5 rounded-[10px] border flex items-center gap-1.5 vendx-press ${
                profileOpen
                  ? 'border-[#b5d3fa] bg-[#e1edfd] dark:border-blue-500 dark:bg-blue-950/50'
                  : 'border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F6F8FB] dark:hover:bg-slate-700/70'
              }`}
            >
              <span className="w-6 h-6 rounded-[8px] bg-[#1f2b3a] dark:bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                {userProfile.initials}
              </span>
              <span className="text-xs font-semibold text-[#1f2b3a] dark:text-slate-200 max-w-[84px] truncate">
                {userProfile.fullName.split(' ')[0]}
              </span>
            </button>
          </div>
        </div>

        {/* Interactive Profile Info Card */}
        {profileOpen && (
          <div className="rounded-[12px] border border-[#e5e9f2] dark:border-slate-700 bg-[#F6F8FB] dark:bg-slate-800/80 p-3 space-y-2 vendx-pop-in">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-[10px] bg-[#1f2b3a] dark:bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {userProfile.initials}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1f2b3a] dark:text-slate-100 truncate">
                    {userProfile.fullName}
                  </div>
                  <div className="text-[11px] text-[#8091a7] dark:text-slate-400 truncate">
                    {userProfile.designation}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                aria-label="Close profile panel"
                className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[#8091a7] hover:text-[#1f2b3a] dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="pt-2 border-t border-[#e5e9f2] dark:border-slate-700 space-y-1 text-[11px] text-[#405267] dark:text-slate-300">
              <div className="flex items-center gap-1.5 truncate">
                <Mail className="w-3.5 h-3.5 text-[#8091a7] shrink-0" />
                <span className="truncate">{userProfile.email}</span>
              </div>
              <div className="flex items-center gap-1.5 tabular-nums">
                <Phone className="w-3.5 h-3.5 text-[#8091a7] shrink-0" />
                <span>{userProfile.phone}</span>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#8091a7] dark:text-slate-400">
                <User className="w-3.5 h-3.5 text-[#8091a7] shrink-0" />
                <span>
                  User ID: {userProfile.userId} · {accounts.length} Linked Accounts
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Subtitle */}
        <p className="text-[11px] text-[#8091a7] dark:text-slate-400">
          Select an account to continue
        </p>

        {/* Search Input + Sync Chip — matches TR Toolbar */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#8091a7] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search vendor, buyer org, plant, or ID..."
              aria-label="Search accounts"
              className="w-full h-10 pl-9 pr-8 rounded-[10px] text-xs bg-[#F6F8FB] dark:bg-slate-800/80 border border-[#e5e9f2] dark:border-slate-700 text-[#1f2b3a] dark:text-slate-100 placeholder:text-[#8091a7] focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-[#096bef] dark:focus:border-blue-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear account search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#8091a7] hover:text-[#1f2b3a] dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onRetry}
            disabled={isLoading}
            aria-label="Refresh workspaces"
            className="w-10 h-10 rounded-[10px] bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-700 text-[#405267] dark:text-slate-300 hover:bg-[#F6F8FB] dark:hover:bg-slate-800 flex items-center justify-center shrink-0 disabled:opacity-50 vendx-press"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Scrollable Workspace Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 thin-scrollbar">
        {/* Account Overview Summary Section */}
        <section aria-label="Account overview summary" className="grid grid-cols-3 gap-2 vendx-stagger">
          <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-3 space-y-0.5">
            <div className="text-[11px] font-medium text-[#8091a7] dark:text-slate-400 leading-tight">
              Total Accounts
            </div>
            <div className="text-lg font-bold tabular-nums text-[#1f2b3a] dark:text-slate-100">
              {isLoading ? '—' : overviewStats.total}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-3 space-y-0.5">
            <div className="text-[11px] font-medium text-[#8091a7] dark:text-slate-400 leading-tight">
              Active Accounts
            </div>
            <div className="text-lg font-bold tabular-nums text-[#14B042] dark:text-emerald-400">
              {isLoading ? '—' : overviewStats.active}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-3 space-y-0.5">
            <div className="text-[11px] font-medium text-[#8091a7] dark:text-slate-400 leading-tight">
              Pending Actions
            </div>
            <div className="text-lg font-bold tabular-nums text-[#096bef] dark:text-blue-400">
              {isLoading ? '—' : overviewStats.withPendingActions}
            </div>
          </div>
        </section>

        {/* Visual Charts & Plain-English Analysis */}
        {!error && (
          <WorkspaceAnalyticsCard
            accounts={accounts}
            activeAccountId={activeAccountId}
            isLoading={isLoading}
            onOpenWorkspace={onSelectAccount}
          />
        )}

        {/* Status Filter Tabs + Clean Metadata Row — full-width 4-tab bar with zero clipping */}
        <div className="space-y-2">
          <div
            role="tablist"
            aria-label="Filter workspaces by status"
            className="grid grid-cols-4 gap-1 p-1 rounded-[12px] bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800"
          >
            {(['All', 'Active', 'Inactive', 'Suspended'] as const).map((status) => {
              const active = selectedStatus === status;
              const statusCount =
                status === 'All'
                  ? accounts.length
                  : accounts.filter((a) => a.status === status).length;
              return (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedStatus(status)}
                  className={`min-h-[32px] px-1 rounded-[9px] text-[11px] font-semibold whitespace-nowrap border inline-flex items-center justify-center gap-1 vendx-press ${
                    active
                      ? 'bg-[#e1edfd] text-[#096bef] border-[#b5d3fa] dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800'
                      : 'bg-transparent border-transparent text-[#405267] dark:text-slate-300 hover:bg-[#F6F8FB] dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="truncate">{status}</span>
                  <span
                    className={`text-[10px] tabular-nums leading-none shrink-0 ${
                      active
                        ? 'text-[#096bef] dark:text-blue-200 font-bold'
                        : 'text-[#8091a7] dark:text-slate-400 font-medium'
                    }`}
                  >
                    {statusCount}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between px-0.5 text-[11px] text-[#8091a7] dark:text-slate-400 tabular-nums">
            <span>
              {filteredAccounts.length} of {accounts.length} workspaces shown
            </span>
            <span>
              {selectedStatus === 'All' ? 'All statuses' : `Filter: ${selectedStatus}`}
            </span>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="space-y-3" aria-label="Loading vendor accounts">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-[10px] skeleton-shimmer shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-3/4 rounded skeleton-shimmer" />
                    <div className="h-3 w-1/2 rounded skeleton-shimmer" />
                    <div className="h-3 w-2/3 rounded skeleton-shimmer" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="h-8 rounded-[10px] skeleton-shimmer" />
                  <div className="h-8 rounded-[10px] skeleton-shimmer" />
                </div>
                <div className="h-10 w-full rounded-[10px] skeleton-shimmer" />
              </div>
            ))}
          </div>
        )}

        {/* Error & Retry State */}
        {!isLoading && error && (
          <div className="bg-white dark:bg-slate-900 border border-[#ffd2d7] dark:border-rose-900/60 rounded-[16px] p-5 text-center space-y-3">
            <div className="w-10 h-10 rounded-[10px] bg-[#ffedf0] dark:bg-rose-950/60 text-[#ff5547] dark:text-rose-400 mx-auto flex items-center justify-center border border-[#ffd2d7] dark:border-rose-900/60">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#1f2b3a] dark:text-slate-100">
                Unable to load vendor workspaces
              </div>
              <p className="text-xs text-[#8091a7] dark:text-slate-400">{error}</p>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[40px] px-5 rounded-[10px] bg-[#096bef] hover:bg-[#064aa7] dark:bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && filteredAccounts.length === 0 && (
          <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-6 text-center space-y-3">
            <div className="w-11 h-11 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800 mx-auto flex items-center justify-center text-[#8091a7] border border-[#e5e9f2] dark:border-slate-700">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#1f2b3a] dark:text-slate-100">
                {accounts.length === 0
                  ? 'No vendor accounts linked'
                  : 'No matching accounts'}
              </div>
              <p className="text-xs text-[#8091a7] dark:text-slate-400">
                {accounts.length === 0
                  ? 'Your login credentials are not associated with any active buyer organization workspace yet.'
                  : 'Try clearing your search query or switching status filter.'}
              </p>
            </div>
            {accounts.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedStatus('All');
                }}
                className="min-h-[40px] px-4 rounded-[10px] border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-[#405267] dark:text-slate-200"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onRetry}
                className="min-h-[40px] px-4 rounded-[10px] bg-[#096bef] hover:bg-[#064aa7] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Check Again</span>
              </button>
            )}
          </div>
        )}

        {/* Account Cards List */}
        {!isLoading && !error && filteredAccounts.length > 0 && (
          <div className="space-y-3 pb-3 vendx-stagger">
            {filteredAccounts.map((account) => (
              <AccountCard
                key={account.id}
                account={account}
                isCurrent={account.id === activeAccountId}
                isOpening={switchingAccountId === account.id}
                onOpenWorkspace={onSelectAccount}
              />
            ))}
          </div>
        )}

        {/* Security & Context Note */}
        <div className="pb-4 flex items-center justify-center gap-1.5 text-[11px] text-[#8091a7] dark:text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Permissions & modules are strictly isolated per vendor account</span>
        </div>
      </div>
    </div>
  );
};
