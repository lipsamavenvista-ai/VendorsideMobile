import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Gavel,
  Loader2,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import { VendorAccount, WorkspaceModuleKey } from '../../types/vendx';
import { PermissionBadge } from './PermissionBadge';

interface AccountCardProps {
  account: VendorAccount;
  isCurrent: boolean;
  isOpening?: boolean;
  onOpenWorkspace: (account: VendorAccount) => void;
}

const MODULE_ORDER: WorkspaceModuleKey[] = [
  'eSourcing',
  'orderToGrn',
  'auctions',
  'notifications',
];

export const AccountCard: React.FC<AccountCardProps> = ({
  account,
  isCurrent,
  isOpening = false,
  onOpenWorkspace,
}) => {
  const hasAnyAuthorizedModule = Object.values(account.permissions).some(Boolean);
  const isBlockedAccount =
    account.status === 'Suspended' ||
    (account.status === 'Inactive' && !hasAnyAuthorizedModule) ||
    !hasAnyAuthorizedModule;

  // Render enabled modules + unavailable modules ONLY if backend provided access status / reason
  const visibleModules = MODULE_ORDER.filter((key) => {
    if (account.permissions[key]) return true;
    return Boolean(account.moduleAccessStatus?.[key] || account.reasonsNoAccess?.[key]);
  });

  const statusStyles =
    account.status === 'Active'
      ? 'bg-[#E4F8EC] dark:bg-emerald-950/60 text-[#14B042] dark:text-emerald-400 border-[#BDEECF] dark:border-emerald-800/80'
      : account.status === 'Suspended'
        ? 'bg-[#ffedf0] dark:bg-rose-950/60 text-[#ff5547] dark:text-rose-400 border-[#ffd2d7] dark:border-rose-800/80'
        : 'bg-[#F6F8FB] dark:bg-slate-800 text-[#8091a7] dark:text-slate-400 border-[#e5e9f2] dark:border-slate-700';

  const auctionDeniedExplanation = !account.permissions.auctions
    ? account.reasonsNoAccess?.auctions ??
      'Auction access is not enabled for this workspace account.'
    : null;

  const secondaryRestrictions = MODULE_ORDER.filter(
    (key) => key !== 'auctions' && !account.permissions[key] && account.reasonsNoAccess?.[key]
  ).map((key) => ({
    key,
    label:
      key === 'eSourcing'
        ? 'E-Sourcing'
        : key === 'orderToGrn'
          ? 'Order to GRN'
          : 'Notifications',
    reason: account.reasonsNoAccess?.[key] ?? '',
  }));

  const activityCells: Array<{
    label: string;
    value: string | number;
    permitted: boolean;
    highlight?: boolean;
  }> = [
    {
      label: 'Pending RFQs',
      value: account.permissions.eSourcing ? account.activity.pendingRfqs : 'No access',
      permitted: account.permissions.eSourcing,
    },
    {
      label: 'Active Auctions',
      value: account.permissions.auctions ? account.activity.activeAuctions : 'No access',
      permitted: account.permissions.auctions,
      highlight: account.permissions.auctions && account.activity.activeAuctions > 0,
    },
    {
      label: 'Pending POs',
      value: account.permissions.orderToGrn ? account.activity.pendingPurchaseOrders : 'No access',
      permitted: account.permissions.orderToGrn,
    },
    {
      label: 'Pending ASN',
      value: account.permissions.orderToGrn ? account.activity.pendingAsn : 'No access',
      permitted: account.permissions.orderToGrn,
    },
  ];

  return (
    <article
      className={`bg-white dark:bg-slate-900 border rounded-[16px] p-4 space-y-3 vendx-card-interactive shadow-none ${
        isCurrent
          ? 'border-[#b5d3fa] dark:border-blue-500 ring-1 ring-[#096bef]/15 dark:ring-blue-500/30'
          : 'border-[#e5e9f2] dark:border-slate-800'
      }`}
    >
      {/* Account Identity */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`w-10 h-10 rounded-[10px] font-bold text-xs flex items-center justify-center shrink-0 border ${
              isCurrent
                ? 'bg-[#e1edfd] text-[#096bef] border-[#b5d3fa] dark:bg-blue-950/70 dark:text-blue-400 dark:border-blue-800'
                : 'bg-[#F6F8FB] dark:bg-slate-800 text-[#405267] dark:text-slate-200 border-[#e5e9f2] dark:border-slate-700'
            }`}
          >
            <Building2 className="w-4 h-4" />
          </div>

          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[14px] font-semibold text-[#1f2b3a] dark:text-slate-100 leading-snug truncate">
                {account.buyerOrgName}
              </h3>
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-[6px] border whitespace-nowrap shrink-0 ${statusStyles}`}
              >
                {account.status}
              </span>
            </div>

            <div className="text-xs font-medium text-[#405267] dark:text-slate-300 truncate">
              {account.vendorCompanyName}
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-[#8091a7] dark:text-slate-400">
              <MapPin className="w-3 h-3 shrink-0 text-[#8091a7]" />
              <span className="truncate">{account.plantLocation}</span>
            </div>

            <div className="text-[11px] font-mono text-[#8091a7] dark:text-slate-400 pt-0.5">
              Account ID: <span className="font-semibold text-[#405267] dark:text-slate-300">{account.accountId}</span>
            </div>
          </div>
        </div>

        {isCurrent && (
          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-[8px] bg-[#e1edfd] dark:bg-blue-950/70 text-[#096bef] dark:text-blue-300 text-[10px] font-semibold border border-[#b5d3fa] dark:border-blue-800 whitespace-nowrap">
            <CheckCircle2 className="w-3 h-3" />
            Selected
          </span>
        )}
      </div>

      {/* Module Permissions */}
      <div className="pt-3 border-t border-[#e5e9f2] dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold text-[#8091a7] dark:text-slate-400 uppercase tracking-wider">
            Module Permissions
          </span>
          <span className="text-[11px] text-[#8091a7] dark:text-slate-400 tabular-nums">
            {Object.values(account.permissions).filter(Boolean).length} of 4 enabled
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {visibleModules.map((moduleKey) => (
            <PermissionBadge
              key={moduleKey}
              moduleKey={moduleKey}
              enabled={account.permissions[moduleKey]}
              accessStatus={
                account.permissions[moduleKey]
                  ? 'enabled'
                  : account.moduleAccessStatus?.[moduleKey] ??
                    (account.reasonsNoAccess?.[moduleKey] ? 'no_access' : undefined)
              }
            />
          ))}
        </div>

        {/* Explicit Auction Restriction Explanation */}
        {auctionDeniedExplanation && (
          <div className="p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-700/80 flex items-start gap-2 text-[11px] text-[#405267] dark:text-slate-300">
            <Gavel className="w-3.5 h-3.5 text-[#8091a7] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#1f2b3a] dark:text-slate-200">
                Auctions unavailable:
              </span>{' '}
              {auctionDeniedExplanation}
            </div>
          </div>
        )}

        {/* Other Backend Access Restrictions */}
        {secondaryRestrictions.length > 0 && (
          <div className="p-2.5 rounded-[10px] bg-[#fdf8e1] dark:bg-amber-950/30 border border-[#fbebb3] dark:border-amber-900/50 flex items-start gap-2 text-[11px] text-[#405267] dark:text-amber-200">
            {account.status === 'Suspended' ? (
              <ShieldAlert className="w-3.5 h-3.5 text-[#ff5547] dark:text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-[#f49e00] dark:text-amber-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              {secondaryRestrictions.map((item) => (
                <div key={item.key}>
                  <span className="font-semibold text-[#1f2b3a] dark:text-slate-100">{item.label}:</span> {item.reason}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Account Activity Metrics */}
      <div className="pt-3 border-t border-[#e5e9f2] dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[10px] font-semibold text-[#8091a7] dark:text-slate-400 uppercase tracking-wider">
            Account Activity
          </span>
          <span className="font-semibold text-[#096bef] dark:text-blue-400 tabular-nums">
            {account.activity.pendingActions} Pending Actions
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {activityCells.map((cell) => (
            <div
              key={cell.label}
              className="px-2.5 py-2 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/40 border border-[#e5e9f2] dark:border-slate-800 flex items-center justify-between gap-1"
            >
              <span className="text-[11px] text-[#8091a7] dark:text-slate-400">
                {cell.label}
              </span>
              <span
                className={`text-xs font-bold tabular-nums whitespace-nowrap shrink-0 ${
                  !cell.permitted
                    ? 'text-[10px] font-medium text-[#8091a7] dark:text-slate-500'
                    : cell.highlight
                      ? 'text-[#096bef] dark:text-blue-400'
                      : 'text-[#1f2b3a] dark:text-slate-100'
                }`}
              >
                {cell.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Primary Action — matches mobilePrimaryBtnSx */}
      <button
        type="button"
        disabled={isBlockedAccount || isOpening}
        onClick={() => onOpenWorkspace(account)}
        className={`w-full min-h-[40px] px-4 rounded-[10px] text-xs font-semibold flex items-center justify-center gap-1.5 vendx-press whitespace-nowrap ${
          isBlockedAccount
            ? 'bg-[#F6F8FB] dark:bg-slate-800 text-[#8091a7] dark:text-slate-500 border border-[#e5e9f2] dark:border-slate-700 cursor-not-allowed'
            : 'bg-[#096bef] hover:bg-[#064aa7] dark:bg-blue-600 dark:hover:bg-blue-700 text-white'
        }`}
      >
        {isOpening ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading Workspace...</span>
          </>
        ) : isBlockedAccount ? (
          <span>
            {account.status === 'Suspended'
              ? 'Account Suspended'
              : 'Account Inactive · No Modules Enabled'}
          </span>
        ) : (
          <>
            <span>Open Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </article>
  );
};
