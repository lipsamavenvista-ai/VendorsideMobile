import React, { useMemo } from 'react';
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import theme from './theme.js';
import { AppMainStyle } from './AppMainStyle.jsx';

interface VendxMuiProviderProps {
  /** Dark mode flag synced with MobileShell theme toggle. */
  darkMode?: boolean;
  /** V4 uses unified navy/slate light & dark palette across all shared screens. */
  variant?: 'canonical' | 'v4';
  children: React.ReactNode;
}

function buildV4Theme(darkMode: boolean) {
  const border = darkMode ? '#1e293b' : '#e5e9f2';
  const inputBorder = darkMode ? '#334155' : '#e5e9f2';

  const bluegrey = darkMode
    ? {
        0: '#0f172a',
        100: '#0f172a',
        200: '#1e293b',
        300: '#1e293b',
        400: '#334155',
        500: '#334155',
        600: '#64748b',
        700: '#94a3b8',
        800: '#cbd5e1',
        900: '#f1f5f9',
      }
    : {
        0: '#FFFFFF',
        100: '#F2FBFC',
        200: '#E5F5FA',
        300: '#D2E9F1',
        400: '#C0D8E4',
        500: '#cbd5e1',
        600: '#64748b',
        700: '#475569',
        800: '#334155',
        900: '#1F3965',
      };

  const primary = darkMode
    ? {
        main: '#2563eb',
        light: '#60a5fa',
        dark: '#1d4ed8',
        50: 'rgba(30, 58, 138, 0.35)',
        100: 'rgba(59, 130, 246, 0.35)',
        200: '#1d4ed8',
        300: '#3b82f6',
        400: '#60a5fa',
        500: '#3b82f6',
        600: '#2563eb',
        700: '#1d4ed8',
        800: '#1e40af',
        900: '#1e3a8a',
        contrastText: '#ffffff',
      }
    : {
        main: '#1F3965',
        light: '#34527A',
        dark: '#162a4c',
        50: '#eff4fb',
        100: '#d8e4f5',
        200: '#b3c9e8',
        300: '#7aa0d4',
        400: '#4d78b8',
        500: '#1F3965',
        600: '#1b3259',
        700: '#162a4c',
        800: '#12223f',
        900: '#0c182d',
        contrastText: '#ffffff',
      };

  return createTheme({
    palette: {
      mode: darkMode ? 'dark' : 'light',
      background: {
        default: darkMode ? '#020617' : '#f8fafc',
        paper: darkMode ? '#0f172a' : '#ffffff',
      },
      text: {
        primary: darkMode ? '#f1f5f9' : '#0f172a',
        secondary: darkMode ? '#94a3b8' : '#64748b',
        disabled: darkMode ? '#64748b' : '#94a3b8',
      },
      primary,
      secondary: darkMode
        ? {
            main: '#f1f5f9',
            light: '#cbd5e1',
            dark: '#e2e8f0',
            50: '#0f172a',
            100: '#1e293b',
            200: '#334155',
            700: '#cbd5e1',
            800: '#e2e8f0',
            900: '#f8fafc',
          }
        : {
            main: '#0f172a',
            light: '#334155',
            dark: '#020617',
            50: '#f8fafc',
            100: '#f1f5f9',
            200: '#e2e8f0',
            700: '#334155',
            800: '#1e293b',
            900: '#0f172a',
          },
      success: darkMode
        ? {
            main: '#22c55e',
            light: '#4ade80',
            dark: '#16a34a',
            50: 'rgba(6, 78, 59, 0.35)',
            100: 'rgba(16, 185, 129, 0.3)',
            200: '#065f46',
            700: '#4ade80',
          }
        : {
            main: '#16a34a',
            light: '#4ade80',
            dark: '#15803d',
            50: '#f0fdf4',
            100: '#dcfce7',
            200: '#bbf7d0',
            700: '#15803d',
          },
      warning: darkMode
        ? {
            main: '#f59e0b',
            light: '#fbbf24',
            dark: '#d97706',
            50: 'rgba(120, 53, 15, 0.35)',
            100: 'rgba(245, 158, 11, 0.3)',
            200: '#92400e',
            700: '#fbbf24',
          }
        : {
            main: '#d97706',
            light: '#fbbf24',
            dark: '#b45309',
            50: '#fffbeb',
            100: '#fef3c7',
            200: '#fde68a',
            700: '#b45309',
          },
      error: darkMode
        ? {
            main: '#f43f5e',
            light: '#fb7185',
            dark: '#e11d48',
            50: 'rgba(136, 19, 55, 0.35)',
            100: 'rgba(244, 63, 94, 0.3)',
            200: '#9f1239',
            300: '#be123c',
            700: '#fb7185',
          }
        : {
            main: '#e11d48',
            light: '#fb7185',
            dark: '#be123c',
            50: '#fff1f2',
            100: '#ffe4e6',
            200: '#fecdd3',
            300: '#fda4af',
            700: '#be123c',
          },
      info: darkMode
        ? {
            main: '#38bdf8',
            light: '#7dd3fc',
            dark: '#0284c7',
            50: 'rgba(12, 74, 110, 0.35)',
            100: 'rgba(56, 189, 248, 0.3)',
            200: '#075985',
          }
        : {
            main: '#0284c7',
            light: '#38bdf8',
            dark: '#0369a1',
            50: '#f0f9ff',
            100: '#e0f2fe',
            200: '#bae6fd',
          },
      grey: darkMode
        ? {
            50: '#1e293b',
            100: '#1e293b',
            200: '#1e293b',
            300: '#334155',
            400: '#64748b',
            500: '#94a3b8',
            600: '#cbd5e1',
            700: '#334155',
            800: '#1e293b',
            900: '#0f172a',
          }
        : {
            50: '#f8fafc',
            100: '#f1f5f9',
            200: '#e5e9f2',
            300: '#cbd5e1',
            400: '#94a3b8',
            500: '#64748b',
            600: '#475569',
            700: '#334155',
            800: '#1e293b',
            900: '#0f172a',
          },
      divider: border,
      // Custom palette extensions expected by AppMainStyle.jsx
      ...({
        white: darkMode ? '#0f172a' : '#ffffff',
        bluegrey,
      } as Record<string, unknown>),
    },
    typography: {
      fontFamily: "'DM Sans', system-ui, -apple-system, sans-serif",
      body1: { fontSize: '0.875rem' },
    },
    components: {
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            boxShadow: 'none',
            '&:hover': { boxShadow: 'none' },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            fieldset: {
              borderColor: inputBorder,
            },
          },
        },
      },
    },
  });
}

/**
 * Vend-X MUI providers — canonical light theme for V1–V3, unified light/dark theme for V4.
 */
export const VendxMuiProvider: React.FC<VendxMuiProviderProps> = ({
  darkMode = false,
  variant = 'canonical',
  children,
}) => {
  const activeTheme = useMemo(
    () => (variant === 'v4' ? buildV4Theme(darkMode) : theme),
    [variant, darkMode]
  );

  return (
    <ThemeProvider theme={activeTheme}>
      <CssBaseline />
      {variant === 'canonical' ? AppMainStyle : null}
      {children}
    </ThemeProvider>
  );
};

