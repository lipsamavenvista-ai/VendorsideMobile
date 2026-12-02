import React from 'react';
import {
  ArrowRightLeft,
  Building2,
  Check,
  Home,
  Loader2,
  Lock,
  MapPin,
  X,
} from 'lucide-react';
import { VendorAccount } from '../../types/vendx';

interface AccountSwitcherBottomSheetProps {
  open: boolean;
  accounts: VendorAccount[];
  activeAccountId: string | null;
  switchingAccountId: string | null;
  onSelectAccount: (account: VendorAccount) => void;
  onGoHome?: () => void;
  onClose: () => void;
}

export const AccountSwitcherBottomSheet: React.FC<AccountSwitcherBottomSheetProps> = ({
  open,
  accounts,
  activeAccountId,
  switchingAccountId,
  onSelectAccount,
  onGoHome,
  onClose,
}) => {
  if (!open) return null;
  const isBusy = Boolean(switchingAccountId);

  return (
    <div
      className="absolute inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-end vendx-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-label="Account selection bottom sheet"
    >
      <div className="w-full max-h-[86%] flex flex-col bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 rounded-t-2xl shadow-xl vendx-sheet-up">
        {/* Sheet Header */}
        <div className="pt-2.5 pb-3 px-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="w-10 h-1 rounded-sm bg-slate-300 dark:bg-slate-700 mx-auto mb-2.5" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#1F3965]/10 dark:bg-blue-950 text-[#1F3965] dark:text-blue-400 flex items-center justify-center shrink-0">
                <ArrowRightLeft className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#0f172a] dark:text-slate-100 truncate">
                  Select Vendor Account
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Instant context switch without logging out
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              aria-label="Close account sheet"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Linked Accounts List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 thin-scrollbar vendx-stagger">
          {accounts.map((acc) => {
            const isSelected = acc.id === activeAccountId;
            const isSwitchingThis = switchingAccountId === acc.id;
            const hasModules = Object.values(acc.permissions).some(Boolean);
            const isBlocked = acc.status === 'Suspended' || !hasModules;

            const enabledModules = [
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
                className={`w-full p-3.5 rounded-xl border text-left flex items-start justify-between gap-3 vendx-card-interactive ${
                  isSelected
                    ? 'bg-[#1F3965]/5 dark:bg-blue-950/40 border-[#1F3965] dark:border-blue-500'
                    : isBlocked
                      ? 'bg-slate-50/60 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#1F3965] border-[#1F3965] text-white dark:bg-blue-600 dark:border-blue-500'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-[#0f172a] dark:text-slate-100 truncate">
                        {acc.buyerOrgName}
                      </span>
                      {isSelected && (
                        <span className="text-[10px] font-bold text-[#1F3965] dark:text-blue-300 bg-[#1F3965]/10 dark:bg-blue-950 px-1.5 py-0.5 rounded border border-[#1F3965]/20 dark:border-blue-800">
                          Active
                        </span>
                      )}
                      {acc.status !== 'Active' && (
                        <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-200 dark:border-rose-800">
                          {acc.status}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{acc.plantLocation}</span>
                    </div>

                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {acc.accountId} · {acc.vendorCompanyName}
                    </div>

                    <div className="text-[10px] font-medium text-slate-600 dark:text-slate-300 pt-0.5">
                      {enabledModules.length > 0
                        ? `Enabled: ${enabledModules.join(', ')}`
                        : 'No enabled operational modules'}
                      {!acc.permissions.auctions && hasModules && (
                        <span className="text-slate-400"> · Auctions not enabled</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 pt-1">
                  {isSwitchingThis ? (
                    <Loader2 className="w-4 h-4 text-[#1F3965] dark:text-blue-400 animate-spin" />
                  ) : isBlocked ? (
                    <Lock className="w-4 h-4 text-slate-400" />
                  ) : (
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                        isSelected
                          ? 'bg-[#1F3965] border-[#1F3965] dark:bg-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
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

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 shrink-0 bg-white dark:bg-slate-900 flex items-center gap-2.5">
          {onGoHome && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                onClose();
                onGoHome();
              }}
              className="flex-1 min-h-[44px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-[#1F3965] dark:text-blue-300 flex items-center justify-center gap-1.5 whitespace-nowrap vendx-press"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Unified Home</span>
            </button>
          )}
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="flex-1 min-h-[44px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap vendx-press"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
