import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Smartphone, Monitor } from 'lucide-react';
import { FEATURE_INVENTORY, MOBILE_SCREEN_INVENTORY } from '../../data/vendxData';

export const ArchitectureView: React.FC = () => {
  const [moduleFilter, setModuleFilter] = useState<'All' | 'Global Shell' | 'E-Sourcing' | 'Order to GRN' | 'Auction'>('All');

  const filteredFeatures = FEATURE_INVENTORY.filter((f) =>
    moduleFilter === 'All' ? true : f.module === moduleFilter
  );

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-10">
      {/* Header */}
      <div className="max-w-3xl space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Vend-X Web-to-Mobile Analysis & Architecture
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          Pre-implementation functional audit derived from the authenticated Godrej Vend-X portal screenshots across E-Sourcing, Order to GRN, and Auction modules.
        </p>
      </div>

      {/* 1. Existing Web App Analysis & Transparency Note */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-bold">01. Existing Web Application Analysis</h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Vend-X (MavenVista Technologies) operates as a multi-tenant B2B supplier portal (tenant observed: <strong className="font-semibold text-slate-900 dark:text-slate-100">Godrej</strong>, user avatar <strong className="font-semibold text-slate-900 dark:text-slate-100">R</strong>) organized into three interconnected operational suites:
          </p>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-slate-100">E-Sourcing:</strong> Houses the 11+ column <span className="font-medium">Transaction Register</span> grid with inline AG-Grid style column filters (`IS`, `CONTAINS`, `VALUE`), date-range picker, column visibility (`COLUMNS`), `EXPORT`, `FILTERS`, row selection, and pagination (`25` rows/page).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">Order to GRN (OTG):</strong> Houses an operational analytics Dashboard (`79` PO Stages, `25` Overdue Delivery Schedules, `73` Pending ASN, `33` ASN Stages, `0` External/Internal Inspections) plus 8 execution sub-modules (`Purchase Order`, `Delivery Schedules`, `External Inspection Register`, `ASN`, `Pending Internal Inspection`, `Internal & Joint Inspection`, `Messages`, `Upload`).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">Auction:</strong> Houses `Ongoing` and `Completed` reverse/R2A auctions with a 10-column filterable grid (`Auction Number`, `Auction Name`, `Status`, `Time Remaining`, `Category/Product`, `Inquiry RFQ Number`, `RFQ Quantity`, `R2A Auction`, `Auction Category`, `Basis of Auction`).
            </li>
          </ul>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
            <Lock className="w-4 h-4" />
            <h2 className="text-sm font-bold">Authentication Scope Note</h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Because <span className="font-mono text-[11px]">testing185.vend-x.com</span> requires an authorized corporate session, all exact field schemas and counters are grounded in the 3 provided screenshots.
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Sub-screens with expandable submenus (<span className="font-medium">Purchase Order</span>, <span className="font-medium">ASN</span>, <span className="font-medium">Upload</span>, <span className="font-medium">Inspections</span>) are mapped into the mobile navigation tree with standard Vend-X API adapters ready to bind to your authorized REST endpoints.
          </p>
        </div>
      </section>

      {/* 2. Navigation Architecture Comparison */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">02. Desktop vs. Mobile Navigation Architecture</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Monitor className="w-4 h-4" />
              Existing Desktop Navigation
            </div>
            <div className="text-xs space-y-2 text-slate-600 dark:text-slate-300">
              <div>• Top bar: Hamburger + Logo + Module Switcher + Tenant (Godrej) + User (R)</div>
              <div>• E-Sourcing rail: Transaction Register, Auction, Order to GRN</div>
              <div>• OTG rail (9 items + expandable submenus): Dashboard, PO, DS, External Inspection, ASN, Pending Internal, Internal & Joint, Messages, Upload</div>
              <div>• Auction rail: Ongoing, Completed</div>
              <div>• Bottom footer: MavenVista copyright + support email/phone + floating `g+` help widget</div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 text-xs font-semibold">
              <Smartphone className="w-4 h-4" />
              Redesigned Mobile Architecture (iOS HIG & Material 3)
            </div>
            <div className="text-xs space-y-2 text-slate-600 dark:text-slate-300">
              <div>• <strong>Floating White Frosted Dock (4 icons):</strong> Register · Order to GRN · Notifications · Auctions inside a translucent pill capsule</div>
              <div>• <strong>Detached Quick-Launcher (+ / ×):</strong> Circular floating trigger opening a 4×3 white frosted squircle grid for all 12 Vend-X modules</div>
              <div>• <strong>Compact Top Bar (52px):</strong> Module context + Screen title + Godrej (R) Account</div>
              <div>• <strong>Drill-Down Stacks & Bottom Sheets:</strong> Record Details on native stack; Filters, Sort, Columns, Export on drag-dismissible sheets</div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Complete Feature Inventory */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight">03. Complete Feature Inventory</h2>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-x-auto">
            {(['All', 'Global Shell', 'E-Sourcing', 'Order to GRN', 'Auction'] as const).map((mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => setModuleFilter(mod)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  moduleFilter === mod
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {mod}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredFeatures.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {item.module} · {item.navigationPath}
                  </div>
                  <h3 className="text-base font-bold mt-0.5">{item.desktopScreen}</h3>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    item.verificationStatus === 'Observed in Screenshots'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {item.verificationStatus}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.functionality}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <div className="font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Preserved Actions & Permissions
                  </div>
                  <div className="text-slate-700 dark:text-slate-200">
                    {item.userActions.join(' · ')}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 mt-1">{item.permissions}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Mobile UX Challenge
                  </div>
                  <div className="text-slate-700 dark:text-slate-200">{item.mobileChallenge}</div>
                </div>
                <div>
                  <div className="font-semibold text-blue-700 dark:text-blue-400 mb-1">
                    Recommended Mobile Interaction
                  </div>
                  <div className="text-slate-700 dark:text-slate-200">
                    {item.recommendedMobileInteraction}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. User Journey Diagrams */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">04. Core Mobile User Journeys</h2>
        <div className="grid grid-cols-1 gap-4">
          {[
            {
              title: 'Journey A · Transaction Register Filtering & RFQ Drill-Down',
              steps: [
                'Open Register Tab',
                'Search RFQ / Tap Filters Sheet',
                'Select Status / Date / Destination',
                'Apply (Cards Update)',
                'Tap Card → Transaction Detail',
                'Submit Quote / Export PDF',
              ],
            },
            {
              title: 'Journey B · Order to GRN Operational Triage (PO → DS → ASN)',
              steps: [
                'Open Order to GRN Tab',
                'Tap PO Stages (65 Pending)',
                'Open PO Detail → Accept PO',
                'Confirm Modal',
                'Check 25 Overdue Schedules',
                'Create & Track ASN to GRN',
              ],
            },
            {
              title: 'Journey C · Live Auction Monitoring & Bidding',
              steps: [
                'Open Auctions Tab',
                'Filter Ongoing (R2A / Basis)',
                'Monitor Live Countdown',
                'Tap Auction → Auction Room',
                'Enter Unit Bid & Submit',
              ],
            },
          ].map((journey) => (
            <div
              key={journey.title}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <div className="text-sm font-bold">{journey.title}</div>
              <div className="flex flex-wrap items-center gap-2">
                {journey.steps.map((step, i) => (
                  <React.Fragment key={step}>
                    <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium">
                      {i + 1}. {step}
                    </div>
                    {i < journey.steps.length - 1 && (
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Complete Mobile Screen Inventory */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">
          05. Complete Mobile Screen Inventory ({MOBILE_SCREEN_INVENTORY.length} Screens)
        </h2>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-semibold">Module</th>
                  <th className="py-3 px-4 font-semibold">Mobile Screen</th>
                  <th className="py-3 px-4 font-semibold">Navigation Tier</th>
                  <th className="py-3 px-4 font-semibold">Purpose & Feature Parity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {MOBILE_SCREEN_INVENTORY.map((scr) => (
                  <tr key={scr.id}>
                    <td className="py-3 px-4 font-medium whitespace-nowrap">{scr.module}</td>
                    <td className="py-3 px-4 font-bold whitespace-nowrap">{scr.title}</td>
                    <td className="py-3 px-4 whitespace-nowrap text-blue-700 dark:text-blue-400 font-semibold">
                      {scr.navigationTier}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {scr.purpose}{' '}
                      <span className="text-slate-400">· {scr.parityStatus}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 6. Visual Direction & References */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold">
          <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          Design References & Visual Direction
        </div>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Visual restraint inspired by <strong className="font-semibold">Ramp</strong> (financial card density and tabular alignment), <strong className="font-semibold">Linear</strong> (hairline borders and clean keyboard/search ergonomics), <strong className="font-semibold">Stripe Dashboard Mobile</strong> (KPI stage clarity), and <strong className="font-semibold">Revolut Business</strong> (bottom-sheet action confirmation). All touch targets exceed 44pt (iOS HIG) and 48dp (Material 3).
        </p>
      </section>
    </div>
  );
};
