import React from 'react';
import {
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  Gavel,
  PackageCheck,
  Truck,
} from 'lucide-react';
import { V5JourneyStage, V5JourneyStageKey } from '../../../types/vendx';

interface ProcurementJourneyProps {
  stages: V5JourneyStage[];
  onSelectStage: (stage: V5JourneyStage) => void;
}

const STAGE_ICONS: Record<V5JourneyStageKey, React.ComponentType<{ className?: string }>> = {
  sourcing: FileSpreadsheet,
  auctions: Gavel,
  orders: PackageCheck,
  delivery: Truck,
  quality: ClipboardCheck,
};

export const ProcurementJourney: React.FC<ProcurementJourneyProps> = ({
  stages,
  onSelectStage,
}) => {
  return (
    <section aria-label="Procurement Journey" className="space-y-2">
      <div className="flex items-center justify-between px-0.5">
        <div>
          <h2 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
            Procurement Journey
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Connected end-to-end stage flow · Tap any stage to open
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-3">
        <div className="space-y-0">
          {stages.map((stage, idx) => {
            const Icon = STAGE_ICONS[stage.key];
            const isLast = idx === stages.length - 1;
            const totalSafe = stage.total > 0 ? stage.total : 1;
            const completedPct = stage.total > 0 ? (stage.completed / totalSafe) * 100 : 0;
            const inProgPct = stage.total > 0 ? (stage.inProgress / totalSafe) * 100 : 0;
            const pendingPct = stage.total > 0 ? (stage.pending / totalSafe) * 100 : 0;

            return (
              <div key={stage.key} className="flex items-stretch gap-2.5">
                {/* Connected Vertical Stepper Spine */}
                <div className="flex flex-col items-center shrink-0 pt-2">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-bold tabular-nums ${
                      !stage.enabled
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                        : stage.pending > 0
                          ? 'bg-[#1F3965] dark:bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-[#1F3965] dark:text-blue-400'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  {!isLast && (
                    <div
                      aria-hidden="true"
                      className="w-px flex-1 min-h-[16px] bg-slate-200 dark:bg-slate-700 my-1"
                    />
                  )}
                </div>

                {/* Stage Content Row */}
                <button
                  type="button"
                  disabled={!stage.enabled}
                  onClick={() => onSelectStage(stage)}
                  className={`flex-1 min-w-0 text-left py-2 ${
                    !isLast ? 'border-b border-slate-100 dark:border-slate-800' : ''
                  } ${
                    stage.enabled
                      ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-lg px-2 -mx-1 transition-colors vendx-press'
                      : 'opacity-55 cursor-not-allowed px-2 -mx-1'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100 truncate">
                        {stage.step}. {stage.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {stage.enabled ? stage.subtitle : 'Not enabled on selected account'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[13px] font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {stage.total}
                      </span>
                      {stage.enabled && <ChevronRight className="w-4 h-4 text-slate-400" />}
                    </div>
                  </div>

                  {stage.enabled && (
                    <>
                      {/* Micro Stage Distribution Bar */}
                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex mt-2">
                        {stage.pending > 0 && (
                          <div
                            style={{ width: `${pendingPct}%` }}
                            className="h-full bg-amber-500 dark:bg-amber-400"
                          />
                        )}
                        {stage.inProgress > 0 && (
                          <div
                            style={{ width: `${inProgPct}%` }}
                            className="h-full bg-[#1F3965] dark:bg-blue-500"
                          />
                        )}
                        {stage.completed > 0 && (
                          <div
                            style={{ width: `${completedPct}%` }}
                            className="h-full bg-emerald-600 dark:bg-emerald-400"
                          />
                        )}
                      </div>

                      {/* Exact Total / Pending / In-Progress / Completed metrics */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] tabular-nums">
                        <span className="text-amber-700 dark:text-amber-400 font-semibold">
                          Pending {stage.pending}
                        </span>
                        <span className="text-[#1F3965] dark:text-blue-400 font-semibold">
                          In-progress {stage.inProgress}
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          Completed {stage.completed}
                        </span>
                      </div>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
