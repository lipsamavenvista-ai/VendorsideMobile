import React from 'react';
import {
  Bell,
  FileSpreadsheet,
  Gavel,
  Home,
  PackageCheck,
} from 'lucide-react';
import {
  MobileScreenId,
  PrimaryModule,
  VendorAccount,
} from '../../types/vendx';

interface PermissionAwareNavigationProps {
  activeAccount: VendorAccount | null;
  activeScreen: MobileScreenId;
  activeModule: PrimaryModule;
  unreadNotifications: number;
  hidden?: boolean;
  onNavigate: (screen: MobileScreenId, module?: PrimaryModule) => void;
}

export const PermissionAwareNavigation: React.FC<PermissionAwareNavigationProps> = ({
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

  const perms = activeAccount?.permissions ?? {
    eSourcing: true,
    orderToGrn: true,
    auctions: true,
    notifications: true,
  };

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
      screen: 'v2-home',
      module: 'home',
      Icon: Home,
      isActive: activeScreen === 'v2-home' || activeScreen === 'v2-account-dashboard',
    },
    ...(perms.eSourcing
      ? [
          {
            key: 'register',
            label: 'Register',
            screen: 'transaction-register' as MobileScreenId,
            module: 'esourcing' as PrimaryModule,
            Icon: FileSpreadsheet,
            isActive:
              activeModule === 'esourcing' &&
              activeScreen !== 'v2-home' &&
              activeScreen !== 'v2-account-dashboard' &&
              activeScreen !== 'notifications',
          },
        ]
      : []),
    ...(perms.orderToGrn
      ? [
          {
            key: 'otg',
            label: 'OTG',
            screen: 'otg-dashboard' as MobileScreenId,
            module: 'otg' as PrimaryModule,
            Icon: PackageCheck,
            isActive: activeModule === 'otg' && activeScreen !== 'notifications',
          },
        ]
      : []),
    ...(perms.notifications
      ? [
          {
            key: 'notifications',
            label: 'Alerts',
            screen: 'notifications' as MobileScreenId,
            module: activeModule,
            Icon: Bell,
            isActive: activeScreen === 'notifications',
            badgeCount: unreadNotifications,
          },
        ]
      : []),
    ...(perms.auctions
      ? [
          {
            key: 'auctions',
            label: 'Auctions',
            screen: 'auction-list' as MobileScreenId,
            module: 'auction' as PrimaryModule,
            Icon: Gavel,
            isActive: activeModule === 'auction' && activeScreen !== 'notifications',
          },
        ]
      : []),
  ];

  return (
    <nav
      aria-label="Version 2 permission-aware navigation"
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
