import React, { useState } from 'react';
import {
  Box,
  Button,
  Divider,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { CheckCircle2, AlertCircle, Search, SlidersHorizontal, FileText } from 'lucide-react';

const iconSm = { width: 16, height: 16 } as const;
const iconMd = { width: 20, height: 20 } as const;
const iconLg = { width: 24, height: 24 } as const;

const cardSx = {
  bgcolor: 'background.paper',
  border: 1,
  borderColor: 'divider',
  borderRadius: '16px',
} as const;

const mutedSx = {
  color: (t: { palette: { mode: string } }) =>
    t.palette.mode === 'dark' ? '#94a3b8' : '#64748b',
};

export const DesignSystemView: React.FC = () => {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sampleInput, setSampleInput] = useState('RFQ-2026-88412');
  const [statePreview, setStatePreview] = useState<'empty' | 'loading' | 'error'>('empty');

  return (
    <Box sx={{ maxWidth: 1152, mx: 'auto', px: 3, py: 4 }}>
      <Stack spacing={5}>
        <Stack spacing={1} sx={{ maxWidth: 672 }}>
          <Typography
            component="h1"
            sx={{
              fontSize: { xs: 24, sm: 30 },
              fontWeight: 700,
              letterSpacing: '-0.025em',
            }}
          >
            Vend-X Mobile Design System
          </Typography>
          <Typography
            sx={{
              fontSize: { xs: 14, sm: 16 },
              lineHeight: 1.625,
              ...mutedSx,
            }}
          >
            Shared design tokens and accessible mobile components engineered for Apple Human
            Interface Guidelines and Material Design 3.
          </Typography>
        </Stack>

        {/* 1. Color Palette (60-30-10) */}
        <Stack spacing={2}>
          <Stack spacing={0.5}>
            <Typography sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.025em' }}>
              01. Color System (60-30-10 Allocation)
            </Typography>
            <Typography sx={{ fontSize: 12, ...mutedSx }}>
              Neutral canvas and surface hierarchy keep semantic procurement alerts instantly
              legible outdoors.
            </Typography>
          </Stack>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(2, 1fr)',
                sm: 'repeat(4, 1fr)',
                lg: 'repeat(6, 1fr)',
              },
              gap: 1.5,
            }}
          >
            {[
              { name: 'Canvas Neutral', hex: '#F8FAFC', darkHex: '#020617', role: '60% App Backdrop' },
              { name: 'Card Surface', hex: '#FFFFFF', darkHex: '#0F172A', role: '30% Containers' },
              { name: 'Hairline Border', hex: '#E2E8F0', darkHex: '#1E293B', role: '1px Separators' },
              { name: 'Vend-X Cobalt', hex: '#1D4ED8', darkHex: '#3B82F6', role: '10% Primary CTA' },
              { name: 'Pending Amber', hex: '#B45309', darkHex: '#FBBF24', role: 'Pending / RR' },
              { name: 'Overdue Crimson', hex: '#B91C1C', darkHex: '#F87171', role: 'Overdue / Reject' },
            ].map((c) => (
              <Paper key={c.name} elevation={0} sx={{ ...cardSx, p: 1.5 }}>
                <Stack spacing={1.25}>
                  <Box
                    sx={{
                      height: 48,
                      borderRadius: '12px',
                      border: 1,
                      borderColor: (t) =>
                        t.palette.mode === 'dark' ? '#334155' : 'rgba(226,232,240,0.7)',
                      bgcolor: c.hex,
                    }}
                  />
                  <Box>
                    <Typography sx={{ fontSize: 12, fontWeight: 700 }}>{c.name}</Typography>
                    <Typography
                      className="font-mono"
                      sx={{ fontSize: 11, mt: 0.25, ...mutedSx }}
                    >
                      {c.hex} · {c.darkHex}
                    </Typography>
                    <Typography sx={{ fontSize: 11, mt: 0.25, ...mutedSx }}>{c.role}</Typography>
                  </Box>
                </Stack>
              </Paper>
            ))}
          </Box>
        </Stack>

        {/* 2. Typography & Tabular Numerals */}
        <Stack spacing={2}>
          <Typography sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.025em' }}>
            02. Typography & Tabular Discipline
          </Typography>
          <Paper elevation={0} sx={{ ...cardSx, overflow: 'hidden' }}>
            <Stack
              divider={
                <Divider
                  sx={{
                    borderColor: (t) =>
                      t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9',
                  }}
                />
              }
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                alignItems={{ sm: 'center' }}
                justifyContent="space-between"
                spacing={1}
                sx={{ p: 2 }}
              >
                <Box>
                  <Typography sx={{ fontSize: 12, ...mutedSx }}>
                    Screen Display · Plus Jakarta Sans 700 · 22px
                  </Typography>
                  <Typography
                    className="font-display"
                    sx={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.025em', mt: 0.25 }}
                  >
                    Transaction Register
                  </Typography>
                </Box>
                <Typography className="font-mono" sx={{ fontSize: 12, color: '#64748b' }}>
                  lineHeight: 28
                </Typography>
              </Stack>

              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                alignItems={{ sm: 'center' }}
                justifyContent="space-between"
                spacing={1}
                sx={{ p: 2 }}
              >
                <Box>
                  <Typography sx={{ fontSize: 12, ...mutedSx }}>
                    Card Body · DM Sans 400/500 · 14px
                  </Typography>
                  <Typography sx={{ fontSize: 14, fontWeight: 500, mt: 0.25 }}>
                    Godrej Vikhroli Plant 01 · 45 Days Net from GRN
                  </Typography>
                </Box>
                <Typography className="font-mono" sx={{ fontSize: 12, color: '#64748b' }}>
                  lineHeight: 20
                </Typography>
              </Stack>

              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                alignItems={{ sm: 'center' }}
                justifyContent="space-between"
                spacing={1}
                sx={{ p: 2 }}
              >
                <Box>
                  <Typography sx={{ fontSize: 12, ...mutedSx }}>
                    Identifiers & Currency · JetBrains Mono / Tabular Numerals
                  </Typography>
                  <Typography
                    className="font-mono tabular-nums"
                    sx={{ fontSize: 16, fontWeight: 600, mt: 0.25 }}
                  >
                    RFQ-2026-88412 · INR 14,85,000 · 24/11/2026
                  </Typography>
                </Box>
                <Typography className="font-mono" sx={{ fontSize: 12, color: '#64748b' }}>
                  tabular-nums
                </Typography>
              </Stack>
            </Stack>
          </Paper>
        </Stack>

        {/* 3. Interactive Component Specimens */}
        <Stack spacing={2}>
          <Typography sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.025em' }}>
            03. Reusable Native Component Library
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
              gap: 2,
            }}
          >
            {/* Buttons & Touch Targets */}
            <Paper elevation={0} sx={{ ...cardSx, p: 2.5 }}>
              <Stack spacing={2}>
                <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
                  Buttons & Touch Targets (Min 44×44px)
                </Typography>
                <Stack direction="row" flexWrap="wrap" spacing={1.25} useFlexGap>
                  <Button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    sx={{
                      minHeight: 44,
                      px: 2,
                      borderRadius: '12px',
                      bgcolor: '#1d4ed8',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 600,
                      textTransform: 'none',
                      '&:hover': { bgcolor: '#1e40af' },
                    }}
                  >
                    Accept PO (Primary)
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    sx={{
                      minHeight: 44,
                      px: 2,
                      borderRadius: '12px',
                      border: 1,
                      borderColor: (t) =>
                        t.palette.mode === 'dark' ? '#334155' : '#e2e8f0',
                      color: 'text.primary',
                      fontSize: 12,
                      fontWeight: 600,
                      textTransform: 'none',
                      '&:hover': {
                        bgcolor: (t) =>
                          t.palette.mode === 'dark' ? '#1e293b' : '#f8fafc',
                      },
                    }}
                  >
                    Export CSV (Secondary)
                  </Button>
                  <Button
                    type="button"
                    sx={{
                      minHeight: 44,
                      px: 1.75,
                      borderRadius: '12px',
                      border: 1,
                      borderColor: (t) =>
                        t.palette.mode === 'dark' ? 'rgba(127,29,29,0.5)' : '#fecaca',
                      color: (t) => (t.palette.mode === 'dark' ? '#f87171' : '#b91c1c'),
                      fontSize: 12,
                      fontWeight: 600,
                      textTransform: 'none',
                    }}
                  >
                    Reject PO (Destructive)
                  </Button>
                </Stack>

                <Stack
                  spacing={1}
                  sx={{
                    pt: 1,
                    borderTop: 1,
                    borderColor: (t) =>
                      t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9',
                  }}
                >
                  <Typography
                    component="label"
                    sx={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: (t) =>
                        t.palette.mode === 'dark' ? '#cbd5e1' : '#475569',
                    }}
                  >
                    Search & Filter Input
                  </Typography>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Box sx={{ position: 'relative', flex: 1 }}>
                      <Box
                        sx={{
                          position: 'absolute',
                          left: 12,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: '#94a3b8',
                          display: 'flex',
                          zIndex: 1,
                        }}
                      >
                        <Search style={iconSm} />
                      </Box>
                      <TextField
                        fullWidth
                        size="small"
                        value={sampleInput}
                        onChange={(e) => setSampleInput(e.target.value)}
                        slotProps={{
                          input: {
                            sx: {
                              height: 44,
                              pl: 4.5,
                              borderRadius: '12px',
                              fontSize: 14,
                              bgcolor: (t) =>
                                t.palette.mode === 'dark' ? '#1e293b' : '#f8fafc',
                            },
                          },
                        }}
                      />
                    </Box>
                    <IconButton
                      type="button"
                      aria-label="Open filter sheet"
                      sx={{
                        minWidth: 44,
                        minHeight: 44,
                        borderRadius: '12px',
                        border: 1,
                        borderColor: (t) =>
                          t.palette.mode === 'dark' ? '#334155' : '#e2e8f0',
                      }}
                    >
                      <SlidersHorizontal style={iconSm} />
                    </IconButton>
                  </Stack>
                </Stack>
              </Stack>
            </Paper>

            {/* System States: Empty, Loading, Error */}
            <Paper elevation={0} sx={{ ...cardSx, p: 2.5 }}>
              <Stack spacing={2}>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  spacing={1}
                >
                  <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
                    Data Lifecycle States
                  </Typography>
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.5}
                    sx={{
                      p: 0.5,
                      borderRadius: '8px',
                      bgcolor: (t) =>
                        t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9',
                    }}
                  >
                    {(['empty', 'loading', 'error'] as const).map((st) => {
                      const active = statePreview === st;
                      return (
                        <Button
                          key={st}
                          type="button"
                          onClick={() => setStatePreview(st)}
                          sx={{
                            minWidth: 0,
                            px: 1.25,
                            py: 0.5,
                            fontSize: 12,
                            fontWeight: 600,
                            borderRadius: '6px',
                            textTransform: 'capitalize',
                            boxShadow: active ? '0 1px 2px rgba(15,23,42,0.06)' : 'none',
                            bgcolor: active
                              ? (t) => (t.palette.mode === 'dark' ? '#0f172a' : '#fff')
                              : 'transparent',
                            color: active
                              ? (t) => (t.palette.mode === 'dark' ? '#f1f5f9' : '#0f172a')
                              : '#64748b',
                            '&:hover': {
                              bgcolor: active
                                ? (t) => (t.palette.mode === 'dark' ? '#0f172a' : '#fff')
                                : 'rgba(255,255,255,0.5)',
                            },
                          }}
                        >
                          {st}
                        </Button>
                      );
                    })}
                  </Stack>
                </Stack>

                {statePreview === 'empty' && (
                  <Box
                    sx={{
                      p: 2.5,
                      borderRadius: '12px',
                      border: 1,
                      borderColor: 'divider',
                      textAlign: 'center',
                    }}
                  >
                    <Stack spacing={0.75} alignItems="center">
                      <FileText style={{ ...iconLg, color: '#94a3b8' }} />
                      <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                        No Records Found
                      </Typography>
                      <Typography sx={{ fontSize: 12, ...mutedSx }}>
                        Matches External Inspection & Transaction Register empty states.
                      </Typography>
                    </Stack>
                  </Box>
                )}

                {statePreview === 'loading' && (
                  <Stack spacing={1.25}>
                    <Box
                      sx={{
                        height: 56,
                        borderRadius: '12px',
                        bgcolor: (t) =>
                          t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9',
                      }}
                    />
                    <Box
                      sx={{
                        height: 56,
                        borderRadius: '12px',
                        bgcolor: (t) =>
                          t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9',
                      }}
                    />
                  </Stack>
                )}

                {statePreview === 'error' && (
                  <Stack
                    direction="row"
                    alignItems="flex-start"
                    spacing={1.5}
                    sx={{
                      p: 2,
                      borderRadius: '12px',
                      border: 1,
                      borderColor: (t) =>
                        t.palette.mode === 'dark' ? 'rgba(127,29,29,0.6)' : '#fecaca',
                    }}
                  >
                    <Box
                      sx={{
                        color: (t) => (t.palette.mode === 'dark' ? '#f87171' : '#dc2626'),
                        display: 'flex',
                        flexShrink: 0,
                        mt: 0.25,
                      }}
                    >
                      <AlertCircle style={iconMd} />
                    </Box>
                    <Stack spacing={0.5}>
                      <Typography
                        sx={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: (t) =>
                            t.palette.mode === 'dark' ? '#f87171' : '#b91c1c',
                        }}
                      >
                        Session Expired or Network Timeout
                      </Typography>
                      <Typography sx={{ fontSize: 12, ...mutedSx }}>
                        Re-authenticate with your Godrej Vend-X credentials to resume syncing.
                      </Typography>
                    </Stack>
                  </Stack>
                )}
              </Stack>
            </Paper>
          </Box>
        </Stack>

        {/* Confirmation Dialog Specimen */}
        {confirmOpen && (
          <Box
            sx={{
              position: 'fixed',
              inset: 0,
              zIndex: 50,
              bgcolor: 'rgba(2,6,23,0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              p: 2,
            }}
          >
            <Paper
              elevation={0}
              sx={{
                ...cardSx,
                width: '100%',
                maxWidth: 384,
                p: 2.5,
                boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)',
              }}
            >
              <Stack spacing={1.5}>
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={1}
                  sx={{
                    color: (t) => (t.palette.mode === 'dark' ? '#60a5fa' : '#1d4ed8'),
                    '& svg': { color: 'inherit' },
                  }}
                >
                  <CheckCircle2 style={iconMd} />
                  <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
                    Confirmation Dialog
                  </Typography>
                </Stack>
                <Typography sx={{ fontSize: 12, lineHeight: 1.625, ...mutedSx }}>
                  Irreversible actions (PO acceptance, rejection, bid submission) always trigger an
                  explicit native confirmation modal before dispatching API mutations.
                </Typography>
                <Button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  sx={{
                    width: '100%',
                    minHeight: 44,
                    borderRadius: '12px',
                    bgcolor: '#1d4ed8',
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 600,
                    textTransform: 'none',
                    '&:hover': { bgcolor: '#1e40af' },
                  }}
                >
                  Dismiss
                </Button>
              </Stack>
            </Paper>
          </Box>
        )}
      </Stack>
    </Box>
  );
};
