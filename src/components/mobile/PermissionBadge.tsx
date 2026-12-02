import React from 'react';
import {
  Bell,
  Check,
  FileSpreadsheet,
  Gavel,
  Lock,
  MinusCircle,
  PackageCheck,
} from 'lucide-react';
import { ModuleAccessStatus, WorkspaceModuleKey } from '../../types/vendx';

interface PermissionBadgeProps {
  moduleKey: WorkspaceModuleKey;
  enabled: boolean;
  /**
   * Backend-provided explicit status. When omitted for a disabled module,
   * the card omits unavailable badges unless backend explicitly marks access state.
   */
  accessStatus?: ModuleAccessStatus;
}

const MODULE_META: Record<
  WorkspaceModuleKey,
  {
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  eSourcing: { label: 'E-Sourcing', Icon: FileSpreadsheet },
  orderToGrn: { label: 'Order to GRN', Icon: PackageCheck },
  auctions: { label: 'Auctions', Icon: Gavel },
  notifications: { label: 'Notifications', Icon: Bell },
};

export const PermissionBadge: React.FC<PermissionBadgeProps> = ({
  moduleKey,
  enabled,
  accessStatus,
}) => {
  const { label, Icon } = MODULE_META[moduleKey];

  const statusLabel = enabled
    ? 'Enabled'
    : accessStatus === 'no_access'
      ? 'No access'
      : accessStatus === 'not_enabled'
        ? 'Not enabled'
        : null;

  if (!enabled && !statusLabel) {
    return null;
  }

  return (
    <div
      className={`flex flex-col justify-center gap-1 px-2.5 py-2 rounded-[10px] border transition-colors ${
        enabled
          ? 'bg-[#F6F8FB] dark:bg-slate-800/70 border-[#e5e9f2] dark:border-slate-700'
          : 'bg-[#F6F8FB]/60 dark:bg-slate-900/40 border-dashed border-[#e5e9f2] dark:border-slate-800'
      }`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <Icon
          className={`w-3.5 h-3.5 shrink-0 ${
            enabled
              ? 'text-[#096bef] dark:text-blue-400'
              : 'text-[#8091a7] dark:text-slate-500'
          }`}
        />
        <span
          className={`text-[12px] font-semibold leading-tight ${
            enabled
              ? 'text-[#1f2b3a] dark:text-slate-100'
              : 'text-[#405267] dark:text-slate-400'
          }`}
        >
          {label}
        </span>
      </div>

      <div className="pl-5 flex items-center">
        {enabled ? (
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold leading-none text-[#14B042] dark:text-emerald-400">
            <Check className="w-3 h-3 shrink-0" strokeWidth={2.5} />
            <span>Enabled</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[10.5px] font-medium leading-none text-[#8091a7] dark:text-slate-400">
            {accessStatus === 'no_access' ? (
              <Lock className="w-2.5 h-2.5 shrink-0" />
            ) : (
              <MinusCircle className="w-2.5 h-2.5 shrink-0" />
            )}
            <span>{statusLabel}</span>
          </span>
        )}
      </div>
    </div>
  );
};
