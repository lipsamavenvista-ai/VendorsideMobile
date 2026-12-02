---
name: vendx-mui-theme
description: >-
  Applies the Vend-X MUI design system (theme.js v2.0 + AppMainStyle) and the
  minimal mobile list/card format (soft grey.200 borders, type scale, overlay dock hide).
  Use when building or restyling Vend-X / MavenVista React UI with MUI, mobile register /
  OTG / auction list cards, chips, sheets, ThemeProvider, or AppMainStyle layout classes.
---

# Vend-X MUI Theme & Mobile Minimal Format

Canonical sources:

- [theme.js](theme.js) — `createTheme` palette / components (Vend-X **v2.0**)
- [AppMainStyle.js](AppMainStyle.js) — GlobalStyles CSS variables + layout hooks
- App shared tokens: `src/components/mobile/mobileChromeSx.ts`

## When to use

- Any Vend-X MUI screen (web or mobile)
- Mobile list UIs with **rounded cards + filter chips** (Transaction Register, Order to GRN, Auctions)
- Bottom sheets / modals over the floating dock
- Restyling borders, type, or chrome to match the minimal mobile look

## Wire-up (required)

```tsx
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from './theme';
import { AppMainStyle } from './AppMainStyle';

<ThemeProvider theme={theme}>
  <CssBaseline />
  {AppMainStyle}
  {children}
</ThemeProvider>
```

1. One theme from [theme.js](theme.js) — no second palette.
2. Mount `AppMainStyle` once under `ThemeProvider`.
3. Prefer palette keys / CSS vars over hard-coded hex.
4. For mobile list chrome, import from `mobileChromeSx.ts` (do not invent new border tokens).

## Palette tokens

| Token | Main | Notes |
|-------|------|--------|
| `primary` | `#096bef` | Brand blue |
| `secondary` | `#1f2b3a` | Navy / titles |
| `success` | `#22C55E` | |
| `warning` | `#f4bd0e` | |
| `error` | `#ff5547` | |
| `grey` | `0`–`900` | `grey.200` = `#e5e9f2` |
| `bluegrey` | … | Web DataGrid / form chrome; `bluegrey[500]` = `#a6c1d3` |
| `themeBorder` | `bluegrey[500]` | **Web** dense chrome (grids, inputs) |
| `text.primary` | `#405267` | |
| `text.secondary` | `#8091a7` | |
| `background.default` | `#EBEEF2` | App canvas |
| `background.paper` | `#FFFFFF` | Cards |

## Mobile list / card format (apply on ALL similar screens)

Use this format wherever the UI is a **scrollable list of outlined cards** with filter chips (register, OTG lists, auctions, similar).

### Borders (minimal / light)

| Surface | Border |
|---------|--------|
| List cards | `1px solid` **`grey.200`** (`#e5e9f2`) — **not** `themeBorder` / `bluegrey[500]` |
| Inner hairline (card section split) | same **`grey.200`** |
| Filter / stage tabs | Soft **`primary.50`** fill + **`primary.main`** text when active (pill); inactive paper + **`grey.200`** — not black/slate pills |
| Filter / action chips | **`grey.200`**, radius `8px` |
| Search field outline | **`grey.200`** (hover `grey.300`, focus `primary.main`) |
| Toolbar bottom edge | **`grey.200`** |
| Floating dock | **`grey.200`** border, **no** drop shadow; active thumb **`primary.50`**, active icon **`primary.main`** |

```ts
import { MOBILE_BORDER, mobileCardSx, mobileChipBtnSx } from './mobileChromeSx';

// Card
<Paper elevation={0} sx={{ ...mobileCardSx, p: 1.5 }} />

// Chip
<Button sx={mobileChipBtnSx}>Filters</Button>
```

**Do not** use heavy shadows on cards. `elevation={0}` + light border only.

### Type scale

| Role | Size | Weight | Color |
|------|------|--------|-------|
| Card title (RFQ no / PO no / auction name) | **14px** | 600 | `secondary.main` |
| Body / destination line | **12px** | 400–500 | `text.primary` |
| Meta / dates / status label | **11px** | 600 status / 400 meta | status tone or `text.secondary` |
| Filter chips | **12px** | 500 | `text.primary` |
| Pagination row (`1–11 of 11`) | **11px** | 400 | `text.secondary` |

Icons in meta rows: **12–14px**, color `#8091a7` (`text.secondary`).

### Spacing / shape

- Card radius: **16px**; padding: **12–16px** (`p: 1.5`)
- Chip radius: **8px**; min height: **36px**
- Canvas: `background.default` (`#EBEEF2`)
- List gap between cards: **10–12px** (`gap: 1.25`)
- Detail field stacks: **8px** between pairs (`spacing: 1`), not 12–16px

### Button colors (whole app)

| Role | Examples | Token | Color |
|------|----------|-------|-------|
| Primary commit | OK, Save, Submit, Apply, Quotation, Create, Acknowledge | `mobilePrimaryBtnSx` | filled **`primary.main`** (`#096bef`) |
| Cancel / dismiss | Cancel, Clear Dates, Close secondary | `mobileCancelBtnSx` | outline **`grey.200`**, text primary |
| Destructive | Regret, Delete, Reject, Confirm Regret | `mobileDangerBtnSx` / `mobileRegretBtnSx` | filled **`error.main`** (`#ff5547`) |

Do **not** mix `primary.dark`, `#1890ff`, `#2563eb`, `#1d4ed8`, or `#ff4d4f` for these actions.

### Detail forms / attachment actions

- Dense label → value pairs; avoid long parenthetical helper copy in labels.
- **Do not** use full-width filled primary buttons for “view attachment” / file peek actions.
- Use compact outline chips (`mobileAttachBtnSx`, minHeight **32**) with Eye + short label + count, e.g. `Files (0)` / `Specs (0)`.
- Reserve filled primary buttons for true commit actions (Quotation, Submit, Create ASN).

### In-card action rows (ASN / list cards)

- Dual actions (e.g. Download PDF + Delete) **must** use `mobileCardActionRowSx(2)` — equal `1fr 1fr` grid, `minWidth: 0`, full width.
- Never put two `flex`/`nowrap` buttons in a row without shared width — they will clip off the card edge.
- Secondary: `mobileCardActionBtnSx`; destructive: `mobileCardDangerBtnSx` (short label, e.g. `Delete` not `Delete Invoice` when paired).
- Single action uses `mobileCardActionRowSx(1)` so it still fills the row cleanly.
- Keep actions **below** meta text in normal flow — no absolute/overlapping CTAs on card body copy.

### Expandable card lists (critical)

- Scroll host for card lists: use `mobileListScrollSx` (flex column + `overflowY: auto` + `pb` clearing the dock).
- Cards must have **`flexShrink: 0`** (already on `mobileCardSx`). Without it, expanding several cards compresses siblings so panels **overlap / clip**.
- Expanded body is normal document flow under the header (no absolute positioning).
- Do not put a fixed height on the list that forces children to shrink.

### RFQ Regret / Quotation footer (identical everywhere)

- **Always** the same footer for RFQ detail — whether `rfqForm` exists or not.
- Use `mobileRegretBtnSx` + `mobileQuotationBtnSx` from `mobileChromeSx.ts` (filled, uppercase `REGRET` / `QUOTATION`).
- **Every** Regret control must call the same `handleOpenRegret(record)` → same regret sheet (reason + remarks → confirm).
- Confirm CTA in the sheet uses `mobileRegretConfirmBtnSx` (same error fill language).
- Do **not** invent outlined/sentence-case Regret variants on one path and filled uppercase on another.

### Bottom sheets / overlays

- Report open state with `useReportOverlayOpen(true)` so `MobileShell` **hides the floating navbar**.
- Sheet overlay uses `SHELL_OVERLAY_SX` (fixed, maxWidth 430, zIndex 1300) so it covers the dock stacking context.
- Allowed leftover classNames only: `tabular-nums`, `thin-scrollbar`, `no-scrollbar`, `animate-fade-in`, `skeleton-shimmer`, `animate-spin`, `dark`.

### Screens that MUST follow this format

- `TransactionRegisterMobile.tsx`
- `OrderToGrnMobile.tsx` (PO / ASN / schedule / inspection cards)
- `AuctionMobile.tsx` (auction list + room cards)
- `OtgActionSheets.tsx` (sheet chrome / field borders)
- `MobileShell.tsx` (more-drawer cards, dock edge)
- Shared helpers: `HorizontalStrip.tsx`, `RfqDateRangeCalendar.tsx`, `TransactionRegisterSkeleton.tsx`
- Any new mobile list that looks like “chip toolbar + outlined cards”

When editing one of these, keep borders/type consistent via `mobileChromeSx.ts`.

## Web / AppMainStyle layout classes

| Class | Role |
|-------|------|
| `.app-header` | Fixed header; `--headerHeight` |
| `.leftSidebar` | Rail 64 / open 240 |
| `.main-layout` | Content offset |
| `.DataGFullScreen-wrap` | Full-height grid host |
| `.datagrid-toolbar` | Grid toolbars |

**Web** dense controls (DataGrid, outlined inputs) still use **`bluegrey[500]` / `themeBorder`**.  
**Mobile list cards** use the lighter **`grey.200`** rule above — do not mix them up.

## Component rules (theme.js)

- Buttons: no elevation; variants `icon-contained` / `icon-outline`
- Dialog / Drawer backdrop: `rgba(54, 74, 99, 0.5)`
- DataGrid headers: `grey[50]`, borders `bluegrey[500]`

## Checklist

- [ ] ThemeProvider + CssBaseline + AppMainStyle
- [ ] Mobile list cards / chips / hairlines use **`grey.200`** via `mobileChromeSx`
- [ ] Title 14/600, body 12, meta 11
- [ ] Attachment actions use compact `mobileAttachBtnSx` (not giant primary CTAs)
- [ ] Sheets call `useReportOverlayOpen` + `SHELL_OVERLAY_SX`
- [ ] No Tailwind utilities; no second theme
- [ ] `@mui/material` v7.x (no Material v8 package)

## Do not

- Use `themeBorder` / `bluegrey[500]` on mobile list cards (too heavy)
- Use slate Tailwind hex (`#e2e8f0`, `#1d4ed8`) when palette tokens exist
- Use full-width filled primary buttons for view-only attachment actions
- Invent one-off Save/OK blues (`#1890ff`, `#1d4ed8`, `primary.dark`) — use `mobilePrimaryBtnSx`
- Invent one-off Cancel/Regret reds — use `mobileCancelBtnSx` / `mobileDangerBtnSx`
- Let dual in-card buttons overflow / clip the card edge
- Allow expandable list cards to `flex-shrink` (causes overlap when many are open)
- Leave the floating dock visible over sheets
- Assume `@mui/material@8` exists

## Detail reference

- [theme.js](theme.js)
- [AppMainStyle.js](AppMainStyle.js)
- `src/components/mobile/mobileChromeSx.ts`
