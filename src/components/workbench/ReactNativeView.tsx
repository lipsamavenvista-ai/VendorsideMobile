import React, { useState } from 'react';
import { Check, Copy, FileCode2, ShieldCheck, Smartphone } from 'lucide-react';
import { PLATFORM_COMPATIBILITY_MATRIX, RN_BLUEPRINT_FILES } from '../../data/rnBlueprint';

export const ReactNativeView: React.FC = () => {
  const [selectedPath, setSelectedPath] = useState<string>(RN_BLUEPRINT_FILES[0].path);
  const [copied, setCopied] = useState(false);

  const activeFile =
    RN_BLUEPRINT_FILES.find((f) => f.path === selectedPath) ?? RN_BLUEPRINT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="max-w-3xl space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          React Native + TypeScript Implementation Blueprint
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          Production-structured Expo / React Native source modules configured with TanStack Query, SecureStore authentication, centralized design tokens, and Jest feature-parity tests.
        </p>
      </div>

      {/* Code Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
            Project Files ({RN_BLUEPRINT_FILES.length})
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {RN_BLUEPRINT_FILES.map((file) => {
              const active = file.path === activeFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full px-4 py-3 text-left transition-colors flex items-start gap-2.5 ${
                    active
                      ? 'bg-blue-50/70 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <FileCode2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      active ? 'text-blue-700 dark:text-blue-400' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-semibold truncate">{file.path}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {file.category}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-mono font-bold truncate">{activeFile.path}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {activeFile.summary}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 shrink-0 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto bg-slate-950 text-slate-100 max-h-[540px] thin-scrollbar">
            <code>{activeFile.code}</code>
          </pre>
        </div>
      </div>

      {/* Android & iOS Compatibility Matrix */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          <h2 className="text-lg font-bold tracking-tight">
            Android (Material 3) & iOS (HIG) Compatibility Checklist
          </h2>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-semibold">Capability</th>
                  <th className="py-3 px-4 font-semibold">iOS Implementation</th>
                  <th className="py-3 px-4 font-semibold">Android Implementation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {PLATFORM_COMPATIBILITY_MATRIX.map((row) => (
                  <tr key={row.capability}>
                    <td className="py-3 px-4 font-bold whitespace-nowrap">{row.capability}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{row.ios}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{row.android}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* API & Auth Contract Note */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          <div className="font-bold text-slate-900 dark:text-slate-100">
            Zero Mock Data in Production Workflows
          </div>
          <p>
            Every screen in the React Native codebase reads from <span className="font-mono text-xs">vendxClient.ts</span> using encrypted <span className="font-mono text-xs">Expo SecureStore</span> session tokens and TanStack Query caching. Point <span className="font-mono text-xs">tenantBaseUrl</span> to your authorized Vend-X server without modifying business logic or calculations.
          </p>
        </div>
      </div>
    </div>
  );
};
