import { useCallback } from 'react';
import { useAccountContext } from '../../../context/AccountContext';
import {
  AccountPermission,
  OtgSubPermissionKey,
  VendorAccount,
  WorkspaceModuleKey,
} from '../../../types/vendx';

export interface ResolvedAccountContext {
  accountId: string;
  accountCode: string;
  vendorName: string;
  buyerName: string;
  plantLocation: string;
  accountStatus: VendorAccount['status'] | 'Unknown';
  authorized: boolean;
  reason?: string;
}

export function resolveAccountContextRecord(
  accountId: string | undefined,
  accounts: VendorAccount[],
  permissionsByAccountId: Record<string, AccountPermission>,
  requiredModule?: WorkspaceModuleKey,
  requiredOtgSub?: OtgSubPermissionKey
): ResolvedAccountContext {
  const account = accounts.find((a) => a.id === accountId);
  if (!account) {
    return {
      accountId: accountId ?? '',
      accountCode: accountId ?? '',
      vendorName: 'Authorized Account',
      buyerName: 'Buyer Organization',
      plantLocation: '',
      accountStatus: 'Unknown',
      authorized: false,
      reason: 'Originating vendor account context could not be matched.',
    };
  }

  const perm = permissionsByAccountId[account.id];
  if (account.status !== 'Active') {
    return {
      accountId: account.id,
      accountCode: account.accountId,
      vendorName: account.vendorCompanyName,
      buyerName: account.buyerOrgName,
      plantLocation: account.plantLocation,
      accountStatus: account.status,
      authorized: false,
      reason: `${account.buyerOrgName} (${account.accountId}) is ${account.status.toLowerCase()}.`,
    };
  }

  if (requiredModule) {
    const hasMain =
      requiredModule === 'eSourcing'
        ? perm?.esourcing ?? account.permissions.eSourcing
        : requiredModule === 'orderToGrn'
          ? perm?.otg ?? account.permissions.orderToGrn
          : requiredModule === 'auctions'
            ? perm?.auctions ?? account.permissions.auctions
            : perm?.notifications ?? account.permissions.notifications;

    if (!hasMain) {
      return {
        accountId: account.id,
        accountCode: account.accountId,
        vendorName: account.vendorCompanyName,
        buyerName: account.buyerOrgName,
        plantLocation: account.plantLocation,
        accountStatus: account.status,
        authorized: false,
        reason:
          account.reasonsNoAccess?.[requiredModule] ??
          `${requiredModule} is not enabled for ${account.buyerOrgName}.`,
      };
    }

    if (requiredModule === 'orderToGrn' && requiredOtgSub && perm && !perm[requiredOtgSub]) {
      return {
        accountId: account.id,
        accountCode: account.accountId,
        vendorName: account.vendorCompanyName,
        buyerName: account.buyerOrgName,
        plantLocation: account.plantLocation,
        accountStatus: account.status,
        authorized: false,
        reason: `This Order to GRN workflow is not enabled for ${account.buyerOrgName}.`,
      };
    }
  }

  return {
    accountId: account.id,
    accountCode: account.accountId,
    vendorName: account.vendorCompanyName,
    buyerName: account.buyerOrgName,
    plantLocation: account.plantLocation,
    accountStatus: account.status,
    authorized: true,
  };
}

export function useAccountContextResolver() {
  const { accounts, permissionsByAccountId } = useAccountContext();

  const resolveContext = useCallback(
    (
      accountId: string | undefined,
      requiredModule?: WorkspaceModuleKey,
      requiredOtgSub?: OtgSubPermissionKey
    ) =>
      resolveAccountContextRecord(
        accountId,
        accounts,
        permissionsByAccountId,
        requiredModule,
        requiredOtgSub
      ),
    [accounts, permissionsByAccountId]
  );

  return { resolveContext };
}
