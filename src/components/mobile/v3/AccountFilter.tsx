import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  Layers,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import { AccountScopeFilter, WorkspaceModuleKey } from '../../../types/vendx';
import { useReportOverlayOpen } from '../MobileChromeContext';

interface AccountFilterProps {
  value: AccountScopeFilter;
  onChange: (next: AccountScopeFilter) => void;
  moduleScope?: WorkspaceModuleKey;
  compact?: boolean;
  fullWidth?: boolean;
}

export const AccountFilter: React.FC<AccountFilterProps> = ({
  value,
  onChange,
  moduleScope,
  compact = false,
  fullWidth = false,
}) => {
  const { accounts, permissionsByAccountId } = useAccountContext();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useReportOverlayOpen(open);

  const selectedAccount = useMemo(
    () => (value === 'all' ? null : accounts.find((a) => a.id === value) ?? null),
    [accounts, value]
  );

  const isAccountAuthorized = (accountId: string) => {
    const p = permissionsByAccountId[accountId];
    if (!p) return false;
    if (!moduleScope) return p.status === 'Active';
    if (moduleScope === 'eSourcing') return p.esourcing;
    if (moduleScope === 'orderToGrn') return p.otg;
    if (moduleScope === 'auctions') return p.auctions;
    return p.notifications;
  };

  const authorizedCount = useMemo(
    () => accounts.filter((a) => isAccountAuthorized(a.id)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [accounts, permissionsByAccountId, moduleScope]
  );

  const filteredAccounts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter(
      (a) =>
        a.buyerOrgName.toLowerCase().includes(q) ||
        a.vendorCompanyName.toLowerCase().includes(q) ||
        a.accountId.toLowerCase().includes(q) ||
        a.plantLocation.toLowerCase().includes(q)
    );
  }, [accounts, query]);

  const activeLabel = selectedAccount
    ? `${selectedAccount.buyerOrgName}`
    : 'All Accounts';
  const activeSubLabel = selectedAccount
    ? selectedAccount.accountId
    : `${authorizedCount} active`;

  const describeAccountCapability = (accountId: string) => {
    const acc = accounts.find((a) => a.id === accountId);
    const p = permissionsByAccountId[accountId];
    if (!acc || !p) return '';
    if (acc.status !== 'Active') return acc.status;
    if (!moduleScope) {
      const enabled: string[] = [];
      if (p.esourcing) enabled.push('RFQ');
      if (p.otg) enabled.push('OTG');
      if (p.auctions) enabled.push('Auctions');
      return enabled.length > 0 ? enabled.join(' · ') : 'No modules';
    }
    if (moduleScope === 'orderToGrn') {
      if (!p.otg) return 'OTG disabled';
      const parts: string[] = [];
      if (p.po) parts.push('PO');
      if (p.ds) parts.push('DS');
      if (p.asn) parts.push('ASN');
      if (p.externalInspection || p.internalQA || p.jointQA) parts.push('QA');
      return parts.join(' · ');
    }
    if (moduleScope === 'eSourcing') return p.esourcing ? 'E-Sourcing Enabled' : 'No RFQ Access';
    if (moduleScope === 'auctions') return p.auctions ? 'Eligible' : 'Not Enabled';
    return p.notifications ? 'Alerts Active' : 'Disabled';
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setQuery('');
          setOpen(true);
        }}
        aria-label={`Account filter: ${activeLabel}`}
        className={`${fullWidth ? 'w-full' : 'max-w-[220px]'} ${
          compact ? 'min-h-[36px] px-2.5' : 'min-h-[40px] px-3'
        } rounded-xl border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 flex items-center justify-between gap-2 text-left transition-colors vendx-press`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selectedAccount ? (
            <Building2 className="w-3.5 h-3.5 text-[#1F3965] dark:text-blue-400 shrink-0" />
          ) : (
            <Layers className="w-3.5 h-3.5 text-[#1F3965] dark:text-blue-400 shrink-0" />
          )}
          <span className="min-w-0 flex items-center gap-1.5">
            <span className="text-[12px] font-semibold text-slate-900 dark:text-slate-100 truncate">
              {activeLabel}
            </span>
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
              · {activeSubLabel}
            </span>
          </span>
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] vendx-backdrop-in"
          style={{ position: 'absolute' }}
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-h-[82%] bg-white dark:bg-slate-900 border-t border-[#e5e9f2] dark:border-slate-800 rounded-t-[24px] flex flex-col overflow-hidden shadow-xl vendx-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 pt-3 pb-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-3" />
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-slate-100">
                    Filter by Vendor Account
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Scope view to all accounts or a single buyer account
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close account filter"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative mt-3">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search buyer, plant, or account ID..."
                  className="w-full h-10 pl-9 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#1F3965] dark:focus:border-blue-500"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear account search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto thin-scrollbar p-3 space-y-1.5">
              {/* All Accounts option */}
              <button
                type="button"
                onClick={() => {
                  onChange('all');
                  setOpen(false);
                }}
                className={`w-full min-h-[54px] px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                  value === 'all'
                    ? 'border-[#1F3965] bg-[#1F3965]/5 dark:border-blue-500 dark:bg-blue-950/40'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#1F3965] dark:bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                      All Accounts
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      Consolidated across {authorizedCount} authorized account
                      {authorizedCount === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>
                {value === 'all' && (
                  <Check className="w-4 h-4 text-[#1F3965] dark:text-blue-400 shrink-0" />
                )}
              </button>

              {filteredAccounts.map((acc) => {
                const selected = value === acc.id;
                const authorized = isAccountAuthorized(acc.id);
                const capText = describeAccountCapability(acc.id);
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      onChange(acc.id);
                      setOpen(false);
                    }}
                    className={`w-full min-h-[58px] px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                      selected
                        ? 'border-[#1F3965] bg-[#1F3965]/5 dark:border-blue-500 dark:bg-blue-950/40'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {acc.buyerOrgName}
                        </span>
                        <span
                          className={`text-[10px] font-semibold shrink-0 ${
                            acc.status === 'Active'
                              ? authorized
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          · {capText}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                          {acc.accountId}
                        </span>
                        <span>·</span>
                        <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                        <span className="truncate">{acc.plantLocation}</span>
                      </div>
                    </div>
                    {selected && (
                      <Check className="w-4 h-4 text-[#1F3965] dark:text-blue-400 shrink-0" />
                    )}
                  </button>
                );
              })}

              {filteredAccounts.length === 0 && (
                <div className="py-6 text-center text-[12px] text-slate-500 dark:text-slate-400">
                  No linked vendor accounts match "{query}".
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
