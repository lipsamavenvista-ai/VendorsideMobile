import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, Search, SlidersHorizontal, FileText } from 'lucide-react';

export const DesignSystemView: React.FC = () => {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sampleInput, setSampleInput] = useState('RFQ-2026-88412');
  const [statePreview, setStatePreview] = useState<'empty' | 'loading' | 'error'>('empty');

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-10">
      <div className="max-w-2xl space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Vend-X Mobile Design System
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          Shared design tokens and accessible mobile components engineered for Apple Human Interface Guidelines and Material Design 3.
        </p>
      </div>

      {/* 1. Color Palette (60-30-10) */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold tracking-tight">01. Color System (60-30-10 Allocation)</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Neutral canvas and surface hierarchy keep semantic procurement alerts instantly legible outdoors.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {[
            { name: 'Canvas Neutral', hex: '#F8FAFC', darkHex: '#020617', role: '60% App Backdrop' },
            { name: 'Card Surface', hex: '#FFFFFF', darkHex: '#0F172A', role: '30% Containers' },
            { name: 'Hairline Border', hex: '#E2E8F0', darkHex: '#1E293B', role: '1px Separators' },
            { name: 'Vend-X Cobalt', hex: '#1D4ED8', darkHex: '#3B82F6', role: '10% Primary CTA' },
            { name: 'Pending Amber', hex: '#B45309', darkHex: '#FBBF24', role: 'Pending / RR' },
            { name: 'Overdue Crimson', hex: '#B91C1C', darkHex: '#F87171', role: 'Overdue / Reject' },
          ].map((c) => (
            <div
              key={c.name}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 space-y-2.5"
            >
              <div
                className="h-12 rounded-xl border border-slate-200/70 dark:border-slate-700"
                style={{ backgroundColor: c.hex }}
              />
              <div>
                <div className="text-xs font-bold">{c.name}</div>
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                  {c.hex} · {c.darkHex}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{c.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Typography & Tabular Numerals */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">02. Typography & Tabular Discipline</h2>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Screen Display · Plus Jakarta Sans 700 · 22px
              </div>
              <div className="text-[22px] font-bold font-display tracking-tight mt-0.5">
                Transaction Register
              </div>
            </div>
            <span className="text-xs font-mono text-slate-500">lineHeight: 28</span>
          </div>
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Card Body · DM Sans 400/500 · 14px
              </div>
              <div className="text-sm font-medium mt-0.5">
                Godrej Vikhroli Plant 01 · 45 Days Net from GRN
              </div>
            </div>
            <span className="text-xs font-mono text-slate-500">lineHeight: 20</span>
          </div>
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Identifiers & Currency · JetBrains Mono / Tabular Numerals
              </div>
              <div className="text-base font-mono font-semibold tabular-nums mt-0.5">
                RFQ-2026-88412 · INR 14,85,000 · 24/11/2026
              </div>
            </div>
            <span className="text-xs font-mono text-slate-500">tabular-nums</span>
          </div>
        </div>
      </section>

      {/* 3. Interactive Component Specimens */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">03. Reusable Native Component Library</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Buttons & Touch Targets */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="text-sm font-bold">Buttons & Touch Targets (Min 44×44px)</div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="min-h-[44px] px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors"
              >
                Accept PO (Primary)
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Export CSV (Secondary)
              </button>
              <button
                type="button"
                className="min-h-[44px] px-3.5 rounded-xl border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 text-xs font-semibold"
              >
                Reject PO (Destructive)
              </button>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Search & Filter Input
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={sampleInput}
                    onChange={(e) => setSampleInput(e.target.value)}
                    className="w-full h-11 pl-9 pr-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <button
                  type="button"
                  aria-label="Open filter sheet"
                  className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* System States: Empty, Loading, Error */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-bold">Data Lifecycle States</div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {(['empty', 'loading', 'error'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatePreview(st)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md capitalize ${
                      statePreview === st
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {statePreview === 'empty' && (
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 text-center space-y-1.5">
                <FileText className="w-6 h-6 text-slate-400 mx-auto" />
                <div className="text-sm font-semibold">No Records Found</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Matches External Inspection & Transaction Register empty states.
                </p>
              </div>
            )}

            {statePreview === 'loading' && (
              <div className="space-y-2.5">
                <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
            )}

            {statePreview === 'error' && (
              <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/60 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-bold text-red-700 dark:text-red-400">
                    Session Expired or Network Timeout
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Re-authenticate with your Godrej Vend-X credentials to resume syncing.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Confirmation Dialog Specimen */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-xl">
            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
              <CheckCircle2 className="w-5 h-5" />
              <h3 className="text-base font-bold">Confirmation Dialog</h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Irreversible actions (PO acceptance, rejection, bid submission) always trigger an explicit native confirmation modal before dispatching API mutations.
            </p>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="w-full min-h-[44px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
