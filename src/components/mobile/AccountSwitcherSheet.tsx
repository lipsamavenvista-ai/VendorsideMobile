import React from 'react';
import {
  ArrowRightLeft,
  Building2,
  Check,
  LayoutGrid,
  Loader2,
  Lock,
  MapPin,
  X,
} from 'lucide-react';
import { MobilePlatform, VendorAccount } from '../../types/vendx';

interface AccountSwitcherSheetProps {
  platform: MobilePlatform;
  accounts: VendorAccount[];
  activeAccountId: string;
  switchingAccountId?: string | null;
  onSelectAccount: (account: VendorAccount) => void;
  onOpenAllWorkspaces: () => void;
  onClose: () => void;
}

export const AccountSwitcherSheet: React.FC<AccountSwitcherSheetProps> = ({
  platform,
  accounts,
  activeAccountId,
  switchingAccountId = null,
  onSelectAccount,
  onOpenAllWorkspaces,
  onClose,
}) => {
  const isBusy = Boolean(switchingAccountId);

  return (
    <div
      className="absolute inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-end vendx-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-label="Switch vendor account workspace"
    >
      <div
        className={`w-full max-h-[86%] flex flex-col bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-xl vendx-sheet-up ${
          platform === 'android' ? 'rounded-t-2xl' : 'rounded-t-2xl'
        }`}
      >
        {/* Sheet Header */}
        <div className="pt-2.5 pb-3 px-4 border-b border-[#e5e9f2] dark:border-slate-800 shrink-0">
          <div className="w-10 h-1 rounded-sm bg-[#e5e9f2] dark:bg-slate-700 mx-auto mb-2.5" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-[10px] bg-[#e1edfd] dark:bg-blue-950 text-[#096bef] dark:text-blue-400 flex items-center justify-center shrink-0">
                <ArrowRightLeft className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#1f2b3a] dark:text-slate-100 truncate">
                  Switch Workspace Account
                </h3>
                <p className="text-[11px] text-[#8091a7] dark:text-slate-400 truncate">
                  Permissions & records refresh automatically without logging out
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              aria-label="Close account switcher"
              className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#8091a7] hover:bg-[#F6F8FB] dark:hover:bg-slate-800 shrink-0 disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Account List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 thin-scrollbar vendx-stagger">
          {accounts.map((acc) => {
            const isSelected = acc.id === activeAccountId;
            const isSwitchingThis = switchingAccountId === acc.id;
            const hasModules = Object.values(acc.permissions).some(Boolean);
            const isBlocked = acc.status === 'Suspended' || !hasModules;

            const enabledLabels = [
              acc.permissions.eSourcing ? 'E-Sourcing' : null,
              acc.permissions.orderToGrn ? 'Order to GRN' : null,
              acc.permissions.auctions ? 'Auctions' : null,
            ].filter(Boolean);

            return (
              <button
                key={acc.id}
                type="button"
                disabled={isBlocked || isBusy}
                onClick={() => {
                  if (isSelected) {
                    onClose();
                    return;
                  }
                  onSelectAccount(acc);
                }}
                className={`w-full p-3.5 rounded-[16px] border text-left flex items-start justify-between gap-3 vendx-card-interactive ${
                  isSelected
                    ? 'bg-[#e1edfd]/50 dark:bg-blue-950/40 border-[#b5d3fa] dark:border-blue-500'
                    : isBlocked
                      ? 'bg-[#F6F8FB] dark:bg-slate-900/50 border-[#e5e9f2] dark:border-slate-800 opacity-65 cursor-not-allowed'
                      : 'bg-white dark:bg-slate-900 border-[#e5e9f2] dark:border-slate-800 hover:bg-[#F6F8FB] dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-[10px] flex items-center justify-center font-bold text-xs shrink-0 border ${
                      isSelected
                        ? 'bg-[#096bef] border-[#096bef] text-white dark:bg-blue-600 dark:border-blue-500'
                        : 'bg-[#F6F8FB] dark:bg-slate-800 border-[#e5e9f2] dark:border-slate-700 text-[#405267] dark:text-slate-300'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-[#1f2b3a] dark:text-slate-100 truncate">
                        {acc.buyerOrgName}
                      </span>
                      {isSelected && (
                        <span className="text-[10px] font-semibold text-[#096bef] dark:text-blue-300 bg-[#e1edfd] dark:bg-blue-950 px-1.5 py-0.5 rounded-[6px] border border-[#b5d3fa] dark:border-blue-800">
                          Current
                        </span>
                      )}
                      {acc.status !== 'Active' && (
                        <span className="text-[10px] font-semibold text-[#ff5547] dark:text-rose-400 bg-[#ffedf0] dark:bg-rose-950/60 px-1.5 py-0.5 rounded-[6px] border border-[#ffd2d7] dark:border-rose-800">
                          {acc.status}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 text-[11px] text-[#8091a7] dark:text-slate-400">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{acc.plantLocation}</span>
                    </div>

                    <div className="text-[10px] font-mono text-[#8091a7] dark:text-slate-400">
                      ID: {acc.accountId} · {acc.vendorCompanyName}
                    </div>

                    <div className="text-[10px] font-medium text-[#405267] dark:text-slate-300 pt-0.5">
                      {enabledLabels.length > 0
                        ? `Modules: ${enabledLabels.join(' · ')}`
                        : 'No operational modules enabled'}
                      {!acc.permissions.auctions && hasModules && (
                        <span className="text-[#8091a7] dark:text-slate-500">
                          {' '}
                          · Auctions unavailable
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 pt-1">
                  {isSwitchingThis ? (
                    <Loader2 className="w-4 h-4 text-[#096bef] dark:text-blue-400 animate-spin" />
                  ) : isBlocked ? (
                    <Lock className="w-4 h-4 text-[#8091a7]" />
                  ) : (
                    <span
                      className={`w-5 h-5 rounded-[6px] border flex items-center justify-center ${
                        isSelected
                          ? 'bg-[#096bef] border-[#096bef] dark:bg-blue-600 dark:border-blue-600 text-white'
                          : 'border-[#e5e9f2] dark:border-slate-600'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" strokeWidth={2.5} />}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Sheet Footer */}
        <div className="p-4 border-t border-[#e5e9f2] dark:border-slate-800 shrink-0 bg-white dark:bg-slate-900 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              onClose();
              onOpenAllWorkspaces();
            }}
            className="min-h-[40px] px-3 rounded-[10px] border border-[#b5d3fa] dark:border-slate-700 bg-[#e1edfd] dark:bg-slate-800 text-xs font-semibold text-[#096bef] dark:text-blue-300 flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50 vendx-press"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>All Workspaces</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="min-h-[40px] px-3 rounded-[10px] border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#405267] dark:text-slate-200 whitespace-nowrap disabled:opacity-50 vendx-press"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
