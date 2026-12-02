import React, { useState } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { Check, Copy, FileCode2, ShieldCheck, Smartphone } from 'lucide-react';
import { PLATFORM_COMPATIBILITY_MATRIX, RN_BLUEPRINT_FILES } from '../../data/rnBlueprint';

const iconSm = { width: 16, height: 16 } as const;
const iconXs = { width: 14, height: 14 } as const;
const iconMd = { width: 20, height: 20 } as const;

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

const bodySx = {
  color: (t: { palette: { mode: string } }) =>
    t.palette.mode === 'dark' ? '#cbd5e1' : '#475569',
};

export const ReactNativeView: React.FC = () => {
  const [selectedPath, setSelectedPath] = useState<string>(RN_BLUEPRINT_FILES[0].path);
  const [copied, setCopied] = useState(false);

  const activeFile =
    RN_BLUEPRINT_FILES.find((f) => f.path === selectedPath) ?? RN_BLUEPRINT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  };

  return (
    <Box sx={{ maxWidth: 1152, mx: 'auto', px: 3, py: 4 }}>
      <Stack spacing={4}>
        <Stack spacing={1} sx={{ maxWidth: 768 }}>
          <Typography
            component="h1"
            sx={{
              fontSize: { xs: 24, sm: 30 },
              fontWeight: 700,
              letterSpacing: '-0.025em',
            }}
          >
            React Native + TypeScript Implementation Blueprint
          </Typography>
          <Typography
            sx={{
              fontSize: { xs: 14, sm: 16 },
              lineHeight: 1.625,
              ...mutedSx,
            }}
          >
            Production-structured Expo / React Native source modules configured with TanStack Query,
            SecureStore authentication, centralized design tokens, and Jest feature-parity tests.
          </Typography>
        </Stack>

        {/* Code Explorer */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '4fr 8fr' },
            gap: 2,
            alignItems: 'start',
          }}
        >
          <Paper elevation={0} sx={{ ...cardSx, overflow: 'hidden' }}>
            <Box
              sx={{
                px: 2,
                py: 1.5,
                borderBottom: 1,
                borderColor: (t) =>
                  t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9',
                fontSize: 12,
                fontWeight: 700,
                ...mutedSx,
              }}
            >
              Project Files ({RN_BLUEPRINT_FILES.length})
            </Box>
            <Stack>
              {RN_BLUEPRINT_FILES.map((file, idx) => {
                const active = file.path === activeFile.path;
                return (
                  <Box
                    key={file.path}
                    component="button"
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    sx={{
                      width: '100%',
                      px: 2,
                      py: 1.5,
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 1.25,
                      border: 0,
                      borderTop: idx === 0 ? 0 : 1,
                      borderColor: (t) =>
                        t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9',
                      cursor: 'pointer',
                      bgcolor: active
                        ? (t) =>
                            t.palette.mode === 'dark'
                              ? 'rgba(23,37,84,0.4)'
                              : 'rgba(239,246,255,0.7)'
                        : 'transparent',
                      '&:hover': {
                        bgcolor: active
                          ? (t) =>
                              t.palette.mode === 'dark'
                                ? 'rgba(23,37,84,0.4)'
                                : 'rgba(239,246,255,0.7)'
                          : (t) =>
                              t.palette.mode === 'dark'
                                ? 'rgba(30,41,59,0.4)'
                                : '#f8fafc',
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        flexShrink: 0,
                        mt: 0.25,
                        color: active
                          ? (t) => (t.palette.mode === 'dark' ? '#60a5fa' : '#1d4ed8')
                          : '#94a3b8',
                      }}
                    >
                      <FileCode2 style={iconSm} />
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        className="font-mono"
                        sx={{
                          fontSize: 12,
                          fontWeight: 600,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {file.path}
                      </Typography>
                      <Typography sx={{ fontSize: 11, mt: 0.25, ...mutedSx }}>
                        {file.category}
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </Stack>
          </Paper>

          <Paper elevation={0} sx={{ ...cardSx, overflow: 'hidden' }}>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1.5}
              sx={{
                px: 2,
                py: 1.5,
                borderBottom: 1,
                borderColor: (t) =>
                  t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9',
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  className="font-mono"
                  sx={{
                    fontSize: 12,
                    fontWeight: 700,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {activeFile.path}
                </Typography>
                <Typography
                  sx={{
                    fontSize: 11,
                    mt: 0.25,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    ...mutedSx,
                  }}
                >
                  {activeFile.summary}
                </Typography>
              </Box>
              <Button
                type="button"
                onClick={handleCopy}
                sx={{
                  minHeight: 36,
                  px: 1.5,
                  borderRadius: '8px',
                  border: 1,
                  borderColor: (t) =>
                    t.palette.mode === 'dark' ? '#334155' : '#e2e8f0',
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: 'none',
                  flexShrink: 0,
                  gap: 0.75,
                  color: 'text.primary',
                  '&:hover': {
                    bgcolor: (t) =>
                      t.palette.mode === 'dark' ? '#1e293b' : '#f8fafc',
                  },
                }}
              >
                {copied ? (
                  <Check style={{ ...iconXs, color: '#059669' }} />
                ) : (
                  <Copy style={iconXs} />
                )}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </Stack>
            <Box
              component="pre"
              className="font-mono thin-scrollbar"
              sx={{
                m: 0,
                p: 2,
                fontSize: 12,
                lineHeight: 1.625,
                overflowX: 'auto',
                bgcolor: '#020617',
                color: '#f1f5f9',
                maxHeight: 540,
              }}
            >
              <Box component="code">{activeFile.code}</Box>
            </Box>
          </Paper>
        </Box>

        {/* Android & iOS Compatibility Matrix */}
        <Stack spacing={2}>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{
              color: (t) => (t.palette.mode === 'dark' ? '#60a5fa' : '#1d4ed8'),
              '& svg': { color: 'inherit' },
            }}
          >
            <Smartphone style={iconMd} />
            <Typography
              sx={{
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: '-0.025em',
                color: 'text.primary',
              }}
            >
              Android (Material 3) & iOS (HIG) Compatibility Checklist
            </Typography>
          </Stack>

          <Paper elevation={0} sx={{ ...cardSx, overflow: 'hidden' }}>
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
                    {['Capability', 'iOS Implementation', 'Android Implementation'].map((h) => (
                      <Box key={h} component="th" sx={{ py: 1.5, px: 2, fontWeight: 600 }}>
                        {h}
                      </Box>
                    ))}
                  </Box>
                </Box>
                <Box component="tbody">
                  {PLATFORM_COMPATIBILITY_MATRIX.map((row, idx) => (
                    <Box
                      key={row.capability}
                      component="tr"
                      sx={{
                        borderTop: idx === 0 ? 0 : 1,
                        borderColor: (t) =>
                          t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9',
                      }}
                    >
                      <Box
                        component="td"
                        sx={{ py: 1.5, px: 2, fontWeight: 700, whiteSpace: 'nowrap' }}
                      >
                        {row.capability}
                      </Box>
                      <Box component="td" sx={{ py: 1.5, px: 2, ...bodySx }}>
                        {row.ios}
                      </Box>
                      <Box component="td" sx={{ py: 1.5, px: 2, ...bodySx }}>
                        {row.android}
                      </Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Box>
          </Paper>
        </Stack>

        {/* API & Auth Contract Note */}
        <Paper elevation={0} sx={{ ...cardSx, p: 2.5 }}>
          <Stack direction="row" alignItems="flex-start" spacing={1.5}>
            <Box
              sx={{
                color: (t) => (t.palette.mode === 'dark' ? '#34d399' : '#047857'),
                display: 'flex',
                flexShrink: 0,
                mt: 0.25,
              }}
            >
              <ShieldCheck style={iconMd} />
            </Box>
            <Stack spacing={0.5} sx={{ fontSize: { xs: 12, sm: 14 }, ...bodySx }}>
              <Typography
                sx={{
                  fontWeight: 700,
                  color: (t) => (t.palette.mode === 'dark' ? '#f1f5f9' : '#0f172a'),
                }}
              >
                Zero Mock Data in Production Workflows
              </Typography>
              <Typography component="p" sx={{ m: 0 }}>
                Every screen in the React Native codebase reads from{' '}
                <Box component="span" className="font-mono" sx={{ fontSize: 12 }}>
                  vendxClient.ts
                </Box>{' '}
                using encrypted{' '}
                <Box component="span" className="font-mono" sx={{ fontSize: 12 }}>
                  Expo SecureStore
                </Box>{' '}
                session tokens and TanStack Query caching. Point{' '}
                <Box component="span" className="font-mono" sx={{ fontSize: 12 }}>
                  tenantBaseUrl
                </Box>{' '}
                to your authorized Vend-X server without modifying business logic or calculations.
              </Typography>
            </Stack>
          </Stack>
        </Paper>
      </Stack>
    </Box>
  );
};
