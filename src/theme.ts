import { createTheme } from '@mui/material/styles';

export const appTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#0f766e',
      dark: '#115e59',
      light: '#14b8a6',
    },
    secondary: {
      main: '#b45309',
      dark: '#92400e',
      light: '#f59e0b',
    },
    background: {
      default: '#f4f7f8',
      paper: '#ffffff',
    },
  },
  shape: {
    borderRadius: 12,
  },
  typography: {
    fontFamily: ['IBM Plex Sans', 'Segoe UI', 'Helvetica Neue', 'Arial', 'sans-serif'].join(','),
    h4: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
    },
    h6: {
      fontWeight: 700,
    },
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          border: '1px solid rgba(15, 118, 110, 0.12)',
          boxShadow: '0 12px 30px rgba(3, 7, 18, 0.05)',
        },
      },
    },
  },
});
