import React, { useState } from 'react';
import {
  ChevronRight,
  FileCheck2,
  FileSpreadsheet,
  FileUp,
  Gavel,
  Truck,
  X,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import { V4QuickActionCandidate, V4QuickActionType } from '../../../types/vendx';
import { useReportOverlayOpen } from '../MobileChromeContext';

interface QuickActionsProps {
  onSelectCandidate: (candidate: V4QuickActionCandidate, actionType: V4QuickActionType) => void;
  onNoCandidate: (actionType: V4QuickActionType) => void;
}

const ACTION_DEFINITIONS: Array<{
  type: V4QuickActionType;
  label: string;
  sheetTitle: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    type: 'submit_quotation',
    label: 'Submit Quotation',
    sheetTitle: 'Select RFQ to Quote',
    Icon: FileSpreadsheet,
  },
  {
    type: 'view_auctions',
    label: 'View Auctions',
    sheetTitle: 'Select Auction Event',
    Icon: Gavel,
  },
  {
    type: 'accept_po',
    label: 'Accept PO',
    sheetTitle: 'Select Purchase Order to Accept',
    Icon: FileCheck2,
  },
  {
    type: 'create_asn',
    label: 'Create ASN',
    sheetTitle: 'Select Pending Line for ASN',
    Icon: Truck,
  },
  {
    type: 'upload_invoice',
    label: 'Upload Invoice',
    sheetTitle: 'Select Pending Line for Invoice & ASN',
    Icon: FileUp,
  },
];

export const QuickActions: React.FC<QuickActionsProps> = ({
  onSelectCandidate,
  onNoCandidate,
}) => {
  const { getV4QuickActionCandidates } = useAccountContext();
  const [pickerState, setPickerState] = useState<{
    actionType: V4QuickActionType;
    title: string;
    candidates: V4QuickActionCandidate[];
  } | null>(null);

  useReportOverlayOpen(Boolean(pickerState));

  const handleActionClick = (actionType: V4QuickActionType, title: string) => {
    const candidates = getV4QuickActionCandidates(actionType);
    if (candidates.length === 0) {
      onNoCandidate(actionType);
      return;
    }
    if (candidates.length === 1) {
      onSelectCandidate(candidates[0], actionType);
      return;
    }
    setPickerState({ actionType, title, candidates });
  };

  return (
    <>
      <section aria-label="Quick Actions" className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[12px] font-bold text-slate-600 dark:text-slate-300">
            Quick Actions
          </h2>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Auto-resolves account
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto thin-scrollbar pb-1">
          {ACTION_DEFINITIONS.map(({ type, label, sheetTitle, Icon }) => (
            <button
              key={type}
              type="button"
              onClick={() => handleActionClick(type, sheetTitle)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e5e9f2] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#1F3965]/40 dark:hover:border-blue-500/40 flex items-center gap-2 shrink-0 whitespace-nowrap transition-colors vendx-press"
            >
              <Icon className="w-4 h-4 text-[#1F3965] dark:text-blue-400 shrink-0" />
              <span className="text-[12px] font-semibold text-slate-900 dark:text-slate-100">
                {label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {pickerState && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] vendx-backdrop-in"
          style={{ position: 'absolute' }}
          onClick={() => setPickerState(null)}
        >
          <div
            className="w-full max-h-[78%] bg-white dark:bg-slate-900 border-t border-[#e5e9f2] dark:border-slate-800 rounded-t-[24px] flex flex-col overflow-hidden shadow-xl vendx-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 pt-3 pb-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-3" />
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-slate-100">
                    {pickerState.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Select a record — account context is handled automatically
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerState(null)}
                  aria-label="Close record selection"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto thin-scrollbar p-3 space-y-2 pb-6">
              {pickerState.candidates.map((cand) => (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => {
                    const actionType = pickerState.actionType;
                    setPickerState(null);
                    onSelectCandidate(cand, actionType);
                  }}
                  className="w-full p-3 rounded-xl border border-[#e5e9f2] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#1F3965]/40 dark:hover:border-blue-500/40 text-left flex items-start justify-between gap-2.5 transition-colors vendx-press"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-slate-900 dark:text-slate-100 truncate">
                        {cand.title}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {cand.deadlineText}
                      </span>
                    </div>
                    <div className="text-[12px] text-slate-600 dark:text-slate-300 truncate">
                      {cand.subtitle}
                    </div>
                    <div className="text-[11px] font-medium text-[#1F3965] dark:text-blue-400 truncate">
                      {cand.buyerOrgName} · <span className="font-mono">{cand.accountCode}</span> ·{' '}
                      {cand.plantLocation}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 self-center" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
