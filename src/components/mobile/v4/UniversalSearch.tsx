import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  Gavel,
  PackageCheck,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import { V4SearchGroupKey, V4SearchResultItem } from '../../../types/vendx';
import { useReportOverlayOpen } from '../MobileChromeContext';

interface UniversalSearchProps {
  onSelectResult: (result: V4SearchResultItem) => void;
}

const RECENT_STORAGE_KEY = 'vendx_v4_recent_searches';

const GROUP_META: Record<
  V4SearchGroupKey,
  { label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  esourcing: { label: 'E-Sourcing', Icon: FileSpreadsheet },
  auctions: { label: 'Auctions', Icon: Gavel },
  po: { label: 'Purchase Orders', Icon: PackageCheck },
  asn: { label: 'ASN', Icon: Truck },
  ds: { label: 'Delivery Schedules', Icon: CalendarClock },
};

const SEARCH_SUGGESTIONS = [
  'PO-4500',
  'Pending',
  'Overdue',
  'Matoda',
  'Sanand',
  'AUC-2026',
  'Vikhroli',
];

export const UniversalSearch: React.FC<UniversalSearchProps> = ({ onSelectResult }) => {
  const { searchV4Global } = useAccountContext();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(RECENT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(0, 6).map(String);
      }
    } catch {
      // ignore storage failure
    }
    return [];
  });
  const inputRef = useRef<HTMLInputElement | null>(null);

  useReportOverlayOpen(open);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 80);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const saveRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try {
        window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  };

  const results = useMemo(() => searchV4Global(query), [query, searchV4Global]);

  const groupedResults = useMemo(() => {
    const order: V4SearchGroupKey[] = ['esourcing', 'auctions', 'po', 'asn', 'ds'];
    return order
      .map((group) => ({
        group,
        ...GROUP_META[group],
        items: results.filter((r) => r.group === group),
      }))
      .filter((g) => g.items.length > 0);
  }, [results]);

  const handleChoose = (item: V4SearchResultItem) => {
    saveRecentSearch(query.trim() || item.transactionRef);
    setOpen(false);
    onSelectResult(item);
  };

  const clearRecents = () => {
    setRecentSearches([]);
    try {
      window.localStorage.removeItem(RECENT_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Global search across accounts"
        className="w-full min-h-[44px] px-3 rounded-xl border border-[#e5e9f2] dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100/80 dark:hover:bg-slate-800 flex items-center justify-between gap-2 text-left transition-colors vendx-press"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="text-[13px] text-slate-500 dark:text-slate-400 truncate">
            Search RFQ, PO, ASN, auction, item, buyer, plant...
          </span>
        </span>
        <span className="text-[11px] font-semibold text-[#1F3965] dark:text-blue-400 shrink-0">
          Search
        </span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-[#f8fafc] dark:bg-slate-950 flex flex-col overflow-hidden vendx-screen-tab"
          style={{ position: 'absolute' }}
        >
          {/* Sticky Search Bar Header */}
          <div className="shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e9f2] dark:border-slate-800 px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="RFQ, PO, ASN, Auction, Item, Buyer, Plant..."
                  className="w-full h-11 pl-9 pr-9 rounded-xl border border-[#e5e9f2] dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#1F3965] dark:focus:border-blue-500"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search query"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 absolute right-1.5 top-1/2 -translate-y-1/2"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[44px] px-3 rounded-xl text-[13px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                Cancel
              </button>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 px-0.5">
              Searching across all authorized vendor accounts automatically
            </div>
          </div>

          {/* Search Body */}
          <div className="flex-1 overflow-y-auto thin-scrollbar px-3.5 py-3.5 space-y-4 pb-8">
            {!query.trim() ? (
              <>
                {recentSearches.length > 0 && (
                  <section className="space-y-2">
                    <div className="flex items-center justify-between px-0.5">
                      <h3 className="text-[12px] font-bold text-slate-700 dark:text-slate-300">
                        Recent Searches
                      </h3>
                      <button
                        type="button"
                        onClick={clearRecents}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setQuery(term)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="text-[13px] text-slate-800 dark:text-slate-200 truncate">
                              {term}
                            </span>
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                <section className="space-y-2">
                  <h3 className="text-[12px] font-bold text-slate-700 dark:text-slate-300 px-0.5">
                    Suggested Queries
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {SEARCH_SUGGESTIONS.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="min-h-[40px] px-3.5 rounded-lg border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px] font-semibold text-[#1F3965] dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors vendx-press"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </section>
              </>
            ) : groupedResults.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-6 text-center space-y-2.5 mt-2">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                  <Search className="w-5 h-5" />
                </div>
                <h3 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
                  No matching transactions
                </h3>
                <p className="text-[12px] text-slate-500 dark:text-slate-400 leading-relaxed max-w-[280px] mx-auto">
                  No authorized RFQs, Auctions, POs, ASNs, or Delivery Schedules match "{query}".
                  Try searching by document number, plant, or buyer name.
                </p>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-[12px] font-semibold text-slate-700 dark:text-slate-200"
                >
                  Clear Search
                </button>
              </div>
            ) : (
              groupedResults.map(({ group, label, Icon, items }) => (
                <section key={group} className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="flex items-center gap-1.5 text-[12px] font-bold text-slate-700 dark:text-slate-300">
                      <Icon className="w-3.5 h-3.5 text-[#1F3965] dark:text-blue-400" />
                      {label}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {items.length}
                    </span>
                  </div>

                  <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleChoose(item)}
                        className="w-full px-3.5 py-3 text-left flex items-start justify-between gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 text-[12px]">
                            <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums truncate">
                              {item.title}
                            </span>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                              ·
                            </span>
                            <span className="text-[11px] font-semibold text-[#1F3965] dark:text-blue-400 shrink-0">
                              {item.statusText}
                            </span>
                          </div>
                          <div className="text-[12px] text-slate-600 dark:text-slate-300 truncate">
                            {item.subtitle}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.buyerOrgName} ·{' '}
                            <span className="font-mono">{item.accountCode}</span> ·{' '}
                            {item.plantLocation}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 self-center" />
                      </button>
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>
        </div>
      )}
    </>
  );
};
