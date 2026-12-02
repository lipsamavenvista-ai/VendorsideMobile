import React from 'react';
import {
  AppBar,
  Avatar,
  Backdrop,
  Box,
  Button,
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
} from 'lucide-react';
import {
  MobileScreenId,
  OtgModuleFlags,
  PrimaryModule,
  VendorMessage,
} from '../../types/vendx';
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

const iconSx = { width: 21, height: 21 } as const;
const smallIconSx = { width: 16, height: 16 } as const;

export const MobileShell: React.FC<MobileShellProps> = ({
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
  const [overlayOpen, setOverlayOpen] = React.useState(false);

  const { reportOverlay, resetOverlays } = useOverlayChromeController(setOverlayOpen);
  const chromeApi = React.useMemo(() => ({ reportOverlay }), [reportOverlay]);

  React.useEffect(() => {
    setLauncherOpen(false);
    resetOverlays();
  }, [activeScreen, resetOverlays]);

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
    overlayOpen ||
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
        {
          label: 'Register',
          screen: 'transaction-register' as MobileScreenId,
          module: 'esourcing' as PrimaryModule,
          icon: <FileSpreadsheet style={iconSx} strokeWidth={1.85} />,
        },
        {
          label: 'Directory',
          screen: 'more-drawer' as MobileScreenId,
          module: activeModule,
          icon: <LayoutGrid style={iconSx} strokeWidth={1.85} />,
        },
      ];
    }

    return [
      {
        label: 'Register',
        screen: 'transaction-register' as MobileScreenId,
        module: 'esourcing' as PrimaryModule,
        icon: <FileSpreadsheet style={iconSx} strokeWidth={1.85} />,
      },
      {
        label: 'Order to GRN',
        screen: 'otg-dashboard' as MobileScreenId,
        module: 'otg' as PrimaryModule,
        icon: <PackageCheck style={iconSx} strokeWidth={1.85} />,
      },
      {
        label: 'Auctions',
        screen: 'auction-list' as MobileScreenId,
        module: 'auction' as PrimaryModule,
        icon: <Gavel style={iconSx} strokeWidth={1.85} />,
      },
      {
        label: 'Alerts',
        screen: 'notifications' as MobileScreenId,
        module: activeModule,
        icon: <Bell style={iconSx} strokeWidth={1.85} />,
      },
      {
        label: 'All Modules',
        screen: 'more-drawer' as MobileScreenId,
        module: activeModule,
        icon: <LayoutGrid style={iconSx} strokeWidth={1.85} />,
      },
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
      {
        label: 'Account',
        screen: 'account-profile' as MobileScreenId,
        module: activeModule,
        icon: <User style={iconSx} strokeWidth={1.85} />,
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
      icon: <FileSpreadsheet style={smallIconSx} />,
      meta: 'RFQs & Quotations',
    },
    {
      section: 'E-Sourcing',
      label: 'Auctions (Ongoing & Completed)',
      screen: 'auction-list',
      module: 'auction',
      icon: <Gavel style={smallIconSx} />,
      meta: 'Reverse & R2A',
    },
    {
      section: 'Order to GRN',
      label: 'OTG Dashboard',
      screen: 'otg-dashboard',
      module: 'otg',
      icon: <PackageCheck style={smallIconSx} />,
      meta: 'PO, DS, ASN KPIs',
    },
    {
      section: 'Order to GRN',
      label: 'Purchase Order',
      screen: 'otg-purchase-orders',
      module: 'otg',
      icon: <FileText style={smallIconSx} />,
      meta: '79 total · 65 pending',
    },
    {
      section: 'Order to GRN',
      label: otgModuleFlags?.invoiceRegister === 'Y' ? 'Pending ASN and Invoices' : 'Pending ASN',
      screen: 'otg-pending-asn',
      module: 'otg',
      icon: <Upload style={smallIconSx} />,
      meta: '73 pending lines',
    },
    {
      section: 'Order to GRN',
      label: 'Delivery Schedules',
      screen: 'otg-delivery-schedules',
      module: 'otg',
      icon: <CalendarClock style={smallIconSx} />,
      meta: '25 overdue',
    },
    ...(otgModuleFlags?.otgInspection !== 'N'
      ? [
          {
            section: 'Order to GRN',
            label: 'External Inspection Register',
            screen: 'otg-external-inspection' as MobileScreenId,
            module: 'otg' as PrimaryModule,
            icon: <ClipboardCheck style={smallIconSx} />,
            meta: '0 pending',
          },
        ]
      : []),
    {
      section: 'Order to GRN',
      label: 'ASN Management',
      screen: 'otg-asn',
      module: 'otg',
      icon: <Truck style={smallIconSx} />,
      meta: '33 active · 73 pending',
    },
    ...(otgModuleFlags?.otgInspection !== 'N'
      ? [
          {
            section: 'Order to GRN',
            label: 'Pending Internal Inspection',
            screen: 'otg-pending-internal-inspection' as MobileScreenId,
            module: 'otg' as PrimaryModule,
            icon: <ClipboardCheck style={smallIconSx} />,
            meta: '0 pending',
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
      screen: 'otg-messages',
      module: 'otg',
      icon: <MessageSquare style={smallIconSx} />,
      meta: 'Buyer desk',
    },
    {
      section: 'Order to GRN',
      label: 'Upload',
      screen: 'otg-upload',
      module: 'otg',
      icon: <Upload style={smallIconSx} />,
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

  const moduleLabel =
    activeModule === 'esourcing'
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

  const renderInnerView = () => {
    if (activeScreen === 'more-drawer') {
      return (
        <Box className="thin-scrollbar" sx={scrollPaneSx}>
          <Box>
            <Typography variant="overline" color="text.secondary">
              All Vend-X Modules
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
                                borderRadius: '12px',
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

          <Paper sx={{ ...cardSx, p: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Tenant & Session
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.25 }}>
                  Godrej · Vendor Account (R)
                </Typography>
              </Box>
              <Button
                size="small"
                onClick={() => handleSelectScreen('account-profile')}
                sx={{ minHeight: 44, fontWeight: 600 }}
              >
                Account
              </Button>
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
      return (
        <Box className="thin-scrollbar" sx={scrollPaneSx}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.02em' }}>
              Notifications
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {unreadNotifications} unread
            </Typography>
          </Box>
          <Paper sx={cardSx}>
            <List disablePadding>
              <ListItemButton
                onClick={() => handleSelectScreen('otg-delivery-schedules', 'otg')}
                sx={{ flexDirection: 'column', alignItems: 'stretch', p: 2, gap: 0.5 }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                  <Typography variant="caption" color="error.main" sx={{ fontWeight: 600 }}>
                    Overdue Schedule Alert
                  </Typography>
                  <Typography variant="caption" color="text.disabled" className="tabular-nums">
                    Just now
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  25 Delivery Schedules are overdue
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Order to GRN · Tap to inspect overdue schedule queue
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
                  65 Purchase Orders pending acceptance
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  73 shipments pending ASN creation
                </Typography>
              </ListItemButton>
              <Divider />
              <ListItemButton
                onClick={() => handleSelectScreen('otg-asn', 'otg')}
                sx={{ flexDirection: 'column', alignItems: 'stretch', p: 2, gap: 0.5 }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                  <Typography variant="caption" color="info.main" sx={{ fontWeight: 600 }}>
                    ASN Lifecycle Update
                  </Typography>
                  <Typography variant="caption" color="text.disabled" className="tabular-nums">
                    Yesterday
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  22 ASNs Pending for RR · 9 In transit
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  2 GRNs created successfully
                </Typography>
              </ListItemButton>
            </List>
          </Paper>
        </Box>
      );
    }

    if (activeScreen === 'account-profile') {
      return (
        <Box className="thin-scrollbar" sx={scrollPaneSx}>
          <Paper sx={{ ...cardSx, p: 2, display: 'flex', alignItems: 'center', gap: 1.75 }}>
            <Avatar
              sx={{
                width: 48,
                height: 48,
                bgcolor: 'primary.dark',
                fontWeight: 700,
                fontSize: '1.125rem',
              }}
            >
              R
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap>
                Vendor Representative (R)
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Buyer Organization: Godrej · Session Active
              </Typography>
            </Box>
          </Paper>

          <Paper sx={cardSx}>
            <List disablePadding>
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
                  Role & Module Permissions
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  E-Sourcing · Order to GRN · Reverse & R2A Auctions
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
              {onLogoutOtg && (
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

  const showOtgMenu = activeModule === 'otg' || activeScreen.startsWith('otg-');

  return (
    <VendxMuiProvider darkMode={mobileDark}>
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
              minHeight: 52,
              height: 52,
              px: 1.5,
              gap: 1,
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
              {canGoBack && onBack ? (
                <IconButton
                  onClick={onBack}
                  aria-label="Go back"
                  sx={{ width: 44, height: 44, ml: -0.75 }}
                >
                  <ChevronLeft style={{ width: 20, height: 20 }} />
                </IconButton>
              ) : (
                <IconButton
                  onClick={() => handleSelectScreen('more-drawer')}
                  aria-label="Open module directory"
                  sx={{ width: 44, height: 44, ml: -0.5, borderRadius: '12px' }}
                >
                  <Typography
                    component="span"
                    sx={{
                      fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
                      fontWeight: 800,
                      fontSize: 14,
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
                  sx={{ display: 'block', lineHeight: 1, fontSize: 10 }}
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

            <IconButton
              onClick={() => handleSelectScreen('account-profile')}
              aria-label="Godrej vendor profile"
              sx={{ width: 44, height: 44 }}
            >
              <Avatar
                sx={{
                  width: 28,
                  height: 28,
                  bgcolor: 'text.primary',
                  color: 'background.paper',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                R
              </Avatar>
            </IconButton>
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{
            position: 'relative',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            overflow: 'hidden',
            // Keep screen overlays above the floating dock while a sheet is open.
            zIndex: hideBottomNavbar ? 40 : 0,
          }}
        >
          <Box
            key={activeScreen}
            className="animate-fade-in"
            sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}
          >
            {renderInnerView()}
          </Box>

          <Snackbar
            open={Boolean(toastMessage)}
            message={toastMessage ?? ''}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            sx={{
              position: 'absolute',
              bottom: hideBottomNavbar ? 96 : 136,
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
              sx={{
                position: 'absolute',
                bottom: 88,
                left: 14,
                right: 14,
                zIndex: 30,
                borderRadius: '28px',
                bgcolor: (t) =>
                  t.palette.mode === 'dark' ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.95)',
                backdropFilter: 'blur(24px)',
                border: 1,
                borderColor: MOBILE_BORDER,
                boxShadow: 6,
                p: 1.75,
              }}
            >
              <Box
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
                          width: 54,
                          height: 54,
                          borderRadius: '16px',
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
                          ring: active ? 1 : 0,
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

          <Box
              component="nav"
              aria-label="Primary mobile navigation"
              aria-hidden={hideBottomNavbar}
              sx={{
                position: 'absolute',
                left: 14,
                right: 14,
                zIndex: 30,
                bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
                pointerEvents: hideBottomNavbar ? 'none' : 'none',
                display: hideBottomNavbar ? 'none' : 'block',
                visibility: hideBottomNavbar ? 'hidden' : 'visible',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.25 }}>
                <Paper elevation={0} sx={mobileDockPillSx}>
                  <Box
                    sx={{
                      ...mobileDockThumbSx,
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
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      height: '100%',
                      alignItems: 'center',
                    }}
                  >
                    {(
                      [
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
                      ]
                    ).map((item) => {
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
                        color: launcherOpen ? undefined : undefined,
                      }}
                      strokeWidth={2}
                      color={launcherOpen ? '#096bef' : 'currentColor'}
                    />
                  </Fab>
                </Box>
              </Box>
          </Box>
        </Box>
      </Box>
      </MobileChromeProvider>
    </VendxMuiProvider>
  );
};
