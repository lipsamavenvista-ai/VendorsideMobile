import React from 'react';
import {
  Bell,
  FileSpreadsheet,
  Gavel,
  Home,
  MoreHorizontal,
  PackageCheck,
} from 'lucide-react';
import {
  AppExperienceVersion,
  MobileScreenId,
  PrimaryModule,
  VendorAccount,
} from '../../types/vendx';

interface PermissionAwareNavigationProps {
  experienceVersion?: AppExperienceVersion;
  v3ModuleAccess?: {
    register: boolean;
    otg: boolean;
    auctions: boolean;
    notifications: boolean;
  };
  activeAccount: VendorAccount | null;
  activeScreen: MobileScreenId;
  activeModule: PrimaryModule;
  unreadNotifications: number;
  hidden?: boolean;
  onNavigate: (screen: MobileScreenId, module?: PrimaryModule) => void;
}

export const PermissionAwareNavigation: React.FC<PermissionAwareNavigationProps> = ({
  experienceVersion = 'v3',
  v3ModuleAccess,
  activeAccount,
  activeScreen,
  activeModule,
  unreadNotifications,
  hidden = false,
  onNavigate,
}) => {
  if (hidden) {
    return null;
  }

  const isV3 = experienceVersion === 'v3';
  const isV4 = experienceVersion === 'v4';
  const isV5 = experienceVersion === 'v5';
  const isV7 = experienceVersion === 'v7';
  const isModuleFirst = isV3 || isV4 || isV5 || isV7;
  const perms = isModuleFirst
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

  const homeTarget: MobileScreenId = isV7
    ? 'v7-home'
    : isV5
    ? 'v5-home'
    : isV4
    ? 'v4-home'
    : 'v3-home';
  const isHomeActive = isV7
    ? activeScreen === 'v7-home'
    : isV5
    ? activeScreen === 'v5-home'
    : isV4
    ? activeScreen === 'v4-home'
    : activeScreen === 'v3-home';

  const registerItem = perms.eSourcing
    ? [
        {
          key: 'register',
          label: 'Register',
          screen: (isV7 ? 'v7-register' : 'transaction-register') as MobileScreenId,
          module: 'esourcing' as PrimaryModule,
          Icon: FileSpreadsheet,
          isActive:
            (activeModule === 'esourcing' || activeScreen === 'v7-register') &&
            !isHomeActive &&
            activeScreen !== 'notifications' &&
            activeScreen !== 'more-drawer',
        },
      ]
    : [];

  const otgItem = perms.orderToGrn
    ? [
        {
          key: 'otg',
          label: 'OTG',
          screen: (isV7
            ? 'v7-otg'
            : isV5
            ? 'v5-otg'
            : isV4
            ? 'v4-otg'
            : 'otg-dashboard') as MobileScreenId,
          module: 'otg' as PrimaryModule,
          Icon: PackageCheck,
          isActive:
            (activeModule === 'otg' ||
              activeScreen === 'v4-otg' ||
              activeScreen === 'v5-otg' ||
              activeScreen === 'v7-otg') &&
            activeScreen !== 'notifications' &&
            activeScreen !== 'more-drawer',
        },
      ]
    : [];

  const auctionsItem = perms.auctions
    ? [
        {
          key: 'auctions',
          label: 'Auctions',
          screen: (isV7 ? 'v7-auction' : 'auction-list') as MobileScreenId,
          module: 'auction' as PrimaryModule,
          Icon: Gavel,
          isActive:
            (activeModule === 'auction' || activeScreen === 'v7-auction') &&
            activeScreen !== 'notifications' &&
            activeScreen !== 'more-drawer',
        },
      ]
    : [];

  const alertsItem = perms.notifications
    ? [
        {
          key: 'notifications',
          label: isV5 ? 'Inbox' : 'Alerts',
          screen: 'notifications' as MobileScreenId,
          module: activeModule,
          Icon: Bell,
          isActive: activeScreen === 'notifications',
          badgeCount: unreadNotifications,
        },
      ]
    : [];

  /** V7: Notifications live under More; badge surfaces unread count on More */
  const moreItem = [
    {
      key: 'more',
      label: 'More',
      screen: 'more-drawer' as MobileScreenId,
      module: activeModule,
      Icon: MoreHorizontal,
      isActive: activeScreen === 'more-drawer' || activeScreen === 'notifications' || activeScreen === 'account-profile',
      badgeCount: perms.notifications ? unreadNotifications : undefined,
    },
  ];

  const navItems: Array<{
    key: string;
    label: string;
    screen: MobileScreenId;
    module: PrimaryModule;
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    isActive: boolean;
    badgeCount?: number;
  }> = [
    {
      key: 'home',
      label: 'Home',
      screen: homeTarget,
      module: 'home',
      Icon: Home,
      isActive: isHomeActive,
    },
    ...registerItem,
    ...otgItem,
    ...auctionsItem,
    ...(isV7
      ? moreItem
      : isModuleFirst
        ? alertsItem
        : [...alertsItem]),
  ];

  return (
    <nav
      aria-label={
        isV7
          ? 'Version 7 contextual workspace navigation'
          : isV5
          ? 'Version 5 control center navigation'
          : isV4
          ? 'Version 4 smart workspace navigation'
          : 'Version 3 module-first navigation'
      }
      className="shrink-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] z-30 vendx-dock-in"
    >
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
      >
        {navItems.map(({ key, label, screen, module, Icon, isActive, badgeCount }) => (
          <button
            key={key}
            type="button"
            onClick={() => onNavigate(screen, module)}
            aria-current={isActive ? 'page' : undefined}
            className={`min-h-[48px] px-1 py-1 rounded-lg flex flex-col items-center justify-center gap-0.5 vendx-press ${
              isActive
                ? 'bg-[#1F3965]/8 dark:bg-blue-950/60 text-[#1F3965] dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
            }`}
          >
            <span className="relative flex items-center justify-center">
              <Icon
                className={`w-[19px] h-[19px] transition-transform duration-200 ${
                  isActive ? 'scale-110' : 'scale-100'
                }`}
                strokeWidth={isActive ? 2.3 : 1.75}
              />
              {badgeCount !== undefined && badgeCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#1F3965] dark:bg-blue-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums vendx-pop-in">
                  {badgeCount > 99 ? '99+' : badgeCount}
                </span>
              )}
            </span>
            <span className="text-[10px] font-semibold leading-tight truncate max-w-full transition-colors duration-200">
              {label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
};
