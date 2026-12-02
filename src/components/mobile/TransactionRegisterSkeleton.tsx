import React from 'react';
import { Box, Paper, Skeleton, Stack } from '@mui/material';
import { MOBILE_BORDER } from './mobileChromeSx';

interface TransactionRegisterSkeletonProps {
  count?: number;
}

const WIDTH_PRESETS = [
  { rfq: '55%', dest: '80%', meta: '40%' },
  { rfq: '60%', dest: '75%', meta: '50%' },
  { rfq: '50%', dest: '83%', meta: '33%' },
  { rfq: '55%', dest: '66%', meta: '40%' },
  { rfq: '60%', dest: '80%', meta: '50%' },
];

export const TransactionRegisterSkeleton: React.FC<TransactionRegisterSkeletonProps> = ({
  count = 5,
}) => {
  return (
    <Stack
      spacing={1.25}
      aria-busy="true"
      aria-label="Loading Transaction Register"
    >
      {Array.from({ length: count }).map((_, idx) => {
        const preset = WIDTH_PRESETS[idx % WIDTH_PRESETS.length];
        return (
          <Paper
            key={idx}
            elevation={0}
            sx={{
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'grey.200',
              borderRadius: '16px',
              p: 1.5,
              boxShadow: 'none',
            }}
          >
            <Stack spacing={1.25}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0, flex: 1 }}>
                  <Skeleton variant="rounded" width={16} height={16} sx={{ flexShrink: 0 }} />
                  <Skeleton variant="rounded" height={16} sx={{ width: preset.rfq, maxWidth: '100%' }} />
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                  <Skeleton variant="rounded" width={56} height={14} />
                  <Skeleton variant="rounded" width={14} height={16} />
                </Box>
              </Box>

              <Box
                sx={{
                  pt: 1,
                  borderTop: 1,
                  borderColor: MOBILE_BORDER,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Skeleton variant="circular" width={14} height={14} sx={{ flexShrink: 0 }} />
                  <Skeleton variant="rounded" height={14} sx={{ width: preset.dest }} />
                </Box>

                <Skeleton variant="rounded" height={12} sx={{ width: preset.meta }} />

                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, pt: 0.25 }}>
                  <Skeleton variant="rounded" width={144} height={12} />
                  <Skeleton variant="rounded" width={80} height={12} />
                </Box>
              </Box>
            </Stack>
          </Paper>
        );
      })}
    </Stack>
  );
};
