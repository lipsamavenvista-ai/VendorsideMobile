import '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    white: string;
    bluegrey: Palette['grey'];
    themeBorder: string;
  }

  interface PaletteOptions {
    white?: string;
    bluegrey?: PaletteOptions['grey'];
    themeBorder?: string;
  }

  interface TypographyVariants {
    vendorsubtext: React.CSSProperties;
  }

  interface TypographyVariantsOptions {
    vendorsubtext?: React.CSSProperties;
  }
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    vendorsubtext: true;
  }
}

declare module '@mui/material/Button' {
  interface ButtonPropsVariantOverrides {
    'icon-contained': true;
    'icon-outline': true;
  }
}

declare module '@mui/material/Chip' {
  interface ChipPropsVariantOverrides {
    'soft-outlined': true;
  }
}
