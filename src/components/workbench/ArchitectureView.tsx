import React, { useState } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { ArrowRight, CheckCircle2, Lock, Smartphone, Monitor } from 'lucide-react';
import { FEATURE_INVENTORY, MOBILE_SCREEN_INVENTORY } from '../../data/vendxData';

const iconSm = { width: 16, height: 16 } as const;
const iconXs = { width: 14, height: 14 } as const;

const cardSx = {
  bgcolor: 'background.paper',
  border: 1,
  borderColor: 'divider',
  borderRadius: '16px',
  p: 2.5,
} as const;

const mutedSx = {
  color: (t: { palette: { mode: string } }) =>
    t.palette.mode === 'dark' ? '#94a3b8' : '#64748b',
};

const bodySx = {
  color: (t: { palette: { mode: string } }) =>
    t.palette.mode === 'dark' ? '#cbd5e1' : '#475569',
};

export const ArchitectureView: React.FC = () => {
  const [moduleFilter, setModuleFilter] = useState<
    'All' | 'Global Shell' | 'E-Sourcing' | 'Order to GRN' | 'Auction'
  >('All');

  const filteredFeatures = FEATURE_INVENTORY.filter((f) =>
    moduleFilter === 'All' ? true : f.module === moduleFilter
  );

  return (
    <Box sx={{ maxWidth: 1152, mx: 'auto', px: 3, py: 4 }}>
      <Stack spacing={5}>
        {/* Header */}
        <Stack spacing={1} sx={{ maxWidth: 768 }}>
          <Typography
            component="h1"
            sx={{
              fontSize: { xs: 24, sm: 30 },
              fontWeight: 700,
              letterSpacing: '-0.025em',
            }}
          >
            Vend-X Web-to-Mobile Analysis & Architecture
          </Typography>
          <Typography
            sx={{
              fontSize: { xs: 14, sm: 16 },
              lineHeight: 1.625,
              ...mutedSx,
            }}
          >
            Pre-implementation functional audit derived from the authenticated Godrej Vend-X
            portal screenshots across E-Sourcing, Order to GRN, and Auction modules.
          </Typography>
        </Stack>

        {/* 1. Existing Web App Analysis & Transparency Note */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' },
            gap: 2,
          }}
        >
          <Paper elevation={0} sx={{ ...cardSx }}>
            <Stack spacing={1.5}>
              <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
                01. Existing Web Application Analysis
              </Typography>
              <Typography sx={{ fontSize: { xs: 12, sm: 14 }, lineHeight: 1.625, ...bodySx }}>
                Vend-X (MavenVista Technologies) operates as a multi-tenant B2B supplier portal
                (tenant observed:{' '}
                <Box
                  component="strong"
                  sx={{
                    fontWeight: 600,
                    color: (t) => (t.palette.mode === 'dark' ? '#f1f5f9' : '#0f172a'),
                  }}
                >
                  Godrej
                </Box>
                , user avatar{' '}
                <Box
                  component="strong"
                  sx={{
                    fontWeight: 600,
                    color: (t) => (t.palette.mode === 'dark' ? '#f1f5f9' : '#0f172a'),
                  }}
                >
                  R
                </Box>
                ) organized into three interconnected operational suites:
              </Typography>
              <Box
                component="ul"
                sx={{
                  m: 0,
                  pl: 2.5,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                  fontSize: { xs: 12, sm: 14 },
                  ...bodySx,
                }}
              >
                <Box component="li">
                  <Box
                    component="strong"
                    sx={{ color: (t) => (t.palette.mode === 'dark' ? '#f1f5f9' : '#0f172a') }}
                  >
                    E-Sourcing:
                  </Box>{' '}
                  Houses the 11+ column{' '}
                  <Box component="span" sx={{ fontWeight: 500 }}>
                    Transaction Register
                  </Box>{' '}
                  grid with inline AG-Grid style column filters (`IS`, `CONTAINS`, `VALUE`),
                  date-range picker, column visibility (`COLUMNS`), `EXPORT`, `FILTERS`, row
                  selection, and pagination (`25` rows/page).
                </Box>
                <Box component="li">
                  <Box
                    component="strong"
                    sx={{ color: (t) => (t.palette.mode === 'dark' ? '#f1f5f9' : '#0f172a') }}
                  >
                    Order to GRN (OTG):
                  </Box>{' '}
                  Houses an operational analytics Dashboard (`79` PO Stages, `25` Overdue Delivery
                  Schedules, `73` Pending ASN, `33` ASN Stages, `0` External/Internal Inspections)
                  plus 8 execution sub-modules (`Purchase Order`, `Delivery Schedules`, `External
                  Inspection Register`, `ASN`, `Pending Internal Inspection`, `Internal & Joint
                  Inspection`, `Messages`, `Upload`).
                </Box>
                <Box component="li">
                  <Box
                    component="strong"
                    sx={{ color: (t) => (t.palette.mode === 'dark' ? '#f1f5f9' : '#0f172a') }}
                  >
                    Auction:
                  </Box>{' '}
                  Houses `Ongoing` and `Completed` reverse/R2A auctions with a 10-column filterable
                  grid (`Auction Number`, `Auction Name`, `Status`, `Time Remaining`,
                  `Category/Product`, `Inquiry RFQ Number`, `RFQ Quantity`, `R2A Auction`,
                  `Auction Category`, `Basis of Auction`).
                </Box>
              </Box>
            </Stack>
          </Paper>

          <Paper elevation={0} sx={{ ...cardSx }}>
            <Stack spacing={1.5}>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{
                  color: (t) => (t.palette.mode === 'dark' ? '#fbbf24' : '#b45309'),
                }}
              >
                <Lock style={iconSm} />
                <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
                  Authentication Scope Note
                </Typography>
              </Stack>
              <Typography sx={{ fontSize: 12, lineHeight: 1.625, ...mutedSx }}>
                Because{' '}
                <Box component="span" className="font-mono" sx={{ fontSize: 11 }}>
                  testing185.vend-x.com
                </Box>{' '}
                requires an authorized corporate session, all exact field schemas and counters are
                grounded in the 3 provided screenshots.
              </Typography>
              <Typography sx={{ fontSize: 12, lineHeight: 1.625, ...mutedSx }}>
                Sub-screens with expandable submenus (
                <Box component="span" sx={{ fontWeight: 500 }}>
                  Purchase Order
                </Box>
                ,{' '}
                <Box component="span" sx={{ fontWeight: 500 }}>
                  ASN
                </Box>
                ,{' '}
                <Box component="span" sx={{ fontWeight: 500 }}>
                  Upload
                </Box>
                ,{' '}
                <Box component="span" sx={{ fontWeight: 500 }}>
                  Inspections
                </Box>
                ) are mapped into the mobile navigation tree with standard Vend-X API adapters ready
                to bind to your authorized REST endpoints.
              </Typography>
            </Stack>
          </Paper>
        </Box>

        {/* 2. Navigation Architecture Comparison */}
        <Stack spacing={2}>
          <Typography sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.025em' }}>
            02. Desktop vs. Mobile Navigation Architecture
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 2,
            }}
          >
            <Paper elevation={0} sx={{ ...cardSx }}>
              <Stack spacing={1.5}>
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={1}
                  sx={{ fontSize: 12, fontWeight: 600, ...mutedSx }}
                >
                  <Monitor style={iconSm} />
                  Existing Desktop Navigation
                </Stack>
                <Stack spacing={1} sx={{ fontSize: 12, ...bodySx }}>
                  <Box>• Top bar: Hamburger + Logo + Module Switcher + Tenant (Godrej) + User (R)</Box>
                  <Box>• E-Sourcing rail: Transaction Register, Auction, Order to GRN</Box>
                  <Box>
                    • OTG rail (9 items + expandable submenus): Dashboard, PO, DS, External
                    Inspection, ASN, Pending Internal, Internal & Joint, Messages, Upload
                  </Box>
                  <Box>• Auction rail: Ongoing, Completed</Box>
                  <Box>
                    • Bottom footer: MavenVista copyright + support email/phone + floating `g+` help
                    widget
                  </Box>
                </Stack>
              </Stack>
            </Paper>

            <Paper elevation={0} sx={{ ...cardSx }}>
              <Stack spacing={1.5}>
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={1}
                  sx={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: (t) => (t.palette.mode === 'dark' ? '#60a5fa' : '#1d4ed8'),
                  }}
                >
                  <Smartphone style={iconSm} />
                  Redesigned Mobile Architecture (iOS HIG & Material 3)
                </Stack>
                <Stack spacing={1} sx={{ fontSize: 12, ...bodySx }}>
                  <Box>
                    • <strong>Floating White Frosted Dock (4 icons):</strong> Register · Order to GRN
                    · Notifications · Auctions inside a translucent pill capsule
                  </Box>
                  <Box>
                    • <strong>Detached Quick-Launcher (+ / ×):</strong> Circular floating trigger
                    opening a 4×3 white frosted squircle grid for all 12 Vend-X modules
                  </Box>
                  <Box>
                    • <strong>Compact Top Bar (52px):</strong> Module context + Screen title + Godrej
                    (R) Account
                  </Box>
                  <Box>
                    • <strong>Drill-Down Stacks & Bottom Sheets:</strong> Record Details on native
                    stack; Filters, Sort, Columns, Export on drag-dismissible sheets
                  </Box>
                </Stack>
              </Stack>
            </Paper>
          </Box>
        </Stack>

        {/* 3. Complete Feature Inventory */}
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            alignItems={{ sm: 'center' }}
            justifyContent="space-between"
            spacing={1.5}
          >
            <Typography sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.025em' }}>
              03. Complete Feature Inventory
            </Typography>
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.5}
              sx={{
                p: 0.5,
                borderRadius: '12px',
                overflowX: 'auto',
                bgcolor: (t) => (t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9'),
              }}
            >
              {(
                ['All', 'Global Shell', 'E-Sourcing', 'Order to GRN', 'Auction'] as const
              ).map((mod) => {
                const active = moduleFilter === mod;
                return (
                  <Button
                    key={mod}
                    type="button"
                    onClick={() => setModuleFilter(mod)}
                    sx={{
                      minWidth: 0,
                      px: 1.5,
                      py: 0.75,
                      fontSize: 12,
                      fontWeight: 600,
                      borderRadius: '8px',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      textTransform: 'none',
                      boxShadow: active ? '0 1px 2px rgba(15,23,42,0.06)' : 'none',
                      bgcolor: active
                        ? (t) => (t.palette.mode === 'dark' ? '#0f172a' : '#fff')
                        : 'transparent',
                      color: active
                        ? (t) => (t.palette.mode === 'dark' ? '#f1f5f9' : '#0f172a')
                        : (t) => (t.palette.mode === 'dark' ? '#94a3b8' : '#475569'),
                      '&:hover': {
                        bgcolor: active
                          ? (t) => (t.palette.mode === 'dark' ? '#0f172a' : '#fff')
                          : (t) =>
                              t.palette.mode === 'dark'
                                ? 'rgba(15,23,42,0.4)'
                                : 'rgba(255,255,255,0.6)',
                      },
                    }}
                  >
                    {mod}
                  </Button>
                );
              })}
            </Stack>
          </Stack>

          <Stack spacing={1.5}>
            {filteredFeatures.map((item) => (
              <Paper key={item.id} elevation={0} sx={{ ...cardSx }}>
                <Stack spacing={1.5}>
                  <Stack
                    direction="row"
                    flexWrap="wrap"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={1}
                    useFlexGap
                  >
                    <Box>
                      <Typography sx={{ fontSize: 12, ...mutedSx }}>
                        {item.module} · {item.navigationPath}
                      </Typography>
                      <Typography sx={{ fontSize: 16, fontWeight: 700, mt: 0.25 }}>
                        {item.desktopScreen}
                      </Typography>
                    </Box>
                    <Typography
                      sx={{
                        fontSize: 12,
                        fontWeight: 600,
                        color:
                          item.verificationStatus === 'Observed in Screenshots'
                            ? (t) => (t.palette.mode === 'dark' ? '#34d399' : '#047857')
                            : (t) => (t.palette.mode === 'dark' ? '#fbbf24' : '#b45309'),
                      }}
                    >
                      {item.verificationStatus}
                    </Typography>
                  </Stack>

                  <Typography
                    sx={{ fontSize: { xs: 12, sm: 14 }, lineHeight: 1.625, ...bodySx }}
                  >
                    {item.functionality}
                  </Typography>

                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 1fr' },
                      gap: 1.5,
                      pt: 1,
                      borderTop: 1,
                      borderColor: (t) =>
                        t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9',
                      fontSize: 12,
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontWeight: 600, mb: 0.5, ...mutedSx }}>
                        Preserved Actions & Permissions
                      </Typography>
                      <Typography
                        sx={{
                          color: (t) =>
                            t.palette.mode === 'dark' ? '#e2e8f0' : '#334155',
                        }}
                      >
                        {item.userActions.join(' · ')}
                      </Typography>
                      <Typography sx={{ mt: 0.5, ...mutedSx }}>{item.permissions}</Typography>
                    </Box>
                    <Box>
                      <Typography sx={{ fontWeight: 600, mb: 0.5, ...mutedSx }}>
                        Mobile UX Challenge
                      </Typography>
                      <Typography
                        sx={{
                          color: (t) =>
                            t.palette.mode === 'dark' ? '#e2e8f0' : '#334155',
                        }}
                      >
                        {item.mobileChallenge}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography
                        sx={{
                          fontWeight: 600,
                          mb: 0.5,
                          color: (t) =>
                            t.palette.mode === 'dark' ? '#60a5fa' : '#1d4ed8',
                        }}
                      >
                        Recommended Mobile Interaction
                      </Typography>
                      <Typography
                        sx={{
                          color: (t) =>
                            t.palette.mode === 'dark' ? '#e2e8f0' : '#334155',
                        }}
                      >
                        {item.recommendedMobileInteraction}
                      </Typography>
                    </Box>
                  </Box>
                </Stack>
              </Paper>
            ))}
          </Stack>
        </Stack>

        {/* 4. User Journey Diagrams */}
        <Stack spacing={2}>
          <Typography sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.025em' }}>
            04. Core Mobile User Journeys
          </Typography>
          <Stack spacing={2}>
            {[
              {
                title: 'Journey A · Transaction Register Filtering & RFQ Drill-Down',
                steps: [
                  'Open Register Tab',
                  'Search RFQ / Tap Filters Sheet',
                  'Select Status / Date / Destination',
                  'Apply (Cards Update)',
                  'Tap Card → Transaction Detail',
                  'Submit Quote / Export PDF',
                ],
              },
              {
                title: 'Journey B · Order to GRN Operational Triage (PO → DS → ASN)',
                steps: [
                  'Open Order to GRN Tab',
                  'Tap PO Stages (65 Pending)',
                  'Open PO Detail → Accept PO',
                  'Confirm Modal',
                  'Check 25 Overdue Schedules',
                  'Create & Track ASN to GRN',
                ],
              },
              {
                title: 'Journey C · Live Auction Monitoring & Bidding',
                steps: [
                  'Open Auctions Tab',
                  'Filter Ongoing (R2A / Basis)',
                  'Monitor Live Countdown',
                  'Tap Auction → Auction Room',
                  'Enter Unit Bid & Submit',
                ],
              },
            ].map((journey) => (
              <Paper key={journey.title} elevation={0} sx={{ ...cardSx }}>
                <Stack spacing={1.5}>
                  <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{journey.title}</Typography>
                  <Stack direction="row" flexWrap="wrap" alignItems="center" spacing={1} useFlexGap>
                    {journey.steps.map((step, i) => (
                      <React.Fragment key={step}>
                        <Box
                          sx={{
                            px: 1.5,
                            py: 1,
                            borderRadius: '12px',
                            border: 1,
                            borderColor: (t) =>
                              t.palette.mode === 'dark' ? '#334155' : '#e2e8f0',
                            bgcolor: (t) =>
                              t.palette.mode === 'dark' ? '#1e293b' : '#f8fafc',
                            fontSize: 12,
                            fontWeight: 500,
                          }}
                        >
                          {i + 1}. {step}
                        </Box>
                        {i < journey.steps.length - 1 && (
                          <ArrowRight
                            style={{ ...iconXs, flexShrink: 0, color: '#94a3b8' }}
                          />
                        )}
                      </React.Fragment>
                    ))}
                  </Stack>
                </Stack>
              </Paper>
            ))}
          </Stack>
        </Stack>

        {/* 5. Complete Mobile Screen Inventory */}
        <Stack spacing={2}>
          <Typography sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.025em' }}>
            05. Complete Mobile Screen Inventory ({MOBILE_SCREEN_INVENTORY.length} Screens)
          </Typography>
          <Paper
            elevation={0}
            sx={{
              bgcolor: 'background.paper',
              border: 1,
              borderColor: 'divider',
              borderRadius: '16px',
              overflow: 'hidden',
            }}
          >
            <Box sx={{ overflowX: 'auto' }}>
              <Box
                component="table"
                sx={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 12,
                  textAlign: 'left',
                }}
              >
                <Box
                  component="thead"
                  sx={{
                    borderBottom: 1,
                    borderColor: 'divider',
                    bgcolor: (t) =>
                      t.palette.mode === 'dark' ? 'rgba(30,41,59,0.6)' : '#f8fafc',
                    ...mutedSx,
                  }}
                >
                  <Box component="tr">
                    {['Module', 'Mobile Screen', 'Navigation Tier', 'Purpose & Feature Parity'].map(
                      (h) => (
                        <Box
                          key={h}
                          component="th"
                          sx={{ py: 1.5, px: 2, fontWeight: 600 }}
                        >
                          {h}
                        </Box>
                      )
                    )}
                  </Box>
                </Box>
                <Box component="tbody">
                  {MOBILE_SCREEN_INVENTORY.map((scr, idx) => (
                    <Box
                      key={scr.id}
                      component="tr"
                      sx={{
                        borderTop: idx === 0 ? 0 : 1,
                        borderColor: (t) =>
                          t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9',
                      }}
                    >
                      <Box
                        component="td"
                        sx={{ py: 1.5, px: 2, fontWeight: 500, whiteSpace: 'nowrap' }}
                      >
                        {scr.module}
                      </Box>
                      <Box
                        component="td"
                        sx={{ py: 1.5, px: 2, fontWeight: 700, whiteSpace: 'nowrap' }}
                      >
                        {scr.title}
                      </Box>
                      <Box
                        component="td"
                        sx={{
                          py: 1.5,
                          px: 2,
                          whiteSpace: 'nowrap',
                          fontWeight: 600,
                          color: (t) =>
                            t.palette.mode === 'dark' ? '#60a5fa' : '#1d4ed8',
                        }}
                      >
                        {scr.navigationTier}
                      </Box>
                      <Box component="td" sx={{ py: 1.5, px: 2, ...bodySx }}>
                        {scr.purpose}{' '}
                        <Box component="span" sx={{ color: '#94a3b8' }}>
                          · {scr.parityStatus}
                        </Box>
                      </Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Box>
          </Paper>
        </Stack>

        {/* 6. Visual Direction & References */}
        <Paper elevation={0} sx={{ ...cardSx }}>
          <Stack spacing={1}>
            <Stack
              direction="row"
              alignItems="center"
              spacing={1}
              sx={{
                fontSize: 14,
                fontWeight: 700,
                color: (t) => (t.palette.mode === 'dark' ? '#60a5fa' : '#1d4ed8'),
                '& svg': { color: 'inherit' },
              }}
            >
              <CheckCircle2 style={iconSm} />
              Design References & Visual Direction
            </Stack>
            <Typography sx={{ fontSize: { xs: 12, sm: 14 }, lineHeight: 1.625, ...bodySx }}>
              Visual restraint inspired by{' '}
              <Box component="strong" sx={{ fontWeight: 600 }}>
                Ramp
              </Box>{' '}
              (financial card density and tabular alignment),{' '}
              <Box component="strong" sx={{ fontWeight: 600 }}>
                Linear
              </Box>{' '}
              (hairline borders and clean keyboard/search ergonomics),{' '}
              <Box component="strong" sx={{ fontWeight: 600 }}>
                Stripe Dashboard Mobile
              </Box>{' '}
              (KPI stage clarity), and{' '}
              <Box component="strong" sx={{ fontWeight: 600 }}>
                Revolut Business
              </Box>{' '}
              (bottom-sheet action confirmation). All touch targets exceed 44pt (iOS HIG) and 48dp
              (Material 3).
            </Typography>
          </Stack>
        </Paper>
      </Stack>
    </Box>
  );
};
