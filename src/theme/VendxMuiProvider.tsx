import React from 'react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import theme from './theme.js';
import { AppMainStyle } from './AppMainStyle.jsx';

interface VendxMuiProviderProps {
  /** Kept for MobileShell dark class toggle; Vend-X canonical theme is light (theme.js v2.0). */
  darkMode?: boolean;
  children: React.ReactNode;
}

/**
 * Vend-X MUI providers — theme.js v2.0 + AppMainStyle GlobalStyles.
 * See `.cursor/skills/vendx-mui-theme/SKILL.md`.
 */
export const VendxMuiProvider: React.FC<VendxMuiProviderProps> = ({
  children,
}) => {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {AppMainStyle}
      {children}
    </ThemeProvider>
  );
};
