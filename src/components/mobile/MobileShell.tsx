import React from 'react';
import {
  LogOut,
  Bell,
  ChevronLeft,
  FileSpreadsheet,
  Gavel,
  Mail,
  PackageCheck,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Wifi,
  Battery,
  Signal,
  X,
  ChevronRight,
  Moon,
  Sun,
  FileText,
  CalendarClock,
  Truck,
  ClipboardCheck,
  MessageSquare,
  Upload,
  User,
  LayoutGrid,
  Menu,
} from 'lucide-react';
import {
  MobilePlatform,
  MobileScreenId,
  OtgModuleFlags,
  PrimaryModule,
  VendorMessage,
} from '../../types/vendx';

interface MobileShellProps {
  platform: MobilePlatform;
  mobileDark: boolean;
  onToggleMobileDark: () => void;
  activeScreen: MobileScreenId;
  activeModule: PrimaryModule;
  onNavigate: (screen: MobileScreenId, module?: PrimaryModule) => void;
  onBack?: () => void;
  canGoBack: boolean;
  screenTitle: string;
  unreadNotifications: number;
  messages: VendorMessage[];
  otgModuleFlags?: OtgModuleFlags;
  onLogoutOtg?: () => void;
  toastMessage: string | null;
  children: React.ReactNode;
}

export const MobileShell: React.FC<MobileShellProps> = ({
  platform,
  mobileDark,
  onToggleMobileDark,
  activeScreen,
  activeModule,
  onNavigate,
  onBack,
  canGoBack,
  screenTitle,
  unreadNotifications,
  otgModuleFlags,
  onLogoutOtg,
  toastMessage,
  children,
}) => {
  const [launcherOpen, setLauncherOpen] = React.useState(false);
  const [drawerSearch, setDrawerSearch] = React.useState('');

  React.useEffect(() => {
    setLauncherOpen(false);
  }, [activeScreen]);

  const activeDockTab = React.useMemo<'register' | 'otg' | 'alerts' | 'auctions'>(() => {
    if (activeScreen === 'notifications') return 'alerts';
    if (activeModule === 'otg') return 'otg';
    if (activeModule === 'auction') return 'auctions';
    return 'register';
  }, [activeScreen, activeModule]);

  const activeTabIndex = React.useMemo<number>(() => {
    switch (activeDockTab) {
      case 'register':
        return 0;
      case 'otg':
        return 1;
      case 'alerts':
        return 2;
      case 'auctions':
        return 3;
      default:
        return 0;
    }
  }, [activeDockTab]);

  const isDockTabActive = (tab: 'register' | 'otg' | 'alerts' | 'auctions') => activeDockTab === tab;

  const hideBottomNavbar =
    activeScreen === 'transaction-detail' ||
    activeScreen === 'otg-po-detail' ||
    activeScreen === 'auction-detail';

  const quickGridItems = React.useMemo(() => {
    if (activeModule === 'otg' || activeScreen.startsWith('otg-')) {
      return [
        {
          label: 'Overview',
          screen: 'otg-dashboard' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <PackageCheck className="w-[21px] h-[21px]" strokeWidth={1.85} />,
        },
        {
          label: 'Orders',
          screen: 'otg-purchase-orders' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <FileText className="w-[21px] h-[21px]" strokeWidth={1.85} />,
        },
        {
          label: 'Pend. ASN',
          screen: 'otg-pending-asn' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <Upload className="w-[21px] h-[21px]" strokeWidth={1.85} />,
        },
        {
          label: 'Schedules',
          screen: 'otg-delivery-schedules' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <CalendarClock className="w-[21px] h-[21px]" strokeWidth={1.85} />,
        },
        {
          label: 'ASN',
          screen: 'otg-asn' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <Truck className="w-[21px] h-[21px]" strokeWidth={1.85} />,
        },
        ...(otgModuleFlags?.otgInspection !== 'N'
          ? [
              {
                label: 'Ext. QA',
                screen: 'otg-external-inspection' as MobileScreenId,
                module: 'otg' as PrimaryModule,
                icon: <ClipboardCheck className="w-[21px] h-[21px]" strokeWidth={1.85} />,
              },
              {
                label: 'Int. QA',
                screen: 'otg-pending-internal-inspection' as MobileScreenId,
                module: 'otg' as PrimaryModule,
                icon: <ClipboardCheck className="w-[21px] h-[21px]" strokeWidth={1.85} />,
              },
              {
                label: 'Joint QA',
                screen: 'otg-internal-joint-inspection' as MobileScreenId,
                module: 'otg' as PrimaryModule,
                icon: <ShieldCheck className="w-[21px] h-[21px]" strokeWidth={1.85} />,
              },
            ]
          : []),
        {
          label: 'Messages',
          screen: 'otg-messages' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <MessageSquare className="w-[21px] h-[21px]" strokeWidth={1.85} />,
        },
        {
          label: 'Upload',
          screen: 'otg-upload' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <Upload className="w-[21px] h-[21px]" strokeWidth={1.85} />,
        },
        {
          label: 'Register',
          screen: 'transaction-register' as MobileScreenId,
          module: 'esourcing' as PrimaryModule,
          icon: <FileSpreadsheet className="w-[21px] h-[21px]" strokeWidth={1.85} />,
        },
        {
          label: 'Directory',
          screen: 'more-drawer' as MobileScreenId,
          module: activeModule,
          icon: <LayoutGrid className="w-[21px] h-[21px]" strokeWidth={1.85} />,
        },
      ];
    }

    return [
      {
        label: 'Register',
        screen: 'transaction-register' as MobileScreenId,
        module: 'esourcing' as PrimaryModule,
        icon: <FileSpreadsheet className="w-[21px] h-[21px]" strokeWidth={1.85} />,
      },
      {
        label: 'Order to GRN',
        screen: 'otg-dashboard' as MobileScreenId,
        module: 'otg' as PrimaryModule,
        icon: <PackageCheck className="w-[21px] h-[21px]" strokeWidth={1.85} />,
      },
      {
        label: 'Auctions',
        screen: 'auction-list' as MobileScreenId,
        module: 'auction' as PrimaryModule,
        icon: <Gavel className="w-[21px] h-[21px]" strokeWidth={1.85} />,
      },
      {
        label: 'Alerts',
        screen: 'notifications' as MobileScreenId,
        module: activeModule,
        icon: <Bell className="w-[21px] h-[21px]" strokeWidth={1.85} />,
      },
      {
        label: 'All Modules',
        screen: 'more-drawer' as MobileScreenId,
        module: activeModule,
        icon: <LayoutGrid className="w-[21px] h-[21px]" strokeWidth={1.85} />,
      },
      {
        label: 'Messages',
        screen: 'otg-messages' as MobileScreenId,
        module: 'otg' as PrimaryModule,
        icon: <MessageSquare className="w-[21px] h-[21px]" strokeWidth={1.85} />,
      },
      {
        label: 'Upload',
        screen: 'otg-upload' as MobileScreenId,
        module: 'otg' as PrimaryModule,
        icon: <Upload className="w-[21px] h-[21px]" strokeWidth={1.85} />,
      },
      {
        label: 'Account',
        screen: 'account-profile' as MobileScreenId,
        module: activeModule,
        icon: <User className="w-[21px] h-[21px]" strokeWidth={1.85} />,
      },
    ];
  }, [activeModule, activeScreen, otgModuleFlags]);

  const drawerItems: Array<{
    section: string;
    label: string;
    screen: MobileScreenId;
    module: PrimaryModule;
    icon: React.ReactNode;
    meta?: string;
  }> = [
    {
      section: 'E-Sourcing',
      label: 'Transaction Register',
      screen: 'transaction-register',
      module: 'esourcing',
      icon: <FileSpreadsheet className="w-4 h-4" />,
      meta: 'RFQs & Quotations',
    },
    {
      section: 'E-Sourcing',
      label: 'Auctions (Ongoing & Completed)',
      screen: 'auction-list',
      module: 'auction',
      icon: <Gavel className="w-4 h-4" />,
      meta: 'Reverse & R2A',
    },
    {
      section: 'Order to GRN',
      label: 'OTG Dashboard',
      screen: 'otg-dashboard',
      module: 'otg',
      icon: <PackageCheck className="w-4 h-4" />,
      meta: 'PO, DS, ASN KPIs',
    },
    {
      section: 'Order to GRN',
      label: 'Purchase Order',
      screen: 'otg-purchase-orders',
      module: 'otg',
      icon: <FileText className="w-4 h-4" />,
      meta: '79 total · 65 pending',
    },
    {
      section: 'Order to GRN',
      label: otgModuleFlags?.invoiceRegister === 'Y' ? 'Pending ASN and Invoices' : 'Pending ASN',
      screen: 'otg-pending-asn',
      module: 'otg',
      icon: <Upload className="w-4 h-4" />,
      meta: '73 pending lines',
    },
    {
      section: 'Order to GRN',
      label: 'Delivery Schedules',
      screen: 'otg-delivery-schedules',
      module: 'otg',
      icon: <CalendarClock className="w-4 h-4" />,
      meta: '25 overdue',
    },
    ...(otgModuleFlags?.otgInspection !== 'N'
      ? [
          {
            section: 'Order to GRN',
            label: 'External Inspection Register',
            screen: 'otg-external-inspection' as MobileScreenId,
            module: 'otg' as PrimaryModule,
            icon: <ClipboardCheck className="w-4 h-4" />,
            meta: '0 pending',
          },
        ]
      : []),
    {
      section: 'Order to GRN',
      label: 'ASN Management',
      screen: 'otg-asn',
      module: 'otg',
      icon: <Truck className="w-4 h-4" />,
      meta: '33 active · 73 pending',
    },
    ...(otgModuleFlags?.otgInspection !== 'N'
      ? [
          {
            section: 'Order to GRN',
            label: 'Pending Internal Inspection',
            screen: 'otg-pending-internal-inspection' as MobileScreenId,
            module: 'otg' as PrimaryModule,
            icon: <ClipboardCheck className="w-4 h-4" />,
            meta: '0 pending',
          },
          {
            section: 'Order to GRN',
            label: 'Internal & Joint Inspection',
            screen: 'otg-internal-joint-inspection' as MobileScreenId,
            module: 'otg' as PrimaryModule,
            icon: <ShieldCheck className="w-4 h-4" />,
            meta: 'QA log',
          },
        ]
      : []),
    {
      section: 'Order to GRN',
      label: 'Messages',
      screen: 'otg-messages',
      module: 'otg',
      icon: <MessageSquare className="w-4 h-4" />,
      meta: 'Buyer desk',
    },
    {
      section: 'Order to GRN',
      label: 'Upload',
      screen: 'otg-upload',
      module: 'otg',
      icon: <Upload className="w-4 h-4" />,
      meta: 'Invoices & Docs',
    },
  ];

  const filteredDrawer = drawerItems.filter(
    (item) =>
      item.label.toLowerCase().includes(drawerSearch.toLowerCase()) ||
      item.section.toLowerCase().includes(drawerSearch.toLowerCase())
  );

  const groupedSections = ['E-Sourcing', 'Order to GRN'] as const;

  const handleSelectScreen = (screen: MobileScreenId, module?: PrimaryModule) => {
    setLauncherOpen(false);
    onNavigate(screen, module);
  };

  const renderInnerView = () => {
    if (activeScreen === 'more-drawer') {
      return (
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-28 space-y-5 thin-scrollbar">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              All Vend-X Modules
            </p>
            <h2 className="text-lg font-bold tracking-tight mt-0.5">Module Directory</h2>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={drawerSearch}
              onChange={(e) => setDrawerSearch(e.target.value)}
              placeholder="Search module or workflow..."
              className="w-full h-11 pl-9 pr-9 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
            {drawerSearch && (
              <button
                type="button"
                onClick={() => setDrawerSearch('')}
                aria-label="Clear module search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {groupedSections.map((sectionName) => {
            const sectionItems = filteredDrawer.filter((i) => i.section === sectionName);
            if (sectionItems.length === 0) return null;
            return (
              <div key={sectionName} className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
                  {sectionName}
                </h3>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
                  {sectionItems.map((item) => (
                    <button
                      key={item.screen}
                      type="button"
                      onClick={() => handleSelectScreen(item.screen, item.module)}
                      className="w-full min-h-[54px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                          {item.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {item.label}
                          </div>
                          {item.meta && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {item.meta}
                            </div>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Tenant & Session</div>
                <div className="text-sm font-semibold mt-0.5">Godrej · Vendor Account (R)</div>
              </div>
              <button
                type="button"
                onClick={() => handleSelectScreen('account-profile')}
                className="min-h-[44px] px-3 text-xs font-semibold text-blue-700 dark:text-blue-400"
              >
                Account
              </button>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" />
                <span>helpdesk@mavenvista.com</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5" />
                <span className="tabular-nums">91-9033034314</span>
              </div>
              <div className="pt-1 text-[11px] text-slate-400">
                Copyright © 2000-2026 MavenVista Technologies Pvt. Ltd.
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (activeScreen === 'notifications') {
      return (
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-28 space-y-4 thin-scrollbar">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight">Notifications</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {unreadNotifications} unread
            </span>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
            <button
              type="button"
              onClick={() => handleSelectScreen('otg-delivery-schedules', 'otg')}
              className="w-full p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-red-700 dark:text-red-400">
                  Overdue Schedule Alert
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">Just now</span>
              </div>
              <div className="text-sm font-medium">25 Delivery Schedules are overdue</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Order to GRN · Tap to inspect overdue schedule queue
              </div>
            </button>
            <button
              type="button"
              onClick={() => handleSelectScreen('otg-purchase-orders', 'otg')}
              className="w-full p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  PO Action Required
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">Today</span>
              </div>
              <div className="text-sm font-medium">65 Purchase Orders pending acceptance</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                73 shipments pending ASN creation
              </div>
            </button>
            <button
              type="button"
              onClick={() => handleSelectScreen('otg-asn', 'otg')}
              className="w-full p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  ASN Lifecycle Update
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">Yesterday</span>
              </div>
              <div className="text-sm font-medium">22 ASNs Pending for RR · 9 In transit</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                2 GRNs created successfully
              </div>
            </button>
          </div>
        </div>
      );
    }

    if (activeScreen === 'account-profile') {
      return (
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-28 space-y-4 thin-scrollbar">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-blue-700 text-white font-bold text-lg flex items-center justify-center shrink-0">
              R
            </div>
            <div className="min-w-0">
              <div className="text-base font-bold truncate">Vendor Representative (R)</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Buyer Organization: Godrej · Session Active
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
            <button
              type="button"
              onClick={onToggleMobileDark}
              className="w-full min-h-[52px] px-4 flex items-center justify-between text-sm"
            >
              <span className="flex items-center gap-2.5 font-medium">
                {mobileDark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                Mobile Theme
              </span>
              <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                {mobileDark ? 'Dark' : 'Light'}
              </span>
            </button>
            <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                Role & Module Permissions
              </div>
              <div>E-Sourcing · Order to GRN · Reverse & R2A Auctions</div>
            </div>
            <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                MavenVista Support Desk
              </div>
              <div>helpdesk@mavenvista.com · 91-9033034314</div>
            </div>
            {onLogoutOtg && (
              <button
                type="button"
                onClick={onLogoutOtg}
                className="w-full min-h-[50px] px-4 flex items-center justify-between text-xs font-semibold text-red-700 dark:text-red-400"
              >
                <span className="flex items-center gap-2">
                  <LogOut className="w-4 h-4" />
                  Sign Out OTG Session
                </span>
                <span>/otg/logout</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    return children;
  };

  return (
    <div className={mobileDark ? 'dark' : ''}>
      <div
        className={`relative mx-auto w-[378px] sm:w-[392px] h-[790px] flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors ${
          platform === 'ios'
            ? 'rounded-[46px] border-[10px] border-slate-900 dark:border-slate-800 shadow-2xl'
            : 'rounded-[32px] border-[9px] border-slate-800 dark:border-slate-700 shadow-2xl'
        }`}
      >
        {/* Native Status Bar */}
        <div className="shrink-0 h-11 px-6 flex items-center justify-between bg-white/95 dark:bg-slate-900/95 text-[11px] font-semibold select-none">
          <span className="tabular-nums">12:04</span>
          {platform === 'ios' ? (
            <div className="w-24 h-6 rounded-full bg-slate-950 dark:bg-black flex items-center justify-end pr-2">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-800 border border-slate-700" />
            </div>
          ) : (
            <div className="w-3.5 h-3.5 rounded-full bg-slate-950 dark:bg-black" />
          )}
          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
            <Signal className="w-3.5 h-3.5" />
            <Wifi className="w-3.5 h-3.5" />
            <Battery className="w-4 h-4" />
          </div>
        </div>

        {/* Sticky Mobile Top App Bar (52px) */}
        <header className="shrink-0 h-[52px] px-3 flex items-center justify-between gap-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 z-20 transition-colors duration-200">
          <div className="flex items-center gap-1.5 min-w-0">
            {canGoBack && onBack ? (
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="min-w-[44px] min-h-[44px] -ml-1.5 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-200 active:scale-90"
              >
                <ChevronLeft className="w-5 h-5 transition-transform duration-200" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectScreen('more-drawer')}
                aria-label="Open module directory"
                className="min-w-[44px] min-h-[44px] -ml-1 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-200 active:scale-95"
              >
                <span className="font-display font-extrabold text-sm tracking-tight">
                  VEND<span className="text-blue-600 dark:text-blue-400">X</span>
                </span>
              </button>
            )}
            <div key={screenTitle} className="min-w-0 animate-fade-in">
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 leading-none truncate transition-colors duration-200">
                {activeModule === 'esourcing'
                  ? 'E-Sourcing'
                  : activeModule === 'otg'
                  ? 'Order to GRN'
                  : 'Auction'}
              </div>
              <div className="text-sm font-bold tracking-tight truncate leading-tight mt-0.5">
                {screenTitle}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectScreen('account-profile')}
              aria-label="Godrej vendor profile"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="w-7 h-7 rounded-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold flex items-center justify-center">
                R
              </span>
            </button>
          </div>
        </header>

        {/* Scrollable Screen Body */}
        <main className="relative flex-1 flex flex-col min-h-0 overflow-hidden">
          <div key={activeScreen} className="flex-1 flex flex-col min-h-0 overflow-hidden animate-fade-in">
            {renderInnerView()}
          </div>

          {/* Non-intrusive Toast Notification */}
          {toastMessage && (
            <div
              className={`absolute left-3 right-3 z-40 pointer-events-none flex justify-center ${
                hideBottomNavbar ? 'bottom-[96px]' : 'bottom-[136px]'
              }`}
            >
              <div className="px-3.5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg">
                {toastMessage}
              </div>
            </div>
          )}

          {/* Scrim + White Frosted 4-Column Squircle Grid Menu (Triggered by Menu button) */}
          {!hideBottomNavbar && launcherOpen && (
            <>
              <button
                type="button"
                aria-label="Close quick module launcher"
                onClick={() => setLauncherOpen(false)}
                className="absolute inset-0 z-25 bg-slate-950/15 dark:bg-black/45 backdrop-blur-[2px] transition-opacity duration-150"
              />

              <div
                className="absolute bottom-[88px] left-3.5 right-3.5 z-30 rounded-[28px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.22)] p-3.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
              >
                <div className="grid grid-cols-4 gap-x-2 gap-y-3">
                  {quickGridItems.map((item) => {
                    const active = activeScreen === item.screen;
                    return (
                      <button
                        key={item.screen}
                        type="button"
                        onClick={() => handleSelectScreen(item.screen, item.module)}
                        className="flex flex-col items-center justify-start min-h-[70px] group focus-visible:outline-none"
                      >
                        <div
                          className={`w-[54px] h-[54px] rounded-[16px] flex items-center justify-center transition-all duration-150 ${
                            active
                              ? 'bg-slate-200 dark:bg-slate-700 text-slate-950 dark:text-white ring-1 ring-slate-300 dark:ring-slate-600'
                              : 'bg-slate-100/90 dark:bg-slate-800/85 text-slate-800 dark:text-slate-100 group-hover:bg-slate-200/75 dark:group-hover:bg-slate-700/80 group-active:scale-95'
                          }`}
                        >
                          {item.icon}
                        </div>
                        <span
                          className={`text-[11px] mt-1.5 leading-tight text-center truncate w-full px-0.5 ${
                            active
                              ? 'font-semibold text-slate-950 dark:text-white'
                              : 'font-medium text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Floating White Frosted Navigation Dock + Detached Circular Action Button */}
          {!hideBottomNavbar && (
          <nav
            aria-label="Primary mobile navigation"
            className={`absolute left-3.5 right-3.5 z-30 pointer-events-none ${
              platform === 'ios' ? 'bottom-3.5' : 'bottom-3'
            }`}
          >
            <div className="flex items-center justify-between gap-2.5">
              {/* Left Floating White Frosted Capsule (4 Primary Tabs) */}
              <div className="pointer-events-auto relative flex-1 h-[58px] p-1.5 rounded-full bg-white/92 dark:bg-slate-900/92 backdrop-blur-xl border border-slate-200/85 dark:border-slate-700/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)]">
                {/* Smooth Sliding Active Indicator Pill */}
                <div
                  className="absolute top-1.5 bottom-1.5 rounded-full bg-slate-200/90 dark:bg-slate-800 shadow-xs pointer-events-none transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{
                    left: '6px',
                    width: 'calc((100% - 12px) / 4)',
                    transform: `translateX(${activeTabIndex * 100}%)`,
                  }}
                />

                <div className="relative z-10 grid grid-cols-4 h-full items-center">
                  {[
                    {
                      key: 'register' as const,
                      label: 'Register',
                      icon: FileSpreadsheet,
                      target: 'transaction-register' as MobileScreenId,
                      module: 'esourcing' as PrimaryModule,
                      badge: false,
                    },
                    {
                      key: 'otg' as const,
                      label: 'Order to GRN',
                      icon: PackageCheck,
                      target: 'otg-dashboard' as MobileScreenId,
                      module: 'otg' as PrimaryModule,
                      badge: false,
                    },
                    {
                      key: 'alerts' as const,
                      label: 'Notifications',
                      icon: Bell,
                      target: 'notifications' as MobileScreenId,
                      module: activeModule,
                      badge: unreadNotifications > 0,
                    },
                    {
                      key: 'auctions' as const,
                      label: 'Auctions',
                      icon: Gavel,
                      target: 'auction-list' as MobileScreenId,
                      module: 'auction' as PrimaryModule,
                      badge: false,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = isDockTabActive(item.key);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        title={item.label}
                        aria-label={item.label}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => handleSelectScreen(item.target, item.module)}
                        className="h-[46px] rounded-full flex items-center justify-center relative transition-transform duration-200 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/35"
                      >
                        <span
                          className={`w-[54px] h-[44px] rounded-full flex items-center justify-center transition-all duration-300 ${
                            active
                              ? 'text-slate-950 dark:text-white font-bold'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                          }`}
                        >
                          <span className="relative">
                            <Icon
                              className={`w-[21px] h-[21px] transition-transform duration-300 ${
                                active ? 'scale-110' : 'scale-100'
                              }`}
                              strokeWidth={active ? 2.3 : 1.75}
                            />
                            {item.badge && (
                              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-slate-900 dark:bg-white ring-2 ring-white dark:ring-slate-900" />
                            )}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Detached Circular Quick-Launcher Button (Menu for OTG, smooth animated transition) */}
              <div
                className={`transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] transform ${
                  activeModule === 'otg' || activeScreen.startsWith('otg-')
                    ? 'opacity-100 scale-100 w-[58px] pointer-events-auto'
                    : 'opacity-0 scale-75 w-0 pointer-events-none -mr-2.5 overflow-hidden'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setLauncherOpen((open) => !open)}
                  aria-label={launcherOpen ? 'Close OTG menu' : 'Open OTG menu'}
                  aria-expanded={launcherOpen}
                  className="w-[58px] h-[58px] rounded-full bg-white/92 dark:bg-slate-900/92 backdrop-blur-xl border border-slate-200/85 dark:border-slate-700/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)] flex items-center justify-center text-slate-900 dark:text-slate-100 shrink-0 transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/35"
                >
                  <span className="flex items-center justify-center">
                    <Menu
                      className={`w-[22px] h-[22px] transition-transform duration-300 ${
                        launcherOpen ? 'rotate-90 text-blue-600 dark:text-blue-400' : 'rotate-0'
                      }`}
                      strokeWidth={2}
                    />
                  </span>
                </button>
              </div>
            </div>

            {/* Subtle System Home Indicator */}
            <div className="mt-1.5 flex justify-center">
              <div
                className={`rounded-full bg-slate-900/20 dark:bg-slate-100/20 ${
                  platform === 'ios' ? 'w-28 h-1' : 'w-18 h-1'
                }`}
              />
            </div>
          </nav>
          )}
        </main>
      </div>
    </div>
  );
};
