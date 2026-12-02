import React from 'react';
import { Ban, FolderOpen, Lock, ShieldAlert } from 'lucide-react';
import { ModuleAvailabilityResult } from '../../../types/vendx';

interface PermissionAwareModuleProps {
  availability: ModuleAvailabilityResult;
  onResetFilter?: () => void;
  showResetToAll?: boolean;
  children: React.ReactNode;
}

export const PermissionAwareModule: React.FC<PermissionAwareModuleProps> = ({
  availability,
  onResetFilter,
  showResetToAll = false,
  children,
}) => {
  if (availability.state === 'available') {
    return <>{children}</>;
  }

  const getIcon = () => {
    switch (availability.state) {
      case 'account_inactive':
        return <Ban className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
      case 'not_enabled':
        return <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
      case 'no_permission':
        return <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
      case 'no_records':
      default:
        return <FolderOpen className="w-5 h-5 text-slate-400" />;
    }
  };

  const stateTag =
    availability.state === 'account_inactive'
      ? 'Account Inactive / Suspended'
      : availability.state === 'not_enabled'
        ? 'Workflow Not Enabled'
        : availability.state === 'no_permission'
          ? 'No Module Access'
          : 'No Matching Records';

  return (
    <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-5 text-center space-y-2.5">
      <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto">
        {getIcon()}
      </div>
      <div className="space-y-1">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {stateTag}
        </div>
        <h3 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
          {availability.title}
        </h3>
        <p className="text-[12px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-[300px] mx-auto">
          {availability.message}
        </p>
      </div>
      {showResetToAll && onResetFilter && (
        <div className="pt-1">
          <button
            type="button"
            onClick={onResetFilter}
            className="min-h-[40px] px-4 rounded-xl bg-[#1F3965] hover:bg-[#162a4c] dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-[12px] font-semibold transition-colors vendx-press"
          >
            View All Authorized Accounts
          </button>
        </div>
      )}
    </div>
  );
};
