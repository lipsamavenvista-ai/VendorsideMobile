import React from 'react';
import {
  AppBar,
  Avatar,
  Backdrop,
  Box,
  Button,
  CircularProgress,
  Divider,
  Fab,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Snackbar,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';
import {
  LogOut,
  Bell,
  ChevronLeft,
  ChevronDown,
  FileSpreadsheet,
  Gavel,
  Mail,
  PackageCheck,
  Phone,
  Search,
  ShieldCheck,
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
  Building2,
  ArrowRightLeft,
  LayoutDashboard,
} from 'lucide-react';
import {
  AppExperienceVersion,
  MobileScreenId,
  OtgDashboardMetrics,
  OtgModuleFlags,
  PrimaryModule,
  VendorAccount,
  VendorMessage,
  VendorUserProfile,
} from '../../types/vendx';
import { AccountSwitcherSheet } from './AccountSwitcherSheet';
import { PermissionAwareNavigation } from './PermissionAwareNavigation';
import { VendxMuiProvider } from '../../theme/VendxMuiProvider';
import { MobileChromeProvider, useOverlayChromeController } from './MobileChromeContext';
import {
  MOBILE_BORDER,
  mobileCardSx,
  mobileDockPillSx,
  mobileDockThumbSx,
  mobileListScrollSx,
} from './mobileChromeSx';

interface MobileShellProps {
  experienceVersion: AppExperienceVersion;
  onToggleExperienceVersion: (version: AppExperienceVersion) => void;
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
  otgMetrics: OtgDashboardMetrics;
  otgModuleFlags?: OtgModuleFlags;
  onLogoutOtg?: () => void;
  toastMessage: string | null;
  activeAccount: VendorAccount | null;
  accounts: VendorAccount[];
  userProfile: VendorUserProfile;
  switchingAccountId: string | null;
  onSelectAccount: (account: VendorAccount) => void;
  accountSwitcherOpen: boolean;
  onOpenSwitcher: () => void;
  onCloseSwitcher: () => void;
  v3ModuleAccess?: {
    register: boolean;
    otg: boolean;
    auctions: boolean;
    notifications: boolean;
  };
  children: React.ReactNode;
}

const iconSx = { width: 21, height: 21 } as const;
const smallIconSx = { width: 16, height: 16 } as const;

export const MobileShell: React.FC<MobileShellProps> = ({
  experienceVersion,
  onToggleExperienceVersion,
  mobileDark,
  onToggleMobileDark,
  activeScreen,
  activeModule,
  onNavigate,
  onBack,
  canGoBack,
  screenTitle,
  unreadNotifications,
  messages,
  otgMetrics,
  otgModuleFlags,
  onLogoutOtg,
  toastMessage,
  activeAccount,
  accounts,
  userProfile,
  switchingAccountId,
  onSelectAccount,
  accountSwitcherOpen,
  onOpenSwitcher,
  onCloseSwitcher,
  v3ModuleAccess,
  children,
}) => {
  const [launcherOpen, setLauncherOpen] = React.useState(false);
  const [drawerSearch, setDrawerSearch] = React.useState('');
  const [overlayOpen, setOverlayOpen] = React.useState(false);

  const { reportOverlay, resetOverlays } = useOverlayChromeController(setOverlayOpen);
  const chromeApi = React.useMemo(() => ({ reportOverlay }), [reportOverlay]);

  const prevNavRef = React.useRef<{ screen: MobileScreenId; accountId: string | null }>({
    screen: activeScreen,
    accountId: activeAccount?.id ?? null,
  });

  const screenTransitionClass = React.useMemo(() => {
    const prev = prevNavRef.current;
    if (prev.accountId !== (activeAccount?.id ?? null)) {
      return 'vendx-screen-tab';
    }
    const prevScreen = prev.screen;
    if (prevScreen === activeScreen) return 'vendx-screen-tab';

    const detailPushPairs: Array<[MobileScreenId, MobileScreenId]> = [
      ['transaction-register', 'transaction-detail'],
      ['otg-purchase-orders', 'otg-po-detail'],
      ['auction-list', 'auction-detail'],
      ['vendor-workspace', 'v2-account-dashboard'],
      ['v3-home', 'transaction-detail'],
      ['v3-home', 'otg-po-detail'],
      ['v3-home', 'auction-detail'],
      ['v4-home', 'transaction-detail'],
      ['v4-home', 'otg-po-detail'],
      ['v4-home', 'auction-detail'],
      ['v4-home', 'v4-otg'],
      ['v4-otg', 'otg-po-detail'],
      ['v5-home', 'transaction-detail'],
      ['v5-home', 'otg-po-detail'],
      ['v5-home', 'auction-detail'],
      ['v5-home', 'v5-otg'],
      ['v5-otg', 'otg-po-detail'],
      ['v7-home', 'transaction-detail'],
      ['v7-home', 'otg-po-detail'],
      ['v7-home', 'auction-detail'],
      ['v7-home', 'v7-otg'],
      ['v7-home', 'v7-register'],
      ['v7-home', 'v7-auction'],
      ['v7-otg', 'otg-po-detail'],
      ['v7-register', 'transaction-detail'],
      ['v7-auction', 'auction-detail'],
    ];

    if (
      detailPushPairs.some(([from, to]) => from === prevScreen && to === activeScreen) ||
      (prevScreen === 'otg-dashboard' &&
        activeScreen.startsWith('otg-') &&
        activeScreen !== 'otg-dashboard') ||
      activeScreen === 'account-profile' ||
      activeScreen === 'more-drawer'
    ) {
      return 'vendx-screen-forward';
    }

    if (
      detailPushPairs.some(([from, to]) => to === prevScreen && from === activeScreen) ||
      activeScreen === 'vendor-workspace' ||
      activeScreen === 'v3-home' ||
      activeScreen === 'v4-home' ||
      activeScreen === 'v5-home' ||
      activeScreen === 'v7-home' ||
      (activeScreen === 'v4-otg' && prevScreen === 'otg-po-detail') ||
      (activeScreen === 'v5-otg' && prevScreen === 'otg-po-detail') ||
      (activeScreen === 'v7-otg' && prevScreen === 'otg-po-detail') ||
      (activeScreen === 'v7-register' && prevScreen === 'transaction-detail') ||
      (activeScreen === 'v7-auction' && prevScreen === 'auction-detail') ||
      (activeScreen === 'otg-dashboard' && prevScreen.startsWith('otg-')) ||
      prevScreen === 'account-profile' ||
      prevScreen === 'more-drawer'
    ) {
      return 'vendx-screen-back';
    }

    return 'vendx-screen-tab';
  }, [activeScreen, activeAccount?.id]);

  React.useEffect(() => {
    prevNavRef.current = { screen: activeScreen, accountId: activeAccount?.id ?? null };
  }, [activeScreen, activeAccount?.id]);

  React.useEffect(() => {
    setLauncherOpen(false);
    resetOverlays();
  }, [activeScreen, activeAccount?.id, resetOverlays]);

  const isModuleFirst =
    experienceVersion === 'v3' ||
    experienceVersion === 'v4' ||
    experienceVersion === 'v5' ||
    experienceVersion === 'v7';
  const isUnifiedSurface =
    experienceVersion === 'v4' ||
    experienceVersion === 'v5' ||
    experienceVersion === 'v7';

  const permissions = isModuleFirst
    ? {
        eSourcing: v3ModuleAccess?.register ?? true,
        orderToGrn: v3ModuleAccess?.otg ?? true,
        auctions: v3ModuleAccess?.auctions ?? true,
        notifications: v3ModuleAccess?.notifications ?? true,
      }
    : (activeAccount?.permissions ?? {
        eSourcing: true,
        orderToGrn: true,
        auctions: true,
        notifications: true,
      });

  const dockTabs = React.useMemo(() => {
    const tabs: Array<{
      key: 'overview' | 'register' | 'otg' | 'alerts' | 'auctions';
      label: string;
      icon: React.ComponentType<{
        style?: React.CSSProperties;
        strokeWidth?: number;
      }>;
      target: MobileScreenId;
      module: PrimaryModule;
      badge: boolean;
    }> = [
      {
        key: 'overview',
        label: 'Workspaces',
        icon: LayoutDashboard,
        target: 'vendor-workspace',
        module: activeModule,
        badge: false,
      },
    ];

    if (permissions.eSourcing) {
      tabs.push({
        key: 'register',
        label: 'Register',
        icon: FileSpreadsheet,
        target: 'transaction-register',
        module: 'esourcing',
        badge: false,
      });
    }
    if (permissions.orderToGrn) {
      tabs.push({
        key: 'otg',
        label: 'Order to GRN',
        icon: PackageCheck,
        target: 'otg-dashboard',
        module: 'otg',
        badge: false,
      });
    }
    if (permissions.notifications) {
      tabs.push({
        key: 'alerts',
        label: 'Notifications',
        icon: Bell,
        target: 'notifications',
        module: activeModule,
        badge: unreadNotifications > 0,
      });
    }
    if (permissions.auctions) {
      tabs.push({
        key: 'auctions',
        label: 'Auctions',
        icon: Gavel,
        target: 'auction-list',
        module: 'auction',
        badge: false,
      });
    }
    return tabs;
  }, [
    permissions.eSourcing,
    permissions.orderToGrn,
    permissions.notifications,
    permissions.auctions,
    activeModule,
    unreadNotifications,
  ]);

  const activeDockTab = React.useMemo<'overview' | 'register' | 'otg' | 'alerts' | 'auctions'>(() => {
    if (activeScreen === 'v2-account-dashboard') return 'overview';
    if (activeScreen === 'notifications') return 'alerts';
    if (activeModule === 'otg') return 'otg';
    if (activeModule === 'auction') return 'auctions';
    return 'register';
  }, [activeScreen, activeModule]);

  const activeTabIndex = React.useMemo<number>(() => {
    const idx = dockTabs.findIndex((t) => t.key === activeDockTab);
    return idx >= 0 ? idx : 0;
  }, [dockTabs, activeDockTab]);

  const isDockTabActive = (tab: 'overview' | 'register' | 'otg' | 'alerts' | 'auctions') =>
    activeDockTab === tab;

  const isWorkspaceScreen = activeScreen === 'vendor-workspace';
  const isV3HomeScreen = activeScreen === 'v3-home';
  const isV4HomeScreen = activeScreen === 'v4-home';
  const isV4OtgScreen = activeScreen === 'v4-otg';
  const isV5HomeScreen = activeScreen === 'v5-home';
  const isV5OtgScreen = activeScreen === 'v5-otg';
  const isV7Screen =
    activeScreen === 'v7-home' ||
    activeScreen === 'v7-otg' ||
    activeScreen === 'v7-register' ||
    activeScreen === 'v7-auction';
  const hideAppBar =
    isWorkspaceScreen ||
    isV3HomeScreen ||
    isV4HomeScreen ||
    isV4OtgScreen ||
    isV5HomeScreen ||
    isV5OtgScreen ||
    isV7Screen;

  const isDetailScreen =
    activeScreen === 'transaction-detail' ||
    activeScreen === 'otg-po-detail' ||
    activeScreen === 'auction-detail';

  const hideBottomNavbar =
    overlayOpen ||
    isWorkspaceScreen ||
    (experienceVersion === 'v1' && dockTabs.length === 0) ||
    isDetailScreen;

  const quickGridItems = React.useMemo(() => {
    if (permissions.orderToGrn && (activeModule === 'otg' || activeScreen.startsWith('otg-'))) {
      return [
        {
          label: 'Overview',
          screen: 'otg-dashboard' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <PackageCheck style={iconSx} strokeWidth={1.85} />,
        },
        {
          label: 'Orders',
          screen: 'otg-purchase-orders' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <FileText style={iconSx} strokeWidth={1.85} />,
        },
        {
          label: 'Pend. ASN',
          screen: 'otg-pending-asn' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <Upload style={iconSx} strokeWidth={1.85} />,
        },
        {
          label: 'Schedules',
          screen: 'otg-delivery-schedules' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <CalendarClock style={iconSx} strokeWidth={1.85} />,
        },
        {
          label: 'ASN',
          screen: 'otg-asn' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <Truck style={iconSx} strokeWidth={1.85} />,
        },
        ...(otgModuleFlags?.otgInspection !== 'N'
          ? [
              {
                label: 'Ext. QA',
                screen: 'otg-external-inspection' as MobileScreenId,
                module: 'otg' as PrimaryModule,
                icon: <ClipboardCheck style={iconSx} strokeWidth={1.85} />,
              },
              {
                label: 'Int. QA',
                screen: 'otg-pending-internal-inspection' as MobileScreenId,
                module: 'otg' as PrimaryModule,
                icon: <ClipboardCheck style={iconSx} strokeWidth={1.85} />,
              },
              {
                label: 'Joint QA',
                screen: 'otg-internal-joint-inspection' as MobileScreenId,
                module: 'otg' as PrimaryModule,
                icon: <ShieldCheck style={iconSx} strokeWidth={1.85} />,
              },
            ]
          : []),
        {
          label: 'Messages',
          screen: 'otg-messages' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <MessageSquare style={iconSx} strokeWidth={1.85} />,
        },
        {
          label: 'Upload',
          screen: 'otg-upload' as MobileScreenId,
          module: 'otg' as PrimaryModule,
          icon: <Upload style={iconSx} strokeWidth={1.85} />,
        },
        ...(permissions.eSourcing
          ? [
              {
                label: 'Register',
                screen: 'transaction-register' as MobileScreenId,
                module: 'esourcing' as PrimaryModule,
                icon: <FileSpreadsheet style={iconSx} strokeWidth={1.85} />,
              },
            ]
          : []),
        {
          label: 'Directory',
          screen: 'more-drawer' as MobileScreenId,
          module: activeModule,
          icon: <LayoutGrid style={iconSx} strokeWidth={1.85} />,
        },
      ];
    }

    return [
      ...(permissions.eSourcing
        ? [
            {
              label: 'Register',
              screen: 'transaction-register' as MobileScreenId,
              module: 'esourcing' as PrimaryModule,
              icon: <FileSpreadsheet style={iconSx} strokeWidth={1.85} />,
            },
          ]
        : []),
      ...(permissions.orderToGrn
        ? [
            {
              label: 'Order to GRN',
              screen: (experienceVersion === 'v5'
                ? 'v5-otg'
                : experienceVersion === 'v4'
                  ? 'v4-otg'
                  : 'otg-dashboard') as MobileScreenId,
              module: 'otg' as PrimaryModule,
              icon: <PackageCheck style={iconSx} strokeWidth={1.85} />,
            },
          ]
        : []),
      ...(permissions.auctions
        ? [
            {
              label: 'Auctions',
              screen: 'auction-list' as MobileScreenId,
              module: 'auction' as PrimaryModule,
              icon: <Gavel style={iconSx} strokeWidth={1.85} />,
            },
          ]
        : []),
      ...(permissions.notifications
        ? [
            {
              label: 'Alerts',
              screen: 'notifications' as MobileScreenId,
              module: activeModule,
              icon: <Bell style={iconSx} strokeWidth={1.85} />,
            },
          ]
        : []),
      {
        label: 'All Modules',
        screen: 'more-drawer' as MobileScreenId,
        module: activeModule,
        icon: <LayoutGrid style={iconSx} strokeWidth={1.85} />,
      },
      ...(permissions.orderToGrn
        ? [
            {
              label: 'Messages',
              screen: 'otg-messages' as MobileScreenId,
              module: 'otg' as PrimaryModule,
              icon: <MessageSquare style={iconSx} strokeWidth={1.85} />,
            },
            {
              label: 'Upload',
              screen: 'otg-upload' as MobileScreenId,
              module: 'otg' as PrimaryModule,
              icon: <Upload style={iconSx} strokeWidth={1.85} />,
            },
          ]
        : []),
      ...(!isModuleFirst
        ? [
            {
              label: 'Dashboard',
              screen: 'v2-account-dashboard' as MobileScreenId,
              module: 'home' as PrimaryModule,
              icon: <LayoutDashboard style={iconSx} strokeWidth={1.85} />,
            },
          ]
        : []),
      {
        label:
          experienceVersion === 'v5'
            ? 'Control Center'
            : experienceVersion === 'v4'
              ? 'My Work'
              : experienceVersion === 'v3'
                ? 'Global Home'
                : 'Workspaces',
        screen: (experienceVersion === 'v5'
          ? 'v5-home'
          : experienceVersion === 'v4'
            ? 'v4-home'
            : experienceVersion === 'v3'
              ? 'v3-home'
              : 'vendor-workspace') as MobileScreenId,
        module: (experienceVersion === 'v1' ? activeModule : 'home') as PrimaryModule,
        icon: <Building2 style={iconSx} strokeWidth={1.85} />,
      },
      {
        label: 'Account',
        screen: 'account-profile' as MobileScreenId,
        module: activeModule,
        icon: <User style={iconSx} strokeWidth={1.85} />,
      },
    ];
  }, [activeModule, activeScreen, experienceVersion, isModuleFirst, otgModuleFlags, permissions]);

  const drawerItems: Array<{
    section: string;
    label: string;
    screen: MobileScreenId;
    module: PrimaryModule;
    icon: React.ReactNode;
    meta?: string;
  }> = [
    ...(activeAccount && !isModuleFirst
      ? [
          {
            section: 'Workspaces & Accounts',
            label: 'Account Dashboard',
            screen: 'v2-account-dashboard' as MobileScreenId,
            module: 'home' as PrimaryModule,
            icon: <LayoutDashboard style={smallIconSx} />,
            meta: `${activeAccount.buyerOrgName} · ${activeAccount.accountId}`,
          },
        ]
      : []),
    {
      section: 'Workspaces & Accounts',
      label:
        experienceVersion === 'v7'
            ? 'Contextual Home'
            : experienceVersion === 'v5'
              ? 'Procurement Control Center'
              : experienceVersion === 'v4'
                ? 'My Work Smart Home'
                : experienceVersion === 'v3'
                  ? 'Global Overview Home'
                  : 'Your Workspaces (Switch Account)',
      screen: (experienceVersion === 'v7'
          ? 'v7-home'
          : experienceVersion === 'v5'
            ? 'v5-home'
            : experienceVersion === 'v4'
              ? 'v4-home'
              : experienceVersion === 'v3'
                ? 'v3-home'
                : 'vendor-workspace') as MobileScreenId,
      module: experienceVersion === 'v1' ? activeModule : 'home',
      icon: <Building2 style={smallIconSx} />,
      meta: `${accounts.length} linked vendor accounts`,
    },
    ...(permissions.notifications
      ? [
          {
            section: 'Workspaces & Accounts',
            label: 'Notifications',
            screen: 'notifications' as MobileScreenId,
            module: activeModule,
            icon: <Bell style={smallIconSx} />,
            meta:
              unreadNotifications > 0
                ? `${unreadNotifications} unread`
                : 'Alerts & inbox',
          },
        ]
      : []),
    ...(permissions.eSourcing
      ? [
          {
            section: 'E-Sourcing',
            label: 'Transaction Register',
            screen: (experienceVersion === 'v7'
                ? 'v7-register'
                : 'transaction-register') as MobileScreenId,
            module: 'esourcing' as PrimaryModule,
            icon: <FileSpreadsheet style={smallIconSx} />,
            meta: 'RFQs & Quotations',
          },
        ]
      : []),
    ...(permissions.auctions
      ? [
          {
            section: 'E-Sourcing',
            label: 'Auctions (Ongoing & Completed)',
            screen: (experienceVersion === 'v7'
                ? 'v7-auction'
                : 'auction-list') as MobileScreenId,
            module: 'auction' as PrimaryModule,
            icon: <Gavel style={smallIconSx} />,
            meta: `${activeAccount?.activity.activeAuctions ?? 0} active events`,
          },
        ]
      : []),
    ...(permissions.orderToGrn
      ? [
          {
            section: 'Order to GRN',
            label: 'OTG Dashboard',
            screen: (experienceVersion === 'v7'
                ? 'v7-otg'
                : experienceVersion === 'v5'
                  ? 'v5-otg'
                  : experienceVersion === 'v4'
                    ? 'v4-otg'
                    : 'otg-dashboard') as MobileScreenId,
            module: 'otg' as PrimaryModule,
            icon: <PackageCheck style={smallIconSx} />,
            meta: 'PO, DS, ASN KPIs',
          },
          {
            section: 'Order to GRN',
            label: 'Purchase Order',
            screen: (experienceVersion === 'v7'
                ? 'v7-otg'
                : 'otg-purchase-orders') as MobileScreenId,
            module: 'otg' as PrimaryModule,
            icon: <FileText style={smallIconSx} />,
            meta: `${otgMetrics.poStages.total} total · ${otgMetrics.poStages.pending} pending`,
          },
          {
            section: 'Order to GRN',
            label:
              otgModuleFlags?.invoiceRegister === 'Y'
                ? 'Pending ASN and Invoices'
                : 'Pending ASN',
            screen: 'otg-pending-asn' as MobileScreenId,
            module: 'otg' as PrimaryModule,
            icon: <Upload style={smallIconSx} />,
            meta: `${otgMetrics.pendingAsn} pending lines`,
          },
          {
            section: 'Order to GRN',
            label: 'Delivery Schedules',
            screen: 'otg-delivery-schedules' as MobileScreenId,
            module: 'otg' as PrimaryModule,
            icon: <CalendarClock style={smallIconSx} />,
            meta: `${otgMetrics.dsStages.overdue} overdue`,
          },
          ...(otgModuleFlags?.otgInspection !== 'N'
            ? [
                {
                  section: 'Order to GRN',
                  label: 'External Inspection Register',
                  screen: 'otg-external-inspection' as MobileScreenId,
                  module: 'otg' as PrimaryModule,
                  icon: <ClipboardCheck style={smallIconSx} />,
                  meta: `${otgMetrics.pendingExternal} pending`,
                },
              ]
            : []),
          {
            section: 'Order to GRN',
            label: 'ASN Management',
            screen: 'otg-asn' as MobileScreenId,
            module: 'otg' as PrimaryModule,
            icon: <Truck style={smallIconSx} />,
            meta: `${otgMetrics.asnStages.total} active · ${otgMetrics.pendingAsn} pending`,
          },
          ...(otgModuleFlags?.otgInspection !== 'N'
            ? [
                {
                  section: 'Order to GRN',
                  label: 'Pending Internal Inspection',
                  screen: 'otg-pending-internal-inspection' as MobileScreenId,
                  module: 'otg' as PrimaryModule,
                  icon: <ClipboardCheck style={smallIconSx} />,
                  meta: `${otgMetrics.pendingInternalInspection} pending`,
                },
                {
                  section: 'Order to GRN',
                  label: 'Internal & Joint Inspection',
                  screen: 'otg-internal-joint-inspection' as MobileScreenId,
                  module: 'otg' as PrimaryModule,
                  icon: <ShieldCheck style={smallIconSx} />,
                  meta: 'QA log',
                },
              ]
            : []),
          {
            section: 'Order to GRN',
            label: 'Messages',
            screen: 'otg-messages' as MobileScreenId,
            module: 'otg' as PrimaryModule,
            icon: <MessageSquare style={smallIconSx} />,
            meta: 'Buyer desk',
          },
          {
            section: 'Order to GRN',
            label: 'Upload',
            screen: 'otg-upload' as MobileScreenId,
            module: 'otg' as PrimaryModule,
            icon: <Upload style={smallIconSx} />,
            meta: 'Invoices & Docs',
          },
        ]
      : []),
  ];

  const filteredDrawer = drawerItems.filter(
    (item) =>
      item.label.toLowerCase().includes(drawerSearch.toLowerCase()) ||
      item.section.toLowerCase().includes(drawerSearch.toLowerCase())
  );

  const groupedSections = ['Workspaces & Accounts', 'E-Sourcing', 'Order to GRN'] as const;

  const handleSelectScreen = (screen: MobileScreenId, module?: PrimaryModule) => {
    setLauncherOpen(false);
    onNavigate(screen, module);
  };

  const moduleLabel =
    activeModule === 'home'
      ? experienceVersion === 'v5'
        ? 'Control Center'
        : experienceVersion === 'v4'
          ? 'Smart Workspace'
          : experienceVersion === 'v3'
            ? 'Global Overview'
            : experienceVersion === 'v1'
              ? 'Workspace Dashboard'
              : 'Unified Dashboard'
      : activeModule === 'esourcing'
        ? 'E-Sourcing'
        : activeModule === 'otg'
          ? 'Order to GRN'
          : 'Auction';

  const cardSx = {
    ...mobileCardSx,
    overflow: 'hidden',
  } as const;

  const scrollPaneSx = {
    ...mobileListScrollSx,
    pt: 2,
    gap: 2,
  } as const;

  const enabledPermissionNames = [
    permissions.eSourcing ? 'E-Sourcing' : null,
    permissions.orderToGrn ? 'Order to GRN' : null,
    permissions.auctions ? 'Auctions' : null,
    permissions.notifications ? 'Notifications' : null,
  ].filter(Boolean);

  const renderInnerView = () => {
    if (activeScreen === 'more-drawer') {
      return (
        <Box className="thin-scrollbar vendx-stagger" sx={scrollPaneSx}>
          <Box>
            <Typography variant="overline" color="text.secondary">
              Authorized Vend-X Modules
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.02em', mt: 0.25 }}>
              Module Directory
            </Typography>
          </Box>

          <TextField
            fullWidth
            value={drawerSearch}
            onChange={(e) => setDrawerSearch(e.target.value)}
            placeholder="Search module or workflow..."
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search style={{ width: 16, height: 16, opacity: 0.55 }} />
                  </InputAdornment>
                ),
                endAdornment: drawerSearch ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      aria-label="Clear module search"
                      onClick={() => setDrawerSearch('')}
                    >
                      <X style={smallIconSx} />
                    </IconButton>
                  </InputAdornment>
                ) : undefined,
                sx: { height: 44 },
              },
            }}
          />

          {groupedSections.map((sectionName) => {
            const sectionItems = filteredDrawer.filter((i) => i.section === sectionName);
            if (sectionItems.length === 0) return null;
            return (
              <Box key={sectionName} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontWeight: 600, px: 0.5 }}
                >
                  {sectionName}
                </Typography>
                <Paper sx={cardSx}>
                  <List disablePadding>
                    {sectionItems.map((item, idx) => (
                      <React.Fragment key={item.screen}>
                        {idx > 0 && <Divider />}
                        <ListItemButton
                          onClick={() => handleSelectScreen(item.screen, item.module)}
                          sx={{ minHeight: 54, px: 1.75, py: 1.25 }}
                        >
                          <ListItemIcon sx={{ minWidth: 48 }}>
                            <Box
                              sx={{
                                width: 36,
                                height: 36,
                                borderRadius: '10px',
                                bgcolor: (t) =>
                                  t.palette.mode === 'dark' ? 'grey.800' : 'grey.100',
                                color: 'primary.main',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              {item.icon}
                            </Box>
                          </ListItemIcon>
                          <ListItemText
                            primary={item.label}
                            secondary={item.meta}
                            slotProps={{
                              primary: {
                                variant: 'body2',
                                noWrap: true,
                                sx: { fontWeight: 500 },
                              },
                              secondary: {
                                variant: 'caption',
                                noWrap: true,
                              },
                            }}
                          />
                          <ChevronRight style={{ width: 16, height: 16, opacity: 0.45 }} />
                        </ListItemButton>
                      </React.Fragment>
                    ))}
                  </List>
                </Paper>
              </Box>
            );
          })}

          {activeAccount && !permissions.auctions && (
            <Paper sx={{ ...cardSx, p: 2, borderColor: 'warning.200' }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.primary' }}>
                Auctions Unavailable in This Workspace
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                {activeAccount.reasonsNoAccess?.auctions ??
                  'This vendor account does not have permission to view or bid in auctions.'}
              </Typography>
            </Paper>
          )}

          <Paper sx={{ ...cardSx, p: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">
                  {isModuleFirst ? 'Account Context' : 'Active Workspace'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.25 }} noWrap>
                  {isModuleFirst
                    ? `Module-first across ${accounts.length} accounts`
                    : activeAccount
                      ? `${activeAccount.buyerOrgName} · ${activeAccount.accountId}`
                      : 'No workspace selected'}
                </Typography>
              </Box>
              {!isModuleFirst && (
                <Button
                  size="small"
                  onClick={onOpenSwitcher}
                  sx={{ minHeight: 40, fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}
                >
                  Switch
                </Button>
              )}
            </Box>
            <Divider sx={{ my: 1.5 }} />
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Mail style={{ width: 14, height: 14 }} />
                <Typography variant="caption" color="text.secondary">
                  helpdesk@mavenvista.com
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Phone style={{ width: 14, height: 14 }} />
                <Typography variant="caption" color="text.secondary" className="tabular-nums">
                  91-9033034314
                </Typography>
              </Box>
              <Typography variant="caption" color="text.disabled" sx={{ pt: 0.5, fontSize: 11 }}>
                Copyright © 2000-2026 MavenVista Technologies Pvt. Ltd.
              </Typography>
            </Box>
          </Paper>
        </Box>
      );
    }

    if (activeScreen === 'notifications') {
      if (!activeAccount) {
        const accountsWithAlerts = accounts.filter(
          (a) => (a.unreadNotifications ?? 0) > 0 || a.activity.pendingActions > 0
        );
        return (
          <Box className="thin-scrollbar vendx-stagger" sx={scrollPaneSx}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.02em' }}>
                Account Alerts
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Select an account to open
              </Typography>
            </Box>
            <Paper sx={cardSx}>
              <List disablePadding>
                {accountsWithAlerts.length === 0 ? (
                  <Box sx={{ p: 3, textAlign: 'center' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      No pending alerts across accounts
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      Select any vendor account from Home to inspect its workspace.
                    </Typography>
                  </Box>
                ) : (
                  accountsWithAlerts.map((acc, idx) => (
                    <React.Fragment key={acc.id}>
                      {idx > 0 && <Divider />}
                      <ListItemButton
                        onClick={() => onSelectAccount(acc)}
                        sx={{ flexDirection: 'column', alignItems: 'stretch', p: 2, gap: 0.5 }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                          <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                            {acc.buyerOrgName} · {acc.accountId}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" className="tabular-nums">
                            {acc.unreadNotifications ?? 0} unread
                          </Typography>
                        </Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {acc.activity.pendingActions} pending actions in {acc.plantLocation}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Tap to open workspace and inspect notifications
                        </Typography>
                      </ListItemButton>
                    </React.Fragment>
                  ))
                )}
              </List>
            </Paper>
          </Box>
        );
      }

      return (
        <Box className="thin-scrollbar vendx-stagger" sx={scrollPaneSx}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.02em' }}>
              Notifications
            </Typography>
            <Typography variant="caption" color="text.secondary" className="tabular-nums">
              {unreadNotifications} unread
            </Typography>
          </Box>
          <Paper sx={cardSx}>
            <List disablePadding>
              {permissions.orderToGrn && (
                <>
                  <ListItemButton
                    onClick={() => handleSelectScreen('otg-delivery-schedules', 'otg')}
                    sx={{ flexDirection: 'column', alignItems: 'stretch', p: 2, gap: 0.5 }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                      <Typography variant="caption" color="error.main" sx={{ fontWeight: 600 }}>
                        Delivery Schedule Update
                      </Typography>
                      <Typography variant="caption" color="text.disabled" className="tabular-nums">
                        Today
                      </Typography>
                    </Box>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {otgMetrics.dsStages.overdue} Overdue · {otgMetrics.dsStages.today} Due Today
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {activeAccount?.buyerOrgName} · Tap to inspect schedule queue
                    </Typography>
                  </ListItemButton>
                  <Divider />
                  <ListItemButton
                    onClick={() => handleSelectScreen('otg-purchase-orders', 'otg')}
                    sx={{ flexDirection: 'column', alignItems: 'stretch', p: 2, gap: 0.5 }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                      <Typography variant="caption" color="warning.main" sx={{ fontWeight: 600 }}>
                        PO Action Required
                      </Typography>
                      <Typography variant="caption" color="text.disabled" className="tabular-nums">
                        Today
                      </Typography>
                    </Box>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {otgMetrics.poStages.pending} Purchase Orders pending acknowledgement
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {otgMetrics.pendingAsn} shipments pending ASN creation
                    </Typography>
                  </ListItemButton>
                </>
              )}
              {messages.map((msg, idx) => (
                <React.Fragment key={msg.id}>
                  {(permissions.orderToGrn || idx > 0) && <Divider />}
                  <ListItemButton
                    onClick={() =>
                      permissions.orderToGrn
                        ? handleSelectScreen('otg-messages', 'otg')
                        : undefined
                    }
                    sx={{ flexDirection: 'column', alignItems: 'stretch', p: 2, gap: 0.5 }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                      <Typography variant="caption" color="info.main" sx={{ fontWeight: 600 }}>
                        {msg.sender}
                      </Typography>
                      <Typography variant="caption" color="text.disabled" className="tabular-nums">
                        {msg.timestamp}
                      </Typography>
                    </Box>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {msg.subject}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {msg.preview}
                    </Typography>
                  </ListItemButton>
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </Box>
      );
    }

    if (activeScreen === 'account-profile') {
      return (
        <Box className="thin-scrollbar vendx-stagger" sx={scrollPaneSx}>
          <Paper sx={{ ...cardSx, p: 2, display: 'flex', alignItems: 'center', gap: 1.75 }}>
            <Avatar
              sx={{
                width: 48,
                height: 48,
                bgcolor: isUnifiedSurface ? 'primary.main' : '#1F3965',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '1rem',
                borderRadius: '10px',
              }}
            >
              {userProfile.initials}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap>
                {userProfile.fullName}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }} noWrap>
                {activeAccount
                  ? `${activeAccount.buyerOrgName} · ID ${activeAccount.accountId}`
                  : userProfile.email}
              </Typography>
            </Box>
          </Paper>

          <Paper sx={cardSx}>
            <List disablePadding>
              {!isModuleFirst && (
                <>
                  <ListItemButton onClick={onOpenSwitcher} sx={{ minHeight: 54, px: 2 }}>
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <ArrowRightLeft style={smallIconSx} />
                    </ListItemIcon>
                    <ListItemText
                      primary="Switch Active Workspace"
                      secondary={
                        activeAccount
                          ? `${activeAccount.buyerOrgName} · ${activeAccount.plantLocation}`
                          : 'Choose vendor workspace'
                      }
                      slotProps={{
                        primary: { variant: 'body2', sx: { fontWeight: 600 } },
                        secondary: { variant: 'caption' },
                      }}
                    />
                    <ChevronRight style={{ width: 16, height: 16, opacity: 0.5 }} />
                  </ListItemButton>
                  <Divider />
                </>
              )}
              <ListItemButton
                onClick={() =>
                  handleSelectScreen(
                    experienceVersion === 'v7'
                      ? 'v7-home'
                      : experienceVersion === 'v5'
                          ? 'v5-home'
                          : experienceVersion === 'v4'
                            ? 'v4-home'
                            : experienceVersion === 'v3'
                              ? 'v3-home'
                              : 'vendor-workspace',
                    experienceVersion === 'v1' ? activeModule : 'home'
                  )
                }
                sx={{ minHeight: 52, px: 2 }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>
                  <Building2 style={smallIconSx} />
                </ListItemIcon>
                <ListItemText
                  primary={
                    experienceVersion === 'v7'
                      ? 'Contextual Home'
                      : experienceVersion === 'v5'
                          ? 'Procurement Control Center'
                          : experienceVersion === 'v4'
                            ? 'My Work Smart Home'
                            : experienceVersion === 'v3'
                              ? 'Global Overview Home'
                              : 'Your Workspaces'
                  }
                  secondary={
                    experienceVersion === 'v7'
                      ? `${accounts.length} linked accounts · Contextual modules`
                      : experienceVersion === 'v5'
                          ? `${accounts.length} linked accounts · Stage & status flow`
                          : experienceVersion === 'v4'
                            ? `${accounts.length} linked accounts · Action-first`
                            : experienceVersion === 'v3'
                              ? `${accounts.length} linked accounts · Module-first`
                              : `Browse all ${accounts.length} linked accounts`
                  }
                  slotProps={{
                    primary: { variant: 'body2', sx: { fontWeight: 500 } },
                    secondary: { variant: 'caption' },
                  }}
                />
                <ChevronRight style={{ width: 16, height: 16, opacity: 0.5 }} />
              </ListItemButton>
              <Divider />
              <Box sx={{ px: 2, py: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    Experience Version
                  </Typography>
                  <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                    {experienceVersion.toUpperCase()}
                  </Typography>
                </Box>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 0.75 }}>
                  {(
                    [
                      { id: 'v1' as const, label: 'Version 1' },
                      { id: 'v3' as const, label: 'Version 3' },
                      { id: 'v4' as const, label: 'Version 4' },
                      { id: 'v5' as const, label: 'Version 5' },
                      { id: 'v7' as const, label: 'Version 7' },
                    ]
                  ).map((ver) => (
                    <Button
                      key={ver.id}
                      type="button"
                      size="small"
                      onClick={() => onToggleExperienceVersion(ver.id)}
                      sx={{
                        minHeight: 36,
                        borderRadius: '8px',
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'none',
                        border: '1px solid',
                        ...(experienceVersion === ver.id
                          ? {
                              bgcolor: isUnifiedSurface ? 'primary.main' : '#1F3965',
                              color: '#fff',
                              borderColor: isUnifiedSurface ? 'primary.main' : '#1F3965',
                              '&:hover': {
                                bgcolor: isUnifiedSurface ? 'primary.dark' : '#1F3965',
                              },
                            }
                          : {
                              bgcolor: 'background.paper',
                              color: 'text.secondary',
                              borderColor: MOBILE_BORDER,
                            }),
                      }}
                    >
                      {ver.label}
                    </Button>
                  ))}
                </Box>
              </Box>
              <Divider />
              <ListItemButton onClick={onToggleMobileDark} sx={{ minHeight: 52, px: 2 }}>
                <ListItemIcon sx={{ minWidth: 36 }}>
                  {mobileDark ? <Moon style={smallIconSx} /> : <Sun style={smallIconSx} />}
                </ListItemIcon>
                <ListItemText
                  primary="Mobile Theme"
                  slotProps={{ primary: { variant: 'body2', sx: { fontWeight: 500 } } }}
                />
                <Typography variant="caption" color="primary.main" sx={{ fontWeight: 600 }}>
                  {mobileDark ? 'Dark' : 'Light'}
                </Typography>
              </ListItemButton>
              <Divider />
              <Box sx={{ px: 2, py: 1.5 }}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.primary' }}>
                  Enabled Workspace Permissions
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                  {enabledPermissionNames.length > 0
                    ? enabledPermissionNames.join(' · ')
                    : 'No operational modules enabled'}
                </Typography>
              </Box>
              <Divider />
              <Box sx={{ px: 2, py: 1.5 }}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.primary' }}>
                  MavenVista Support Desk
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  helpdesk@mavenvista.com · 91-9033034314
                </Typography>
              </Box>
              {onLogoutOtg && permissions.orderToGrn && (
                <>
                  <Divider />
                  <ListItemButton onClick={onLogoutOtg} sx={{ minHeight: 50, px: 2 }}>
                    <ListItemIcon sx={{ minWidth: 32, color: 'error.main' }}>
                      <LogOut style={smallIconSx} />
                    </ListItemIcon>
                    <ListItemText
                      primary="Sign Out OTG Session"
                      slotProps={{
                        primary: {
                          variant: 'caption',
                          color: 'error.main',
                          sx: { fontWeight: 600 },
                        },
                      }}
                    />
                    <Typography variant="caption" color="error.main">
                      /otg/logout
                    </Typography>
                  </ListItemButton>
                </>
              )}
            </List>
          </Paper>
        </Box>
      );
    }

    return children;
  };

  const showOtgMenu =
    permissions.orderToGrn && (activeModule === 'otg' || activeScreen.startsWith('otg-'));

  return (
    <VendxMuiProvider
      darkMode={mobileDark}
      variant={isUnifiedSurface ? 'v4' : 'canonical'}
    >
      <MobileChromeProvider value={chromeApi}>
        <Box
          className={mobileDark ? 'dark' : undefined}
          sx={{
            position: 'relative',
            width: '100%',
            height: '100dvh',
            maxWidth: 430,
            mx: 'auto',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            bgcolor: 'background.default',
            color: 'text.primary',
            transition: 'background-color 0.2s ease, color 0.2s ease',
          }}
        >
          {!hideAppBar && (
            <AppBar
              position="static"
              sx={{
                flexShrink: 0,
                bgcolor: 'background.paper',
                color: 'text.primary',
                borderBottom: '1px solid',
                borderColor: 'grey.200',
                boxShadow: 'none',
                pt: 'env(safe-area-inset-top)',
              }}
            >
              <Toolbar
                disableGutters
                sx={{
                  minHeight: 56,
                  height: 56,
                  px: 1.25,
                  gap: 0.75,
                  justifyContent: 'space-between',
                }}
              >
                {/* Left: Back or Brand + Active Screen */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0, flex: 1 }}>
                  {canGoBack && onBack ? (
                    <IconButton
                      onClick={onBack}
                      aria-label="Go back"
                      sx={{ width: 40, height: 40, ml: -0.5, flexShrink: 0 }}
                    >
                      <ChevronLeft style={{ width: 20, height: 20 }} />
                    </IconButton>
                  ) : isUnifiedSurface ? (
                    <Button
                      type="button"
                      onClick={() => handleSelectScreen('more-drawer')}
                      aria-label="Open module directory"
                      className="vendx-press"
                      sx={{
                        minWidth: 0,
                        px: 1,
                        py: 0.5,
                        mr: 0.5,
                        borderRadius: '6px',
                        bgcolor: 'primary.main',
                        color: '#ffffff',
                        fontSize: 11,
                        fontWeight: 800,
                        letterSpacing: '-0.02em',
                        lineHeight: 1.2,
                        textTransform: 'none',
                        flexShrink: 0,
                        '&:hover': { bgcolor: 'primary.dark' },
                      }}
                    >
                      VENDX
                    </Button>
                  ) : (
                    <IconButton
                      onClick={() => handleSelectScreen('more-drawer')}
                      aria-label="Open module directory"
                      sx={{ width: 42, height: 42, ml: -0.25, borderRadius: '10px', flexShrink: 0 }}
                    >
                      <Typography
                        component="span"
                        sx={{
                          fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
                          fontWeight: 800,
                          fontSize: 13,
                          letterSpacing: '-0.02em',
                        }}
                      >
                        VEND
                        <Box component="span" sx={{ color: 'primary.main' }}>
                          X
                        </Box>
                      </Typography>
                    </IconButton>
                  )}
                  <Box key={screenTitle} className="animate-fade-in" sx={{ minWidth: 0 }}>
                    <Typography
                      variant="overline"
                      color="text.secondary"
                      sx={{ display: 'block', lineHeight: 1, fontSize: 9.5 }}
                      noWrap
                    >
                      {moduleLabel}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.2, mt: 0.25 }}
                      noWrap
                    >
                      {screenTitle}
                    </Typography>
                  </Box>
                </Box>

                {/* Right: Account Switcher Trigger (V1/V2 only) + User Avatar */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
                  {activeAccount && !isModuleFirst && (
                    <Button
                      type="button"
                      onClick={onOpenSwitcher}
                      className="vendx-press"
                      aria-label={`Switch account from ${activeAccount.buyerOrgName} (${activeAccount.accountId})`}
                      sx={{
                        minHeight: 38,
                        maxWidth: 162,
                        px: 1.1,
                        py: 0.4,
                        borderRadius: '8px',
                        border: '1px solid',
                        borderColor: MOBILE_BORDER,
                        bgcolor: (t) => (t.palette.mode === 'dark' ? 'grey.900' : 'grey.50'),
                        color: 'text.primary',
                        textTransform: 'none',
                        justifyContent: 'space-between',
                        gap: 0.75,
                        '&:hover': {
                          bgcolor: (t) => (t.palette.mode === 'dark' ? 'grey.800' : 'grey.100'),
                        },
                      }}
                    >
                      <Box sx={{ minWidth: 0, textAlign: 'left' }}>
                        <Typography
                          variant="caption"
                          noWrap
                          sx={{
                            display: 'block',
                            fontWeight: 700,
                            fontSize: 10.5,
                            lineHeight: 1.15,
                            color: 'text.primary',
                          }}
                        >
                          {activeAccount.buyerOrgName}
                        </Typography>
                        <Typography
                          variant="caption"
                          noWrap
                          className="font-mono"
                          sx={{
                            display: 'block',
                            fontSize: 9.5,
                            lineHeight: 1.15,
                            color: 'text.secondary',
                          }}
                        >
                          {activeAccount.accountId}
                        </Typography>
                      </Box>
                      <ChevronDown style={{ width: 14, height: 14, flexShrink: 0, opacity: 0.7 }} />
                    </Button>
                  )}

                  {isUnifiedSurface && (
                    <IconButton
                      onClick={onToggleMobileDark}
                      className="vendx-press"
                      aria-label={mobileDark ? 'Switch to light theme' : 'Switch to dark theme'}
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: '8px',
                        border: '1px solid',
                        borderColor: MOBILE_BORDER,
                        color: 'text.secondary',
                      }}
                    >
                      {mobileDark ? (
                        <Sun style={{ width: 16, height: 16 }} />
                      ) : (
                        <Moon style={{ width: 16, height: 16 }} />
                      )}
                    </IconButton>
                  )}

                  <IconButton
                    onClick={() => handleSelectScreen('account-profile')}
                    className="vendx-press"
                    aria-label="Vendor account profile"
                    sx={{ width: 40, height: 40 }}
                  >
                    <Avatar
                      sx={{
                        width: isUnifiedSurface ? 32 : 28,
                        height: isUnifiedSurface ? 32 : 28,
                        bgcolor: isUnifiedSurface ? 'primary.main' : '#1F3965',
                        color: '#ffffff',
                        fontSize: 11,
                        fontWeight: 700,
                        borderRadius: '8px',
                      }}
                    >
                      {userProfile.initials}
                    </Avatar>
                  </IconButton>
                </Box>
              </Toolbar>
            </AppBar>
          )}

          <Box
            component="main"
            sx={{
              position: 'relative',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              overflow: 'hidden',
              zIndex: hideBottomNavbar ? 40 : 0,
            }}
          >
            <Box
              key={`${activeAccount?.id ?? 'none'}-${activeScreen}`}
              className={screenTransitionClass}
              sx={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              {renderInnerView()}
            </Box>

            <Snackbar
              open={Boolean(toastMessage)}
              message={toastMessage ?? ''}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
              sx={{
                position: 'absolute',
                bottom: hideBottomNavbar ? 24 : 136,
                left: 12,
                right: 12,
                width: 'auto',
                '& .MuiSnackbarContent-root': {
                  justifyContent: 'center',
                  bgcolor: (t) => (t.palette.mode === 'dark' ? '#f1f5f9' : '#0f172a'),
                  color: (t) => (t.palette.mode === 'dark' ? '#0f172a' : '#ffffff'),
                  fontSize: 12,
                  fontWeight: 500,
                  boxShadow: 6,
                },
              }}
            />

            {!hideBottomNavbar && (
              <Backdrop
                open={launcherOpen}
                onClick={() => setLauncherOpen(false)}
                sx={{
                  position: 'absolute',
                  zIndex: 25,
                  bgcolor: (t) =>
                    t.palette.mode === 'dark' ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.15)',
                  backdropFilter: 'blur(2px)',
                }}
              />
            )}

            {!hideBottomNavbar && launcherOpen && (
              <Paper
                className="vendx-pop-in"
                sx={{
                  position: 'absolute',
                  bottom: 88,
                  left: 14,
                  right: 14,
                  zIndex: 30,
                  borderRadius: '20px',
                  bgcolor: (t) =>
                    t.palette.mode === 'dark' ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.96)',
                  backdropFilter: 'blur(24px)',
                  border: 1,
                  borderColor: MOBILE_BORDER,
                  boxShadow: 6,
                  p: 1.75,
                  transformOrigin: 'bottom right',
                }}
              >
                <Box
                  className="vendx-stagger"
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    columnGap: 1,
                    rowGap: 1.5,
                  }}
                >
                  {quickGridItems.map((item) => {
                    const active = activeScreen === item.screen;
                    return (
                      <Button
                        key={item.screen}
                        className="vendx-press"
                        onClick={() => handleSelectScreen(item.screen, item.module)}
                        sx={{
                          flexDirection: 'column',
                          minHeight: 70,
                          p: 0,
                          color: 'inherit',
                          '&:hover': { bgcolor: 'transparent' },
                        }}
                      >
                        <Box
                          sx={{
                            width: 52,
                            height: 52,
                            borderRadius: '14px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            bgcolor: active
                              ? (t) => (t.palette.mode === 'dark' ? 'grey.700' : 'grey.200')
                              : (t) =>
                                  t.palette.mode === 'dark'
                                    ? 'rgba(30,41,59,0.85)'
                                    : 'rgba(241,245,249,0.9)',
                            color: 'text.primary',
                            outline: active ? '1px solid' : 'none',
                            outlineColor: 'divider',
                          }}
                        >
                          {item.icon}
                        </Box>
                        <Typography
                          variant="caption"
                          sx={{
                            mt: 0.75,
                            fontSize: 11,
                            lineHeight: 1.2,
                            textAlign: 'center',
                            width: '100%',
                            px: 0.25,
                            fontWeight: active ? 600 : 500,
                            color: active ? 'text.primary' : 'text.secondary',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.label}
                        </Typography>
                      </Button>
                    );
                  })}
                </Box>
              </Paper>
            )}

            {experienceVersion === 'v1' && (
              <Box
                component="nav"
                aria-label="Primary mobile navigation"
                aria-hidden={hideBottomNavbar}
                className={hideBottomNavbar ? undefined : 'vendx-dock-in'}
                sx={{
                  position: 'absolute',
                  left: 14,
                  right: 14,
                  zIndex: 30,
                  bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
                  pointerEvents: 'none',
                  display: hideBottomNavbar ? 'none' : 'block',
                  visibility: hideBottomNavbar ? 'hidden' : 'visible',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.25 }}>
                  <Paper elevation={0} sx={mobileDockPillSx}>
                    <Box
                      sx={{
                        ...mobileDockThumbSx,
                        width: `calc((100% - 12px) / ${Math.max(1, dockTabs.length)})`,
                        transform: `translateX(${activeTabIndex * 100}%)`,
                        bgcolor: (t) =>
                          t.palette.mode === 'dark' ? 'rgba(9, 107, 239, 0.22)' : 'primary.50',
                      }}
                    />
                    <Box
                      sx={{
                        position: 'relative',
                        zIndex: 1,
                        display: 'grid',
                        gridTemplateColumns: `repeat(${Math.max(1, dockTabs.length)}, 1fr)`,
                        height: '100%',
                        alignItems: 'center',
                      }}
                    >
                      {dockTabs.map((item) => {
                        const Icon = item.icon;
                        const active = isDockTabActive(item.key);
                        return (
                          <IconButton
                            key={item.key}
                            title={item.label}
                            aria-label={item.label}
                            aria-current={active ? 'page' : undefined}
                            onClick={() => handleSelectScreen(item.target, item.module)}
                            sx={{
                              height: 46,
                              borderRadius: 999,
                              color: active ? 'primary.main' : 'text.secondary',
                              '&:hover': {
                                bgcolor: 'transparent',
                                color: active ? 'primary.main' : 'text.primary',
                              },
                            }}
                          >
                            <Box sx={{ position: 'relative', display: 'flex' }}>
                              <Icon
                                style={{
                                  width: 21,
                                  height: 21,
                                  transform: active ? 'scale(1.08)' : 'scale(1)',
                                  transition: 'transform 0.3s',
                                }}
                                strokeWidth={active ? 2.35 : 1.75}
                              />
                              {item.badge && (
                                <Box
                                  sx={{
                                    position: 'absolute',
                                    top: -2,
                                    right: -2,
                                    width: 8,
                                    height: 8,
                                    borderRadius: '50%',
                                    bgcolor: 'primary.main',
                                    outline: '2px solid',
                                    outlineColor: 'background.paper',
                                  }}
                                />
                              )}
                            </Box>
                          </IconButton>
                        );
                      })}
                    </Box>
                  </Paper>

                  <Box
                    sx={{
                      transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                      opacity: showOtgMenu ? 1 : 0,
                      transform: showOtgMenu ? 'scale(1)' : 'scale(0.75)',
                      width: showOtgMenu ? 58 : 0,
                      pointerEvents: showOtgMenu ? 'auto' : 'none',
                      mr: showOtgMenu ? 0 : -1.25,
                      overflow: 'hidden',
                    }}
                  >
                    <Fab
                      size="medium"
                      onClick={() => setLauncherOpen((open) => !open)}
                      aria-label={launcherOpen ? 'Close OTG menu' : 'Open OTG menu'}
                      aria-expanded={launcherOpen}
                      sx={{
                        width: 58,
                        height: 58,
                        bgcolor: (t) =>
                          t.palette.mode === 'dark'
                            ? 'rgba(15,23,42,0.92)'
                            : 'rgba(255,255,255,0.92)',
                        color: 'text.primary',
                        backdropFilter: 'blur(20px)',
                        border: 1,
                        borderColor: MOBILE_BORDER,
                        boxShadow: 'none',
                        '&:hover': {
                          bgcolor: (t) =>
                            t.palette.mode === 'dark'
                              ? 'rgba(15,23,42,0.98)'
                              : 'rgba(255,255,255,1)',
                          boxShadow: 'none',
                        },
                        '&:active': { boxShadow: 'none' },
                      }}
                    >
                      <Menu
                        style={{
                          width: 22,
                          height: 22,
                          transform: launcherOpen ? 'rotate(90deg)' : 'none',
                          transition: 'transform 0.3s',
                        }}
                        strokeWidth={2}
                        color={launcherOpen ? '#096bef' : 'currentColor'}
                      />
                    </Fab>
                  </Box>
                </Box>
              </Box>
            )}
          </Box>

          {/* Version 3, Version 4 & Version 5 Permission-Aware Fixed Bottom Navigation */}
          {isModuleFirst && (
            <PermissionAwareNavigation
              experienceVersion={experienceVersion}
              v3ModuleAccess={v3ModuleAccess}
              activeAccount={activeAccount}
              activeScreen={activeScreen}
              activeModule={activeModule}
              unreadNotifications={unreadNotifications}
              hidden={hideBottomNavbar}
              onNavigate={onNavigate}
            />
          )}

          {/* Account Switcher Bottom Sheet confined cleanly within the 430px phone container */}
          {accountSwitcherOpen && activeAccount && (
            <AccountSwitcherSheet
              platform="ios"
              accounts={accounts}
              activeAccountId={activeAccount.id}
              switchingAccountId={switchingAccountId}
              onSelectAccount={onSelectAccount}
              onOpenAllWorkspaces={() => handleSelectScreen('vendor-workspace')}
              onClose={onCloseSwitcher}
            />
          )}

          {/* Account Switching Feedback Overlay */}
          {switchingAccountId && !accountSwitcherOpen && (
            <Backdrop
              open
              className="vendx-backdrop-in"
              sx={{
                position: 'absolute',
                zIndex: 60,
                bgcolor: 'rgba(15, 23, 42, 0.45)',
                backdropFilter: 'blur(2px)',
                display: 'flex',
                flexDirection: 'column',
                gap: 1.5,
                color: '#fff',
              }}
            >
              <Box
                className="vendx-dialog-pop"
                sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}
              >
                <CircularProgress size={28} color="inherit" />
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  Switching workspace & loading permissions...
                </Typography>
              </Box>
            </Backdrop>
          )}
        </Box>
      </MobileChromeProvider>
    </VendxMuiProvider>
  );
};
