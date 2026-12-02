/**
 * Shared minimal mobile list/card chrome — Vend-X mobile screens.
 * Keep in sync with `.cursor/skills/vendx-mui-theme/SKILL.md` (Mobile list format).
 */

/** Soft card/chip/divider border — lighter than themeBorder (bluegrey[500]). */
export const MOBILE_BORDER = 'grey.200';

/** Full-shell overlay so sheets sit above the floating dock. */
export const SHELL_OVERLAY_SX = {
  position: 'fixed' as const,
  top: 0,
  bottom: 0,
  left: '50%',
  transform: 'translateX(-50%)',
  width: '100%',
  maxWidth: 430,
  zIndex: 1300,
  display: 'flex' as const,
  alignItems: 'flex-end' as const,
};

export const mobileCardSx = {
  bgcolor: 'background.paper',
  border: '1px solid',
  borderColor: MOBILE_BORDER,
  borderRadius: '16px',
  boxShadow: 'none',
  transition: 'border-color 180ms ease, background-color 180ms ease, transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
  /** Prevent flex scroll parents from compressing expanded cards into each other. */
  flexShrink: 0,
} as const;

/**
 * Scrollable list of expandable cards.
 * Must keep children from flex-shrinking or expanded panels overlap / clip.
 */
export const mobileListScrollSx = {
  flex: 1,
  minHeight: 0,
  overflowY: 'auto' as const,
  overflowX: 'hidden' as const,
  px: 2,
  pt: 1.5,
  /** Clear floating dock so last expanded card actions stay tappable. */
  pb: 18,
  display: 'flex' as const,
  flexDirection: 'column' as const,
  gap: 1.5,
  alignItems: 'stretch' as const,
  '& > *': { flexShrink: 0 },
} as const;

export const mobileChipBtnSx = {
  minHeight: 36,
  px: 1.25,
  borderRadius: '8px',
  bgcolor: 'background.paper',
  border: '1px solid',
  borderColor: MOBILE_BORDER,
  fontSize: 12,
  fontWeight: 500,
  color: 'text.primary',
  gap: 0.75,
  whiteSpace: 'nowrap' as const,
  flexShrink: 0,
  textTransform: 'none' as const,
  boxShadow: 'none',
  transition: 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease, border-color 180ms ease',
  '&:hover': { bgcolor: 'grey.50', boxShadow: 'none' },
  '&:active': { transform: 'scale(0.97)' },
};

/** Filter / stage tabs — soft primary active (not black pill). */
export const mobileFilterTabSx = (active: boolean) => ({
  minHeight: 34,
  px: 1.5,
  borderRadius: '999px',
  fontSize: 12,
  fontWeight: 600,
  whiteSpace: 'nowrap' as const,
  flexShrink: 0,
  textTransform: 'none' as const,
  boxShadow: 'none',
  bgcolor: active ? 'primary.50' : 'background.paper',
  color: active ? 'primary.main' : 'text.secondary',
  border: '1px solid',
  borderColor: active ? 'primary.100' : MOBILE_BORDER,
  transition: 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease, border-color 180ms ease, color 180ms ease',
  '&:hover': {
    bgcolor: active ? 'primary.50' : 'grey.50',
    borderColor: active ? 'primary.100' : 'grey.300',
    boxShadow: 'none',
  },
  '&:active': { transform: 'scale(0.96)' },
});

/** Underline tabs (RFQ detail) — compact mobile chrome. */
export const mobileUnderlineTabsSx = {
  minHeight: 40,
  minWidth: 0,
  '& .MuiTabs-flexContainer': { gap: 0 },
  '& .MuiTab-root': {
    minHeight: 40,
    minWidth: 0,
    px: 1,
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: 0,
    textTransform: 'none' as const,
    color: 'text.secondary',
    opacity: 1,
  },
  '& .Mui-selected': {
    color: 'primary.main',
  },
  '& .MuiTabs-indicator': {
    bgcolor: 'primary.main',
    height: 2.5,
    borderRadius: '2px 2px 0 0',
  },
} as const;

/** Floating bottom dock pill + active thumb. */
export const mobileDockPillSx = {
  pointerEvents: 'auto' as const,
  position: 'relative' as const,
  flex: 1,
  height: 56,
  p: 0.75,
  borderRadius: 999,
  bgcolor: 'background.paper',
  border: '1px solid',
  borderColor: MOBILE_BORDER,
  boxShadow: 'none',
} as const;

export const mobileDockThumbSx = {
  position: 'absolute' as const,
  top: 6,
  bottom: 6,
  left: 6,
  width: 'calc((100% - 12px) / 4)',
  borderRadius: 999,
  bgcolor: 'primary.50',
  boxShadow: 'none',
  transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
  pointerEvents: 'none' as const,
} as const;

export const mobileToolbarSx = {
  flexShrink: 0,
  px: 2,
  pt: 1.25,
  pb: 1,
  bgcolor: 'background.default',
  borderBottom: '1px solid',
  borderColor: MOBILE_BORDER,
} as const;

export const mobileMetaRowSx = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  fontSize: 11,
  lineHeight: 1.4,
  color: 'text.secondary',
  px: 0.25,
} as const;

export const mobileTitleSx = {
  fontSize: 14,
  fontWeight: 600,
  lineHeight: 1.3,
  color: 'secondary.main',
} as const;

export const mobileBodySx = {
  fontSize: 12,
  lineHeight: 1.4,
  color: 'text.primary',
} as const;

export const mobileMutedSx = {
  fontSize: 11,
  lineHeight: 1.4,
  color: 'text.secondary',
} as const;

export const mobileHairlineTopSx = {
  borderTop: '1px solid',
  borderColor: MOBILE_BORDER,
} as const;

/** Compact secondary action (view attachment / open file) — not a primary CTA. */
export const mobileAttachBtnSx = {
  minHeight: 32,
  px: 1.25,
  borderRadius: '8px',
  bgcolor: 'background.paper',
  border: '1px solid',
  borderColor: MOBILE_BORDER,
  fontSize: 12,
  fontWeight: 500,
  color: 'primary.main',
  gap: 0.75,
  textTransform: 'none' as const,
  boxShadow: 'none',
  justifyContent: 'flex-start',
  transition: 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease, border-color 180ms ease',
  '&:hover': { bgcolor: 'grey.50', boxShadow: 'none', borderColor: 'grey.300' },
  '&:active': { transform: 'scale(0.98)' },
} as const;

/**
 * Button color system (use everywhere):
 * - Primary (OK / Save / Submit / Apply / Quotation / Create): `mobilePrimaryBtnSx`
 * - Cancel / dismiss: `mobileCancelBtnSx`
 * - Destructive (Regret / Delete / Confirm Regret): `mobileDangerBtnSx`
 * Never invent ad-hoc `#1890ff` / `#2563eb` / `#ff4d4f` / `primary.dark` fills for these.
 */
export const mobilePrimaryBtnSx = {
  minHeight: 40,
  px: 2,
  borderRadius: '10px',
  bgcolor: 'primary.main',
  color: '#fff',
  fontSize: 12,
  fontWeight: 600,
  textTransform: 'none' as const,
  gap: 0.75,
  boxShadow: 'none',
  transition: 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease',
  '&:hover': { bgcolor: 'primary.dark', boxShadow: 'none' },
  '&:active': { transform: 'scale(0.97)' },
  '&.Mui-disabled': { bgcolor: 'primary.100', color: '#fff', opacity: 0.85 },
} as const;

export const mobileCancelBtnSx = {
  minHeight: 40,
  px: 2,
  borderRadius: '10px',
  border: '1px solid',
  borderColor: MOBILE_BORDER,
  bgcolor: 'background.paper',
  color: 'text.primary',
  fontSize: 12,
  fontWeight: 600,
  textTransform: 'none' as const,
  boxShadow: 'none',
  transition: 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease, border-color 180ms ease',
  '&:hover': { bgcolor: 'grey.50', borderColor: 'grey.300', boxShadow: 'none' },
  '&:active': { transform: 'scale(0.97)' },
} as const;

export const mobileDangerBtnSx = {
  minHeight: 40,
  px: 2,
  borderRadius: '10px',
  bgcolor: 'error.main',
  color: '#fff',
  fontSize: 12,
  fontWeight: 600,
  textTransform: 'none' as const,
  gap: 0.75,
  boxShadow: 'none',
  transition: 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease',
  '&:hover': { bgcolor: 'error.700', boxShadow: 'none' },
  '&:active': { transform: 'scale(0.97)' },
  '&.Mui-disabled': { bgcolor: 'error.200', color: '#fff', opacity: 0.85 },
} as const;

/** RFQ footer Regret — same danger color, uppercase label. */
export const mobileRegretBtnSx = {
  ...mobileDangerBtnSx,
  minHeight: 36,
  borderRadius: '6px',
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.05em',
} as const;

/** RFQ footer Quotation — same primary color, uppercase label. */
export const mobileQuotationBtnSx = {
  ...mobilePrimaryBtnSx,
  minHeight: 36,
  borderRadius: '6px',
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.05em',
} as const;

export const mobileRegretConfirmBtnSx = {
  ...mobileDangerBtnSx,
  minHeight: 42,
  borderRadius: '12px',
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.05em',
} as const;

export const mobileRfqActionFooterSx = {
  flexShrink: 0,
  bgcolor: 'background.paper',
  borderTop: '1px solid',
  borderColor: MOBILE_BORDER,
  px: 2,
  py: 1.5,
  boxShadow: '0 -4px 16px rgba(31, 43, 58, 0.06)',
} as const;

/**
 * In-card action row (ASN Download/Delete, etc.).
 * Always use CSS grid so dual actions share width — never overflow/clip.
 */
export const mobileCardActionRowSx = (columns: 1 | 2 = 1) =>
  ({
    display: 'grid',
    gridTemplateColumns: columns === 2 ? '1fr 1fr' : '1fr',
    gap: 0.75,
    width: '100%',
    pt: 0.75,
    minWidth: 0,
  }) as const;

export const mobileCardActionBtnSx = {
  minHeight: 36,
  minWidth: 0,
  width: '100%',
  px: 1,
  borderRadius: '8px',
  border: '1px solid',
  borderColor: MOBILE_BORDER,
  bgcolor: 'background.paper',
  fontWeight: 600,
  fontSize: 11,
  lineHeight: 1.2,
  textTransform: 'none' as const,
  color: 'text.primary',
  whiteSpace: 'nowrap' as const,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  boxShadow: 'none',
  transition: 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease, border-color 180ms ease',
  '&:hover': { bgcolor: 'grey.50', boxShadow: 'none' },
  '&:active': { transform: 'scale(0.97)' },
} as const;

export const mobileCardDangerBtnSx = {
  ...mobileCardActionBtnSx,
  borderColor: 'error.200',
  color: 'error.main',
  gap: 0.5,
  '&:hover': { bgcolor: 'error.50', boxShadow: 'none', borderColor: 'error.300' },
  '&:active': { transform: 'scale(0.97)' },
} as const;

