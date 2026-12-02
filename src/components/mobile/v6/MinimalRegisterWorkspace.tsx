import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Moon,
  RefreshCw,
  Search,
  Send,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import { TransactionRecord, TransactionStatus } from '../../../types/vendx';
import { useReportOverlayOpen } from '../MobileChromeContext';
import { AccountFilter } from '../v3/AccountFilter';
import { V6StatusTone, V6TransactionRow } from './V6TransactionRow';

interface MinimalRegisterWorkspaceProps {
  mobileDark: boolean;
  onToggleMobileDark: () => void;
  initialTab?: 'ongoing' | 'closed' | 'expired';
  onOpenDetail: (record: TransactionRecord) => void;
}

type RegisterTab = 'ongoing' | 'closed' | 'expired';

export const MinimalRegisterWorkspace: React.FC<MinimalRegisterWorkspaceProps> = ({
  mobileDark,
  onToggleMobileDark,
  initialTab = 'ongoing',
  onOpenDetail,
}) => {
  const {
    accounts,
    moduleFilters,
    setModuleFilter,
    getScopedTransactions,
    isLoading,
    isRefreshing,
    refreshAllBundles,
    submitQuotation,
    submitRegret,
  } = useAccountContext();

  const registerFilter = moduleFilters.register;
  const transactions = useMemo(
    () => getScopedTransactions(registerFilter),
    [getScopedTransactions, registerFilter]
  );

  const [activeTab, setActiveTab] = useState<RegisterTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals for Quick Quote & Regret
  const [quoteTarget, setQuoteTarget] = useState<TransactionRecord | null>(null);
  const [quoteRefInput, setQuoteRefInput] = useState('');
  const [quoteAmountInput, setQuoteAmountInput] = useState('');
  const [regretTarget, setRegretTarget] = useState<TransactionRecord | null>(null);
  const [regretReason, setRegretReason] = useState('Capacity constraint during required schedule');
  const [actionSuccessNotice, setActionSuccessNotice] = useState<string | null>(null);

  const isModalOpen = Boolean(quoteTarget || regretTarget);
  useReportOverlayOpen(isModalOpen);

  // Tab counts
  const counts = useMemo(() => {
    let ongoing = 0;
    let closed = 0;
    let expired = 0;
    transactions.forEach((tx) => {
      const st = tx.transactionStatus?.toUpperCase();
      if (st === 'ONGOING' || st === 'LIVE') {
        ongoing++;
      } else if (st === 'CLOSED') {
        closed++;
      } else {
        expired++;
      }
    });
    return { ongoing, closed, expired, total: transactions.length };
  }, [transactions]);

  // Filtered list
  const filteredList = useMemo(() => {
    return transactions.filter((tx) => {
      const st = tx.transactionStatus?.toUpperCase();
      const matchesTab =
        activeTab === 'ongoing'
          ? st === 'ONGOING' || st === 'LIVE'
          : activeTab === 'closed'
          ? st === 'CLOSED'
          : st === 'EXPIRED';

      if (!matchesTab) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const firstItem = tx.rfqForm?.items?.[0];
      const mat =
        firstItem?.itemName?.toLowerCase() ||
        tx.categoryName?.toLowerCase() ||
        '';
      return (
        tx.rfqNo.toLowerCase().includes(q) ||
        mat.includes(q) ||
        (tx.originBuyerName && tx.originBuyerName.toLowerCase().includes(q)) ||
        (tx.originVendorName && tx.originVendorName.toLowerCase().includes(q)) ||
        (tx.originPlant && tx.originPlant.toLowerCase().includes(q))
      );
    });
  }, [transactions, activeTab, searchQuery]);

  const handleOpenQuoteModal = (tx: TransactionRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    setQuoteTarget(tx);
    setQuoteRefInput(`QT-${tx.rfqNo.replace(/[^a-zA-Z0-9]/g, '').slice(-6)}-${Date.now().toString().slice(-4)}`);
    setQuoteAmountInput('');
  };

  const handleOpenRegretModal = (tx: TransactionRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    setRegretTarget(tx);
    setRegretReason('Capacity constraint during required schedule');
  };

  const handleSubmitQuote = () => {
    if (!quoteTarget) return;
    const accountId = quoteTarget.originAccountId || accounts[0]?.id || '';
    submitQuotation(accountId, quoteTarget.id, quoteRefInput.trim() || 'QT-SUBMITTED');
    setActionSuccessNotice(`Quotation submitted successfully for ${quoteTarget.rfqNo}`);
    setQuoteTarget(null);
    setTimeout(() => setActionSuccessNotice(null), 3500);
  };

  const handleSubmitRegret = () => {
    if (!regretTarget) return;
    const accountId = regretTarget.originAccountId || accounts[0]?.id || '';
    submitRegret(accountId, regretTarget.id, regretReason);
    setActionSuccessNotice(`Regret notice recorded for ${regretTarget.rfqNo}`);
    setRegretTarget(null);
    setTimeout(() => setActionSuccessNotice(null), 3500);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-extrabold text-[13px] tracking-tight text-[#1F3965] dark:text-blue-400">
              VENDX
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-900 dark:text-slate-50 tracking-tight leading-none truncate">
                Register
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                {counts.total} Total RFQs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void refreshAllBundles()}
              disabled={isRefreshing}
              aria-label="Refresh RFQs"
              className="p-1.5 rounded text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onToggleMobileDark}
              aria-label="Toggle theme"
              className="p-1.5 rounded text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
            >
              {mobileDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Account Selector */}
        <div>
          <AccountFilter
            value={registerFilter}
            onChange={(accId) => setModuleFilter('register', accId)}
            moduleScope="eSourcing"
            compact
            fullWidth
          />
        </div>

        {/* Minimal Underline Tabs */}
        <div className="flex items-center border-b border-slate-200 dark:border-slate-800 -mb-3 pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('ongoing')}
            className={`flex-1 py-2 text-center text-[12px] font-semibold transition-colors relative ${
              activeTab === 'ongoing'
                ? 'text-[#1F3965] dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Ongoing ({counts.ongoing})
            {activeTab === 'ongoing' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#1F3965] dark:bg-blue-400 rounded-full" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('closed')}
            className={`flex-1 py-2 text-center text-[12px] font-semibold transition-colors relative ${
              activeTab === 'closed'
                ? 'text-[#1F3965] dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Closed ({counts.closed})
            {activeTab === 'closed' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#1F3965] dark:bg-blue-400 rounded-full" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('expired')}
            className={`flex-1 py-2 text-center text-[12px] font-semibold transition-colors relative ${
              activeTab === 'expired'
                ? 'text-[#1F3965] dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Expired ({counts.expired})
            {activeTab === 'expired' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#1F3965] dark:bg-blue-400 rounded-full" />
            )}
          </button>
        </div>
      </header>

      {/* Success Notification Bar */}
      {actionSuccessNotice && (
        <div className="bg-emerald-50 dark:bg-emerald-950/60 border-b border-emerald-200 dark:border-emerald-800/80 px-4 py-2 flex items-center justify-between text-[12px] text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{actionSuccessNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccessNotice(null)}
            className="p-1 text-emerald-700 dark:text-emerald-400 hover:opacity-75"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-100 dark:border-slate-800">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 absolute left-3 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search RFQ number, material, buyer, plant..."
            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded pl-8 pr-8 py-1.5 text-[12px] text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-500 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main List Body */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {isLoading && transactions.length === 0 ? (
          <div className="p-4 space-y-3 animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-3 bg-slate-100 dark:bg-slate-900 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <div className="w-28 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="w-20 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
                </div>
                <div className="w-3/4 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="w-1/2 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        ) : filteredList.length === 0 ? (
          <div className="py-16 px-6 text-center text-slate-500 dark:text-slate-400 space-y-2">
            <FileSpreadsheet className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              No {activeTab} RFQs found
            </p>
            <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
              {searchQuery
                ? `No requests match "${searchQuery}" under the selected account.`
                : `There are currently no ${activeTab} RFQ records for this account context.`}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredList.map((tx) => {
              const firstItem = tx.rfqForm?.items?.[0];
              const title =
                firstItem?.itemName ||
                tx.categoryName ||
                'Material Procurement Request';

              const statusRaw = tx.transactionStatus?.toUpperCase();
              const statusTone: V6StatusTone =
                statusRaw === 'ONGOING' || statusRaw === 'LIVE'
                  ? 'info'
                  : statusRaw === 'CLOSED'
                  ? 'neutral'
                  : 'warning';

              const isOngoing = statusRaw === 'ONGOING' || statusRaw === 'LIVE';

              return (
                <V6TransactionRow
                  key={tx.id}
                  reference={tx.rfqNo}
                  title={title}
                  subtitle={firstItem ? `${firstItem.proposedOrderQuantity} · ${tx.destinationName}` : tx.destinationName}
                  accountName={tx.originVendorName || 'Vendor Account'}
                  buyerName={tx.originBuyerName || tx.destinationName}
                  plantLocation={tx.originPlant || tx.destinationCode}
                  accountCode={tx.originAccountCode}
                  statusText={tx.transactionStatus}
                  statusTone={statusTone}
                  dateLabel="Due"
                  dateText={tx.validityDate || tx.rfqDate}
                  rightMetric={tx.quotationRefNo ? 'Quoted' : undefined}
                  onClick={() => onOpenDetail(tx)}
                  actionsSlot={
                    <div className="flex items-center gap-2 pt-1 w-full">
                      {isOngoing && !tx.quotationRefNo && (
                        <button
                          type="button"
                          onClick={(e) => handleOpenQuoteModal(tx, e)}
                          className="px-2.5 py-1 text-[11px] font-semibold bg-[#1F3965] hover:bg-[#16294a] text-white rounded transition-colors"
                        >
                          Submit Quote
                        </button>
                      )}
                      {isOngoing && !tx.quotationRefNo && (
                        <button
                          type="button"
                          onClick={(e) => handleOpenRegretModal(tx, e)}
                          className="px-2.5 py-1 text-[11px] font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded transition-colors"
                        >
                          Regret
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenDetail(tx)}
                        className="ml-auto text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
                      >
                        View RFQ Form
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  }
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Quote Modal */}
      {quoteTarget && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-lg sm:rounded-lg shadow-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Submit Quotation
                </h3>
                <p className="text-[11px] font-mono text-slate-500">
                  {quoteTarget.rfqNo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuoteTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5">
              <div className="text-[12px] bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded border border-slate-100 dark:border-slate-800">
                <div className="text-[11px] text-slate-400">Material / Requirement</div>
                <div className="font-medium text-slate-800 dark:text-slate-200">
                  {quoteTarget.rfqForm?.items?.[0]?.itemName || 'Material requirement'}
                </div>
                <div className="text-[10.5px] text-slate-500 mt-1">
                  {quoteTarget.originBuyerName} · Plant: {quoteTarget.originPlant || quoteTarget.destinationCode}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Quotation Reference Number *
                </label>
                <input
                  type="text"
                  value={quoteRefInput}
                  onChange={(e) => setQuoteRefInput(e.target.value)}
                  placeholder="e.g. QT-2026-904"
                  className="w-full text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 focus:outline-none focus:border-blue-600 dark:focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Total Quote Value (INR)
                </label>
                <input
                  type="number"
                  value={quoteAmountInput}
                  onChange={(e) => setQuoteAmountInput(e.target.value)}
                  placeholder="e.g. 450000"
                  className="w-full text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 focus:outline-none focus:border-blue-600 dark:focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setQuoteTarget(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmitQuote}
                  disabled={!quoteRefInput.trim()}
                  className="px-4 py-1.5 text-xs font-semibold bg-[#1F3965] hover:bg-[#16294a] text-white rounded disabled:opacity-50 transition-colors flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  Confirm Submission
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Regret Modal */}
      {regretTarget && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-lg sm:rounded-lg shadow-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-rose-700 dark:text-rose-400">
                  Regret Quotation
                </h3>
                <p className="text-[11px] font-mono text-slate-500">
                  {regretTarget.rfqNo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRegretTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Declining will notify the buyer that you cannot participate in this quotation round.
              </p>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Reason for Regret *
                </label>
                <select
                  value={regretReason}
                  onChange={(e) => setRegretReason(e.target.value)}
                  className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 focus:outline-none focus:border-rose-600"
                >
                  <option value="Capacity constraint during required schedule">
                    Capacity constraint during required schedule
                  </option>
                  <option value="Raw material unavailability">
                    Raw material unavailability
                  </option>
                  <option value="Commercial terms not acceptable">
                    Commercial terms not acceptable
                  </option>
                  <option value="Material specifications outside manufacturing capability">
                    Specifications outside manufacturing capability
                  </option>
                  <option value="Logistics/delivery location cannot be serviced">
                    Logistics/delivery location cannot be serviced
                  </option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setRegretTarget(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded font-medium"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSubmitRegret}
                  className="px-4 py-1.5 text-xs font-semibold bg-rose-700 hover:bg-rose-800 text-white rounded transition-colors"
                >
                  Confirm Regret
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
