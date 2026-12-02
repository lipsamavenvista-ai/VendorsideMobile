import React from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Gavel,
  Lock,
  MapPin,
  PackageCheck,
} from 'lucide-react';
import { VendorAccount } from '../../types/vendx';

interface AccountSummaryCardProps {
  account: VendorAccount;
  isSelected: boolean;
  onSelect: (account: VendorAccount) => void;
}

export const AccountSummaryCard: React.FC<AccountSummaryCardProps> = ({
  account,
  isSelected,
  onSelect,
}) => {
  const hasModules = Object.values(account.permissions).some(Boolean);
  const isBlocked =
    account.status === 'Suspended' || (account.status === 'Inactive' && !hasModules);

  const statusClass =
    account.status === 'Active'
      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/80'
      : account.status === 'Suspended'
        ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/80'
        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700';

  const moduleChips: Array<{
    key: 'eSourcing' | 'orderToGrn' | 'auctions';
    label: string;
    enabled: boolean;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: 'eSourcing',
      label: 'E-Sourcing',
      enabled: account.permissions.eSourcing,
      Icon: FileSpreadsheet,
    },
    {
      key: 'orderToGrn',
      label: 'OTG',
      enabled: account.permissions.orderToGrn,
      Icon: PackageCheck,
    },
    {
      key: 'auctions',
      label: 'Auctions',
      enabled: account.permissions.auctions,
      Icon: Gavel,
    },
  ];

  const auctionsDisplay = account.permissions.auctions
    ? String(account.activity.activeAuctions)
    : account.moduleAccessStatus?.auctions === 'no_access'
      ? 'No access'
      : 'Not enabled';

  const rfqsDisplay = account.permissions.eSourcing
    ? String(account.activity.pendingRfqs)
    : account.moduleAccessStatus?.eSourcing === 'no_access'
      ? 'No access'
      : 'Not enabled';

  return (
    <button
      type="button"
      onClick={() => onSelect(account)}
      className={`w-full text-left bg-white dark:bg-slate-900 border rounded-xl p-3.5 space-y-3 vendx-card-interactive shadow-[0_1px_2px_rgba(15,23,42,0.03)] ${
        isSelected
          ? 'border-[#1F3965] dark:border-blue-500 ring-1 ring-[#1F3965]/20 dark:ring-blue-500/25'
          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      {/* Top Identity Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
              isSelected
                ? 'bg-[#1F3965] border-[#1F3965] text-white dark:bg-blue-600 dark:border-blue-500'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-[#1F3965] dark:text-slate-300'
            }`}
          >
            <Building2 className="w-4 h-4" />
          </div>

          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-[#0f172a] dark:text-slate-100 truncate">
                {account.buyerOrgName}
              </span>
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0 ${statusClass}`}
              >
                {account.status}
              </span>
            </div>

            <div className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate">
              {account.vendorCompanyName}
            </div>

            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{account.plantLocation}</span>
            </div>
          </div>
        </div>

        <div className="shrink-0 text-right space-y-1">
          <div className="text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400">
            {account.accountId}
          </div>
          {isSelected && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#1F3965] dark:text-blue-400">
              <CheckCircle2 className="w-3 h-3" />
              Active
            </span>
          )}
        </div>
      </div>

      {/* Module Indicators + Metrics Row */}
      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {moduleChips.map(({ key, label, enabled, Icon }) => {
            if (!enabled) return null;
            return (
              <span
                key={key}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100/90 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-[#0f172a] dark:text-slate-200 whitespace-nowrap"
              >
                <Icon className="w-3 h-3 text-[#1F3965] dark:text-blue-400" />
                {label}
              </span>
            );
          })}
          {!hasModules && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-[10px] font-medium text-slate-400">
              <Lock className="w-3 h-3" />
              No modules active
            </span>
          )}
        </div>

        <div className="text-[11px] font-semibold text-[#1F3965] dark:text-blue-400 tabular-nums whitespace-nowrap flex items-center gap-1">
          <span>{account.activity.pendingActions} Pending</span>
          {!isBlocked && <ArrowRight className="w-3.5 h-3.5" />}
        </div>
      </div>

      {/* Compact Account Activity Strip */}
      <div className="grid grid-cols-3 gap-1.5 pt-0.5 text-[10px]">
        <div className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-1">
          <span className="text-slate-500 dark:text-slate-400 truncate">Auctions</span>
          <span
            className={`font-bold tabular-nums whitespace-nowrap ${
              account.permissions.auctions && account.activity.activeAuctions > 0
                ? 'text-[#1F3965] dark:text-blue-400'
                : account.permissions.auctions
                  ? 'text-slate-800 dark:text-slate-200'
                  : 'text-[9.5px] font-medium text-slate-400 dark:text-slate-500'
            }`}
          >
            {auctionsDisplay}
          </span>
        </div>

        <div className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-1">
          <span className="text-slate-500 dark:text-slate-400 truncate">RFQs</span>
          <span
            className={`font-bold tabular-nums whitespace-nowrap ${
              account.permissions.eSourcing
                ? 'text-slate-800 dark:text-slate-200'
                : 'text-[9.5px] font-medium text-slate-400 dark:text-slate-500'
            }`}
          >
            {rfqsDisplay}
          </span>
        </div>

        <div className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-1">
          <span className="text-slate-500 dark:text-slate-400 truncate">POs</span>
          <span
            className={`font-bold tabular-nums whitespace-nowrap ${
              account.permissions.orderToGrn
                ? 'text-slate-800 dark:text-slate-200'
                : 'text-[9.5px] font-medium text-slate-400 dark:text-slate-500'
            }`}
          >
            {account.permissions.orderToGrn ? account.activity.pendingPurchaseOrders : 'No access'}
          </span>
        </div>
      </div>
    </button>
  );
};
